# Plano: contraste, foco e indicadores de interação

Reforçar a acessibilidade do AcademiHub em três frentes, mantendo a identidade visual (papel quente, azul-tinta, terracota, Roboto) e sem mudar nenhum conteúdo ou fluxo.

## 1. Contraste

- **Texto auxiliar mais escuro**: escurecer levemente o tom do texto secundário (muted-foreground, hoje cinza-azulado médio) para passar com folga no contraste mínimo sobre o fundo papel — tanto no tema claro quanto no escuro.
- **Placeholders legíveis**: no Bloco de notas, os textos de dica ("Título da nota", conteúdo) usam o tom secundário a 50% de opacidade, fraco demais; subir para o tom secundário pleno.
- **Selos de estado**: revisar as pílulas (Aguardando, Aceita, Recusada, Atrasada etc.) garantindo texto escuro o suficiente sobre o fundo colorido suave.

## 2. Estados de foco (navegação por teclado)

- **Anel de foco visível em tudo**: hoje os botões usam um anel fino de 1px; padronizar anel de 2px na cor terracota com leve afastamento, visível sobre qualquer fundo.
- **Cobrir o que não tem foco hoje**: links do menu superior, botões do seletor Aluno/Professor, chips de filtro de área, botão "Só com vagas", itens da lista de notas e os campos do editor do Bloco de notas (que hoje escondem o contorno sem substituto) ganham indicador de foco claro.

## 3. Indicadores de interação

- **Botão de ícone sem nome**: o botão de ícone no topo (versão celular) não tem nome acessível; adicionar rótulo ("Ir para Professores").
- **Botões de alternância anunciam o estado**: seletor Aluno/Professor, chips de área e "Só com vagas" passam a informar quando estão ativos (aria-pressed), não só pela cor.
- **Alvos de toque maiores no celular**: o botão de ícone do topo e as opções do seletor de perfil ficam com altura mínima confortável para o toque.
- **Altura de tela no celular**: trocar a altura de viewport fixa pela variante dinâmica (dvh) para não cortar conteúdo com a barra do navegador móvel.

## Arquivos técnicos

- `src/styles.css` — tons de texto secundário (claro/escuro) e utilitário de anel de foco padronizado.
- `src/components/ui/button.tsx` — anel de foco 2px e alvo de toque do botão de ícone.
- `src/components/AppHeader.tsx` — foco nos links do menu e no seletor de perfil, rótulo no botão de ícone, min-h-dvh no PageShell.
- `src/routes/hub.notas.tsx` — placeholders legíveis e foco visível nos campos do editor; foco nos itens da lista.
- `src/routes/professores.index.tsx` e `src/routes/index.tsx` — aria-pressed e foco nos chips/seletores.
- `src/components/EstadoBadge.tsx` — ajuste fino de contraste das pílulas, se necessário.

## Verificação

Typecheck + rodada no navegador (computador e celular) navegando por Tab para conferir o anel de foco e checando o console sem erros.
