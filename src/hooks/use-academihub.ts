import { professores, type Professor } from "@/data/academihub";
import { request, usarApiReal } from "@/lib/api/client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { usePerfil } from "@/lib/perfil";
import { listarOrientacoes } from "@/lib/api/orientacoes";
import { criarProposta, listarPropostas, responderProposta } from "@/lib/api/propostas";
import { listarNotificacoes, marcarComoLidas } from "@/lib/api/notificacoes";
import {
  atividadesApi,
  comentariosApi,
  entregasApi,
  etapasApi,
  notasApi,
  referenciasApi,
} from "@/lib/api/hub";
import { enviarArquivo } from "@/lib/api/arquivos";
import type { NovaProposta, Sessao } from "@/lib/api/types";

export function useSessao(): Sessao & { pronta: boolean } {
  const { perfil, nome, email, autenticado, carregando } = usePerfil();
  return { perfil, nome, email, pronta: autenticado && !carregando };
}

function mensagemDe(err: unknown): string {
  return err instanceof Error ? err.message : "Algo deu errado. Tente novamente.";
}

export function avisarErro(err: unknown) {
  toast.error(mensagemDe(err));
}

// ── Propostas ─────────────────────────────────────────────────────────────

export function useProfessores() {
  const s = useSessao();
  return useQuery({
    queryKey: ["professores", s.email],
    queryFn: () => (usarApiReal ? request<Professor[]>("GET", "/professores") : professores),
    enabled: s.pronta,
  });
}

export function usePropostas() {
  const s = useSessao();
  return useQuery({
    queryKey: ["propostas", s.perfil, s.email],
    queryFn: () => listarPropostas(s),
    enabled: s.pronta,
  });
}

export function useCriarProposta() {
  const s = useSessao();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: NovaProposta) => criarProposta(s, dados),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["propostas"] });
      void qc.invalidateQueries({ queryKey: ["notificacoes"] });
    },
  });
}

export function useResponderProposta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: Parameters<typeof responderProposta>[1] & { id: string }) => {
      const { id, ...resposta } = args;
      return responderProposta(id, resposta as Parameters<typeof responderProposta>[1]);
    },
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: ["propostas"] });
      void qc.invalidateQueries({ queryKey: ["orientacoes"] });
      void qc.invalidateQueries({ queryKey: ["notificacoes"] });
      toast.success(
        p.estado === "aceita"
          ? `Proposta de ${p.aluno} aceita. O aluno foi avisado e o Hub foi criado.`
          : `Proposta de ${p.aluno} recusada. O aluno verá o motivo.`,
      );
    },
    onError: avisarErro,
  });
}

// ── Orientações ───────────────────────────────────────────────────────────

export function useOrientacoes() {
  const s = useSessao();
  return useQuery({
    queryKey: ["orientacoes", s.perfil, s.email],
    queryFn: () => listarOrientacoes(s),
    enabled: s.pronta,
  });
}

/**
 * Orientação aberta no Hub: `?orientacao=<id>` na URL. Sem o parâmetro, o aluno com
 * uma única orientação abre direto nela; nos demais casos o Hub mostra a lista para escolher.
 */
export function useOrientacaoAtual() {
  const { perfil } = useSessao();
  const search = useSearch({ strict: false }) as { orientacao?: string };
  const consulta = useOrientacoes();
  const orientacoes = consulta.data ?? [];
  const atual = search.orientacao
    ? orientacoes.find((o) => o.id === search.orientacao)
    : perfil === "aluno" && orientacoes.length === 1
      ? orientacoes[0]
      : undefined;
  return {
    orientacoes,
    atual,
    idNaUrl: search.orientacao,
    carregando: consulta.isLoading || consulta.isPending,
  };
}

// ── Recursos do Hub (CRUD genérico) ───────────────────────────────────────

type Api<T, D> = {
  listar: (oid: string) => Promise<T[]>;
  criar: (oid: string, dados: D) => Promise<T>;
  atualizar: (id: string, campos: Partial<D>) => Promise<T>;
  excluir: (id: string) => Promise<void>;
};

function useRecursoHub<T, D>(chave: string, api: Api<T, D>, orientacaoId: string | undefined) {
  const qc = useQueryClient();
  const queryKey = [chave, orientacaoId];
  const invalidar = () => qc.invalidateQueries({ queryKey: [chave] });

  const consulta = useQuery({
    queryKey,
    queryFn: () => api.listar(orientacaoId as string),
    enabled: Boolean(orientacaoId),
  });
  const criar = useMutation({
    mutationFn: (dados: D) => api.criar(orientacaoId as string, dados),
    onSuccess: invalidar,
    onError: avisarErro,
  });
  const atualizar = useMutation({
    mutationFn: ({ id, campos }: { id: string; campos: Partial<D> }) => api.atualizar(id, campos),
    onSuccess: invalidar,
    onError: avisarErro,
  });
  const excluir = useMutation({
    mutationFn: (id: string) => api.excluir(id),
    onSuccess: invalidar,
    onError: avisarErro,
  });
  return { ...consulta, lista: consulta.data ?? [], criar, atualizar, excluir };
}

export const useEtapas = (oid?: string) => useRecursoHub("etapas", etapasApi, oid);
export const useAtividades = (oid?: string) => useRecursoHub("atividades", atividadesApi, oid);
export const useReferencias = (oid?: string) => useRecursoHub("referencias", referenciasApi, oid);
export const useEntregas = (oid?: string) => useRecursoHub("entregas", entregasApi, oid);
export const useComentarios = (oid?: string) => useRecursoHub("comentarios", comentariosApi, oid);
export const useNotas = (oid?: string) => useRecursoHub("notas", notasApi, oid);

// ── Notificações ──────────────────────────────────────────────────────────

export function useNotificacoes() {
  const s = useSessao();
  const qc = useQueryClient();
  const consulta = useQuery({
    queryKey: ["notificacoes", s.perfil, s.email],
    queryFn: () => listarNotificacoes(s),
    enabled: s.pronta,
    refetchInterval: 30_000,
  });
  const marcarLidas = useMutation({
    mutationFn: marcarComoLidas,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notificacoes"] }),
  });
  return { ...consulta, lista: consulta.data ?? [], marcarLidas };
}

// ── Envio de PDFs ─────────────────────────────────────────────────────────

/** Envia PDFs como novos arquivos da entrega em revisão. */
export function useEnviarEntregas(orientacaoId?: string) {
  const { nome } = useSessao();
  const { criar } = useEntregas(orientacaoId);
  const [enviando, setEnviando] = useState(false);

  async function enviar(arquivos: File[]) {
    if (!orientacaoId) return;
    setEnviando(true);
    let etapa: "upload" | "registro" = "upload";
    try {
      for (const a of arquivos) {
        etapa = "upload";
        const arquivo = await enviarArquivo(a, "entrega");
        etapa = "registro";
        await criar.mutateAsync({
          titulo: a.name,
          arquivo,
          paginas: 0,
          enviadoPor: nome,
          enviadoEm: new Date().toISOString(),
          estado: "Em revisão",
        });
      }
      toast.success(
        arquivos.length === 1
          ? `"${arquivos[0]?.name}" enviado para revisão.`
          : `${arquivos.length} arquivos enviados para revisão.`,
      );
    } catch (err) {
      // Erros do registro já viram toast em useRecursoHub; aqui só os do upload.
      if (etapa === "upload") avisarErro(err);
    } finally {
      setEnviando(false);
    }
  }
  return { enviar, enviando };
}
