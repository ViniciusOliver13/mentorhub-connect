import { useEffect, useRef, useState, type FormEvent } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import { LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface ChatMessage {
  role: "Aluno" | "Gemini";
  text: string;
}

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

function isChatResponse(data: unknown): data is { resposta: string } {
  return (
    typeof data === "object" &&
    data !== null &&
    "resposta" in data &&
    typeof data.resposta === "string"
  );
}

export function ChatGemini() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMsg, setInputMsg] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    let canceled = false;
    let socket: WebSocket | null = null;

    async function conectarWebSocket() {
      const wsUrl = import.meta.env.VITE_GEMINI_WEBSOCKET_URL;

      if (!wsUrl) {
        setConnectionStatus("error");
        setErrorMessage("A URL do chat não foi configurada. Defina VITE_GEMINI_WEBSOCKET_URL.");
        return;
      }

      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();

        if (!token) {
          throw new Error("Sua sessão expirou. Entre novamente para usar o chat.");
        }

        if (canceled) return;

        const endpoint = new URL(wsUrl);
        if (endpoint.protocol !== "wss:") {
          throw new Error("A URL do chat deve usar o protocolo seguro wss://.");
        }
        endpoint.pathname = endpoint.pathname.replace(/\/+$/, "") || "/";
        endpoint.searchParams.set("token", token);

        socket = new WebSocket(`${endpoint}`);
        ws.current = socket;

        socket.onopen = () => {
          if (canceled) return;
          setConnectionStatus("connected");
          setErrorMessage(null);
        };

        socket.onmessage = (event: MessageEvent<string>) => {
          try {
            const data: unknown = JSON.parse(event.data);
            if (!isChatResponse(data)) {
              throw new Error("A resposta recebida não contém o campo esperado.");
            }
            setMessages((prev) => [...prev, { role: "Gemini", text: data.resposta }]);
          } catch {
            setErrorMessage("Não foi possível interpretar a resposta recebida do chat.");
          }
        };

        socket.onerror = () => {
          if (canceled) return;
          setConnectionStatus("error");
          setErrorMessage("Não foi possível conectar ao chat. Verifique a API e tente novamente.");
        };

        socket.onclose = () => {
          if (canceled) return;
          ws.current = null;
          setConnectionStatus("disconnected");
        };
      } catch (error) {
        if (canceled) return;
        setConnectionStatus("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Falha ao obter a sessão do Cognito ou conectar ao chat.",
        );
      }
    }

    void conectarWebSocket();

    return () => {
      canceled = true;
      socket?.close();
      ws.current = null;
    };
  }, []);

  function enviarPergunta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pergunta = inputMsg.trim();
    const socket = ws.current;

    if (!pergunta || !socket || socket.readyState !== WebSocket.OPEN) return;

    try {
      socket.send(JSON.stringify({ action: "chat", message: pergunta }));
      setMessages((prev) => [...prev, { role: "Aluno", text: pergunta }]);
      setInputMsg("");
      setErrorMessage(null);
    } catch {
      setErrorMessage("Não foi possível enviar sua mensagem. Tente novamente.");
    }
  }

  const statusLabel: Record<ConnectionStatus, string> = {
    connecting: "Conectando ao chat...",
    connected: "Conectado",
    disconnected: "Conexão encerrada",
    error: "Não foi possível conectar",
  };

  return (
    <Card className="mt-6">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="font-display text-xl">Chat de orientação — Gemini</CardTitle>
        <span className="text-xs text-muted-foreground" role="status" aria-live="polite">
          {connectionStatus === "connecting" ? (
            <LoaderCircle className="mr-1 inline size-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          {statusLabel[connectionStatus]}
        </span>
      </CardHeader>
      <CardContent>
        <div
          className="mb-4 flex h-80 flex-col gap-3 overflow-y-auto rounded-md border bg-muted/30 p-4"
          aria-live="polite"
          aria-label="Mensagens do chat"
        >
          {messages.length === 0 ? (
            <p className="m-auto text-center text-sm text-muted-foreground">
              Nenhuma mensagem ainda. Faça uma pergunta!
            </p>
          ) : (
            messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={`max-w-[85%] rounded-lg p-3 text-sm ${
                  message.role === "Aluno"
                    ? "self-end rounded-br-none bg-primary text-primary-foreground"
                    : "self-start rounded-bl-none border bg-card"
                }`}
              >
                <span className="mb-1 block text-xs opacity-70">{message.role}</span>
                <span className="block whitespace-pre-wrap">{message.text}</span>
              </div>
            ))
          )}
        </div>

        {errorMessage ? (
          <p className="mb-3 text-sm text-destructive" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <form className="flex gap-2" onSubmit={enviarPergunta}>
          <Input
            value={inputMsg}
            onChange={(event) => setInputMsg(event.target.value)}
            placeholder="Digite sua pergunta..."
            aria-label="Sua pergunta para o Gemini"
            disabled={connectionStatus !== "connected"}
          />
          <Button type="submit" disabled={connectionStatus !== "connected" || !inputMsg.trim()}>
            <Send aria-hidden="true" />
            Enviar
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
