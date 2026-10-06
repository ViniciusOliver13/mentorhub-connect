import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  autoSignIn,
  confirmSignUp,
  fetchAuthSession,
  getCurrentUser,
  resendSignUpCode,
  signIn,
  signInWithRedirect,
  signOut,
  signUp,
} from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import { CalendarClock, Library, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState, type SVGProps } from "react";
import { usePerfil } from "@/lib/perfil";
import type { Perfil } from "@/data/academihub";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AcademiHub — orientação acadêmica em um só lugar" },
      {
        name: "description",
        content:
          "Encontre orientadores por linha de pesquisa e acompanhe cronograma, referências em PDF e feedbacks em um Hub compartilhado.",
      },
      { property: "og:title", content: "AcademiHub — orientação acadêmica em um só lugar" },
      {
        property: "og:description",
        content:
          "Conexão entre alunos e orientadores e um espaço de trabalho compartilhado para a pesquisa.",
      },
    ],
  }),
  component: Entrada,
});

const destaques = [
  {
    icone: Users,
    titulo: "Match com orientadores",
    texto: "Busque por área, linha de pesquisa e vagas realmente disponíveis.",
  },
  {
    icone: CalendarClock,
    titulo: "Cronograma auditável",
    texto: "Etapas, prazos e histórico de entregas visíveis para os dois lados.",
  },
  {
    icone: Library,
    titulo: "Biblioteca e feedback",
    texto: "Referências em PDF e comentários de revisão no mesmo ambiente.",
  },
];

// ── Schemas ────────────────────────────────────────────────────────────────

const schemaLogin = z.object({
  email: z
    .string()
    .min(1, "Informe o e-mail.")
    .email("E-mail inválido. Use o formato nome@universidade.br."),
  senha: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
});

const schemaCadastro = z
  .object({
    nome: z.string().min(3, "Informe seu nome completo (mínimo 3 caracteres)."),
    email: z
      .string()
      .min(1, "Informe o e-mail.")
      .email("E-mail inválido. Use o formato nome@universidade.br."),
    senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
    confirmarSenha: z.string().min(1, "Confirme sua senha."),
  })
  .refine((d) => d.senha === d.confirmarSenha, {
    message: "As senhas não coincidem.",
    path: ["confirmarSenha"],
  });

type LoginForm = z.infer<typeof schemaLogin>;
type CadastroForm = z.infer<typeof schemaCadastro>;

// ── Erros do Cognito ──────────────────────────────────────────────────────

const MENSAGENS_COGNITO: Record<string, string> = {
  NotAuthorizedException: "E-mail ou senha inválidos.",
  UserNotFoundException: "Não existe conta com este e-mail.",
  UsernameExistsException: "Já existe uma conta com este e-mail.",
  CodeMismatchException: "Código incorreto. Confira o e-mail e tente de novo.",
  ExpiredCodeException: "Código expirado. Solicite um novo código.",
  LimitExceededException: "Muitas tentativas. Aguarde um instante e tente de novo.",
  TooManyRequestsException: "Muitas tentativas. Aguarde um instante e tente de novo.",
  UserAlreadyAuthenticatedException:
    "Você já está conectado. Use o botão Sair para trocar de conta.",
};

function errCode(err: unknown): string {
  return typeof err === "object" && err !== null && "name" in err
    ? String((err as { name: unknown }).name)
    : "";
}

function mensagemErro(err: unknown, fallback: string): string {
  const code = errCode(err);
  // A política de senha vem em inglês do Cognito — é a mensagem que explica o motivo.
  if (code === "InvalidPasswordException" || code === "InvalidParameterException") {
    const msg =
      typeof err === "object" && err !== null && "message" in err
        ? String((err as { message: unknown }).message)
        : "";
    return msg || fallback;
  }
  if (code in MENSAGENS_COGNITO) return MENSAGENS_COGNITO[code] ?? fallback;
  return fallback;
}

// Marcador (sessionStorage) de que há um fluxo Google em andamento — persiste
// na navegação de ida/volta e é removido ao concluir ou falhar.
const MARCADOR_GOOGLE = "academihub_google_auth";

function IconeGoogle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

// ── Componente principal ───────────────────────────────────────────────────

