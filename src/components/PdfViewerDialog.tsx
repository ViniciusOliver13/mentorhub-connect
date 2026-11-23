import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, FileWarning, Loader2 } from "lucide-react";
import { obterUrlArquivo, formatarTamanho } from "@/lib/api/arquivos";
import type { ArquivoRef } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Alvo = { titulo: string; arquivo?: ArquivoRef | undefined };

function Visualizador({ alvo }: { alvo: Alvo }) {
  const { arquivo } = alvo;
  const {
    data: url,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["arquivo-url", arquivo?.id],
    queryFn: () => obterUrlArquivo(arquivo as ArquivoRef),
    enabled: Boolean(arquivo),
    staleTime: 5 * 60_000,
  });
  const ehPdf = !arquivo || arquivo.tipo === "application/pdf" || arquivo.nome.endsWith(".pdf");

  if (!arquivo || (!isLoading && !url) || isError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
        <FileWarning className="size-8 text-muted-foreground" />
        <p className="font-medium">Pré-visualização indisponível</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {isError
            ? "Não foi possível obter o link do arquivo. Tente novamente em instantes."
            : "Este item é um exemplo e não tem PDF anexado. Envie um arquivo para poder visualizá-lo aqui."}
        </p>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> Carregando arquivo…
      </div>
    );
  }
  if (!ehPdf) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Este formato não tem pré-visualização no navegador.
        </p>
        <Button asChild>
          <a href={url ?? "#"} download={arquivo.nome}>
            <Download className="size-4" /> Baixar {arquivo.nome}
          </a>
        </Button>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <iframe
        title={`Visualização de ${alvo.titulo}`}
        src={url ?? ""}
        className="min-h-0 flex-1 rounded-sm border border-border bg-muted"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-muted-foreground">
        <span>
          {arquivo.nome} · {formatarTamanho(arquivo.tamanho)}
        </span>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={url ?? "#"} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" /> Nova aba
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={url ?? "#"} download={arquivo.nome}>
              <Download className="size-4" /> Baixar
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Hook: `const [abrirPdf, visualizador] = useVisualizadorPdf()` e renderize `visualizador`. */
export function useVisualizadorPdf(): [(alvo: Alvo) => void, ReactNode] {
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const dialogo = (
    <Dialog open={alvo !== null} onOpenChange={(aberto) => !aberto && setAlvo(null)}>
      <DialogContent className="flex h-[90dvh] max-w-5xl flex-col sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="font-display pr-6 leading-snug">{alvo?.titulo}</DialogTitle>
          <DialogDescription>Visualização do arquivo</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1">{alvo ? <Visualizador alvo={alvo} /> : null}</div>
      </DialogContent>
    </Dialog>
  );
  return [setAlvo, dialogo];
}
