"""Converse com o agente no terminal, sem AWS.

Uso:
    export GEMINI_API_KEY=...        # chave do Google AI Studio
    python cli.py                     # sessão "local--geral"
    python cli.py --sessao ana        # outra memória

A conversa fica salva em agente/.sessoes/ (FileSessionManager): feche e abra de novo
o programa e o agente continua lembrando do que foi dito.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ / "src" / "chat"))

from strands.session import FileSessionManager  # noqa: E402

import agente  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Chat com o agente do AcademiHub")
    parser.add_argument("--sessao", default="local", help="nome da memória a usar")
    args = parser.parse_args()

    session_id = agente.montar_session_id(args.sessao, None)
    gestor = FileSessionManager(session_id=session_id, storage_dir=str(RAIZ / ".sessoes"))
    bot = agente.criar_agente(gestor)

    anteriores = agente.extrair_historico(bot.messages)
    print(f"Sessão '{session_id}' — {len(anteriores)} mensagens na memória. Ctrl+C para sair.\n")
    for m in anteriores[-6:]:
        print(f"  {'Você' if m['role'] == 'Aluno' else 'Agente'}: {m['text']}")
    if anteriores:
        print()

    while True:
        try:
            pergunta = input("Você: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nAté logo!")
            return
        if pergunta:
            print(f"Agente: {str(bot(pergunta)).strip()}\n")


if __name__ == "__main__":
    main()
