// Mi corral: pantalla del pueblo. Fichas, letreros, misiones y la conversación con el servidor. main.js lo llama una vez con lo suyo (k).
// Mientras estás en el pueblo tu granja sigue trabajando; lo que se entrega sale del granero y de la mochila.
const PuebloUI = k => {
  const {$, ic, eur, num, esc, PAGE, A, open, close, show, card, banner, pin, World} = k, S = () => k.S(), PU = Pueblo, CARTEL = {x:.2,z:-7.9};
  let E = null, on = false, dib = null, me = null, tabla = 0, saludo = 0, espera = 0, junto = null, cerca0 = '', yoCod = '', hechos = [], pasoK = '', llegan = {}, dentro = '', nace = 0; // me: tu sitio en el pueblo. hechos: puntos de la misión ya visitados
  let lista = null, amigos = null, aviso = '', pidiendo = false, sondeo = 0, enVuelo = false, entrando = false; const volando = new Set();
  const dibujo = () => dib ||= PuebloDib(World.kit()), reloj = s => { s = Math.max(0,Math.ceil(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60); return h ? `${h} h ${m} min` : m>9 ? `${m} min` : `${m}:${String(s%60).padStart(2,'0')}`; };
  const uuid = () => { if (crypto.randomUUID) return crypto.randomUUID(); const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6]&15|64; b[8] = b[8]&63|128; const h = [...b].map(x => x.toString(16).padStart(2,'0')).join(''); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`; };
  const otro = () => esc(E&&E.con.nombre||'tu amigo'), DEF = ['pueblo_no_existe','no_sois_amigos','datos_no_validos'];

  // La experiencia sube de nivel en el momento, como en la granja
  const gana = (s,n) => { s.xp += n; while (s.xp>=DATA.need(s.lvl)) { s.xp -= DATA.need(s.lvl); s.lvl++; s.points++; s.ev.push({k:'level',n:s.lvl}); } };
  ICON.plus ||= '<svg viewBox="0 0 32 32" stroke="#43301f" stroke-width="2" stroke-linejoin="round"><path d="M12 5h8v7h7v8h-7v7h-8v-7H5v-8h7z" fill="#58b947"/></svg>';
  ICON.flower ||= '<svg viewBox="0 0 32 32" stroke="#43301f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16v5" fill="none"/><path d="M9 21h14l-2 8H11z" fill="#d9764a"/><g fill="#e2324b"><circle cx="10" cy="12" r="4.500"/><circle cx="22" cy="12" r="4.500"/><circle cx="16" cy="8" r="5"/></g><circle cx="16" cy="13.500" r="3" fill="#ffc93c"/></svg>';

  ICON.brush ||= '<svg viewBox="0 0 32 32" stroke="#43301f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M27 4L15 16l3 3L29 7z" fill="#d9a566"/><path d="M14 16l5 5c-1 6-7 8-15 7 4-3 2-5 4-9 1-2 4-4 6-3z" fill="#58c1e0"/></svg>';

  // ---- Barra, misión y entrada ----
  const barra = document.createElement('div'); barra.id = 'pbar'; barra.hidden = true; barra.innerHTML = `<button data-a="open|obra">${ic('hammer')}Obras</button><button data-a="puordena" id="pord" hidden>${ic('brush')}Ordenar</button><button data-a="pusaluda">${ic('hand')}Saludar</button><button data-a="pusalir">${ic('house')}Granja</button>`; $('#nav').after(barra);
  const meta = document.createElement('button'); meta.id = 'pmeta'; meta.dataset.a = 'pumeta'; meta.hidden = true; $('#goal').after(meta);
  function modo(v) { on = v; if (!v) taller.cierra(); document.body.classList.toggle('enpueblo',v); barra.hidden = meta.hidden = !v; if (!v) { tabla = 0; dentro = ''; } }

  // ---- Servidor ----
  // Lo nuevo sustituye a lo de antes, menos los pasos de una misión que acabas de dar y aún van de camino
  function toma(r) { const n = PU.lee(r); if (!n) return false; if (E&&E.id===n.id) for (const v of PU.VEC) n.datos[v.id] = Math.max(n.datos[v.id],E.datos[v.id]);
    if (E&&E.id===n.id) { const M = new Map(E.rec.map(q => [q.id,q])); for (const q of n.rec) { const o = M.get(q.id); if (o) for (const c of ['com','mim','cri']) q[c] = Math.max(q[c],o[c]); } n.pedidos = n.pedidos.map((v,i) => Math.max(v,E.pedidos[i])); n.visita = Math.max(n.visita,E.visita); n.tierra = Math.max(n.tierra,E.tierra); } E = n; const s = k.dueno(); if (s&&s.made) { E.bichos = E.bichos.filter(b => !(idos[b.k]>Date.now())); for (const o of PU.mio(s).pend) if (o.p===E.id) aplica(o); if (PU.repetidos(s,E)) k.guarda(s); } PU.indexa(E); crias(); taller.repasa(); novedades(); return true; }
  const yo = () => ({x:+me.x.toFixed(2), z:+me.z.toFixed(2), a:+me.a.toFixed(2), tabla, saluda:saludo, look:S().look});
  async function mira() { if (enVuelo||!E) return; enVuelo = true; const id = E.id, n0 = escritos, r = await Amigos.pide('pueblover',{id,yo:on?yo():null}); enVuelo = false; if (r.mal) { if (on&&DEF.includes(r.cod)) { banner('Este pueblo ya no está abierto para ti'); salir(); } return; } if (!E||E.id!==id) return; if (n0===escritos) toma(r.r); else sondeo = Math.min(sondeo,.6); pendientes(); const n = PU.siguiente(E); if (on&&n) { const q = await Amigos.pide('pueblofase',{id,...PU.abre(n)}); if (!q.mal&&E&&E.id===id) toma(q.r); } if (k.sheet()==='obra'&&!k.dedo()) show(); }
  // Entregas que se quedaron a medias: se repiten con su mismo número
  const idos = {}; let cola = false, escritos = 0; // idos: los que acaban de volver a la granja. Una respuesta atrasada aún puede traerlos
  async function pendientes() { const s = k.dueno(); if (cola||!s||!s.made) return; cola = true; try { for (const o of [...PU.mio(s).pend]) if (o.k ? await trae1(o) : o.que ? await escribe(o) : await manda(o)) break; } finally { cola = false; } }
  // Lo que se cambia en el pueblo (un animal que llega, un recinto) se guarda primero en la partida y se repite hasta que el servidor lo tenga. o: {id, p, que, valor, eur, o: el animal}
  function aplica(o) {
    if (o.k) { E.bichos = E.bichos.filter(b => b.k!==o.k); PU.indexa(E); return; } if (!o.que) return; const m = /^(rec|ado|b|cam|val|flo|tierra)(.*)$/.exec(o.que); if (!m) return; const [,t,id] = m, v = o.valor;
    if (t==='tierra') E.tierra = Math.max(E.tierra,v); else if (E.capa[t]) E.capa[t][+id] = v?v.s:''; else if (t==='b') { const b = E.bichos.find(b => b.k===id); if (b) Object.assign(b,v); else if (v) E.bichos.push({k:id,...v}); } else { const L = E[t], q = L.find(q => q.id===id); if (!v) E[t] = L.filter(q => q.id!==id); else if (q) Object.assign(q,v); else { L.push(t==='rec' ? {id,...v,com:0,mim:0,cri:0,b:[],n:0} : {id,...v}); L.sort((a,b) => a.id<b.id?-1:1); } } PU.indexa(E);
  }
  const fuera = (s,o) => { const L = PU.mio(s).pend, i = L.indexOf(o); if (i>=0) L.splice(i,1); };
  function apunta(o) { const s = S(); Object.assign(o,{id:uuid(),p:E.id}); if (o.eur) s.cash -= o.eur; PU.mio(s).pend.push(o); aplica(o); k.guarda(s); pendientes(); }
  async function escribe(o) {
    // El terreno lo podrían comprar los dos a la vez: si ya está, se devuelve el dinero
    if (o.que==='tierra') { const r = await Amigos.pide('pueblover',{id:o.p,yo:null}); if (r.mal&&!DEF.includes(r.cod)) return r.mal; const e = r.mal ? null : PU.lee(r.r); if (e&&e.tierra>=o.valor&&!o.ya) { const s = k.dueno(); s.cash += o.eur||0; fuera(s,o); k.guarda(s); banner('Ese terreno ya lo había comprado '+otro()); return ''; } o.ya = 1; }
    const r = await Amigos.pide('pueblodecidir',{id:o.p,que:o.que,valor:o.valor}), s = k.dueno(); if (!r.mal) escritos++; if (r.mal&&!DEF.includes(r.cod)) return r.mal; if (r.mal) { if (o.eur) s.cash += o.eur; if (o.o) Sim.folkOf(s,o.valor.h).push(o.o); } fuera(s,o); k.guarda(s); if (!r.mal&&E&&E.id===o.p) { toma(r.r); separa(o); } return ''; }
  // Si los dos han puesto algo en el mismo sitio a la vez, el segundo se arrima al hueco de al lado
  function separa(o) { const m = /^(rec|ado)(.+)$/.exec(o.que), q = m&&o.valor&&E[m[1]].find(q => q.id===m[2]); if (!q||PU.mio(S()).pend.some(p => p.que===o.que)||!PU.estorba(E,m[1],q)) return; const h = PU.hueco(E,m[1],q); if (h) { const {id,...v} = h; apunta({que:o.que,valor:m[1]==='rec'?PU.plano(h):v}); } }
  // Llevarse un animal. Primero se pide la vez, y gana quien la pidió antes; se comprueba a los cuatro segundos, se quita del pueblo y entonces entra en la granja. Así no puede acabar en las dos
  async function trae1(o) {
    const s = k.dueno(), dec = (que,valor) => Amigos.pide('pueblodecidir',{id:o.p,que,valor}), corta = m => { fuera(s,o); k.guarda(s); if (m) banner(m); return ''; }, mia = r => { const e = PU.lee(r.r); return !!e&&e.bichos.some(b => b.k===o.k)&&e.sale[o.k]===o.v; };
    if (!o.f) { let r = await dec('s'+o.k,o.v); if (r.mal) return DEF.includes(r.cod) ? corta('Ese animal ya no se puede traer') : r.mal; if (!mia(r)) return corta('Se lo acaba de llevar otra persona'); await new Promise(f => setTimeout(f,4000)); r = await Amigos.pide('pueblover',{id:o.p,yo:null}); if (r.mal) return r.mal; if (!mia(r)) return corta('Se lo acaba de llevar otra persona'); o.f = 1; k.guarda(s); }
    const r = await dec('b'+o.k,null); if (r.mal) return r.mal; escritos++; idos[o.k] = Date.now()+30000; PU.mete(s,{...o.b,k:o.k},o.g); fuera(s,o); k.guarda(s); banner(`${ic('heart')}${raza(o.b)} ya está en tu granja`); dec('s'+o.k,null); return '';
  }
  // Las crías que tocan. Las apunta quien pase primero, y si pasan los dos a la vez sale la misma
  function crias() { if (!PU.hecha(E,'escuela')) return; let hay = 0; for (const q of E.rec) { const t = PU.cria(E,q); if (t===null||t>0) continue; const b = PU.nace(E,q), {k:c,...v} = b; if (!E.bichos.some(o => o.k===c)) { E.bichos.push(b); hay = 1; decide('b'+c,v); if (on) banner(`${ic('heart')}¡Ha nacido una cría!</div><div>${raza(b)}`,'lv'); } q.cri = b.t; decide('cri'+q.id,b.t); } if (hay) PU.indexa(E); }
  async function manda(o) {
    if (volando.has(o.id)) return; volando.add(o.id); const r = await Amigos.pide('puebloentregar',{id:o.p,entrega:o.id,n:o.n,cosas:o.cosas,eur:o.eur}); volando.delete(o.id); const s = k.dueno(); if (r.mal&&!DEF.includes(r.cod)) return r.mal;
    if (PU.resuelve(s,o.id,r.mal?null:r.r)) k.guarda(s); return r.mal||'';
  }
  async function entrega(cosas,eur) {
    if (pidiendo||!E) return; const s = S(), f = PU.juntando(E); if (!f) return; const o = PU.aparta(s,E,f,cosas,eur,uuid()); if (!o) return; pidiendo = true; k.guarda(s); show(); const mal = await manda(o); pidiendo = false; aviso = mal ? 'Sin conexión. Lo que has dado se mandará solo en cuanto vuelva.' : ''; if (!mal) { Sonido.event({k:'sale'},s); await mira(); } if (k.sheet()==='obra') show();
  }

  // ---- Lo que ha cambiado desde la última vez ----
  function novedades() {
    const s = S(); if (!s||!s.made||s.visita) return; const P = PU.mio(s), v = P.visto[E.id] ||= {f:0,v:{}}, h = PU.hechas(E); if (h>=PU.FASES.length&&P.vent<1) P.vent = 1; excursion(s,v); hitos(s,v); if (!on) { if (h>v.f&&v.av!==h) { v.av = h; banner(`${ic('hammer')}${PU.NOMBRE}</div><div>${esc(PU.FASES[h-1].fin)}`,'lv'); } return; }
    if (h>v.f) { const f = PU.FASES[h-1], q = PU.SITIO[f.k], n = (h-v.f)*150; v.f = h; gana(s,n); tabla = 0; dibujo().fiesta(q.x,q.z+2); card({i:'hammer',h:'¡Obra terminada!',p:f.fin+'.',x:`<span>${ic('star')}+${n}</span>`}); if (f.k==='escuela') card({i:'heart',h:'Vuestra granja escuela',p:'Detrás de la verja tenéis un prado vacío. Con «Ordenar» ponéis los recintos donde queráis, y también caminos, vallas, flores y adornos. Luego traed animales con estrella de vuestras granjas: crían solo entre los de su raza y viven para siempre.'}); if (h===PU.FASES.length) card({i:'corn',h:'Capítulo 1 completo',p:PU.CAPITULOS[1].ventaja+'. El capítulo 2, el horno, llegará en la próxima actualización.'}); k.keep(true); }
    for (const q of PU.VEC) if (PU.vive(E,q.id)&&!v.v[q.id]) { v.v[q.id] = 1; gana(s,q.xp); llegan[q.id] = PU.ahora(E); const d = q.pasos.at(-1).di; dibujo().fiesta(0,14); card({i:'heart',h:d.h,p:d.p,x:`<span>${ic('star')}+${q.xp}</span>`}); k.keep(true); }
  }

  // ---- La granja escuela ----
  const decide = (que,valor) => Amigos.pide('pueblodecidir',{id:E.id,que,valor}), raza = q => `${DATA.breeds[q.h][q.r]} ${'★'.repeat(PU.nivel(q.r))}`, ICO = {hen:'hen',sheep:'sheep',pig:'pig',goat:'goat',cow:'cow',quail:'qegg',iber:'iberico',perdiz:'perdiz',pavo:'pavo',ox:'buey'}, TOTAL = Object.keys(DATA.breeds).length*11;
  // Al acabar una excursión cobran los dos, hayan estado o no, y una sola vez
  function excursion(s,v) {
    if (!E.visita||v.ex===E.visita||!PU.acabada(E)) return; v.ex = E.visita; const n = PU.atendidos(E), t = PU.EXC.n; if (!n) return; const din = Extra.premio(s,(1+Math.min(4,PU.expuestas(E)*.12))*3*n/t), xp = n*20, bien = n>=t-2; s.cash += din; s.st.earned += din; gana(s,xp); if (bien) s.buff.xp = Math.max(s.buff.xp||0,s.t+DATA.meal.long);
    if (!on) banner(`${ic('heart')}Excursión terminada</div><div>${n} de ${t} niños atendidos. Tu parte: ${eur(din)}`,'lv'); else { dibujo().fiesta(me.x,me.z); card({i:'heart',h:n===t?'¡Una excursión perfecta!':'Los niños se vuelven al cole',p:`${n} de ${t} preguntas contestadas entre los dos.${bien?' Lo contarán en casa: doble experiencia durante un rato.':''}`,x:`<span>${ic('coin')}+${num(din)}</span><span>${ic('star')}+${xp}</span>`}); } k.keep(true);
  }
  // Premio para los dos cuando la colección llega a cada cifra
  const HITO = [3,8,15,25,40,60,90,TOTAL]; function hitos(s,v) { const n = PU.expuestas(E); let g = 0; v.hito ||= 0; while (v.hito<HITO.length&&n>=HITO[v.hito]) g = ++v.hito; if (!g) return; const din = Extra.premio(s,4+g*4); s.cash += din; s.st.earned += din; gana(s,g*200); const a = {i:'star',h:`${HITO[g-1]} razas en la granja escuela`,p:'La colección de los dos crece.',x:`<span>${ic('coin')}+${num(din)}</span><span>${ic('star')}+${g*200}</span>`}; on ? card(a) : banner(`${ic('star')}${a.h}</div><div>+${eur(din)}`,'lv'); k.keep(true); }
  const lejos = (q,x,z) => { const r = PU.caja(q); return Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1)); }, alLado = (q,x,z,m) => lejos(q,x,z)<m;
  function escuela(dt) {
    junto = null; if (!PU.hecha(E,'escuela')||me.x>-19) return; const s = S(), t = Math.floor(PU.ahora(E)); espera -= dt; let m = 9; for (const q of E.rec) if (alLado(q,me.x,me.z,1.25)) { const d = lejos(q,me.x,me.z)+Math.hypot(q.x-me.x,q.z-me.z)*.05; if (d<m) { m = d; junto = q; } }
    if (PU.va(E)>=0&&!PU.acabada(E)) for (const q of PU.niños(E)) if (q.pide&&Math.hypot(q.x-me.x,q.z-me.z)<1.2) { E.pedidos[q.pide.w] = t; decide('ped'+q.pide.w,t); dibujo().corazones(q.x,q.z); Sonido.event({k:'gold'},s); novedades(); break; }
    if (!junto||espera>0||!junto.b.length) return; const q = junto, {x,z} = q;
    if (PU.hambre(E,q)) { const n = PU.racion(E,q); espera = .9; if (PU.tengo(s,'corn')<n) { k.pop(x,z,`Faltan ${n} de maíz`,2); espera = 4; return; } const b = Math.min(n,s.barn.corn); s.barn.corn -= b; s.pack.corn -= n-b; q.com = t; decide('com'+q.id,t); if (!q.cri) { q.cri = t; decide('cri'+q.id,t); } k.pop(x,z,`−${n} de maíz`,2); Sonido.event({k:'put'},s); gana(s,12); }
    else if (PU.quiere(E,q)) { espera = .9; q.mim = t; decide('mim'+q.id,t); dibujo().corazones(x,z); Sonido.event({k:'gold'},s); gana(s,12); }
  }
  PAGE.escuela = () => {
    if (!E) return ['Granja escuela','']; const v = PU.va(E)>=0&&!PU.acabada(E), falta = PU.EXC.cada-(PU.ahora(E)-E.visita), listo = PU.puede(E), n = PU.expuestas(E), c = PU.contentos(E), sig = HITO.find(h => h>n), SL = PU.sueltos(E);
    return ['Granja escuela',`<p>${v?'La clase ya está aquí. Acércate a los niños que tengan un corazón.':`Con ${PU.EXC.min} recintos con animales comidos y mimados, toca la campana y vendrá una clase a ver la colección. Cuantas más razas, más ganáis los dos.`}</p>${v?'':`<button class="btn big" data-a="pucampana" ${listo?'':'disabled'}>${listo?'Tocar la campana':falta>0&&E.visita?`La próxima clase, en ${reloj(falta)}`:`Recintos contentos: ${c} de ${PU.EXC.min}`}</button>`}
      <div class="mast">${ic('star')}<div><b>${n} de ${TOTAL} razas</b><div class="bar"><i style="width:${n/TOTAL*100}%"></i></div><small>${sig?`Premio para los dos al llegar a ${sig}`:'Colección completa'}</small></div></div>${SL.length?`<p class="lleno">Sin recinto: ${[...new Set(SL.map(raza))].map(esc).join(', ')}. Entra en un recinto de su especie para acogerlos.</p>`:''}
      <button class="btn alt big" data-a="puordena">Ordenar el prado</button>
      <div>${E.rec.map(q => `<div class="row">${ic(ICO[q.h])}<div><b>${rotulo(q)}</b><small>${q.b.length} de ${PU.CABEN}. ${PU.contento(E,q)?'Contentos':!q.b.length?'Vacío':PU.hambre(E,q)?'Con hambre':'Quieren mimos'}</small></div></div>`).join('')||'<p>Aún no hay ningún recinto. Pulsa «Ordenar el prado», elige una especie y ponlo donde quieras.</p>'}</div>`];
  };
  A.pucampana = () => { if (!E||!PU.puede(E)) return; E.visita = Math.floor(PU.ahora(E)); decide('vis',E.visita); Sonido.event({k:'gold'},S()); close(); banner(`${ic('bell')}¡Viene la clase!</div><div>Ocho niños, y tienen muchas preguntas`,'lv'); };
  const taller = PuebloTaller({E:() => E, S, me:() => me, apunta:o => apunta(o), decide:(...a) => decide(...a), World, ic, eur, esc, ico:ICO, alSalir:() => { cerca0 = '-'; }});
  A.puordena = () => { if (!E||!PU.hecha(E,'escuela')||!on) return; close(); if (me.x>-22) Object.assign(me,{x:-23,z:12.5}); taller.abre(); };
  // Un recinto: quién vive, traer, llevarse y cómo es por dentro. Es de una especie; las razas se pueden mezclar, pero solo crían las iguales
  const rotulo = q => { const L = [...new Set(q.b.map(b => b.r))]; return !L.length ? `${DATA.breeds[q.h][0].split(' ')[0]}: vacío` : L.length===1 ? raza({h:q.h,r:L[0]}) : L.map(r => DATA.breeds[q.h][r]).join(' y '); };
  let sitio = '', seguro = ''; A.purec = id => { sitio = id||(junto?junto.id:''); seguro = ''; if (sitio) open('recinto'); };
  PAGE.recinto = () => {
    const q = E&&PU.busca(E,sitio); if (!q) return ['Recinto','']; const s = S(), L = q.b, cr = PU.cria(E,q), cabe = L.length<PU.CABEN, sitioEn = PU.cabe(s,q.h), V = PU.lleva(s).filter(o => o.h===q.h).sort((a,b) => PU.nivel(b.r)-PU.nivel(a.r)), SL = PU.sueltos(E).filter(b => b.h===q.h), par = PU.pareja(E,q);
    return [rotulo(q),`<div class="mast">${ic(ICO[q.h])}<div><b>${L.length} de ${PU.CABEN}</b><small>${!cabe?'Completo. Para que nazcan más, llévate alguno.':!L.length?'Trae el primero y ya tiene dueño.':par<0?'Con dos de la misma raza nacerán crías de esa raza.':cr===null?'Dales de comer y nacerán crías.':`Próxima cría en ${reloj(cr)}`}</small></div></div>
      <div>${L.map(b => `<div class="row"><div><b>${b.n||(b.cria?'Nacido aquí':'Fundador')}</b><small>${raza(b)}. ${PU.mayor(E,b)?'':'Aún es una cría. '}${b.cria?'':b.de===E.con.codigo?`De la granja de ${otro()}`:'De tu granja'}</small></div><button class="btn ${seguro===b.k?'rojo':'alt'}" data-a="pullevar|${b.k}" ${sitioEn&&PU.mayor(E,b)?'':'disabled'}>${seguro===b.k?'¿Seguro?':'A mi granja'}</button></div>`).join('')}</div>${L.length&&!sitioEn?'<p>Para llevarte uno, haz hueco en su recinto de tu granja.</p>':''}
      ${cabe?`<h3>Traer<small>El animal deja tu granja y se viene a vivir aquí</small></h3><div>${SL.map(b => `<div class="row">${ic(ICO[b.h])}<div><b>${raza(b)}</b><small>Está en el pueblo sin recinto</small></div>${boton('puacoge|'+b.k,'Acoger')}</div>`).join('')}${V.map(o => `<div class="row">${ic(ICO[o.h])}<div><b>${raza(o)}</b><small>Tienes ${o.n}</small></div>${boton('putraer|'+o.r,'Traer')}</div>`).join('')||(SL.length?'':`<p class="lleno">Ahora no tienes ninguno con estrella que traer. Salen criando: deja hueco en tu recinto vendiendo los corrientes. En tu granja siempre tiene que quedar uno.</p>`)}</div>`:''}
      ${[['v','Valla'],['s','Suelo'],['d','Rincón de atrás'],['e','Rincón izquierdo'],['f','Rincón derecho']].map(([c,t]) => `<h3>${t}</h3><div class="pest">${PU.ESTILO[c].map((m,j) => `<button data-a="puestilo|${c}|${j}" class="${q[c]===j?'on':''}">${m}</button>`).join('')}</div>`).join('')}<button class="btn alt big" data-a="pumover">Mover o agrandar este recinto</button>`];
  };
  A.pumover = () => { const q = PU.busca(E,sitio); if (!q) return; A.puordena(); taller.toma('rec',q); };
  A.putraer = r => { const q = PU.busca(E,sitio), s = S(); if (!q||q.b.length>=PU.CABEN) return show(); const b = PU.saca(s,q.h,+r); if (!b) return show(); const {k:c,o,...v} = b, antes = PU.pareja(E,q); delete idos[c]; v.c = q.id; v.de = yoCod; v.t = Math.floor(PU.ahora(E)); apunta({que:'b'+c,valor:v,o}); if (antes<0&&PU.pareja(E,q)>=0) { q.cri = v.t; decide('cri'+q.id,v.t); } dibujo().corazones(q.x,q.z); Sonido.event({k:'gold'},s); novedades(); show(); };
  A.puacoge = c => { const q = PU.busca(E,sitio), b = E.bichos.find(b => b.k===c); if (q&&b&&b.h===q.h&&q.b.length<PU.CABEN) { const {k:_,...v} = b; apunta({que:'b'+c,valor:{...v,c:q.id}}); } show(); };
  A.puestilo = (c,j) => { const q = PU.busca(E,sitio); if (q&&q[c]!==+j) apunta({que:'rec'+q.id,valor:{...PU.plano(q),[c]:+j}}); show(); };
  A.pullevar = c => { const s = S(), b = E.bichos.find(b => b.k===c); if (!b||!PU.cabe(s,b.h)) return show(); if (seguro!==c) { seguro = c; return show(); } seguro = ''; const q = PU.busca(E,b.c), t = Math.floor(PU.ahora(E)); if (q) { q.cri = t; decide('cri'+q.id,t); } const viejo = E.sale[c]; if (viejo&&-viejo/1000<PU.ahora(E)-600) decide('s'+c,null); apunta({k:c,v:-Math.floor(PU.ahora(E)*1000+Math.random()*9),b:{h:b.h,r:b.r,n:b.n},g:1}); banner(`${raza(b)} va camino de tu granja`); show(); };

  // ---- Fichas ----
  async function trae() { const [a,b] = await Promise.all([Amigos.pide(),Amigos.pide('pueblos')]); amigos = a; lista = b.mal ? {mal:b.mal} : Array.isArray(b.r) ? b.r : []; }
  PAGE.pueblo = () => {
    const t = PU.NOMBRE, intro = `<p>Un pueblo abandonado, a un paseo de aquí. Lo levantáis entre dos con lo que dan vuestras granjas.</p>`, W = 'El pueblo se juega con otra persona, en la web y con la sesión iniciada.'; if (!k.Save.web) return [t,`${intro}<p>${W}</p>${k.WEB?`<a class="btn big" href="${k.WEB}" target="_blank" rel="noopener">Abrir la web</a>`:''}`];
    if (!amigos) return [t,intro+'<p role="status">Preguntando por el camino…</p>']; if (amigos.usuario===null) return [t,`${intro}<p>${W}</p>${A.login?'<button class="btn big" data-a="login">Iniciar sesión</button>':''}`]; const mal = aviso||amigos.mal||lista.mal; if (amigos.mal||lista.mal) return [t,`<p role="status">${esc(mal)}</p><button class="btn alt big" data-a="pucartel">Probar otra vez</button>`];
    const L = (amigos.amigos||[]).filter(a => a.aceptada); if (!L.length) return [t,`${intro}<p>Primero añade como amigo a quien quieras que lo levante contigo.</p><button class="btn big" data-a="amigos">Jugar con amigos</button>`]; const señorial = S().casa.f>=5;
    return [t,`${intro}${aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:''}<div>${L.map(a => { const p = lista.find(p => p.codigo===a.codigo); return `<div class="row">${ic('house')}<div><b>Con ${esc(a.nombre)}</b><small>${p?`${num(p.hechas)} de ${PU.FASES.length} obras terminadas`:señorial?'Aún está en ruinas. Podéis empezar hoy':'Se abre cuando uno de los dos tenga la casa señorial'}</small></div>${p||señorial?`<button class="btn" data-a="puir|${esc(a.codigo)}">${p?'Ir':'Empezar'}</button>`:''}</div>`; }).join('')}</div>`];
  };
  A.pucartel = async () => { aviso = ''; open('pueblo'); if (!k.Save.web) return; amigos = null; show(); await trae(); if (k.sheet()==='pueblo') show(); };
  A.puir = async c => {
    if (entrando||on) return; entrando = true; aviso = ''; try { let p = lista.find(p => p.codigo===c), id = p&&p.id; if (!id) { const r = await Amigos.pide('pueblofundar',{codigo:c}); if (r.mal) { aviso = r.mal; return show(); } id = r.r; }
      const r = await Amigos.pide('pueblover',{id,yo:null}), n = r.mal ? null : PU.lee(r.r); if (!n) { aviso = r.mal||'Ahora mismo no se puede entrar.'; return show(); } if (E&&E.id!==n.id) { llegan = {}; hechos = []; } if (amigos.yo) yoCod = amigos.yo.codigo||''; E = n; close(); me = {...PU.ENTRADA,a:Math.PI,v:0}; k.keep(true);
      await k.wipe('house',PU.NOMBRE,'De camino',() => { dibujo(); modo(true); nace = 1; sondeo = 0; }); novedades(); const v = PU.mio(S()).visto[E.id]; if (!v.hola) { v.hola = 1; card({i:'house',h:PU.NOMBRE,p:'Aquí no vive nadie desde hace once años. Queda un tablón, muchas zarzas y dos casas que se pueden salvar. Empezad por ahí.'}); } } finally { entrando = false; }
  };
  function salir() { if (!on) return; close(); k.wipe('hen','Tu granja','De vuelta',() => { modo(false); S().p.x = CARTEL.x; S().p.z = CARTEL.z+1.5; k.keep(true); }); }
  A.pusalir = salir; A.pusaluda = () => { saludo = PU.ahora(E); sondeo = Math.min(sondeo,.2); }; A.pumeta = () => { if (!PU.mision(E)) open('obra'); };
  const boton = (a,t,no) => `<button class="btn" data-a="${a}" ${no||pidiendo?'disabled':''}>${t}</button>`;
  PAGE.obra = () => {
    if (!E) return ['Obras','<p>Un momento…</p>']; const s = S(), m = PU.enMarcha(E), w = PU.esperando(E), f = PU.juntando(E), h = PU.hechas(E); let o = aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:'';
    if (m) { const F = PU.FASES[m.n-1], r = m.acaba-PU.ahora(E); o += `<div class="mast obra">${ic('hammer')}<div><b>${F.n}: en obras</b><div class="bar"><i style="width:${Math.round(Math.min(1,Math.max(0,1-r/(m.acaba-m.empieza)))*100)}%"></i></div><small>Faltan ${reloj(r)}. ${m.ayudas<8?`Llevad tablas del montón: quedan ${8-m.ayudas} y cada una resta ${reloj(m.dura/24)}.`:'Ya no se puede ir más deprisa.'}</small></div></div>`; }
    if (w) o += `<p>${PU.FASES[w.n-1].n}: todo entregado. Empieza sola cuando acabe la de ahora.</p>`;
    if (f) { const F = PU.FASES[f.n-1], L = PU.falta(f), H = PU.hucha(f), dos = L.some(q => q.mia); o += `<h3>${F.n}<small>${F.d}</small></h3><div>${L.map(q => { const t = PU.tengo(s,q.g), n = Math.min(t,q.falta); return `<div class="row">${ic(q.g)}<div><b>${q.hay} de ${q.n}${q.mia?', tu parte':''}</b><small>${q.mia?`${otro()}: ${q.b} de ${q.n}`:`Tú ${q.a}, ${otro()} ${q.b}`}</small><div class="bar"><i style="width:${Math.min(100,q.hay/q.n*100)}%"></i></div></div>${q.falta?boton('pudar|'+q.g,n?`Dejar ${n}`:'No tienes',!n):'<small class="top">Listo</small>'}</div>`; }).join('')}
      <div class="row">${ic('coin')}<div><b>${num(H.hay)} de ${eur(H.n)}</b><small>Tú ${num(f.eur_mio)}, ${otro()} ${num(f.eur_suyo)}</small><div class="bar"><i style="width:${Math.min(100,H.hay/Math.max(1,H.n)*100)}%"></i></div></div>${H.falta?'':'<small class="top">Listo</small>'}</div></div>${H.falta?`<div class="seg">${[[Math.ceil(F.precio/10),''],[Math.ceil(F.precio/2),''],[H.falta,'Todo']].filter(([n],i) => i===2||n<H.falta).map(([n,t]) => `<button data-a="pueur|${n}" ${s.cash>=n&&!pidiendo?'':'disabled'}>${t||eur(n)}</button>`).join('')}</div>`:''}${L.some(q => q.falta&&PU.tengo(s,q.g))?`<button class="btn big" data-a="pudartodo" ${pidiendo?'disabled':''}>Dejar todo lo que tengo de esto</button>`:''}<p>Sale de tu granero y de tu mochila. ${dos?'De cada cosa marcada como «tu parte» tenéis que poner los dos.':'Lo podéis ir dejando poco a poco, entre los dos.'}</p>`; }
    else if (h>=PU.FASES.length) o += `<p>El capítulo 1 está terminado. El siguiente es el horno.</p>`; else if (!m&&!w) o += '<p role="status">Preparando la obra siguiente…</p>';
    return ['Tablón de obras',`${o}<h3>Capítulo 1: ${PU.CAPITULOS[1].n}<small>${PU.CAPITULOS[1].ventaja}, al terminarlo</small></h3><div>${PU.FASES.map((F,i) => { const e = PU.estado(E,i+1); return `<div class="row"><div><b>${F.n}</b><small>${{hecha:'Terminada',marcha:'En obras',espera:'Esperando turno',junta:'Llevando materiales',nada:'Más adelante'}[e]}</small></div>${e==='hecha'?ic('star'):''}</div>`; }).join('')}</div><h3>Vecinos<small>${PU.vecinos(E).length?'':'Todavía ninguno'}</small></h3><div>${PU.VEC.map(v => PU.vive(E,v.id) ? `<div class="row">${ic('heart')}<div><b>${v.n}</b><small>${v.edad}</small></div></div>` : '').join('')}</div>`];
  };
  A.pudar = g => { const q = PU.falta(PU.juntando(E)||{pide:{},cada:{}}).find(q => q.g===g); if (q) entrega({[g]:q.falta},0); }; A.pueur = n => entrega({},+n); A.pudartodo = () => { const f = PU.juntando(E); if (f) entrega(Object.fromEntries(PU.falta(f).map(q => [q.g,q.falta])),0); };

  // ---- Misiones y ayudar ----
  const gente = () => { const t = PU.ahora(E), L = []; for (const v of PU.vecinos(E)) { const s = llegan[v.id], q = s&&PU.llegada(v,Math.max(0,t-s-1)); if (q) L.push({...q,id:v.id,maleta:1,v}); else { delete llegan[v.id]; const r = PU.rutina(v,t); L.push({...r,id:v.id,v,saluda:!r.go&&Math.hypot(r.x-me.x,r.z-me.z)<3.2}); } } return L; };
  let G = [], M = null, ptos = [];
  function mision() {
    M = PU.mision(E); const c = M ? M.v.id+M.i : ''; if (c!==pasoK) { pasoK = c; hechos = []; } if (!M) { ptos = []; return; } const p = M.p; if (p.t==='habla') { const q = G.find(q => q.id===p.con); ptos = q ? [[q.x,q.z]] : []; } else ptos = (p.t==='busca'?p.puntos:[[p.x,p.z]]).filter((_,i) => !hechos.includes(i));
    const todos = p.t==='busca' ? p.puntos : ptos, i = todos.findIndex((q,i) => !hechos.includes(i)&&Math.hypot(q[0]-me.x,q[1]-me.z)<(p.t==='habla'?1.7:1.15)); if (i<0) return; hechos.push(i); dibujo().corazones(todos[i][0],todos[i][1]); Sonido.event({k:'gold'},S());
    if (p.t==='busca'&&hechos.length<p.puntos.length) return; const v = M.v, n = M.i+1; E.datos[v.id] = n; Amigos.pide('pueblodecidir',{id:E.id,que:v.id,valor:n}); if (n<v.pasos.length) card({i:p.i,h:p.di.h,p:p.di.p}); else novedades();
  }
  function ayuda() {
    const f = PU.enMarcha(E); if (!f) { tabla = 0; return; } const q = PU.SITIO[PU.FASES[f.n-1].k].ahi; if (!tabla&&f.ayudas<8&&Math.hypot(PU.MONTON.x-me.x,PU.MONTON.z-me.z)<.95) tabla = 1; else if (tabla&&Math.hypot(q.x-me.x,q.z-me.z)<1.05) { tabla = 0; k.pop(q.x,q.z,`−${reloj(f.dura/24)}`,2.2); Sonido.event({k:'put'},S()); f.ayudas++; const id = E.id; Amigos.pide('puebloayudar',{id,n:f.n}).then(r => { if (!r.mal&&E&&E.id===id) toma(r.r); }); }
  }
  // Tablón y salida: se abren al pisar su círculo, una vez, hasta que te apartas
  function sitios() { if (taller.ed) return; const c = [...(PU.hecha(E,'escuela')?[['escuela',PU.CAMPANA]]:[]),['obra',PU.TABLON],['salir',PU.SALIDA]].find(([,q]) => Math.hypot(q.x-me.x,q.z-me.z)<.8), n = c?c[0]:''; if (n===dentro) return; dentro = n; if (n==='obra'||n==='escuela') open(n); else if (n==='salir') salir(); }

  // Las vallas del prado no cierran el paso: se saltan
  function salto(dt) { if (me.salta>0) { me.salta -= dt/.34; return; } if (me.x>-21||me.v<.05||!E.capa.val.length) return; const x = PU.PRADO.x-.5-me.x, z = me.z-PU.PRADO.z0-.5, i = Math.round(x), j = Math.round(z), v = (a,b) => PU.pintado(E,'val',a,b), u = me.x+Math.sin(me.a)*.5, w = me.z+Math.cos(me.a)*.5, X = PU.PRADO.x-.5-u, Z = w-PU.PRADO.z0-.5, I = Math.floor(X), J = Math.floor(Z); if (v(i,j)&&Math.hypot(x-i,z-j)<.45||v(I,Math.round(Z))&&v(I+1,Math.round(Z))&&Math.abs(Z-Math.round(Z))<.25||v(Math.round(X),J)&&v(Math.round(X),J+1)&&Math.abs(X-Math.round(X))<.25) me.salta = 1; }

  // ---- En cada imagen ----
  function frame(dt,pausa,x,z) {
    const s = S(); if (nace) { nace = 0; World.snap(); } taller.frame(dt); const ord = !!taller.ed; if (!pausa) { if (ord) me.v = 0; else { PU.anda(me,dt,x,z,k.vel(s),PU.muros(E,me)); salto(dt); } Sim.step(s,dt,0,0); s.ev = s.ev.filter(e => ['level','goal'].includes(e.k)||e.k==='amanece'); k.events(); } else { me.v = 0; for (const c in llegan) llegan[c] += dt; } G = gente(); if (!pausa) { mision(); ayuda(); if (!ord) escuela(dt); sitios(); const j = junto?junto.id+junto.h:''; if (j!==cerca0) { cerca0 = j; const b = barra.firstChild; b.dataset.a = j?'purec':'open|obra'; b.innerHTML = j?`${ic(ICO[junto.h])}Recinto`:`${ic('hammer')}Obras`; } const pr = $('#pord'), ve = me.x<-19&&PU.hecha(E,'escuela'); if (pr.hidden===ve) { pr.hidden = !ve; barra.classList.toggle('cuatro',ve); } }
    if ((sondeo -= dt)<=0) { sondeo = E.otro?3:5; novedades(); if (!taller.ocupado) mira(); } const f = PU.enMarcha(E), obj = tabla&&f ? PU.SITIO[PU.FASES[f.n-1].k].ahi : ptos.length ? (([a,b]) => ({x:a,z:b}))([...ptos].sort((a,b) => Math.hypot(a[0]-me.x,a[1]-me.z)-Math.hypot(b[0]-me.x,b[1]-me.z))[0]) : null, pt = PU.paso(E,'tomas');
    dibujo().draw(dt,E,me,{S:s,meta:obj,tabla,saluda:PU.ahora(E)-saludo<3,gente:G,busca:ptos,ico:M&&M.p.i,hechos,luces:pt>=2?3:pt===1?2:0,ed:taller.ed}); texto(f);
  }
  function texto(f) { let i,t,n = ''; const j = PU.juntando(E); if (PU.va(E)>=0&&!PU.acabada(E)) { i = 'heart'; t = `Niños atendidos: ${PU.atendidos(E)} de ${PU.EXC.n}`; n = reloj(PU.EXC.dura-PU.va(E)); } else if (M) { i = M.p.i; t = M.p.txt; if (M.p.t==='busca') n = `${hechos.length}/${M.p.puntos.length}`; } else if (j) { i = 'hammer'; t = PU.FASES[j.n-1].n; n = Math.floor(PU.avance(j)*100)+' %'; } else if (f) { i = 'hammer'; t = PU.FASES[f.n-1].n+', en obras'; n = reloj(f.acaba-PU.ahora(E)); } else { i = 'star'; t = PU.hechas(E)>=PU.FASES.length?'Capítulo 1 terminado':'Preparando la obra'; } const h = `${ic(i)}<b>${t}</b><em>${n}</em>`; if (meta._h!==h) { meta._h = h; meta.innerHTML = h; } }
  function labels() {
    if (taller.ed) return;
    pin('pt',PU.TABLON.x,2.75,PU.TABLON.z-1,'Tablón de obras'); pin('ps',PU.SALIDA.x,.1,PU.SALIDA.z+.7,'A la granja'); const f = PU.enMarcha(E); if (f) { const F = PU.FASES[f.n-1], q = PU.SITIO[F.k]; pin('po',q.x,3.3,q.z+.6,`<small>${F.n}</small><div>${ic('hammer')}${reloj(f.acaba-PU.ahora(E))}</div>`,'col'); if (f.ayudas<8&&!tabla) pin('pm',PU.MONTON.x,2.3,PU.MONTON.z-1,'Coge una tabla'); if (tabla) pin('pd',q.ahi.x,.2,q.ahi.z+.8,'Déjala aquí'); }
    if (PU.hecha(E,'escuela')) { const v = PU.va(E)>=0&&!PU.acabada(E); pin('pc',PU.CAMPANA.x,2.5,PU.CAMPANA.z-.9,PU.puede(E)?'Toca la campana':'Granja escuela'); for (const q of E.rec) { if (!alLado(q,me.x,me.z,2.4)) continue; const h = q.b.length&&PU.hambre(E,q), m = q.b.length&&PU.quiere(E,q); pin('pr'+q.id,q.x,.55,PU.caja(q).z1+.2,`${h?ic('corn'):m?ic('heart'):''}${rotulo(q)}`,h||m?'':'vec'); }
      if (v) for (const q of PU.niños(E)) if (q.pide&&Math.hypot(q.x-me.x,q.z-me.z)<3) pin('pn'+q.i,q.x,2.15,q.z,q.pide.txt,'vec charla'); }
    const t = PU.ahora(E); for (const v of G) { const d = Math.hypot(v.x-me.x,v.z-me.z); if (d<6) pin('pv'+v.id,v.x,2.3,v.z,d<2.2&&!v.go?esc(PU.frase(v.v,t)):v.v.n,'vec'+(d<2.2&&!v.go?' charla':'')); } if (E.otro) { const o = dibujo().otro; pin('pa',o.x,2.45,o.z,otro(),'vec'); }
  }
  // En la finca: el cartel, y cada dos minutos se pregunta si hay obras acabadas
  let vig = 9; function finca(dt) {
    const s = S(), ver = s.made&&!s.visita&&!s.room&&s.casa.f>0; dibujo().enFinca(!!ver,CARTEL); const c = ver&&Math.hypot(s.p.x-CARTEL.x,s.p.z-CARTEL.z)<.7; if (c&&dentro!=='cartel'&&k.libre()) { dentro = 'cartel'; A.pucartel(); } else if (!c) dentro = '';
    if (k.Save.web&&s.made&&!s.visita&&(vig -= dt)<=0) { vig = 120; Amigos.pide('pueblos').then(async r => { if (on||r.mal||!Array.isArray(r.r)||!r.r[0]) return; const q = await Amigos.pide('pueblover',{id:(r.r.find(p => E&&p.id===E.id)||r.r[0]).id,yo:null}); if (!on&&!q.mal) { toma(q.r); pendientes(); } }); }
  }
  return {get on() { return on; }, frame, labels, finca, cartel:() => { const s = S(); if (!s.room&&s.casa.f>0) pin('pue',CARTEL.x,1.95,CARTEL.z-1,PU.NOMBRE); }, taller, prueba:{taller, get E() { return E; }, toma, crias, get junto() { return junto; }, get me() { return me; }, mira}};
};
