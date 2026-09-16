import { createContext, useContext, useState, type ReactNode } from "react";
import type { Perfil } from "@/data/academihub";

type PerfilContexto = {
  perfil: Perfil;
  setPerfil: (p: Perfil) => void;
  nome: string;
};

const Ctx = createContext<PerfilContexto | null>(null);

export function PerfilProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil>("aluno");
  const nome = perfil === "aluno" ? "Antonio Vinícius Oliveira" : "Profa. Dra. Ana Ribeiro";

  return <Ctx.Provider value={{ perfil, setPerfil, nome }}>{children}</Ctx.Provider>;
}

export function usePerfil() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePerfil precisa estar dentro de PerfilProvider");
  return ctx;
}
