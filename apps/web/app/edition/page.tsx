import type { Metadata } from "next";
import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { getEdition } from "@/lib/radar/edition";
import { EditionView } from "./EditionView";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  const tx = makeTx(getServerLang());
  return {
    title: tx("Morning Edition — Alertyy", "Edición matutina — Alertyy", "Утренний выпуск — Alertyy"),
    description: tx(
      "What the experts are writing about: short notes on releases covered by independent outlets.",
      "De qué escriben los expertos: notas breves sobre lanzamientos cubiertos por medios independientes.",
      "О чём пишут знатоки: короткие заметки о релизах, которые обсуждают независимые экспертные издания."
    ),
  };
}

export default async function EditionPage() {
  const edition = await getEdition();
  return <EditionView edition={edition} />;
}
