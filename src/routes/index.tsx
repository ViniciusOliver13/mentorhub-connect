import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarClock, GraduationCap, Library, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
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
import { cn } from "@/lib/utils";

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

// ── Componente principal ───────────────────────────────────────────────────

function Entrada() {
  const navigate = useNavigate();
  const { setPerfil } = usePerfil();
  const [perfilEscolhido, setPerfilEscolhido] = useState<Perfil>("aluno");

  function entrar(p: Perfil) {
    setPerfil(p);
    navigate({ to: p === "aluno" ? "/hub" : "/propostas" });
  }

  // ── Formulário de Login ──────────────────────────────────────────────────
  const formLogin = useForm<LoginForm>({
    resolver: zodResolver(schemaLogin),
    defaultValues: { email: "", senha: "" },
  });

  function onLogin(data: LoginForm) {
    // Protótipo: qualquer credencial válida é aceita.
    void data;
    entrar("aluno");
  }

  // ── Formulário de Cadastro ───────────────────────────────────────────────
  const formCadastro = useForm<CadastroForm>({
    resolver: zodResolver(schemaCadastro),
    defaultValues: { nome: "", email: "", senha: "", confirmarSenha: "" },
  });

  function onCadastro(data: CadastroForm) {
    void data;
    entrar(perfilEscolhido);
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
            Protótipo de demonstração: qualquer dado válido é aceito.
          </p>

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
                <form onSubmit={formLogin.handleSubmit(onLogin)} className="space-y-4" noValidate>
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
                  <Button type="submit" className="w-full">
                    Entrar
                  </Button>
                  <button
                    type="button"
                    onClick={() => entrar("professor")}
                    className="foco-visivel w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
                  >
                    Entrar como professor (demonstração)
                  </button>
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
                  {/* Seletor de perfil */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium leading-none">Você é</p>
                    <div className="grid grid-cols-2 gap-3">
                      {(
                        [
                          { valor: "aluno", label: "Aluno", desc: "Busco orientação" },
                          { valor: "professor", label: "Professor", desc: "Recebo propostas" },
                        ] as const
                      ).map((o) => (
                        <button
                          key={o.valor}
                          type="button"
                          onClick={() => setPerfilEscolhido(o.valor)}
                          aria-pressed={perfilEscolhido === o.valor}
                          className={cn(
                            "foco-visivel rounded-sm border p-3 text-left transition-colors",
                            perfilEscolhido === o.valor
                              ? "border-accent bg-accent/10"
                              : "border-border hover:border-muted-foreground/40",
                          )}
                        >
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <GraduationCap className="size-4" /> {o.label}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">{o.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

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
                  <Button type="submit" className="w-full">
                    Criar conta
                  </Button>
                </form>
              </Form>
            </TabsContent>
          </Tabs>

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
