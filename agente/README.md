# Agente de IA do AcademiHub (Strands Agents)

Assistente de orientação acadêmica que responde no chat flutuante do Hub. Ele:

- usa o framework [Strands Agents](https://strandsagents.com) com o modelo **Gemini** (`gemini-2.5-flash`);
- **lembra das mensagens anteriores**, com uma memória por usuário e por Hub, salva no S3 (`S3SessionManager`);
- responde a **hora certa do Brasil** com a ferramenta `hora_atual_brasil`, que consulta o relógio oficial do
  NTP.br, a mesma fonte de <https://relogio.ntp.br/horacerta/glight.php>.

## Como funciona

```
Chat do site ──wss://…?token=<idToken>──▶ API Gateway WebSocket
                                          ├─ $connect → Lambda autorizadora (valida o JWT do Cognito)
                                          └─ chat / historico → Lambda do agente (Strands + Gemini)
                                                 ├─ memória: s3://<bucket>/sessoes/<usuário>--<hub>/
                                                 └─ tool hora_atual_brasil → relogio.ntp.br/horacerta/s.php
```

| Mensagem do site | Resposta |
|---|---|
| `{"action":"chat","message":"…","orientacaoId":"p1"}` | `{"resposta":"…"}` |
| `{"action":"historico","orientacaoId":"p1"}` | `{"historico":[{"role":"Aluno"\|"Gemini","text":"…"}]}` |
| qualquer erro | `{"erro":{"codigo":"…","mensagem":"…"}}` |

**Hora certa.** O NTP.br responde `HH:MM:SS#<epoch_ms>` (por exemplo, `19:54:12#1795474452635`). O agente usa o
timestamp oficial e converte para o fuso pedido: Brasília (padrão), Amazonas, Acre ou Noronha. Se o NTP.br não
responder, usa o relógio do servidor e avisa que a hora é estimada. O system prompt obriga o agente a usar a
ferramenta em qualquer pergunta de hora ou data.

## Estrutura

| Arquivo | Conteúdo |
|---|---|
| `src/chat/hora.py` | tool `hora_atual_brasil` e parse da resposta do NTP.br |
| `src/chat/agente.py` | criação do agente: modelo, system prompt, memória e janela de 40 mensagens |
| `src/chat/handler.py` | Lambda das rotas do WebSocket |
| `src/autorizador/autorizador.py` | Lambda que valida o idToken do Cognito |
| `cli.py` | chat no terminal, com memória em `.sessoes/` |
| `template.yaml` | infraestrutura (AWS SAM) |
| `tests/` | testes (pytest), sem rede e sem chave |

## Rodar localmente

```bash
cd agente
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
pytest                              # 28 testes, incluindo a memória entre execuções
export GEMINI_API_KEY=sua-chave     # https://aistudio.google.com/apikey
python cli.py                       # converse; feche e abra de novo: ele lembra
```

## Publicar na AWS

Pré-requisitos: AWS CLI configurada e SAM CLI.

```bash
cd agente
sam build
sam deploy --guided
```

O `sam deploy --guided` pede:

- `GeminiApiKey`: guardada no Secrets Manager.
- `CognitoUserPoolId` e `CognitoClientId`: os mesmos valores de `VITE_USER_POOL_ID` e `VITE_USER_POOL_CLIENT_ID` do site.
- `CognitoRegion`.

No fim, copie a saída **`WebSocketUrl`** para `VITE_GEMINI_WEBSOCKET_URL`, no `.env` do site e nas variáveis
de ambiente do Amplify. Depois disso, faça um novo build do site.

Se você mudar rotas no `template.yaml` depois do primeiro deploy, rode
`aws apigatewayv2 create-deployment --api-id <id> --stage-name prod` para publicar as rotas novas.
