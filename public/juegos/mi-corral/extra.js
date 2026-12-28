// Mi corral v2: sorpresas y vecinos con historia. Reglas sin pantalla, se carga después de sim.js.
// Sim.wake y Sim.step llaman a Extra.wake y Extra.step. Todo su estado va en S.v2.
// Lo que se ve sale de actors(S) y lo dibuja extradib.js; lo que se dice va en S.ev con k:'v2' y lo cuenta extraui.js.
const Extra = (() => {
  let R = Math.random; const hyp = Math.hypot, near = (a,b,r) => (a.x-b.x)**2+(a.z-b.z)**2 < r*r, pick = L => L[Math.floor(R()*L.length)], clamp = (v,a,b) => v<a?a:v>b?b:v;

  const DATOS = {
    cada:2, feria:7, desde:'amigo', // una sorpresa cada 2 días del juego, feria cada 7, y ninguna hasta cumplir esa misión
    dura:{tormenta:75, zorro:40, vendedor:170}, robo:5,
    adornos:{farol:'Farolillo', veleta:'Veleta', enano:'Enanito', fuente:'Fuente', banco:'Banco pintado', molinillo:'Molinillo', espanta:'Espantapájaros', bebedero:'Bebedero de pájaros'},
    // Temas de la feria. El animal que se presenta tiene que ser tuyo
    feriaT:{hen:'La gallina con más garbo', sheep:'La oveja más lanuda', pig:'El cerdo con mejor planta', goat:'La cabra más lista', cow:'La vaca más guapa', quail:'La codorniz más fina', iber:'El ibérico de más postín', perdiz:'La perdiz más elegante', pavo:'El pavo con mejor cola', ox:'El buey más forzudo'},
    jurado:{win:['Damos el primer premio por unanimidad. Y porque nos ha mirado.','Primer premio. El jurado se ha emocionado un poco.'], ok:['Segundo premio. El primero traía lazo.','Segundo premio, por muy poquito.'], bad:['Tercero. Se ha dormido en la pasarela.','Tercero. El jurado valora mucho que haya venido.']},
  };

  // Historias. corazones: los que hacen falta con ese vecino. tipo:
  //   llevar: darle cosas (pide), en una o varias veces. repartir: ir a ver a otros vecinos. buscar: mirar en varios montones
  const HIST = {
    Carmen:{frase:'La que se entera de todo', premio:'Carmen te deja una tortilla en la puerta cada mañana',
      pasos:[
        {corazones:1, tipo:'llevar', pide:{egg:10}, t:'Llévale 10 huevos a Carmen', di:['Llevo 20 años perdiendo el concurso de tortilla contra mi hermana.','Este año no. Este año voy a hacer pruebas. ¿Me traes 10 huevos?'], fin:['Con esto hago dos tortillas. O una enorme. Ya veremos.']},
        {corazones:2, tipo:'repartir', a:['Paco','Lola','Julián'], t:'Reparte la tortilla de Carmen', di:['Tengo tres tortillas distintas y nadie me dice la verdad.','Llévaselas a Paco, a Lola y a Julián, y me cuentas qué cara ponen.'], dicen:{Paco:'Le falta sal. Y a la vida también.', Lola:'¡Buenísima! ¿Era una tortilla? Creía que era un bizcocho.', 'Julián':'¿Puedo repetir? ¿Y otra vez? ¿Y otra?'}, fin:['Más sal, que parezca tortilla y mucha cantidad. Apuntado.']},
        {corazones:3, tipo:'llevar', pide:{egg:20}, t:'Llévale 20 huevos para el concurso', di:['El concurso es ya. Necesito 20 huevos de los buenos.','Que no se entere mi hermana.'], fin:['¡He ganado! Y me he enterado de que mi hermana también te compra los huevos a ti.','Hemos decidido no hablar del tema. Toma, desde mañana tienes tortilla.']},
      ]},
    Paco:{frase:'El gruñón con buen corazón', premio:'La noria del pueblo vuelve a girar y el maíz crece antes',
      pasos:[
        {corazones:1, tipo:'llevar', pide:{corn:15}, t:'Llévale 15 mazorcas a Paco', di:['¿Qué miras? Sí, yo cuidaba la noria del pueblo. Lleva años parada. Me da igual.','Si te sobran 15 mazorcas, no las quiero.'], fin:['He dicho que no las quería.','Déjalas ahí. Y vete. Gracias. Vete.']},
        {corazones:2, tipo:'buscar', n:3, t:'Busca la pieza de la noria', di:['A la noria le falta una pieza. La enterró un perro hace diez años. No era mío.','Hay tres montones de tierra por tu finca. Yo no he dicho nada.'], nada:['Una bota vieja.','Un hueso con muy buena pinta. Para el perro.'], fin:['Es esta. Diez años buscándola y estaba en tu finca.','No estoy contento. Es mi cara.']},
        {corazones:3, tipo:'llevar', pide:{wool:4,corn:10}, t:'Llévale 4 ovillos y 10 mazorcas', di:['Necesito 4 ovillos para la cuerda de la noria.','Y 10 mazorcas. Esas son para mí.'], fin:['Gira. Mira cómo gira.','No estoy llorando. Se me ha metido un poco de noria en el ojo.']},
      ]},
  };
  const gana = {llevar:p => Object.entries(p.pide).reduce((t,[g,n]) => t+n*DATA.goods[g].p*2.2,0), repartir:() => 0, buscar:() => 0};

  const fresh = () => ({v:1, dia:0, prox:0, ult:'', ev:null, feria:null, cintas:{}, adornos:{}, hist:{}, cap:null, visita:0, vista:{}, tot:{}, puestos:[]});
  // Lo que estaba a medias en la pantalla no se guarda; los capítulos, sí
  const vale = k => Object.hasOwn(DATOS.adornos,k)||typeof Decora!=='undefined'&&Decora.vale(k), nombre = k => DATOS.adornos[k]||Decora.nombre(k); // los del vendedor y los que se compran
  function wake(S) { if (typeof Decora!=='undefined') Decora.wake(S); const f = fresh(); S.v2 = {...f,...S.v2}; const v = S.v2; v.ev = null; v.arco = 0; v.puestos = (Array.isArray(v.puestos)?v.puestos:[]).filter(o => o&&vale(o.k)&&Number.isFinite(o.x+o.z)&&Math.abs(o.x)<60&&Math.abs(o.z)<90).slice(0,120); { const c = {}, h = {}; for (const k in v.cintas) if (Object.hasOwn(DATOS.feriaT,k)&&[1,2,3].includes(v.cintas[k])) c[k] = v.cintas[k]; for (const k in v.hist) if (Object.hasOwn(HIST,k)) h[k] = clamp(v.hist[k]|0,0,3); v.cintas = c; v.hist = h; } if (v.feria&&!Object.hasOwn(DATOS.feriaT,v.feria.h)) v.feria = null; if (v.hoy&&!['tormenta','zorro','vendedor','feria'].includes(v.hoy.k)) v.hoy = null; if (v.cap&&(!HIST[v.cap.who]||!HIST[v.cap.who].pasos[v.cap.i])) v.cap = null; if (v.cap&&v.cap.ok===2) v.cap = null; if (v.cap) { v.cap.pj = null; v.cap.otros = null; } return S; }

  const ev = (S,id,o={}) => S.ev.push({k:'v2', id, ...o}), cuenta = (S,k) => { S.v2.tot[k] = (S.v2.tot[k]||0)+1; };
  // Premio acorde con lo avanzada que va la granja
  const premio = (S,k=1) => Math.round((20+2.5*Math.sqrt(S.st.earned))*k/5)*5, cobra = (S,n) => { S.cash += n; S.st.earned += n; };
  const activa = S => S.seen.includes(DATOS.desde), dias = S => S.seen.includes('siesta');

  // ---- Sitios ----
  // Detrás de un edificio alto no se vería a quien llega: la cámara mira desde el sur
  const tapado = (S,p) => [{x0:-10.4,x1:-3.2,z0:10.4,m:S.tool.estante>3?1.7:0}, ...['obrador',...FABS].filter(k => Place.built(S,k)).map(k => Place.rect(S.map,k))].some(r => p.x>r.x0-.8&&p.x<r.x1+.8&&p.z<r.z0&&p.z>r.z0-5-(r.m||0));
  // Un hueco libre al que se pueda llegar, a más de min y menos de max del jugador
  function hueco(S,{min=2,max=9,r=.9,lejos=[]}={}) {
    for (let i=0;i<70;i++) { const a = R()*6.283, d = min+R()*(max-min), p = {x:S.p.x+Math.cos(a)*d, z:S.p.z+Math.sin(a)*d}; if (Place.free(S,p.x,p.z,r)&&(i>=45||!tapado(S,p))&&!lejos.some(q => near(p,q,2.2))&&Sim.team.route(S,S.p,p)) return p; } return null;
  }
  // Andar por un camino ya calculado. Devuelve true al llegar
  function anda(o,dt,v) { o.go = 0; if (!o.path||!o.path.length) return true; const q = o.path[0], dx = q.x-o.x, dz = q.z-o.z, d = hyp(dx,dz); if (d<.12) { o.path.shift(); return !o.path.length; } const s = Math.min(d,v*dt); o.x += dx/d*s; o.z += dz/d*s; o.a = Math.atan2(dx,dz); o.go = 1; return false; }
  // Entra andando desde el borde más cercano al que haya camino
  function llega(S,p) {
    const L = []; for (let z=-4;z<Place.depth(S);z+=2) for (const x of [-13.9,14,28.8]) if (Place.free(S,x,z,.3,0)) L.push({x,z}); L.sort((a,b) => hyp(a.x-p.x,a.z-p.z)-hyp(b.x-p.x,b.z-p.z));
    for (const q of L.slice(0,8)) { const r = Sim.team.route(S,q,p); if (r&&r.length) return {x:q.x, z:q.z, a:0, go:1, path:r.map(c => ({x:c.x,z:c.z})), casa:q}; } return {x:p.x, z:p.z, a:0, go:0, path:[], casa:p};
  }
  const vuelve = (S,o) => { const r = Sim.team.route(S,o,o.casa); o.path = r ? r.map(c => ({x:c.x,z:c.z})) : []; o.fuera = 1; };

  // ---- Sorpresas ----
  const presentable = (h,o) => (h==='hen' ? o.age : o.g??1)>=1&&!o.old&&!o.free, animales = S => ['hen','sheep',...HERDS].filter(h => Sim.has1(S,h)&&Sim.folkOf(S,h).some(o => presentable(h,o)));
  const puede = {tormenta:S => S.pen&&S.sheep.length>1, zorro:S => S.hens.length>3, vendedor:() => true};
  // Decide al empezar cada día. La del zorro espera al anochecer
  function manana(S) {
    const v = S.v2; v.dia = S.dia; if (!activa(S)||!dias(S)) return;
    if (v.hist.Carmen>=3) { S.buff.xp = Math.max(S.buff.xp||0,S.t+DATA.meal.long); ev(S,'tortilla'); }
    if (!v.feriaD) v.feriaD = S.dia+DATOS.feria; if (!v.prox) v.prox = S.dia+1;
    if (v.feria&&!candidatos(S,v.feria.h).length) v.feria = null; // si ya no te queda ninguno, no se celebra
    if (!v.feria&&S.dia>=v.feriaD-1) { const L = animales(S); if (L.length) { const h = pick(L.filter(h => h!==v.ultF).length?L.filter(h => h!==v.ultF):L); v.ultF = h; v.feria = {h, dia:S.dia+1, mimos:S.st.pets}; v.feriaD = S.dia+1+DATOS.feria; ev(S,'feria_aviso',{h, tema:DATOS.feriaT[h]}); } }
    if (v.feria&&S.dia>=v.feria.dia) { if (!v.ev) v.hoy = {k:'feria', at:20}; return; }
    if (S.dia>=v.prox&&!v.feria) { let L = Object.keys(puede).filter(k => puede[k](S)); if (L.length>1) L = L.filter(k => k!==v.ult); const k = pick(L); v.ult = k; v.prox = S.dia+DATOS.cada; v.hoy = {k, at:k==='zorro'?DATA.day.len-55:50+R()*140}; }
  }
  function empieza(S,k) {
    const v = S.v2, e = {k, t:0};
    if (k==='tormenta') { e.mal = S.sheep.map(() => 1); e.perro = 6; }
    if (k==='zorro') { const p = hueco(S,{min:5,max:11,r:.5}); if (!p) return false; Object.assign(e,llega(S,p),{fase:'viene'}); }
    if (k==='vendedor'||k==='feria') { const p = hueco(S,{r:1.2}); if (!p) return false; Object.assign(e,llega(S,p)); if (k==='vendedor') e.of = ofertas(S); else e.h = v.feria.h; }
    v.ev = e; cuenta(S,k); ev(S,k,{x:e.x, z:e.z}); return true;
  }
  function acaba(S) { S.v2.ev = null; }

  function ofertas(S) {
    const v = S.v2, L = [], faltan = Object.keys(DATOS.adornos).filter(a => !v.adornos[a]&&!v.puestos.some(o => o.k===a)), a = pick(faltan.length?faltan:Object.keys(DATOS.adornos)); const p = premio(S);
    const cambio = Sim.KINDS.filter(g => Sim.sells(S,g)&&!DATA.goods[g].gour&&g!=='gmilk'), g = pick(cambio); // unas veces pide dinero y otras un cambio
    L.push({k:'adorno', id:a, n:DATOS.adornos[a], ...(R()<.5 ? {dar:{g, n:clamp(Math.round(p*2/DATA.goods[g].p),1,Math.min(20,Sim.cap(S)))}} : {c:p*2})});
    L.push({k:'saco', n:'Saco de maíz para el granero', cuanto:20, c:Math.max(20,Math.round(p*.3/5)*5)});
    const raza = animales(S).filter(h => h!=='hen'&&Sim.folkOf(S,h).length<Sim.penCap(S,h)), h = pick(raza), nv = R()<.03 ? 3 : R()<.25 ? 2 : 1, rz = h ? pick(DATA.breeds[h].map((_,r) => r).filter(r => Sim.tier(r)===nv)) : 0; L.push(h ? {k:'cria', h, r:rz, n:`${DATA.breeds[h][rz]} ${'★'.repeat(nv)} (cría)`, c:p*[0,5,12,60][nv]} : {k:'empuje', n:'Empanada de viaje', c:Math.max(15,Math.round(p*.4/5)*5)});
    return L;
  }
  // Solo una compra por visita
  function compra(S,i) {
    const v = S.v2, e = v.ev, o = e&&e.k==='vendedor'&&!e.hecho&&e.of[i]; if (!o) return false; if (o.dar ? S.pack[o.dar.g]<o.dar.n : S.cash<o.c) return false;
    if (o.k==='cria') { const L = o.h==='sheep'?S.sheep:S.herd[o.h].a; if (L.length>=Sim.penCap(S,o.h)||!L.length) return false; const b = L.find(q => !q.free)||L[0]; const n = {x:b.x, z:b.z, a:b.a, tx:null, tz:null, w:1, k:0, pet:1, g:0, r:o.r}; if (o.h==='sheep') n.wool = 0; else n.m = 0; L.push(n); if (!S.found.includes(o.h+o.r)) S.found.push(o.h+o.r); Sim.sexar(S,o.h); }
    if (o.k==='saco') { if (S.barn.corn>=Sim.barnCap(S)) return false; S.barn.corn = Math.min(Sim.barnCap(S),S.barn.corn+o.cuanto); }
    if (o.dar) S.pack[o.dar.g] -= o.dar.n; else S.cash -= o.c;
    if (o.k==='adorno') v.adornos[o.id] = (v.adornos[o.id]||0)+1; if (o.k==='empuje') S.buff.speed = Math.max(S.buff.speed||0,S.t+DATA.nap.long);
    e.hecho = 1; e.t = Math.max(e.t,DATOS.dura.vendedor-6); ev(S,'comprado',{o, x:e.x, z:e.z}); return true;
  }

  // Poner un adorno de los guardados (n<0), mover el que ya está o guardarlo
  function pon(S,k,x,z,n=-1) { const v = S.v2, o = v.puestos[n]; if (n<0 ? !(v.adornos[k]>0) : !o) return false; if (Place.adorno(S,x,z,n)) return false; if (o) { o.x = x; o.z = z; } else { v.adornos[k]--; v.puestos.push({k,x,z}); } suelta(S); S.ev.push({k:'puesto', id:'adorno', x, z}); return true; }
  function quita(S,n) { const v = S.v2, o = v.puestos[n]; if (!o) return false; v.puestos.splice(n,1); v.adornos[o.k] = (v.adornos[o.k]||0)+1; suelta(S); return true; }
  const suelta = S => { for (const w of S.staff) { w.act = null; w.job = null; w.path = []; w.wait = .3; } };
  // Feria: puntos de raza, nivel del animal y mimos dados desde el aviso
  const candidatos = (S,h) => Sim.folkOf(S,h).filter(o => presentable(h,o)).sort((a,b) => Sim.rank(h,b)-Sim.rank(h,a));
  const mimosF = S => S.v2.feria ? clamp(S.st.pets-S.v2.feria.mimos,0,10) : 0;
  const puntos = (S,h,o) => 20+Math.min(2,Sim.tier(Sim.rank(h,o)))*20+Sim.mast(S,h)*3+mimosF(S)*3;
  function presenta(S,i) {
    const v = S.v2, e = v.ev; if (!e||e.k!=='feria'||e.hecho) return null; const o = candidatos(S,e.h)[i]; if (!o) return null;
    const mio = puntos(S,e.h,o), n = v.ganadas||0, r1 = Math.min(95,34+n*8)+R()*14, r2 = r1-8-R()*10, puesto = mio>=r1?1:mio>=r2?2:3, din = premio(S,[0,3,1.5,.6][puesto]);
    v.ganadas = n+(puesto===1?1:0); if (puesto<(v.cintas[e.h]||9)) v.cintas[e.h] = puesto; cobra(S,din); S.xp += [0,60,35,15][puesto]; e.hecho = 1; v.feria = null; e.res = {puesto, mio:Math.round(mio), otros:[Math.round(r1),Math.round(r2)], din, di:pick(DATOS.jurado[['','win','ok','bad'][puesto]])}; ev(S,'feria_fin',{...e.res, h:e.h, x:e.x, z:e.z}); return e.res;
  }

  // Adelanta el maíz lo que crecería en esos segundos. Cada tierra lleva su ritmo
  function riega(S,s) { const G = S.tierra.map((_,i) => s/Sim.growTime(S,i)); for (let i=0;i<S.tiles.length;i++) if (S.tiles[i]>=0&&S.tiles[i]<1) S.tiles[i] = Math.min(1,S.tiles[i]+G[i/12|0]); }
  const paso = {
    tormenta(S,e,dt) {
      S.sheep.forEach((o,i) => { if (e.mal[i]===undefined) e.mal[i] = 0; if (!e.mal[i]) return; if (o.w>.4) o.w = .2; if (!S.room&&near(S.p,o,1.4)) calma(i); });
      function calma(i) { e.mal[i] = 0; const o = S.sheep[i]; o.w = 3; o.tx = null; ev(S,'calma',{x:o.x, z:o.z}); }
      if (S.dog&&!S.room&&(e.perro -= dt)<=0) { e.perro = 5; const i = e.mal.findIndex((m,i) => m&&S.sheep[i]&&near(S.p,S.sheep[i],7)); if (i>=0) calma(i); }
      riega(S,dt*1.5); // la lluvia riega
      const quedan = S.sheep.filter((_,i) => e.mal[i]).length; if (!quedan&&!e.bien) { e.bien = 1; e.t = Math.max(e.t,DATOS.dura.tormenta-8); }
      if (e.t>=DATOS.dura.tormenta) { S.sheep.forEach((o,i) => { if (e.mal[i]) o.wool = Math.max(0,Math.min(o.wool,.999)-.25); }); if (e.bien) { const n = premio(S); cobra(S,n); S.xp += 30; S.v2.arco = S.t+45; ev(S,'arcoiris',{n}); } else ev(S,'escampa',{n:quedan}); acaba(S); }
    },
    zorro(S,e,dt) {
      const cesta = POS.basket, huye = (n) => { e.fase = 'huye'; vuelve(S,e); if (n) { e.botin = n; ev(S,'robo',{n, x:e.x, z:e.z}); } else { const p = premio(S,.7); cobra(S,p); S.xp += 25; ev(S,'zorro_fuera',{x:e.x, z:e.z, n:p, perro:!!S.dog}); } };
      if (e.fase!=='huye'&&!S.room&&near(S.p,e,S.dog?3.6:2.2)) return huye(0);
      if (e.fase==='viene') { if (anda(e,dt,1.6)) { e.fase = 'acecha'; e.w = 26; ev(S,'ladra',{x:e.x, z:e.z, perro:!!S.dog}); } }
      else if (e.fase==='acecha') { if ((e.w -= dt)<=0) { e.fase = 'cesto'; const r = Sim.team.route(S,e,cesta); e.path = r ? r.map(c => ({x:c.x,z:c.z})) : []; } }
      else if (e.fase==='cesto') { if (anda(e,dt,2)) { let n = Math.min(DATOS.robo,S.basket); S.basket -= n; while (n<DATOS.robo) { const i = S.eggs.findIndex(o => !o.gold); if (i<0) break; S.eggs.splice(i,1); n++; } if (n) huye(n); else { e.fase = 'huye'; vuelve(S,e); ev(S,'zorro_nada',{x:e.x, z:e.z}); } } }
      else if (anda(e,dt,4.6)) acaba(S);
    },
    vendedor(S,e,dt) { if (e.fuera) { if (anda(e,dt,1.7)) acaba(S); return; } const ya = anda(e,dt,1.7); if (ya) cerca(S,e,'vendedor',e.hecho); if (e.t>=DATOS.dura.vendedor||Sim.night(S)) { vuelve(S,e); ev(S,'adios',{x:e.x, z:e.z}); } },
    feria(S,e,dt) { if (e.fuera) { if (anda(e,dt,1.7)) acaba(S); return; } if (anda(e,dt,1.7)) cerca(S,e,'feria',e.hecho); if (e.hecho ? (e.fin = (e.fin||0)+dt)>8 : Sim.night(S)) { vuelve(S,e); if (!e.hecho) { ev(S,'feria_tarde',{}); S.v2.feria = null; } } },
  };
  // Al pararse al lado se abre su ficha, una vez por acercamiento
  function cerca(S,o,id,no) { const c = !S.room&&near(S.p,o,1.5); if (!c) { o.dicho = 0; return false; } if (!no&&!o.dicho&&S.moving<.05) { o.dicho = 1; ev(S,'ficha',{ficha:id, who:o.who}); } return true; }

  // ---- Vecinos ----
  const listo = (S,who) => { const i = S.v2.hist[who]||0, p = HIST[who].pasos[i]; return p&&Sim.hearts(S,who)>=p.corazones&&(!p.pide||Object.keys(p.pide).every(g => Sim.sells(S,g))) ? {who,i,p} : null; };
  const capPaso = S => { const c = S.v2.cap; return c&&HIST[c.who].pasos[c.i]; };
  function vecinos(S,dt) {
    const v = S.v2; let c = v.cap;
    if (Sim.night(S)) { if (c&&c.pj&&!c.pj.fuera) vuelve(S,c.pj); if (c&&c.pj) { if (anda(c.pj,dt,1.7)) { c.pj = null; c.otros = null; if (c.ok===2) v.cap = null; } } return; }
    if (S.room) return;
    if (!c) { if (S.clock<45||v.visita>=S.dia||v.ev) return; const L = Object.keys(HIST).map(w => listo(S,w)).filter(Boolean); if (!L.length) return; const q = pick(L); c = v.cap = {who:q.who, i:q.i, hay:{}, visto:[], ok:0, pj:null}; }
    const p = capPaso(S); c.paciencia = (c.paciencia||0)+dt;
    if (!c.pj) { if (v.ev&&!c.ok) return; if ((c.espera = (c.espera||0)-dt)>0) return; c.espera = 3; const h = hueco(S,{max:7}); if (!h) return; c.pj = {...llega(S,h), who:c.who}; ev(S,'visita',{who:c.who, x:c.pj.x, z:c.pj.z}); }
    if (c.pj.fuera) { if (anda(c.pj,dt,1.7)) { v.cap = null; } return; }
    if (!anda(c.pj,dt,1.7)) return; const junto = cerca(S,c.pj,'vecino',c.ok); if (!c.ok) return;
    if (p.tipo==='llevar') { if (junto&&(c.tic = (c.tic||0)-dt)<=0) { c.tic = .09; const g = Object.keys(p.pide).find(g => S.pack[g]&&(c.hay[g]||0)<p.pide[g]); if (g) { S.pack[g]--; c.hay[g] = (c.hay[g]||0)+1; S.ev.push({k:'fly', g, from:'me', to:{x:c.pj.x,z:c.pj.z,y:1}}); } } if (Object.keys(p.pide).every(g => (c.hay[g]||0)>=p.pide[g])) cumple(S); return; }
    if (!c.otros) { const L = []; for (const n of p.tipo==='repartir'?p.a:[...Array(p.n).keys()]) { const h = hueco(S,{min:3,max:12,r:.6,lejos:[...L,c.pj]}); if (h) L.push({...h, who:n, a:0}); } if (L.length<(p.tipo==='repartir'?p.a.length:p.n)) return; c.otros = L; if (p.tipo==='buscar') c.bueno ??= Math.floor(R()*p.n); }
    for (const [i,o] of c.otros.entries()) if (!c.visto.includes(o.who)&&near(S.p,o,1.2)&&S.moving<.05) { c.visto.push(o.who); if (p.tipo==='repartir') ev(S,'dice',{who:o.who, t:p.dicen[o.who], x:o.x, z:o.z}); else { const si = o.who===c.bueno||c.visto.length>=p.n; ev(S,'cava',{x:o.x, z:o.z, si, t:si?'¡La pieza de la noria!':p.nada[(c.visto.length-1)%p.nada.length]}); if (si) c.tengo = 1; } break; }
    if (p.tipo==='repartir' ? c.visto.length>=p.a.length&&junto : c.tengo&&junto) cumple(S);
  }
  // Lo llama la ficha al pulsar «Cuenta conmigo»
  function acepta(S) { const c = S.v2.cap; if (!c||c.ok) return false; c.ok = 1; return true; }
  function cumple(S) { const v = S.v2, c = v.cap, p = capPaso(S), ult = c.i===HIST[c.who].pasos.length-1, n = Math.max(premio(S,ult?2:1),Math.round(gana[p.tipo](p)/5)*5); v.hist[c.who] = c.i+1; v.visita = S.dia; cobra(S,n); S.xp += ult?80:40; cuenta(S,'cap'); ev(S,'capitulo',{who:c.who, i:c.i, fin:p.fin, n, premio:ult?HIST[c.who].premio:''}); vuelve(S,c.pj); c.otros = null; c.ok = 2; }

  function step(S,dt) {
    const v = S.v2||(wake(S),S.v2); if (S.visita||!activa(S)) return;
    if (v.dia!==S.dia) { manana(S); }
    if (v.hist.Paco>=3) { riega(S,dt*.15); }
    // No empieza nada mientras estás dentro de un edificio ni durante un capítulo con vecino a la espera de respuesta
    if (v.hoy&&S.clock>=v.hoy.at&&!v.ev&&!S.room&&!(v.cap&&v.cap.pj&&!v.cap.ok&&v.cap.paciencia<90)) { if (Sim.night(S)) v.hoy = null; else if ((v.pr = (v.pr||0)-dt)<=0) { v.pr = 4; if (empieza(S,v.hoy.k)) v.hoy = null; } }
    if (v.ev&&!S.room) { v.ev.t += dt; paso[v.ev.k](S,v.ev,dt); }
    vecinos(S,dt);
  }

  // ---- Para la pantalla ----
  function actors(S) {
    const v = S.v2, L = [], e = v&&v.ev, c = v&&v.cap; if (!v||S.room) return L;
    if (e&&e.k==='zorro'&&e.fase!=='nada') L.push({k:'zorro', x:e.x, z:e.z, a:e.a, go:e.go, huevo:e.botin?1:0});
    if (e&&(e.k==='vendedor'||e.k==='feria')) { L.push({k:'persona', look:e.k, x:e.x, z:e.z, a:e.go?e.a:Math.atan2(S.p.x-e.x,S.p.z-e.z), go:e.go}); if (e.k==='vendedor') L.push({k:'carro', x:e.x+1.3, z:e.z-.2, a:0, go:e.go}); else L.push({k:'podio', x:e.x+1.5, z:e.z-.3, a:0, h:e.h, go:e.go}); }
    if (c&&c.pj) L.push({k:'persona', look:c.who, who:c.who, x:c.pj.x, z:c.pj.z, a:c.pj.go?c.pj.a:Math.atan2(S.p.x-c.pj.x,S.p.z-c.pj.z), go:c.pj.go});
    if (c&&c.otros) { const p = capPaso(S); for (const o of c.otros) { const ya = c.visto.includes(o.who); if (p.tipo==='repartir') L.push({k:'persona', look:o.who, who:o.who, x:o.x, z:o.z, a:0, go:0, ya}); else L.push({k:'monton', x:o.x, z:o.z, a:0, ya}); } }
    return L;
  }
  const lluvia = S => S.v2&&S.v2.ev&&S.v2.ev.k==='tormenta' ? clamp(Math.min(S.v2.ev.t/3,(DATOS.dura.tormenta-S.v2.ev.t)/4),0,1) : 0;
  // A dónde ir ahora, para la flecha y los letreros. Devuelve {t, x, z, have, n}
  function meta(S) {
    const v = S.v2, c = v&&v.cap, p = c&&capPaso(S); if (!c||!c.pj||!c.ok||c.ok===2) return null; const sum = o => Object.values(o).reduce((a,b) => a+b,0);
    if (p.tipo==='llevar') return {t:p.t, x:c.pj.x, z:c.pj.z, have:sum(c.hay), n:sum(p.pide)}; const falta = c.otros&&c.otros.find(o => !c.visto.includes(o.who)), fin = p.tipo==='buscar'?c.tengo:!falta, q = fin||!falta ? c.pj : falta; return {t:p.t, x:q.x, z:q.z, have:c.visto.length, n:p.tipo==='repartir'?p.a.length:p.n};
  }
  return {vale, nombre, DATOS, HIST, fresh, wake, step, actors, lluvia, meta, compra, presenta, pon, quita, activa, listo, candidatos, puntos, mimosF, acepta, capPaso, premio, empieza, azar:f => { R = f; }};
})();
if (typeof module!=='undefined') module.exports = {Extra};
