import { request, usarApiReal } from "./client";
import { lerBanco } from "./mock-store";
import { visivelParaAluno } from "./propostas";
import type { Orientacao, Sessao } from "./types";

/** `GET /orientacoes` — orientações ativas (propostas aceitas) do usuário. */
export async function listarOrientacoes(s: Sessao): Promise<Orientacao[]> {
  if (usarApiReal) return request<Orientacao[]>("GET", "/orientacoes");
  return lerBanco((b) =>
    b.propostas
      .filter((p) => p.estado === "aceita")
      .filter((p) => s.perfil === "professor" || visivelParaAluno(p, s))
      .sort((a, z) => (z.respondidaEm ?? "").localeCompare(a.respondidaEm ?? ""))
      .map((p) => ({
        id: p.id,
        tema: p.tema,
        aluno: p.aluno,
        alunoEmail: p.alunoEmail,
        curso: p.curso,
        professor: p.professor,
        professorId: p.professorId,
        iniciadaEm: p.respondidaEm ?? p.enviadaEm,
      })),
  );
}
