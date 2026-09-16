import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { BookMarked, CalendarClock, GraduationCap, Library, Users } from "lucide-react";
import { usePerfil } from "@/lib/perfil";
import type { Perfil } from "@/data/academihub";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

function Entrada() {
  const navigate = useNavigate();
  const { setPerfil } = usePerfil();
  const [perfilEscolhido, setPerfilEscolhido] = useState<Perfil>("aluno");

  function entrar(p: Perfil) {
    setPerfil(p);
    navigate({ to: p === "aluno" ? "/hub" : "/propostas" });
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="paper-grid pointer-events-none absolute inset-0 opacity-10" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <BookMarked className="size-5" />
            <span className="font-display text-xl font-semibold">AcademiHub</span>
          </div>
          <h1 className="mt-16 max-w-md font-display text-4xl leading-tight font-semibold">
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

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                <BookMarked className="size-4" />
              </span>
              <span className="font-display text-lg font-semibold">AcademiHub</span>
            </div>
          </div>

          <h2 className="font-display text-2xl font-semibold">Acessar a plataforma</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Protótipo de demonstração: qualquer dado é aceito.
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

            <TabsContent value="entrar" className="mt-6">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  entrar("aluno");
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail institucional</Label>
                  <Input id="email" type="email" required placeholder="nome@universidade.br" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senha">Senha</Label>
                  <Input id="senha" type="password" required placeholder="••••••••" />
                </div>
                <Button type="submit" className="w-full">
                  Entrar
                </Button>
                <button
                  type="button"
                  onClick={() => entrar("professor")}
                  className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
                >
                  Entrar como professor (demonstração)
                </button>
              </form>
            </TabsContent>

            <TabsContent value="cadastro" className="mt-6">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  entrar(perfilEscolhido);
                }}
              >
                <div className="space-y-2">
                  <Label>Você é</Label>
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
                        className={cn(
                          "rounded-sm border p-3 text-left transition-colors",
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
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome completo</Label>
                  <Input id="nome" required placeholder="Seu nome" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-cad">E-mail institucional</Label>
                  <Input id="email-cad" type="email" required placeholder="nome@universidade.br" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="senha-cad">Senha</Label>
                  <Input id="senha-cad" type="password" required placeholder="Mínimo de 8 caracteres" />
                </div>
                <Button type="submit" className="w-full">
                  Criar conta
                </Button>
              </form>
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
