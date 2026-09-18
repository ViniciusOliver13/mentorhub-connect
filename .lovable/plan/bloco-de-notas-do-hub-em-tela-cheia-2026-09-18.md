# Bloco de Notas do Hub em tela cheia

Nova página dentro do Hub, dedicada às notas privadas compartilhadas entre orientador e orientando.

## O que muda

1. **Nova página `/hub/notas`** — abre em tela cheia, sem o painel de tarefas do Hub (sem cronograma, sem cartões laterais). Só o editor.
2. **Editor amplo e centralizado** — coluna de leitura confortável (estilo Notion/Google Docs), título da nota, área de escrita grande em papel claro, contagem de palavras e aviso "Salvo automaticamente" (visual, sem persistência nesta etapa do protótipo).
3. **Lista de notas na laterais do editor** — uma coluna estreita com as notas existentes (ex.: "Ideias para a metodologia", "Dúvidas da reunião de 12/09", "Trechos úteis dos PDFs"), com autor e data; clicar troca a nota exibida. Botão "Nova nota".
4. **Acesso pelo menu do Hub** — o cartão "Atalhos" do painel ganha o item "Bloco de notas", junto de Biblioteca de PDFs e Feedback da entrega. Botão "Voltar ao Hub" dentro da página, como nas outras páginas do Hub.
5. **Marca de privacidade** — indicação clara de que as notas são visíveis só para a dupla da orientação.

## Comportamento

- O seletor Aluno/Professor continua funcionando: as duas visões veem as mesmas notas, e a nota nova é atribuída a quem está escrevendo.
- Edições e novas notas valem durante a navegação e se perdem ao recarregar, como no resto do protótipo.

## Detalhes técnicos

- Nova rota `src/routes/hub.notas.tsx` com `createFileRoute("/hub/notas")` e `head()` próprio (título/descrição/og em pt-BR).
- Layout próprio em largura total, sem `PageShell`, para permitir a experiência de tela cheia; cabeçalho fixo do site permanece.
- Notas de exemplo adicionadas em `src/data/academihub.ts` (tipo `Nota`: id, titulo, conteudo, autor, atualizadoEm).
- Estado local com `useState` para nota selecionada, título e conteúdo; textarea auto-expansível.
- Link novo no cartão Atalhos de `src/routes/hub.index.tsx`.
- Verificação: typecheck e navegação no navegador em computador e celular.
