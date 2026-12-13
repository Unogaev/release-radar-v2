import { getEdition } from "@/lib/radar/edition";
import { EditionView } from "./EditionView";

export const revalidate = 3600;

export const metadata = {
  title: "Утренний выпуск — Alertyy",
  description: "О чём пишут знатоки: короткие заметки о релизах, которые обсуждают независимые экспертные издания.",
};

export default async function EditionPage() {
  const edition = await getEdition();
  return <EditionView edition={edition} />;
}
