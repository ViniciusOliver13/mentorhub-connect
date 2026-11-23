import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Lock, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HubShell, validarBuscaHub } from "@/components/HubShell";
import { useNotas, useSessao } from "@/hooks/use-academihub";
import type { Nota, Orientacao } from "@/lib/api/types";
import { formatarQuando } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hub/notas")({
  validateSearch: validarBuscaHub,
  head: () => ({
    meta: [
      { title: "Bloco de notas — AcademiHub" },
      {
        name: "description",
        content:
          "Editor em tela cheia para as notas privadas compartilhadas entre orientador e orientando dentro do Hub.",
      },
      { property: "og:title", content: "Bloco de notas — AcademiHub" },
      {
        property: "og:description",
        content:
          "Espaço de escrita amplo e privado, compartilhado apenas pela dupla da orientação.",
      },
    ],
  }),
  component: BlocoDeNotas,
});

function BlocoDeNotas() {
  return (
    <HubShell titulo="Bloco de notas" larga>
      {(o) => <Editor orientacao={o} />}
    </HubShell>
  );
}

/** Destaca as ocorrências do termo buscado. */
function Destaque({ texto, termo }: { texto: string; termo: string }) {
  if (!termo) return <>{texto}</>;
  const i = texto.toLowerCase().indexOf(termo.toLowerCase());
  if (i < 0) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, i)}
      <mark className="rounded-sm bg-warning/40 px-0.5 text-foreground">
        {texto.slice(i, i + termo.length)}
      </mark>
      {texto.slice(i + termo.length)}
    </>
  );
}

/** Trecho do conteúdo em volta da primeira ocorrência do termo. */
function trechoCom(conteudo: string, termo: string): string {
  const i = conteudo.toLowerCase().indexOf(termo.toLowerCase());
  if (i < 0) return conteudo.slice(0, 80);
  const inicio = Math.max(0, i - 30);
  return `${inicio > 0 ? "…" : ""}${conteudo.slice(inicio, i + termo.length + 50).replace(/\s+/g, " ")}`;
}

type Rascunho = Pick<Nota, "id" | "titulo" | "conteudo">;

