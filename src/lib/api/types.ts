import type { EstadoEtapa, EstadoProposta, Perfil } from "@/data/academihub";

/** Quem está chamando a API. O backend real tira isso do token; o mock usa estes campos. */
export type Sessao = {
  perfil: Perfil;
  nome: string;
  email: string | null;
};

/** Arquivo guardado no S3 (ou no IndexedDB, no mock). */
export type ArquivoRef = {
  id: string;
  nome: string;
  tamanho: number;
  tipo: string;
};

export type PropostaApi = {
  id: string;
  professorId: string;
  professor: string;
  aluno: string;
  /** null = proposta de demonstração, visível para qualquer aluno no mock. */
  alunoEmail: string | null;
  curso: string;
  categoria?: "TCC" | "Artigo";
  tema: string;
  resumo: string;
  mensagem?: string;
  anexo?: ArquivoRef;
  enviadaEm: string; // ISO
  respondidaEm?: string; // ISO
  estado: EstadoProposta;
  motivoRecusa?: string;
};

export type NovaProposta = {
  professorId: string;
  professor: string;
  curso: string;
  categoria?: "TCC" | "Artigo";
  tema: string;
  resumo: string;
  mensagem?: string;
  anexo?: File | null;
};

/** Uma orientação nasce de uma proposta aceita (mesmo id). */
export type Orientacao = {
  id: string;
  tema: string;
  aluno: string;
  alunoEmail: string | null;
  curso: string;
  categoria?: "TCC" | "Artigo";
  professor: string;
  professorId: string;
  iniciadaEm: string; // ISO
};

export type Etapa = {
  id: string;
  orientacaoId: string;
  titulo: string;
  descricao: string;
  prazo: string; // yyyy-MM-dd
  estado: EstadoEtapa;
};
export type EtapaInput = Omit<Etapa, "id" | "orientacaoId">;

export type EstadoAtividade = "pendente" | "em_andamento" | "concluida";

export type Atividade = {
  id: string;
  orientacaoId: string;
  titulo: string;
  estado: EstadoAtividade;
  responsavel: string;
  atualizadaEm: string; // ISO
};
export type AtividadeInput = Pick<Atividade, "titulo" | "estado">;

export type Referencia = {
  id: string;
  orientacaoId: string;
  titulo: string;
  autores: string;
  ano: number;
  paginas: number;
  etiquetas: string[];
  enviadoPor: string;
  lido: boolean;
  arquivo?: ArquivoRef;
  criadaEm: string; // ISO
};
export type ReferenciaInput = Pick<
  Referencia,
  "titulo" | "autores" | "ano" | "paginas" | "etiquetas" | "lido"
>;

/** Arquivo enviado como parte da entrega em revisão. */
export type ArquivoEntrega = {
  id: string;
  orientacaoId: string;
  titulo: string;
  arquivo?: ArquivoRef;
  paginas: number;
  enviadoPor: string;
  enviadoEm: string; // ISO
  estado: "Em revisão" | "Aprovado" | "Ajustes pedidos";
};

export type Comentario = {
  id: string;
  orientacaoId: string;
  arquivoId: string;
  autor: string;
  autorEmail: string | null;
  papel: "Orientador" | "Aluno";
  criadoEm: string; // ISO
  editadoEm?: string; // ISO
  trecho?: string;
  texto: string;
};

export type Nota = {
  id: string;
  orientacaoId: string;
  titulo: string;
  conteudo: string;
  autor: string;
  atualizadoEm: string; // ISO
};

export type Notificacao = {
  id: string;
  /** Destinatário: e-mail específico, ou todos de um papel quando `paraEmail` é null. */
  paraEmail: string | null;
  paraPerfil: Perfil;
  titulo: string;
  texto: string;
  criadaEm: string; // ISO
  lida: boolean;
  link?: "/propostas" | "/hub";
};
