export type Perfil = "aluno" | "professor";

export type Professor = {
  id: string;
  nome: string;
  titulo: string;
  instituicao: string;
  area: string;
  linhas: string[];
  vagas: number;
  vagasTotais: number;
  orientandos: number;
  nota: string;
  resumo: string;
  publicacoes: { titulo: string; veiculo: string; ano: number }[];
  iniciais: string;
};

export const AREAS = [
  "Todas as áreas",
  "Computação",
  "Engenharia",
  "Saúde",
  "Ciências Humanas",
  "Ciências Exatas",
] as const;

export const professores: Professor[] = [
  {
    id: "ana-ribeiro",
    nome: "Ana Ribeiro",
    titulo: "Profa. Dra.",
    instituicao: "Instituto de Computação",
    area: "Computação",
    linhas: ["Aprendizado de máquina", "Processamento de linguagem natural", "Ética em IA"],
    vagas: 2,
    vagasTotais: 5,
    orientandos: 3,
    nota: "Responde propostas em até 3 dias",
    resumo:
      "Pesquisa modelos de linguagem aplicados à educação, com foco em avaliação automática de textos acadêmicos e vieses em sistemas de recomendação.",
    publicacoes: [
      { titulo: "Avaliação automática de resumos científicos", veiculo: "SBC Journal", ano: 2025 },
      {
        titulo: "Vieses em recomendação acadêmica",
        veiculo: "Revista Brasileira de Informática",
        ano: 2024,
      },
    ],
    iniciais: "AR",
  },
  {
    id: "carlos-mendes",
    nome: "Carlos Mendes",
    titulo: "Prof. Dr.",
    instituicao: "Escola de Engenharia",
    area: "Engenharia",
    linhas: ["Energias renováveis", "Sistemas embarcados", "Eficiência energética"],
    vagas: 1,
    vagasTotais: 4,
    orientandos: 3,
    nota: "Aceita coorientação com outros departamentos",
    resumo:
      "Coordena laboratório de microgeração solar e trabalha com instrumentação de baixo custo para monitoramento de consumo em campus universitários.",
    publicacoes: [
      { titulo: "Microgeração solar em campi públicos", veiculo: "Energy Reports", ano: 2025 },
      {
        titulo: "Sensores de baixo custo para consumo elétrico",
        veiculo: "IEEE LA Transactions",
        ano: 2023,
      },
    ],
    iniciais: "CM",
  },
  {
    id: "juliana-alves",
    nome: "Juliana Alves",
    titulo: "Profa. Dra.",
    instituicao: "Faculdade de Enfermagem",
    area: "Saúde",
    linhas: ["Saúde coletiva", "Atenção primária", "Pesquisa qualitativa"],
    vagas: 3,
    vagasTotais: 6,
    orientandos: 3,
    nota: "Prioriza projetos com trabalho de campo",
    resumo:
      "Investiga itinerários terapêuticos na atenção primária e métodos qualitativos aplicados à avaliação de programas de saúde da família.",
    publicacoes: [
      {
        titulo: "Itinerários terapêuticos na atenção básica",
        veiculo: "Cadernos de Saúde Pública",
        ano: 2026,
      },
      {
        titulo: "Escuta qualificada e adesão ao tratamento",
        veiculo: "Revista de Saúde Coletiva",
        ano: 2024,
      },
    ],
    iniciais: "JA",
  },
  {
    id: "marcos-tavares",
    nome: "Marcos Tavares",
    titulo: "Prof. Dr.",
    instituicao: "Departamento de História",
    area: "Ciências Humanas",
    linhas: ["História urbana", "Memória e arquivos", "Historiografia brasileira"],
    vagas: 0,
    vagasTotais: 3,
    orientandos: 3,
    nota: "Sem vagas neste semestre",
    resumo:
      "Estuda a formação de bairros populares no Nordeste a partir de acervos municipais, com ênfase em fontes cartográficas e história oral.",
    publicacoes: [
      {
        titulo: "Cartografias da cidade informal",
        veiculo: "Revista Brasileira de História",
        ano: 2025,
      },
      { titulo: "Arquivos municipais e memória urbana", veiculo: "Anais do ANPUH", ano: 2023 },
    ],
    iniciais: "MT",
  },
  {
    id: "beatriz-lima",
    nome: "Beatriz Lima",
    titulo: "Profa. Dra.",
    instituicao: "Instituto de Matemática",
    area: "Ciências Exatas",
    linhas: ["Estatística aplicada", "Modelagem bayesiana", "Séries temporais"],
    vagas: 2,
    vagasTotais: 4,
    orientandos: 2,
    nota: "Exige base em estatística inferencial",
    resumo:
      "Trabalha com modelos bayesianos hierárquicos aplicados a dados educacionais e séries temporais de indicadores públicos.",
    publicacoes: [
      {
        titulo: "Modelos hierárquicos para dados escolares",
        veiculo: "Bayesian Analysis",
        ano: 2025,
      },
      { titulo: "Previsão de indicadores municipais", veiculo: "Pesquisa Operacional", ano: 2024 },
    ],
    iniciais: "BL",
  },
  {
    id: "rafael-souza",
    nome: "Rafael Souza",
    titulo: "Prof. Dr.",
    instituicao: "Instituto de Computação",
    area: "Computação",
    linhas: ["Engenharia de software", "Testes automatizados", "Times ágeis"],
    vagas: 1,
    vagasTotais: 3,
    orientandos: 2,
    nota: "Reuniões semanais obrigatórias",
    resumo:
      "Pesquisa práticas de qualidade em times distribuídos e o efeito de testes automatizados sobre a manutenção de sistemas legados.",
    publicacoes: [
      {
        titulo: "Dívida técnica em sistemas públicos",
        veiculo: "Journal of Systems and Software",
        ano: 2026,
      },
      { titulo: "Testes e retrabalho em times ágeis", veiculo: "SBES", ano: 2024 },
    ],
    iniciais: "RS",
  },
];

