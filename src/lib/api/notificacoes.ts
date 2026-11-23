import { request, usarApiReal } from "./client";
import { alterarBanco, lerBanco } from "./mock-store";
import type { Notificacao, Sessao } from "./types";

function paraMim(n: Notificacao, s: Sessao): boolean {
  if (n.paraPerfil !== s.perfil) return false;
  return n.paraEmail === null || (s.email !== null && n.paraEmail === s.email);
}

/** `GET /notificacoes` */
export async function listarNotificacoes(s: Sessao): Promise<Notificacao[]> {
  if (usarApiReal) return request<Notificacao[]>("GET", "/notificacoes");
  return lerBanco((b) =>
    b.notificacoes
      .filter((n) => paraMim(n, s))
      .sort((a, z) => z.criadaEm.localeCompare(a.criadaEm))
      .slice(0, 30),
  );
}

/** `POST /notificacoes/lidas` com `{ ids }` */
export async function marcarComoLidas(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  if (usarApiReal) return request<void>("POST", "/notificacoes/lidas", { ids });
  await alterarBanco((b) => {
    for (const n of b.notificacoes) if (ids.includes(n.id)) n.lida = true;
  });
}
