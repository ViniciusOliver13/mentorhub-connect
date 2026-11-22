import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { fetchProfile, PROFILE_UPDATED_EVENT } from "@/lib/profile-api";

export function ProfileAvatar({ nome }: { nome: string }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let canceled = false;
    let objectUrl: string | null = null;

    async function carregar() {
      try {
        const profile = await fetchProfile();
        const nextObjectUrl = profile.avatarDataUrl;
        if (canceled) {
          return;
        }
        if (objectUrl?.startsWith("blob:")) URL.revokeObjectURL(objectUrl);
        objectUrl = nextObjectUrl;
        setImageUrl(nextObjectUrl);
        setErrorMessage(null);
      } catch (error) {
        if (!canceled) {
          setErrorMessage(
            error instanceof Error ? error.message : "Não foi possível carregar sua foto.",
          );
        }
      }
    }

    window.addEventListener(PROFILE_UPDATED_EVENT, carregar);
    void carregar();
    return () => {
      canceled = true;
      window.removeEventListener(PROFILE_UPDATED_EVENT, carregar);
      if (objectUrl?.startsWith("blob:")) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const iniciais =
    nome
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase())
      .join("") || "P";

  return (
    <div>
      <Link
        to="/perfil"
        className="foco-visivel block rounded-full"
        aria-label="Abrir meu perfil"
        title="Meu perfil"
      >
        <Avatar className="size-10">
          <AvatarImage src={imageUrl ?? undefined} alt={`Foto de ${nome}`} />
          <AvatarFallback>{iniciais}</AvatarFallback>
        </Avatar>
      </Link>
      {errorMessage ? (
        <span className="sr-only" role="alert">
          {errorMessage}
        </span>
      ) : null}
    </div>
  );
}
