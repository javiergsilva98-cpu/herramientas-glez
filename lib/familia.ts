import type { SupabaseClient } from "@supabase/supabase-js";

// Solo decide qué se enseña: los datos los protegen las políticas de la
// migración 014. Por eso, si la consulta falla (por ejemplo, porque esa
// migración aún no se ha ejecutado), no se oculta nada.
export async function esFamilia(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.rpc("es_familia");
  if (error) {
    console.error("familia: comprobar", error);
    return true;
  }
  return data === true;
}
