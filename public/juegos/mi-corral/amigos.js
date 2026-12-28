// Mi corral v2: jugar con amigos. Solo en la web, con cuenta. Se carga después de extra.js. Habla con /api/juegos/mi-corral/amigos (migración 015).
// Aquí no hay pantalla. Todo lo que llega de fuera se trata como no fiable: solo se aceptan cosas conocidas y cantidades acotadas.
const Amigos = (() => {
  const API = '/api/juegos/mi-corral/amigos';
  const PEGATINAS = ['🐔','🐑','🐷','🐐','🐮','🐝','🌽','🥚','🧀','❤️','⭐','🌻'];
  const FRASES = ['¡Qué granja más bonita!','He mimado a tus ovejas.','Me llevo una idea o dos.','Tus gallinas me han reconocido.','Vuelvo mañana.','El perro me ha acompañado todo el rato.','Te he dejado el maíz listo.','Hoy me ha tocado trabajar aquí.','¿Me adoptas una cabra?','Ven a verme tú también.'];
  const FAVORES = {mimo:'Mimar un animal', comer:'Llenar un comedero', segar:'Segar maíz', cabra:'Devolver una cabra'};
  // El orden no se puede cambiar: el servidor guarda la posición
  const MOTIVOS = ['Boda en la plaza','Comida de la cofradía','Mercado de la comarca','Merienda del colegio','Fiesta de la cosecha','Cumpleaños de la abuela del alcalde'];
  const ERRORES = {sin_sesion:'Inicia sesión para jugar con amigos.', no_sois_amigos:'Ya no sois amigos.', nombre_no_valido:'Ese nombre no vale. Usa letras y números, 16 como mucho.', codigo_no_existe:'No hay nadie con ese código.', es_tu_codigo:'Ese es tu propio código.', demasiados_amigos:'No caben más amigos.', limite_del_dia:'Por hoy ya está. Mañana más.', datos_no_validos:'No se ha podido enviar.', encargo_no_existe:'Ese encargo ya no está.', reintentar:'Prueba otra vez.'};
  const cota = (v,a,b) => Number.isFinite(v) ? Math.max(a,Math.min(b,v)) : a, entero = (v,a,b) => Math.floor(cota(v,a,b));

  async function pide(accion,datos={}) {
    let r; try { r = accion ? await fetch(API,{method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({...datos,accion})}) : await fetch(API,{cache:'no-store'}); } catch { return {mal:'Sin conexión.'}; }
    let j = {}; try { j = await r.json(); } catch {} return r.ok ? j : {mal:ERRORES[j.error]||'Ahora mismo no se puede. Prueba en un rato.', cod:j.error};
  }

  // ---- Visitas ----
  // Lo que ven los amigos: la granja, sin dinero, sin lo que llevas encima ni tus misiones
  const FUERA = ['cash','coins','paid','sales','pack','orders','ordWait','goal','cur','done','seen','base','buff','album','points','xp','amigo','folk','v2','hoy','gran','reset','amigos','pueblo'];
  function foto(S) { const d = Sim.save(S,S.at||0), o = {}; for (const k in d) if (!FUERA.includes(k)) o[k] = d[k]; const v = S.v2; if (v) o.v2 = {cintas:v.cintas, adornos:{}, puestos:v.puestos, hist:v.hist}; return JSON.parse(JSON.stringify(o,(k,x) => typeof x==='number' ? Math.round(x*100)/100 : x)); }
  // Mismas reglas que los enlaces para pasar la partida: nada de etiquetas, claves raras ni textos largos
  function segura(d) { let n = 40000; const ok = (v,p) => --n>0&&p<8&&(v===null||typeof v==='boolean'||typeof v==='number'&&Math.abs(v)<1e13||typeof v==='string'&&v.length<=160&&!/[<>&"'`]/.test(v)||typeof v==='object'&&Object.entries(v).every(([k,x]) => /^[\p{L}\p{N}_ -]{1,30}$/u.test(k)&&!['__proto__','constructor','prototype'].includes(k)&&ok(x,p+1))); return !!d&&typeof d==='object'&&!Array.isArray(d)&&ok(d,0); }
  // Prepara la granja de otro para pasearla. fill es el de main.js. Devuelve null si no se puede enseñar
  function visita(d,fill) {
    if (!segura(d)) return null; try { const s = Sim.wake(fill(JSON.parse(JSON.stringify(d)))); s.seen = Sim.GOALS.map(g => g.id); s.done = [...s.seen]; Object.assign(s,{cash:0, coins:0, orders:[null,null,null], ordWait:[1e9,1e9,1e9], clock:60, visita:1}); s.anfitrion = {x:s.p.x, z:s.p.z, a:0};
      for (let i=0;i<60;i++) { Sim.step(s,.05,0,0); s.ev.length = 0; } return [s.p.x,s.p.z,s.trough].every(Number.isFinite) ? s : null; } catch { return null; }
  }
  // Qué favores se le pueden hacer hoy a esa granja: {que, a}
  function favores(s) {
    const L = []; const h = [...(s.sheep.length?['sheep']:[]),...HERDS.filter(h => s.herd[h].on&&s.herd[h].a.length)]; L.push({que:'mimo',a:'hen'},...h.map(a => ({que:'mimo',a}))); L.push({que:'comer',a:'hen'},...h.map(a => ({que:'comer',a}))); L.push({que:'segar',a:'corn'}); if (s.herd.goat.on&&s.herd.goat.a.length>1) L.push({que:'cabra',a:'goat'}); return L;
  }

  // ---- Lo que te mandan ----
  const PESO = {egg:20,corn:20,wool:8,milk:12,meat:10,cheese:8,chorizo:6,honey:8,gmilk:4,qegg:12,perdiz:4,pavo:4,buey:3,jamon:2,apple:10,orange:10,lemon:8,cherry:8,olive:8,hogaza:5,bizcocho:3,tarta:2,zumo:5,mermelada:4,aceite:3,yogur:6,monte:3,curado:3,reserva:1,escabeche:2,jersey:2,manta:2}; // tope por regalo
  const regalable = S => Object.keys(PESO).filter(g => DATA.goods[g]&&S.barn[g]>0);
  // Aplica un favor. Solo puede mejorar la granja, nunca quitar
  function favor(S,f) {
    const L = f.a==='hen' ? S.hens : f.a==='sheep' ? S.sheep : S.herd[f.a]&&S.herd[f.a].on ? S.herd[f.a].a : null;
    if (f.que==='mimo'&&L&&L.length) { const o = L.filter(o => !o.old).sort((a,b) => (b.prog??b.wool??b.m??0)-(a.prog??a.wool??a.m??0))[0]; if (!o) return false; const k = f.a==='hen'?'prog':f.a==='sheep'?'wool':DATA.herd[f.a].mode==='milk'?'m':'g'; if ((o[k]||0)<1) o[k] = Math.min(.995,(o[k]||0)+.35); if (o.name) o.love = Math.max(o.love||0,Math.min(Sim.ow(S,'cow','amor'),(o.love||0)+1)); return true; }
    if (f.que==='comer'&&L) { if (f.a==='hen') S.trough = Math.max(S.trough,Math.min(Sim.troughCap(S),S.trough+8)); else if (f.a==='sheep') S.trough2 = Math.max(S.trough2,Math.min(Sim.foodCap(S,'sheep'),S.trough2+8)); else { const s = S.herd[f.a]; s.food = Math.max(s.food,Math.min(Sim.foodCap(S,f.a),s.food+8)); } return true; }
    if (f.que==='segar') { S.barn.corn = Math.max(S.barn.corn,Math.min(Sim.barnCap(S),S.barn.corn+6)); return true; }
    if (f.que==='cabra'&&S.herd.goat.on) { S.barn.gmilk = Math.max(S.barn.gmilk,Math.min(Sim.barnCap(S),S.barn.gmilk+1)); return true; }
    return false;
  }
  const mio = S => (S.amigos ||= {vistos:[], firmas:[], cobrados:[], parejas:{}});
  // Mete en la granja lo que haya en el buzón y apunta lo recibido en la partida: si falla la conexión, no se cobra dos veces.
  // Devuelve {ids: para avisar al servidor después de guardar, cosas: para enseñar}
  function recibe(S,buzon) {
    const a = mio(S), ids = [], cosas = []; for (const m of Array.isArray(buzon)?buzon.slice(0,100):[]) {
      const id = Number(m&&m.id), d = m&&m.datos; if (!Number.isSafeInteger(id)||!d) continue; ids.push(id); if (a.vistos.includes(id)) continue; a.vistos.push(id); const de = String(m.nombre||'').slice(0,16);
      if (m.tipo==='regalo') { const n = entero(d.n,0,PESO[d.cosa]||0); if (Object.hasOwn(PESO,d.cosa)&&n) { S.barn[d.cosa] = Math.max(S.barn[d.cosa],Math.min(Sim.barnCap(S),S.barn[d.cosa]+n)); cosas.push({tipo:'regalo', de, cosa:d.cosa, n}); } else if (Extra.DATOS.adornos[d.cosa]&&Object.hasOwn(Extra.DATOS.adornos,d.cosa)) { S.v2.adornos[d.cosa] = Math.min(9,(S.v2.adornos[d.cosa]||0)+1); cosas.push({tipo:'adorno', de, cosa:d.cosa}); } }
      else if (m.tipo==='favor'&&Object.hasOwn(FAVORES,d.que)) { if (favor(S,d)) cosas.push({tipo:'favor', de, que:d.que, a:d.a}); }
      else if (m.tipo==='firma') { const f = {de, p:entero(d.pegatina,0,PEGATINAS.length-1), f:entero(d.frase,0,FRASES.length-1), dia:String(m.dia||'').slice(0,10)}; a.firmas.unshift(f); a.firmas.length = Math.min(a.firmas.length,30); cosas.push({tipo:'firma', ...f}); }
    } a.vistos = a.vistos.slice(-400); return {ids, cosas};
  }

  // ---- Encargos entre dos ----
  // Pide dos cosas que los dos podáis hacer. s: la granja del amigo, ya preparada con visita()
  function propon(S,s,R=Math.random) {
    const G = Sim.KINDS.filter(g => PESO[g]&&g!=='gmilk'&&!DATA.goods[g].gour&&Sim.sells(S,g)&&Sim.sells(s,g)), a = G.length ? G : ['egg'], x = a[Math.floor(R()*a.length)], r = a.filter(g => g!==x), y = r[Math.floor(R()*r.length)], pide = {};
    const n = g => Math.min(400,Math.max(6,Math.round(2600*(.5+Math.min(S.lvl,s.lvl)/14)/DATA.goods[g].p/5)*5)); pide[x] = Math.min(n(x),x==='corn'||x==='egg'?300:120); if (y) pide[y] = Math.min(Math.max(5,Math.round(n(y)/10)*5),150); return {motivo:Math.floor(R()*MOTIVOS.length), pide};
  }
  const valor = p => Object.entries(p||{}).reduce((t,[g,n]) => t+(DATA.goods[g]&&!DATA.goods[g].raw ? DATA.goods[g].p*entero(n,0,999) : 0),0);
  // Lo que falta de una cosa. c: encargo tal como llega de la API
  const falta = (c,g) => Math.max(0,entero(c.pide[g],0,999)-entero(c.mio[g]??0,0,999)-entero(c.suyo[g]??0,0,999));
  // Premio de un encargo acabado, una sola vez. Cada uno se lleva media pareja de cigüeñas; la segunda completa la tuya
  function cobra(S,c) { const a = mio(S); if (!c||!c.acabado||a.cobrados.includes(c.id)) return null; a.cobrados.push(c.id); a.cobrados = a.cobrados.slice(-100); const n = Math.round(valor(c.pide)*1.6/10)*10; S.cash += n; S.st.earned += n; S.xp += 120; const k = String(c.con); a.parejas[k] = (a.parejas[k]||0)+1; return {n, pareja:a.parejas[k]}; }

  // Encargo dejado a medias: lo que habías puesto vuelve a tu granero, una sola vez y aunque pase del tope. Devuelve lo devuelto, o null si ya se hizo
  function devuelve(S,c) { const a = mio(S); if (!c||!c.dejado||a.cobrados.includes(c.id)) return null; a.cobrados.push(c.id); a.cobrados = a.cobrados.slice(-100); const L = []; for (const [g,v] of Object.entries(c.mio||{})) { const n = entero(v,0,999); if (n&&Object.hasOwn(PESO,g)) { S.barn[g] += n; L.push([g,n]); } } return L; }

  return {devuelve, PEGATINAS, FRASES, FAVORES, MOTIVOS, pide, foto, segura, visita, favores, regalable, PESO, favor, recibe, propon, falta, valor, cobra};
})();
if (typeof module!=='undefined') module.exports = {Amigos};
