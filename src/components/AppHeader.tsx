import { useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { signOut } from "aws-amplify/auth";
import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import type { Perfil } from "@/data/academihub";
import { usePerfil } from "@/lib/perfil";
import { BrandLogo } from "@/components/BrandLogo";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { NotificacoesMenu } from "@/components/NotificacoesMenu";
import { Toaster } from "@/components/ui/sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const links = [
  { to: "/hub", label: "Hub", perfis: ["aluno", "professor"] },
  { to: "/professores", label: "Professores", perfis: ["aluno"] },
  { to: "/propostas", label: "Propostas", perfis: ["aluno", "professor"] },
] as const satisfies readonly { to: string; label: string; perfis: readonly Perfil[] }[];

const classeLink =
  "foco-visivel rounded-sm px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:font-semibold data-[status=active]:text-foreground";

export function AppHeader() {
  const { perfil, setPerfil, nome, email, setNomeUsuario } = usePerfil();
  const navigate = useNavigate();
  const visiveis = links.filter((l) => (l.perfis as readonly Perfil[]).includes(perfil));
  const papel = perfil === "professor" ? "Professor" : "Aluno";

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
        <Link
          to={perfil === "professor" ? "/propostas" : "/hub"}
          className="foco-visivel flex items-center gap-2 rounded-sm"
        >
          <BrandLogo className="size-8" />
          <span className="font-display text-lg font-bold tracking-tight">AcademiHub</span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {visiveis.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: false, includeSearch: false }}
              className={classeLink}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <NotificacoesMenu />
          <DropdownMenu>
            <DropdownMenuTrigger className="foco-visivel flex items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-secondary">
              <ProfileAvatar nome={nome} link={false} className="size-9" />
              <span className="hidden text-left leading-tight sm:block">
                <span className="block max-w-40 truncate text-xs font-semibold">{nome}</span>
                <span className="block text-[11px] text-muted-foreground">{papel}</span>
              </span>
              <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate text-sm font-semibold">{nome}</span>
                {email ? (
                  <span className="block truncate text-xs text-muted-foreground">{email}</span>
                ) : null}
                <span className="mt-1.5 inline-flex rounded-full border border-border bg-secondary/70 px-2 py-0.5 text-[11px] font-medium">
                  {papel}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/perfil">
                  <UserRound className="size-4" /> Meu perfil
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/configuracoes">
                  <Settings className="size-4" /> Configurações
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void sair()} className="text-destructive">
                <LogOut className="size-4" /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <nav
        aria-label="Principal (celular)"
        className="flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-1.5 md:hidden"
      >
        {visiveis.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            activeOptions={{ exact: false, includeSearch: false }}
            className={cn(classeLink, "shrink-0")}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function PageShell({
  exigirAutenticacao = true,
  somentePara,
  larga = false,
  eyebrow,
  titulo,
  descricao,
  acao,
  children,
}: {
  exigirAutenticacao?: boolean;
  /** Redireciona quem não tem este papel (ex.: busca de professores só para alunos). */
  somentePara?: Perfil;
  larga?: boolean;
  eyebrow?: string;
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { carregando, autenticado, perfil } = usePerfil();
  const navigate = useNavigate();
  const papelErrado = Boolean(somentePara) && autenticado && !carregando && perfil !== somentePara;

  useEffect(() => {
    if (exigirAutenticacao && !carregando && !autenticado) {
      navigate({ to: "/" });
    } else if (papelErrado) {
      navigate({ to: perfil === "professor" ? "/propostas" : "/hub", replace: true });
    }
  }, [exigirAutenticacao, carregando, autenticado, papelErrado, perfil, navigate]);

  if (exigirAutenticacao && carregando) {
    return (
      <div className="min-h-dvh">
        <AppHeader />
        <main className="mx-auto flex max-w-6xl items-center justify-center px-4 py-24">
          <p className="text-sm text-muted-foreground animate-pulse">Carregando sessão…</p>
        </main>
      </div>
    );
  }

  if ((exigirAutenticacao && !autenticado) || papelErrado) {
    return null;
  }

  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main className={cn("mx-auto px-4 py-8", larga ? "max-w-[1400px] sm:px-6" : "max-w-6xl")}>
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
      <Toaster position="top-center" closeButton />
    </div>
  );
}
