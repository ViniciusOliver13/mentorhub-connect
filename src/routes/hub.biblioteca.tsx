import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BookmarkCheck,
  BookmarkX,
  Eye,
  FileText,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HubShell, validarBuscaHub } from "@/components/HubShell";
import { PdfDropzone, PdfUploadButton } from "@/components/PdfUpload";
import { useVisualizadorPdf } from "@/components/PdfViewerDialog";
import { avisarErro, useReferencias, useSessao } from "@/hooks/use-academihub";
import { enviarArquivo, formatarTamanho } from "@/lib/api/arquivos";
import type { Orientacao, Referencia } from "@/lib/api/types";
import { formatarData } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hub/biblioteca")({
  validateSearch: validarBuscaHub,
  head: () => ({
    meta: [
      { title: "Biblioteca — AcademiHub" },
      {
        name: "description",
        content: "Repositório de referências em PDF do Hub compartilhado da orientação.",
      },
      { property: "og:title", content: "Biblioteca — AcademiHub" },
      {
        property: "og:description",
        content: "Referências em PDF da orientação, com busca por título, autor e etiqueta.",
      },
    ],
  }),
  component: Biblioteca,
});

function Biblioteca() {
  return <HubShell titulo="Biblioteca">{(o) => <ConteudoBiblioteca orientacao={o} />}</HubShell>;
}

