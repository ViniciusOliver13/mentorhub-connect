"""API HTTP do AcademiHub. A identidade vem do autorizador Cognito."""

import base64
import json
import logging
import os
import re
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

import boto3
from boto3.dynamodb.conditions import Key
from boto3.dynamodb.types import TypeSerializer
from botocore.exceptions import ClientError

db = boto3.resource("dynamodb")
ddb = boto3.client("dynamodb")
table = db.Table(os.environ["TABLE_NAME"])
s3 = boto3.client("s3", config=boto3.session.Config(signature_version="s3v4"))
cognito = boto3.client("cognito-idp")
bucket = os.environ["BUCKET_NAME"]
serializer = TypeSerializer()

RESOURCES = {
    "etapas": ("titulo", "descricao", "prazo", "estado"),
    "atividades": ("titulo", "estado"),
    "referencias": ("titulo", "autores", "ano", "paginas", "etiquetas", "lido"),
    "entregas": ("titulo", "paginas", "estado"),
    "comentarios": ("texto", "trecho"),
    "notas": ("titulo", "conteudo"),
}
STATES = {
    "etapas": {"pendente", "em_andamento", "concluida", "atrasada"},
    "atividades": {"pendente", "em_andamento", "concluida"},
    "entregas": {"Em revisão", "Aprovado", "Ajustes pedidos"},
}


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def now():
    return datetime.now(timezone.utc).isoformat()


def key(pk, sk="META"):
    return {"pk": pk, "sk": sk}


def get(pk, sk="META"):
    return table.get_item(Key=key(pk, sk), ConsistentRead=True).get("Item")


def query(pk, prefix):
    options = {
        "KeyConditionExpression": Key("pk").eq(pk) & Key("sk").begins_with(prefix),
        "ConsistentRead": True,
    }
    while True:
        page = table.query(**options)
        yield from page["Items"]
        if "LastEvaluatedKey" not in page:
            return
        options["ExclusiveStartKey"] = page["LastEvaluatedKey"]


def values(item):
    return {name: serializer.serialize(value) for name, value in item.items()}


def put(item, condition=None):
    op = {"TableName": table.name, "Item": values(item)}
    if condition:
        op["ConditionExpression"] = condition
    return {"Put": op}


def transact(*ops):
    try:
        ddb.transact_write_items(TransactItems=list(ops))
    except ClientError as exc:
        reasons = exc.response.get("CancellationReasons", [])
        if any(reason.get("Code") == "ConditionalCheckFailed" for reason in reasons):
            raise ApiError(409, "Os dados foram alterados ou já existe uma proposta pendente.") from exc
        raise


def required(body, field, minimum=1, maximum=600):
    value = body.get(field)
    if not isinstance(value, str) or not minimum <= len(value.strip()) <= maximum:
        raise ApiError(400, f"Campo inválido: {field}.")
    return value.strip()


def public(item):
    return item["data"]


def user(claims):
    sub = claims.get("sub")
    if not sub or claims.get("token_use") != "id":
        raise ApiError(401, "Sessão inválida.")
    groups = re.findall(r"[\w-]+", claims.get("cognito:groups") or "")
    email = claims.get("email")
    return {
        "sub": sub,
        "nome": claims.get("name") or email or "Usuário",
        "email": email,
        "perfil": "professor" if any(g.lower() == "professor" for g in groups) else "aluno",
    }


def professor_profile(sub, cognito_name=None):
    legacy_table = os.environ.get("PROFILE_TABLE_NAME")
    legacy = {}
    if legacy_table:
        legacy = db.Table(legacy_table).get_item(
            Key={"userId": sub}, ProjectionExpression="nome, bio", ConsistentRead=True,
        ).get("Item", {})
    details = (get(f"USUARIO#{sub}", "PERFIL_PROFESSOR") or {}).get("data", {})
    name = legacy.get("nome") or cognito_name or "Orientador cadastrado"
    if not isinstance(name, str) or not name.strip():
        name = "Orientador cadastrado"
    return {
        "titulo": "", "instituicao": "", "area": "Não informada", "linhas": [],
        "vagas": 1, "vagasTotais": 1, "orientandos": 0, "nota": "",
        "resumo": legacy.get("bio") or "", "publicacoes": [],
        **details, "area": details.get("area") or "Não informada", "id": sub, "nome": name,
        "iniciais": "".join(part[0].upper() for part in name.split()[:2]),
    }


