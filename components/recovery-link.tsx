"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// El enlace del correo para cambiar la contraseña trae la sesión detrás de la
// almohadilla. Si se envía desde el panel de Supabase, abre la portada, así
// que se atiende en cualquier página.
export function RecoveryLink() {
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));

    if (hash.get("error_code") === "otp_expired") {
      window.location.replace("/login/recuperar?caducado=1");
      return;
    }

    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (hash.get("type") !== "recovery" || !access_token || !refresh_token) {
      return;
    }

    // Se quita de la dirección antes de crear el cliente, que no admite este
    // tipo de enlace y no debe quedar en el historial.
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", pathname + search);
    createClient()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        window.location.replace(
          error
            ? "/login/recuperar?caducado=1"
            : pathname === "/login/nueva"
              ? pathname + search
              : "/login/nueva",
        );
      });
  }, []);

  return null;
}
