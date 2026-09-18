import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, FileText, Search, Upload } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { referencias } from "@/data/academihub";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/hub/biblioteca")({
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
  const [termo, setTermo] = useState("");

  const lista = referencias.filter((r) => {
    const t = termo.trim().toLowerCase();
    return (
      !t ||
      r.titulo.toLowerCase().includes(t) ||
      r.autores.toLowerCase().includes(t) ||
      r.etiquetas.some((e) => e.toLowerCase().includes(t))
    );
  });

  return (
    <PageShell
      eyebrow="Hub compartilhado"
      titulo="Biblioteca"
      descricao="Referências em PDF da orientação, com busca por título, autor ou etiqueta."
      acao={
        <Button asChild variant="ghost" size="sm">
          <Link to="/hub">
            <ArrowLeft className="size-4" /> Voltar ao Hub
          </Link>
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-64 flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Buscar por título, autor ou etiqueta"
              className="pl-9"
            />
          </div>
          <Button variant="outline">
            <Upload className="size-4" /> Enviar PDF
          </Button>
        </div>

        <div className="rounded-sm border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Arraste arquivos PDF aqui para adicionar à biblioteca da orientação.
          <span className="block text-xs">Envio apenas demonstrativo neste protótipo.</span>
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-sm border border-border bg-card">
          {lista.map((r) => (
            <div key={r.id} className="flex items-start gap-4 p-4">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm bg-secondary">
                <FileText className="size-4 text-secondary-foreground" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{r.titulo}</p>
                <p className="text-xs text-muted-foreground">
                  {r.autores} · {r.ano} · {r.paginas} páginas · enviado por {r.enviadoPor}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {r.etiquetas.map((e) => (
                    <span
                      key={e}
                      className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
                    >
                      {e}
                    </span>
                  ))}
                  {!r.lido ? (
                    <span className="rounded-full border border-warning/40 bg-warning/20 px-2 py-0.5 text-[11px] text-warning-foreground">
                      Não fichada
                    </span>
                  ) : null}
                </div>
              </div>
              <Button variant="ghost" size="sm">
                Abrir
              </Button>
            </div>
          ))}
          {lista.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nenhuma referência encontrada.
            </p>
          ) : null}
        </div>
      </div>
    </PageShell>
  );
}
