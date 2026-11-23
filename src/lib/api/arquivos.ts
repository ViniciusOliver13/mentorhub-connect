import { enviarParaS3, request, usarApiReal } from "./client";
import { removerArquivoLocal, salvarArquivoLocal, urlArquivoLocal } from "./mock-files";
import { novoId } from "./mock-store";
import type { ArquivoRef } from "./types";

export const TAMANHO_MAXIMO = 10 * 1024 * 1024; // 10 MB

export type Finalidade = "proposta" | "referencia" | "entrega";

/**
 * Envia um arquivo e devolve a referência dele.
 * API real: `POST /arquivos` devolve `{ arquivo, uploadUrl }` (URL pré-assinada do S3)
 * e o navegador envia o conteúdo direto ao S3.
 */
export async function enviarArquivo(arquivo: File, finalidade: Finalidade): Promise<ArquivoRef> {
  if (arquivo.size > TAMANHO_MAXIMO) {
    throw new Error("O arquivo passa de 10 MB.");
  }
  if (usarApiReal) {
    const { arquivo: ref, uploadUrl } = await request<{ arquivo: ArquivoRef; uploadUrl: string }>(
      "POST",
      "/arquivos",
      { nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, finalidade },
    );
    await enviarParaS3(uploadUrl, arquivo);
    return ref;
  }
  const ref: ArquivoRef = {
    id: novoId("arq"),
    nome: arquivo.name,
    tamanho: arquivo.size,
    tipo: arquivo.type || "application/pdf",
  };
  await salvarArquivoLocal(ref.id, arquivo);
  return ref;
}

/** URL temporária para abrir/baixar o arquivo (`GET /arquivos/{id}/url` → URL assinada). */
export async function obterUrlArquivo(ref: ArquivoRef): Promise<string | null> {
  if (usarApiReal) {
    const { url } = await request<{ url: string }>(
      "GET",
      `/arquivos/${encodeURIComponent(ref.id)}/url`,
    );
    return url;
  }
  return urlArquivoLocal(ref.id);
}

export async function descartarArquivo(ref: ArquivoRef): Promise<void> {
  // Na API real o arquivo é apagado pelo backend junto com o registro dono dele.
  if (!usarApiReal) await removerArquivoLocal(ref.id);
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}
