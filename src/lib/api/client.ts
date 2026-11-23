import { fetchAuthSession } from "aws-amplify/auth";

/** Cabeçalho `Authorization: Bearer <idToken>` do Cognito (validado pelo JWT authorizer). */
export async function getAuthorizationHeader(): Promise<string> {
  const session = await fetchAuthSession();
  const idToken = session.tokens?.idToken?.toString();
  if (!idToken) {
    throw new Error("Sua sessão expirou. Entre novamente para continuar.");
  }
  return `Bearer ${idToken}`;
}

/** Junta uma URL base HTTPS com um caminho, validando o protocolo. */
export function montarUrlHttps(base: string, nomeEnv: string, caminho: string): string {
  let url: URL;
  try {
    url = new URL(base);
  } catch {
    throw new Error(`${nomeEnv} deve conter uma URL HTTPS válida.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`${nomeEnv} deve usar HTTPS.`);
  }
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/${caminho.replace(/^\/+/, "")}`;
  url.search = "";
  url.hash = "";
  return url.toString();
}

const HUB_API_URL = import.meta.env.VITE_HUB_API_URL?.trim() || "";

/**
 * true quando a API do Hub (API Gateway + Lambda) está configurada.
 * Sem `VITE_HUB_API_URL`, a camada usa o mock local (`mock-store.ts`).
 */
export const usarApiReal = HUB_API_URL.length > 0;

export async function request<T>(
  metodo: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  caminho: string,
  corpo?: unknown,
): Promise<T> {
  const authorization = await getAuthorizationHeader();
  const resposta = await fetch(montarUrlHttps(HUB_API_URL, "VITE_HUB_API_URL", caminho), {
    method: metodo,
    headers: {
      Authorization: authorization,
      ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: corpo !== undefined ? JSON.stringify(corpo) : null,
  });
  if (!resposta.ok) {
    let mensagem = `Erro na API (HTTP ${resposta.status}).`;
    try {
      const dados = (await resposta.json()) as { mensagem?: unknown; message?: unknown };
      const m = dados.mensagem ?? dados.message;
      if (typeof m === "string" && m) mensagem = m;
    } catch {
      // resposta sem JSON: mantém a mensagem genérica
    }
    throw new Error(mensagem);
  }
  if (resposta.status === 204) return undefined as T;
  return (await resposta.json()) as T;
}

/** Envia o arquivo direto ao S3 usando a URL pré-assinada devolvida pela API. */
export async function enviarParaS3(uploadUrl: string, arquivo: File): Promise<void> {
  const resposta = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": arquivo.type || "application/octet-stream" },
    body: arquivo,
  });
  if (!resposta.ok) {
    throw new Error(`Falha ao enviar o arquivo (HTTP ${resposta.status}).`);
  }
}
