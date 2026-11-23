import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { updatePassword } from "aws-amplify/auth";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Monitor, Moon, RotateCcw, Sun, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/AppHeader";
import { PasswordInput } from "@/components/PasswordInput";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { usePerfil } from "@/lib/perfil";
import { usarApiReal } from "@/lib/api/client";
import { restaurarDadosExemplo } from "@/lib/api/mock-store";
import {
  lerAvisosPopUp,
  lerTema,
  salvarAvisosPopUp,
  salvarTema,
  type Tema,
} from "@/lib/preferencias";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — AcademiHub" },
      { name: "description", content: "Aparência, notificações e segurança da sua conta." },
    ],
  }),
  component: Configuracoes,
});

const temas: { valor: Tema; rotulo: string; icone: typeof Sun }[] = [
  { valor: "claro", rotulo: "Claro", icone: Sun },
  { valor: "escuro", rotulo: "Escuro", icone: Moon },
  { valor: "sistema", rotulo: "Sistema", icone: Monitor },
];

const schemaSenha = z
  .object({
    atual: z.string().min(1, "Informe a senha atual."),
    nova: z
      .string()
      .min(8, "Mínimo de 8 caracteres.")
      .regex(/[A-Z]/, "Inclua ao menos uma letra maiúscula.")
      .regex(/[a-z]/, "Inclua ao menos uma letra minúscula.")
      .regex(/\d/, "Inclua ao menos um número."),
    confirmar: z.string(),
  })
  .refine((d) => d.nova === d.confirmar, {
    message: "As senhas não conferem.",
    path: ["confirmar"],
  });

type FormSenha = z.infer<typeof schemaSenha>;

function mensagemCognito(err: unknown): string {
  const nome = (err as { name?: string })?.name;
  if (nome === "NotAuthorizedException") return "A senha atual está incorreta.";
  if (nome === "LimitExceededException")
    return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if (nome === "InvalidPasswordException")
    return "A nova senha não atende à política de senhas da conta.";
  return err instanceof Error
    ? err.message
    : "Não foi possível alterar a senha. Contas que entram com o Google não têm senha aqui.";
}

function Configuracoes() {
  const { perfil, email, nome } = usePerfil();
  const qc = useQueryClient();
  const [tema, setTema] = useState<Tema>(() => lerTema());
  const [avisos, setAvisos] = useState(() => lerAvisosPopUp());

  const form = useForm<FormSenha>({
    resolver: zodResolver(schemaSenha),
    defaultValues: { atual: "", nova: "", confirmar: "" },
  });

  async function trocarSenha(dados: FormSenha) {
    try {
      await updatePassword({ oldPassword: dados.atual, newPassword: dados.nova });
      form.reset();
      toast.success("Senha alterada com sucesso.");
    } catch (err) {
      form.setError("root", { message: mensagemCognito(err) });
    }
  }

  return (
    <PageShell
      eyebrow="Conta"
      titulo="Configurações"
      descricao="Ajuste a aparência, os avisos e a segurança da sua conta."
    >
      <div className="mx-auto grid w-full max-w-4xl gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Aparência</CardTitle>
            <CardDescription>Escolha o tema do AcademiHub neste navegador.</CardDescription>
          </CardHeader>
          <CardContent>
            <div role="radiogroup" aria-label="Tema" className="grid gap-3 sm:grid-cols-3">
              {temas.map(({ valor, rotulo, icone: Icone }) => (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={tema === valor}
                  onClick={() => {
                    setTema(valor);
                    salvarTema(valor);
                  }}
                  className={cn(
                    "foco-visivel flex items-center gap-3 rounded-md border p-4 text-left transition-colors",
                    tema === valor
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border hover:bg-secondary/50",
                  )}
                >
                  <Icone className="size-5 text-primary" />
                  <span className="text-sm font-medium">{rotulo}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notificações</CardTitle>
            <CardDescription>
              Os avisos (proposta aceita, nova proposta, recusa) ficam sempre no sino do cabeçalho.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-medium">Mostrar alerta na tela</span>
                <span className="block text-xs text-muted-foreground">
                  Exibe um aviso flutuante quando chega uma notificação nova.
                </span>
              </span>
              <Switch
                checked={avisos}
                onCheckedChange={(v) => {
                  setAvisos(v);
                  salvarAvisosPopUp(v);
                }}
              />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4" /> Alterar senha
            </CardTitle>
            <CardDescription>
              Use pelo menos 8 caracteres com maiúsculas, minúsculas e números.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(trocarSenha)}
                className="grid max-w-md gap-4"
                noValidate
              >
                <FormField
                  control={form.control}
                  name="atual"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Senha atual</FormLabel>
                      <FormControl>
                        <PasswordInput autoComplete="current-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nova"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nova senha</FormLabel>
                      <FormControl>
                        <PasswordInput autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmar"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirmar nova senha</FormLabel>
                      <FormControl>
                        <PasswordInput autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {form.formState.errors.root ? (
                  <p className="text-sm text-destructive" role="alert">
                    {form.formState.errors.root.message}
                  </p>
                ) : null}
                <div>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? "Alterando…" : "Alterar senha"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Nome</dt>
                <dd className="font-medium">{nome}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">E-mail</dt>
                <dd className="truncate font-medium">{email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Tipo de conta</dt>
                <dd className="font-medium">{perfil === "professor" ? "Professor" : "Aluno"}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/perfil">
                  <UserRound className="size-4" /> Editar perfil
                </Link>
              </Button>
              {!usarApiReal ? (
                <ConfirmDialog
                  gatilho={
                    <Button variant="ghost" size="sm" className="text-muted-foreground">
                      <RotateCcw className="size-4" /> Restaurar dados de exemplo
                    </Button>
                  }
                  titulo="Restaurar dados de exemplo?"
                  descricao="Propostas, etapas, atividades, PDFs, comentários e notas criados neste navegador serão substituídos pelos dados de exemplo."
                  confirmar="Restaurar"
                  onConfirmar={() => {
                    restaurarDadosExemplo();
                    void qc.invalidateQueries();
                    toast.success("Dados de exemplo restaurados.");
                  }}
                />
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
