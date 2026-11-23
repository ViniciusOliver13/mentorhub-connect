import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchAuthSession, getCurrentUser } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import type { Perfil } from "@/data/academihub";
import { aplicarTema, observarTemaDoSistema } from "@/lib/preferencias";

const NOMES: Record<Perfil, string> = {
  aluno: "Aluno AcademiHub",
  professor: "Professor AcademiHub",
};

export type PerfilContexto = {
  perfil: Perfil;
  setPerfil: (p: Perfil) => void;
  nome: string;
  email: string | null;
  autenticado: boolean;
  carregando: boolean;
  setNomeUsuario: (nome: string | null) => void;
  recarregarSessao: () => Promise<void>;
};

const Ctx = createContext<PerfilContexto | null>(null);

export function PerfilProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil>("aluno");
  const [nomeUsuario, setNomeUsuario] = useState<string | null>(null);
  const [emailUsuario, setEmailUsuario] = useState<string | null>(null);
  const [autenticado, setAutenticado] = useState(false);
  const [carregando, setCarregando] = useState(true);

  async function carregarSessao(): Promise<void> {
    try {
      const usuario = await getCurrentUser();
      const sessao = await fetchAuthSession();
      const claims = sessao.tokens?.idToken?.payload as Record<string, unknown> | undefined;
      const grupos = (claims?.["cognito:groups"] as string[] | undefined) ?? [];
      const nome =
        (claims?.["name"] as string | undefined) ??
        (claims?.["email"] as string | undefined) ??
        usuario.username;
      const email = (claims?.["email"] as string | undefined) ?? null;
      const papel: Perfil = grupos.some((g) => g?.toLowerCase() === "professor")
        ? "professor"
        : "aluno";

      setNomeUsuario(nome);
      setEmailUsuario(email);
      setPerfil(papel);
      setAutenticado(true);
    } catch {
      setNomeUsuario(null);
      setEmailUsuario(null);
      setAutenticado(false);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    aplicarTema();
    return observarTemaDoSistema();
  }, []);

  useEffect(() => {
    void carregarSessao();

    const desinscrever = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedIn" || payload.event === "signInWithRedirect") {
        void carregarSessao();
      } else if (payload.event === "signedOut") {
        setNomeUsuario(null);
        setEmailUsuario(null);
        setPerfil("aluno");
        setAutenticado(false);
        setCarregando(false);
      }
    });

    return () => {
      desinscrever();
    };
  }, []);

  const nome = nomeUsuario ?? NOMES[perfil];

  return (
    <Ctx.Provider
      value={{
        perfil,
        setPerfil,
        nome,
        email: emailUsuario,
        autenticado,
        carregando,
        setNomeUsuario,
        recarregarSessao: carregarSessao,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function usePerfil() {
  const ctx = useContext(Ctx);
  return (
    ctx ?? {
      perfil: "aluno" as Perfil,
      setPerfil: () => {},
      nome: NOMES.aluno,
      email: null,
      autenticado: false,
      carregando: false,
      setNomeUsuario: () => {},
      recarregarSessao: async () => {},
    }
  );
}
