import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import {
  ArrowUp,
  BookOpenText,
  CalendarCheck,
  ListChecks,
  RotateCcw,
  Sparkles,
  SquarePen,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "Aluno" | "Gemini";
  text: string;
}

type ConnectionStatus = "idle" | "connecting" | "connected" | "disconnected" | "error";

function isChatResponse(data: unknown): data is { resposta: string } {
  return (
    typeof data === "object" &&
    data !== null &&
    "resposta" in data &&
    typeof data.resposta === "string"
  );
}

const sugestoes: { icone: LucideIcon; texto: string; pergunta: string }[] = [
  {
    icone: CalendarCheck,
    texto: "Organizar meu cronograma",
    pergunta: "Me ajude a organizar as próximas etapas do meu cronograma de pesquisa.",
  },
  {
    icone: BookOpenText,
    texto: "Sugerir referências para o tema",
    pergunta: "Que referências e autores eu deveria ler sobre o tema da minha pesquisa?",
  },
  {
    icone: SquarePen,
    texto: "Revisar a clareza de um texto",
    pergunta: "Vou colar um parágrafo do meu trabalho. Revise a clareza e a coesão:",
  },
  {
    icone: ListChecks,
    texto: "Montar um plano de estudo da semana",
    pergunta: "Monte um plano de estudo para esta semana com base nas minhas entregas.",
  },
];

const statusLabel: Record<ConnectionStatus, string> = {
  idle: "Pronto",
  connecting: "Conectando…",
  connected: "Online",
  disconnected: "Desconectado",
  error: "Sem conexão",
};

const corStatus: Record<ConnectionStatus, string> = {
  idle: "bg-muted-foreground/50",
  connecting: "bg-warning animate-pulse",
  connected: "bg-success",
  disconnected: "bg-muted-foreground/50",
  error: "bg-destructive",
};

function AvatarAssistente({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm",
        className,
      )}
      aria-hidden="true"
    >
      <Sparkles className="size-1/2" />
    </span>
  );
}

/** Conversa e painel sobrevivem à troca entre as abas do Hub (cada aba remonta o chat). */
const memoria: { aberto: boolean; messages: ChatMessage[] } = { aberto: false, messages: [] };

/**
 * Assistente Gemini como chat integrado: uma bolinha flutuante no canto da tela
 * que abre um painel de conversa. O WebSocket só conecta na primeira abertura.
 */