export type EstadoProposta = "aguardando" | "aceita" | "recusada";

export type Proposta = {
  id: string;
  professorId: string;
  professor: string;
  aluno: string;
  curso: string;
  tema: string;
  resumo: string;
  enviadaEm: string;
  estado: EstadoProposta;
};

export const propostasEnviadas: Proposta[] = [
  {
    id: "p1",
    professorId: "ana-ribeiro",
    professor: "Profa. Dra. Ana Ribeiro",
    aluno: "Antonio Vinícius Oliveira",
    curso: "Ciência da Computação — 7º semestre",
    tema: "Avaliação automática de resumos de TCC com modelos de linguagem",
    resumo:
      "Comparar rubricas humanas e automáticas na avaliação de resumos de trabalhos de conclusão de curso.",
    enviadaEm: "02/09/2026",
    estado: "aceita",
  },
  {
    id: "p2",
    professorId: "beatriz-lima",
    professor: "Profa. Dra. Beatriz Lima",
    aluno: "Antonio Vinícius Oliveira",
    curso: "Ciência da Computação — 7º semestre",
    tema: "Modelagem bayesiana de evasão em cursos noturnos",
    resumo: "Estimar fatores associados à evasão usando dados históricos da instituição.",
    enviadaEm: "10/09/2026",
    estado: "aguardando",
  },
  {
    id: "p3",
    professorId: "marcos-tavares",
    professor: "Prof. Dr. Marcos Tavares",
    aluno: "Antonio Vinícius Oliveira",
    curso: "Ciência da Computação — 7º semestre",
    tema: "Digitalização de acervos cartográficos municipais",
    resumo: "Pipeline de digitalização e indexação de mapas históricos.",
    enviadaEm: "28/08/2026",
    estado: "recusada",
  },
];

export const propostasRecebidas: Proposta[] = [
  {
    id: "r1",
    professorId: "ana-ribeiro",
    professor: "Profa. Dra. Ana Ribeiro",
    aluno: "Marina Costa",
    curso: "Engenharia de Software — 6º semestre",
    tema: "Detecção de plágio em relatórios de laboratório",
    resumo: "Uso de similaridade semântica para apoiar a correção de relatórios em turmas grandes.",
    enviadaEm: "12/09/2026",
    estado: "aguardando",
  },
  {
    id: "r2",
    professorId: "ana-ribeiro",
    professor: "Profa. Dra. Ana Ribeiro",
    aluno: "Pedro Henrique Dias",
    curso: "Ciência de Dados — 8º semestre",
    tema: "Recomendação de orientadores por afinidade temática",
    resumo:
      "Construir um modelo de afinidade entre linhas de pesquisa e temas propostos por alunos.",
    enviadaEm: "09/09/2026",
    estado: "aguardando",
  },
  {
    id: "r3",
    professorId: "ana-ribeiro",
    professor: "Profa. Dra. Ana Ribeiro",
    aluno: "Antonio Vinícius Oliveira",
    curso: "Ciência da Computação — 7º semestre",
    tema: "Avaliação automática de resumos de TCC com modelos de linguagem",
    resumo: "Comparar rubricas humanas e automáticas na avaliação de resumos.",
    enviadaEm: "02/09/2026",
    estado: "aceita",
  },
];

