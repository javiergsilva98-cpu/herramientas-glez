// Mi corral: decorar a tu gusto. Qué hay para elegir, qué cuesta y qué se puede poner; el dibujo está en decoradib.js y las fichas en decoraui.js.
// S.deco = {v: sube con cada cambio, t: {cosa: tejado}, f: {cosa: valla}, w: pared del granero}. Un número es la posición en la lista; 0 o nada, como siempre
const Decora = (() => {
  const TEJADO = [null,'#e2574c','#e8903c','#ffc93c','#4f9d3c','#3f8f8a','#3f8fbf','#7657ad','#ff8fb4','#6e7887','#8a5a38'];
  const VALLA = [null,'#fffaf0','#b9773f','#6b4a33','#ffd9a8','#e2574c','#58b947','#58a8d6','#b48cf2','#ff9fbf','#6e7887'];
  const PARED = [null,'#d8493f','#fff3dd','#f2b04a','#7fb069','#5b9fc4','#8f77c4','#ef93ad','#8a5a38','#7d8794'];
  // Dónde se elige cada cosa. finca: la valla de fuera. granero: también la pared
  const CON = {t:['granero','coop','sheep',...HERDS,'obrador'], f:['finca','coop','sheep',...HERDS], w:['granero']}, L = {t:TEJADO,f:VALLA,w:PARED};
  function wake(S) { const d = S.deco&&typeof S.deco==='object' ? S.deco : {}, o = {v:0,t:{},f:{},w:{}}; for (const c in L) for (const k of CON[c]) { const i = d[c]&&d[c][k]; if (Number.isInteger(i)&&L[c][i]) o[c][k] = i; } S.deco = o; }
  const color = (S,c,k) => S.deco&&S.deco[c]&&L[c][S.deco[c][k]]||null;
  function pinta(S,c,k,i) { if (!L[c]||!CON[c].includes(k)||i&&!L[c][i]) return false; if (!S.deco) wake(S); if (i) S.deco[c][k] = i; else delete S.deco[c][k]; S.deco.v++; return true; }

  // ---- Adornos de la finca que se compran. Los del vendedor siguen en Extra.DATOS.adornos ----
  const A = {
    maceta:{n:'Maceta',c:120}, arbusto:{n:'Arbusto',c:150}, rosal:{n:'Rosal',c:250}, jardinera:{n:'Jardinera',c:300}, rocas:{n:'Rocas',c:150}, paja:{n:'Bala de paja',c:100}, casita:{n:'Casita de pájaros',c:250},
    pino:{n:'Pino',c:400}, cerezo:{n:'Cerezo',c:900}, farola:{n:'Farola',c:500}, doble:{n:'Farola doble',c:900}, picnic:{n:'Mesa de pícnic',c:700}, carro:{n:'Carro de flores',c:900}, buzon:{n:'Buzón',c:350}, topiario:{n:'Seto con forma',c:800},
    pozo:{n:'Pozo',c:1200}, luces:{n:'Guirnalda de luces',c:1500}, pila:{n:'Fuente de azulejos',c:4000}, tetera:{n:'Mesa con sombrilla',c:1100}, reloj:{n:'Reloj de pie',c:2500}, estatua:{n:'Gallina de oro',c:9000},
  };
  // ---- Estatuas: una por raza y por sitio, gratis, y solo con la raza completada ----
  const METAL = [null,['Piedra','#ddd6c9'],['Bronce','#cf8d4e'],['Plata','#dfe6ee'],['Oro','#ffcb35']];
  const est = k => { const m = /^est_([a-z]+)_(\d+)$/.exec(k); return m&&Object.hasOwn(DATA.breeds,m[1])&&+m[2]>0&&+m[2]<DATA.breeds[m[1]].length ? {h:m[1],r:+m[2]} : null; };
  const ESTATUAS = Object.keys(DATA.breeds).flatMap(h => DATA.breeds[h].map((_,r) => r?`est_${h}_${r}`:'').filter(Boolean)), metal = r => METAL[DATA.breed.tier[r]||1];
  const vale = k => Object.hasOwn(A,k)||!!est(k), nombre = k => { const e = est(k); return e ? 'Estatua: '+DATA.breeds[e.h][e.r] : (A[k]||{}).n||''; };
  // La raza completa (macho y hembra) la lleva sim.js. Sin esa función no hay ninguna
  const completa = (S,h,r) => typeof Sim.completa==='function'&&!!Sim.completa(S,h,r);
  const puesta = (S,k) => S.v2.puestos.some(o => o.k===k)||S.v2.adornos[k]>0, libres = S => ESTATUAS.filter(k => { const e = est(k); return completa(S,e.h,e.r)&&!puesta(S,k); });
  const precio = k => A[k] ? A[k].c : 0, TOPE = 120;
  function puede(S,k) { if (S.v2.puestos.length>=TOPE) return 'Ya no caben más adornos'; const e = est(k); if (e) return !completa(S,e.h,e.r) ? 'Completa antes la raza' : puesta(S,k) ? 'Esa estatua ya la tienes' : ''; return !A[k] ? 'No se vende' : S.cash<A[k].c ? 'No te llega' : ''; }
  // Se paga al ponerlo. pon: la función que lo coloca, que puede decir que no
  function compra(S,k,pon) { if (puede(S,k)) return false; S.v2.adornos[k] = (S.v2.adornos[k]||0)+1; if (!pon()) { S.v2.adornos[k]--; return false; } S.cash -= precio(k); return true; }

  // ---- Retratos: de las razas que tienes o has completado ----
  const raza = c => { const m = /^([a-z]+)\.(\d+)$/.exec(c); return m&&Object.hasOwn(DATA.breeds,m[1])&&DATA.breeds[m[1]][+m[2]] ? {h:m[1],r:+m[2]} : null; };
  function retratos(S) { const L = []; for (const h in DATA.breeds) { const n = new Set(Sim.folkOf(S,h).map(o => Sim.rank(h,o))); DATA.breeds[h].forEach((_,r) => { if (n.has(r)||r&&completa(S,h,r)) L.push(`${h}.${r}`); }); } return L.sort((a,b) => (DATA.breed.tier[raza(b).r]||0)-(DATA.breed.tier[raza(a).r]||0)); }
  return {TEJADO, VALLA, PARED, L, CON, wake, color, pinta, A, est, ESTATUAS, METAL, metal, vale, nombre, completa, libres, puesta, precio, puede, compra, raza, retratos};
})();
if (typeof module!=='undefined') module.exports = Decora;
