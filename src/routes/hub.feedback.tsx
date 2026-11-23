import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Eye, FileText, Files, MessageSquare, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HubShell, validarBuscaHub } from "@/components/HubShell";
import {
  MentionTextarea,
  TextoComMencoes,
  tokenDeMencao,
  type OpcaoMencao,
} from "@/components/MentionTextarea";
import { PdfUploadButton } from "@/components/PdfUpload";
import { useVisualizadorPdf } from "@/components/PdfViewerDialog";
import {
  useComentarios,
  useEntregas,
  useEnviarEntregas,
  useReferencias,
  useSessao,
} from "@/hooks/use-academihub";
import type { ArquivoEntrega, ArquivoRef, Comentario, Orientacao } from "@/lib/api/types";
import { formatarQuando } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hub/feedback")({
  validateSearch: validarBuscaHub,
  head: () => ({
    meta: [
      { title: "Feedback da entrega — AcademiHub" },
      {
        name: "description",
        content:
          "Revisão da entrega atual do Hub com comentários por arquivo entre aluno e orientador.",
      },
      { property: "og:title", content: "Feedback da entrega — AcademiHub" },
      {
        property: "og:description",
        content: "Comentários de revisão da entrega atual, organizados por arquivo.",
      },
    ],
  }),
  component: Feedback,
});

const ESTADOS_ARQUIVO: ArquivoEntrega["estado"][] = ["Em revisão", "Ajustes pedidos", "Aprovado"];

const corEstado: Record<ArquivoEntrega["estado"], string> = {
  "Em revisão": "border-primary/30 bg-primary/10 text-primary",
  "Ajustes pedidos": "border-warning/40 bg-warning/20 text-warning-foreground",
  Aprovado: "border-success/40 bg-success/15 text-success",
};

type OpcaoComArquivo = OpcaoMencao & { arquivo?: ArquivoRef | undefined };

function Feedback() {
  return (
    <HubShell titulo="Feedback da entrega">{(o) => <ConteudoFeedback orientacao={o} />}</HubShell>
  );
}

