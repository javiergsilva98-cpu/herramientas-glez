// Llevar la partida a la web dentro de un enlace: comprimida y en base64 para direcciones. Este archivo es el mismo en el artefacto y en la web.
// En Ajustes, juego.js añade al final: (window.Pasar?Pasar.fila():'')
window.Pasar = (() => {
  const WEB = 'https://herramientas-glez.vercel.app/juegos/casa-rural', MARCA = '#traer=', BAD = /[<>&"'`]/g;
  const tubo = (b,t) => new Response(new Blob([b]).stream().pipeThrough(t));
  async function pack(d) { const j = JSON.stringify(d,(k,v) => typeof v==='number'?Math.round(v*1000)/1000:typeof v==='string'?v.replace(BAD,'').slice(0,300):v), b = new Uint8Array(await tubo(j,new CompressionStream('deflate-raw')).arrayBuffer()); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  // Solo pasan datos: claves simples y textos cortos sin nada que pueda acabar siendo HTML
  let quedan = 0; const KEYS = /^[\p{L}\p{N}_: -]{1,40}$/u, NO = ['__proto__','constructor','prototype'];
  const limpio = (v,n=0) => --quedan>0&&n<9&&(v===null||typeof v==='boolean'||typeof v==='number'&&Math.abs(v)<1e14||typeof v==='string'&&v.length<=300&&!/[<>&"'`]/.test(v)||typeof v==='object'&&Object.entries(v).every(([k,x]) => KEYS.test(k)&&!NO.includes(k)&&limpio(x,n+1)));
  async function unpack(t) { try { if (!/^[\w-]{20,60000}$/.test(t)) return null; const b = Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c => c.charCodeAt(0)), r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), L = []; let n = 0; for (;;) { const {done,value} = await r.read(); if (done) break; if ((n += value.length)>600000) { r.cancel(); return null; } L.push(value); } const d = JSON.parse(await new Blob(L).text()); quedan = 40000; return limpio(d)?d:null; } catch { return null; } }
  const fila = () => window.claude ? '<div class="f"><div><b>Pasar mi partida a la web</b><small id="pmsg">Sigues en Mikiherramientas con todo lo que llevas</small></div><div class="bs" id="pbs"><button class="btn s" data-pasar="crea">Crear enlace</button></div></div>' : '';
  let link = '';
  document.addEventListener('click',async e => { const b = e.target.closest('[data-pasar]'); if (!b) return; const m = document.querySelector('#pmsg'), c = document.querySelector('#pbs');
    try { if (b.dataset.pasar==='crea') { link = WEB+MARCA+await pack(window.__j.S); m.textContent = 'Ábrelo en Safari. Lo que juegues aquí después no pasa a la web'; c.innerHTML = `<a class="btn s" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener" href="${link}">Abrir</a><button class="btn s alt" data-pasar="copia">Copiar</button>`; }
      else { await navigator.clipboard.writeText(link); m.textContent = 'Enlace copiado. Pégalo en Safari'; } } catch (x) { console.warn('pasar',x); m.textContent = b.dataset.pasar==='copia'?'No se ha podido copiar. Mantén pulsado «Abrir» y copia el enlace':'No se ha podido crear el enlace'; } });
  return {MARCA,pack,unpack,fila};
})();
