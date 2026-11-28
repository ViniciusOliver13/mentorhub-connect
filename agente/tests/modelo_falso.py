"""Modelo roteirizado que fala o protocolo de streaming do Strands, para testes sem rede."""

from __future__ import annotations

import json
import re
from typing import Any

from strands.models.model import Model


def _texto(mensagem: dict[str, Any]) -> str:
    return "".join(b.get("text", "") for b in mensagem.get("content", []))


class ModeloFalso(Model):
    """- "hora" na pergunta: chama a tool hora_atual_brasil e repete o resultado.
    - "qual é meu nome": procura "meu nome é X" nas mensagens anteriores (prova da memória).
    - outros: responde "Anotado."
    """

    def __init__(self) -> None:
        self.config: dict[str, Any] = {"model_id": "falso"}
        self.chamadas = 0

    def update_config(self, **config: Any) -> None:
        self.config.update(config)

    def get_config(self) -> dict[str, Any]:
        return self.config

    async def structured_output(self, *args: Any, **kwargs: Any):  # pragma: no cover
        raise NotImplementedError
        yield

    async def stream(self, messages, tool_specs=None, system_prompt=None, **kwargs: Any):
        self.chamadas += 1
        ultima = messages[-1]
        resultado = next(
            (b["toolResult"] for b in ultima.get("content", []) if "toolResult" in b), None
        )
        pergunta = _texto(ultima).lower()

        yield {"messageStart": {"role": "assistant"}}
        if resultado is not None:
            texto = "".join(c.get("text", "") for c in resultado["content"])
            for evento in from_texto(f"Agora são {texto}"):
                yield evento
            yield {"messageStop": {"stopReason": "end_turn"}}
            return
        if "hora" in pergunta:
            yield {
                "contentBlockStart": {
                    "start": {"toolUse": {"toolUseId": "t1", "name": "hora_atual_brasil"}}
                }
            }
            yield {"contentBlockDelta": {"delta": {"toolUse": {"input": json.dumps({})}}}}
            yield {"contentBlockStop": {}}
            yield {"messageStop": {"stopReason": "tool_use"}}
            return
        if "qual é meu nome" in pergunta:
            anteriores = " ".join(_texto(m) for m in messages[:-1])
            achado = re.search(r"meu nome é (\w+)", anteriores, re.IGNORECASE)
            resposta = f"Seu nome é {achado.group(1)}." if achado else "Não sei seu nome."
        else:
            resposta = "Anotado."
        for evento in from_texto(resposta):
            yield evento
        yield {"messageStop": {"stopReason": "end_turn"}}


def from_texto(texto: str):
    # Gerador síncrono de eventos de um bloco de texto.
    return iter(
        [
            {"contentBlockDelta": {"delta": {"text": texto}}},
            {"contentBlockStop": {}},
        ]
    )
