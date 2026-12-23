// Guardado del progreso, separado del juego. Siempre queda una copia en el navegador y, además, otra en la nube:
// en Mikiherramientas, con la sesión iniciada, por /api/juegos/ultima-trinchera/partida; en el artefacto de Claude, en su base de datos.
const Save = (() => {
  const KEY = 'defensa-militar-v1', OWNER = KEY+':cuenta', API = '/api/juegos/ultima-trinchera/partida', web = !window.claude;
  let resets = 0, foreign = false, joined = false, anon = false, send = null, busy = false, next = null, last = 0, timer = 0, onStatus = () => {};
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const local = { get() { try { return JSON.parse(read(KEY)); } catch { return null; } }, set(d) { write(KEY, JSON.stringify(d)); } };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // Las dos cargas devuelven lo guardado, null si no hay nada, y undefined si no se puede usar. Solo si dejan `send` puesto se escribe en la nube
  async function webLoad() {
    const r = await fetch(API, {cache:'no-store'}); if (!r.ok) throw new Error('HTTP '+r.status);
    const s = await r.json(); if (!s.usuario) { anon = true; return undefined; }
    // En un móvil compartido, lo que dejó otra cuenta no se mezcla con esta
    const owner = read(OWNER); foreign = !!owner && owner !== s.usuario; joined = !owner; write(OWNER, s.usuario); resets = s.reinicio||0;
    send = async d => {
      const body = JSON.stringify(d), r = await fetch(API, {method:'PUT', headers:{'content-type':'application/json'}, body, keepalive:body.length < 60000});
      if (!r.ok) throw new Error('HTTP '+r.status);
    };
    return s.datos;
  }
  async function artifactLoad() {
    if (!claude.use) return undefined;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return undefined;
    const id = await user.id(); if (!id) return undefined;
    const r = db.doc('data/users/'+id+'/partida'), mark = db.doc('data/users/'+id+'/reinicio');
    for (let i=0;i<5;i++) {
      const s = await r.get();
      if (!s.metadata?.fromCache) { const m = await mark.get(); resets = m.exists ? m.data().n||0 : 0; send = d => r.set({json: JSON.stringify(d), at: d.at}); return s.exists ? JSON.parse(s.data().json) : null; }
      await wait(1500);
    }
    return undefined;                              // sin respuesta fiable: no se escribe nada encima
  }

  async function flush() {
    clearTimeout(timer); timer = 0;
    if (!send || busy || !next) return;
    const d = next; next = null; busy = true; last = Date.now();
    try { await send(d); onStatus('cloud'); } catch (e) { console.warn('guardado', e); onStatus('local'); if (!next) next = d; }
    busy = false; if (next && !timer) timer = setTimeout(flush, 15000);
  }

  // Código de traspaso: la partida comprimida, solo con letras, números, - y _
  const pipe = (bytes, by) => new Response(new Blob([bytes]).stream().pipeThrough(by));
  async function pack(d) {
    const b = new Uint8Array(await pipe(JSON.stringify(d), new CompressionStream('deflate-raw')).arrayBuffer());
    let s = ''; for (const n of b) s += String.fromCharCode(n);
    return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  // El código puede venir de cualquiera y sus datos acaban en pantalla: solo pasan números, sí/no y nombres simples
  const clean = v => v===null || typeof v==='number' || typeof v==='boolean' || (typeof v==='string' && /^[\w-]{0,30}$/.test(v)) || (typeof v==='object' && Object.entries(v).every(([k,x]) => /^[\w-]{1,30}$/.test(k) && k!=='__proto__' && clean(x)));
  async function unpack(text) {
    try {
      const code = text.trim().split(/[=\s]/).pop(), b = Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
      const d = JSON.parse(await pipe(b, new DecompressionStream('deflate-raw')).text()); return clean(d) ? d : null;
    } catch { return null; }
  }
  return {
    web, pack, unpack,
    local: () => local.get(),
    // Reinicios pedidos por esta cuenta. Lo guardado con P.reset menor se descarta en todos sus dispositivos
    get resets() { return resets; },
    // true si lo que había en este navegador es de otra cuenta
    get foreign() { return foreign; },
    // true la primera vez que este navegador entra en una cuenta
    get joined() { return joined; },
    status: f => { onStatus = f; },
    async cloud() { try { const d = await (web ? webLoad() : artifactLoad()); onStatus(send ? 'cloud' : anon ? 'anon' : 'local'); return d; } catch (e) { console.warn('carga', e); onStatus('local'); return undefined; } },
    put(d, now) { local.set(d); next = d; if (now) flush(); else if (!timer) timer = setTimeout(flush, Math.max(300, 15000-(Date.now()-last))); },
  };
})();