export type EstadoEtapa = "concluida" | "em_andamento" | "pendente" | "atrasada";

export const etapas: {
  id: string;
  titulo: string;
  descricao: string;
  prazo: string;
  estado: EstadoEtapa;
}[] = [
  {
    id: "e1",
    titulo: "Definição do tema e escopo",
    descricao: "Documento de uma página com pergunta de pesquisa e delimitação.",
    prazo: "05/09/2026",
    estado: "concluida",
  },
  {
    id: "e2",
    titulo: "Revisão bibliográfica preliminar",
    descricao: "Fichamento de 12 referências e mapa conceitual.",
    prazo: "26/09/2026",
    estado: "em_andamento",
  },
  {
    id: "e3",
    titulo: "Protocolo metodológico",
    descricao: "Descrição do corpus, métricas e procedimento de validação.",
    prazo: "14/09/2026",
    estado: "atrasada",
  },
  {
    id: "e4",
    titulo: "Qualificação",
    descricao: "Apresentação de 20 minutos para a banca interna.",
    prazo: "24/10/2026",
    estado: "pendente",
  },
  {
    id: "e5",
    titulo: "Coleta e análise de resultados",
    descricao: "Execução dos experimentos e tabelas comparativas.",
    prazo: "21/11/2026",
    estado: "pendente",
  },
  {
    id: "e6",
    titulo: "Entrega da versão final",
    descricao: "Texto completo revisado e ficha catalográfica.",
    prazo: "12/12/2026",
    estado: "pendente",
  },
];

export const atividades = [
  {
    id: "a1",
    autor: "Profa. Dra. Ana Ribeiro",
    acao: 'comentou na entrega "Revisão bibliográfica v2"',
    quando: "hoje, 14:20",
  },
  {
    id: "a2",
    autor: "Você",
    acao: "enviou o arquivo protocolo-metodologico.pdf",
    quando: "ontem, 22:05",
  },
  {
    id: "a3",
    autor: "Profa. Dra. Ana Ribeiro",
    acao: 'adicionou a referência "Automated Essay Scoring: a survey"',
    quando: "14/09, 09:12",
  },
  {
    id: "a4",
    autor: "Você",
    acao: 'concluiu a etapa "Definição do tema e escopo"',
    quando: "05/09, 18:40",
  },
];

export type Referencia = {
  id: string;
  titulo: string;
  autores: string;
  ano: number;
  paginas: number;
  etiquetas: string[];
  enviadoPor: string;
  lido: boolean;
};

export const referencias: Referencia[] = [
  {
    id: "b1",
    titulo: "Automated Essay Scoring: a survey of the state of the art",
    autores: "Ke, Z.; Ng, V.",
    ano: 2019,
    paginas: 9,
    etiquetas: ["avaliação automática", "revisão"],
    enviadoPor: "Profa. Ana Ribeiro",
    lido: true,
  },
  {
    id: "b2",
    titulo: "Rubricas analíticas na avaliação de textos acadêmicos",
    autores: "Fernandes, L.; Prado, M.",
    ano: 2023,
    paginas: 18,
    etiquetas: ["rubricas", "metodologia"],
    enviadoPor: "Você",
    lido: true,
  },
  {
    id: "b3",
    titulo: "Concordância entre avaliadores humanos e modelos de linguagem",
    autores: "Souza, R.; Kim, H.",
    ano: 2025,
    paginas: 14,
    etiquetas: ["validação", "métricas"],
    enviadoPor: "Profa. Ana Ribeiro",
    lido: false,
  },
  {
    id: "b4",
    titulo: "Corpus de resumos de TCC em português: construção e limites",
    autores: "Alencar, P.",
    ano: 2024,
    paginas: 11,
    etiquetas: ["corpus", "português"],
    enviadoPor: "Você",
    lido: false,
  },
  {
    id: "b5",
    titulo: "Ética e transparência em avaliação assistida por IA",
    autores: "Machado, T.; Vieira, C.",
    ano: 2026,
    paginas: 7,
    etiquetas: ["ética", "discussão"],
    enviadoPor: "Profa. Ana Ribeiro",
    lido: false,
  },
];