function ConteudoFeedback({ orientacao }: { orientacao: Orientacao }) {
  const oid = orientacao.id;
  const { perfil, nome, email } = useSessao();
  const entregas = useEntregas(oid);
  const comentarios = useComentarios(oid);
  const referencias = useReferencias(oid);
  const { enviar, enviando } = useEnviarEntregas(oid);
  const [abrirPdf, visualizadorPdf] = useVisualizadorPdf();

  const [selecionado, setSelecionado] = useState<string>("todos");
  const [texto, setTexto] = useState("");
  const [trecho, setTrecho] = useState("");
  const [arquivoDoComentario, setArquivoDoComentario] = useState<string>("");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");

  const arquivos = [...entregas.lista].sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm));
  const arquivoAtual = arquivos.find((a) => a.id === selecionado);
  const alvoComentario = arquivoAtual?.id ?? (arquivoDoComentario || arquivos[0]?.id || "");

  const opcoes: OpcaoComArquivo[] = useMemo(
    () => [
      ...entregas.lista.map((a) => ({
        id: a.id,
        token: tokenDeMencao(a.titulo),
        rotulo: a.titulo,
        grupo: "Entrega",
        arquivo: a.arquivo,
      })),
      ...referencias.lista.map((r) => ({
        id: r.id,
        token: tokenDeMencao(r.arquivo?.nome ?? r.titulo),
        rotulo: r.titulo,
        grupo: "Biblioteca",
        arquivo: r.arquivo,
      })),
    ],
    [entregas.lista, referencias.lista],
  );

  const lista = [...comentarios.lista]
    .filter((c) => selecionado === "todos" || c.arquivoId === selecionado)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const contagem = (id: string) => comentarios.lista.filter((c) => c.arquivoId === id).length;
  const nomeArquivo = (id: string) =>
    arquivos.find((a) => a.id === id)?.titulo ?? "Arquivo removido";

  const ehMeu = (c: Comentario) =>
    c.autorEmail !== null ? c.autorEmail === email : c.autor === nome;

  function publicar(e?: React.FormEvent) {
    e?.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo) return;
    if (!alvoComentario) {
      toast.error("Envie um arquivo para poder comentar nele.");
      return;
    }
    comentarios.criar.mutate(
      {
        arquivoId: alvoComentario,
        autor: nome,
        autorEmail: email,
        papel: perfil === "professor" ? "Orientador" : "Aluno",
        criadoEm: new Date().toISOString(),
        texto: conteudo,
        ...(trecho.trim() ? { trecho: trecho.trim() } : {}),
      },
      {
        onSuccess: () => {
          setTexto("");
          setTrecho("");
        },
      },
    );
  }

  function salvarEdicao(c: Comentario) {
    const conteudo = textoEdicao.trim();
    if (!conteudo) return;
    comentarios.atualizar.mutate(
      { id: c.id, campos: { texto: conteudo, editadoEm: new Date().toISOString() } },
      { onSuccess: () => setEditandoId(null) },
    );
  }

  const abrirMencao = (o: OpcaoMencao) => {
    const alvo = opcoes.find((x) => x.id === o.id);
    abrirPdf({ titulo: o.rotulo, arquivo: alvo?.arquivo });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      {/* Arquivos da entrega */}
      <aside className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Arquivos da entrega
          </h2>
          <PdfUploadButton
            onArquivos={(a) => void enviar(a)}
            enviando={enviando}
            size="sm"
            variant="ghost"
          >
            Enviar
          </PdfUploadButton>
        </div>

        <button
          type="button"
          onClick={() => setSelecionado("todos")}
          aria-pressed={selecionado === "todos"}
          className={cn(
            "foco-visivel flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
            selecionado === "todos"
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border bg-card hover:bg-secondary/40",
          )}
        >
          <Files className="size-4 text-muted-foreground" />
          <span className="flex-1 text-sm font-medium">Todos os arquivos</span>
          <span className="rounded-full bg-secondary px-2 text-xs">{comentarios.lista.length}</span>
        </button>

        {entregas.isLoading ? <Skeleton className="h-20" /> : null}
        {arquivos.map((a) => (
          <div
            key={a.id}
            className={cn(
              "rounded-lg border bg-card p-3 transition-colors",
              selecionado === a.id ? "border-primary ring-1 ring-primary" : "border-border",
            )}
          >
            <button
              type="button"
              onClick={() => setSelecionado(a.id)}
              aria-pressed={selecionado === a.id}
              className="foco-visivel flex w-full items-start gap-3 rounded-sm text-left"
            >
              <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{a.titulo}</span>
                <span className="block text-xs text-muted-foreground">
                  {a.paginas ? `${a.paginas} págs · ` : ""}
                  {formatarQuando(a.enviadoEm)}
                </span>
              </span>
              <span
                className="flex items-center gap-1 rounded-full bg-secondary px-2 text-xs"
                title="Comentários"
              >
                <MessageSquare className="size-3" /> {contagem(a.id)}
              </span>
            </button>
            <div className="mt-2 flex items-center gap-1 pl-7">
              {perfil === "professor" ? (
                <Select
                  value={a.estado}
                  onValueChange={(v) =>
                    entregas.atualizar.mutate({
                      id: a.id,
                      campos: { estado: v as ArquivoEntrega["estado"] },
                    })
                  }
                >
                  <SelectTrigger
                    aria-label={`Status de ${a.titulo}`}
                    className={cn(
                      "h-6 w-auto gap-1 rounded-full px-2 text-[11px]",
                      corEstado[a.estado],
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS_ARQUIVO.map((e) => (
                      <SelectItem key={e} value={e}>
                        {e}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span
                  className={cn(
                    "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    corEstado[a.estado],
                  )}
                >
                  {a.estado}
                </span>
              )}
              <span className="flex-1" />
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={`Visualizar ${a.titulo}`}
                onClick={() => abrirPdf({ titulo: a.titulo, arquivo: a.arquivo })}
              >
                <Eye className="size-3.5" />
              </Button>
              <ConfirmDialog
                gatilho={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground hover:text-destructive"
                    aria-label={`Excluir ${a.titulo}`}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                }
                titulo="Excluir arquivo da entrega?"
                descricao={`"${a.titulo}" e os ${contagem(a.id)} comentários dele serão removidos.`}
                onConfirmar={() =>
                  entregas.excluir.mutate(a.id, {
                    onSuccess: () => {
                      if (selecionado === a.id) setSelecionado("todos");
                      void comentarios.refetch();
                    },
                  })
                }
              />
            </div>
          </div>
        ))}
        {!entregas.isLoading && arquivos.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            Nenhum arquivo enviado ainda.
          </p>
        ) : null}
      </aside>

      {/* Comentários */}
      <div className="min-w-0 space-y-4">
        <Card>
          <CardContent className="p-5">
            <form className="space-y-3" onSubmit={publicar}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Comentar em</span>
                {arquivoAtual ? (
                  <span className="font-medium">{arquivoAtual.titulo}</span>
                ) : (
                  <Select
                    value={alvoComentario}
                    onValueChange={setArquivoDoComentario}
                    disabled={arquivos.length === 0}
                  >
                    <SelectTrigger
                      className="h-8 w-auto max-w-full"
                      aria-label="Arquivo do comentário"
                    >
                      <SelectValue placeholder="Escolha o arquivo" />
                    </SelectTrigger>
                    <SelectContent>
                      {arquivos.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.titulo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <Input
                value={trecho}
                onChange={(e) => setTrecho(e.target.value)}
                placeholder="Trecho (opcional) — ex.: seção 2.1, página 4"
                aria-label="Trecho do arquivo"
                className="h-8 text-xs"
                maxLength={80}
              />
              <MentionTextarea
                value={texto}
                onChange={setTexto}
                opcoes={opcoes}
                aria-label="Comentário"
                onSubmitAtalho={() => publicar()}
                placeholder={
                  perfil === "aluno"
                    ? "Responder ao feedback do orientador…"
                    : "Escrever um comentário de revisão…"
                }
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!texto.trim() || comentarios.criar.isPending}
                >
                  Publicar comentário
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {comentarios.isLoading ? <Skeleton className="h-28" /> : null}
        {!comentarios.isLoading && lista.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhum comentário {arquivoAtual ? "neste arquivo" : "ainda"}.
          </div>
        ) : null}

        <ol className="space-y-3">
          {lista.map((c) => (
            <li key={c.id}>
              <Card className={cn(c.papel === "Orientador" && "border-l-4 border-l-accent")}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{c.autor}</p>
                    <span className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
                      {c.papel}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatarQuando(c.criadoEm)}
                      {c.editadoEm ? " · editado" : ""}
                    </span>
                    {selecionado === "todos" ? (
                      <button
                        type="button"
                        onClick={() => setSelecionado(c.arquivoId)}
                        className="foco-visivel ml-auto flex items-center gap-1 rounded-sm text-xs text-muted-foreground hover:text-foreground"
                      >
                        <FileText className="size-3" /> {nomeArquivo(c.arquivoId)}
                      </button>
                    ) : null}
                  </div>
                  {c.trecho ? (
                    <p className="mt-3 border-l-2 border-accent pl-3 text-xs text-muted-foreground italic">
                      {c.trecho}
                    </p>
                  ) : null}

                  {editandoId === c.id ? (
                    <div className="mt-3 space-y-2">
                      <MentionTextarea
                        value={textoEdicao}
                        onChange={setTextoEdicao}
                        opcoes={opcoes}
                        autoFocus
                        aria-label="Editar comentário"
                        onSubmitAtalho={() => salvarEdicao(c)}
                      />
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setEditandoId(null)}>
                          Cancelar
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => salvarEdicao(c)}
                          disabled={!textoEdicao.trim() || comentarios.atualizar.isPending}
                        >
                          Salvar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">
                      <TextoComMencoes texto={c.texto} opcoes={opcoes} onAbrir={abrirMencao} />
                    </p>
                  )}

                  {ehMeu(c) && editandoId !== c.id ? (
                    <div className="mt-3 flex gap-1 border-t border-border pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          setTextoEdicao(c.texto);
                          setEditandoId(c.id);
                        }}
                      >
                        <Pencil className="size-3.5" /> Editar
                      </Button>
                      <ConfirmDialog
                        gatilho={
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" /> Excluir
                          </Button>
                        }
                        titulo="Excluir comentário?"
                        descricao="O comentário será removido para você e sua dupla de orientação."
                        onConfirmar={() => comentarios.excluir.mutate(c.id)}
                      />
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </div>
      {visualizadorPdf}
    </div>
  );
}
