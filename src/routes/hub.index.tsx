import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  MessageSquare,
  MoreHorizontal,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { EtapaBadge } from "@/components/EstadoBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HubShell, validarBuscaHub } from "@/components/HubShell";
import { PdfUploadButton } from "@/components/PdfUpload";
import { useVisualizadorPdf } from "@/components/PdfViewerDialog";
import type { EstadoEtapa } from "@/data/academihub";
import {
  useAtividades,
  useEntregas,
  useEnviarEntregas,
  useEtapas,
  useReferencias,
  useSessao,
} from "@/hooks/use-academihub";
import type { Atividade, Etapa, EstadoAtividade, Orientacao } from "@/lib/api/types";
import { descreverPrazo, diasAte, formatarData, formatarQuando } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hub/")({
  validateSearch: validarBuscaHub,
  head: () => ({
    meta: [
      { title: "Dashboard do Hub — AcademiHub" },
      {
        name: "description",
        content:
          "Cronograma de etapas, próximas entregas, progresso da pesquisa e atividades da orientação.",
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

/** Etapa não concluída com prazo vencido conta como atrasada. */
function estadoEfetivo(e: Etapa): EstadoEtapa {
  if (e.estado !== "concluida" && diasAte(e.prazo) < 0) return "atrasada";
  return e.estado;
}

const corPonto: Record<EstadoEtapa, string> = {
  concluida: "bg-success",
  atrasada: "bg-destructive",
  em_andamento: "bg-accent",
  pendente: "border border-border bg-muted",
};

function HubDashboard() {
  return <HubShell>{(o) => <PainelHub orientacao={o} />}</HubShell>;
}

function PainelHub({ orientacao }: { orientacao: Orientacao }) {
  const oid = orientacao.id;
  const etapas = useEtapas(oid);
  const referencias = useReferencias(oid);
  const entregas = useEntregas(oid);
  const { enviar, enviando } = useEnviarEntregas(oid);
  const [abrirPdf, visualizadorPdf] = useVisualizadorPdf();
  const [editando, setEditando] = useState<Etapa | "nova" | null>(null);

  const lista = [...etapas.lista].sort((a, b) => a.prazo.localeCompare(b.prazo));
  const concluidas = lista.filter((e) => e.estado === "concluida").length;
  const progresso = lista.length ? Math.round((concluidas / lista.length) * 100) : 0;
  const atrasadas = lista.filter((e) => estadoEfetivo(e) === "atrasada");
  const proxima = lista.find((e) => e.estado !== "concluida" && diasAte(e.prazo) >= 0);
  const naoLidas = referencias.lista.filter((r) => !r.lido).length;
  const entregaAtual = [...entregas.lista].sort((a, b) =>
    b.enviadoEm.localeCompare(a.enviadoEm),
  )[0];

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Progresso geral</p>
            <p className="mt-1 font-display text-3xl">{progresso}%</p>
            <Progress value={progresso} className="mt-3" />
            <p className="mt-2 text-xs text-muted-foreground">
              {concluidas} de {lista.length} etapas concluídas
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Próxima entrega</p>
            {proxima ? (
              <>
                <p className="mt-1 line-clamp-2 font-display text-xl leading-snug">
                  {proxima.titulo}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="size-3.5" /> {formatarData(proxima.prazo)} ·{" "}
                  {descreverPrazo(proxima.prazo)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Nenhum prazo futuro.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Em revisão</p>
            {entregaAtual ? (
              <>
                <p className="mt-1 truncate font-display text-xl leading-snug">
                  {entregaAtual.titulo}
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <FileText className="size-3.5" />
                  {entregaAtual.paginas ? `${entregaAtual.paginas} páginas · ` : ""}
                  {formatarQuando(entregaAtual.enviadoEm)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Nenhum arquivo enviado.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Referências</p>
            <p className="mt-1 font-display text-3xl">{referencias.lista.length}</p>
            <p className="mt-2 text-xs text-muted-foreground">{naoLidas} ainda não fichadas</p>
          </CardContent>
        </Card>
      </div>

      {atrasadas.length > 0 ? (
        <div className="mb-6 flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4">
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

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl">Cronograma de atividades</h2>
                <p className="text-xs text-muted-foreground">
                  Etapas da pesquisa com prazo. Aluno e orientador podem editar.
                </p>
              </div>
              <Button size="sm" onClick={() => setEditando("nova")}>
                <Plus className="size-4" /> Nova etapa
              </Button>
            </div>

            {etapas.isLoading ? (
              <div className="mt-5 space-y-3">
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </div>
            ) : lista.length === 0 ? (
              <div className="mt-5 rounded-md border border-dashed border-border p-8 text-center">
                <p className="font-display text-lg">Cronograma vazio</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Cadastre as etapas da pesquisa (tema, revisão, qualificação, defesa…).
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-4"
                  onClick={() => setEditando("nova")}
                >
                  <Plus className="size-4" /> Cadastrar primeira etapa
                </Button>
              </div>
            ) : (
              <ol className="mt-5">
                {lista.map((e, i) => {
                  const estado = estadoEfetivo(e);
                  return (
                    <li key={e.id} className="group relative flex gap-4 pb-6 last:pb-0">
                      <div className="flex flex-col items-center pt-1">
                        <span className={cn("size-3 shrink-0 rounded-full", corPonto[estado])} />
                        {i < lista.length - 1 ? <span className="w-px flex-1 bg-border" /> : null}
                      </div>
                      <div className="min-w-0 flex-1 pb-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={cn(
                              "text-sm font-medium",
                              e.estado === "concluida" && "text-muted-foreground line-through",
                            )}
                          >
                            {e.titulo}
                          </p>
                          <EtapaBadge estado={estado} />
                        </div>
                        {e.descricao ? (
                          <p className="mt-1 text-sm text-muted-foreground">{e.descricao}</p>
                        ) : null}
                        <p className="mt-1 text-xs text-muted-foreground">
                          Prazo: {formatarData(e.prazo)}
                          {e.estado !== "concluida" ? ` · ${descreverPrazo(e.prazo)}` : ""}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 shrink-0"
                            aria-label={`Ações da etapa ${e.titulo}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {e.estado !== "concluida" ? (
                            <DropdownMenuItem
                              onSelect={() =>
                                etapas.atualizar.mutate({
                                  id: e.id,
                                  campos: { estado: "concluida" },
                                })
                              }
                            >
                              <CheckCircle2 className="size-4" /> Marcar como concluída
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onSelect={() =>
                                etapas.atualizar.mutate({
                                  id: e.id,
                                  campos: { estado: "em_andamento" },
                                })
                              }
                            >
                              <CheckCircle2 className="size-4" /> Reabrir etapa
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onSelect={() => setEditando(e)}>
                            <Pencil className="size-4" /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <ConfirmDialog
                            gatilho={
                              <DropdownMenuItem
                                className="text-destructive"
                                onSelect={(ev) => ev.preventDefault()}
                              >
                                <Trash2 className="size-4" /> Excluir
                              </DropdownMenuItem>
                            }
                            titulo="Excluir etapa?"
                            descricao={`"${e.titulo}" será removida do cronograma.`}
                            onConfirmar={() => etapas.excluir.mutate(e.id)}
                          />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  );
                })}
              </ol>
            )}
          </CardContent>
        </Card>

        <aside className="space-y-4">
          <Card className="bg-secondary/40">
            <CardContent className="space-y-2 p-6">
              <h2 className="mb-1 font-display text-lg">Atalhos</h2>
              <PdfUploadButton
                onArquivos={(arqs) => void enviar(arqs)}
                enviando={enviando}
                multiplo
                size="sm"
                className="w-full justify-start"
              >
                Enviar PDF para revisão
              </PdfUploadButton>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                disabled={!entregaAtual}
                onClick={() =>
                  entregaAtual &&
                  abrirPdf({ titulo: entregaAtual.titulo, arquivo: entregaAtual.arquivo })
                }
              >
                <Eye className="size-4" /> Visualizar PDF em revisão
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/hub/biblioteca" search={{ orientacao: oid }}>
                  <FileText className="size-4" /> Biblioteca de PDFs
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/hub/feedback" search={{ orientacao: oid }}>
                  <MessageSquare className="size-4" /> Feedback da entrega
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link to="/hub/notas" search={{ orientacao: oid }}>
                  <NotebookPen className="size-4" /> Bloco de notas
                </Link>
              </Button>
            </CardContent>
          </Card>
          <PainelAtividades orientacaoId={oid} />
        </aside>
      </div>

      <DialogEtapa
        aberto={editando !== null}
        etapa={editando === "nova" ? null : editando}
        onFechar={() => setEditando(null)}
        onSalvar={async (dados) => {
          if (editando === "nova") await etapas.criar.mutateAsync(dados);
          else if (editando) await etapas.atualizar.mutateAsync({ id: editando.id, campos: dados });
          setEditando(null);
        }}
      />
      {visualizadorPdf}
    </>
  );
}

// ── Etapa: criar / editar ─────────────────────────────────────────────────

const schemaEtapa = z.object({
  titulo: z.string().trim().min(3, "Dê um título à etapa.").max(100, "Máximo de 100 caracteres."),
  descricao: z.string().trim().max(300, "Máximo de 300 caracteres."),
  prazo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe o prazo."),
  estado: z.enum(["pendente", "em_andamento", "concluida", "atrasada"]),
});
type FormEtapa = z.infer<typeof schemaEtapa>;

const rotulosEstado: Record<EstadoEtapa, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  atrasada: "Atrasada",
};

function DialogEtapa({
  aberto,
  etapa,
  onFechar,
  onSalvar,
}: {
  aberto: boolean;
  etapa: Etapa | null;
  onFechar: () => void;
  onSalvar: (dados: FormEtapa) => Promise<void>;
}) {
  const form = useForm<FormEtapa>({
    resolver: zodResolver(schemaEtapa),
    values: etapa
      ? {
          titulo: etapa.titulo,
          descricao: etapa.descricao,
          prazo: etapa.prazo,
          estado: etapa.estado,
        }
      : { titulo: "", descricao: "", prazo: "", estado: "pendente" },
  });

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            {etapa ? "Editar etapa" : "Nova etapa"}
          </DialogTitle>
          <DialogDescription>Etapa do cronograma compartilhado da orientação.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(async (d) => {
              try {
                await onSalvar(d);
              } catch {
                // erro já exibido em toast
              }
            })}
            className="space-y-4"
            noValidate
          >
            <FormField
              control={form.control}
              name="titulo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex.: Qualificação" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Descrição <span className="text-muted-foreground">(opcional)</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="O que precisa ser entregue?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="prazo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="estado"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(["pendente", "em_andamento", "concluida", "atrasada"] as const).map(
                          (v) => (
                            <SelectItem key={v} value={v}>
                              {rotulosEstado[v]}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onFechar}>
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Salvando…" : etapa ? "Salvar" : "Adicionar etapa"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ── Atividades (tarefas com status) ───────────────────────────────────────

const rotulosAtividade: Record<EstadoAtividade, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};

const corAtividade: Record<EstadoAtividade, string> = {
  pendente: "border-border text-muted-foreground",
  em_andamento: "border-primary/40 bg-primary/10 text-primary",
  concluida: "border-success/40 bg-success/15 text-success",
};

function PainelAtividades({ orientacaoId }: { orientacaoId: string }) {
  const { nome } = useSessao();
  const atividades = useAtividades(orientacaoId);
  const [nova, setNova] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");
  const [filtro, setFiltro] = useState<"abertas" | "todas">("abertas");

  const ordem: Record<EstadoAtividade, number> = { em_andamento: 0, pendente: 1, concluida: 2 };
  const lista = [...atividades.lista]
    .filter((a) => filtro === "todas" || a.estado !== "concluida")
    .sort(
      (a, b) => ordem[a.estado] - ordem[b.estado] || b.atualizadaEm.localeCompare(a.atualizadaEm),
    );
  const concluidas = atividades.lista.filter((a) => a.estado === "concluida").length;

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const titulo = nova.trim();
    if (!titulo) return;
    atividades.criar.mutate(
      { titulo, estado: "pendente", responsavel: nome, atualizadaEm: new Date().toISOString() },
      { onSuccess: () => setNova("") },
    );
  }

  function atualizar(a: Atividade, campos: Partial<Pick<Atividade, "titulo" | "estado">>) {
    atividades.atualizar.mutate({
      id: a.id,
      campos: { ...campos, responsavel: nome, atualizadaEm: new Date().toISOString() },
    });
  }

  function salvarEdicao(a: Atividade) {
    const titulo = textoEdicao.trim();
    if (titulo && titulo !== a.titulo) atualizar(a, { titulo });
    setEditandoId(null);
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg">Atividades</h2>
          <div className="flex rounded-md border border-border p-0.5 text-xs">
            {(["abertas", "todas"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltro(f)}
                aria-pressed={filtro === f}
                className={cn(
                  "foco-visivel rounded-sm px-2 py-0.5 capitalize",
                  filtro === f ? "bg-secondary font-medium" : "text-muted-foreground",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {concluidas} de {atividades.lista.length} concluídas
        </p>

        <form onSubmit={adicionar} className="mt-4 flex gap-2">
          <Input
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            placeholder="Nova atividade…"
            aria-label="Nova atividade"
            maxLength={140}
            className="h-9"
          />
          <Button
            type="submit"
            size="icon"
            className="size-9 shrink-0"
            aria-label="Adicionar atividade"
            disabled={!nova.trim() || atividades.criar.isPending}
          >
            <Plus className="size-4" />
          </Button>
        </form>

        <ul className="mt-4 space-y-2">
          {atividades.isLoading ? <Skeleton className="h-16" /> : null}
          {!atividades.isLoading && lista.length === 0 ? (
            <li className="py-4 text-center text-sm text-muted-foreground">
              {filtro === "abertas" ? "Nenhuma atividade em aberto. 🎉" : "Nenhuma atividade."}
            </li>
          ) : null}
          {lista.map((a) => (
            <li key={a.id} className="group rounded-md border border-border p-3 text-sm">
              {editandoId === a.id ? (
                <Input
                  autoFocus
                  value={textoEdicao}
                  onChange={(e) => setTextoEdicao(e.target.value)}
                  onBlur={() => salvarEdicao(a)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") salvarEdicao(a);
                    if (e.key === "Escape") setEditandoId(null);
                  }}
                  aria-label="Editar atividade"
                  className="h-8"
                />
              ) : (
                <p
                  className={cn(
                    "leading-snug",
                    a.estado === "concluida" && "text-muted-foreground line-through",
                  )}
                >
                  {a.titulo}
                </p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <Select
                  value={a.estado}
                  onValueChange={(v) => atualizar(a, { estado: v as EstadoAtividade })}
                >
                  <SelectTrigger
                    aria-label="Status da atividade"
                    className={cn(
                      "h-7 w-auto gap-1 rounded-full px-2.5 text-[11px]",
                      corAtividade[a.estado],
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(rotulosAtividade) as EstadoAtividade[]).map((v) => (
                      <SelectItem key={v} value={v}>
                        {rotulosAtividade[v]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
                  {a.responsavel.split(" ")[0]} · {formatarQuando(a.atualizadaEm)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={`Editar "${a.titulo}"`}
                  onClick={() => {
                    setTextoEdicao(a.titulo);
                    setEditandoId(a.id);
                  }}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <ConfirmDialog
                  gatilho={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      aria-label={`Excluir "${a.titulo}"`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  }
                  titulo="Excluir atividade?"
                  descricao={`"${a.titulo}" será removida.`}
                  onConfirmar={() => atividades.excluir.mutate(a.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
