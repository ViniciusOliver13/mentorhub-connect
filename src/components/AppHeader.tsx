import { Link } from "@tanstack/react-router";
import { BookMarked, GraduationCap } from "lucide-react";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { to: "/hub", label: "Hub" },
  { to: "/professores", label: "Professores" },
  { to: "/propostas", label: "Propostas" },
  { to: "/hub/biblioteca", label: "Biblioteca" },
] as const;

export function AppHeader() {
  const { perfil, setPerfil, nome } = usePerfil();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <BookMarked className="size-4" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">AcademiHub</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/hub" }}
              className="rounded-sm px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:font-medium data-[status=active]:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden items-center rounded-sm border border-border bg-card p-0.5 sm:flex">
            {(["aluno", "professor"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPerfil(p)}
                className={cn(
                  "rounded-[3px] px-2.5 py-1 text-xs capitalize transition-colors",
                  perfil === p
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-xs font-medium">{nome}</p>
            <p className="text-[11px] text-muted-foreground capitalize">{perfil}</p>
          </div>
          <Button asChild variant="ghost" size="icon" className="sm:hidden">
            <Link to="/professores">
              <GraduationCap className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function PageShell({
  eyebrow,
  titulo,
  descricao,
  acao,
  children,
}: {
  eyebrow?: string;
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
          <div>
            {eyebrow ? (
              <p className="mb-1 text-xs font-medium tracking-[0.14em] text-accent uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="font-display text-3xl font-semibold">{titulo}</h1>
            {descricao ? (
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{descricao}</p>
            ) : null}
          </div>
          {acao}
        </div>
        {children}
      </main>
    </div>
  );
}
