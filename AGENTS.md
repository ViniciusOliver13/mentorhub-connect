# MentorHub Connect (AcademiHub)

Plataforma de orientação acadêmica (aluno ↔ orientador): busca de professores,
painel de propostas e Hub compartilhado (cronograma, biblioteca, feedback, notas).
Dados de negócio ainda mock (`src/data/academihub.ts`); **autenticação real no
AWS Cognito** (login/cadastro em `/`, sessão via tokens no `localStorage`,
papel vindo dos grupos `Aluno`/`Professor`).

## Stack

- TanStack Start + TanStack Router (SSR, file-based routing em `src/routes/`)
- React 19, Vite 8, Tailwind CSS v4, shadcn/ui (Radix), Zod + react-hook-form
- Nitro (preset `aws-amplify`) para gerar o bundle de deploy da AWS Amplify Hosting

## Comandos

```sh
npm ci          # instalação reproduzível (usar APENAS npm; não há bun/yarn)
npm run dev     # dev server em http://localhost:8080
npm run build   # gera .amplify-hosting/ (deploy-manifest.json + static/ + compute/)
npm run lint    # eslint
npm run typecheck  # tsc --noEmit
npm run format  # prettier
node .amplify-hosting/compute/default/server.js  # smoke test do bundle SSR
```

## Convenções

- Rotas só em `src/routes/` (ver `src/routes/README.md`); `routeTree.gen.ts` é
  auto-gerado — não editar à mão.
- Shell raiz em `src/routes/__root.tsx` (mantenha `<Outlet />`).
- Componentes de UI em `src/components/ui/*` (shadcn); componentes de app em `src/components/`.
- Alias de import: `@/*` → `src/*` (via `tsconfig.json`).
- Erros SSR: `src/server.ts` + `src/lib/error-*.ts` — não remover o wrapper do servidor.

## Deploy (AWS Amplify Hosting)

- Push em `main` dispara o build no Amplify (config em `amplify.yml`).
- Artefato publicado: `.amplify-hosting/` (SSR via compute Node 20 + assets estáticos).
- Requer Node >= 20 (`engines` no `package.json`).

## Git

- Não reescrever histórico já publicado (sem force push, rebase, amend ou squash
  de commits que já estão no remoto).
