# MentorHub Connect

## 1. Descrição do Problema a ser Solucionado

O processo de orientação acadêmica nas instituições de ensino superior enfrenta sérios gargalos devido à descentralização e fragmentação das ferramentas de comunicação e gestão. Alunos frequentemente encontram barreiras para identificar orientadores disponíveis e alinhados às suas áreas de interesse, enquanto professores lidam com sobrecarga de canais (e-mails, mensagens, reuniões informais), perda de prazos de entregas e ausência de um histórico auditável do progresso científico. A plataforma soluciona este problema ao atuar em duas frentes integradas:

1. **Rede de Conexão ("Match"):** Aproxima estudantes e orientadores de forma estruturada.

2. **Espaço de Trabalho Compartilhado (Hub):** Centraliza e organiza o cronograma de atividades, o repositório de referências em PDF e os feedbacks em um ambiente digital exclusivo e logicamente isolado.

## As 5 telas mais importantes do AcademiHub

Se eu tivesse que resumir as principais para o produto, seriam:

1. Login / Cadastro

2. Busca de professores

3. Painel de propostas

4. Dashboard do Hub

5. Biblioteca + Revisão + Feedback

## Development

Requer [Node.js](https://nodejs.org) >= 20 e npm — [instale com nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm ci
npm run dev        # http://localhost:8080
```

Para habilitar o chat Gemini no Hub, configure `VITE_GEMINI_CHAT_URL` com a
URL HTTP do endpoint do API Gateway (por exemplo,
`https://<api-id>.execute-api.<region>.amazonaws.com/v1/chat`) no ambiente local
e nas variáveis de ambiente do Amplify. O chat usa a sessão Cognito existente e
envia o ID token no cabeçalho `Authorization` e o `sub` do usuário em `sessionId`.

Para carregar e atualizar o perfil, configure `VITE_PROFILE_API_URL` com a URL
HTTPS base do API Gateway, incluindo o stage quando aplicável (por exemplo,
`https://<api-id>.execute-api.<region>.amazonaws.com/dev`) no ambiente local e
nas variáveis de ambiente do Amplify. O frontend usa `GET /profile`, que retorna
`{ "perfil": { "nome": "...", "email": "...", "telefone": "...", "curso": "...", "bio": "..." }, "avatarDataUrl": "..." }`,
e `PUT /profile`, que envia esses campos junto com `imageBase64` e `contentType`.
Sem uma nova foto, `imageBase64` é `null` e `contentType` usa `image/jpeg`.
Ambas as operações enviam o ID token do Cognito em
`Authorization: Bearer <id_token>`. O email é exibido como somente leitura.

Demais comandos:

```sh
npm run lint        # eslint
npm run typecheck   # tsc --noEmit
npm run format      # prettier
npm run build       # gera o artefato de deploy em .amplify-hosting/
```

## Deploy (AWS Amplify Hosting)

O build (`npm run build`) gera `.amplify-hosting/` no formato da
[deployment specification do Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-deployment-specification.html):

```
.amplify-hosting/
├── deploy-manifest.json   # rotas + compute (nodejs20.x)
├── static/                # assets e HTML estáticos
└── compute/default/       # servidor SSR (node server.js)
```

1. No [console do Amplify](https://console.aws.amazon.com/amplify/): **Create new app** → **Host web app** → conectar o repositório GitHub → branch `main`.
2. O build settings detecta automaticamente o `amplify.yml` da raiz (Node 20 + `npm ci` + `npm run build`).
3. A cada push em `main` o Amplify publica a nova versão (SSR + assets estáticos).

Smoke test local do bundle de produção:

```sh
npm run build
node .amplify-hosting/compute/default/server.js
```