export type Comentario = {
  id: string;
  autor: string;
  papel: "Orientadora" | "Aluno";
  quando: string;
  trecho?: string;
  texto: string;
};

export const comentariosIniciais: Comentario[] = [
  {
    id: "c1",
    autor: "Profa. Dra. Ana Ribeiro",
    papel: "Orientadora",
    quando: "hoje, 14:20",
    trecho: "seção 2.1 — página 4",
    texto:
      "A definição de rubrica está confusa. Separe rubrica analítica de rubrica holística e cite Fernandes & Prado (2023) explicitamente.",
  },
  {
    id: "c2",
    autor: "Antonio Vinícius Oliveira",
    papel: "Aluno",
    quando: "hoje, 15:02",
    texto: "Combinado. Reescrevo o parágrafo e devolvo a versão 3 até quinta.",
  },
  {
    id: "c3",
    autor: "Profa. Dra. Ana Ribeiro",
    papel: "Orientadora",
    quando: "14/09, 09:15",
    trecho: "seção 3 — método",
    texto:
      "Falta descrever como o corpus foi anonimizado. Isso vai ser cobrado na qualificação, deixe explícito.",
  },
];

export const entrega = {
  titulo: "Revisão bibliográfica v2",
  arquivo: "revisao-bibliografica-v2.pdf",
  enviadoEm: "13/09/2026, 22:05",
  paginas: 16,
  estado: "Em revisão",
};

export type Nota = {
  id: string;
  titulo: string;
  conteudo: string;
  autor: string;
  atualizadoEm: string;
};

export const notasIniciais: Nota[] = [
  {
    id: "n1",
    titulo: "Ideias para a metodologia",
    autor: "Antonio Vinícius Oliveira",
    atualizadoEm: "hoje, 16:40",
    conteudo:
      "Corpus: 480 resumos de TCC do curso, coletados entre 2019 e 2025.\n\nPré-processamento\n- remover identificação de autor e orientador\n- normalizar acentuação e caixa\n- descartar resumos com menos de 80 palavras\n\nAvaliação\nComparar a nota automática com a nota de dois avaliadores humanos. Medir concordância com kappa de Cohen e discutir os casos em que o modelo e os avaliadores discordam por mais de um ponto.\n\nDúvida para a próxima reunião: vale usar rubrica analítica por critério (clareza, método, resultado) em vez de nota única?",
  },
  {
    id: "n2",
    titulo: "Dúvidas da reunião de 12/09",
    autor: "Profa. Dra. Ana Ribeiro",
    atualizadoEm: "12/09, 10:05",
    conteudo:
      "Pontos que combinamos na reunião:\n\n1. A revisão bibliográfica precisa separar rubrica analítica de rubrica holística. Hoje os dois conceitos aparecem misturados na seção 2.1.\n2. Descrever a anonimização do corpus de forma explícita — isso é cobrado na qualificação.\n3. Escolher um baseline simples (TF-IDF + regressão) antes de partir para modelos maiores. Sem baseline não há como defender o ganho.\n\nPróxima entrega: versão 3 da revisão até quinta.",
  },
  {
    id: "n3",
    titulo: "Trechos úteis dos PDFs",
    autor: "Antonio Vinícius Oliveira",
    atualizadoEm: "09/09, 21:18",
    conteudo:
      'Fernandes & Prado (2023), p. 12\n"A rubrica analítica permite diagnóstico por critério, enquanto a holística favorece rapidez de correção em larga escala."\n\nLima (2022), p. 5\nRelata concordância de 0,71 (kappa) entre avaliação automática e humana em textos acadêmicos curtos em português.\n\nSouza et al. (2024), p. 30\nAlerta sobre viés de comprimento: modelos tendem a premiar textos maiores. Precisamos controlar isso na análise.',
  },
];
