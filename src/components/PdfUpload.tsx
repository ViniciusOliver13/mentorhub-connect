import { useRef, useState, type ReactNode } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { TAMANHO_MAXIMO } from "@/lib/api/arquivos";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TIPOS_PDF = ["application/pdf"];

export function validarArquivo(arquivo: File, tipos: string[] = TIPOS_PDF): string | null {
  const okTipo =
    tipos.includes(arquivo.type) ||
    tipos.some((t) => t === "application/pdf" && arquivo.name.toLowerCase().endsWith(".pdf"));
  if (!okTipo) return `"${arquivo.name}" não é um PDF.`;
  if (arquivo.size > TAMANHO_MAXIMO) return `"${arquivo.name}" passa de 10 MB.`;
  return null;
}

function filtrar(arquivos: FileList | File[], tipos?: string[]): File[] {
  const validos: File[] = [];
  for (const a of Array.from(arquivos)) {
    const erro = validarArquivo(a, tipos);
    if (erro) toast.error(erro);
    else validos.push(a);
  }
  return validos;
}

/** Botão que abre direto o seletor de PDF do sistema. */
export function PdfUploadButton({
  onArquivos,
  children = "Enviar PDF",
  multiplo = false,
  enviando = false,
  variant = "outline",
  size = "default",
  className,
}: {
  onArquivos: (arquivos: File[]) => void;
  children?: ReactNode;
  multiplo?: boolean;
  enviando?: boolean;
  variant?: "outline" | "default" | "ghost" | "secondary";
  size?: "default" | "sm";
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="application/pdf,.pdf"
        multiple={multiplo}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          if (e.target.files) {
            const validos = filtrar(e.target.files);
            if (validos.length) onArquivos(validos);
          }
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={enviando}
        onClick={() => ref.current?.click()}
      >
        {enviando ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
        {children}
      </Button>
    </>
  );
}

/** Área de arrastar-e-soltar PDFs (também clicável). */
export function PdfDropzone({
  onArquivos,
  enviando = false,
  texto = "Arraste arquivos PDF aqui ou clique para selecionar",
}: {
  onArquivos: (arquivos: File[]) => void;
  enviando?: boolean;
  texto?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [sobre, setSobre] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => ref.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          ref.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setSobre(true);
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSobre(false);
        const validos = filtrar(e.dataTransfer.files);
        if (validos.length) onArquivos(validos);
      }}
      className={cn(
        "foco-visivel flex cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border border-dashed p-6 text-center text-sm transition-colors",
        sobre
          ? "border-primary bg-primary/5 text-foreground"
          : "border-border text-muted-foreground hover:border-primary/50 hover:bg-secondary/40",
      )}
    >
      <input
        ref={ref}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          if (e.target.files) {
            const validos = filtrar(e.target.files);
            if (validos.length) onArquivos(validos);
          }
          e.target.value = "";
        }}
      />
      {enviando ? (
        <Loader2 className="size-5 animate-spin text-primary" />
      ) : (
        <Upload className="size-5" />
      )}
      <span>{enviando ? "Enviando…" : texto}</span>
      <span className="text-xs">PDF de até 10 MB</span>
    </div>
  );
}
