import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CalendarDays,
  Check,
  Eye,
  GraduationCap,
  Inbox,
  MessageSquareQuote,
  Paperclip,
  PartyPopper,
  X,
} from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { PropostaBadge } from "@/components/EstadoBadge";
import { useVisualizadorPdf } from "@/components/PdfViewerDialog";
import type { EstadoProposta } from "@/data/academihub";
import { usePropostas, useResponderProposta } from "@/hooks/use-academihub";
import type { PropostaApi } from "@/lib/api/types";
import { formatarTamanho } from "@/lib/api/arquivos";
import { formatarData, haQuanto } from "@/lib/datas";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/propostas")({
  head: () => ({
    meta: [
      { title: "Painel de propostas — AcademiHub" },
      {
        name: "description",
        content:
          "Acompanhe propostas de orientação enviadas e recebidas, com estados aguardando, aceita e recusada.",
      },
      { property: "og:title", content: "Painel de propostas — AcademiHub" },
      {
        property: "og:description",
        content: "Propostas de orientação enviadas e recebidas em um só lugar.",
      },
    ],
  }),
  component: Propostas,
});

type Filtro = "todas" | EstadoProposta;

const MOTIVO_MIN = 10;
const MOTIVO_MAX = 400;

function Propostas() {
  const { perfil } = usePerfil();
  const ehProfessor = perfil === "professor";
  const { data: lista = [], isLoading } = usePropostas();
  const responder = useResponderProposta();
  const [abrirPdf, visualizadorPdf] = useVisualizadorPdf();

  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [detalhe, setDetalhe] = useState<PropostaApi | null>(null);
  const [recusando, setRecusando] = useState<PropostaApi | null>(null);
  const [motivo, setMotivo] = useState("");
  const [erroMotivo, setErroMotivo] = useState<string | null>(null);

  const contagem = (estado: EstadoProposta) => lista.filter((p) => p.estado === estado).length;
  const visiveis = filtro === "todas" ? lista : lista.filter((p) => p.estado === filtro);
  // Mantém o painel de detalhes em sincronia com o resultado mais recente.
  const detalheAtual = detalhe ? (lista.find((p) => p.id === detalhe.id) ?? detalhe) : null;

  function aceitar(p: PropostaApi) {
    responder.mutate({ id: p.id, estado: "aceita" });
  }

  function abrirRecusa(p: PropostaApi) {
    setMotivo("");
    setErroMotivo(null);
    setRecusando(p);
  }

  function confirmarRecusa(e: React.FormEvent) {
    e.preventDefault();
    const texto = motivo.trim();
    if (texto.length < MOTIVO_MIN) {
      setErroMotivo(`Explique o motivo com pelo menos ${MOTIVO_MIN} caracteres.`);
      return;
    }
    if (!recusando) return;
    responder.mutate(
      { id: recusando.id, estado: "recusada", motivoRecusa: texto },
      { onSuccess: () => setRecusando(null) },
    );
  }

  function acoes(p: PropostaApi, tamanho: "sm" | "default" = "sm") {
    if (!ehProfessor || p.estado !== "aguardando") return null;
    return (
      <div className="flex flex-wrap gap-2">
        <Button size={tamanho} onClick={() => aceitar(p)} disabled={responder.isPending}>
          <Check className="size-4" /> Aceitar
        </Button>
        <Button
          size={tamanho}
          variant="outline"
          onClick={() => abrirRecusa(p)}
          disabled={responder.isPending}
        >
          <X className="size-4" /> Recusar
        </Button>
      </div>
    );
  }

  return (
    <PageShell
      eyebrow={ehProfessor ? "Propostas recebidas" : "Minhas propostas"}
      titulo="Painel de propostas"
      descricao={
        ehProfessor
          ? "Propostas de alunos aguardando sua decisão. Aceitar cria o Hub compartilhado da orientação e avisa o aluno."
          : "Situação de cada proposta enviada a orientadores, com data de envio e resposta."
      }
      acao={
        !ehProfessor ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/professores">
              <GraduationCap className="size-4" /> Buscar professores
            </Link>
          </Button>
        ) : null
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["todas", "aguardando", "aceita", "recusada"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFiltro(f)}
            aria-pressed={filtro === f}
            className={cn(
              "foco-visivel flex items-center justify-between rounded-lg border bg-card p-4 text-left transition-all",
              filtro === f
                ? "border-primary shadow-sm ring-1 ring-primary"
                : "border-border hover:border-primary/40",
            )}
          >
            {f === "todas" ? (
              <span className="text-sm font-medium">Todas</span>
            ) : (
              <PropostaBadge estado={f} />
            )}
            <span className="font-display text-2xl">
              {f === "todas" ? lista.length : contagem(f)}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading
          ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 w-full" />)
          : null}

        {!isLoading && visiveis.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border border-dashed border-border p-10 text-center">
            <Inbox className="size-8 text-muted-foreground" />
            <p className="mt-3 font-display text-lg">Nenhuma proposta aqui</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {ehProfessor
                ? "Quando um aluno enviar uma proposta, ela aparece neste painel."
                : "Encontre um orientador e envie sua primeira proposta."}
            </p>
          </div>
        ) : null}

        {visiveis.map((p) => (
          <Card
            key={p.id}
            className={cn(
              "transition-shadow hover:shadow-md",
              p.estado === "aguardando" && ehProfessor && "border-l-4 border-l-warning",
            )}
          >
            <CardContent className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <PropostaBadge estado={p.estado} />
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5" /> Enviada em {formatarData(p.enviadaEm)}
                    </span>
                    {p.anexo ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Paperclip className="size-3.5" /> 1 anexo
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2 font-display text-lg leading-snug">{p.tema}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.resumo}</p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {ehProfessor ? (
                      <>
                        <span className="font-medium text-foreground">{p.aluno}</span> · {p.curso}
                      </>
                    ) : (
                      <>Orientador: {p.professor}</>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setDetalhe(p)}>
                    <Eye className="size-4" /> Ver detalhes
                  </Button>
                  {acoes(p)}
                  {p.estado === "aceita" ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/hub" search={{ orientacao: p.id }}>
                        Abrir Hub
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>

              {!ehProfessor && p.estado === "aceita" ? (
                <div className="mt-4 flex items-start gap-2 rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">
                  <PartyPopper className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {p.professor} aceitou sua proposta
                    {p.respondidaEm ? ` ${haQuanto(p.respondidaEm)}` : ""}. O Hub da orientação já
                    está disponível.
                  </span>
                </div>
              ) : null}

              {p.estado === "recusada" && p.motivoRecusa ? (
                <div className="mt-4 rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                    <MessageSquareQuote className="size-3.5" /> Motivo da recusa
                  </p>
                  <p className="mt-1 text-muted-foreground">{p.motivoRecusa}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detalhes da proposta */}
      <Sheet open={detalheAtual !== null} onOpenChange={(a) => !a && setDetalhe(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {detalheAtual ? (
            <>
              <SheetHeader>
                <div>
                  <PropostaBadge estado={detalheAtual.estado} />
                </div>
                <SheetTitle className="font-display text-xl leading-snug">
                  {detalheAtual.tema}
                </SheetTitle>
                <SheetDescription>
                  Enviada em {formatarData(detalheAtual.enviadaEm)}
                  {detalheAtual.respondidaEm
                    ? ` · respondida em ${formatarData(detalheAtual.respondidaEm)}`
                    : ""}
                </SheetDescription>
              </SheetHeader>
              <dl className="mt-6 space-y-5 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-muted-foreground">Aluno</dt>
                    <dd className="font-medium">{detalheAtual.aluno}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Curso</dt>
                    <dd>{detalheAtual.curso}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-muted-foreground">Orientador</dt>
                    <dd>{detalheAtual.professor}</dd>
                  </div>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Resumo da proposta</dt>
                  <dd className="mt-1 leading-relaxed whitespace-pre-line">
                    {detalheAtual.resumo}
                  </dd>
                </div>
                {detalheAtual.mensagem ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">Mensagem ao orientador</dt>
                    <dd className="mt-1 border-l-2 border-accent pl-3 leading-relaxed italic">
                      {detalheAtual.mensagem}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-xs text-muted-foreground">Anexo</dt>
                  <dd className="mt-1">
                    {detalheAtual.anexo ? (
                      <button
                        type="button"
                        onClick={() =>
                          abrirPdf({
                            titulo: detalheAtual.anexo?.nome ?? "Anexo",
                            arquivo: detalheAtual.anexo,
                          })
                        }
                        className="foco-visivel flex w-full items-center gap-2 rounded-md border border-border p-3 text-left hover:bg-secondary/50"
                      >
                        <Paperclip className="size-4 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">{detalheAtual.anexo.nome}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatarTamanho(detalheAtual.anexo.tamanho)}
                        </span>
                      </button>
                    ) : (
                      <span className="text-muted-foreground">Nenhum arquivo anexado.</span>
                    )}
                  </dd>
                </div>
                {detalheAtual.motivoRecusa ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">Motivo da recusa</dt>
                    <dd className="mt-1 rounded-md bg-destructive/5 p-3">
                      {detalheAtual.motivoRecusa}
                    </dd>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {acoes(detalheAtual, "default")}
                  {detalheAtual.estado === "aceita" ? (
                    <Button asChild>
                      <Link to="/hub" search={{ orientacao: detalheAtual.id }}>
                        Abrir Hub
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </dl>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Motivo da recusa */}
      <Dialog open={recusando !== null} onOpenChange={(a) => !a && setRecusando(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Recusar proposta</DialogTitle>
            <DialogDescription>
              {recusando ? `${recusando.aluno} · ${recusando.tema}` : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={confirmarRecusa} className="space-y-3" noValidate>
            <label htmlFor="motivo-recusa" className="text-sm font-medium">
              Motivo da recusa
            </label>
            <Textarea
              id="motivo-recusa"
              rows={4}
              maxLength={MOTIVO_MAX}
              autoFocus
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                setErroMotivo(null);
              }}
              placeholder="Ex.: Não tenho vagas neste semestre. Sugiro procurar a área de…"
              aria-invalid={Boolean(erroMotivo)}
              aria-describedby="motivo-ajuda"
            />
            <div id="motivo-ajuda" className="flex justify-between text-xs text-muted-foreground">
              <span className={cn(erroMotivo && "text-destructive")}>
                {erroMotivo ?? "O aluno verá este texto no painel dele."}
              </span>
              <span>
                {motivo.length}/{MOTIVO_MAX}
              </span>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRecusando(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={responder.isPending}>
                {responder.isPending ? "Enviando…" : "Recusar proposta"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {visualizadorPdf}
    </PageShell>
  );
}