def update_professor_profile(actor, body):
    details = {
        field: required(body, field, 0, limit)
        for field, limit in (("titulo", 80), ("instituicao", 160), ("area", 100))
    }
    lines = body.get("linhas")
    if (not isinstance(lines, list) or len(lines) > 12
            or any(not isinstance(line, str) or not 1 <= len(line.strip()) <= 120 for line in lines)):
        raise ApiError(400, "Informe até 12 linhas de pesquisa, com até 120 caracteres cada.")
    slots = body.get("vagas")
    if type(slots) is not int or not 0 <= slots <= 100:
        raise ApiError(400, "Informe de 0 a 100 vagas.")
    details.update(linhas=list(dict.fromkeys(line.strip() for line in lines)),
                   vagas=slots, vagasTotais=slots)
    table.put_item(Item={**key(f"USUARIO#{actor['sub']}", "PERFIL_PROFESSOR"), "data": details})
    return None


def catalog():
    options = {"UserPoolId": os.environ["USER_POOL_ID"]}
    groups = cognito.get_paginator("list_groups").paginate(**options)
    group = next(
        (g["GroupName"] for page in groups for g in page["Groups"]
         if g["GroupName"].lower() == "professor"), None
    )
    if not group:
        return
    for page in cognito.get_paginator("list_users_in_group").paginate(GroupName=group, **options):
        for account in page["Users"]:
            if not account["Enabled"] or account["UserStatus"] not in {"CONFIRMED", "EXTERNAL_PROVIDER"}:
                continue
            attrs = {a["Name"]: a["Value"] for a in account["Attributes"]}
            yield professor_profile(attrs["sub"], attrs.get("name"))


def notify(sub, role, title, message, link):
    notification = dict(id=uuid4().hex, paraEmail=None, paraPerfil=role, titulo=title,
                        texto=message, criadaEm=now(), lida=False, link=link)
    return put({**key(f"USUARIO#{sub}", f"NOTIFICACAO#{notification['id']}"), "data": notification})


def proposal_links(proposal, prefix):
    for sub in (proposal["student"], proposal["teacher"]):
        yield put({**key(f"USUARIO#{sub}", f"{prefix}#{proposal['data']['id']}"),
                   "data": proposal["data"]})


def attachment(body, actor, purpose, owner_pk, owner_sk):
    ref = body.get("arquivo")
    if ref is None:
        return None, []
    if not isinstance(ref, dict) or not isinstance(ref.get("id"), str):
        raise ApiError(400, "Anexo inválido.")
    item = get(f"ARQUIVO#{ref['id']}")
    if not item or item["owner"] != actor["sub"] or item["purpose"] != purpose or "parent" in item:
        raise ApiError(400, "Anexo indisponível.")
    try:
        metadata = s3.head_object(Bucket=bucket, Key=item["object_key"])
    except ClientError as exc:
        if exc.response["Error"]["Code"] in ("404", "403", "NoSuchKey"):
            raise ApiError(400, "Envie o arquivo antes de salvar.") from exc
        raise
    if metadata["ContentLength"] != item["data"]["tamanho"]:
        raise ApiError(400, "O tamanho do arquivo não corresponde ao informado.")
    item.update(parent=owner_pk, parent_sk=owner_sk)
    return public(item), [put(item, "attribute_not_exists(parent)")]


def create_proposal(body, actor):
    if actor["perfil"] != "aluno":
        raise ApiError(403, "Somente alunos podem enviar propostas.")
    teacher_id = required(body, "professorId", maximum=100)
    teacher = next((p for p in catalog() if p["id"] == teacher_id), None)
    if not teacher:
        raise ApiError(404, "Orientador não encontrado.")
    pid = uuid4().hex
    pk = f"PROPOSTA#{pid}"
    data = dict(id=pid, professorId=teacher_id, professor=teacher["nome"], aluno=actor["nome"],
                alunoEmail=actor["email"], curso=required(body, "curso", 5, 80),
                tema=required(body, "tema", 10, 120), resumo=required(body, "resumo", 30, 600),
                categoria=body.get("categoria", "TCC"), enviadaEm=now(), estado="aguardando")
    if data["categoria"] not in ("TCC", "Artigo"):
        raise ApiError(400, "Categoria inválida.")
    if body.get("mensagem"):
        data["mensagem"] = required(body, "mensagem", maximum=400)
    ref, ops = attachment({"arquivo": body.get("anexo")}, actor, "proposta", pk, "META")
    if ref:
        data["anexo"] = ref
    item = {**key(pk), "student": actor["sub"], "teacher": teacher_id, "data": data}
    lock = key(f"ALUNO#{actor['sub']}", f"PENDENTE#{teacher_id}")
    transact(put(lock, "attribute_not_exists(pk)"), put(item), *proposal_links(item, "PROPOSTA"),
             notify(teacher_id, "professor", "Nova proposta", data["tema"], "/propostas"), *ops)
    return data


