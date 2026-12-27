"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getNextPath } from "@/lib/next-path";
import { getSupabaseEnv } from "@/lib/supabase/env";

const ERROR_MESSAGES: Record<string, string> = {
  email_address_not_authorized:
    "La web todavía no puede enviar correos a esa dirección. Pide ayuda a quien te la pasó.",
  over_email_send_rate_limit:
    "Se han enviado demasiados correos. Prueba dentro de una hora.",
};

export function RecoverForm() {
  const searchParams = useSearchParams();
  const next = getNextPath(searchParams);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const { url, anonKey } = getSupabaseEnv();
    // Con el modo "implicit", el enlace vale aunque el correo se abra en otro
    // navegador, como pasa al pedirlo desde la pantalla de inicio del móvil.
    const supabase = createClient(url, anonKey, {
      auth: {
        flowType: "implicit",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login/nueva?next=${encodeURIComponent(next)}`,
    });
    if (error) {
      setErrorMessage(ERROR_MESSAGES[error.code ?? ""] ?? error.message);
      setStatus("error");
    } else {
      setStatus("sent");
    }
  }

  if (status === "sent") {
    return (
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Si hay una cuenta con el correo <strong>{email}</strong>, te llegará un
        enlace para poner una contraseña nueva. Mira también en spam.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {searchParams.has("caducado") && status === "idle" && (
        <p className="text-sm text-red-600">
          Ese enlace ha caducado o ya se ha usado. Pide otro.
        </p>
      )}
      <label htmlFor="email" className="text-sm font-medium">
        Correo de tu cuenta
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
      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-md bg-neutral-900 px-3 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {status === "sending" ? "Enviando..." : "Enviar enlace"}
      </button>
      {status === "error" && (
        <p className="text-sm text-red-600">{errorMessage}</p>
      )}
      <Link
        href={`/login?next=${encodeURIComponent(next)}`}
        className="text-center text-sm text-neutral-500 underline underline-offset-2"
      >
        Volver
      </Link>
    </form>
  );
}
