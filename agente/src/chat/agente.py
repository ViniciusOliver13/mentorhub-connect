"""Agente Strands do AcademiHub: Gemini + memória de conversa + hora certa do Brasil."""

from __future__ import annotations

import os
import re
from functools import lru_cache
from typing import Any

from strands import Agent
from strands.agent.conversation_manager import SlidingWindowConversationManager
from strands.models.gemini import GeminiModel
from strands.session import S3SessionManager, SessionManager

from hora import hora_atual_brasil

SYSTEM_PROMPT = """Você é o assistente de orientação acadêmica do AcademiHub, uma plataforma \
que conecta alunos e orientadores em projetos de TCC e artigos.

Regras:
- Responda sempre em português do Brasil, de forma clara, cordial e objetiva.
- Você tem memória: use o que a pessoa já contou nesta conversa (nome, tema da pesquisa, \
prazos, dúvidas anteriores) para personalizar as respostas.
- Para QUALQUER pergunta sobre hora, data, dia da semana ou quanto tempo falta para algo, \
chame a ferramenta `hora_atual_brasil` e responda com base nela. Nunca diga a hora de memória \
nem invente. Informe que a fonte é o relógio oficial do NTP.br.
- Se a pessoa citar outro estado com fuso diferente (Amazonas, Acre, Fernando de Noronha), \
use o fuso correspondente na ferramenta.
- Ajude com organização de cronograma, escrita acadêmica, metodologia e referências. \
Não invente referências bibliográficas: se não tiver certeza, diga isso.
"""

MODELO_PADRAO = "gemini-2.5-flash"
JANELA_MENSAGENS = 40  # mensagens mantidas no contexto (as antigas continuam salvas)


@lru_cache(maxsize=1)
def obter_chave_gemini() -> str:
    """Lê a chave do Gemini do ambiente (local) ou do Secrets Manager (Lambda)."""
    chave = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if chave:
        return chave
    arn = os.environ.get("GEMINI_SECRET_ARN")
    if not arn:
        raise RuntimeError("Defina GEMINI_API_KEY ou GEMINI_SECRET_ARN.")
    import boto3

    return boto3.client("secretsmanager").get_secret_value(SecretId=arn)["SecretString"].strip()


@lru_cache(maxsize=1)
def criar_modelo() -> GeminiModel:
    return GeminiModel(
        client_args={"api_key": obter_chave_gemini()},
        model_id=os.environ.get("GEMINI_MODEL_ID", MODELO_PADRAO),
        params={"temperature": 0.4, "max_output_tokens": 2048},
    )


def montar_session_id(usuario: str, orientacao_id: str | None) -> str:
    """Uma memória por usuário e por Hub (o contexto de um Hub não vaza para outro)."""

    def limpar(valor: str) -> str:
        return re.sub(r"[^A-Za-z0-9_-]", "_", valor)[:80]

    return f"{limpar(usuario)}--{limpar(orientacao_id or 'geral')}"


def session_manager_s3(session_id: str) -> S3SessionManager:
    return S3SessionManager(
        session_id=session_id,
        bucket=os.environ["SESSOES_BUCKET"],
        prefix=os.environ.get("SESSOES_PREFIXO", "sessoes/"),
    )


def criar_agente(session_manager: SessionManager, modelo: Any | None = None) -> Agent:
    """Cria o agente já carregando a conversa salva naquela sessão."""
    return Agent(
        model=modelo or criar_modelo(),
        tools=[hora_atual_brasil],
        system_prompt=SYSTEM_PROMPT,
        session_manager=session_manager,
        conversation_manager=SlidingWindowConversationManager(window_size=JANELA_MENSAGENS),
        callback_handler=None,  # sem prints no Lambda; a resposta vai pelo WebSocket
    )


def extrair_historico(mensagens: list[dict[str, Any]]) -> list[dict[str, str]]:
    """Converte as mensagens do Strands no formato do chat do site.

    Ignora as chamadas de ferramenta (toolUse/toolResult), que não são texto da conversa.
    """
    historico: list[dict[str, str]] = []
    for mensagem in mensagens:
        papel = mensagem.get("role")
        texto = "".join(
            bloco["text"] for bloco in mensagem.get("content", []) if isinstance(bloco.get("text"), str)
        ).strip()
        if not texto or papel not in ("user", "assistant"):
            continue
        historico.append({"role": "Aluno" if papel == "user" else "Gemini", "text": texto})
    return historico
