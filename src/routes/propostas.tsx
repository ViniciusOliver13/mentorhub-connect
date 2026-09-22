import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { PageShell } from "@/components/AppHeader";
import { PropostaBadge } from "@/components/EstadoBadge";
import {
  propostasEnviadas,
  propostasRecebidas,
  type EstadoProposta,
  type Proposta,
} from "@/data/academihub";
import { usePerfil } from "@/lib/perfil";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/propostas")({
  head: () => ({
    meta: [
      { title: "Painel de propostas — AcademiHub" },
      {
        name: "description",
        content:
          "Acompanhe propostas de orientação enviadas e recebidas, com estados aguardando, aceita e recusada.",
      },
      { property: "og:title", content: "Painel de propostas — AcademiHub" },
      {
        property: "og:description",
        content: "Propostas de orientação enviadas e recebidas em um só lugar.",
      },
    ],
  }),
  component: Propostas,
});

function Propostas() {
  const { perfil } = usePerfil();
  const [recebidas, setRecebidas] = useState<Proposta[]>(propostasRecebidas);

  function responder(id: string, estado: EstadoProposta) {
    setRecebidas((atual) => atual.map((p) => (p.id === id ? { ...p, estado } : p)));
  }

  const lista = perfil === "aluno" ? propostasEnviadas : recebidas;
  const contagem = (estado: EstadoProposta) => lista.filter((p) => p.estado === estado).length;

  return (
    <PageShell
      eyebrow={perfil === "aluno" ? "Minhas propostas" : "Propostas recebidas"}
      titulo="Painel de propostas"
      descricao={
        perfil === "aluno"
          ? "Situação de cada proposta enviada a orientadores, com data de envio e resposta."
          : "Propostas de alunos aguardando sua decisão. Aceitar cria o Hub compartilhado da orientação."
      }
    >
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {(["aguardando", "aceita", "recusada"] as const).map((e) => (
          <Card key={e}>
            <CardContent className="flex items-center justify-between p-4">
              <PropostaBadge estado={e} />
              <span className="font-display text-2xl">{contagem(e)}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        {lista.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <PropostaBadge estado={p.estado} />
                    <span className="text-xs text-muted-foreground">Enviada em {p.enviadaEm}</span>
                  </div>
                  <h2 className="mt-2 font-display text-lg leading-snug">{p.tema}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{p.resumo}</p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {perfil === "aluno" ? (
                      <>Orientador: {p.professor}</>
                    ) : (
                      <>
                        {p.aluno} · {p.curso}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  {perfil === "professor" && p.estado === "aguardando" ? (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => responder(p.id, "aceita")}>
                        <Check className="size-4" /> Aceitar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => responder(p.id, "recusada")}
                      >
                        <X className="size-4" /> Recusar
                      </Button>
                    </div>
                  ) : null}
                  {p.estado === "aceita" ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/hub">Abrir Hub</Link>
                    </Button>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {perfil === "aluno" ? (
        <div className="mt-6 rounded-sm border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">Quer propor outro tema?</p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link to="/professores">Buscar professores</Link>
          </Button>
        </div>
      ) : null}
    </PageShell>
  );
}