def respond_proposal(pid, body, actor):
    pk = f"PROPOSTA#{pid}"
    item = get(pk)
    if not item or item["teacher"] != actor["sub"] or actor["perfil"] != "professor":
        raise ApiError(404, "Proposta não encontrada.")
    data = public(item)
    state = body.get("estado")
    if state not in ("aceita", "recusada"):
        raise ApiError(400, "Resposta inválida.")
    if data["estado"] != "aguardando":
        raise ApiError(409, "Esta proposta já foi respondida.")
    if state == "recusada":
        data["motivoRecusa"] = required(body, "motivoRecusa", maximum=2000)
    data.update(estado=state, respondidaEm=now())
    op = put(item, "#data.#estado = :pendente")
    op["Put"].update(ExpressionAttributeNames={"#data": "data", "#estado": "estado"},
                     ExpressionAttributeValues=values({":pendente": "aguardando"}))
    ops = [op, *proposal_links(item, "PROPOSTA"), {
        "Delete": {"TableName": table.name, "Key": values(
            key(f"ALUNO#{item['student']}", f"PENDENTE#{item['teacher']}"))}
    }]
    if state == "aceita":
        hub = {k: data[k] for k in ("id", "tema", "aluno", "alunoEmail", "curso",
                                    "professor", "professorId", "categoria")}
        hub["iniciadaEm"] = data["respondidaEm"]
        orientation = {**key(f"ORIENTACAO#{pid}"), "student": item["student"],
                       "teacher": item["teacher"], "data": hub}
        ops += [put(orientation, "attribute_not_exists(pk)"),
                *proposal_links(orientation, "ORIENTACAO")]
    ops.append(notify(item["student"], "aluno", f"Proposta {state}", data["tema"],
                      "/hub" if state == "aceita" else "/propostas"))
    transact(*ops)
    return data


def member(item, sub):
    return item and sub in (item["student"], item["teacher"])


