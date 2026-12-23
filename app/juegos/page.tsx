import Image from "next/image";
import Link from "next/link";
import { ToolHeader } from "@/components/tool-header";
import { juegos } from "@/lib/juegos";
import { createClient } from "@/lib/supabase/server";
import { getTool } from "@/lib/tools";

export default async function JuegosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <ToolHeader color={getTool("juegos")!.color}>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Minijuegos</h1>
          <Link
            href={user ? "/" : "/login?next=/juegos"}
            className="text-sm text-white/90 underline underline-offset-2 hover:text-white"
          >
            {user ? "Herramientas" : "Iniciar sesión"}
          </Link>
        </div>
      </ToolHeader>

      <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
        {juegos.map((juego) => (
          // Enlace normal: el juego es una página estática, fuera de React.
          <a
            key={juego.slug}
            href={`/juegos/${juego.slug}`}
            className="flex items-center gap-4 rounded-2xl border border-neutral-200 p-4 transition hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600"
          >
            <Image
              src={`/icons/${juego.slug}/icon-192.png`}
              alt=""
              width={72}
              height={72}
              className="rounded-2xl"
            />
            <span className="flex flex-col gap-1">
              <span className="font-medium">{juego.name}</span>
              <span className="text-sm text-neutral-500">
                {juego.description}
              </span>
            </span>
          </a>
        ))}
        {!user && (
          <p className="text-sm text-neutral-500">
            Puedes jugar sin cuenta. Si inicias sesión, tu progreso se guarda y
            lo tendrás en todos tus dispositivos.
          </p>
        )}
      </main>
    </>
  );
}
