# Substituir a logo do AcademiHub

## Alterações
- Adicionar a imagem enviada aos recursos do site, preservando sua transparência e proporção.
- Criar um pequeno componente reutilizável da marca para manter tamanho e alinhamento consistentes.
- Substituir o ícone de livro atual pela nova logo:
  - no cabeçalho das páginas internas;
  - na apresentação da tela de entrada em computador;
  - no topo da tela de entrada em celular.
- Manter o nome “AcademiHub” ao lado da marca, sem alterar textos, cores ou funcionamento das telas.
- Gerar um favicon leve a partir da mesma imagem e substituir o ícone padrão da aba do navegador.

## Validação
- Conferir a tela de entrada e uma página interna em tamanhos de computador e celular.
- Confirmar que a imagem permanece nítida, sem distorção ou corte, e que o novo favicon é carregado.

## Detalhes técnicos
- A imagem principal será servida como recurso otimizado do projeto.
- O favicon será uma versão quadrada reduzida em `public/`, conforme exigido pelos navegadores.
