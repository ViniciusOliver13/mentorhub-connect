import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  FileText,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  NotebookPen,
  Users,
} from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { ChatGemini } from "@/components/ChatGemini";
import { useEtapas, useOrientacaoAtual, useSessao } from "@/hooks/use-academihub";
import type { Orientacao } from "@/lib/api/types";
import { formatarData } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** `validateSearch` das rotas do Hub: `?orientacao=<id>` opcional. */
export function validarBuscaHub(busca: Record<string, unknown>): { orientacao?: string } {
  const o = busca["orientacao"];
  return typeof o === "string" && o ? { orientacao: o } : {};
}

const abas = [
  { to: "/hub", rotulo: "Visão geral", icone: LayoutDashboard },
  { to: "/hub/biblioteca", rotulo: "Biblioteca", icone: FileText },
  { to: "/hub/feedback", rotulo: "Feedback", icone: MessageSquare },
  { to: "/hub/notas", rotulo: "Bloco de notas", icone: NotebookPen },
] as const;

function AbasHub({ orientacaoId }: { orientacaoId: string }) {
  return (
    <nav
      aria-label="Seções do Hub"
      className="-mt-4 mb-6 flex gap-1 overflow-x-auto border-b border-border"
    >
      {abas.map(({ to, rotulo, icone: Icone }) => (
        <Link
          key={to}
          to={to}
          search={{ orientacao: orientacaoId }}
          activeOptions={{ exact: true, includeSearch: false }}
          className="foco-visivel -mb-px flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:font-semibold data-[status=active]:text-foreground"
        >
          <Icone className="size-4" /> {rotulo}
        </Link>
      ))}
    </nav>
  );
}

function CartaoOrientacao({ o }: { o: Orientacao }) {
  const { lista: etapas, isLoading } = useEtapas(o.id);
  const concluidas = etapas.filter((e) => e.estado === "concluida").length;
  const atrasadas = etapas.filter((e) => e.estado === "atrasada").length;
  const progresso = etapas.length ? Math.round((concluidas / etapas.length) * 100) : 0;
  const iniciais = o.aluno
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <Link
      to="/hub"
      search={{ orientacao: o.id }}
      className="foco-visivel group block rounded-lg"
      aria-label={`Abrir o Hub de ${o.aluno}`}
    >
      <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
        <CardContent className="flex h-full flex-col p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-semibold text-primary">
              {iniciais}
            </span>
            <div className="min-w-0">
              <p className="font-semibold">{o.aluno}</p>
              <p className="truncate text-xs text-muted-foreground">{o.curso}</p>
            </div>
          </div>
          <p className="mt-4 line-clamp-2 flex-1 font-display text-lg leading-snug">{o.tema}</p>
          <div className="mt-4 space-y-2">
            {isLoading ? (
              <Skeleton className="h-2 w-full" />
            ) : (
              <>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {concluidas} de {etapas.length} etapas
                  </span>
                  <span className="font-medium text-foreground">{progresso}%</span>
                </div>
                <Progress value={progresso} />
              </>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3.5" /> desde {formatarData(o.iniciadaEm)}
              </span>
              {atrasadas ? (
                <span className="flex items-center gap-1 font-medium text-destructive">
                  <AlertTriangle className="size-3.5" /> {atrasadas} atrasada
                  {atrasadas > 1 ? "s" : ""}
                </span>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function ListaOrientacoes({ orientacoes }: { orientacoes: Orientacao[] }) {
  return orientacoes.length === 0 ? (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-10 text-center">
      <Users className="size-8 text-muted-foreground" />
      <p className="mt-3 font-display text-lg">Nenhuma orientação ativa</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        Ao aceitar uma proposta, o Hub compartilhado com o aluno aparece aqui.
      </p>
      <Button asChild variant="outline" size="sm" className="mt-4">
        <Link to="/propostas">Ver propostas recebidas</Link>
      </Button>
    </div>
  ) : (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {orientacoes.map((o) => (
        <CartaoOrientacao key={o.id} o={o} />
      ))}
    </div>
  );
}

/**
 * Moldura das páginas do Hub: resolve qual orientação está aberta, mostra a lista
 * de orientações para o professor e as abas de navegação entre as seções.
 */
export function HubShell({
  eyebrow = "Espaço de trabalho compartilhado",
  titulo,
  larga,
  acao,
  children,
}: {
  eyebrow?: string;
  /** Título da página; sem ele usa o tema da orientação. */
  titulo?: string;
  larga?: boolean;
  acao?: ReactNode;
  children: (orientacao: Orientacao) => ReactNode;
}) {
  const { perfil } = useSessao();
  const { orientacoes, atual, idNaUrl, carregando } = useOrientacaoAtual();
  const ehProfessor = perfil === "professor";

  if (carregando) {
    return (
      <PageShell eyebrow={eyebrow} titulo={titulo ?? "Hub"}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </PageShell>
    );
  }

  if (!atual) {
    if (ehProfessor || orientacoes.length > 0) {
      return (
        <PageShell
          eyebrow="Hub · Orientações"
          titulo="Suas orientações"
          descricao={
            idNaUrl
              ? "Essa orientação não foi encontrada. Escolha uma das orientações abaixo."
              : "Escolha um orientando para abrir o espaço de trabalho compartilhado."
          }
        >
          <ListaOrientacoes orientacoes={orientacoes} />
        </PageShell>
      );
    }
    return (
      <PageShell eyebrow={eyebrow} titulo="Hub da orientação">
        <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-10 text-center">
          <GraduationCap className="size-8 text-muted-foreground" />
          <p className="mt-3 font-display text-lg">
            {idNaUrl ? "Orientação não encontrada" : "Você ainda não tem uma orientação ativa"}
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            O Hub é criado quando um orientador aceita sua proposta.
          </p>
          <div className="mt-4 flex gap-2">
            <Button asChild size="sm">
              <Link to="/professores">Buscar professores</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/propostas">Minhas propostas</Link>
            </Button>
          </div>
        </div>
      </PageShell>
    );
  }

  const descricao = ehProfessor
    ? `Orientando: ${atual.aluno} · ${atual.curso}`
    : `Orientação com ${atual.professor} · ${atual.curso}`;

  return (
    <PageShell
      eyebrow={eyebrow}
      titulo={titulo ?? atual.tema}
      descricao={titulo ? `${atual.tema} — ${descricao}` : descricao}
      larga={larga ?? false}
      acao={
        <div className="flex flex-wrap items-center gap-2">
          {acao}
          {ehProfessor || orientacoes.length > 1 ? (
            <Button asChild variant="ghost" size="sm">
              <Link to="/hub">
                <ArrowLeftRight className="size-4" /> Trocar orientação
              </Link>
            </Button>
          ) : null}
        </div>
      }
    >
      <AbasHub orientacaoId={atual.id} />
      <div className={cn("min-w-0")}>{children(atual)}</div>
      <ChatGemini orientacaoId={atual.id} />
    </PageShell>
  );
}
