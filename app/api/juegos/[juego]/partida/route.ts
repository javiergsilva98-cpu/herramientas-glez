import { NextResponse, type NextRequest } from "next/server";
import { juegos } from "@/lib/juegos";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ juego: string }> };

const MAX_BYTES = 500_000;

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function getSession(context: Context) {
  const { juego } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return {
    juego,
    supabase,
    user,
    exists: juegos.some(({ slug }) => slug === juego),
  };
}

// Sin sesión responde 200 con usuario null: jugar sin cuenta es lo normal.
export async function GET(_request: NextRequest, context: Context) {
  const { juego, supabase, user, exists } = await getSession(context);
  if (!exists) return error("Ese juego no existe", 404);
  if (!user) return NextResponse.json({ usuario: null });

  const { data, error: dbError } = await supabase
    .from("juegos_partidas")
    .select("datos, reinicio")
    .eq("user_id", user.id)
    .eq("juego", juego)
    .maybeSingle();
  if (dbError) {
    console.error("juegos: leer partida", dbError);
    return error("No se pudo leer la partida", 500);
  }

  return NextResponse.json({
    usuario: user.id,
    datos: data?.datos ?? null,
    reinicio: data?.reinicio ?? 0,
  });
}

export async function PUT(request: NextRequest, context: Context) {
  const { juego, supabase, user, exists } = await getSession(context);
  if (!exists) return error("Ese juego no existe", 404);
  if (!user) return error("Inicia sesión para guardar", 401);

  const body = await request.text();
  if (Buffer.byteLength(body) > MAX_BYTES) {
    return error("La partida ocupa demasiado", 413);
  }
  let datos: unknown;
  try {
    datos = JSON.parse(body);
  } catch {
    return error("Partida no válida", 400);
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) {
    return error("Partida no válida", 400);
  }

  // Con esta cabecera, el juego dice qué copia (su fecha `at`) tenía delante,
  // o 0 si no había ninguna. Si otro aparato ha guardado después, se le
  // devuelve esa en vez de pisarla. Última trinchera e Imperio no la envían.
  const previa = request.headers.get("x-partida-previa");
  if (previa !== null) {
    return guardarSobre(previa, { juego, supabase, userId: user.id, datos });
  }

  const { error: dbError } = await supabase.from("juegos_partidas").upsert({
    user_id: user.id,
    juego,
    datos,
    updated_at: new Date().toISOString(),
  });
  if (dbError) {
    console.error("juegos: guardar partida", dbError);
    return error("No se pudo guardar la partida", 500);
  }

  return NextResponse.json({ ok: true });
}

type Guardado = {
  juego: string;
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  datos: object;
};

// La comparación va dentro de la propia escritura, para que dos guardados a la
// vez no se cuelen.
async function guardarSobre(
  previa: string,
  { juego, supabase, userId, datos }: Guardado,
) {
  const fila = { datos, updated_at: new Date().toISOString() };
  const { data: escritas, error: updateError } = await supabase
    .from("juegos_partidas")
    .update(fila)
    .eq("user_id", userId)
    .eq("juego", juego)
    .eq("datos->>at", previa)
    .select("juego");
  if (updateError) return falloAlGuardar(updateError);
  if (escritas.length) return NextResponse.json({ ok: true });

  if (previa === "0") {
    const { error: insertError } = await supabase
      .from("juegos_partidas")
      .insert({ user_id: userId, juego, ...fila });
    if (!insertError) return NextResponse.json({ ok: true });
    // 23505: ya había una partida
    if (insertError.code !== "23505") return falloAlGuardar(insertError);
  }

  const { data: actual, error: readError } = await supabase
    .from("juegos_partidas")
    .select("datos")
    .eq("user_id", userId)
    .eq("juego", juego)
    .maybeSingle();
  if (readError) return falloAlGuardar(readError);
  return NextResponse.json({ datos: actual?.datos ?? null }, { status: 409 });
}

function falloAlGuardar(dbError: { message: string }) {
  console.error("juegos: guardar partida", dbError);
  return error("No se pudo guardar la partida", 500);
}
