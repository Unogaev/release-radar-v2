// Request regions. The stored value stays English; only the label changes.
import { pick, type Lang, type Localized } from "./lang";

export const REGIONS: { value: string; label: Localized }[] = [
  { value: "Miami, USA", label: { en: "Miami, USA", es: "Miami, EE. UU.", ru: "Майами, США" } },
  { value: "France / EU", label: { en: "France / EU", es: "Francia / UE", ru: "Франция / ЕС" } },
  { value: "Dubai, UAE", label: { en: "Dubai, UAE", es: "Dubái, EAU", ru: "Дубай, ОАЭ" } },
  { value: "Russia", label: { en: "Russia", es: "Rusia", ru: "Россия" } },
];

export function regionLabel(value: string, lang: Lang): string {
  const r = REGIONS.find((x) => x.value === value);
  return r ? pick(lang, r.label) : value;
}
