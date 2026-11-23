/**
 * Recursos do Hub compartilhado (uma orientação):
 *   GET    /orientacoes/{orientacaoId}/{recurso}
 *   POST   /orientacoes/{orientacaoId}/{recurso}
 *   PATCH  /{recurso}/{id}
 *   DELETE /{recurso}/{id}
 * Recursos: etapas, atividades, referencias, entregas, comentarios, notas.
 */
import { request, usarApiReal } from "./client";
import { descartarArquivo } from "./arquivos";
import { agora, alterarBanco, lerBanco, novoId, type Banco } from "./mock-store";
import type {
  ArquivoEntrega,
  ArquivoRef,
  Atividade,
  Comentario,
  Etapa,
  Nota,
  Referencia,
} from "./types";

type Colecao =
  "etapas" | "atividades" | "referencias" | "arquivosEntrega" | "comentarios" | "notas";
type ItemDe<C extends Colecao> = Banco[C][number];
type Dados<C extends Colecao> = Omit<ItemDe<C>, "id" | "orientacaoId">;

function lista<C extends Colecao>(b: Banco, colecao: C): ItemDe<C>[] {
  return b[colecao] as unknown as ItemDe<C>[];
}

function recurso<C extends Colecao>(
  colecao: C,
  caminho: string,
  prefixo: string,
  aoExcluir?: (b: Banco, item: ItemDe<C>) => void,
) {
  const enc = encodeURIComponent;
  return {
    listar(orientacaoId: string): Promise<ItemDe<C>[]> {
      if (usarApiReal) return request("GET", `/orientacoes/${enc(orientacaoId)}/${caminho}`);
      return lerBanco((b) => lista(b, colecao).filter((x) => x.orientacaoId === orientacaoId));
    },
    criar(orientacaoId: string, dados: Dados<C>): Promise<ItemDe<C>> {
      if (usarApiReal)
        return request("POST", `/orientacoes/${enc(orientacaoId)}/${caminho}`, dados);
      return alterarBanco((b) => {
        const item = { ...dados, id: novoId(prefixo), orientacaoId } as ItemDe<C>;
        lista(b, colecao).unshift(item);
        return item;
      });
    },
    atualizar(id: string, campos: Partial<Dados<C>>): Promise<ItemDe<C>> {
      if (usarApiReal) return request("PATCH", `/${caminho}/${enc(id)}`, campos);
      return alterarBanco((b) => {
        const item = lista(b, colecao).find((x) => x.id === id);
        if (!item) throw new Error("Item não encontrado. Recarregue a página.");
        Object.assign(item, campos);
        return item;
      });
    },
    excluir(id: string): Promise<void> {
      if (usarApiReal) return request("DELETE", `/${caminho}/${enc(id)}`);
      return alterarBanco((b) => {
        const itens = lista(b, colecao);
        const i = itens.findIndex((x) => x.id === id);
        if (i < 0) return;
        const [removido] = itens.splice(i, 1);
        if (removido) aoExcluir?.(b, removido);
      });
    },
  };
}

function descartarSeHouver(arquivo?: ArquivoRef) {
  if (arquivo) void descartarArquivo(arquivo);
}

export const etapasApi = recurso("etapas", "etapas", "etp");
export const atividadesApi = recurso("atividades", "atividades", "atv");
export const referenciasApi = recurso("referencias", "referencias", "ref", (_b, r) =>
  descartarSeHouver(r.arquivo),
);
export const entregasApi = recurso("arquivosEntrega", "entregas", "ent", (b, arq) => {
  descartarSeHouver(arq.arquivo);
  b.comentarios = b.comentarios.filter((c) => c.arquivoId !== arq.id);
});
export const comentariosApi = recurso("comentarios", "comentarios", "com");
export const notasApi = recurso("notas", "notas", "nota");

export { agora };
export type { ArquivoEntrega, Atividade, Comentario, Etapa, Nota, Referencia };
