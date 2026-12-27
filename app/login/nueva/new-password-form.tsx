"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getNextPath } from "@/lib/next-path";
import { MIN_PASSWORD } from "@/lib/password";
import { createClient } from "@/lib/supabase/client";

const ERROR_MESSAGES: Record<string, string> = {
  same_password: "Esa es la contraseña que ya tenías. Elige otra.",
  weak_password: "Elige una contraseña más larga o más difícil de adivinar.",
  reauthentication_needed:
    "Por seguridad, cierra sesión, vuelve a entrar y cámbiala enseguida.",
};

export function NewPasswordForm() {
  const router = useRouter();
  const next = getNextPath(useSearchParams());
  // undefined mientras se comprueba, null sin sesión
  const [email, setEmail] = useState<string | null>();
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // Recién abierto el enlace del correo, RecoveryLink entra en la cuenta y
    // recarga esta página.
    if (window.location.hash.includes("access_token")) return;
    createClient()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setErrorMessage(ERROR_MESSAGES[error.code ?? ""] ?? error.message);
      setStatus("error");
      return;
    }
    router.push(next);
    router.refresh();
  }

  if (email === undefined) {
    return <p className="text-sm text-neutral-500">Un momento...</p>;
  }

  if (email === null) {
    return (
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Para cambiarla tienes que abrir el enlace del correo.{" "}
        <Link href="/login/recuperar" className="underline underline-offset-2">
          Pedir un enlace
        </Link>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Para la cuenta <strong>{email}</strong>
      </p>
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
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
        {status === "sending" ? "Guardando..." : "Guardar contraseña"}
      </button>
      {status === "error" && (
        <p className="text-sm text-red-600">{errorMessage}</p>
      )}
    </form>
  );
}
