import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { fetchProfile, PROFILE_UPDATED_EVENT } from "@/lib/profile-api";

export function ProfileAvatar({
  nome,
  link = true,
  className = "size-10",
}: {
  nome: string;
  link?: boolean;
  className?: string;
}) {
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

  const avatar = (
    <Avatar className={className}>
      <AvatarImage src={imageUrl ?? undefined} alt={`Foto de ${nome}`} />
      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
        {iniciais}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <div>
      {link ? (
        <Link
          to="/perfil"
          className="foco-visivel block rounded-full"
          aria-label="Abrir meu perfil"
          title="Meu perfil"
        >
          {avatar}
        </Link>
      ) : (
        avatar
      )}
      {errorMessage ? (
        <span className="sr-only" role="alert">
          {errorMessage}
        </span>
      ) : null}
    </div>
  );
}
