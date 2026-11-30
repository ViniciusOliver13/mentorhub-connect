# Persistência do AcademiHub na AWS

Este stack publica a API HTTP de negócio em uma Lambda Python com autenticação
Cognito, uma tabela DynamoDB sob demanda com recuperação pontual e um bucket S3
privado para anexos. A tabela e o bucket são retidos quando o stack é
removido. A origem informada no deploy permite que o navegador use URLs assinadas
para enviar e baixar arquivos.

## Deploy

Use um perfil AWS com sessão válida e selecione a região onde a API de negócio
será hospedada. Execute a partir de `backend/`.

```sh
aws sts get-caller-identity --profile default
sam validate --lint
sam build
sam deploy --guided --profile default --capabilities CAPABILITY_IAM
```

No deploy guiado, use um nome de stack como `academihub-backend-dev`. Em
`OrigemFrontend`, informe a origem exata do ambiente que usará o bucket, como
`http://localhost:8080` em desenvolvimento. Informe também o ID do User Pool e o ID do cliente que o front usa em
`CognitoUserPoolId` e `CognitoClientId`. Use a mesma região do User Pool.
Se a conta não permitir criar papéis IAM, informe em `LambdaRoleArn` um
papel de execução existente aprovado para essa API. Ele precisa confiar no
serviço Lambda e permitir as ações do recurso `ApiRole` neste template.

Os outputs `NomeTabela`, `NomeBucket` e `ApiUrl` identificam os recursos.
Configure `VITE_HUB_API_URL` com `ApiUrl` e reinicie o Vite. Para publicar no
Amplify, configure a variável nesse ambiente e inclua sua origem no deploy.

## Padrões de acesso

| Chave de partição | Chave de ordenação | Uso |
|---|---|---|
| `USUARIO#<sub>` | `PERFIL_PROFESSOR` | Metadados de perfil do professor em `PERFIL_PROFESSOR` |
| `USUARIO#<sub>` | `PROPOSTA#<id>` | Listagem de propostas do participante |
| `PROPOSTA#<id>` | `META` | Estado canônico, participantes e justificativa |
| `ALUNO#<sub>` | `PENDENTE#<professorSub>` | Bloqueio de proposta pendente duplicada |
| `USUARIO#<sub>` | `ORIENTACAO#<id>` | Listagem de orientações do participante |
| `ORIENTACAO#<id>` | `META` | Participantes e categoria do Hub |
| `ORIENTACAO#<id>` | `<RECURSO>#<id>` | Etapas, atividades, referências, entregas, comentários e notas |
| `USUARIO#<sub>` | `NOTIFICACAO#<id>` | Avisos privados |
| `ARQUIVO#<id>` | `META` | Metadados, vínculo, dono e chave do objeto S3 |

O envio grava a proposta, os vínculos dos participantes, a notificação e o
bloqueio contra duplicatas em uma transação. No aceite, a mesma transação libera
o bloqueio, atualiza a proposta e cria o Hub. Cada operação do Hub verifica o
vínculo com o usuário autenticado.

O catálogo lista as contas confirmadas e habilitadas do grupo Professor no
Cognito. Metadados de atuação podem ser lidos do item de perfil, quando existir.
Arquivos usam URLs assinadas de cinco minutos, no limite atual de 10 MB.
O acesso a anexos vinculados segue as permissões da proposta ou orientação.
