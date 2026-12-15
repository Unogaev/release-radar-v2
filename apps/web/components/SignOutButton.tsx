"use client";

import { signOut } from "next-auth/react";
import { useLanguage } from "@/lib/i18n";

export function SignOutButton() {
  const { t } = useLanguage();
  return (
    <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="text-sm text-rr-text-dim underline underline-offset-4 hover:text-rr-text">
      {t("sign_out")}
    </button>
  );
}
