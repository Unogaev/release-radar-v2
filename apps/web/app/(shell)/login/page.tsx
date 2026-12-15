import { redirect } from "next/navigation";
import { getOwnerId } from "@/lib/session";
import { LoginForm } from "./LoginForm";

/** Only paths on this site, never another host. */
function safeNext(v: string | string[] | undefined): string {
  return typeof v === "string" && /^\/(?![\/\\])[\w\-\/]*$/.test(v) ? v : "/earn";
}

export default async function LoginPage({ searchParams }: { searchParams: { next?: string | string[] } }) {
  const next = safeNext(searchParams.next);
  if (await getOwnerId()) redirect(next);
  return <LoginForm next={next} />;
}
