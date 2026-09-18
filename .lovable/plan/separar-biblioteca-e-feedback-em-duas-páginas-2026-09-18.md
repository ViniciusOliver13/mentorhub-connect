# Separar Biblioteca e Feedback em duas páginas

## Contexto atual
- `/hub/biblioteca` (`src/routes/hub.biblioteca.tsx`) usa abas: "Biblioteca" (referências PDF) e "Revisão e feedback" (comentários da entrega).
- Atalhos no Hub (`src/routes/hub.index.tsx`) apontam para `/hub/biblioteca` e `/hub/biblioteca#feedback`.

## Mudanças

### 1. Nova página `/hub/feedback`
- Criar `src/routes/hub.feedback.tsx` com `createFileRoute("/hub/feedback")`.
- Mover para ela todo o conteúdo da aba "Revisão e feedback": card da entrega em revisão (título, arquivo, páginas, data, estado, botão Abrir PDF), formulário de comentário e linha do tempo de comentários (estado local, mesmo comportamento de hoje).
- `head()` próprio: título "Feedback da entrega — AcademiHub" + descrição/og em pt-BR.
- PageShell: eyebrow "Hub compartilhado", título "Feedback da entrega", botão "Voltar ao Hub".

### 2. Página `/hub/biblioteca` fica só com a Biblioteca
- Em `src/routes/hub.biblioteca.tsx`: remover abas (`Tabs`), manter apenas busca, botão "Enviar PDF", área de arrastar PDFs e lista de referências.
- Remover imports de `Tabs*`, `Textarea`, `usePerfil`, `comentariosIniciais`, `entrega` e o estado de comentários.
- Atualizar `head()`: título "Biblioteca — AcademiHub" + descrição/og próprios.
- PageShell: título "Biblioteca", descrição só sobre referências; manter "Voltar ao Hub".

### 3. Ajustar links existentes
- `src/routes/hub.index.tsx`: "Biblioteca de PDFs" → `/hub/biblioteca` (sem mudança); "Feedback da entrega" → `/hub/feedback` (remover `hash="feedback"`).

### 4. Validação
- `bunx tsgo --noEmit -p tsconfig.json`.
- Playwright: abrir `/hub`, `/hub/biblioteca` e `/hub/feedback`; confirmar que cada página carrega (200), conteúdo correto, links dos Atalhos funcionam, sem erros de console.
