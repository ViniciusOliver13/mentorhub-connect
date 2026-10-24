import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, FileText, MessageSquare, NotebookPen } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { EtapaBadge } from "@/components/EstadoBadge";
import { ChatGemini } from "@/components/ChatGemini";
import { atividades, entrega, etapas, referencias } from "@/data/academihub";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/hub/")({
  head: () => ({
    meta: [
      { title: "Dashboard do Hub — AcademiHub" },
      {
        name: "description",
        content:
          "Cronograma de etapas, próximas entregas, progresso da pesquisa e atividades recentes da orientação.",
      },
      { property: "og:title", content: "Dashboard do Hub — AcademiHub" },
      {
        property: "og:description",
        content: "Cronograma, entregas e progresso da orientação em um espaço compartilhado.",
      },
    ],
  }),
  component: HubDashboard,
});

function HubDashboard() {
  const { perfil } = usePerfil();
  const concluidas = etapas.filter((e) => e.estado === "concluida").length;
  const progresso = Math.round((concluidas / etapas.length) * 100);
  const atrasadas = etapas.filter((e) => e.estado === "atrasada");
  const naoLidas = referencias.filter((r) => !r.lido).length;

  return (
    <PageShell
      eyebrow="Espaço de trabalho compartilhado"
      titulo="Avaliação automática de resumos de TCC"
      descricao={
        perfil === "aluno"
          ? "Orientação com a Profa. Dra. Ana Ribeiro · Ciência da Computação, 7º semestre"
          : "Orientando: Antonio Vinícius Oliveira · Ciência da Computação, 7º semestre"
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Progresso geral</p>
            <p className="mt-1 font-display text-3xl">{progresso}%</p>
            <Progress value={progresso} className="mt-3" />
            <p className="mt-2 text-xs text-muted-foreground">
              {concluidas} de {etapas.length} etapas concluídas
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Próxima entrega</p>
            <p className="mt-1 font-display text-xl leading-snug">Revisão bibliográfica</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" /> 26/09/2026 · em 10 dias
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Em revisão</p>
            <p className="mt-1 font-display text-xl leading-snug">{entrega.titulo}</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <FileText className="size-3.5" /> {entrega.paginas} páginas · {entrega.enviadoEm}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Referências</p>
            <p className="mt-1 font-display text-3xl">{referencias.length}</p>
            <p className="mt-2 text-xs text-muted-foreground">{naoLidas} ainda não fichadas</p>
          </CardContent>
        </Card>
      </div>

      {atrasadas.length > 0 ? (
        <div className="mb-6 flex items-start gap-3 rounded-sm border border-destructive/30 bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="text-sm">
            <p className="font-medium text-destructive">
              {atrasadas.length === 1 ? "1 etapa atrasada" : `${atrasadas.length} etapas atrasadas`}
            </p>
            <p className="text-muted-foreground">
              {atrasadas.map((e) => e.titulo).join(", ")} — prazo vencido.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardContent className="p-6">
            <h2 className="font-display text-xl">Cronograma de atividades</h2>
            <ol className="mt-5 space-y-0">
              {etapas.map((e, i) => (
                <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
                  <div className="flex flex-col items-center">
                    <span
                      className={
                        e.estado === "concluida"
                          ? "size-3 rounded-full bg-success"
                          : e.estado === "atrasada"
                            ? "size-3 rounded-full bg-destructive"
                            : e.estado === "em_andamento"
                              ? "size-3 rounded-full bg-accent"
                              : "size-3 rounded-full border border-border bg-muted"
                      }
                    />
                    {i < etapas.length - 1 ? <span className="w-px flex-1 bg-border" /> : null}
                  </div>
                  <div className="flex-1 pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{e.titulo}</p>
                      <EtapaBadge estado={e.estado} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{e.descricao}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Prazo: {e.prazo}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <aside className="space-y-4">
          <Card className="bg-secondary/40">
            <CardContent className="space-y-3 p-6">
              <h2 className="font-display text-lg">Atalhos</h2>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/hub/biblioteca">
                  <FileText className="size-4" /> Biblioteca de PDFs
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/hub/feedback">
                  <MessageSquare className="size-4" /> Feedback da entrega
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/hub/notas">
                  <NotebookPen className="size-4" /> Bloco de notas
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/propostas">Painel de propostas</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <h2 className="font-display text-lg">Atividades recentes</h2>
              <ul className="mt-4 space-y-4">
                {atividades.map((a) => (
                  <li key={a.id} className="text-sm">
                    <p>
                      <span className="font-medium">{a.autor}</span>{" "}
                      <span className="text-muted-foreground">{a.acao}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{a.quando}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
      <ChatGemini />
    </PageShell>
  );
}
