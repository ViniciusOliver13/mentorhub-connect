import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Lock, Plus } from "lucide-react";
import { notasIniciais, type Nota } from "@/data/academihub";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hub/notas")({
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

const NOTA_VAZIA: Nota = {
  id: "vazia",
  titulo: "",
  conteudo: "",
  autor: "",
  atualizadoEm: "agora",
};

function BlocoDeNotas() {
  const { nome } = usePerfil();
  const [notas, setNotas] = useState<Nota[]>(notasIniciais);
  const [ativa, setAtiva] = useState(notasIniciais[0]?.id ?? "vazia");

  const nota = notas.find((n) => n.id === ativa) ?? notas[0] ?? NOTA_VAZIA;

  const palavras = useMemo(
    () => nota.conteudo.trim().split(/\s+/).filter(Boolean).length,
    [nota.conteudo],
  );

  function atualizar(campos: Partial<Nota>) {
    setNotas((atual) =>
      atual.map((n) =>
        n.id === nota.id ? { ...n, ...campos, autor: nome, atualizadoEm: "agora" } : n,
      ),
    );
  }

  function novaNota() {
    const id = `nova-${notas.length + 1}`;
    setNotas((atual) => [
      { id, titulo: "Nota sem título", conteudo: "", autor: nome, atualizadoEm: "agora" },
      ...atual,
    ]);
    setAtiva(id);
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/hub">
            <ArrowLeft className="size-4" /> Voltar ao Hub
          </Link>
        </Button>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5" /> Visível apenas para você e sua dupla de orientação
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="lg:border-r lg:border-border lg:pr-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Notas da dupla
            </h2>
            <Button variant="ghost" size="sm" onClick={novaNota}>
              <Plus className="size-4" /> Nova
            </Button>
          </div>
          <ul className="space-y-1">
            {notas.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => setAtiva(n.id)}
                  aria-pressed={n.id === nota.id}
                  className={cn(
                    "foco-visivel w-full rounded-sm px-3 py-2 text-left transition-colors",
                    n.id === nota.id ? "bg-secondary" : "hover:bg-secondary/50",
                  )}
                >
                  <span className="block truncate text-sm font-medium">
                    {n.titulo || "Nota sem título"}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {n.autor} · {n.atualizadoEm}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="mx-auto w-full max-w-[46rem]">
          <input
            value={nota.titulo}
            onChange={(e) => atualizar({ titulo: e.target.value })}
            placeholder="Dê um título para esta nota"
            aria-label="Título da nota"
            className="foco-visivel w-full border-0 bg-transparent font-display text-4xl leading-tight outline-none placeholder:text-muted-foreground/50"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {nota.autor} · atualizada {nota.atualizadoEm} · {palavras}{" "}
            {palavras === 1 ? "palavra" : "palavras"} · salvo automaticamente
          </p>
          <textarea
            value={nota.conteudo}
            onChange={(e) => atualizar({ conteudo: e.target.value })}
            placeholder="Escreva suas anotações sobre a pesquisa aqui..."
            aria-label="Conteúdo da nota"
            className="foco-visivel mt-8 min-h-[60vh] w-full resize-none border-0 bg-transparent text-[1.0625rem] leading-[1.85] outline-none placeholder:text-muted-foreground/50"
          />
        </div>
      </div>
    </div>
  );
}