function ConteudoBiblioteca({ orientacao }: { orientacao: Orientacao }) {
  const { nome } = useSessao();
  const refs = useReferencias(orientacao.id);
  const [abrirPdf, visualizadorPdf] = useVisualizadorPdf();
  const [termo, setTermo] = useState("");
  const [soNaoFichadas, setSoNaoFichadas] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [editando, setEditando] = useState<Referencia | null>(null);

  const t = termo.trim().toLowerCase();
  const lista = [...refs.lista]
    .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
    .filter(
      (r) =>
        (!soNaoFichadas || !r.lido) &&
        (!t ||
          r.titulo.toLowerCase().includes(t) ||
          r.autores.toLowerCase().includes(t) ||
          r.etiquetas.some((e) => e.toLowerCase().includes(t))),
    );

  async function enviar(arquivos: File[]) {
    setEnviando(true);
    let ultima: Referencia | null = null;
    try {
      for (const a of arquivos) {
        const arquivo = await enviarArquivo(a, "referencia");
        ultima = await refs.criar.mutateAsync({
          titulo: a.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " "),
          autores: "",
          ano: new Date().getFullYear(),
          paginas: 0,
          etiquetas: [],
          enviadoPor: nome,
          lido: false,
          arquivo,
          criadaEm: new Date().toISOString(),
        });
      }
      if (arquivos.length === 1 && ultima) {
        toast.success("PDF adicionado. Complete os dados da referência.");
        setEditando(ultima);
      } else {
        toast.success(`${arquivos.length} PDFs adicionados à biblioteca.`);
      }
    } catch (err) {
      avisarErro(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar por título, autor ou etiqueta"
            aria-label="Buscar referências"
            className="pl-9"
          />
        </div>
        <button
          type="button"
          onClick={() => setSoNaoFichadas((v) => !v)}
          aria-pressed={soNaoFichadas}
          className={cn(
            "foco-visivel rounded-full border px-3 py-1.5 text-xs transition-colors",
            soNaoFichadas
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          Só não fichadas
        </button>
        <PdfUploadButton onArquivos={(a) => void enviar(a)} enviando={enviando} multiplo />
      </div>

      <PdfDropzone
        onArquivos={(a) => void enviar(a)}
        enviando={enviando}
        texto="Arraste PDFs aqui (ou clique) para adicionar à biblioteca da orientação"
      />

      <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {refs.isLoading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : null}
        {lista.map((r) => (
          <div
            key={r.id}
            className="flex items-start gap-4 p-4 transition-colors hover:bg-secondary/30"
          >
            <button
              type="button"
              onClick={() => abrirPdf({ titulo: r.titulo, arquivo: r.arquivo })}
              className="foco-visivel mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary transition-colors hover:bg-primary/10"
              aria-label={`Visualizar ${r.titulo}`}
            >
              <FileText className="size-4 text-secondary-foreground" />
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => abrirPdf({ titulo: r.titulo, arquivo: r.arquivo })}
                className="foco-visivel rounded-sm text-left text-sm font-medium hover:underline"
              >
                {r.titulo}
              </button>
              <p className="text-xs text-muted-foreground">
                {[
                  r.autores || "Autores não informados",
                  r.ano,
                  r.paginas ? `${r.paginas} páginas` : null,
                  r.arquivo ? formatarTamanho(r.arquivo.tamanho) : null,
                  `enviado por ${r.enviadoPor} em ${formatarData(r.criadaEm)}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {r.etiquetas.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setTermo(e)}
                    className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground hover:bg-secondary/70"
                  >
                    {e}
                  </button>
                ))}
                {r.lido ? (
                  <span className="rounded-full border border-success/40 bg-success/15 px-2 py-0.5 text-[11px] text-success">
                    Fichada
                  </span>
                ) : (
                  <span className="rounded-full border border-warning/40 bg-warning/20 px-2 py-0.5 text-[11px] text-warning-foreground">
                    Não fichada
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => abrirPdf({ titulo: r.titulo, arquivo: r.arquivo })}
              >
                <Eye className="size-4" /> <span className="hidden sm:inline">Abrir</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Mais ações para ${r.titulo}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => refs.atualizar.mutate({ id: r.id, campos: { lido: !r.lido } })}
                  >
                    {r.lido ? (
                      <>
                        <BookmarkX className="size-4" /> Marcar como não fichada
                      </>
                    ) : (
                      <>
                        <BookmarkCheck className="size-4" /> Marcar como fichada
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setEditando(r)}>
                    <Pencil className="size-4" /> Editar dados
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
                    titulo="Excluir referência?"
                    descricao={`"${r.titulo}" e o PDF anexado serão removidos da biblioteca da orientação.`}
                    onConfirmar={() =>
                      refs.excluir.mutate(r.id, {
                        onSuccess: () => toast.success("Referência excluída."),
                      })
                    }
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
        {!refs.isLoading && lista.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {refs.lista.length === 0
              ? "A biblioteca está vazia. Envie o primeiro PDF da orientação."
              : "Nenhuma referência encontrada."}
          </p>
        ) : null}
      </div>

      <DialogReferencia
        referencia={editando}
        onFechar={() => setEditando(null)}
        onSalvar={async (campos) => {
          if (!editando) return;
          await refs.atualizar.mutateAsync({ id: editando.id, campos });
          toast.success("Referência atualizada.");
          setEditando(null);
        }}
      />
      {visualizadorPdf}
    </div>
  );
}

const anoAtual = new Date().getFullYear();
const schemaReferencia = z.object({
  titulo: z.string().trim().min(3, "Informe o título.").max(200, "Máximo de 200 caracteres."),
  autores: z.string().trim().max(200, "Máximo de 200 caracteres."),
  ano: z.coerce
    .number({ invalid_type_error: "Ano inválido." })
    .int("Ano inválido.")
    .min(1900, "Ano inválido.")
    .max(anoAtual + 1, "Ano inválido."),
  paginas: z.coerce.number().int().min(0, "Valor inválido.").max(5000, "Valor inválido."),
  etiquetas: z.string().max(200, "Máximo de 200 caracteres."),
  lido: z.boolean(),
});
type FormReferencia = z.infer<typeof schemaReferencia>;

function DialogReferencia({
  referencia,
  onFechar,
  onSalvar,
}: {
  referencia: Referencia | null;
  onFechar: () => void;
  onSalvar: (campos: Omit<FormReferencia, "etiquetas"> & { etiquetas: string[] }) => Promise<void>;
}) {
  const form = useForm<FormReferencia>({
    resolver: zodResolver(schemaReferencia),
    values: referencia
      ? {
          titulo: referencia.titulo,
          autores: referencia.autores,
          ano: referencia.ano,
          paginas: referencia.paginas,
          etiquetas: referencia.etiquetas.join(", "),
          lido: referencia.lido,
        }
      : { titulo: "", autores: "", ano: anoAtual, paginas: 0, etiquetas: "", lido: false },
  });

  return (
    <Dialog open={referencia !== null} onOpenChange={(a) => !a && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Dados da referência</DialogTitle>
          <DialogDescription>
            {referencia?.arquivo ? referencia.arquivo.nome : "Referência da biblioteca"}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            noValidate
            className="space-y-4"
            onSubmit={form.handleSubmit(async (d) => {
              try {
                await onSalvar({
                  ...d,
                  etiquetas: d.etiquetas
                    .split(",")
                    .map((e) => e.trim().toLowerCase())
                    .filter(Boolean),
                });
              } catch {
                // erro já exibido em toast
              }
            })}
          >
            <FormField
              control={form.control}
              name="titulo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="autores"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Autores</FormLabel>
                  <FormControl>
                    <Input placeholder="Sobrenome, N.; Sobrenome, N." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="ano"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ano</FormLabel>
                    <FormControl>
                      <Input type="number" inputMode="numeric" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paginas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Páginas</FormLabel>
                    <FormControl>
                      <Input type="number" inputMode="numeric" min={0} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="etiquetas"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Etiquetas</FormLabel>
                  <FormControl>
                    <Input placeholder="métricas, revisão, corpus" {...field} />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">Separe por vírgulas.</p>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lido"
              render={({ field }) => (
                <FormItem>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="size-4 accent-[var(--primary)]"
                    />
                    Referência já fichada
                  </label>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onFechar}>
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Salvando…" : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
