import { useProfessores } from "@/hooks/use-academihub";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { AREAS } from "@/data/academihub";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/professores/")({
  head: () => ({
    meta: [
      { title: "Busca de professores — AcademiHub" },
      {
        name: "description",
        content:
          "Encontre orientadores por área, linha de pesquisa e vagas disponíveis, e envie sua proposta de orientação.",
      },
      { property: "og:title", content: "Busca de professores — AcademiHub" },
      {
        property: "og:description",
        content: "Orientadores por área, linha de pesquisa e vagas disponíveis.",
      },
    ],
  }),
  component: BuscaProfessores,
});

function BuscaProfessores() {
  const [termo, setTermo] = useState("");
  const [area, setArea] = useState<string>(AREAS[0]);
  const [somenteVagas, setSomenteVagas] = useState(false);

  const catalogo = useProfessores();
  const professores = catalogo.data;

  const lista = useMemo(() => {
    const t = termo.trim().toLowerCase();
    return (professores ?? []).filter((p) => {
      const casaTermo =
        !t ||
        p.nome.toLowerCase().includes(t) ||
        p.area.toLowerCase().includes(t) ||
        p.linhas.some((l) => l.toLowerCase().includes(t));
      const casaArea = area === AREAS[0] || p.area === area;
      const casaVagas = !somenteVagas || p.vagas > 0;
      return casaTermo && casaArea && casaVagas;
    });
  }, [termo, area, somenteVagas, professores]);

  return (
    <PageShell
      somentePara="aluno"
      eyebrow="Rede de conexão"
      titulo="Busca de professores"
      descricao="Compare orientadores por linha de pesquisa, disponibilidade de vagas e ritmo de trabalho antes de enviar sua proposta."
    >
      <div className="mb-6 space-y-4">
        <div className="relative max-w-xl">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar por nome, área ou tema de pesquisa"
            className="h-11 pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {AREAS.map((a) => (
            <button
              key={a}
              onClick={() => setArea(a)}
              aria-pressed={area === a}
              className={cn(
                "foco-visivel rounded-full border px-3 py-1 text-xs transition-colors",
                area === a
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {a}
            </button>
          ))}
          <button
            onClick={() => setSomenteVagas((v) => !v)}
            aria-pressed={somenteVagas}
            className={cn(
              "foco-visivel rounded-full border px-3 py-1 text-xs transition-colors",
              somenteVagas
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            Só com vagas
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {catalogo.isPending
            ? "Carregando orientadores…"
            : catalogo.isError
              ? "Não foi possível carregar os orientadores."
              : `${lista.length} ${lista.length === 1 ? "orientador encontrado" : "orientadores encontrados"}`}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {lista.map((p) => (
          <Card key={p.id} className="border-border transition-shadow hover:shadow-md">
            <CardContent className="p-5">
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-secondary font-display text-base font-semibold text-secondary-foreground">
                  {p.iniciais}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] tracking-wide text-accent uppercase">{p.area}</p>
                  <h2 className="font-display text-lg font-semibold">
                    {p.titulo} {p.nome}
                  </h2>
                  <p className="text-xs text-muted-foreground">{p.instituicao}</p>
                  <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{p.resumo}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.linhas.map((l) => (
                      <span
                        key={l}
                        className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="size-3.5" />
                      {p.vagas > 0 ? (
                        <>
                          {p.vagas} de {p.vagasTotais} vagas livres
                        </>
                      ) : (
                        "Sem vagas neste semestre"
                      )}
                    </span>
                    <Button asChild size="sm" variant={p.vagas > 0 ? "default" : "outline"}>
                      <Link to="/professores/$id" params={{ id: p.id }}>
                        Ver perfil
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!catalogo.isPending && !catalogo.isError && lista.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border p-10 text-center">
          <p className="font-display text-lg">Nenhum orientador com esses filtros</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tente outra área ou remova o filtro de vagas.
          </p>
        </div>
      ) : null}
    </PageShell>
  );
}
