// apps/web/lib/serverLang.ts
// Visitor language on the server: the saved choice first, then the browser.
import { cookies, headers } from "next/headers";
import { isUiLang, langFromHeader, LANG_COOKIE, type UiLang } from "./lang";

export function getServerLang(): UiLang {
  const saved = cookies().get(LANG_COOKIE)?.value;
  if (isUiLang(saved)) return saved;
  return langFromHeader(headers().get("accept-language"));
}
