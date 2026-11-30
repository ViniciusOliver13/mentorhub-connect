import { request, usarApiReal } from "./client";
import { enviarArquivo } from "./arquivos";
import { agora, alterarBanco, lerBanco, novoId, type Banco } from "./mock-store";
import type { NovaProposta, PropostaApi, Sessao } from "./types";

export function visivelParaAluno(p: { alunoEmail: string | null }, s: Sessao): boolean {
  return p.alunoEmail === null || (s.email !== null && p.alunoEmail === s.email);
}

function notificar(
  banco: Banco,
  n: Omit<Banco["notificacoes"][number], "id" | "criadaEm" | "lida">,
) {
  banco.notificacoes.unshift({ ...n, id: novoId("not"), criadaEm: agora(), lida: false });
}

/** `GET /propostas` — aluno recebe as enviadas por ele; professor, as recebidas. */
export async function listarPropostas(s: Sessao): Promise<PropostaApi[]> {
  if (usarApiReal) return request<PropostaApi[]>("GET", "/propostas");
  return lerBanco((b) =>
    b.propostas
      .filter((p) => s.perfil === "professor" || visivelParaAluno(p, s))
      .sort((a, z) => z.enviadaEm.localeCompare(a.enviadaEm)),
  );
}

/** `POST /propostas` */
export async function criarProposta(s: Sessao, dados: NovaProposta): Promise<PropostaApi> {
  const anexo = dados.anexo ? await enviarArquivo(dados.anexo, "proposta") : undefined;
  const corpo = {
    professorId: dados.professorId,
    curso: dados.curso,
    ...(dados.categoria ? { categoria: dados.categoria } : {}),
    tema: dados.tema,
    resumo: dados.resumo,
    ...(dados.mensagem ? { mensagem: dados.mensagem } : {}),
    ...(anexo ? { anexo } : {}),
  };
  if (usarApiReal) return request<PropostaApi>("POST", "/propostas", corpo);
  return alterarBanco((b) => {
    const pendente = b.propostas.find(
      (p) =>
        p.professorId === dados.professorId && p.estado === "aguardando" && visivelParaAluno(p, s),
    );
    if (pendente) {
      throw new Error("Você já tem uma proposta aguardando resposta deste orientador.");
    }
    const proposta: PropostaApi = {
      ...corpo,
      id: novoId("prop"),
      professor: dados.professor,
      aluno: s.nome,
      alunoEmail: s.email,
      enviadaEm: agora(),
      estado: "aguardando",
    };
    b.propostas.unshift(proposta);
    notificar(b, {
      paraEmail: null,
      paraPerfil: "professor",
      titulo: "Nova proposta de orientação",
      texto: `${s.nome} enviou "${dados.tema}".`,
      link: "/propostas",
    });
    return proposta;
  });
}

/** `PATCH /propostas/{id}` com `{ estado, motivoRecusa? }`. Aceitar cria a orientação. */
export async function responderProposta(
  id: string,
  resposta: { estado: "aceita" } | { estado: "recusada"; motivoRecusa: string },
): Promise<PropostaApi> {
  if (usarApiReal) {
    return request<PropostaApi>("PATCH", `/propostas/${encodeURIComponent(id)}`, resposta);
  }
  return alterarBanco((b) => {
    const p = b.propostas.find((x) => x.id === id);
    if (!p) throw new Error("Proposta não encontrada.");
    if (p.estado !== "aguardando") throw new Error("Esta proposta já foi respondida.");
    p.estado = resposta.estado;
    p.respondidaEm = agora();
    if (resposta.estado === "recusada") p.motivoRecusa = resposta.motivoRecusa;
    notificar(b, {
      paraEmail: p.alunoEmail,
      paraPerfil: "aluno",
      titulo: resposta.estado === "aceita" ? "Proposta aceita! 🎉" : "Proposta recusada",
      texto:
        resposta.estado === "aceita"
          ? `${p.professor} aceitou "${p.tema}". O Hub da orientação já está disponível.`
          : `${p.professor} recusou "${p.tema}". Veja o motivo no painel de propostas.`,
      link: resposta.estado === "aceita" ? "/hub" : "/propostas",
    });
    return p;
  });
}