function Editor({ orientacao }: { orientacao: Orientacao }) {
  const { nome } = useSessao();
  const notas = useNotas(orientacao.id);
  const [ativa, setAtiva] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [status, setStatus] = useState<"salvo" | "pendente" | "salvando">("salvo");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendente = useRef<Rascunho | null>(null);

  const ordenadas = useMemo(
    () => [...notas.lista].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
    [notas.lista],
  );
  const termo = busca.trim();
  const filtradas = termo
    ? ordenadas.filter(
        (n) =>
          n.titulo.toLowerCase().includes(termo.toLowerCase()) ||
          n.conteudo.toLowerCase().includes(termo.toLowerCase()),
      )
    : ordenadas;

  const nota = ordenadas.find((n) => n.id === ativa) ?? ordenadas[0] ?? null;

  // Carrega o rascunho quando a nota ativa muda.
  useEffect(() => {
    if (nota && rascunho?.id !== nota.id) {
      setRascunho({ id: nota.id, titulo: nota.titulo, conteudo: nota.conteudo });
      setStatus("salvo");
    }
    if (!nota) setRascunho(null);
  }, [nota, rascunho?.id]);

  function salvarAgora() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const r = pendente.current;
    if (!r) return;
    pendente.current = null;
    setStatus("salvando");
    notas.atualizar.mutate(
      {
        id: r.id,
        campos: {
          titulo: r.titulo,
          conteudo: r.conteudo,
          autor: nome,
          atualizadoEm: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => setStatus(pendente.current ? "pendente" : "salvo"),
        onError: () => setStatus("pendente"),
      },
    );
  }

  // Salva o que estiver pendente ao sair da página.
  useEffect(() => () => salvarAgora(), []); // eslint-disable-line react-hooks/exhaustive-deps

  function editar(campos: Partial<Rascunho>) {
    if (!rascunho) return;
    const novo = { ...rascunho, ...campos };
    setRascunho(novo);
    pendente.current = novo;
    setStatus("pendente");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(salvarAgora, 700);
  }

  function selecionar(id: string) {
    salvarAgora();
    setAtiva(id);
  }

  function novaNota() {
    salvarAgora();
    setBusca("");
    notas.criar.mutate(
      { titulo: "", conteudo: "", autor: nome, atualizadoEm: new Date().toISOString() },
      { onSuccess: (n) => setAtiva(n.id) },
    );
  }

  function excluir(n: Nota) {
    if (pendente.current?.id === n.id) {
      pendente.current = null;
      if (timer.current) clearTimeout(timer.current);
    }
    const proxima = ordenadas.find((x) => x.id !== n.id);
    notas.excluir.mutate(n.id, {
      onSuccess: () => {
        setAtiva(proxima?.id ?? null);
        toast.success("Nota excluída.");
      },
    });
  }

  const palavras = (rascunho?.conteudo ?? "").trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <aside className="lg:border-r lg:border-border lg:pr-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Notas da dupla
          </h2>
          <Button variant="ghost" size="sm" onClick={novaNota} disabled={notas.criar.isPending}>
            <Plus className="size-4" /> Nova
          </Button>
        </div>
        <div className="relative mb-3">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Pesquisar nas notas"
            aria-label="Pesquisar nas notas"
            className="h-9 pr-8 pl-8"
          />
          {busca ? (
            <button
              type="button"
              onClick={() => setBusca("")}
              aria-label="Limpar pesquisa"
              className="foco-visivel absolute top-1/2 right-2 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        {termo ? (
          <p className="mb-2 text-xs text-muted-foreground">
            {filtradas.length} {filtradas.length === 1 ? "resultado" : "resultados"}
          </p>
        ) : null}

        {notas.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : null}
        <ul className="space-y-1">
          {filtradas.map((n) => {
            const titulo = n.id === rascunho?.id ? rascunho.titulo : n.titulo;
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => selecionar(n.id)}
                  aria-pressed={n.id === nota?.id}
                  className={cn(
                    "foco-visivel w-full rounded-md px-3 py-2 text-left transition-colors",
                    n.id === nota?.id ? "bg-secondary" : "hover:bg-secondary/50",
                  )}
                >
                  <span className="block truncate text-sm font-medium">
                    <Destaque texto={titulo || "Nota sem título"} termo={termo} />
                  </span>
                  {termo && !n.titulo.toLowerCase().includes(termo.toLowerCase()) ? (
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                      <Destaque texto={trechoCom(n.conteudo, termo)} termo={termo} />
                    </span>
                  ) : (
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {n.autor} · {formatarQuando(n.atualizadoEm)}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {!notas.isLoading && filtradas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {termo ? `Nada encontrado para "${termo}".` : "Nenhuma nota ainda."}
          </p>
        ) : null}
        <p className="mt-6 flex items-start gap-1.5 text-xs text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0" /> Visível apenas para você e sua dupla de
          orientação
        </p>
      </aside>

      {nota && rascunho ? (
        <div className="mx-auto w-full max-w-[46rem]">
          <div className="flex items-start gap-3">
            <input
              value={rascunho.titulo}
              onChange={(e) => editar({ titulo: e.target.value })}
              placeholder="Dê um título para esta nota"
              aria-label="Título da nota"
              className="foco-visivel min-w-0 flex-1 border-0 bg-transparent font-display text-4xl leading-tight outline-none placeholder:text-muted-foreground/50"
            />
            <ConfirmDialog
              gatilho={
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-1 shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label="Excluir nota"
                  title="Excluir nota"
                >
                  <Trash2 className="size-4" />
                </Button>
              }
              titulo="Excluir esta nota?"
              descricao={`"${rascunho.titulo || "Nota sem título"}" será excluída para você e sua dupla de orientação. Essa ação não pode ser desfeita.`}
              onConfirmar={() => excluir(nota)}
            />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            {nota.autor} · atualizada {formatarQuando(nota.atualizadoEm)} · {palavras}{" "}
            {palavras === 1 ? "palavra" : "palavras"} ·
            {status === "salvo" ? (
              <span className="flex items-center gap-1 text-success">
                <Check className="size-3" /> salvo
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Loader2 className="size-3 animate-spin" /> salvando…
              </span>
            )}
          </p>
          <textarea
            value={rascunho.conteudo}
            onChange={(e) => editar({ conteudo: e.target.value })}
            placeholder="Escreva suas anotações sobre a pesquisa aqui..."
            aria-label="Conteúdo da nota"
            className="foco-visivel mt-8 min-h-[60vh] w-full resize-none border-0 bg-transparent text-[1.0625rem] leading-[1.85] outline-none placeholder:text-muted-foreground/50"
          />
        </div>
      ) : !notas.isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <p className="font-display text-xl">Nenhuma nota aberta</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Crie uma nota para registrar ideias, dúvidas e combinados da orientação.
          </p>
          <Button className="mt-4" onClick={novaNota}>
            <Plus className="size-4" /> Nova nota
          </Button>
        </div>
      ) : null}
    </div>
  );
}
