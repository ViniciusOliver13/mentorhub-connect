/** Preferências locais do usuário (por navegador). */
export type Tema = "claro" | "escuro" | "sistema";

const CHAVE_TEMA = "academihub:tema";
const CHAVE_AVISOS = "academihub:avisos-pop-up";

function ler(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}
function gravar(chave: string, valor: string) {
  try {
    window.localStorage.setItem(chave, valor);
  } catch {
    // sem localStorage: a preferência vale só nesta visita
  }
}

export function lerTema(): Tema {
  const t = typeof window === "undefined" ? null : ler(CHAVE_TEMA);
  // Padrão "claro": mantém o visual original; escuro/sistema são opcionais.
  return t === "escuro" || t === "sistema" ? t : "claro";
}

export function aplicarTema(tema: Tema = lerTema()) {
  if (typeof document === "undefined") return;
  const escuro =
    tema === "escuro" ||
    (tema === "sistema" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", escuro);
  document.documentElement.style.colorScheme = escuro ? "dark" : "light";
}

export function salvarTema(tema: Tema) {
  gravar(CHAVE_TEMA, tema);
  aplicarTema(tema);
}

/** Acompanha a troca de tema do sistema quando a preferência é "sistema". */
export function observarTemaDoSistema(): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const aoMudar = () => {
    if (lerTema() === "sistema") aplicarTema("sistema");
  };
  mq.addEventListener("change", aoMudar);
  return () => mq.removeEventListener("change", aoMudar);
}

export function lerAvisosPopUp(): boolean {
  return typeof window === "undefined" ? true : ler(CHAVE_AVISOS) !== "0";
}
export function salvarAvisosPopUp(ativo: boolean) {
  gravar(CHAVE_AVISOS, ativo ? "1" : "0");
}