export function ChatGemini() {
  const [aberto, setAberto] = useState(() => memoria.aberto);
  const [messages, setMessages] = useState<ChatMessage[]>(() => memoria.messages);
  const [inputMsg, setInputMsg] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [aguardando, setAguardando] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  const fimRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);

  const conectar = useCallback(async () => {
    ws.current?.close();
    ws.current = null;
    setConnectionStatus("connecting");
    setErrorMessage(null);

    const wsUrl = import.meta.env.VITE_GEMINI_WEBSOCKET_URL;
    if (!wsUrl) {
      setConnectionStatus("error");
      setErrorMessage("O chat ainda não foi configurado (VITE_GEMINI_WEBSOCKET_URL).");
      return;
    }

    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (!token) throw new Error("Sua sessão expirou. Entre novamente para usar o chat.");

      const endpoint = new URL(wsUrl);
      if (endpoint.protocol !== "wss:") {
        throw new Error("A URL do chat deve usar o protocolo seguro wss://.");
      }
      endpoint.pathname = endpoint.pathname.replace(/\/+$/, "") || "/";
      endpoint.searchParams.set("token", token);

      const socket = new WebSocket(`${endpoint}`);
      ws.current = socket;

      socket.onopen = () => {
        if (ws.current !== socket) return;
        setConnectionStatus("connected");
        setErrorMessage(null);
      };
      socket.onmessage = (event: MessageEvent<string>) => {
        setAguardando(false);
        try {
          const data: unknown = JSON.parse(event.data);
          if (!isChatResponse(data)) throw new Error("Resposta sem o campo esperado.");
          setMessages((prev) => [...prev, { role: "Gemini", text: data.resposta }]);
        } catch {
          setErrorMessage("Não foi possível interpretar a resposta do assistente.");
        }
      };
      socket.onerror = () => {
        if (ws.current !== socket) return;
        setAguardando(false);
        setConnectionStatus("error");
        setErrorMessage("Não foi possível conectar ao assistente.");
      };
      socket.onclose = () => {
        if (ws.current !== socket) return;
        ws.current = null;
        setAguardando(false);
        setConnectionStatus((s) => (s === "error" ? s : "disconnected"));
      };
    } catch (error) {
      setConnectionStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Falha ao conectar ao assistente.");
    }
  }, []);

  useEffect(() => {
    memoria.aberto = aberto;
    memoria.messages = messages;
  }, [aberto, messages]);

  // Conecta na primeira vez que o painel é aberto.
  useEffect(() => {
    if (aberto && connectionStatus === "idle") void conectar();
  }, [aberto, connectionStatus, conectar]);

  // Fecha a conexão ao sair da página.
  useEffect(
    () => () => {
      const socket = ws.current;
      ws.current = null;
      socket?.close();
    },
    [],
  );

  // Rola para a última mensagem.
  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [messages, aguardando, aberto]);

  // Foco no campo ao abrir; Esc fecha.
  useEffect(() => {
    if (!aberto) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    const aoTeclar = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        botaoRef.current?.focus();
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", aoTeclar);
    };
  }, [aberto]);

  // Ajusta a altura do campo ao texto (até ~6 linhas).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputMsg]);

  const podeEnviar = connectionStatus === "connected" && !aguardando;

  function enviar(texto: string) {
    const pergunta = texto.trim();
    const socket = ws.current;
    if (!pergunta || !socket || socket.readyState !== WebSocket.OPEN || aguardando) return;
    try {
      socket.send(JSON.stringify({ action: "chat", message: pergunta }));
      setMessages((prev) => [...prev, { role: "Aluno", text: pergunta }]);
      setInputMsg("");
      setErrorMessage(null);
      setAguardando(true);
    } catch {
      setErrorMessage("Não foi possível enviar sua mensagem. Tente novamente.");
    }
  }

  function aoEnviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enviar(inputMsg);
  }

  function aoTeclarNoCampo(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      enviar(inputMsg);
    }
  }

  function usarSugestao(pergunta: string) {
    // Pedidos que terminam em ":" esperam o texto do usuário: só preenche o campo.
    if (pergunta.endsWith(":") || !podeEnviar) {
      setInputMsg(`${pergunta} `);
      inputRef.current?.focus();
    } else {
      enviar(pergunta);
    }
  }

  return (
    <>
      {/* Painel */}
      {aberto ? (
        <section
          id="chat-assistente"
          role="dialog"
          aria-modal="false"
          aria-label="Assistente de orientação"
          className="fixed right-4 bottom-24 z-50 flex h-[min(600px,calc(100dvh-8rem))] w-[calc(100vw-2rem)] origin-bottom-right animate-in flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl duration-200 fade-in-0 zoom-in-95 sm:right-6 sm:w-[400px]"
        >
          <header className="flex items-center gap-2 border-b border-border px-4 py-3">
            <AvatarAssistente className="size-7" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm font-semibold">Assistente de orientação</p>
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className={cn("size-1.5 rounded-full", corStatus[connectionStatus])} />
                <span role="status" aria-live="polite">
                  Gemini · {statusLabel[connectionStatus]}
                </span>
              </p>
            </div>
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setAguardando(false);
                }}
                title="Nova conversa"
                aria-label="Nova conversa"
                className="foco-visivel flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <SquarePen className="size-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setAberto(false);
                botaoRef.current?.focus();
              }}
              title="Fechar"
              aria-label="Fechar assistente"
              className="foco-visivel flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col justify-end">
                <AvatarAssistente className="size-14" />
                <h2 className="mt-4 font-display text-xl font-semibold">
                  Como posso lhe ajudar hoje?
                </h2>
                <ul className="mt-3 space-y-0.5">
                  {sugestoes.map(({ icone: Icone, texto, pergunta }) => (
                    <li key={texto}>
                      <button
                        type="button"
                        onClick={() => usarSugestao(pergunta)}
                        className="foco-visivel flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-secondary"
                      >
                        <Icone className="size-4 shrink-0 text-muted-foreground" />
                        {texto}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {messages.map((m, i) =>
                  m.role === "Aluno" ? (
                    <div
                      key={i}
                      className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm whitespace-pre-wrap text-primary-foreground"
                    >
                      {m.text}
                    </div>
                  ) : (
                    <div key={i} className="flex max-w-[92%] items-start gap-2 self-start">
                      <AvatarAssistente className="mt-0.5 size-6" />
                      <div className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</div>
                    </div>
                  ),
                )}
                {aguardando ? (
                  <div
                    className="flex items-center gap-2 self-start"
                    aria-label="Gemini está digitando"
                  >
                    <AvatarAssistente className="size-6" />
                    <span className="flex gap-1 rounded-2xl bg-secondary px-3 py-2.5">
                      {[0, 150, 300].map((d) => (
                        <span
                          key={d}
                          className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70"
                          style={{ animationDelay: `${d}ms` }}
                        />
                      ))}
                    </span>
                  </div>
                ) : null}
              </div>
            )}
            <div ref={fimRef} />
          </div>

          <div className="px-3 pb-3">
            {errorMessage ? (
              <div
                role="alert"
                className="mb-2 flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                <span className="flex-1">{errorMessage}</span>
                {connectionStatus === "error" || connectionStatus === "disconnected" ? (
                  <button
                    type="button"
                    onClick={() => void conectar()}
                    className="foco-visivel flex shrink-0 items-center gap-1 rounded-sm font-semibold hover:underline"
                  >
                    <RotateCcw className="size-3" /> Tentar de novo
                  </button>
                ) : null}
              </div>
            ) : connectionStatus === "disconnected" ? (
              <div className="mb-2 flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground">
                <span className="flex-1">A conexão com o assistente foi encerrada.</span>
                <button
                  type="button"
                  onClick={() => void conectar()}
                  className="foco-visivel flex shrink-0 items-center gap-1 rounded-sm font-semibold text-foreground hover:underline"
                >
                  <RotateCcw className="size-3" /> Reconectar
                </button>
              </div>
            ) : null}

            <form
              onSubmit={aoEnviar}
              className="rounded-xl border border-input bg-background px-3 pt-2.5 pb-2 shadow-sm transition-colors focus-within:border-ring"
            >
              <textarea
                ref={inputRef}
                rows={1}
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                onKeyDown={aoTeclarNoCampo}
                placeholder="Pergunte ao assistente…"
                aria-label="Sua pergunta para o assistente"
                className="block max-h-40 min-h-6 w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Enter envia · Shift+Enter quebra linha
                </span>
                <button
                  type="submit"
                  disabled={!podeEnviar || !inputMsg.trim()}
                  aria-label="Enviar pergunta"
                  className="foco-visivel flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:bg-muted disabled:text-muted-foreground"
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : null}

      {/* Bolinha flutuante */}
      <button
        ref={botaoRef}
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-controls="chat-assistente"
        aria-label={aberto ? "Fechar assistente de orientação" : "Abrir assistente de orientação"}
        title="Assistente de orientação"
        className="foco-visivel fixed right-4 bottom-4 z-50 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 sm:right-6 sm:bottom-6"
      >
        {aberto ? <X className="size-6" /> : <Sparkles className="size-6" />}
      </button>
    </>
  );
}
