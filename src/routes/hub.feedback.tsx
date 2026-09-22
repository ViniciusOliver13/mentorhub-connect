import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { comentariosIniciais, entrega, type Comentario } from "@/data/academihub";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/hub/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback da entrega — AcademiHub" },
      {
        name: "description",
        content:
          "Revisão da entrega atual do Hub com comentários em linha do tempo entre aluno e orientador.",
      },
      { property: "og:title", content: "Feedback da entrega — AcademiHub" },
      {
        property: "og:description",
        content: "Comentários de revisão da entrega atual, em linha do tempo.",
      },
    ],
  }),
  component: Feedback,
});

function Feedback() {
  const { perfil, nome } = usePerfil();
  const [comentarios, setComentarios] = useState<Comentario[]>(comentariosIniciais);
  const [texto, setTexto] = useState("");

  function enviarComentario(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setComentarios((atual) => [
      {
        id: `novo-${atual.length + 1}`,
        autor: nome,
        papel: perfil === "aluno" ? "Aluno" : "Orientadora",
        quando: "agora",
        texto: texto.trim(),
      },
      ...atual,
    ]);
    setTexto("");
  }

  return (
    <PageShell
      eyebrow="Hub compartilhado"
      titulo="Feedback da entrega"
      descricao="Revisão da entrega atual com comentários em linha do tempo."
      acao={
        <Button asChild variant="ghost" size="sm">
          <Link to="/hub">
            <ArrowLeft className="size-4" /> Voltar ao Hub
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardContent className="space-y-3 p-6">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">
              Entrega em revisão
            </p>
            <h2 className="font-display text-lg leading-snug">{entrega.titulo}</h2>
            <p className="text-xs text-muted-foreground">
              {entrega.arquivo} · {entrega.paginas} páginas
            </p>
            <p className="text-xs text-muted-foreground">Enviado em {entrega.enviadoEm}</p>
            <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
              {entrega.estado}
            </span>
            <Button variant="outline" size="sm" className="w-full">
              Abrir PDF
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <form className="space-y-3" onSubmit={enviarComentario}>
                <Textarea
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  rows={3}
                  placeholder={
                    perfil === "aluno"
                      ? "Responder ao feedback da orientadora..."
                      : "Escrever um comentário de revisão..."
                  }
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm">
                    Publicar comentário
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <ol className="space-y-3">
            {comentarios.map((c) => (
              <li key={c.id}>
                <Card>
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{c.autor}</p>
                      <span className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
                        {c.papel}
                      </span>
                      <span className="text-xs text-muted-foreground">{c.quando}</span>
                    </div>
                    {c.trecho ? (
                      <p className="mt-3 border-l-2 border-accent pl-3 text-xs text-muted-foreground italic">
                        {c.trecho}
                      </p>
                    ) : null}
                    <p className="mt-2 text-sm leading-relaxed">{c.texto}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </PageShell>
  );
}
