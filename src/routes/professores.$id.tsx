import { usarApiReal } from "@/lib/api/client";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock, Paperclip, Users, X } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { professores, type Professor } from "@/data/academihub";
import { toast } from "sonner";
import { useCriarProposta, useProfessores, usePropostas } from "@/hooks/use-academihub";
import { formatarTamanho, TAMANHO_MAXIMO } from "@/lib/api/arquivos";
import { formatarData } from "@/lib/datas";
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

const TIPOS_ANEXO = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const schemaProposta = z.object({
  tema: z
    .string()
    .min(10, "Descreva o tema com pelo menos 10 caracteres.")
    .max(120, "Máximo de 120 caracteres."),
  resumo: z
    .string()
    .min(30, "Escreva um resumo com pelo menos 30 caracteres.")
    .max(600, "Máximo de 600 caracteres."),
  categoria: z.enum(["TCC", "Artigo"]),
  curso: z.string().min(5, "Informe seu curso e semestre.").max(80, "Máximo de 80 caracteres."),
  mensagem: z.string().max(400, "Máximo de 400 caracteres.").optional(),
  anexo: z
    .custom<File | null>((v) => v === null || (typeof File !== "undefined" && v instanceof File))
    .refine((f) => !f || f.size <= TAMANHO_MAXIMO, "O anexo deve ter no máximo 10 MB.")
    .refine(
      (f) => !f || TIPOS_ANEXO.includes(f.type) || /\.(pdf|docx?)$/i.test(f.name),
      "Envie um arquivo PDF ou Word (.doc, .docx).",
    ),
});

type PropostaForm = z.infer<typeof schemaProposta>;

export const Route = createFileRoute("/professores/$id")({
  loader: ({ params }) => {
    if (usarApiReal) return undefined;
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
  const dados = Route.useLoaderData();
  const { id } = Route.useParams();
  const catalogo = useProfessores();
  const professor = dados?.professor ?? catalogo.data?.find((p) => p.id === id);
  if (professor) return <DetalheProfessor key={professor.id} professor={professor} />;
  return (
    <PageShell
      somentePara="aluno"
      titulo={
        catalogo.isPending
          ? "Carregando orientador…"
          : catalogo.isError
            ? "Não foi possível carregar o orientador"
            : "Orientador não encontrado"
      }
    >
      <Link to="/professores">Voltar à busca</Link>
    </PageShell>
  );
}

function DetalheProfessor({ professor }: { professor: Professor }) {
  const [aberto, setAberto] = useState(false);
  const criar = useCriarProposta();
  const { data: propostas = [] } = usePropostas();
  const doProfessor = propostas.filter((p) => p.professorId === professor.id);
  const pendente = doProfessor.find((p) => p.estado === "aguardando");
  const aceita = doProfessor.find((p) => p.estado === "aceita");

  const form = useForm<PropostaForm>({
    resolver: zodResolver(schemaProposta),
    defaultValues: { categoria: "TCC", tema: "", resumo: "", curso: "", mensagem: "", anexo: null },
  });

  async function onEnviar(data: PropostaForm) {
    try {
      await criar.mutateAsync({
        professorId: professor.id,
        professor: `${professor.titulo} ${professor.nome}`,
        curso: data.curso,
        categoria: data.categoria,
        tema: data.tema,
        resumo: data.resumo,
        ...(data.mensagem ? { mensagem: data.mensagem } : {}),
        anexo: data.anexo,
      });
      form.reset();
      setAberto(false);
      toast.success("Proposta enviada! Ela já aparece no seu painel de propostas.");
    } catch (err) {
      form.setError("root", {
        message: err instanceof Error ? err.message : "Não foi possível enviar a proposta.",
      });
    }
  }

  // Limpa os erros ao fechar sem enviar
  function onOpenChange(open: boolean) {
    if (!open) form.clearErrors();
    setAberto(open);
  }

  return (
    <PageShell
      somentePara="aluno"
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

              {aceita ? (
                <div className="space-y-2 rounded-sm border border-success/40 bg-success/10 p-3 text-sm text-success">
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    <span>Orientação ativa: sua proposta foi aceita.</span>
                  </p>
                  <Button asChild size="sm" className="w-full">
                    <Link to="/hub" search={{ orientacao: aceita.id }}>
                      Abrir Hub
                    </Link>
                  </Button>
                </div>
              ) : pendente ? (
                <div className="flex items-start gap-2 rounded-sm border border-warning/40 bg-warning/15 p-3 text-sm">
                  <Clock className="mt-0.5 size-4 shrink-0 text-warning-foreground" />
                  <span>
                    Proposta enviada em {formatarData(pendente.enviadaEm)}, aguardando resposta.
                    Acompanhe no{" "}
                    <Link to="/propostas" className="font-medium underline">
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
                  <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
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
                          name="categoria"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Categoria</FormLabel>
                              <FormControl>
                                <select
                                  className="h-9 w-full rounded-md border bg-background px-3"
                                  {...field}
                                >
                                  <option value="TCC">TCC</option>
                                  <option value="Artigo">Artigo</option>
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="curso"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Curso e semestre</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Ex.: Ciência da Computação — 7º semestre"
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
                        <FormField
                          control={form.control}
                          name="anexo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                Anexo <span className="text-muted-foreground">(opcional)</span>
                              </FormLabel>
                              {field.value ? (
                                <div className="flex items-center gap-2 rounded-sm border border-border bg-secondary/40 px-3 py-2 text-sm">
                                  <Paperclip className="size-4 shrink-0 text-muted-foreground" />
                                  <span className="min-w-0 flex-1 truncate">
                                    {field.value.name}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatarTamanho(field.value.size)}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7"
                                    aria-label="Remover anexo"
                                    onClick={() => field.onChange(null)}
                                  >
                                    <X className="size-4" />
                                  </Button>
                                </div>
                              ) : (
                                <FormControl>
                                  <Input
                                    type="file"
                                    accept=".pdf,.doc,.docx,application/pdf"
                                    className="cursor-pointer"
                                    onBlur={field.onBlur}
                                    name={field.name}
                                    onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
                                  />
                                </FormControl>
                              )}
                              <p className="text-xs text-muted-foreground">
                                Pré-projeto, histórico ou currículo · PDF ou Word, até 10 MB.
                              </p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {form.formState.errors.root ? (
                          <p className="text-sm text-destructive" role="alert">
                            {form.formState.errors.root.message}
                          </p>
                        ) : null}
                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                          >
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting ? "Enviando…" : "Enviar proposta"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
              {professor.vagas === 0 && !pendente && !aceita ? (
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
