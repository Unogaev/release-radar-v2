"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useLanguage } from "@/lib/i18n";

const inputCls =
  "mt-1.5 w-full bg-rr-bg border border-rr-frame rounded-xl px-4 py-2.5 text-sm text-rr-text focus:border-rr-accent outline-none";

export function LoginForm({ next }: { next: string }) {
  const { tx } = useLanguage();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<"credentials" | "server" | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSending(true);
    setError(null);
    try {
      const res = await signIn("credentials", {
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        redirect: false,
      });
      if (res?.ok && !res.error) {
        window.location.assign(next);
        return;
      }
      setError(res?.error === "CredentialsSignin" ? "credentials" : "server");
    } catch {
      setError("server");
    }
    setSending(false);
  }

  return (
    <form method="post" onSubmit={onSubmit} className="mx-auto mt-10 max-w-sm space-y-4 rounded-2xl border border-rr-frame bg-rr-surface p-6">
      <div>
        <h1 className="font-display text-2xl text-rr-text">{tx("Owner sign-in", "Acceso del propietario", "Вход для владельца")}</h1>
        <p className="mt-1 text-sm text-rr-text-dim">
          {tx("Visitors do not need an account.", "Los visitantes no necesitan una cuenta.", "Посетителям аккаунт не нужен.")}
        </p>
      </div>
      <label className="block text-sm text-rr-text">
        Email
        <input name="email" type="email" autoComplete="username" required className={inputCls} />
      </label>
      <label className="block text-sm text-rr-text">
        {tx("Password", "Contraseña", "Пароль")}
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error === "credentials"
            ? tx("Wrong email or password.", "Email o contraseña incorrectos.", "Неверный email или пароль.")
            : tx("Could not sign in. Try again.", "No se pudo iniciar sesión. Inténtalo de nuevo.", "Не удалось войти. Попробуйте ещё раз.")}
        </p>
      )}
      <button disabled={sending} className="w-full rounded-xl bg-rr-text px-4 py-2.5 text-sm font-medium text-rr-bg disabled:opacity-50">
        {sending ? "…" : tx("Sign in", "Entrar", "Войти")}
      </button>
    </form>
  );
}
