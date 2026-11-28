from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import pytest

import hora
from hora import (
    HoraCerta,
    RespostaNtpInvalida,
    formatar_hora,
    hora_atual_brasil,
    interpretar_resposta_ntp,
)


def test_interpreta_resposta_real_do_ntp_br():
    # Resposta real de s.php?zone=-3: "19:54:12#1795474452635"
    instante = interpretar_resposta_ntp("19:54:12#1795474452635\n")
    assert instante == datetime(2026, 11, 23, 22, 54, 12, 635000, tzinfo=timezone.utc)
    local = instante.astimezone(ZoneInfo("America/Sao_Paulo"))
    assert local.strftime("%H:%M:%S") == "19:54:12"


@pytest.mark.parametrize("texto", ["", "19:54:12", "abc#123", "19:54:12#xyz", "1#2#3"])
def test_rejeita_respostas_invalidas(texto):
    with pytest.raises(RespostaNtpInvalida):
        interpretar_resposta_ntp(texto)


def test_formata_em_portugues_com_fuso():
    instante = datetime(2026, 11, 23, 22, 54, 12, tzinfo=timezone.utc)
    texto = formatar_hora(
        HoraCerta(instante.astimezone(ZoneInfo("America/Sao_Paulo")), "NTP.br", True),
        "America/Sao_Paulo",
    )
    assert texto == (
        "segunda-feira, 23/11/2026, 19:54:12 (horário de Brasília, UTC-3) — fonte: NTP.br"
    )


def test_outros_fusos_do_brasil(monkeypatch):
    instante = datetime(2026, 11, 23, 22, 54, 12, tzinfo=timezone.utc)
    monkeypatch.setattr(hora, "consultar_ntp_br", lambda timeout=3.0: instante)
    assert "18:54:12 (horário do Amazonas, UTC-4)" in hora_atual_brasil(fuso="America/Manaus")
    assert "17:54:12 (horário do Acre, UTC-5)" in hora_atual_brasil(fuso="America/Rio_Branco")
    # Fuso fora do Brasil cai para Brasília.
    assert "horário de Brasília" in hora_atual_brasil(fuso="Europe/Lisbon")


def test_usa_relogio_do_servidor_se_ntp_falhar(monkeypatch):
    def falha(timeout=3.0):
        raise OSError("sem rede")

    monkeypatch.setattr(hora, "consultar_ntp_br", falha)
    texto = hora_atual_brasil()
    assert "fonte: relógio do servidor" in texto
    assert "estimativa" in texto
