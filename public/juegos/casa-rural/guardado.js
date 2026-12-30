// Partida en la web: siempre en este navegador y, con la sesión iniciada, también en la cuenta (/api/juegos/casa-rural/partida).
// Misma interfaz que el guardado.js del artefacto. Qué partida se abre se decide aquí, antes de cargar juego.js (ver arranque.js)
const Guarda = (() => {
  const KEY = 'casa-rural-v1', API = '/api/juegos/casa-rural/partida';
  const lee = k => { try { return localStorage.getItem(k); } catch { return null; } }, pon0 = (k,v) => { try { localStorage.setItem(k,v); } catch {} }, json = t => { try { return JSON.parse(t); } catch { return null; } };
  const local = () => json(lee(KEY)), vale = d => d&&d.v===1&&Array.isArray(d.rooms) ? d : null;
  let estado = 'espera', lista = false, base = 0, next = null, busy = false, last = 0, timer = 0, parado = false, jugando = false, otro = () => {};
  // Fechas de lo último que ha enviado este aparato: al cerrar, la respuesta del último guardado no suele llegar a leerse
  const mias = new Set(json(lee(KEY+':enviadas'))||[]), ve = at => { base = at; pon0(KEY+':base',String(at)); };
  const di = e => { estado = e; const m = document.querySelector('#cuenta'); if (m) m.outerHTML = fila(); };
  // La copia de la cuenta pasa a ser la de este aparato. Si ya se está jugando, no se guarda nada más hasta volver a abrir
  const cede = (d,at,k) => { const l = lee(KEY); if (l&&k) pon0(KEY+k,l); if (d) pon0(KEY,JSON.stringify(d)); else try { localStorage.removeItem(KEY); } catch {} ve(at); if (jugando) { parado = true; next = null; otro(); } };
  async function carga() {
    try {
      const r = await fetch(API,{cache:'no-store'}); if (!r.ok) throw new Error('HTTP '+r.status); const s = await r.json(); if (!s.usuario) { di('anon'); return; }
      const dueno = lee(KEY+':cuenta'), c = vale(s.datos), at = c?.at||0, l = vale(local()), vista = lee(KEY+':base'); pon0(KEY+':cuenta',s.usuario); lista = true;
      if (dueno&&dueno!==s.usuario) cede(c,at,':otra');                                                    // lo de otra cuenta nunca se mezcla
      else if (!c) ve(0);
      else if (!l) cede(c,at);
      else if (!dueno) { if ((c.ganado||0)>=(l.ganado||0)) cede(c,at,':previa'); else ve(at); }            // primera vez en la cuenta: la más avanzada
      else if (vista&&vista!==String(at)&&!mias.has(at)) cede(c,at,':choque');                             // se ha jugado en otro aparato
      else if (at>(l.at||0)) cede(c,at);
      else ve(at);
      di('cuenta'); if (next) envia();
    } catch (e) { console.warn('carga',e); di('fallo'); }
  }
  async function manda(d) {
    mias.add(d.at); pon0(KEY+':enviadas',JSON.stringify([...mias].slice(-9))); const body = JSON.stringify(d), r = await fetch(API,{method:'PUT',headers:{'content-type':'application/json','x-partida-previa':String(base)},body,keepalive:body.length<60000});
    if (r.status===409) { const {datos} = await r.json(), at = datos?.at||0; if (at&&mias.has(at)&&at!==base) { ve(at); return manda(d); } if (vale(datos)) cede(datos,at,':choque'); return; }
    if (!r.ok) throw new Error('HTTP '+r.status); ve(d.at);
  }
  async function envia() { clearTimeout(timer); timer = 0; if (!lista||busy||!next||parado) return; const d = next; next = null; busy = true; last = Date.now(); try { await manda(d); if (estado!=='cuenta') di('cuenta'); } catch (e) { console.warn('guardado',e); di('fallo'); next ||= d; } busy = false; if (next&&!timer&&!parado) timer = setTimeout(envia,15000); }
  const texto = {espera:'Mirando si hay sesión iniciada…',anon:'Se guarda solo en este aparato. Inicia sesión para no perderla y seguir en otros',cuenta:'Se guarda en tu cuenta y en este aparato',fallo:'Ahora mismo no llega a tu cuenta. Sigue guardada en este aparato'};
  const fila = () => `<div id="cuenta" class="f"><div><b>Tu partida</b><small>${texto[estado]}</small></div>${estado==='anon'?'<div class="bs"><button class="btn s" data-cuenta="1">Iniciar sesión</button></div>':''}</div>`;
  document.addEventListener('click',e => { if (!e.target.closest('[data-cuenta]')) return; if (window.__j?.S) pon(window.__j.S,1); location.href = '/login?next='+encodeURIComponent(location.pathname); });
  function pon(S,ya) { if (parado) return; S.at = Date.now(); const j = JSON.stringify(S); pon0(KEY,j); next = JSON.parse(j); if (ya) envia(); else timer ||= setTimeout(envia,Math.max(500,15000-(Date.now()-last))); }
  const carga1 = carga();
  return {local,nube:async () => undefined,choca() {},pon,fila,vale,carga:carga1,empieza() { jugando = true; },set otro(f) { otro = f; },
    // Partida traída con un enlace: la de antes queda apartada
    trae(d) { const l = lee(KEY); if (l) pon0(KEY+':previa',l); d.at = Date.now(); pon0(KEY,JSON.stringify(d)); next = d; envia(); }};
})();