def upload(body, actor):
    name = required(body, "nome", maximum=250)
    mime = required(body, "tipo", maximum=150)
    size = body.get("tamanho")
    purpose = body.get("finalidade")
    allowed = {"application/pdf"}
    if purpose == "proposta":
        allowed |= {"application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
    if (purpose not in ("proposta", "referencia", "entrega") or mime not in allowed
            or type(size) is not int or not 0 < size <= 10 * 1024 * 1024):
        raise ApiError(400, "Formato ou tamanho de arquivo inválido.")
    fid = uuid4().hex
    ref = dict(id=fid, nome=name, tipo=mime, tamanho=size)
    object_key = f"uploads/{actor['sub']}/{fid}"
    table.put_item(Item={**key(f"ARQUIVO#{fid}"), "owner": actor["sub"],
                         "purpose": purpose, "object_key": object_key, "data": ref})
    url = s3.generate_presigned_url("put_object", Params={
        "Bucket": bucket, "Key": object_key, "ContentType": mime, "ContentLength": size,
    }, ExpiresIn=300)
    return {"arquivo": ref, "uploadUrl": url}


def download(fid, actor):
    item = get(f"ARQUIVO#{fid}")
    if item and "parent" in item:
        parent = get(item["parent"])
        container = get(item["parent"], item["parent_sk"])
        if not member(parent, actor["sub"]) or not container:
            item = None
    elif item and item["owner"] != actor["sub"]:
        item = None
    if not item:
        raise ApiError(404, "Arquivo não encontrado.")
    return {"url": s3.generate_presigned_url("get_object", Params={
        "Bucket": bucket, "Key": item["object_key"],
    }, ExpiresIn=300)}


def resource_fields(kind, body):
    result = {}
    for field in RESOURCES[kind]:
        if field not in body:
            continue
        value = body[field]
        if field in {"ano", "paginas"}:
            if type(value) is not int or not 0 <= value <= 10000:
                raise ApiError(400, f"Campo inválido: {field}.")
        elif field == "lido":
            if type(value) is not bool:
                raise ApiError(400, "Campo inválido: lido.")
        elif field == "etiquetas":
            if (not isinstance(value, list) or len(value) > 30
                    or any(not isinstance(tag, str) or len(tag) > 100 for tag in value)):
                raise ApiError(400, "Etiquetas inválidas.")
        elif field == "estado":
            if not isinstance(value, str) or value not in STATES[kind]:
                raise ApiError(400, "Estado inválido.")
        else:
            minimum = 1 if field in {"titulo", "texto", "prazo"} else 0
            limit = 30000 if field == "conteudo" else 4000
            value = required(body, field, minimum, limit)
        result[field] = value
    if "prazo" in result:
        try:
            datetime.strptime(result["prazo"], "%Y-%m-%d")
        except ValueError as exc:
            raise ApiError(400, "Prazo inválido.") from exc
    return result


def hub_resources(hub_id, kind, rid, method, body, actor):
    pk = f"ORIENTACAO#{hub_id}"
    if not member(get(pk), actor["sub"]):
        raise ApiError(404, "Orientação não encontrada.")
    if method == "GET":
        items = (public(item) for item in query(pk, f"{kind}#"))
        return [item for item in items if kind != "comentarios"
                or get(pk, f"entregas#{item['arquivoId']}")]
    if method == "POST":
        rid = f"{hub_id}.{uuid4().hex}"
        sk = f"{kind}#{rid}"
        fields = resource_fields(kind, body)
        mandatory = set(RESOURCES[kind]) - {"trecho"}
        if not mandatory <= fields.keys():
            raise ApiError(400, "Preencha os campos obrigatórios.")
        data = dict(id=rid, orientacaoId=hub_id, **fields)
        stamp = now()
        author = actor["nome"]
        ops = []
        if kind in ("referencias", "entregas"):
            ref, ops = attachment(body, actor, "referencia" if kind == "referencias" else "entrega", pk, sk)
            if ref:
                data["arquivo"] = ref
            data.update(enviadoPor=author)
            data["criadaEm" if kind == "referencias" else "enviadoEm"] = stamp
        if kind == "comentarios":
            file_id = required(body, "arquivoId", maximum=100)
            if not get(pk, f"entregas#{file_id}"):
                raise ApiError(404, "Entrega não encontrada.")
            data.update(arquivoId=file_id, autor=author, autorEmail=actor["email"],
                        papel="Orientador" if actor["perfil"] == "professor" else "Aluno",
                        criadoEm=stamp)
        if kind == "notas":
            data.update(autor=author, atualizadoEm=stamp)
        if kind == "atividades":
            data.update(responsavel=author, atualizadaEm=stamp)
        transact(put({**key(pk, sk), "owner": actor["sub"], "data": data}), *ops)
        return data
    sk = f"{kind}#{rid}"
    item = get(pk, sk)
    if not item:
        raise ApiError(404, "Item não encontrado.")
    if kind == "comentarios" and item["owner"] != actor["sub"]:
        raise ApiError(403, "Só o autor pode alterar o comentário.")
    if method == "DELETE":
        table.delete_item(Key=key(pk, sk))
        return None
    changes = resource_fields(kind, body)
    timestamps = {"notas": "atualizadoEm", "atividades": "atualizadaEm", "comentarios": "editadoEm"}
    if kind in timestamps:
        changes[timestamps[kind]] = now()
    if changes:
        names = {"#data": "data"}
        args = {}
        assignments = []
        for index, (field, value) in enumerate(changes.items()):
            names[f"#f{index}"] = field
            args[f":v{index}"] = value
            assignments.append(f"#data.#f{index} = :v{index}")
        try:
            updated = table.update_item(
                Key=key(pk, sk), ConditionExpression="attribute_exists(pk)",
                UpdateExpression="SET " + ", ".join(assignments),
                ExpressionAttributeNames=names, ExpressionAttributeValues=args,
                ReturnValues="ALL_NEW",
            )
            return public(updated["Attributes"])
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ApiError(404, "Item não encontrado.") from exc
            raise
    return public(item)


def dispatch(method, parts, body, actor):
    pk = f"USUARIO#{actor['sub']}"
    if parts == ["professores", "meu-perfil"] and method in ("GET", "PUT"):
        if actor["perfil"] != "professor":
            raise ApiError(403, "Somente professores podem configurar o perfil de orientação.")
        if method == "PUT":
            return update_professor_profile(actor, body)
        return professor_profile(actor["sub"])
    if parts == ["professores"] and method == "GET":
        return list(catalog())
    if parts == ["propostas"]:
        if method == "GET":
            return sorted((public(item) for item in query(pk, "PROPOSTA#")),
                          key=lambda item: item["enviadaEm"], reverse=True)
        if method == "POST":
            return create_proposal(body, actor)
    if len(parts) == 2 and parts[0] == "propostas" and method == "PATCH":
        return respond_proposal(parts[1], body, actor)
    if parts == ["orientacoes"] and method == "GET":
        return sorted((public(item) for item in query(pk, "ORIENTACAO#")),
                      key=lambda item: item["iniciadaEm"], reverse=True)
    if len(parts) == 3 and parts[0] == "orientacoes" and parts[2] in RESOURCES and method in ("GET", "POST"):
        return hub_resources(parts[1], parts[2], None, method, body, actor)
    if len(parts) == 2 and parts[0] in RESOURCES and method in ("PATCH", "DELETE"):
        kind, rid = parts
        if not re.fullmatch(r"[a-f0-9]{32}\.[a-f0-9]{32}", rid):
            raise ApiError(404, "Item não encontrado.")
        return hub_resources(rid.split(".")[0], kind, rid, method, body, actor)
    if parts == ["arquivos"] and method == "POST":
        return upload(body, actor)
    if len(parts) == 3 and parts[0] == "arquivos" and parts[2] == "url" and method == "GET":
        return download(parts[1], actor)
    if parts == ["notificacoes"] and method == "GET":
        return sorted((public(item) for item in query(pk, "NOTIFICACAO#")),
                      key=lambda item: item["criadaEm"], reverse=True)
    if parts == ["notificacoes", "lidas"] and method == "POST":
        ids = body.get("ids")
        if not isinstance(ids, list) or any(not isinstance(i, str) for i in ids):
            raise ApiError(400, "Notificações inválidas.")
        for nid in dict.fromkeys(ids):
            notification_key = key(pk, f"NOTIFICACAO#{nid}")
            try:
                table.update_item(
                    Key=notification_key, ConditionExpression="attribute_exists(pk)",
                    UpdateExpression="SET #data.lida = :true",
                    ExpressionAttributeNames={"#data": "data"},
                    ExpressionAttributeValues={":true": True},
                )
            except ClientError as exc:
                if exc.response["Error"]["Code"] != "ConditionalCheckFailedException":
                    raise
        return None
    raise ApiError(404, "Rota não encontrada.")


def encode(value):
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    raise TypeError(type(value).__name__)


def response(status, data=None):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json", "Cache-Control": "no-store"},
        "body": "" if status == 204 else json.dumps(data, default=encode, ensure_ascii=False),
    }


def handler(event, _context):
    context = event.get("requestContext", {})
    http = context.get("http", {})
    method = http.get("method")
    if method == "OPTIONS":
        return response(204)
    try:
        actor = user(context.get("authorizer", {}).get("jwt", {}).get("claims", {}))
        path = event.get("rawPath") or http.get("path", "")
        raw_body = event.get("body")
        if raw_body and event.get("isBase64Encoded"):
            raw_body = base64.b64decode(raw_body, validate=True)
        try:
            body = json.loads(raw_body) if raw_body else {}
        except (ValueError, UnicodeError) as exc:
            raise ApiError(400, "JSON inválido.") from exc
        if not isinstance(body, dict):
            raise ApiError(400, "Envie um objeto JSON.")
        result = dispatch(method, path.strip("/").split("/"), body, actor)
        return response(204 if result is None else 200, result)
    except ApiError as exc:
        return response(exc.status, {"mensagem": str(exc)})
    except Exception:
        logging.exception("Erro na API do AcademiHub")
        return response(500, {"mensagem": "Não foi possível concluir a operação."})
