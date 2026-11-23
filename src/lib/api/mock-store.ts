/**
 * Banco de dados simulado, usado enquanto `VITE_HUB_API_URL` não está configurada.
 * Semeado com os dados de `src/data/academihub.ts` e espelhado no localStorage,
 * para que o fluxo aluno → professor continue funcionando ao recarregar a página.
 */
import {
  etapas as etapasSeed,
  notasIniciais,
  referencias as referenciasSeed,
} from "@/data/academihub";
import type {
  ArquivoEntrega,
  Atividade,
  Comentario,
  Etapa,
  Nota,
  Notificacao,
  PropostaApi,
  Referencia,
} from "./types";

export type Banco = {
  versao: 1;
  propostas: PropostaApi[];
  etapas: Etapa[];
  atividades: Atividade[];
  referencias: Referencia[];
  arquivosEntrega: ArquivoEntrega[];
  comentarios: Comentario[];
  notas: Nota[];
  notificacoes: Notificacao[];
};

const CHAVE = "academihub:mock:v1";
const ORIENTACAO_DEMO = "p1";
const ORIENTACAO_DEMO_2 = "r4";
const ORIENTADORA = "Profa. Dra. Ana Ribeiro";
const ALUNO_DEMO = "Antonio Vinícius Oliveira";

/** Data relativa a agora (seed com datas sempre "recentes"). */
function atras(dias: number, hora = 10, minuto = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();
}

