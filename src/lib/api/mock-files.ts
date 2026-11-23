/**
 * Guarda os PDFs enviados no modo mock (sem API) no IndexedDB do navegador,
 * para que continuem abrindo depois de recarregar a página.
 * Com a API real, os arquivos vão para o S3 (ver `client.ts#enviarParaS3`).
 */
const DB = "academihub-arquivos";
const STORE = "arquivos";

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const urlsEmMemoria = new Map<string, string>();

export async function salvarArquivoLocal(id: string, arquivo: Blob): Promise<void> {
  urlsEmMemoria.set(id, URL.createObjectURL(arquivo));
  try {
    const db = await abrir();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(arquivo, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    // Sem IndexedDB (aba privada etc.): o arquivo vale só até recarregar.
    console.warn("Não foi possível guardar o arquivo localmente:", err);
  }
}

export async function urlArquivoLocal(id: string): Promise<string | null> {
  const emMemoria = urlsEmMemoria.get(id);
  if (emMemoria) return emMemoria;
  try {
    const db = await abrir();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    urlsEmMemoria.set(id, url);
    return url;
  } catch {
    return null;
  }
}

export async function removerArquivoLocal(id: string): Promise<void> {
  const url = urlsEmMemoria.get(id);
  if (url) URL.revokeObjectURL(url);
  urlsEmMemoria.delete(id);
  try {
    const db = await abrir();
    db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
  } catch {
    // ignora
  }
}
