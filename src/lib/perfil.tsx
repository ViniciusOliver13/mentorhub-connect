import { createContext, useContext, useState, type ReactNode } from "react";
import type { Perfil } from "@/data/academihub";

const NOMES: Record<Perfil, string> = {
  aluno: "Antonio Vinícius Oliveira",
  professor: "Profa. Dra. Ana Ribeiro",
};

type PerfilContexto = {
  perfil: Perfil;
  setPerfil: (p: Perfil) => void;
  nome: string;
  setNomeUsuario: (nome: string | null) => void;
};

const Ctx = createContext<PerfilContexto | null>(null);

export function PerfilProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil>("aluno");
  const [nomeUsuario, setNomeUsuario] = useState<string | null>(null);
  // Nome real (Cognito) quando há sessão; fallback nos nomes do protótipo.
  const nome = nomeUsuario ?? NOMES[perfil];

  return (
    <Ctx.Provider value={{ perfil, setPerfil, nome, setNomeUsuario }}>{children}</Ctx.Provider>
  );
}

export function usePerfil() {
  const ctx = useContext(Ctx);
  // Fallback seguro: evita tela branca se um componente for renderizado fora do provider.
  return (
    ctx ?? {
      perfil: "aluno" as Perfil,
      setPerfil: () => {},
      nome: NOMES.aluno,
      setNomeUsuario: () => {},
    }
  );
}
