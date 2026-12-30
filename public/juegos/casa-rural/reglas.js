// Reglas del juego, sin pantalla: habitaciones, muebles, reservas, desayuno, huerto y tu casa.
const R = (() => {
  const rand = (a,b) => a+Math.random()*(b-a), ri = (a,b) => Math.floor(rand(a,b+1)), pick = a => a[Math.floor(Math.random()*a.length)], cl = (v,a,b) => Math.max(a,Math.min(b,v));
  const MUEBLE = {
    silla:{n:'Silla',p:22,taller:0,esp:{n:'Mecedora del abuelo',t:'Los senderistas descansan de lujo',to:'senderista'}},
    mesilla:{n:'Mesilla',p:20,taller:0,esp:{n:'Mesilla con cajón secreto',t:'Las propinas suben un 30 %',tip:.3}},
    lampara:{n:'Lámpara',p:26,taller:0,esp:{n:'Lámpara modernista',t:'La habitación vale 6 € más por noche',eur:6}},
    espejo:{n:'Espejo',p:30,taller:0,esp:{n:'Espejo dorado',t:'A las parejas les encanta',to:'pareja'}},
    comoda:{n:'Cómoda',p:46,taller:1,esp:{n:'Cómoda de la bisabuela',t:'A las familias les cabe todo',to:'familia'}},
    escritorio:{n:'Escritorio',p:52,taller:1,esp:{n:'Escritorio de notario',t:'Quien teletrabaja no quiere irse',to:'tele'}},
    cama:{n:'Cama antigua',p:64,taller:2,esp:{n:'Cama con dosel',t:'Las parejas sueñan con ella',to:'pareja'}},
  };
  // comoda y escritorio comparten sitio: ahí se decide para quién es la habitación
  const HUECO = {silla:'silla',mesilla:'mesilla',lampara:'lampara',espejo:'espejo',comoda:'grande',escritorio:'grande',cama:'cama'};
  const TIPO = {
    senderista:{n:'Senderista',pers:1,p:24,like:['silla','cama'],pide:['Vengo molido de la ruta','Solo quiero una buena silla y dormir']},
    pareja:{n:'Pareja',pers:2,p:36,like:['espejo','lampara'],pide:['Queremos algo con encanto','Celebramos nuestro aniversario']},
    familia:{n:'Familia',pers:3,p:46,like:['comoda','mesilla'],pide:['Traemos ropa para un regimiento','Los niños lo tocan todo, aviso']},
    tele:{n:'Teletrabajo',pers:1,p:32,like:['escritorio','silla'],pide:['Necesito un escritorio y silencio','Tengo reunión a primera hora']},
  };
  const COLOR = [['Crema','#f6e7c8'],['Salvia','#b9cfae'],['Cielo','#a9cfe0'],['Rosa','#efc3bd'],['Mostaza','#efcf7d'],['Lavanda','#cbbfe3']];
  const FIN = [['Nogal','#8a5a38'],['Miel','#c98b4b'],['Blanco roto','#efe6d2'],['Verde salvia','#7fa386'],['Azul añil','#4f7fa5'],['Rojo teja','#c9573f']];
  const COMIDA = {pan:{n:'Pan',p:1},cafe:{n:'Café',p:1},tomate:{n:'Tomates',p:2},fresa:{n:'Fresas',p:2}};
  const NOM = {senderista:['Paco','Nuria','Iker','Lola','Mateo','Greta'],pareja:['Ana y Luis','Marta e Inés','Hugo y Leo','Clara y Tomás','Rosa y Pepe'],familia:['Los Ruiz','Los Vega','Los Ferrer','Los Molina','Los Prado'],tele:['Sofía','Bruno','Aitana','Dani','Elsa']};
  const OBRA = [0,150,320], COLCHON = [70,190], BANO = [110,280], DORM = [110,320,700], TALLER = [140,420], HUERTO = [70,160];
  const DORMN = ['Colchón en el suelo','Cama de verdad','Dormitorio acogedor','Suite de la casa'], TALLERN = ['Rincón con un banco','Taller con herramientas','Taller de ebanista'];

  // La finca se descuida sola: maleza, hojas y fachada. Lo que ve el huésped al llegar cuenta en su reseña
  const NMAL = 10, NHOJ = 4, VECINOS = [['Carmen',6,'la panadera'],['Don Julián',20,'el maestro'],['Paquita',10,'la del estanco'],['Ramón',5,'el pastor'],['Lucía',27,'la veterinaria'],['Fermín',13,'el cartero']];
  const imagen = S => cl(1-.055*S.finca.mal.length-.06*S.finca.hoj.length-.3*S.finca.fach,0,1);
  function crecen(S) { const f = S.finca, nuevo = (L,n) => { const l = Array.from({length:n},(_,i) => i).filter(i => !L.includes(i)); if (l.length) L.push(pick(l)); }; nuevo(f.mal,NMAL); if (S.dia%2) nuevo(f.hoj,NHOJ); f.fach = Math.min(1,f.fach+.08); }
  // Lo que hay enterrado bajo la maleza
  function hallazgos(S) { const L = [{k:'moneda',v:ri(3,7)}]; if (Math.random()<.6) L.push({k:'moneda',v:ri(3,9)}); const x = Math.random(); if (x<.34) L.push({k:'mueble',m:trasto(S,null,Math.random()<.2?1:0)}); else if (x<.44) L.push({k:'cofre',v:ri(18,35)}); else L.push({k:'caracol'}); return L; }
  function desbroza(S,i,L) { const f = S.finca.mal; f.splice(f.indexOf(i),1); S.st.maleza++; let e = 0, m = 0; for (const h of L) { if (h.v) e += h.v; if (h.m) { S.trastos.push(h.m); m++; } } cobra(S,e); return {e,m}; }
  // Vecinos con algo roto: pagan más que la venta si queda como lo piden
  function encarga(S) { const v = pick(VECINOS.filter(v => v[0]!==S.ultV)), t = trasto(S,null,0); S.ultV = v[0]; const q = S.dia<3 ? 3 : pick([3,4,4]); S.vec = {quien:v[0],cara:v[1],ofi:v[2],t,fin:ri(0,FIN.length-1),q,paga:Math.round(MUEBLE[t.t].p*(1.25+.13*q)+8)}; }
  function acepta2(S) { const v = S.vec; S.banco.push({...v.t,enc:{quien:v.quien,fin:v.fin,q:v.q,paga:v.paga}}); S.vec = null; }
  function nueva() {
    const S = {v:1,at:0,dia:1,h:10,din:40,ganado:0,res:[],n:0,sum:0,rooms:[0,1,2].map(i => ({fase:i?-1:0,color:0,colchon:0,bano:0,m:{},sucia:0,limpia:1})),trastos:[],lleva:[],banco:[],piezas:[],ofertas:[],reservas:[],buf:{pan:0,cafe:0,tomate:0,fresa:0},despensa:{tomate:0,fresa:0},huerto:[0,1,2,3].map(() => ({k:null,g:0,agua:0})),casa:{dorm:0,taller:0},buff:0,mision:0,id:1,st:{restaurados:0,vendidos:0,huespedes:0,peticiones:0,durmio:0,regado:0,cosecha:0,limpiezas:0,colocados:0,bufet:0,maleza:0,encargos:0,hojas:0,lavados:0},libro:[],vistoF:0,finca:{mal:[0,1,2,3,4,5,6,7],hoj:[0,1],fach:.75},vec:null,horas:{d:1,t:0,e:0},mid:null};
    for (const t of ['silla','mesilla','espejo','lampara','silla','espejo']) S.trastos.push(trasto(S,t,0)); return S;
  }
  // Una partida de una versión anterior se completa con lo que le falte
  function completa(d) { const f = nueva(), viejo = d.mid===undefined, une = (a,b) => { for (const k in b) if (a[k]===undefined) a[k] = b[k]; else if (b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])) une(a[k],b[k]); return a; }; une(d,f);
    // Las misiones van por id: las nuevas de en medio no cambian por dónde vas
    { const id = viejo ? VIEJAS[d.mision] : d.mid, i = M.findIndex(m => m[0]===id); d.mision = i>=0 ? i : viejo&&d.mision<VIEJAS.length ? d.mision : Math.max(d.mision,M.findIndex(m => m[0]==='suite')+1); d.mid = M[d.mision]?.[0]??'fin'; if (d.horas.d!==d.dia) d.horas = {d:d.dia,t:0,e:0}; }
    for (const r of d.rooms) une(r,{fase:-1,color:0,colchon:0,bano:0,m:{},sucia:0,limpia:1}); return d; }

  const listas = S => S.rooms.filter(r => r.fase>=3).length;
  const rep = S => S.n ? (S.sum+3.6*3)/(S.n+3) : 3.6;
  function trasto(S,t,raro) { const lv = S.casa.taller, L = Object.keys(MUEBLE).filter(k => MUEBLE[k].taller<=lv); t ||= pick(L); return {id:S.id++,t,raro:raro??(Math.random()<[.09,.17,.28][lv]?1:0),semilla:ri(1,999)}; }
  const nombre = p => p.raro&&p.q ? MUEBLE[p.t].esp.n : MUEBLE[p.t].n;
  const valor = p => Math.round(MUEBLE[p.t].p*(.35+.15*p.q)*(p.raro?2.1:1));
  // Cuánto cambia la habitación si pones este mueble: en % y en euros por noche, y a quién le gusta más o menos
  function compara(S,p,i) { const r = S.rooms[i], n = {...r,m:{...r.m,[HUECO[p.t]]:p}}, V = r => 34*(.62+.12*encanto(r))+extra(r)+3*Object.keys(TIPO).reduce((a,t) => a+Math.min(1.6,gusto(r,t)),0), k = Object.keys(TIPO).map(t => [t,gusto(n,t)-gusto(r,t)]).filter(x => Math.abs(x[1])>.04).sort((a,b) => Math.abs(b[1])-Math.abs(a[1])); const pc = 100*(V(n)/V(r)-1); return {pc:Math.abs(pc)<.5?0:Math.sign(pc)*Math.max(1,Math.round(Math.abs(pc))),eur:extra(n)-extra(r),mas:k.filter(x => x[1]>0).map(x => x[0]),menos:k.filter(x => x[1]<0).map(x => x[0]),viejo:r.m[HUECO[p.t]]}; }
  function restaurado(S,id,q,fin) { const i = S.banco.findIndex(p => p.id===id); if (i<0) return null; const p = S.banco.splice(i,1)[0]; p.q = cl(Math.round(q),1,5); p.fin = fin; if (p.enc) { p.bien = p.fin===p.enc.fin&&p.q>=p.enc.q; p.cobro = p.bien ? p.enc.paga : Math.round(p.enc.paga*(p.q>=p.enc.q||p.fin===p.enc.fin?.6:.4)); cobra(S,p.cobro); S.st.restaurados++; S.st.encargos++; return p; } S.piezas.push(p); S.st.restaurados++; return p; }
  function vende(S,id) { const i = S.piezas.findIndex(p => p.id===id); if (i<0) return 0; const v = valor(S.piezas[i]); S.piezas.splice(i,1); cobra(S,v); S.st.vendidos++; return v; }
  function coloca(S,id,r) { const i = S.piezas.findIndex(p => p.id===id); if (i<0) return; const p = S.piezas.splice(i,1)[0], h = HUECO[p.t], old = S.rooms[r].m[h]; S.rooms[r].m[h] = p; if (old) S.piezas.push(old); S.st.colocados++; return old; }
  function quita(S,r,h) { const p = S.rooms[r].m[h]; if (p) { delete S.rooms[r].m[h]; S.piezas.push(p); } }
  const cobra = (S,v) => { S.din += v; S.ganado += v; }, paga = (S,v) => S.din>=v ? (S.din -= v,true) : false;

  // Lo que suma una habitación por noche, y lo que gusta a cada huésped
  const extra = r => Math.round(4*r.colchon+5*r.bano+Object.values(r.m).reduce((a,p) => a+p.q*.7+(p.raro&&MUEBLE[p.t].esp.eur||0),0));
  function gusto(r,tipo) { let g = 0; const L = TIPO[tipo].like; for (const p of Object.values(r.m)) { if (L.includes(p.t)) g += .25+.07*p.q; if (p.raro&&MUEBLE[p.t].esp.to===tipo) g += .5; } return g; }
  const encanto = r => cl(2.35+.3*r.colchon+.3*r.bano+Object.values(r.m).reduce((a,p) => a+.035*p.q,0),1,5);

  // ---- Reservas ----
  const ocupa = (S,d) => S.reservas.filter(q => q.dia<=d&&d<q.dia+q.noches).length;
  const cabe = (S,q) => { for (let d=q.dia;d<q.dia+q.noches;d++) if (ocupa(S,d)>=listas(S)) return false; return true; };
  function oferta(S,dia) {
    const n = listas(S), r = rep(S), tipo = pick(S.dia<2 ? ['senderista','pareja'] : ['senderista','senderista','pareja','pareja','tele','familia']), T = TIPO[tipo], noches = n>=3 ? pick([1,1,2,2,3,4]) : 1;
    const d = {id:S.id++,tipo,nom:pick(NOM[tipo].filter(n => ![...S.ofertas,...S.reservas].some(q => q.nom===n)))||pick(NOM[tipo]),cara:ri(0,40)*4+(tipo==='pareja'?2:ri(0,3)),pers:T.pers,dia,noches,p:Math.round(T.p*(.62+.12*r)*rand(.92,1.1)*(noches>2?.92:1)),llega:rand(13,19.5),frase:pick(T.pide),estado:'espera',cad:S.dia+1};
    const x = Math.random(); if (Math.random()<(S.dia<7?.65:.35)) d.pet = {k:pick(['gato','toallas','cena']),e:0}; if (S.dia>2&&x<.1) d.critico = 1; return d;
  }
  function ofertas(S) { const n = listas(S); if (!n) return; S.ofertas = S.ofertas.filter(o => o.cad>S.dia&&o.dia>=S.dia); for (let k=0;k<(n>2?3:2);k++) { const d = S.dia+k; if (k===0&&S.h>14) continue; let libres = n-ocupa(S,d)-S.ofertas.filter(o => o.dia===d).length; for (let i=0;i<libres+1&&S.ofertas.length<6;i++) if (n>ocupa(S,d)) S.ofertas.push(oferta(S,d)); } }
  function acepta(S,id) { const i = S.ofertas.findIndex(o => o.id===id), q = S.ofertas[i]; if (!q||!cabe(S,q)) return false; S.ofertas.splice(i,1); if (q.dia===S.dia&&q.llega<S.h+1) q.llega = S.h+1; S.reservas.push(q); return true; }
  const libre = (S,i) => S.rooms[i].fase>=3&&!S.rooms[i].sucia&&!S.reservas.some(q => q.room===i);
  function aloja(S,q,i) { q.room = i; q.estado = 'cuarto'; q.limpia = S.rooms[i].limpia; if (q.dia<S.dia) q.dia = S.dia; S.st.huespedes++; return gusto(S.rooms[i],q.tipo); }

  // ---- Desayuno ----
  // Quien aún no ha desayunado hoy; si no queda nadie, se prepara ya lo de mañana
  const hoy = S => S.h<11 && S.reservas.some(q => q.estado==='cuarto'&&q.dia<S.dia&&q.comio!==S.dia);
  const manana = S => { const h = hoy(S), d = h ? S.dia : S.dia+1; return S.reservas.filter(q => q.dia<d&&d<=q.dia+q.noches&&(!h||q.comio!==S.dia)).reduce((a,q) => a+q.pers,0); };
  const prevision = S => { const p = manana(S); return {pan:p,cafe:p,tomate:Math.ceil(p*.5),fresa:Math.ceil(p*.5)}; };
  function sirve(S,q) { // el huésped se sirve: uno de cada por persona, y tomate o fresas
    let ok = 0; for (let i=0;i<q.pers;i++) { for (const k of ['pan','cafe']) if (S.buf[k]>0) { S.buf[k]--; ok++; } const f = (q.id+i)%2 ? ['tomate','fresa'] : ['fresa','tomate']; const k = f.find(k => S.buf[k]>0); if (k) { S.buf[k]--; ok++; if (S.casero) q.casero = 1; } }
    q.des = (q.des??0)+ok/(q.pers*3); q.desn = (q.desn||0)+1; return ok/(q.pers*3);
  }
  // ---- La cuenta y la reseña ----
  function cuenta(S,q) {
    const r = S.rooms[q.room], d = q.desn ? q.des/q.desn : 0; let e = encanto(r)+gusto(r,q.tipo)+(q.limpia-.6)*.9+(d-.45)*1.3+(q.casero?.15:0)+(q.pet?q.pet.e===2?.45:-.15:.1)-(q.espera||0)+((q.img??imagen(S))-.5)*.7; e = cl(Math.round(e*2)/2,1,5);
    let tip = Math.max(0,(e-3)*q.p*.14*q.noches); for (const p of Object.values(r.m)) if (p.raro&&MUEBLE[p.t].esp.tip) tip *= 1+MUEBLE[p.t].esp.tip; tip = Math.round(tip);
    const hab = q.p*q.noches, ex = extra(r)*q.noches, w = q.critico ? 3 : 1; S.sum += e*w; S.n += w; if (S.n>40) { S.sum *= 40/S.n; S.n = 40; } cobra(S,hab+ex+tip); r.sucia = 1; S.reservas.splice(S.reservas.indexOf(q),1);
    const nota = e>=4.5 ? ((q.img??0)>.85&&q.id%3===0?'Qué casa tan cuidada, da gusto llegar':q.pet&&q.pet.e===2?'Se desvivieron por ayudarnos':gusto(r,q.tipo)>.5?'La habitación parecía hecha para nosotros':'Volveremos seguro') : d<.6 ? 'El desayuno se quedó corto' : q.limpia<.6 ? 'La habitación podía estar más limpia' : encanto(r)<3.2 ? 'Correcto, pero le faltan muebles y comodidades' : (q.img??1)<.45 ? 'El jardín y la fachada piden un repaso' : (q.img??0)>.85 ? 'Qué casa tan cuidada, da gusto llegar' : 'Una estancia agradable';
    const o = {nom:q.nom,tipo:q.tipo,cara:q.cara,e,nota,total:hab+ex+tip,hab,ex,tip,critico:q.critico}; S.res.unshift(o); S.res.length = Math.min(S.res.length,20); return o;
  }
  function peticion(S,q) { q.pet.e = 2; S.st.peticiones++; const v = ri(6,12); cobra(S,v); let pista = 0; if (Math.random()<.35&&S.trastos.length<9) { S.trastos.push(trasto(S,null,1)); pista = 1; } return {v,pista}; }

  // ---- Paso del tiempo ----
  const NMAX = 12;
  function dia(S) { // las 7:00
    S.dia++; S.h -= 24; S.buff = S.durmio ? S.casa.dorm : 0; S.durmio = 0; const n = S.dia<4 ? 5 : [3,4,4][S.casa.taller]; crecen(S); S.horas = {d:S.dia,t:0,e:0}; S.vec = null; for (let i=0;i<n&&S.trastos.length<NMAX;i++) S.trastos.push(trasto(S)); ofertas(S);
  }
  const RITMO = h => h<23 ? 16/290 : 8/70; // horas de juego por segundo: 6 minutos el día entero
  function crece(S,dh) { for (const p of S.huerto) if (p.k&&p.g<1) { if (p.agua>0) p.g = Math.min(1,p.g+dh/(p.k==='fresa'?28:38)); p.agua = Math.max(0,p.agua-dh/26); } }
  function paso(S,dt,ev) {
    const dh = dt*RITMO(S.h); S.h += dh; crece(S,dh);
    if (S.h>=8&&!hoy(S)&&S.tiraDia!==S.dia) { S.tiraDia = S.dia; const n = S.buf.pan+S.buf.tomate+S.buf.fresa; if (n>0&&S.dia>1) { for (const k in S.buf) S.buf[k] = 0; ev({k:'tira',n}); } }
    // Durante el día llegan más trastos y algún vecino con un encargo: más los primeros días
    const H = S.horas, HT = S.dia<4 ? [12,15.5,18.5] : [15], HE = S.dia<4 ? [11,16] : [12]; if (S.h>=HT[H.t]&&S.h<21) { H.t++; let n = 0; while (n<(S.dia<4?3:2)&&S.trastos.length<NMAX) { S.trastos.push(trasto(S)); n++; } if (n) ev({k:'tanda',n}); }
    // Nunca te quedas sin nada con lo que ganar dinero: si se acaban los muebles viejos, aparecen dos más al rato
    if (S.rooms[0].fase>2&&!S.trastos.length&&!S.lleva.length&&!S.banco.length&&S.h<23.5) { H.sin ??= S.h+1.2; if (S.h>=H.sin) { H.sin = null; S.trastos.push(trasto(S),trasto(S)); ev({k:'tanda',n:2}); } } else H.sin = null;
    if (S.st.restaurados&&S.h>=HE[H.e]&&S.h<20) { H.e++; if (!S.vec&&S.banco.filter(b => b.enc).length<2) { encarga(S); ev({k:'vecino'}); } } if (S.vec&&S.h>=20.5) S.vec = null;
    if (S.h>=31) { dia(S); ev({k:'dia'}); }
  }
  function duerme(S) { const dh = 31-S.h; crece(S,dh); S.durmio = 1; S.st.durmio++; S.h = 31; dia(S); }
  const MADURA = p => p.k&&p.g>=1;

  // ---- Misiones: por id y en orden ----
  const VIEJAS = 'tablones papel pinta recibe trastos restaura coloca planta bufet duerme limpia reserva obra2 dorm cinco obra3 taller pet fama lujo suite'.split(' ');
  const M = [
    ['tablones','Quita los tablones de la habitación',S => S.rooms[0].fase>0,5,'r0'],
    ['papel','Arranca el papel viejo',S => S.rooms[0].fase>1,5,'r0'],
    ['pinta','Píntala del color que quieras',S => S.rooms[0].fase>2,10,'r0'],
    ['recibe','Recibe a tu primer huésped',S => S.st.huespedes>0,10,'desk'],
    ['trastos','Coge muebles viejos del trastero',S => S.lleva.length||S.banco.length||S.st.restaurados,5,'trastos'],
    ['restaura','Restaura un mueble en tu taller',S => S.st.restaurados>0,10,'banco'],
    ['coloca','Vende un mueble o ponlo en la habitación',S => S.st.vendidos+S.st.colocados>0,10,'banco'],
    ['maleza','Desbroza un rincón del jardín',S => S.st.maleza>0,10,'mal'],
    ['planta','Planta algo en el huerto',S => S.huerto.some(p => p.k),5,'huerto'],
    ['bufet','Prepara el bufet para mañana',S => S.st.bufet>0,10,'bufet'],
    ['duerme','Duerme en tu cama cuando sea de noche',S => S.st.durmio>0,10,'cama'],
    ['limpia','Haz la habitación cuando se vaya el huésped',S => S.st.limpiezas>0,15,'r0'],
    ['encargo','Restaura el encargo de un vecino',S => S.st.encargos>0,20,'vecino'],
    ['reserva','Acepta una reserva en el ordenador',S => S.st.huespedes>1||S.reservas.length>0,10,'desk'],
    ['bonita','Sube la imagen de la casa al 70 %',S => imagen(S)>=.7,40,'mal'],
    ['obra2','Abre la segunda habitación',S => S.rooms[1].fase>2,30,'r1'],
    ['dorm','Mejora tu dormitorio',S => S.casa.dorm>0,20,'cama'],
    ['cinco','Pon 3 muebles en una habitación',S => S.rooms.some(r => Object.keys(r.m).length>2),30,'banco'],
    ['obra3','Abre la tercera habitación',S => S.rooms[2].fase>2,50,'r2'],
    ['taller','Mejora tu taller',S => S.casa.taller>0,40,'banco'],
    ['pet','Cumple 3 peticiones de huéspedes',S => S.st.peticiones>2,40,null],
    ['fama','Llega a 4,3 estrellas',S => rep(S)>=4.3,60,null],
    ['lujo','Pon colchón y baño al máximo en una habitación',S => S.rooms.some(r => r.colchon>1&&r.bano>1),80,'r0'],
    ['suite','Convierte tu dormitorio en una suite',S => S.casa.dorm>2,100,'cama'],
  ];
  return {imagen,hallazgos,desbroza,acepta2,compara,MUEBLE,HUECO,TIPO,COLOR,FIN,COMIDA,OBRA,COLCHON,BANO,DORM,TALLER,HUERTO,DORMN,TALLERN,M,nueva,completa,listas,rep,trasto,nombre,valor,restaurado,vende,coloca,quita,cobra,paga,extra,gusto,encanto,ocupa,cabe,oferta,ofertas,acepta,libre,aloja,manana,hoy,prevision,sirve,cuenta,peticion,paso,duerme,MADURA,pick,ri,cl,rand};
})();
