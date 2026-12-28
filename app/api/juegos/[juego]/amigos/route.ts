import { NextResponse, type NextRequest } from "next/server";
import { juegos } from "@/lib/juegos";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ juego: string }> };

const MAX_BYTES = 200_000;

// Cada acción es una función de la migración 015 o de la 016 (el pueblo), que
// son quienes comprueban la amistad y los límites. Aquí solo se eligen los datos que le llegan.
const ACCIONES: Record<
  string,
  { rpc: string; args: (juego: string, b: Record<string, unknown>) => object }
> = {
  alta: {
    rpc: "juegos_alta",
    args: (p_juego, b) => ({ p_juego, p_nombre: b.nombre }),
  },
  pedir: {
    rpc: "juegos_amigo_pedir",
    args: (p_juego, b) => ({ p_juego, p_codigo: b.codigo }),
  },
  aceptar: {
    rpc: "juegos_amigo_aceptar",
    args: (p_juego, b) => ({ p_juego, p_codigo: b.codigo }),
  },
  quitar: {
    rpc: "juegos_amigo_quitar",
    args: (p_juego, b) => ({ p_juego, p_codigo: b.codigo }),
  },
  escaparate: {
    rpc: "juegos_escaparate_guardar",
    args: (p_juego, b) => ({ p_juego, p_datos: b.datos }),
  },
  visitar: {
    rpc: "juegos_escaparate_ver",
    args: (p_juego, b) => ({ p_juego, p_codigo: b.codigo }),
  },
  enviar: {
    rpc: "juegos_enviar",
    args: (p_juego, b) => ({
      p_juego,
      p_codigo: b.codigo,
      p_tipo: b.tipo,
      p_datos: b.datos,
    }),
  },
  recibido: {
    rpc: "juegos_recibido",
    args: (p_juego, b) => ({ p_juego, p_ids: b.ids }),
  },
  encargo: {
    rpc: "juegos_encargo_abrir",
    args: (p_juego, b) => ({
      p_juego,
      p_codigo: b.codigo,
      p_motivo: b.motivo,
      p_pide: b.pide,
    }),
  },
  aportar: {
    rpc: "juegos_encargo_aportar",
    args: (_juego, b) => ({ p_id: b.id, p_cosa: b.cosa, p_n: b.n }),
  },
  dejar: {
    rpc: "juegos_encargo_dejar",
    args: (_juego, b) => ({ p_id: b.id }),
  },
  cobrado: {
    rpc: "juegos_encargo_cobrado",
    args: (_juego, b) => ({ p_id: b.id }),
  },
  pueblos: {
    rpc: "juegos_pueblos_mios",
    args: (p_juego) => ({ p_juego }),
  },
  pueblofundar: {
    rpc: "juegos_pueblo_fundar",
    args: (p_juego, b) => ({ p_juego, p_codigo: b.codigo }),
  },
  pueblover: {
    rpc: "juegos_pueblo_ver",
    args: (_juego, b) => ({ p_id: b.id, p_yo: b.yo ?? null }),
  },
  pueblofase: {
    rpc: "juegos_pueblo_fase",
    args: (_juego, b) => ({
      p_id: b.id,
      p_n: b.n,
      p_clave: b.clave,
      p_pide: b.pide,
      p_cada: b.cada,
      p_precio: b.precio,
      p_dura: b.dura,
    }),
  },
  puebloentregar: {
    rpc: "juegos_pueblo_entregar",
    args: (_juego, b) => ({
      p_id: b.id,
      p_entrega: b.entrega,
      p_n: b.n,
      p_cosas: b.cosas,
      p_eur: b.eur,
    }),
  },
  puebloayudar: {
    rpc: "juegos_pueblo_ayudar",
    args: (_juego, b) => ({ p_id: b.id, p_n: b.n }),
  },
  pueblodecidir: {
    rpc: "juegos_pueblo_decidir",
    args: (_juego, b) => ({ p_id: b.id, p_que: b.que, p_valor: b.valor }),
  },
};

// Los errores que las funciones lanzan a propósito. El juego los explica.
const AVISOS = new Set([
  "sin_jugador",
  "no_sois_amigos",
  "nombre_no_valido",
  "codigo_no_existe",
  "es_tu_codigo",
  "demasiados_amigos",
  "limite_del_dia",
  "datos_no_validos",
  "encargo_no_existe",
  "pueblo_no_existe",
  "reintentar",
]);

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

// Tu código, tus amigos, lo que te han mandado y los encargos a medias.
// Sin sesión responde 200 con usuario null, como la partida.
export async function GET(_request: NextRequest, context: Context) {
  const { juego, supabase, user, exists } = await getSession(context);
  if (!exists) return error("juego_no_existe", 404);
  if (!user) return NextResponse.json({ usuario: null });

  const { data, error: dbError } = await supabase.rpc("juegos_panorama", {
    p_juego: juego,
  });
  if (dbError) {
    console.error("juegos: amigos", dbError);
    return error("no_disponible", 503);
  }
  return NextResponse.json({ usuario: user.id, ...data });
}

export async function POST(request: NextRequest, context: Context) {
  const { juego, supabase, user, exists } = await getSession(context);
  if (!exists) return error("juego_no_existe", 404);
  if (!user) return error("sin_sesion", 401);

  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BYTES) return error("datos_no_validos", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return error("datos_no_validos", 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return error("datos_no_validos", 400);
  }
  const datos = body as Record<string, unknown>;
  const nombre = String(datos.accion);
  const accion = Object.hasOwn(ACCIONES, nombre) ? ACCIONES[nombre] : undefined;
  if (!accion) return error("datos_no_validos", 400);

  const { data, error: dbError } = await supabase.rpc(
    accion.rpc,
    accion.args(juego, datos),
  );
  if (dbError) {
    if (AVISOS.has(dbError.message)) return error(dbError.message, 409);
    console.error("juegos: amigos", nombre, dbError);
    return error("no_disponible", 503);
  }
  return NextResponse.json({ ok: true, r: data ?? null });
}
