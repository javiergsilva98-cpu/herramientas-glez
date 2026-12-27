import { Suspense } from "react";
import { RecoverForm } from "./recover-form";

export default function RecoverPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Recuperar contraseña</h1>
      <Suspense>
        <RecoverForm />
      </Suspense>
    </main>
  );
}
