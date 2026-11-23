import {
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isToday,
  isYesterday,
} from "date-fns";
import { ptBR } from "date-fns/locale";

/** "hoje, 14:20" · "ontem, 22:05" · "14/09, 09:12" · "14/09/2025" */
export function formatarQuando(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (isToday(d)) return `hoje, ${format(d, "HH:mm")}`;
  if (isYesterday(d)) return `ontem, ${format(d, "HH:mm")}`;
  if (d.getFullYear() === new Date().getFullYear()) return format(d, "dd/MM, HH:mm");
  return format(d, "dd/MM/yyyy");
}

export function formatarData(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : format(d, "dd/MM/yyyy");
}

export function haQuanto(iso: string): string {
  return formatDistanceToNowStrict(new Date(iso), { locale: ptBR, addSuffix: true });
}

/** Dias até um prazo yyyy-MM-dd (negativo = vencido). */
export function diasAte(prazo: string): number {
  return differenceInCalendarDays(new Date(`${prazo}T12:00:00`), new Date());
}

export function descreverPrazo(prazo: string): string {
  const dias = diasAte(prazo);
  if (dias === 0) return "vence hoje";
  if (dias === 1) return "amanhã";
  if (dias > 1) return `em ${dias} dias`;
  return dias === -1 ? "venceu ontem" : `venceu há ${-dias} dias`;
}
