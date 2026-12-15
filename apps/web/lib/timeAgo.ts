import type { Tx } from "./lang";

export function timeAgo(iso: string | null | undefined, tx: Tx): string | null {
  if (!iso) return null;
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return tx("just now", "recién", "только что");
  if (mins < 60) return tx(`${mins}m ago`, `hace ${mins} min`, `${mins} мин назад`);
  const h = Math.floor(mins / 60);
  if (h < 24) return tx(`${h}h ago`, `hace ${h} h`, `${h} ч назад`);
  const d = Math.floor(h / 24);
  return tx(`${d}d ago`, `hace ${d} d`, `${d} дн назад`);
}
