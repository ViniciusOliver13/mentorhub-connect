"""Tool do agente: hora certa oficial do Brasil, consultada no NTP.br.

A página https://relogio.ntp.br/horacerta/glight.php busca a hora em
`s.php?zone=<fuso>&ltime=<epoch_ms>`, que responde `HH:MM:SS#<epoch_ms do NTP.br>`.
Usamos o timestamp oficial (UTC) e convertemos para o fuso brasileiro pedido.
"""

from __future__ import annotations

import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from strands import tool

URL_NTP_BR = "https://relogio.ntp.br/horacerta/s.php"
TIMEOUT_SEGUNDOS = 3.0

# Fusos oficiais do Brasil (sem horário de verão desde 2019).
FUSOS_BRASIL: dict[str, str] = {
    "America/Sao_Paulo": "horário de Brasília",
    "America/Manaus": "horário do Amazonas",
    "America/Rio_Branco": "horário do Acre",
    "America/Noronha": "horário de Fernando de Noronha",
}

DIAS_SEMANA = [
    "segunda-feira",
    "terça-feira",
    "quarta-feira",
    "quinta-feira",
    "sexta-feira",
    "sábado",
    "domingo",
]


class RespostaNtpInvalida(ValueError):
    """A resposta do NTP.br não está no formato `HH:MM:SS#epoch_ms`."""


@dataclass(frozen=True)
class HoraCerta:
    instante: datetime  # com fuso
    fonte: str  # "NTP.br" ou "relógio do servidor"
    oficial: bool


def interpretar_resposta_ntp(texto: str) -> datetime:
    """Converte `HH:MM:SS#1795474452635` no instante UTC do timestamp oficial."""
    partes = texto.strip().split("#")
    if len(partes) != 2:
        raise RespostaNtpInvalida(f"Resposta inesperada do NTP.br: {texto!r}")
    visivel, timestamp = partes
    if len(visivel) != 8 or visivel[2] != ":" or visivel[5] != ":":
        raise RespostaNtpInvalida(f"Hora inválida na resposta do NTP.br: {visivel!r}")
    try:
        epoch_ms = int(timestamp)
    except ValueError as erro:
        raise RespostaNtpInvalida(f"Timestamp inválido do NTP.br: {timestamp!r}") from erro
    return datetime.fromtimestamp(epoch_ms / 1000, tz=timezone.utc)


def consultar_ntp_br(timeout: float = TIMEOUT_SEGUNDOS) -> datetime:
    """Busca a hora oficial no NTP.br e devolve o instante em UTC."""
    agora_ms = int(time.time() * 1000)
    url = f"{URL_NTP_BR}?zone=-3&ltime={agora_ms}"
    requisicao = urllib.request.Request(url, headers={"User-Agent": "AcademiHub-Agente/1.0"})
    with urllib.request.urlopen(requisicao, timeout=timeout) as resposta:  # noqa: S310 (URL fixa)
        texto = resposta.read().decode("utf-8", errors="replace")
    return interpretar_resposta_ntp(texto)


def obter_hora_certa(fuso: str = "America/Sao_Paulo") -> HoraCerta:
    """Hora no fuso pedido; usa o relógio do servidor se o NTP.br não responder."""
    zona = ZoneInfo(fuso)
    try:
        return HoraCerta(consultar_ntp_br().astimezone(zona), "NTP.br", oficial=True)
    except (OSError, urllib.error.URLError, RespostaNtpInvalida):
        return HoraCerta(datetime.now(tz=zona), "relógio do servidor", oficial=False)


def formatar_hora(hora: HoraCerta, fuso: str) -> str:
    instante = hora.instante
    deslocamento = instante.utcoffset()
    horas_utc = int(deslocamento.total_seconds() // 3600) if deslocamento else 0
    texto = (
        f"{DIAS_SEMANA[instante.weekday()]}, {instante:%d/%m/%Y}, {instante:%H:%M:%S} "
        f"({FUSOS_BRASIL.get(fuso, fuso)}, UTC{horas_utc:+d}) — fonte: {hora.fonte}"
    )
    if not hora.oficial:
        texto += ". Atenção: o NTP.br não respondeu, então esta hora é uma estimativa."
    return texto


@tool
def hora_atual_brasil(fuso: str = "America/Sao_Paulo") -> str:
    """Retorna a data e a hora certas de agora no Brasil, consultando o relógio oficial do NTP.br.

    Use sempre que o usuário perguntar a hora, a data, o dia da semana ou quanto tempo falta
    para algo. Nunca responda a hora de memória.

    Args:
        fuso: Fuso brasileiro: "America/Sao_Paulo" (Brasília, padrão), "America/Manaus"
            (Amazonas), "America/Rio_Branco" (Acre) ou "America/Noronha" (Fernando de Noronha).
    """
    if fuso not in FUSOS_BRASIL:
        fuso = "America/Sao_Paulo"
    return formatar_hora(obter_hora_certa(fuso), fuso)
