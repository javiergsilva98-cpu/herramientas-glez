// Adónde volver tras iniciar sesión. Solo rutas de esta web: el valor llega
// en la URL y podría llevar a otra página.
export function getNextPath(params: { get(name: string): string | null }) {
  const next = params.get("next");
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}
