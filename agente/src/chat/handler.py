"""Lambda das rotas do WebSocket do chat (API Gateway WebSocket).

Mensagens do site:
  {"action": "chat", "message": "...", "orientacaoId": "..."}  -> {"resposta": "..."}
  {"action": "historico", "orientacaoId": "..."}              -> {"historico": [{"role", "text"}]}
Erros seguem o padrão {"erro": {"codigo": "...", "mensagem": "..."}}.
"""

from __future__ import annotations

import json
import os
import logging
from typing import Any

import agente as agente_mod

logger = logging.getLogger()
logger.setLevel(logging.INFO)

TAMANHO_MAXIMO_MENSAGEM = 4000


def endpoint_de_resposta(contexto: dict[str, Any]) -> str:
    """URL da API de gerenciamento de conexões do WebSocket.

    Usa o endereço interno da AWS (`{apiId}.execute-api.{região}.amazonaws.com/{stage}`), e não
    `domainName/stage`: quando o site conecta por um domínio customizado, `domainName` é esse
    domínio, cujo mapeamento de caminho não inclui o stage, e o `post_to_connection` falharia.
    `WEBSOCKET_CALLBACK_URL` permite forçar outro endereço, se necessário.
    """
    forcado = os.environ.get("WEBSOCKET_CALLBACK_URL")
    if forcado:
        return forcado.rstrip("/")
    regiao = os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION", "us-east-1")
    return f"https://{contexto['apiId']}.execute-api.{regiao}.amazonaws.com/{contexto['stage']}"


def enviar(contexto: dict[str, Any], payload: dict[str, Any]) -> None:
    """Envia uma mensagem ao navegador pela API de gerenciamento do WebSocket."""
    import boto3

    cliente = boto3.client("apigatewaymanagementapi", endpoint_url=endpoint_de_resposta(contexto))
    cliente.post_to_connection(
        ConnectionId=contexto["connectionId"],
        Data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
    )


def erro(codigo: str, mensagem: str) -> dict[str, Any]:
    return {"erro": {"codigo": codigo, "mensagem": mensagem}}


def handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    contexto = event.get("requestContext", {})
    rota = contexto.get("routeKey")

    if rota in ("$connect", "$disconnect"):
        return {"statusCode": 200}

    usuario = (contexto.get("authorizer") or {}).get("sub")
    if not usuario:
        enviar(contexto, erro("nao_autenticado", "Sessão inválida. Entre novamente."))
        return {"statusCode": 401}

    try:
        corpo = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        enviar(contexto, erro("corpo_invalido", "Mensagem em formato inválido."))
        return {"statusCode": 400}

    acao = corpo.get("action")
    orientacao_id = corpo.get("orientacaoId")
    session_id = agente_mod.montar_session_id(usuario, orientacao_id)

    try:
        if acao == "historico":
            agente = agente_mod.criar_agente(agente_mod.session_manager_s3(session_id))
            enviar(contexto, {"historico": agente_mod.extrair_historico(agente.messages)})
            return {"statusCode": 200}

        if acao == "chat":
            pergunta = str(corpo.get("message") or "").strip()
            if not pergunta:
                enviar(contexto, erro("mensagem_vazia", "Escreva uma pergunta."))
                return {"statusCode": 400}
            if len(pergunta) > TAMANHO_MAXIMO_MENSAGEM:
                enviar(
                    contexto,
                    erro("mensagem_longa", f"Máximo de {TAMANHO_MAXIMO_MENSAGEM} caracteres."),
                )
                return {"statusCode": 400}
            agente = agente_mod.criar_agente(agente_mod.session_manager_s3(session_id))
            resposta = str(agente(pergunta)).strip()
            enviar(contexto, {"resposta": resposta or "Não consegui gerar uma resposta agora."})
            return {"statusCode": 200}

        enviar(contexto, erro("acao_invalida", f"Ação desconhecida: {acao!r}."))
        return {"statusCode": 400}
    except Exception:  # noqa: BLE001 — qualquer falha vira mensagem amigável no chat
        logger.exception("Falha ao processar %s da sessão %s", acao, session_id)
        enviar(
            contexto,
            erro("falha_agente", "O assistente teve um problema agora. Tente novamente."),
        )
        return {"statusCode": 500}
