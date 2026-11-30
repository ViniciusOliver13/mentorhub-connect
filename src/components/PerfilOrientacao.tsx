import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AREAS, type Professor } from "@/data/academihub";
import { useSessao } from "@/hooks/use-academihub";
import { request } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function PerfilOrientacao() {
  const { email, pronta } = useSessao();
  const queryClient = useQueryClient();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const consulta = useQuery({
    queryKey: ["meu-perfil-orientacao", email],
    queryFn: () => request<Professor>("GET", "/professores/meu-perfil"),
    enabled: pronta,
  });

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const campos = new FormData(event.currentTarget);
    setErro("");
    setSalvando(true);
    try {
      await request("PUT", "/professores/meu-perfil", {
        titulo: campos.get("titulo"),
        instituicao: campos.get("instituicao"),
        area: campos.get("area"),
        linhas: String(campos.get("linhas"))
          .split("\n")
          .map((linha) => linha.trim())
          .filter(Boolean),
        vagas: Number(campos.get("vagas")),
      });
      await queryClient.invalidateQueries({ queryKey: ["meu-perfil-orientacao", email] });
      void queryClient.invalidateQueries({ queryKey: ["professores"] });
      toast.success("Perfil de orientação atualizado.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar o perfil.");
    } finally {
      setSalvando(false);
    }
  }

  const perfil = consulta.data;
  return (
    <Card className="mx-auto mt-6 w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Perfil de orientação</CardTitle>
        <CardDescription>Estas informações aparecem na busca de professores.</CardDescription>
      </CardHeader>
      <CardContent>
        {consulta.isPending ? <p role="status">Carregando perfil de orientação…</p> : null}
        {consulta.isError ? (
          <p role="alert">Não foi possível carregar o perfil de orientação.</p>
        ) : null}
        {perfil ? (
          <form onSubmit={salvar} className="space-y-4" key={perfil.id}>
            <label className="block space-y-1 text-sm font-medium">
              <span>Título acadêmico</span>
              <Input name="titulo" defaultValue={perfil.titulo} maxLength={80} />
            </label>
            <label className="block space-y-1 text-sm font-medium">
              <span>Instituição</span>
              <Input name="instituicao" defaultValue={perfil.instituicao} maxLength={160} />
            </label>
            <label className="block space-y-1 text-sm font-medium">
              <span>Área de atuação</span>
              <select
                name="area"
                defaultValue={AREAS.slice(1).find((area) => area === perfil.area) ?? ""}
                className="h-9 w-full rounded-md border bg-background px-3"
              >
                <option value="">Selecione uma área</option>
                {AREAS.slice(1).map((area) => (
                  <option key={area}>{area}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm font-medium">
              <span>Linhas de pesquisa (uma por linha)</span>
              <Textarea name="linhas" defaultValue={perfil.linhas.join("\n")} maxLength={1451} />
            </label>
            <label className="block space-y-1 text-sm font-medium">
              <span>Vagas disponíveis</span>
              <Input
                name="vagas"
                type="number"
                min={0}
                max={100}
                defaultValue={perfil.vagas}
                required
              />
            </label>
            {erro ? (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            ) : null}
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando…" : "Salvar perfil de orientação"}
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
