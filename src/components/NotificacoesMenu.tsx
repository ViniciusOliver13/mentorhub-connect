import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useNotificacoes } from "@/hooks/use-academihub";
import { haQuanto } from "@/lib/datas";
import { lerAvisosPopUp } from "@/lib/preferencias";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** Sino do cabeçalho: avisos como "sua proposta foi aceita". */
export function NotificacoesMenu() {
  const { lista, marcarLidas } = useNotificacoes();
  const navigate = useNavigate();
  const naoLidas = lista.filter((n) => !n.lida);
  const jaAvisadas = useRef<Set<string> | null>(null);

  // Mostra um toast para notificações novas que chegarem enquanto a página está aberta.
  useEffect(() => {
    if (jaAvisadas.current === null) {
      if (lista.length) jaAvisadas.current = new Set(lista.map((n) => n.id));
      return;
    }
    for (const n of naoLidas) {
      if (jaAvisadas.current.has(n.id)) continue;
      jaAvisadas.current.add(n.id);
      if (lerAvisosPopUp()) toast(n.titulo, { description: n.texto });
    }
  }, [lista, naoLidas]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative min-h-10 min-w-10"
          aria-label={
            naoLidas.length ? `Notificações: ${naoLidas.length} não lidas` : "Notificações"
          }
        >
          <Bell className="size-[18px]" />
          {naoLidas.length ? (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-4 font-bold text-accent-foreground">
              {naoLidas.length > 9 ? "9+" : naoLidas.length}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between">
          <DropdownMenuLabel>Notificações</DropdownMenuLabel>
          {naoLidas.length ? (
            <button
              type="button"
              onClick={() => marcarLidas.mutate(naoLidas.map((n) => n.id))}
              className="foco-visivel mr-2 flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <CheckCheck className="size-3.5" /> Marcar todas como lidas
            </button>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        {lista.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            Nenhuma notificação por aqui.
          </p>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {lista.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="flex cursor-pointer flex-col items-start gap-0.5 py-2"
                onSelect={() => {
                  if (!n.lida) marcarLidas.mutate([n.id]);
                  if (n.link) void navigate({ to: n.link });
                }}
              >
                <span className="flex w-full items-center gap-2">
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      n.lida ? "bg-transparent" : "bg-accent",
                    )}
                  />
                  <span className={cn("text-sm", !n.lida && "font-semibold")}>{n.titulo}</span>
                </span>
                <span className="pl-4 text-xs text-muted-foreground">{n.texto}</span>
                <span className="pl-4 text-[11px] text-muted-foreground">
                  {haQuanto(n.criadaEm)}
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
