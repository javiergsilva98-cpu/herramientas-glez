"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getNextPath } from "@/lib/next-path";
import { MIN_PASSWORD } from "@/lib/password";
import { createClient } from "@/lib/supabase/client";

const ERROR_MESSAGES: Record<string, string> = {
  signup_disabled: "Todavía no se pueden crear cuentas nuevas.",
  user_already_exists: "Ya hay una cuenta con ese correo. Inicia sesión.",
  email_exists: "Ya hay una cuenta con ese correo. Inicia sesión.",
  weak_password: "Elige una contraseña más larga o más difícil de adivinar.",
  over_email_send_rate_limit: "Hay demasiados registros ahora. Prueba más tarde.",
};

export function SignUpForm() {
  const router = useRouter();
  const next = getNextPath(useSearchParams());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setErrorMessage(ERROR_MESSAGES[error.code ?? ""] ?? error.message);
      setStatus("error");
      return;
    }
    // Sin sesión: Supabase tiene activado confirmar el correo.
    if (!data.session) {
      setStatus("sent");
      return;
    }
    router.push(next);
    router.refresh();
  }

  if (status === "sent") {
    return (
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Te hemos enviado un correo a <strong>{email}</strong>. Ábrelo para
        terminar de crear la cuenta.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label htmlFor="email" className="text-sm font-medium">
        Correo
      </label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        placeholder="tu@email.com"
      />
      <label htmlFor="password" className="text-sm font-medium">
        Contraseña (mínimo {MIN_PASSWORD} caracteres)
      </label>
      <input
        id="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
      />
      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-md bg-neutral-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {status === "sending" ? "Creando..." : "Crear cuenta"}
      </button>
      {status === "error" && (
        <p className="text-sm text-red-600">{errorMessage}</p>
      )}
      <Link
        href={`/login?next=${encodeURIComponent(next)}`}
        className="text-center text-sm text-neutral-500 underline underline-offset-2"
      >
        Ya tengo cuenta
      </Link>
    </form>
  );
}
