import json

import pytest

import handler


@pytest.fixture
def enviados(monkeypatch):
    lista = []
    monkeypatch.setattr(handler, "enviar", lambda contexto, payload: lista.append(payload))
    return lista


class AgenteFalso:
    def __init__(self):
        self.messages = [
            {"role": "user", "content": [{"text": "Oi"}]},
            {"role": "assistant", "content": [{"text": "Olá!"}]},
        ]

    def __call__(self, pergunta):
        return f"eco: {pergunta}"


@pytest.fixture
def sessoes(monkeypatch):
    usadas = []

    def sm(session_id):
        usadas.append(session_id)
        return object()

    monkeypatch.setattr(handler.agente_mod, "session_manager_s3", sm)
    monkeypatch.setattr(handler.agente_mod, "criar_agente", lambda sm: AgenteFalso())
    return usadas


def evento(corpo, sub="user-1", rota="chat"):
    return {
        "requestContext": {
            "routeKey": rota,
            "connectionId": "c1",
            "apiId": "abc123",
            "domainName": "chat.ufersa.edu.br",
            "stage": "prod",
            "authorizer": {"sub": sub} if sub else None,
        },
        "body": json.dumps(corpo),
    }


def test_chat_responde_e_isola_a_sessao_por_hub(enviados, sessoes):
    r = handler.handler(evento({"action": "chat", "message": "Oi", "orientacaoId": "p1"}))
    assert r["statusCode"] == 200
    assert enviados == [{"resposta": "eco: Oi"}]
    assert sessoes == ["user-1--p1"]


def test_historico(enviados, sessoes):
    handler.handler(evento({"action": "historico"}, rota="historico"))
    assert enviados == [
        {"historico": [{"role": "Aluno", "text": "Oi"}, {"role": "Gemini", "text": "Olá!"}]}
    ]
    assert sessoes == ["user-1--geral"]


def test_sem_usuario_autenticado(enviados, sessoes):
    r = handler.handler(evento({"action": "chat", "message": "Oi"}, sub=None))
    assert r["statusCode"] == 401
    assert enviados[0]["erro"]["codigo"] == "nao_autenticado"


@pytest.mark.parametrize(
    "corpo,codigo",
    [
        ({"action": "chat", "message": "  "}, "mensagem_vazia"),
        ({"action": "chat", "message": "x" * 4001}, "mensagem_longa"),
        ({"action": "outra"}, "acao_invalida"),
    ],
)
def test_erros_padronizados(enviados, sessoes, corpo, codigo):
    handler.handler(evento(corpo))
    assert enviados[0]["erro"]["codigo"] == codigo


def test_falha_do_agente_vira_mensagem_amigavel(enviados, monkeypatch):
    monkeypatch.setattr(handler.agente_mod, "session_manager_s3", lambda s: object())

    def quebra(sm):
        raise RuntimeError("Gemini fora do ar")

    monkeypatch.setattr(handler.agente_mod, "criar_agente", quebra)
    r = handler.handler(evento({"action": "chat", "message": "Oi"}))
    assert r["statusCode"] == 500
    assert enviados[0]["erro"]["codigo"] == "falha_agente"


def test_connect_e_disconnect(enviados):
    assert handler.handler(evento({}, rota="$connect"))["statusCode"] == 200
    assert handler.handler(evento({}, rota="$disconnect"))["statusCode"] == 200
    assert enviados == []


def test_resposta_usa_endereco_interno_da_api_mesmo_com_dominio_customizado(monkeypatch):
    monkeypatch.delenv("WEBSOCKET_CALLBACK_URL", raising=False)
    monkeypatch.setenv("AWS_REGION", "us-east-1")
    contexto = evento({})["requestContext"]
    assert (
        handler.endpoint_de_resposta(contexto)
        == "https://abc123.execute-api.us-east-1.amazonaws.com/prod"
    )


def test_endereco_de_resposta_pode_ser_forcado(monkeypatch):
    monkeypatch.setenv("WEBSOCKET_CALLBACK_URL", "https://exemplo.com/prod/")
    assert handler.endpoint_de_resposta(evento({})["requestContext"]) == "https://exemplo.com/prod"
