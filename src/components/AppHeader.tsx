import { Link, useNavigate } from "@tanstack/react-router";
import { signOut } from "aws-amplify/auth";
import { GraduationCap, LogOut } from "lucide-react";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

const links = [
  { to: "/hub", label: "Hub" },
  { to: "/professores", label: "Professores" },
  { to: "/propostas", label: "Propostas" },
] as const;

export function AppHeader() {
  const { perfil, setPerfil, nome, setNomeUsuario } = usePerfil();
  const navigate = useNavigate();

  async function sair() {
    try {
      await signOut();
    } catch (err) {
      console.warn("Aviso ao encerrar sessão:", err);
    } finally {
      setPerfil("aluno");
      setNomeUsuario(null);
      navigate({ to: "/" });
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Link to="/" className="flex items-center gap-2">
          <BrandLogo className="size-8" />
          <span className="font-display text-lg font-bold tracking-tight">AcademiHub</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/hub" }}
              className="foco-visivel rounded-sm px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:font-semibold data-[status=active]:text-foreground"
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
                aria-pressed={perfil === p}
                className={cn(
                  "foco-visivel rounded-[3px] px-3 py-2 text-xs font-medium capitalize transition-colors",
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
          <Button
            variant="ghost"
            size="sm"
            onClick={sair}
            className="foco-visivel gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-4" />
            Sair
          </Button>
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11 sm:hidden"
            aria-label="Ir para Professores"
          >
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
    <div className="min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
          <div>
            {eyebrow ? (
              <p className="mb-1.5 text-[11px] font-bold tracking-[0.16em] text-accent uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h1 className="font-display">{titulo}</h1>
            {descricao ? (
              <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">{descricao}</p>
            ) : null}
          </div>
          {acao}
        </div>
        {children}
      </main>
    </div>
  );
}
