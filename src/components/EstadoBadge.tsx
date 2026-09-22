import { cn } from "@/lib/utils";
import type { EstadoEtapa, EstadoProposta } from "@/data/academihub";

const propostaMap: Record<EstadoProposta, { label: string; classe: string }> = {
  aguardando: {
    label: "Aguardando",
    classe: "bg-warning/20 text-warning-foreground border-warning/40",
  },
  aceita: { label: "Aceita", classe: "bg-success/15 text-success border-success/40" },
  recusada: {
    label: "Recusada",
    classe: "bg-destructive/10 text-destructive border-destructive/30",
  },
};

const etapaMap: Record<EstadoEtapa, { label: string; classe: string }> = {
  concluida: { label: "Concluída", classe: "bg-success/15 text-success border-success/40" },
  em_andamento: { label: "Em andamento", classe: "bg-primary/10 text-primary border-primary/30" },
  pendente: { label: "Pendente", classe: "bg-muted text-muted-foreground border-border" },
  atrasada: {
    label: "Atrasada",
    classe: "bg-destructive/10 text-destructive border-destructive/30",
  },
};

function Pill({ label, classe }: { label: string; classe: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        classe,
      )}
    >
      {label}
    </span>
  );
}

export function PropostaBadge({ estado }: { estado: EstadoProposta }) {
  return <Pill {...propostaMap[estado]} />;
}

export function EtapaBadge({ estado }: { estado: EstadoEtapa }) {
  return <Pill {...etapaMap[estado]} />;
}
