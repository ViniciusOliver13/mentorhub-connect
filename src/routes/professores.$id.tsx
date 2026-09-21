import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CalendarClock, CheckCircle2, Users } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { professores } from "@/data/academihub";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// ── Schema ─────────────────────────────────────────────────────────────────

const schemaProposta = z.object({
  tema: z
    .string()
    .min(10, "Descreva o tema com pelo menos 10 caracteres.")
    .max(120, "Máximo de 120 caracteres."),
  resumo: z
    .string()
    .min(30, "Escreva um resumo com pelo menos 30 caracteres.")
    .max(600, "Máximo de 600 caracteres."),
  mensagem: z.string().max(400, "Máximo de 400 caracteres.").optional(),
});

type PropostaForm = z.infer<typeof schemaProposta>;

export const Route = createFileRoute("/professores/$id")({
  loader: ({ params }) => {
    const professor = professores.find((p) => p.id === params.id);
    if (!professor) throw notFound();
    return { professor };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Orientador indisponível — AcademiHub" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { professor } = loaderData;
    const titulo = `${professor.titulo} ${professor.nome} — AcademiHub`;
    return {
      meta: [
        { title: titulo },
        { name: "description", content: professor.resumo },
        { property: "og:title", content: titulo },
        { property: "og:description", content: professor.resumo },
      ],
    };
  },
  errorComponent: () => (
    <PageShell titulo="Não foi possível carregar o perfil">
      <p className="text-sm text-muted-foreground">Tente voltar à busca de professores.</p>
    </PageShell>
  ),
  notFoundComponent: () => (
    <PageShell titulo="Orientador não encontrado">
      <Button asChild variant="outline">
        <Link to="/professores">Voltar à busca</Link>
      </Button>
    </PageShell>
  ),
  component: PerfilProfessor,
});

function PerfilProfessor() {
  const { professor } = Route.useLoaderData();
  const [aberto, setAberto] = useState(false);
  const [enviada, setEnviada] = useState(false);

  const form = useForm<PropostaForm>({
    resolver: zodResolver(schemaProposta),
    defaultValues: { tema: "", resumo: "", mensagem: "" },
  });

  function onEnviar(data: PropostaForm) {
    void data;
    form.reset();
    setAberto(false);
    setEnviada(true);
  }

  // Limpa os erros ao fechar sem enviar
  function onOpenChange(open: boolean) {
    if (!open) form.clearErrors();
    setAberto(open);
  }

  return (
    <PageShell
      eyebrow={professor.area}
      titulo={`${professor.titulo} ${professor.nome}`}
      descricao={professor.instituicao}
      acao={
        <Button asChild variant="ghost" size="sm">
          <Link to="/professores">
            <ArrowLeft className="size-4" /> Voltar à busca
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h2 className="font-display text-xl">Linha de pesquisa</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {professor.resumo}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {professor.linhas.map((l) => (
                  <span
                    key={l}
                    className="rounded-sm bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                  >
                    {l}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="font-display text-xl">Publicações recentes</h2>
              <ul className="mt-4 divide-y divide-border">
                {professor.publicacoes.map((pub) => (
                  <li key={pub.titulo} className="py-3">
                    <p className="text-sm font-medium">{pub.titulo}</p>
                    <p className="text-xs text-muted-foreground">
                      {pub.veiculo} · {pub.ano}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="border-primary/20 bg-secondary/40">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-center gap-2 text-sm">
                <Users className="size-4 text-accent" />
                {professor.vagas > 0
                  ? `${professor.vagas} de ${professor.vagasTotais} vagas livres`
                  : "Sem vagas neste semestre"}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <CalendarClock className="size-4 text-accent" />
                {professor.nota}
              </div>
              <p className="text-xs text-muted-foreground">
                {professor.orientandos} orientandos ativos
              </p>

              {enviada ? (
                <div className="flex items-start gap-2 rounded-sm border border-success/40 bg-success/10 p-3 text-sm text-success">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Proposta enviada. Acompanhe a resposta no{" "}
                    <Link to="/propostas" className="underline">
                      painel de propostas
                    </Link>
                    .
                  </span>
                </div>
              ) : (
                <Dialog open={aberto} onOpenChange={onOpenChange}>
                  <DialogTrigger asChild>
                    <Button className="w-full" disabled={professor.vagas === 0}>
                      Enviar proposta
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="font-display">Proposta de orientação</DialogTitle>
                      <DialogDescription>
                        Para {professor.titulo} {professor.nome} · {professor.area}
                      </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onEnviar)} className="space-y-4" noValidate>
                        <FormField
                          control={form.control}
                          name="tema"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Tema pretendido</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Ex.: avaliação automática de resumos"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="resumo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Resumo da proposta</FormLabel>
                              <FormControl>
                                <Textarea
                                  rows={4}
                                  placeholder="Pergunta de pesquisa, método pretendido e motivação."
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="mensagem"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                Mensagem ao orientador{" "}
                                <span className="text-muted-foreground">(opcional)</span>
                              </FormLabel>
                              <FormControl>
                                <Textarea
                                  rows={3}
                                  placeholder="Disponibilidade, experiência prévia..."
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                          >
                            Cancelar
                          </Button>
                          <Button type="submit">Enviar proposta</Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
              {professor.vagas === 0 && !enviada ? (
                <p className="text-xs text-muted-foreground">
                  Este orientador não está aceitando propostas agora.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
