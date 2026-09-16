# AcademiHub — protótipo visual navegável

Protótipo em português do Brasil, com dados de exemplo, sem login real e sem banco de dados. Todas as telas navegáveis para validar o fluxo.

## Telas

1. **Entrada (/)** — apresentação curta do AcademiHub e formulário de acesso com abas "Entrar" e "Criar conta". No cadastro, escolha entre perfil Aluno ou Professor. Qualquer envio leva ao painel do perfil escolhido (simulado).
2. **Busca de professores (/professores)** — lista de orientadores com foto, área de pesquisa, linhas de interesse, vagas indicadas e disponibilidade. Busca por nome/tema e filtros por área. Cada card abre um perfil detalhado com botão "Enviar proposta", que abre um formulário (tema, resumo, mensagem) e mostra confirmação.
3. **Painel de propostas (/propostas)** — propostas enviadas pelo aluno com estados Aguardando, Aceita e Recusada. Na visão de professor, as propostas recebidas com ações Aceitar e Recusar (mudança visual imediata, sem persistência).
4. **Dashboard do Hub (/hub)** — espaço de orientação: cronograma de etapas com prazos, próximas entregas, progresso geral, atividades recentes e atalhos para biblioteca e feedback.
5. **Biblioteca e feedback (/hub/biblioteca)** — lista de referências em PDF com título, autor, data e etiquetas; área de envio simulada; painel de revisão de uma entrega com comentários do orientador em linha do tempo e campo para responder.

## Navegação

Cabeçalho fixo com Hub, Professores, Propostas, Biblioteca e um seletor de perfil (Aluno/Professor) para demonstrar as duas visões.

## Direção visual

Antes de construir, vou gerar três direções visuais para você escolher. A escolhida define cores, tipografia e densidade das telas.

## Notas técnicas

- Rotas TanStack: `index`, `professores`, `professores.$id`, `propostas`, `hub`, `hub.biblioteca`; cada rota com `head()` próprio (título e descrição em pt-BR).
- Dados de exemplo em `src/data/*.ts`; estados de proposta e comentários em estado local React — nada é salvo ao recarregar.
- Componentes shadcn já disponíveis (card, tabs, dialog, badge, progress, table); tokens semânticos em `src/styles.css`, sem cores fixas nos componentes.
- Nenhum backend, upload real ou autenticação nesta etapa; o envio de PDF é apenas visual.

## Próximo passo depois do protótipo

Ativar contas reais, propostas persistentes e upload de PDFs quando você quiser sair do protótipo.
