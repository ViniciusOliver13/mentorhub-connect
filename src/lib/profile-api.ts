import { fetchAuthSession } from "aws-amplify/auth";

export type ProfileData = {
  nome: string;
  email: string;
  telefone: string;
  curso: string;
  bio: string;
};

export type ProfileResponse = {
  perfil: ProfileData;
  avatarDataUrl: string | null;
};

export const PROFILE_UPDATED_EVENT = "academihub:profile-updated";

export function notifyProfileUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getProfileEndpoint(): string {
  const apiUrl = import.meta.env.VITE_PROFILE_API_URL;
  if (!apiUrl) {
    throw new Error("Configure VITE_PROFILE_API_URL para usar os dados do perfil.");
  }

  let endpoint: URL;
  try {
    endpoint = new URL(apiUrl);
  } catch {
    throw new Error("VITE_PROFILE_API_URL deve conter uma URL HTTPS válida.");
  }

  if (endpoint.protocol !== "https:") {
    throw new Error("A API de perfil deve usar HTTPS.");
  }

  endpoint.pathname = `${endpoint.pathname.replace(/\/+$/, "")}/profile`;
  endpoint.search = "";
  endpoint.hash = "";
  return endpoint.toString();
}

async function getAuthorizationHeader(): Promise<string> {
  const session = await fetchAuthSession();
  const idToken = session.tokens?.idToken?.toString();
  if (!idToken) {
    throw new Error("Sua sessão expirou. Entre novamente para acessar seu perfil.");
  }
  return `Bearer ${idToken}`;
}

async function parseProfileResponse(response: Response): Promise<ProfileResponse> {
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("A API de perfil retornou uma resposta inválida.");
  }

  if (!isRecord(data) || !("perfil" in data)) {
    throw new Error("A resposta da API não contém os dados do perfil.");
  }

  const profile = data["perfil"];
  if (!isRecord(profile)) {
    throw new Error("Os dados do perfil retornados pela API são inválidos.");
  }

  const stringField = (key: keyof ProfileData): string => {
    const value = profile[key] ?? "";
    if (typeof value !== "string") {
      throw new Error(`O campo ${key} retornado pela API é inválido.`);
    }
    return value;
  };

  const avatarDataUrl = data["avatarDataUrl"] ?? null;
  if (avatarDataUrl !== null && typeof avatarDataUrl !== "string") {
    throw new Error("A foto de perfil retornada pela API é inválida.");
  }

  return {
    perfil: {
      nome: stringField("nome"),
      email: stringField("email"),
      telefone: stringField("telefone"),
      curso: stringField("curso"),
      bio: stringField("bio"),
    },
    avatarDataUrl,
  };
}

export async function fetchProfile(): Promise<ProfileResponse> {
  const authorization = await getAuthorizationHeader();
  const response = await fetch(getProfileEndpoint(), {
    method: "GET",
    headers: { Authorization: authorization },
  });
  if (!response.ok) {
    throw new Error(`Erro ao carregar perfil (HTTP ${response.status}).`);
  }
  return parseProfileResponse(response);
}

export async function updateProfile(
  profile: ProfileData,
  imageFile: File | null,
): Promise<unknown> {
  const authorization = await getAuthorizationHeader();
  const imageBase64 = imageFile ? await readImageFile(imageFile) : null;
  const response = await fetch(getProfileEndpoint(), {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: authorization,
    },
    body: JSON.stringify({
      ...profile,
      imageBase64,
      contentType: imageFile?.type || "image/jpeg",
    }),
  });

  if (!response.ok) {
    throw new Error(`Erro ao atualizar perfil (HTTP ${response.status}).`);
  }
  try {
    return await response.json();
  } catch {
    throw new Error("A API não retornou uma confirmação válida da atualização.");
  }
}

export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Não foi possível ler o arquivo selecionado."));
      }
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo selecionado."));
    reader.readAsDataURL(file);
  });
}
