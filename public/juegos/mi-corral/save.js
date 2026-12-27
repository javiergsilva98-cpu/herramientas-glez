// Guardado del progreso, separado del juego. Siempre queda una copia en el navegador y, además, otra en la nube:
// en Mikiherramientas, con la sesión iniciada, por /api/juegos/mi-corral/partida; en el artefacto de Claude, en su base de datos.
const Save = (() => {
  const KEY = 'mi-corral-v1', OWNER = KEY+':cuenta', API = '/api/juegos/mi-corral/partida', web = !window.claude;
  let taken = false, onTaken = () => {}, base = 0, stashRef = null, resets = 0, foreign = false, joined = false, anon = false, send = null, busy = false, next = null, last = 0, timer = 0, onStatus = () => {}, onClash = () => {}, seen = 0, ahead = false, aheadOf = 0;
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const local = { get() { try { return JSON.parse(read(KEY)); } catch { return null; } }, set(d) { write(KEY, JSON.stringify(d)); } };
  // Fechas de lo último que ha enviado este aparato. Se recuerdan al cerrar, porque la respuesta del último guardado no suele llegar a leerse
  let sent = []; try { sent = JSON.parse(read(KEY+':enviadas'))||[]; } catch {} const mine = new Set(sent);
  // La última copia de la cuenta que se ha visto aquí. Si al volver hay otra que no es nuestra, se ha jugado en otro aparato
  let moved = false; const see = at => { base = at; write(KEY+':base', String(at)); };
  // Lo de este aparato cede ante la copia de la cuenta: se aparta y no se guarda nada más hasta volver a abrir
  const yields = (d, datos) => { taken = true; next = null; if (datos) { write(KEY+':choque', JSON.stringify(d)); local.set(datos); see(datos.at||0); } onTaken(); };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // Las dos cargas devuelven lo guardado, null si no hay nada, y undefined si no se puede usar. Solo si dejan `send` puesto se escribe en la nube
  async function webLoad() {
    const r = await fetch(API, {cache:'no-store'}); if (!r.ok) throw new Error('HTTP '+r.status);
    const s = await r.json(); anon = !s.usuario; if (anon) return undefined;
    // En un móvil compartido, lo que dejó otra cuenta no se mezcla con esta
    const owner = read(OWNER); foreign = !!owner && owner !== s.usuario; joined = !owner; write(OWNER, s.usuario); moved = !foreign&&!!s.datos&&!!read(KEY+':base')&&read(KEY+':base')!==String(s.datos.at||0)&&!mine.has(s.datos.at); see(s.datos?.at||0);
    if (foreign) { clearTimeout(timer); timer = 0; next = null; const d = read(KEY); if (d) { write(KEY+':otra', d); try { localStorage.removeItem(KEY); } catch {} } } resets = s.reinicio||0;
    send = async d => {
      mine.add(d.at); write(KEY+':enviadas', JSON.stringify([...mine].slice(-9))); const body = JSON.stringify(d), r = await fetch(API, {method:'PUT', headers:{'content-type':'application/json','x-partida-previa':String(base)}, body, keepalive:body.length < 60000});
      if (r.status===409) {
        const {datos} = await r.json(), at = datos?.at||0;
        if (at&&mine.has(at)&&at!==base) { see(at); return send(d); } // era un guardado nuestro cuya respuesta no llegó
        yields(d, datos); return;
      }
      if (r.ok) { see(d.at); return; }
      if (!r.ok) throw new Error('HTTP '+r.status);
    };
    return s.datos;
  }
  async function artifactLoad() {
    if (!claude.use) return undefined;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return undefined;
    const id = await user.id(); if (!id) return undefined;
    const r = db.doc('data/users/'+id+'/partida'), mark = db.doc('data/users/'+id+'/reinicio'); stashRef = db.doc('data/users/'+id+'/previa');
    for (let i=0;i<5;i++) {
      const s = await r.get();
      if (!s.metadata?.fromCache) { const m = await mark.get(); resets = m.exists ? m.data().n||0 : 0; { // Se recuerda la última copia que este aparato vio. Si ahora hay otra, se ha jugado en otro sitio: manda esa, y la de aquí se aparta
          const at = s.exists ? s.data().at||0 : 0, b = read(KEY+':base'), l = local.get(); ahead = !!b&&!!at&&b!==String(at); seen = at; write(KEY+':base', String(at));
          if (ahead && l && l.at!==at) { await stash(l); aheadOf = l.at||0; } }
        // Si otro aparato ha guardado desde la última vez, no se pisa: se avisa para abrir lo suyo
        send = async d => { const o = await r.get(), at = o.exists&&!o.metadata?.fromCache ? o.data().at||0 : 0; if (at>seen) { const was = seen; seen = at; next = null; onClash(was); return; } await r.set({json: JSON.stringify(d), at: d.at}); seen = d.at; write(KEY+':base', String(seen)); };
        if (!s.exists) return null; const d = JSON.parse(s.data().json); if (ahead) d.at = Math.max(d.at||0, aheadOf+2001); return d; }
      await wait(1500);
    }
    return undefined;                              // sin respuesta fiable: no se escribe nada encima
  }

  // Aparta una partida entera, para poder volver a ella. Devuelve true si ha quedado a salvo en algún sitio
  async function stash(d) { const j = JSON.stringify(d); write(KEY+':previa', j); let ok = read(KEY+':previa') === j; if (stashRef) try { await stashRef.set({json:j, at:Date.now()}); ok = true; } catch (e) { console.warn('copia', e); } return ok; }

  async function flush() {
    clearTimeout(timer); timer = 0;
    if (!send || busy || !next) return;
    const d = next; next = null; busy = true; last = Date.now();
    try { await send(d); onStatus('cloud'); } catch (e) { console.warn('guardado', e); onStatus('local'); if (!next) next = d; }
    busy = false; if (next && !timer) timer = setTimeout(flush, 15000);
  }

  // La partida en un código corto para llevarla dentro de un enlace: comprimida y en base64 para direcciones
  const pipe = (b, t) => new Response(new Blob([b]).stream().pipeThrough(t)), BAD = /[<>&"'`]/g;
  async function pack(d) {
    const j = JSON.stringify(d, (k, v) => typeof v==='number' ? Math.round(v*1000)/1000 : typeof v==='string' ? v.replace(BAD, '') : v), b = new Uint8Array(await pipe(j, new CompressionStream('deflate-raw')).arrayBuffer());
    let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  // Solo pasan datos: claves simples y textos cortos sin nada que pueda acabar siendo HTML
  let left = 0; const KEYS = /^[\p{L}\p{N}_: -]{1,40}$/u, NO = ['__proto__','constructor','prototype'];
  const clean = (v, n=0) => --left>0 && n<8 && (v===null || typeof v==='boolean' || typeof v==='number' && Math.abs(v)<1e13 || typeof v==='string' && v.length<=160 && !/[<>&"'`]/.test(v) || typeof v==='object' && Object.entries(v).every(([k, x]) => KEYS.test(k) && !NO.includes(k) && clean(x, n+1)));
  async function unpack(t) {
    try {
      if (!/^[\w-]{20,60000}$/.test(t)) return null; const b = Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0)), r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
      for (;;) { const {done, value} = await r.read(); if (done) break; if ((n += value.length)>600000) { r.cancel(); return null; } parts.push(value); }
      const d = JSON.parse(await new Blob(parts).text()); left = 40000; return clean(d) ? d : null;
    } catch { return null; }
  }

  return {
    web, pack, unpack,
    // Avisa cuando otro aparato ha guardado después en esta cuenta
    set onTaken(f) { onTaken = f; },
    // true si otro aparato ha guardado en la cuenta desde la última vez que este la vio
    get moved() { return moved; }, yields,
    aside(d) { write(KEY+':choque', JSON.stringify(d)); },
    local: () => local.get(),
    // Reinicios pedidos por esta cuenta. Lo guardado con S.reset menor se descarta en todos sus dispositivos
    get resets() { return resets; },
    // true si en el artefacto se ha jugado en otro aparato desde la última vez
    get ahead() { return ahead; },
    // true si lo que había en este navegador es de otra cuenta
    get foreign() { return foreign; },
    // true la primera vez que este navegador entra en una cuenta
    get joined() { return joined; },
    // Una partida de reglas anteriores no se puede seguir: se aparta una copia en este navegador
    keep() { const d = read(KEY); if (d) write(KEY+':antes', d); },
    stash,
    async stashed() { let c = null; if (stashRef) try { const s = await stashRef.get(); if (s.exists) c = JSON.parse(s.data().json); } catch {} let l = null; try { l = JSON.parse(read(KEY+':previa')); } catch {} return !c ? l : !l || (c.at||0) >= (l.at||0) ? c : l; },
    // true en la web sin la sesión iniciada
    get anon() { return anon; },
    status: f => { onStatus = f; },
    // Otro aparato ha guardado después: f recibe la fecha de lo último que se vio aquí
    clash: f => { onClash = f; },
    async cloud() { try { const d = await (web ? webLoad() : artifactLoad()); onStatus(send ? 'cloud' : anon ? 'anon' : 'local'); return d; } catch (e) { console.warn('carga', e); onStatus('local'); return undefined; } },
    put(d, now) { if (taken) return; local.set(d); next = d; if (now) flush(); else if (!timer) timer = setTimeout(flush, Math.max(300, 15000-(Date.now()-last))); },
  };
})();
