// Solo en la web: la pantalla no se apaga hasta 10 minutos después del último toque.
// En una app de la pantalla de inicio del iPhone, el bloqueo de pantalla (Screen Wake Lock) funciona desde iOS 18.4
const Despierta = (() => {
  const MIN = 10, can = 'wakeLock' in navigator;
  let lock = null, asking = false, last = Date.now(), failed = false, timer = 0;
  const recent = () => Date.now()-last < MIN*60000;
  async function ask() {
    if (!can||lock||asking||document.hidden||!recent()) return;
    asking = true;
    try {
      const l = lock = await navigator.wakeLock.request('screen'); failed = false;
      // El sistema lo suelta al salir de la app o con poca batería
      l.addEventListener('release', () => { if (lock===l) lock = null; });
    } catch { failed = true; }
    asking = false;
  }
  function rest() { if (!recent()&&lock) { const l = lock; lock = null; l.release().catch(() => {}); } }
  function touch() { last = Date.now(); clearTimeout(timer); timer = setTimeout(rest,MIN*60000+500); ask(); }
  // iOS puede pedir que la primera vez sea con un toque
  for (const k of ['pointerup','touchend','click','keydown']) document.addEventListener(k,touch,{capture:true,passive:true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) touch(); });
  touch();
  return {get on() { return !!lock; }, text: () => !can ? 'Este navegador no deja mantener la pantalla encendida. En el iPhone hace falta iOS 18.4 o posterior.' : lock||!failed ? `Mientras juegas, la pantalla no se apaga hasta ${MIN} minutos después de tu último toque.` : 'Ahora mismo el móvil no deja mantener la pantalla encendida. Puede ser por el modo de bajo consumo.'};
})();
