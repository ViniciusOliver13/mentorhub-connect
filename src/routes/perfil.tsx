import { PerfilOrientacao } from "@/components/PerfilOrientacao";
import { usarApiReal } from "@/lib/api/client";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, LoaderCircle, Save } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePerfil } from "@/lib/perfil";
import {
  fetchProfile,
  notifyProfileUpdated,
  updateProfile,
  type ProfileData,
} from "@/lib/profile-api";

export const Route = createFileRoute("/perfil")({
  head: () => ({
    meta: [
      { title: "Meu perfil — AcademiHub" },
      {
        name: "description",
        content: "Visualize e atualize seus dados cadastrais e sua foto de perfil.",
      },
    ],
  }),
  component: PerfilPage,
});

function PerfilPage() {
  const { nome, email, perfil, setNomeUsuario } = usePerfil();
  const [dados, setDados] = useState<ProfileData>({
    nome,
    email: email ?? "",
    telefone: "",
    curso: "",
    bio: "",
  });
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [fotoSelecionada, setFotoSelecionada] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState("");
  const inputFoto = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let canceled = false;

    async function carregarPerfil() {
      try {
        const response = await fetchProfile();
        if (!canceled) {
          setDados({
            ...response.perfil,
            email: email ?? response.perfil.email,
          });
          setAvatarDataUrl(response.avatarDataUrl);
          if (response.perfil.nome) setNomeUsuario(response.perfil.nome);
        }
      } catch (error) {
        if (!canceled) {
          setErro(error instanceof Error ? error.message : "Erro ao carregar perfil.");
        }
      } finally {
        if (!canceled) setCarregando(false);
      }
    }

    void carregarPerfil();
    return () => {
      canceled = true;
    };
  }, [email, setNomeUsuario]);

  useEffect(
    () => () => {
      if (previewFoto) URL.revokeObjectURL(previewFoto);
    },
    [previewFoto],
  );

  async function salvarDados(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nomeAtualizado = dados.nome.trim();
    if (!nomeAtualizado) {
      setErro("Informe seu nome.");
      return;
    }

    setSalvando(true);
    setErro(null);
    setErroFoto(null);
    setSucesso("");
    try {
      await updateProfile(
        { ...dados, nome: nomeAtualizado, email: email ?? dados.email },
        fotoSelecionada,
      );
      const response = await fetchProfile();
      setDados({ ...response.perfil, email: email ?? response.perfil.email });
      setAvatarDataUrl(response.avatarDataUrl);
      setFotoSelecionada(null);
      setPreviewFoto(null);
      if (response.perfil.nome) setNomeUsuario(response.perfil.nome);
      notifyProfileUpdated();
      setSucesso("Seus dados foram atualizados.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar seus dados.");
    } finally {
      setSalvando(false);
    }
  }

  async function alterarFoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErroFoto("Selecione um arquivo de imagem.");
      return;
    }

    if (previewFoto) URL.revokeObjectURL(previewFoto);
    setFotoSelecionada(file);
    setPreviewFoto(URL.createObjectURL(file));
    setErroFoto(null);
    setSucesso("");
  }

  const iniciais =
    dados.nome
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase())
      .join("") || "P";

  return (
    <PageShell
      eyebrow="Conta"
      titulo="Meu perfil"
      descricao="Mantenha seus dados cadastrais e sua apresentação atualizados."
    >
      <div className="mx-auto grid w-full max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Foto de perfil</CardTitle>
            <CardDescription>Escolha uma imagem para identificar sua conta.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <Avatar className="size-32 text-3xl">
              <AvatarImage
                src={previewFoto ?? avatarDataUrl ?? undefined}
                alt={`Foto de ${dados.nome}`}
              />
              <AvatarFallback>{iniciais}</AvatarFallback>
            </Avatar>
            <input
              ref={inputFoto}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Selecionar foto de perfil"
              onChange={alterarFoto}
            />
            <Button
              type="button"
              variant="outline"
              disabled={salvando}
              onClick={() => inputFoto.current?.click()}
            >
              <Camera aria-hidden="true" />
              {fotoSelecionada ? "Trocar foto selecionada" : "Alterar foto"}
            </Button>
            {fotoSelecionada ? (
              <p className="text-center text-xs text-muted-foreground">
                A foto será enviada ao salvar as alterações.
              </p>
            ) : null}
            {erroFoto ? (
              <p className="text-center text-sm text-destructive" role="alert">
                {erroFoto}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dados cadastrais</CardTitle>
            <CardDescription>
              Seu email e tipo de conta não podem ser alterados aqui.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {carregando ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Carregando seus dados...
              </p>
            ) : (
              <form className="space-y-5" onSubmit={salvarDados}>
                <div className="space-y-2">
                  <label htmlFor="profile-name" className="text-sm font-medium">
                    Nome
                  </label>
                  <Input
                    id="profile-name"
                    autoComplete="name"
                    value={dados.nome}
                    onChange={(event) =>
                      setDados((current) => ({ ...current, nome: event.target.value }))
                    }
                    required
                    disabled={salvando}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-email" className="text-sm font-medium">
                    Email
                  </label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={email ?? dados.email}
                    readOnly
                    disabled
                  />
                  <p className="text-xs text-muted-foreground">
                    O email da conta não pode ser modificado.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-role" className="text-sm font-medium">
                    Tipo de conta
                  </label>
                  <Input
                    id="profile-role"
                    value={perfil === "aluno" ? "Aluno" : "Professor"}
                    readOnly
                    disabled
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-phone" className="text-sm font-medium">
                    Telefone
                  </label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    autoComplete="tel"
                    value={dados.telefone}
                    onChange={(event) =>
                      setDados((current) => ({ ...current, telefone: event.target.value }))
                    }
                    disabled={salvando}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-course" className="text-sm font-medium">
                    Curso
                  </label>
                  <Input
                    id="profile-course"
                    value={dados.curso}
                    onChange={(event) =>
                      setDados((current) => ({ ...current, curso: event.target.value }))
                    }
                    disabled={salvando}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="profile-bio" className="text-sm font-medium">
                    Biografia
                  </label>
                  <Textarea
                    id="profile-bio"
                    value={dados.bio}
                    onChange={(event) =>
                      setDados((current) => ({ ...current, bio: event.target.value }))
                    }
                    placeholder="Conte um pouco sobre você..."
                    rows={6}
                    disabled={salvando}
                  />
                </div>

                {erro ? (
                  <p className="text-sm text-destructive" role="alert">
                    {erro}
                  </p>
                ) : null}
                {sucesso ? (
                  <p className="text-sm text-success" role="status" aria-live="polite">
                    {sucesso}
                  </p>
                ) : null}

                <Button type="submit" disabled={salvando}>
                  {salvando ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  {salvando ? "Salvando..." : "Salvar alterações"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
      {perfil === "professor" && usarApiReal ? <PerfilOrientacao /> : null}
    </PageShell>
  );
}
