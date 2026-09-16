import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, FileText, Search, Upload } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { comentariosIniciais, entrega, referencias, type Comentario } from "@/data/academihub";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/hub/biblioteca")({
  head: () => ({
    meta: [
      { title: "Biblioteca e feedback — AcademiHub" },
      {
        name: "description",
        content:
          "Repositório de referências em PDF do Hub e revisão da entrega com comentários do orientador.",
      },
      { property: "og:title", content: "Biblioteca e feedback — AcademiHub" },
      {
        property: "og:description",
        content: "Referências em PDF e comentários de revisão no mesmo lugar.",
      },
    ],
  }),
  component: Biblioteca,
});

function Biblioteca() {
  const { perfil, nome } = usePerfil();
  const [termo, setTermo] = useState("");
  const [comentarios, setComentarios] = useState<Comentario[]>(comentariosIniciais);
  const [texto, setTexto] = useState("");

  const lista = referencias.filter((r) => {
    const t = termo.trim().toLowerCase();
    return (
      !t ||
      r.titulo.toLowerCase().includes(t) ||
      r.autores.toLowerCase().includes(t) ||
      r.etiquetas.some((e) => e.toLowerCase().includes(t))
    );
  });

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
      titulo="Biblioteca e feedback"
      descricao="Referências em PDF da orientação e a revisão da entrega atual, com comentários em linha do tempo."
      acao={
        <Button asChild variant="ghost" size="sm">
          <Link to="/hub">
            <ArrowLeft className="size-4" /> Voltar ao Hub
          </Link>
        </Button>
      }
    >
      <Tabs defaultValue="biblioteca">
        <TabsList>
          <TabsTrigger value="biblioteca">Biblioteca ({referencias.length})</TabsTrigger>
          <TabsTrigger value="feedback">Revisão e feedback ({comentarios.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="biblioteca" className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-64 flex-1">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder="Buscar por título, autor ou etiqueta"
                className="pl-9"
              />
            </div>
            <Button variant="outline">
              <Upload className="size-4" /> Enviar PDF
            </Button>
          </div>

          <div className="rounded-sm border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Arraste arquivos PDF aqui para adicionar à biblioteca da orientação.
            <span className="block text-xs">Envio apenas demonstrativo neste protótipo.</span>
          </div>

          <div className="divide-y divide-border overflow-hidden rounded-sm border border-border bg-card">
            {lista.map((r) => (
              <div key={r.id} className="flex items-start gap-4 p-4">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm bg-secondary">
                  <FileText className="size-4 text-secondary-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{r.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.autores} · {r.ano} · {r.paginas} páginas · enviado por {r.enviadoPor}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {r.etiquetas.map((e) => (
                      <span
                        key={e}
                        className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
                      >
                        {e}
                      </span>
                    ))}
                    {!r.lido ? (
                      <span className="rounded-full border border-warning/40 bg-warning/20 px-2 py-0.5 text-[11px] text-warning-foreground">
                        Não fichada
                      </span>
                    ) : null}
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  Abrir
                </Button>
              </div>
            ))}
            {lista.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Nenhuma referência encontrada.
              </p>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="feedback" id="feedback" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <Card>
              <CardContent className="space-y-3 p-6">
                <p className="text-xs tracking-wide text-muted-foreground uppercase">Entrega em revisão</p>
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
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
