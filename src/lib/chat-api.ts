export async function enviarMensagemAgente({
  mensagem,
  idToken,
  usuarioId,
}: {
  mensagem: string;
  idToken: string;
  usuarioId: string;
}) {
  const chatApiUrl = import.meta.env.VITE_GEMINI_CHAT_URL;
  if (!chatApiUrl) {
    throw new Error("O chat ainda não foi configurado (VITE_GEMINI_CHAT_URL).");
  }

  const response = await fetch(chatApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + idToken,
    },
    body: JSON.stringify({
      message: mensagem,
      sessionId: usuarioId || "usuario-padrao",
    }),
  });

  if (!response.ok) {
    const erro = await response.json().catch(() => ({}) as Record<string, unknown>);
    throw new Error(
      typeof erro["error"] === "string" ? erro["error"] : `Erro HTTP ${response.status}`,
    );
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (typeof data["resposta"] !== "string") {
    throw new Error("O assistente retornou uma resposta inválida.");
  }
  return data["resposta"];
}