/** yyyy-MM-dd daqui a `dias` dias (negativo = passado). */
function dia(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const OFFSETS_ETAPAS = [-45, 6, -5, 30, 55, 80];

function semear(): Banco {
  const propostas: PropostaApi[] = [
    {
      id: ORIENTACAO_DEMO,
      professorId: "ana-ribeiro",
      professor: ORIENTADORA,
      aluno: ALUNO_DEMO,
      alunoEmail: null,
      curso: "Ciência da Computação — 7º semestre",
      tema: "Avaliação automática de resumos de TCC com modelos de linguagem",
      resumo:
        "Comparar rubricas humanas e automáticas na avaliação de resumos de trabalhos de conclusão de curso.",
      enviadaEm: atras(60),
      respondidaEm: atras(57),
      estado: "aceita",
    },
    {
      id: "p2",
      professorId: "beatriz-lima",
      professor: "Profa. Dra. Beatriz Lima",
      aluno: ALUNO_DEMO,
      alunoEmail: null,
      curso: "Ciência da Computação — 7º semestre",
      tema: "Modelagem bayesiana de evasão em cursos noturnos",
      resumo: "Estimar fatores associados à evasão usando dados históricos da instituição.",
      enviadaEm: atras(12),
      estado: "aguardando",
    },
    {
      id: "p3",
      professorId: "marcos-tavares",
      professor: "Prof. Dr. Marcos Tavares",
      aluno: ALUNO_DEMO,
      alunoEmail: null,
      curso: "Ciência da Computação — 7º semestre",
      tema: "Digitalização de acervos cartográficos municipais",
      resumo: "Pipeline de digitalização e indexação de mapas históricos.",
      enviadaEm: atras(70),
      respondidaEm: atras(66),
      estado: "recusada",
      motivoRecusa:
        "Não tenho vagas neste semestre e o tema pede uma base em história urbana que o projeto ainda não tem. Sugiro procurar a área de Computação.",
    },
    {
      id: "r1",
      professorId: "ana-ribeiro",
      professor: ORIENTADORA,
      aluno: "Marina Costa",
      alunoEmail: "marina.costa@exemplo.edu",
      curso: "Engenharia de Software — 6º semestre",
      tema: "Detecção de plágio em relatórios de laboratório",
      resumo:
        "Uso de similaridade semântica para apoiar a correção de relatórios em turmas grandes.",
      mensagem: "Tenho disponibilidade às terças e quintas à tarde.",
      enviadaEm: atras(3, 9, 30),
      estado: "aguardando",
    },
    {
      id: "r2",
      professorId: "ana-ribeiro",
      professor: ORIENTADORA,
      aluno: "Pedro Henrique Dias",
      alunoEmail: "pedro.dias@exemplo.edu",
      curso: "Ciência de Dados — 8º semestre",
      tema: "Recomendação de orientadores por afinidade temática",
      resumo:
        "Construir um modelo de afinidade entre linhas de pesquisa e temas propostos por alunos.",
      enviadaEm: atras(6, 16, 10),
      estado: "aguardando",
    },
    {
      id: ORIENTACAO_DEMO_2,
      professorId: "ana-ribeiro",
      professor: ORIENTADORA,
      aluno: "Lucas Martins",
      alunoEmail: "lucas.martins@exemplo.edu",
      curso: "Sistemas de Informação — 8º semestre",
      tema: "Chatbots para atendimento acadêmico na secretaria",
      resumo: "Avaliar a resolução de dúvidas frequentes da secretaria com um assistente virtual.",
      enviadaEm: atras(40),
      respondidaEm: atras(38),
      estado: "aceita",
    },
  ];

  const etapas: Etapa[] = [
    // Prazos relativos a hoje para o cronograma de exemplo nunca "envelhecer".
    ...etapasSeed.map((e, i) => ({
      id: e.id,
      orientacaoId: ORIENTACAO_DEMO,
      titulo: e.titulo,
      descricao: e.descricao,
      prazo: dia(OFFSETS_ETAPAS[i] ?? 30),
      estado: e.estado === "atrasada" ? ("em_andamento" as const) : e.estado,
    })),
    {
      id: "e7",
      orientacaoId: ORIENTACAO_DEMO_2,
      titulo: "Levantamento das dúvidas frequentes",
      descricao: "Coletar 200 perguntas reais recebidas pela secretaria.",
      prazo: dia(-10),
      estado: "concluida",
    },
    {
      id: "e8",
      orientacaoId: ORIENTACAO_DEMO_2,
      titulo: "Protótipo do assistente",
      descricao: "Primeira versão respondendo às 20 dúvidas mais comuns.",
      prazo: dia(15),
      estado: "em_andamento",
    },
  ];

  const atividades: Atividade[] = [
    {
      id: "a1",
      orientacaoId: ORIENTACAO_DEMO,
      titulo: "Reescrever a seção 2.1 separando rubrica analítica e holística",
      estado: "em_andamento",
      responsavel: ALUNO_DEMO,
      atualizadaEm: atras(0, 15, 2),
    },
    {
      id: "a2",
      orientacaoId: ORIENTACAO_DEMO,
      titulo: "Descrever a anonimização do corpus no método",
      estado: "pendente",
      responsavel: ALUNO_DEMO,
      atualizadaEm: atras(1, 9, 15),
    },
    {
      id: "a3",
      orientacaoId: ORIENTACAO_DEMO,
      titulo: "Revisar a versão 2 da revisão bibliográfica",
      estado: "concluida",
      responsavel: ORIENTADORA,
      atualizadaEm: atras(0, 14, 20),
    },
    {
      id: "a4",
      orientacaoId: ORIENTACAO_DEMO,
      titulo: "Enviar o protocolo metodológico",
      estado: "concluida",
      responsavel: ALUNO_DEMO,
      atualizadaEm: atras(1, 22, 5),
    },
  ];

  const referencias: Referencia[] = referenciasSeed.map((r, i) => ({
    ...r,
    orientacaoId: ORIENTACAO_DEMO,
    criadaEm: atras(20 - i * 3),
  }));

  const arquivosEntrega: ArquivoEntrega[] = [
    {
      id: "f1",
      orientacaoId: ORIENTACAO_DEMO,
      titulo: "revisao-bibliografica-v2.pdf",
      paginas: 16,
      enviadoPor: ALUNO_DEMO,
      enviadoEm: atras(2, 22, 5),
      estado: "Em revisão",
    },
    {
      id: "f2",
      orientacaoId: ORIENTACAO_DEMO,
      titulo: "protocolo-metodologico.pdf",
      paginas: 8,
      enviadoPor: ALUNO_DEMO,
      enviadoEm: atras(1, 22, 5),
      estado: "Ajustes pedidos",
    },
  ];

  const comentarios: Comentario[] = [
    {
      id: "c1",
      orientacaoId: ORIENTACAO_DEMO,
      arquivoId: "f1",
      autor: ORIENTADORA,
      autorEmail: null,
      papel: "Orientador",
      criadoEm: atras(0, 14, 20),
      trecho: "seção 2.1 — página 4",
      texto:
        "A definição de rubrica está confusa. Separe rubrica analítica de rubrica holística e cite Fernandes & Prado (2023) explicitamente.",
    },
    {
      id: "c2",
      orientacaoId: ORIENTACAO_DEMO,
      arquivoId: "f1",
      autor: ALUNO_DEMO,
      autorEmail: null,
      papel: "Aluno",
      criadoEm: atras(0, 15, 2),
      texto:
        "Combinado. Reescrevo o parágrafo e devolvo a versão 3 até quinta, alinhada com @protocolo-metodologico.pdf.",
    },
    {
      id: "c3",
      orientacaoId: ORIENTACAO_DEMO,
      arquivoId: "f2",
      autor: ORIENTADORA,
      autorEmail: null,
      papel: "Orientador",
      criadoEm: atras(1, 9, 15),
      trecho: "seção 3 — método",
      texto:
        "Falta descrever como o corpus foi anonimizado. Isso vai ser cobrado na qualificação, deixe explícito.",
    },
  ];

  const datasNotas = [atras(0, 16, 40), atras(10, 10, 5), atras(13, 21, 18)];
  const notas: Nota[] = notasIniciais.map((n, i) => ({
    id: n.id,
    orientacaoId: ORIENTACAO_DEMO,
    titulo: n.titulo,
    conteudo: n.conteudo,
    autor: n.autor,
    atualizadoEm: datasNotas[i] ?? atras(14),
  }));

  return {
    versao: 1,
    propostas,
    etapas,
    atividades,
    referencias,
    arquivosEntrega,
    comentarios,
    notas,
    notificacoes: [
      {
        id: "n-boas-vindas",
        paraEmail: null,
        paraPerfil: "professor",
        titulo: "2 propostas aguardando resposta",
        texto: "Marina Costa e Pedro Henrique Dias enviaram propostas de orientação.",
        criadaEm: atras(3, 9, 30),
        lida: false,
        link: "/propostas",
      },
    ],
  };
}

let cache: Banco | null = null;

function carregar(): Banco {
  if (cache) return cache;
  if (typeof window !== "undefined") {
    try {
      const salvo = window.localStorage.getItem(CHAVE);
      if (salvo) {
        const dados = JSON.parse(salvo) as Banco;
        if (dados?.versao === 1) {
          cache = dados;
          return cache;
        }
      }
    } catch {
      // localStorage indisponível ou corrompido: volta ao seed
    }
  }
  cache = semear();
  return cache;
}

function persistir(banco: Banco) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(banco));
  } catch {
    // cota cheia / modo privado: mantém só em memória
  }
}

/** Simula a latência da rede para os estados de carregamento aparecerem. */
const atraso = () => new Promise((r) => setTimeout(r, 120));

export async function lerBanco<T>(fn: (banco: Banco) => T): Promise<T> {
  await atraso();
  // Cópia profunda: o React Query não deve receber referências mutáveis do "banco".
  return structuredClone(fn(carregar()));
}

export async function alterarBanco<T>(fn: (banco: Banco) => T): Promise<T> {
  await atraso();
  const banco = carregar();
  const resultado = fn(banco);
  persistir(banco);
  return structuredClone(resultado);
}

export function novoId(prefixo: string): string {
  const aleatorio =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefixo}-${aleatorio}`;
}

export function agora(): string {
  return new Date().toISOString();
}

/** Apaga o banco simulado e volta aos dados de exemplo. */
export function restaurarDadosExemplo() {
  cache = semear();
  persistir(cache);
}
