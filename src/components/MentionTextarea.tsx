import { Fragment, useMemo, useRef, useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type OpcaoMencao = {
  id: string;
  /** Texto inserido depois do @ (sem espaços). */
  token: string;
  rotulo: string;
  grupo: string;
};

/** "Rubricas analíticas (2023)" → "rubricas-analiticas-2023" */
export function tokenDeMencao(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

const REGEX_DIGITANDO = /(^|\s)@([\w.-]*)$/;

/** Campo de texto que sugere arquivos ao digitar "@". */
export function MentionTextarea({
  value,
  onChange,
  opcoes,
  placeholder,
  rows = 3,
  autoFocus,
  onSubmitAtalho,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  opcoes: OpcaoMencao[];
  placeholder?: string;
  rows?: number;
  autoFocus?: boolean;
  /** Ctrl/Cmd + Enter */
  onSubmitAtalho?: () => void;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [consulta, setConsulta] = useState<string | null>(null);
  const [indice, setIndice] = useState(0);

  const sugestoes = useMemo(() => {
    if (consulta === null) return [];
    const q = consulta.toLowerCase();
    return opcoes
      .filter((o) => o.token.includes(q) || o.rotulo.toLowerCase().includes(q))
      .slice(0, 8);
  }, [consulta, opcoes]);

  function atualizarConsulta(texto: string, caret: number) {
    const m = REGEX_DIGITANDO.exec(texto.slice(0, caret));
    setConsulta(m ? (m[2] ?? "") : null);
    setIndice(0);
  }

  function inserir(opcao: OpcaoMencao) {
    const el = ref.current;
    const caret = el?.selectionStart ?? value.length;
    const antes = value.slice(0, caret).replace(/@([\w.-]*)$/, `@${opcao.token} `);
    const novo = antes + value.slice(caret);
    onChange(novo);
    setConsulta(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(antes.length, antes.length);
    });
  }

  const aberto = consulta !== null && sugestoes.length > 0;

  return (
    <div className="relative">
      <Textarea
        ref={ref}
        value={value}
        rows={rows}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={aberto}
        onChange={(e) => {
          onChange(e.target.value);
          atualizarConsulta(e.target.value, e.target.selectionStart);
        }}
        onBlur={() => setTimeout(() => setConsulta(null), 120)}
        onKeyDown={(e) => {
          if (aberto) {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIndice((i) => (i + 1) % sugestoes.length);
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndice((i) => (i - 1 + sugestoes.length) % sugestoes.length);
              return;
            }
            if (e.key === "Enter" || e.key === "Tab") {
              e.preventDefault();
              const escolhida = sugestoes[indice];
              if (escolhida) inserir(escolhida);
              return;
            }
            if (e.key === "Escape") {
              e.preventDefault();
              setConsulta(null);
              return;
            }
          }
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && onSubmitAtalho) {
            e.preventDefault();
            onSubmitAtalho();
          }
        }}
      />
      {aberto ? (
        <ul
          role="listbox"
          className="absolute top-full left-0 z-50 mt-1 max-h-64 w-full max-w-md overflow-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {sugestoes.map((o, i) => (
            <li key={o.id} role="option" aria-selected={i === indice}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  inserir(o);
                }}
                className={cn(
                  "flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left text-sm",
                  i === indice ? "bg-secondary" : "hover:bg-secondary/60",
                )}
              >
                <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block truncate">{o.rotulo}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {o.grupo} · @{o.token}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-1 text-[11px] text-muted-foreground">
        Digite <kbd className="rounded-sm border border-border px-1">@</kbd> para referenciar outro
        arquivo.
      </p>
    </div>
  );
}

/** Mostra o texto com as menções `@arquivo` como chips clicáveis. */
export function TextoComMencoes({
  texto,
  opcoes,
  onAbrir,
}: {
  texto: string;
  opcoes: OpcaoMencao[];
  onAbrir: (opcao: OpcaoMencao) => void;
}): ReactNode {
  const partes = texto.split(/(@[\w.-]+)/g);
  return partes.map((parte, i) => {
    if (parte.startsWith("@")) {
      const token = parte.slice(1).replace(/[.,;:!?]+$/, "");
      const sobra = parte.slice(1 + token.length);
      const opcao = opcoes.find((o) => o.token === token);
      if (opcao) {
        return (
          <Fragment key={i}>
            <button
              type="button"
              onClick={() => onAbrir(opcao)}
              title={`Abrir ${opcao.rotulo}`}
              className="foco-visivel mx-0.5 inline-flex items-center gap-1 rounded-sm bg-primary/10 px-1.5 py-0.5 align-baseline text-[0.85em] font-medium text-primary hover:bg-primary/20"
            >
              <FileText className="size-3" />
              {opcao.rotulo}
            </button>
            {sobra}
          </Fragment>
        );
      }
    }
    return <Fragment key={i}>{parte}</Fragment>;
  });
}
