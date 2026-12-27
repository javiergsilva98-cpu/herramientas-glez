import { Suspense } from "react";
import { NewPasswordForm } from "./new-password-form";

export default function NewPasswordPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Contraseña nueva</h1>
      <Suspense>
        <NewPasswordForm />
      </Suspense>
    </main>
  );
}
