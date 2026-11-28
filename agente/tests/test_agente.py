from datetime import datetime, timezone

from strands.session import FileSessionManager

import agente
import hora
from modelo_falso import ModeloFalso


def novo_agente(pasta, session_id="aluno-1--hub-1"):
    return agente.criar_agente(
        FileSessionManager(session_id=session_id, storage_dir=str(pasta)), modelo=ModeloFalso()
    )


def test_lembra_mensagens_mesmo_depois_de_recriar_o_agente(tmp_path):
    primeiro = novo_agente(tmp_path)
    primeiro("Oi! Meu nome é Ana e pesquiso avaliação automática.")

    # Novo agente (como uma nova invocação da Lambda) com a mesma sessão.
    segundo = novo_agente(tmp_path)
    assert len(segundo.messages) == 2
    assert str(segundo("Qual é meu nome?")).strip() == "Seu nome é Ana."


def test_sessoes_diferentes_nao_compartilham_memoria(tmp_path):
    novo_agente(tmp_path, "aluno-1--hub-1")("Meu nome é Ana.")
    outro = novo_agente(tmp_path, "aluno-1--hub-2")
    assert str(outro("Qual é meu nome?")).strip() == "Não sei seu nome."


def test_pergunta_de_hora_usa_a_ferramenta_do_ntp_br(tmp_path, monkeypatch):
    instante = datetime(2026, 11, 23, 22, 54, 12, tzinfo=timezone.utc)
    monkeypatch.setattr(hora, "consultar_ntp_br", lambda timeout=3.0: instante)
    resposta = str(novo_agente(tmp_path)("Que horas são agora?"))
    assert "19:54:12 (horário de Brasília, UTC-3) — fonte: NTP.br" in resposta


def test_historico_ignora_chamadas_de_ferramenta(tmp_path, monkeypatch):
    monkeypatch.setattr(
        hora, "consultar_ntp_br", lambda timeout=3.0: datetime(2026, 1, 1, tzinfo=timezone.utc)
    )
    a = novo_agente(tmp_path)
    a("Meu nome é Ana.")
    a("Que horas são?")
    historico = agente.extrair_historico(a.messages)
    assert [m["role"] for m in historico] == ["Aluno", "Gemini", "Aluno", "Gemini"]
    assert historico[0]["text"] == "Meu nome é Ana."


def test_session_id_limpa_caracteres():
    assert agente.montar_session_id("abc-123", None) == "abc-123--geral"
    assert agente.montar_session_id("a/b", "p1 x") == "a_b--p1_x"