function Entrada() {
  const navigate = useNavigate();
  const { setPerfil, setNomeUsuario, autenticado, carregando, perfil } = usePerfil();

  // E-mail aguardando código de confirmação do Cognito (null = sem etapa aberta).
  const [pendente, setPendente] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);
  const [infoCodigo, setInfoCodigo] = useState<string | null>(null);
  const [enviandoCodigo, setEnviandoCodigo] = useState(false);
  const [erroLogin, setErroLogin] = useState<string | null>(null);
  const [erroCadastro, setErroCadastro] = useState<string | null>(null);
  const [erroGoogle, setErroGoogle] = useState<string | null>(null);

  // Redireciona usuários já autenticados para seu painel correspondente
  useEffect(() => {
    if (!carregando && autenticado && !pendente) {
      navigate({ to: perfil === "professor" ? "/propostas" : "/hub" });
    }
  }, [autenticado, carregando, perfil, pendente, navigate]);

  function entrar(p: Perfil) {
    setPerfil(p);
    navigate({ to: p === "aluno" ? "/hub" : "/propostas" });
  }

  // Lê papel (grupos) e nome real do token do Cognito após o login.
  async function aplicarSessaoCognito(username: string): Promise<Perfil> {
    try {
      const sessao = await fetchAuthSession();
      const claims = sessao.tokens?.idToken?.payload as Record<string, unknown> | undefined;
      const grupos = (claims?.["cognito:groups"] as string[] | undefined) ?? [];
      const nome =
        (claims?.["name"] as string | undefined) ??
        (claims?.["email"] as string | undefined) ??
        username;
      setNomeUsuario(nome);
      return grupos.some((g) => g?.toLowerCase() === "professor") ? "professor" : "aluno";
    } catch {
      return "aluno";
    }
  }

  async function finalizarEntrada(username: string) {
    entrar(await aplicarSessaoCognito(username));
  }

  // ── Login com Google (OAuth federado no Cognito) ─────────────────────────
  // Ao voltar do Google, a troca do código pelos tokens é assíncrona: o
  // listener do Hub cobre o evento de sucesso/falha e o polling cobre o caso
  // de o evento ter disparado antes deste componente montar.
  useEffect(() => {
    const fluxoPendente = sessionStorage.getItem(MARCADOR_GOOGLE) === "1";
    let jaEntrou = false;

    // Conclui a sessão vinda do Google (idempotente entre Hub e polling).
    async function tentarEntrar(): Promise<boolean> {
      if (jaEntrou) return true;
      try {
        const usuario = await getCurrentUser();
        jaEntrou = true;
        sessionStorage.removeItem(MARCADOR_GOOGLE);
        entrar(await aplicarSessaoCognito(usuario.username));
        return true;
      } catch {
        return false;
      }
    }

    const desinscrever = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signInWithRedirect") {
        void tentarEntrar();
      } else if (payload.event === "signInWithRedirect_failure") {
        console.error("Erro no retorno do OAuth Google:", payload.data);
        sessionStorage.removeItem(MARCADOR_GOOGLE);
        setErroGoogle("Não foi possível entrar com o Google. Tente novamente.");
      }
    });

    let cancelado = false;
    let esperando: ReturnType<typeof setTimeout> | undefined;
    async function aguardarSessao() {
      for (let i = 0; i < 12; i++) {
        if (cancelado) return;
        if (await tentarEntrar()) return;
        await new Promise<void>((resolver) => {
          esperando = setTimeout(resolver, 500);
        });
      }
      if (!cancelado && !jaEntrou) {
        sessionStorage.removeItem(MARCADOR_GOOGLE);
        setErroGoogle("Não foi possível entrar com o Google. Tente novamente.");
      }
    }
    if (fluxoPendente) void aguardarSessao();

    return () => {
      cancelado = true;
      if (esperando) clearTimeout(esperando);
      desinscrever();
    };
    // O efeito roda uma vez; entrar/aplicarSessaoCognito são estáveis na prática.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function entrarComGoogle() {
    setErroGoogle(null);
    try {
      sessionStorage.setItem(MARCADOR_GOOGLE, "1");
      await signInWithRedirect({ provider: "Google" });
    } catch (err) {
      if (errCode(err) === "UserAlreadyAuthenticatedException") {
        try {
          await signOut();
          await signInWithRedirect({ provider: "Google" });
          return;
        } catch (retryErr) {
          console.error("Erro ao reiniciar sessão para Google Auth:", retryErr);
        }
      }
      sessionStorage.removeItem(MARCADOR_GOOGLE);
      setErroGoogle("Não foi possível iniciar o login com o Google. Tente novamente.");
    }
  }

  // ── Formulário de Login ──────────────────────────────────────────────────
  const formLogin = useForm<LoginForm>({
    resolver: zodResolver(schemaLogin),
    defaultValues: { email: "", senha: "" },
  });

  // Se já há sessão (ex.: autoSignIn da confirmação), encerra e tenta de novo —
  // assim o form de login também serve para trocar de conta.
  async function executarSignIn(email: string, senha: string) {
    try {
      return await signIn({ username: email, password: senha });
    } catch (err) {
      if (errCode(err) === "UserAlreadyAuthenticatedException") {
        await signOut();
        return await signIn({ username: email, password: senha });
      }
      throw err;
    }
  }

  async function onLogin(data: LoginForm) {
    setErroLogin(null);
    const email = data.email.trim();
    let resultado: Awaited<ReturnType<typeof signIn>>;
    try {
      resultado = await executarSignIn(email, data.senha);
    } catch (err) {
      if (errCode(err) === "UserNotConfirmedException") {
        // Conta criada mas e-mail não confirmado: abre a etapa de código.
        setErroCodigo(null);
        setInfoCodigo(null);
        setCodigo("");
        setPendente(email);
        return;
      }
      setErroLogin(mensagemErro(err, "Não foi possível entrar. Tente novamente."));
      return;
    }
    if (!resultado.isSignedIn) {
      // O signIn não lança erro para conta não confirmada — retorna o próximo passo.
      if (resultado.nextStep?.signInStep === "CONFIRM_SIGN_UP") {
        setErroCodigo(null);
        setInfoCodigo(null);
        setCodigo("");
        setPendente(email);
        return;
      }
      setErroLogin("Não foi possível entrar. Tente novamente.");
      return;
    }
    await finalizarEntrada(email);
  }

  // ── Formulário de Cadastro ───────────────────────────────────────────────
  const formCadastro = useForm<CadastroForm>({
    resolver: zodResolver(schemaCadastro),
    defaultValues: { nome: "", email: "", senha: "", confirmarSenha: "" },
  });

  async function onCadastro(data: CadastroForm) {
    setErroCadastro(null);
    const email = data.email.trim();
    try {
      await signUp({
        username: email,
        password: data.senha,
        options: { userAttributes: { email }, autoSignIn: true },
      });
    } catch (err) {
      setErroCadastro(mensagemErro(err, "Não foi possível criar a conta."));
      return;
    }
    setNomeUsuario(data.nome);
    setErroCodigo(null);
    setInfoCodigo(null);
    setCodigo("");
    setPendente(email);
  }

  // ── Confirmação de e-mail ────────────────────────────────────────────────
  async function onConfirmarCodigo() {
    if (!pendente) return;
    setEnviandoCodigo(true);
    setErroCodigo(null);
    setInfoCodigo(null);
    try {
      await confirmSignUp({ username: pendente, confirmationCode: codigo.trim() });
    } catch (err) {
      setErroCodigo(mensagemErro(err, "Código inválido ou expirado."));
      setEnviandoCodigo(false);
      return;
    }
    try {
      await autoSignIn();
      await finalizarEntrada(pendente);
    } catch {
      // Conta confirmada, mas o login automático não completou: volta para o login.
      setPendente(null);
      setCodigo("");
      setErroLogin("Conta confirmada! Entre com seu e-mail e senha.");
    }
    setEnviandoCodigo(false);
  }

  async function onReenviarCodigo() {
    if (!pendente) return;
    setEnviandoCodigo(true);
    setErroCodigo(null);
    setInfoCodigo(null);
    try {
      await resendSignUpCode({ username: pendente });
      setInfoCodigo("Novo código enviado para o seu e-mail.");
    } catch (err) {
      setErroCodigo(mensagemErro(err, "Não foi possível reenviar o código."));
    }
    setEnviandoCodigo(false);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ── Painel lateral ────────────────────────────────────────────── */}
      <section className="relative hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="paper-grid pointer-events-none absolute inset-0 opacity-10" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <BrandLogo className="size-10" />
            <span className="font-display text-xl font-semibold">AcademiHub</span>
          </div>
          <h1 className="mt-16 max-w-md font-display text-4xl leading-[1.1] font-bold md:text-5xl">
            A orientação acadêmica deixa de viver espalhada em e-mails e conversas soltas.
          </h1>
          <p className="mt-4 max-w-md text-sm text-primary-foreground/75">
            Uma rede para encontrar o orientador certo e um espaço de trabalho compartilhado para
            conduzir a pesquisa do início à defesa.
          </p>
        </div>
        <ul className="relative mt-12 space-y-6">
          {destaques.map((d) => (
            <li key={d.titulo} className="flex gap-3">
              <d.icone className="mt-0.5 size-5 shrink-0 text-accent" />
              <div>
                <p className="text-sm font-medium">{d.titulo}</p>
                <p className="text-sm text-primary-foreground/70">{d.texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Formulários ───────────────────────────────────────────────── */}
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <BrandLogo className="size-9" />
              <span className="font-display text-lg font-semibold">AcademiHub</span>
            </div>
          </div>

          <h2 className="font-display text-2xl font-semibold">Acessar a plataforma</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Entre com sua conta institucional. Ainda não tem? Crie uma em “Criar conta”.
          </p>

          {pendente ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-sm border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
                Enviamos um código de confirmação para{" "}
                <span className="font-medium text-foreground">{pendente}</span>. Informe-o abaixo
                para ativar sua conta.
              </div>
              <div className="space-y-2">
                <label htmlFor="codigo-confirmacao" className="text-sm font-medium">
                  Código de confirmação
                </label>
                <Input
                  id="codigo-confirmacao"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                />
                {erroCodigo && <p className="text-sm text-destructive">{erroCodigo}</p>}
                {infoCodigo && <p className="text-sm text-muted-foreground">{infoCodigo}</p>}
              </div>
              <Button
                className="w-full"
                onClick={onConfirmarCodigo}
                disabled={enviandoCodigo || codigo.trim().length < 6}
              >
                {enviandoCodigo ? "Confirmando…" : "Confirmar conta"}
              </Button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={onReenviarCodigo}
                  disabled={enviandoCodigo}
                  className="foco-visivel text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
                >
                  Reenviar código
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendente(null);
                    setCodigo("");
                    setErroCodigo(null);
                    setInfoCodigo(null);
                  }}
                  className="foco-visivel text-muted-foreground underline-offset-4 hover:underline"
                >
                  Voltar
                </button>
              </div>
            </div>
          ) : (
            <>
              <Tabs defaultValue="entrar" className="mt-6">
                <TabsList className="w-full">
                  <TabsTrigger value="entrar" className="flex-1">
                    Entrar
                  </TabsTrigger>
                  <TabsTrigger value="cadastro" className="flex-1">
                    Criar conta
                  </TabsTrigger>
                </TabsList>

                {/* ── Login ─────────────────────────────────────────────── */}
                <TabsContent value="entrar" className="mt-6">
                  <Form {...formLogin}>
                    <form
                      onSubmit={formLogin.handleSubmit(onLogin)}
                      className="space-y-4"
                      noValidate
                    >
                      <FormField
                        control={formLogin.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>E-mail institucional</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="nome@universidade.br"
                                autoComplete="email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={formLogin.control}
                        name="senha"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Senha</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="••••••••"
                                autoComplete="current-password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={formLogin.formState.isSubmitting}
                      >
                        {formLogin.formState.isSubmitting ? "Entrando…" : "Entrar"}
                      </Button>
                      {erroLogin && <p className="text-sm text-destructive">{erroLogin}</p>}
                    </form>
                  </Form>
                </TabsContent>

                {/* ── Cadastro ──────────────────────────────────────────── */}
                <TabsContent value="cadastro" className="mt-6">
                  <Form {...formCadastro}>
                    <form
                      onSubmit={formCadastro.handleSubmit(onCadastro)}
                      className="space-y-4"
                      noValidate
                    >
                      <FormField
                        control={formCadastro.control}
                        name="nome"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nome completo</FormLabel>
                            <FormControl>
                              <Input placeholder="Seu nome" autoComplete="name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={formCadastro.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>E-mail institucional</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="nome@universidade.br"
                                autoComplete="email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={formCadastro.control}
                        name="senha"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Senha</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="Mínimo de 8 caracteres"
                                autoComplete="new-password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={formCadastro.control}
                        name="confirmarSenha"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Confirmar senha</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="Repita a senha"
                                autoComplete="new-password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={formCadastro.formState.isSubmitting}
                      >
                        {formCadastro.formState.isSubmitting ? "Criando conta…" : "Criar conta"}
                      </Button>
                      {erroCadastro && <p className="text-sm text-destructive">{erroCadastro}</p>}
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
              <div className="relative mt-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">ou</span>
                </div>
              </div>
              <button
                type="button"
                onClick={entrarComGoogle}
                className="foco-visivel mt-4 flex w-full items-center justify-center gap-2 rounded-sm border border-border bg-card px-4 py-2.5 text-sm font-medium hover:bg-secondary"
              >
                <IconeGoogle className="size-4" />
                Entrar com Google
              </button>
              {erroGoogle && <p className="text-sm text-destructive">{erroGoogle}</p>}
            </>
          )}

          <Card className="mt-8 bg-secondary/40">
            <CardContent className="p-4 text-xs text-muted-foreground">
              Alunos entram no painel do Hub; professores entram no painel de propostas. É possível
              alternar entre os dois perfis pelo cabeçalho.
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
