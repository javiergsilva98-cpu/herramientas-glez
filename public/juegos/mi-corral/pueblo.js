// Mi corral: el pueblo que levantan dos amigos. Solo en la web, con cuenta. Aquí están las obras, los vecinos y las reglas; no hay pantalla.
// El estado de las obras (E) lo manda el servidor (migración 016): qué se ha entregado, cuándo empieza y cuándo acaba cada fase, con su reloj.
// Una obra nueva es una entrada en FASES, su sitio en SITIO y su dibujo en pueblodib.js. No necesita tocar la base de datos.
const Pueblo = (() => {
  const NOMBRE = 'Valdecorral', PERSONAS = 2;
  // Límites, entrada y tablón. x hacia la derecha, z hacia quien mira
  const MUNDO = {x0:-132.6,x1:20.5,z0:-12.5,z1:17.6}, ENTRADA = {x:0,z:13}, SALIDA = {x:0,z:17.2}, TABLON = {x:3.9,z:9.6}, MONTON = {x:-4.2,z:8.8};
  // Dónde está cada obra. r: lo que ocupa cuando está hecha. ahí: hasta dónde se llevan las tablas
  const SITIO = {
    casa1:{x:-9.5,z:-5.4,ahi:{x:-9.5,z:-2}, r:{x0:-12.6,x1:-6.4,z0:-7.2,z1:-3.9}},
    casa2:{x:9.5,z:-5.4,ahi:{x:9.5,z:-2}, r:{x0:6.4,x1:12.6,z0:-7.2,z1:-3.9}},
    escuela:{x:-14,z:6.2,ahi:{x:-9.4,z:9.4}, r:{x0:-17.1,x1:-10.9,z0:4.4,z1:7.3}},
    fuente:{x:0,z:0,ahi:{x:0,z:2.7}, r:{x0:-1.5,x1:1.5,z0:-1.5,z1:1.5}},
    camino:{x:0,z:10,ahi:{x:0,z:11}, r:null},
    huerto:{x:12.8,z:6,ahi:{x:9.2,z:6}, r:null},
  };
  // Las fases, en orden. pide: entre los dos. cada: lo que tiene que poner cada uno. dura: en minutos
  const FASES = [
    {k:'casa1',  cap:1, n:'La casa de Eusebia', d:'Cuatro paredes y mucha hiedra. Aquí vivió la última vecina.', fin:'La casa de Eusebia vuelve a tener tejado', pide:{corn:60,egg:40,wool:8}, cada:{}, precio:20000, dura:10},
    {k:'casa2',  cap:1, n:'La casa de Tomás', d:'Pequeña y con buenas vistas. Falta alguien que la quiera.', fin:'La casa de Tomás ya espera dueño', pide:{corn:80,egg:60,wool:12}, cada:{}, precio:20000, dura:15},
    {k:'escuela',cap:1, n:'La granja escuela', d:'Un establo en ruinas y un prado enorme detrás. Será el museo de vuestras razas.', fin:'La granja escuela abre sus puertas', pide:{corn:120,egg:60,wool:10,milk:15}, cada:{}, precio:20000, dura:20},
    {k:'fuente', cap:1, n:'La plaza y su fuente', d:'Bajo las zarzas hay una plaza. Esta obra necesita algo de las dos granjas.', fin:'Vuelve a correr el agua en la plaza', pide:{corn:80,milk:20}, cada:{egg:30,wool:6}, precio:20000, dura:25},
    {k:'camino', cap:1, n:'El camino', d:'Para que se pueda llegar sin perder un zapato.', fin:'El camino llega hasta la plaza', pide:{corn:120,egg:80,wool:15,honey:8}, cada:{}, precio:20000, dura:30},
    {k:'huerto', cap:1, n:'El huerto común', d:'La tierra es buena. Lleva años diciéndolo Eusebia.', fin:'El huerto común está sembrado', pide:{corn:150,egg:60,wool:10,apple:6}, cada:{}, precio:20000, dura:45},
  ];
  const CAPITULOS = [null,{n:'La fuente',ventaja:'El maíz crece un 15 % más deprisa en las dos granjas'}];
  const MAIZ = .85; // capítulo 1

  // Los vecinos llegan con una misión, que sale al acabar su casa. ir: un sitio. busca: varios, en cualquier orden. di: lo que se cuenta al terminar el paso
  const VEC = [
    {id:'eusebia', n:'Eusebia', edad:'84 años', casa:'casa1', tras:1, xp:200,
      pasos:[
        {t:'ir', i:'box', x:-13.6, z:1.2, txt:'Mira en el buzón caído', di:{h:'Una carta sin abrir', p:'«Me fui la última y dejé la puerta cerrada, no fuera a entrar el frío. Si algún día alguien arregla mi casa, que me avise. Eusebia.»'}},
        {t:'busca', i:'flower', txt:'Recoge geranios para su ventana', puntos:[[-3.2,4.4],[14.4,1.4],[5.6,-9.6]], di:{h:'Tres geranios', p:'Eusebia los tenía en la ventana. Si los ve al llegar, sabrá que la esperabais.'}},
        {t:'ir', i:'house', x:-8.2, z:-2.9, txt:'Pon los geranios en su ventana', di:{h:'Avisada', p:'Le habéis mandado recado. Contesta que coge el coche de línea y que no hagáis comida, que ya la trae ella.'}},
        {t:'ir', i:'heart', x:0, z:14, txt:'Recíbela a la entrada del pueblo', di:{h:'Eusebia ha vuelto', p:'«Ochenta y cuatro años y nunca había visto mi casa tan limpia. Llevo la cuenta de todos los que se marcharon. Ahora empiezo la de los que vuelven.»'}},
      ],
      dice:['En este pueblo fuimos doscientos doce. Los tengo apuntados.','Mi sobrino Tomás dice que viene un fin de semana. Ya veremos.','Los geranios, al sol de la mañana. El de la tarde los quema.','Hay luz en dos ventanas. Hacía once años.'],
      ruta:[[-9.5,-2.6,30],[-6,1.4,2],[-4.4,4.8,25],[-6,1.4,2]]},
    {id:'tomas', n:'Tomás', edad:'sobrino de Eusebia', casa:'casa2', tras:2, xp:250,
      pasos:[
        {t:'habla', con:'eusebia', i:'talk', txt:'Pregunta a Eusebia por su sobrino', di:{h:'El sobrino', p:'«Tomás dice que vendría un fin de semana, pero que aquí de noche no se ve ni la mano. Encended los faroles y se le acaba la excusa.»'}},
        {t:'busca', i:'lamp', txt:'Enciende los tres faroles', puntos:[[-6.3,3.2],[6.3,3.2],[3,-7.6]], luz:1, di:{h:'Se hizo la luz', p:'Tomás la ha visto desde la carretera. Dice que solo viene a mirar.'}},
        {t:'ir', i:'heart', x:0, z:14, txt:'Recíbelo a la entrada del pueblo', di:{h:'Tomás ha llegado', p:'«Me quedo hasta el domingo. Bueno, hasta que acabéis esa obra. Es que así no se hace, dejadme a mí.»'}},
      ],
      dice:['Me voy el domingo. Este no, el siguiente.','Una obra se hace por partes: cimientos, paredes y tejado. En ese orden, a ser posible.','Mi tía me ha apuntado en su libreta. En la de los que vuelven.','¿Me pasas esa tabla? No, la otra.'],
      ruta:[[9.5,-2.6,26],[6,1.4,2],[2.2,6.4,22],[6,1.4,2]]},
  ];
  const VI = Object.fromEntries(VEC.map(v => [v.id,v]));

  // ---- Las obras ----
  const ahora = E => Date.now()/1000+(E.dif||0), fila = (E,n) => E.fases.find(f => f.n===n);
  // El servidor solo manda las últimas fases. Lo de antes está hecho
  const hechas = E => { const t = ahora(E); return E.fases.reduce((m,f) => f.acaba&&f.acaba<=t ? Math.max(m,f.n) : m,E.hechas||0); };
  // Cómo está la fase n: nada, junta (se están llevando cosas), espera (tiene todo y aguarda turno), marcha o hecha
  function estado(E,n) { if (n<=hechas(E)) return 'hecha'; const f = fila(E,n), t = ahora(E); return !f ? 'nada' : !f.acaba ? 'junta' : f.empieza>t ? 'espera' : 'marcha'; }
  const enMarcha = E => E.fases.find(f => estado(E,f.n)==='marcha')||null, juntando = E => E.fases.find(f => estado(E,f.n)==='junta')||null, esperando = E => E.fases.find(f => estado(E,f.n)==='espera')||null;
  // La fase que toca abrir, o 0 si aún no se puede: una preparándose y, como mucho, una esperando turno
  function siguiente(E) { const n = Math.max(E.hechas||0,...E.fases.map(f => f.n)); if (n>=FASES.length||juntando(E)||esperando(E)) return 0; return n+1; }
  const num = v => Math.max(0,Math.floor(Number(v)||0));
  // Lo que falta de cada cosa. mia: esa cosa la tiene que poner cada uno
  function falta(f) {
    const L = []; for (const g in f.pide) if (DATA.goods[g]) { const a = num(f.mio[g]), b = num(f.suyo[g]), n = num(f.pide[g]); L.push({g,n,hay:a+b,falta:Math.max(0,n-a-b),a,b}); }
    for (const g in f.cada) if (DATA.goods[g]) { const a = num(f.mio[g]), b = num(f.suyo[g]), n = num(f.cada[g]); L.push({g,n,hay:a,falta:Math.max(0,n-a),a,b,mia:1,leFalta:Math.max(0,n-b)}); } return L;
  }
  const hucha = f => ({n:f.precio, hay:num(f.eur_mio)+num(f.eur_suyo), falta:Math.max(0,f.precio-num(f.eur_mio)-num(f.eur_suyo))});
  const avance = f => { const L = falta(f), h = hucha(f), u = L.map(q => q.mia ? (Math.min(q.n,q.a)+Math.min(q.n,q.b))/2/q.n : q.hay/q.n); if (h.n) u.push(h.hay/h.n); return u.length ? u.reduce((a,b) => a+Math.min(1,b),0)/u.length : 0; };

  // ---- Entregas: primero se aparta de la granja y se guarda, después se manda, y lo que no se acepte vuelve ----
  // Cada una lleva su número: si la conexión se corta a medias, se repite y cuenta una sola vez
  const mio = S => { const p = S.pueblo ||= {}; p.pend ||= []; p.visto ||= {}; p.vent ||= 0; return p; };
  const tengo = (S,g) => (S.barn[g]||0)+(S.pack[g]||0);
  function aparta(S,E,f,cosas,eur,id) {
    const q = {}; for (const g in cosas) { const n = Math.min(num(cosas[g]),tengo(S,g)); if (!n) continue; const b = Math.min(n,S.barn[g]); S.barn[g] -= b; S.pack[g] -= n-b; q[g] = n; }
    const e = Math.min(num(eur),num(S.cash)); S.cash -= e; if (!e&&!Object.keys(q).length) return null; const o = {id,p:E.id,n:f.n,cosas:q,eur:e}; mio(S).pend.push(o); return o;
  }
  // r: lo que ha aceptado el servidor, o null si la entrega no se puede hacer. Lo demás vuelve, aunque el granero esté lleno
  function resuelve(S,id,r) { const L = mio(S).pend, i = L.findIndex(o => o.id===id); if (i<0) return null; const [o] = L.splice(i,1), si = r&&r.cosas||{}; for (const g in o.cosas) if (DATA.goods[g]) S.barn[g] += Math.max(0,o.cosas[g]-num(si[g])); S.cash += Math.max(0,o.eur-num(r&&r.eur)); return o; }

  // ---- Vecinos y misiones ----
  const paso = (E,id) => num(E.datos&&E.datos[id]), vive = (E,id) => paso(E,id)>=VI[id].pasos.length, vecinos = E => VEC.filter(v => vive(E,v.id));
  // La misión abierta: la del primer vecino con la casa acabada que aún no ha llegado
  function mision(E) { const v = VEC.find(v => !vive(E,v.id)); if (!v||hechas(E)<v.tras) return null; const i = paso(E,v.id); return {v,i,p:v.pasos[i]}; }
  // Por dónde anda un vecino. Sale del reloj del servidor, así que los dos lo ven en el mismo sitio. Cada punto de la ruta: x, z y segundos que se queda
  function rutina(v,t) {
    const V = 1.15, R = v.ruta, L = R.map((a,i) => { const b = R[(i+1)%R.length]; return {a,b,d:Math.hypot(b[0]-a[0],b[1]-a[1])/V}; }), T = L.reduce((s,l) => s+l.a[2]+l.d,0); let u = ((t%T)+T)%T;
    for (const {a,b,d} of L) { if (u<a[2]) return {x:a[0],z:a[1],a:0,go:0}; u -= a[2]; if (u<d) { const k = u/d; return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,a:Math.atan2(b[0]-a[0],b[1]-a[1]),go:1}; } u -= d; } return {x:R[0][0],z:R[0][1],a:0,go:0};
  }
  const frase = (v,t) => v.dice[Math.floor(t/45)%v.dice.length];
  // Cuando llega, entra andando desde la carretera hasta su casa. s: segundos desde que llegó. null cuando ya está en casa
  function llegada(v,s) { const q = SITIO[v.casa].ahi, R = [[0,16.4],[0,6],[q.x*.6,1.6],[q.x,q.z]], V = 2.1; let u = s*V; for (let i=0;i<R.length-1;i++) { const [a,b] = [R[i],R[i+1]], d = Math.hypot(b[0]-a[0],b[1]-a[1]); if (u<d) return {x:a[0]+(b[0]-a[0])*u/d,z:a[1]+(b[1]-a[1])*u/d,a:Math.atan2(b[0]-a[0],b[1]-a[1]),go:1}; u -= d; } return null; }

  // ---- La granja escuela ----
  // Un museo vivo de razas, al otro lado de la verja. Cada recinto es de una raza y caben cuatro. Los animales los lleva cada uno de su granja, crían solo entre los suyos y no mueren nunca.
  // El prado está vacío y lo ordena cada pareja a su gusto: se compra terreno, se ponen recintos (con su especie) y adornos, y se pintan caminos, vallas y flores.
  // En el servidor (decidir) va, con un número propio por cosa para que los dos puedan poner a la vez: rec<n>, un recinto; ado<n>, un adorno; cam<p>, val<p> y flo<p>, lo pintado en el prado p; tierra, cuántos prados hay;
  // b<u>, un animal, con su recinto en c; com<n>, mim<n> y cri<n>, cuándo comieron, tuvieron mimos y criaron; vis, la última excursión; ped<i>, peticiones atendidas; s<u>, quién se lleva un animal.
  const hecha = (E,k) => hechas(E)>FASES.findIndex(f => f.k===k);
  // Un prado son 14 x 30 casillas de un metro. El primero viene con la obra
  const PRADO = {x:-21,w:14,h:30,n:8,z0:-12.5,z1:17.5}, TIERRA = [0,15000,40000,80000,140000,220000,320000,450000], limite = E => PRADO.x-PRADO.w*E.tierra;
  const CABEN = 4, VERJA = {x:-21,z0:10.8,z1:14.2}, CAMPANA = {x:-9.6,z:9.4}, TOPE = {rec:140,ado:700};
  const TAM = [{n:'Pequeño',w:3.4,d:2.8,c:1},{n:'Mediano',w:4.4,d:3.2,c:1.3},{n:'Grande',w:5.8,d:4.2,c:1.8},{n:'Enorme',w:7.6,d:5,c:2.6}];
  const RINCON = ['Nada','Caseta','Charca','Árbol','Rocas','Tronco','Flores','Farol','Pelota'], ESTILO = {v:['Madera','Blanca','Piedra','Seto','Troncos','Colores'], s:['Hierba','Arena','Paja','Flores','Tierra','Losas'], d:RINCON, e:RINCON, f:RINCON};
  // Lo que se pinta con el dedo. c: euros por casilla
  const PINTA = {
    cam:[null,{n:'Tierra',c:5,t:'#e9cd95'},{n:'Grava',c:10,t:'#cfc9bd'},{n:'Ladrillo',c:20,t:'#c97a5a'},{n:'Losas',c:25,t:'#b9c0c4'},{n:'Madera',c:25,t:'#c08a55'},{n:'Arena',c:10,t:'#f3e2b0'}],
    val:[null,{n:'Madera',c:30,t:'#b07a48'},{n:'Blanca',c:40,t:'#fffaf0'},{n:'Piedra',c:60,t:'#b9b0a2'},{n:'Seto',c:50,t:'#5f9f45'},{n:'Troncos',c:40,t:'#8a5a38'},{n:'Colores',c:50,t:'#ff8fb4'}],
    flo:[null,{n:'Margaritas',c:20,t:'#ffffff'},{n:'Tulipanes',c:30,t:'#e2324b'},{n:'Lavanda',c:30,t:'#9a7be0'},{n:'Girasoles',c:40,t:'#ffc21f'},{n:'Amapolas',c:20,t:'#ff5a3a'},{n:'Hierba alta',c:10,t:'#8fae45'}],
  };
  // Adornos sueltos. r: lo que ocupa. paso: se puede pisar
  const ADO = {
    arbol:{n:'Árbol',c:400,r:.6}, pino:{n:'Pino',c:400,r:.55}, cerezo:{n:'Cerezo',c:900,r:.6}, arbusto:{n:'Arbusto',c:150,r:.45}, rosal:{n:'Rosal',c:250,r:.45}, maceta:{n:'Maceta',c:120,r:.35}, jardinera:{n:'Jardinera',c:300,r:.7},
    banco:{n:'Banco',c:350,r:.65}, farola:{n:'Farola',c:500,r:.25}, picnic:{n:'Mesa de pícnic',c:700,r:.9}, rocas:{n:'Rocas',c:150,r:.6}, estanque:{n:'Estanque',c:1500,r:1.5}, fuente:{n:'Fuente',c:3000,r:1.1}, pozo:{n:'Pozo',c:1200,r:.75},
    arco:{n:'Arco de flores',c:1200,r:1.1,paso:1}, cenador:{n:'Cenador',c:5000,r:1.5,paso:1}, paja:{n:'Bala de paja',c:100,r:.5}, carro:{n:'Carro de flores',c:900,r:.8}, molinete:{n:'Molinete',c:400,r:.25}, espanta:{n:'Espantapájaros',c:300,r:.35}, estatua:{n:'Gallina de oro',c:9000,r:.7}, banderas:{n:'Banderines',c:350,r:.9,paso:1}, columpio:{n:'Columpio',c:1400,r:1.1}, casita:{n:'Casita de pájaros',c:250,r:.25},
    doble:{n:'Farola doble',c:900,r:.3}, luces:{n:'Guirnalda de luces',c:1500,r:.95,paso:1}, pila:{n:'Fuente de azulejos',c:4000,r:.85}, tetera:{n:'Mesa con sombrilla',c:1100,r:.85}, reloj:{n:'Reloj de pie',c:2500,r:.35}, buzon:{n:'Buzón',c:350,r:.3}, topiario:{n:'Seto con forma',c:800,r:.45},
  };
  // Estatuas: una por raza, gratis, y solo con la raza completada entre los dos
  if (typeof Decora!=='undefined') for (const k of Decora.ESTATUAS) ADO[k] = {n:Decora.nombre(k),c:0,r:.6,est:Decora.est(k)};
  const estatuas = E => Object.keys(ADO).filter(k => ADO[k].est&&hayRaza(E,ADO[k].est)&&!E.ado.some(q => q.k===k)), hayRaza = (E,e) => typeof API.completa==='function'&&!!API.completa(E,e.h,e.r);

  // ---- El pueblo también se decora: fachadas, plaza y adornos en lo que no es paso ----
  // En el servidor: fac<casa>, {w,r,p,x}: pared, tejado, puerta y extra; facplaza, {f,s}: fuente y suelo. 0, como siempre
  const FAC = {w:{n:'Pared',c:[null,'#fff1dc','#dcebf2','#f7c9c9','#ffe09a','#cfe5b8','#d9cdf0','#f2a27c','#ffffff']}, r:{n:'Tejado',c:[null,'#c9573f','#5f7f9f','#4f8f5f','#7657ad','#e8903c','#6e7887','#d9708f','#8a5a38']}, p:{n:'Puerta y contraventanas',c:[null,'#4f8f8a','#c9703a','#3f8fbf','#e2574c','#ffc93c','#7657ad','#5fa03a','#5b4a3f']}, x:{n:'Fachada',t:['Sencilla','Con macetas','Con hiedra','Con toldo','Con farolillos','Con banderines']}};
  const PLAZA = {f:{n:'Fuente',t:['De piedra','De azulejos','De flores','De mármol']}, s:{n:'Suelo',c:[null,'#d9dde0','#e9b79c','#f2dfa8','#c9dfe8','#d3c3e2']}}, CASAS = ['casa1','casa2','escuela'];
  const DECO = {x0:-19.4,x1:19.6,z0:-11.8,z1:16.6}, FIJOS = [[-19,3.4,.8],[18.8,1,.8],[11.6,13.4,.8],[-6.4,-9.4,.8],[7.6,-10.4,.8],[-4,-1.6,.9],[4,-1.6,.9],[-3.3,-3.6,.6],[3.3,-3.6,.6]], FUERA = [[0,16.6],[-5,12.5],[-20,12.5]];
  const lejosDe = (x,z,[a,b],[c,d]) => { const u = c-a, v = d-b, t = Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))); return Math.hypot(x-a-u*t,z-b-v*t); };
  function estorbaPueblo(E,o) {
    const a = ADO[o.k], r = a.r, x = o.x, z = o.z, toca = (q,m) => x+r>q.x0-m&&x-r<q.x1+m&&z+r>q.z0-m&&z-r<q.z1+m; if (x-r<DECO.x0||x+r>DECO.x1||z-r<DECO.z0||z+r>DECO.z1) return 'Se sale del pueblo';
    for (const k in SITIO) { const s = SITIO[k]; if (s.r&&(toca(s.r,.25)||CASAS.includes(k)&&toca({x0:s.x-.9,x1:s.x+.9,z0:s.r.z1,z1:s.r.z1+1.3},0))) return 'Ahí hay una obra'; if (toca({x0:s.ahi.x-.7,x1:s.ahi.x+.7,z0:s.ahi.z-.7,z1:s.ahi.z+.7},0)) return 'Ahí se dejan las cosas de una obra'; } if (toca({x0:10.4,x1:15.4,z0:3.9,z1:8.1},.2)) return 'Ahí va el huerto';
    for (const q of RUINAS) if (toca({x0:q.x-q.w/2,x1:q.x+q.w/2,z0:q.z-q.d/2,z1:q.z+q.d/2},.2)) return 'Ahí hay una casa en ruinas'; for (const [a,b,m] of FIJOS) if (Math.hypot(a-x,b-z)<m+r) return 'Ahí ya hay algo'; for (const q of [TABLON,MONTON,CAMPANA]) if (Math.hypot(q.x-x,q.z-z)<1.3+r) return 'Hay que poder llegar ahí';
    if (!a.paso) { if (toca({x0:-1.1,x1:1.1,z0:4.5,z1:17},0)) return 'Tapa el camino'; for (const v of VEC) { for (let i=0;i<v.ruta.length;i++) if (lejosDe(x,z,v.ruta[i],v.ruta[(i+1)%v.ruta.length])<.55+r) return 'Por ahí pasa '+v.n; for (const p of v.pasos) for (const [a,b] of p.puntos||(Number.isFinite(p.x)?[[p.x,p.z]]:[])) if (Math.hypot(a-x,b-z)<.8+r) return 'Hay que poder llegar ahí'; } for (let i=0;i<2;i++) if (lejosDe(x,z,FUERA[i],FUERA[i+1])<.9+r) return 'Por ahí pasan los niños'; }
    for (const q of E.ado) if (q.id!==o.id&&enPueblo(q)) { const b = ADO[q.k].r*.8; if (toca({x0:q.x-b,x1:q.x+b,z0:q.z-b,z1:q.z+b},-.1)) return 'Choca con otro adorno'; } return '';
  }
  const enPueblo = q => q.x>PRADO.x+.4;
  const caja = q => { const T = TAM[q.t], [w,d] = q.g%2 ? [T.d,T.w] : [T.w,T.d]; return {w,d,x0:q.x-w/2,x1:q.x+w/2,z0:q.z-d/2,z1:q.z+d/2}; };
  // Casilla (columna global hacia el oeste y fila) y lo que hay pintado en ella
  const casilla = (x,z) => [Math.floor(PRADO.x-x),Math.floor(z-PRADO.z0)], centro = (i,j) => ({x:PRADO.x-i-.5,z:PRADO.z0+j+.5}), pintado = (E,c,i,j) => i<0||j<0||j>=PRADO.h ? 0 : +((E.capa[c][Math.floor(i/PRADO.w)]||'')[(i%PRADO.w)*PRADO.h+j]||0);
  function pinta(E,c,i,j,v) { const p = Math.floor(i/PRADO.w), n = (i%PRADO.w)*PRADO.h+j, s = (E.capa[c][p]||'').padEnd(n+1,'0'); E.capa[c][p] = (s.slice(0,n)+v+s.slice(n+1)).replace(/0+$/,''); return p; }
  // Por qué no cabe algo donde está, o '' si cabe. tipo: rec o ado. o.id: él mismo no se estorba
  function estorba(E,tipo,o) {
    if (tipo==='ado') { const e = ADO[o.k].est; if (e&&E.ado.some(q => q.k===o.k&&q.id!==o.id)) return 'Esa estatua ya está puesta'; if (enPueblo(o)) return estorbaPueblo(E,o); }
    const r = tipo==='rec' ? caja(o) : (a => ({x0:o.x-a,x1:o.x+a,z0:o.z-a,z1:o.z+a}))(ADO[o.k].r), choca = (a,m) => r.x0<a.x1+m&&r.x1>a.x0-m&&r.z0<a.z1+m&&r.z1>a.z0-m;
    if (r.x0<limite(E)+.2) return E.tierra<PRADO.n ? 'Ese terreno aún no es vuestro' : 'Aquí acaba el prado'; if (r.x1>PRADO.x-.3||r.z0<PRADO.z0+.1||r.z1>PRADO.z1-.1) return 'Se sale del prado'; if (choca({x0:-23.2,x1:-20,z0:VERJA.z0,z1:VERJA.z1},0)) return 'Tapa la entrada';
    for (const q of E.rec) if (!(tipo==='rec'&&q.id===o.id)&&choca(caja(q),tipo==='rec'?o.aire||.15:0)) return 'Choca con un recinto'; for (const q of E.ado) if (!(tipo==='ado'&&q.id===o.id)) { const a = ADO[q.k].r*(tipo==='ado'?.8:1); if (choca({x0:q.x-a,x1:q.x+a,z0:q.z-a,z1:q.z+a},tipo==='ado'?-.1:0)) return tipo==='rec'?'Hay un adorno en medio':'Choca con otro adorno'; } return '';
  }
  // El hueco libre más cercano a donde se mira
  function hueco(E,tipo,o) { for (let r=0;r<34;r+=.5) { const n = Math.max(1,Math.round(r*4)); for (let i=0;i<n;i++) { const a = i/n*6.2832, q = {...o,x:Math.round((o.x+Math.cos(a)*r)*2)/2,z:Math.round((o.z+Math.sin(a)*r)*2)/2}; if (!estorba(E,tipo,q)) return q; } } return null; }
  // Lo que se toca en un punto: un adorno antes que un recinto
  const tocado = (E,x,z) => { let m = 1.1, b = null; for (const q of E.ado) { const d = Math.hypot(q.x-x,q.z-z)-ADO[q.k].r*.6; if (d<m-.6) { m = d+.6; b = {tipo:'ado',q}; } } if (b) return b; const q = E.rec.find(q => { const r = caja(q); return x>r.x0-.2&&x<r.x1+.2&&z>r.z0-.2&&z<r.z1+.2; }); return q ? {tipo:'rec',q} : null; };

  const COME = 1800, CRIA = [0,3600,5400,9000,18000], CRECE = 3600; // segundos: entre comidas y mimos, para tener una cría según las estrellas, y para que se haga mayor
  // Reparte los animales por recintos. Hay que llamarla siempre que cambie algo de E
  function indexa(E) { // Los que llegaron antes de haber machos y hembras se reparten por raza, igual en los dos móviles
    E.nuevos = []; for (const b of [...E.bichos].sort((a,b) => a.t-b.t||(a.k<b.k?-1:1))) if (b.s!==0&&b.s!==1) { const L = E.bichos.filter(q => q.h===b.h&&q.r===b.r); b.s = L.filter(q => q.s===1).length<L.filter(q => q.s===0).length ? 1 : 0; E.nuevos.push(b); }
    const M = new Map(E.rec.map(q => [q.id,q])); for (const q of E.rec) q.b = []; E.suel = []; for (const b of E.bichos) { const q = M.get(b.c); if (q&&q.h===b.h) q.b.push(b); else E.suel.push(b); } for (const q of E.rec) { q.b.sort((a,b) => a.t-b.t||(a.k<b.k?-1:1)); q.n = q.b.reduce((m,b) => Math.max(m,nivel(b.r)),0); } E.firma = E.rec.map(q => [q.id,q.x,q.z,q.t,q.g].join()).join('/')+E.ado.map(q => q.id+q.x+','+q.z).join('/')+E.tierra; return E; }
  const de = (E,q) => q.b, hay = (E,h,r,s) => E.bichos.some(b => b.h===h&&b.r===r&&b.s===s), juntas = (E,h,r) => hay(E,h,r,0)&&hay(E,h,r,1), /* par<especie><r>: ya se han tenido los dos aquí. No se pierde aunque vuelvan a la granja */ completa = (E,h,r) => E.par.has(h+r)||juntas(E,h,r), parejas = E => Object.keys(DATA.breeds).reduce((n,h) => n+DATA.breeds[h].filter((_,r) => r&&completa(E,h,r)).length,0), /* 1: todas las razas menos las míticas, con macho y hembra; 2: todas */ especie = (E,h) => { const f = DATA.breeds[h].map((_,r) => r).filter(r => r&&!completa(E,h,r)); return !f.length ? 2 : f.every(r => nivel(r)>3) ? 1 : 0; }, busca = (E,id) => E.rec.find(q => q.id===id)||null, sueltos = E => E.suel, expuestas = E => new Set(E.bichos.map(b => b.h+b.r)).size, mayor = (E,b) => ahora(E)-b.t>=CRECE||!b.cria, talla = (E,b) => b.cria ? Math.min(1,.5+(ahora(E)-b.t)/CRECE*.5) : 1;
  const hambre = (E,q) => ahora(E)-q.com>=COME, quiere = (E,q) => ahora(E)-q.mim>=COME, contento = (E,q) => q.b.length>0&&!hambre(E,q)&&!quiere(E,q), racion = (E,q) => q.b.length*2, nivel = r => DATA.breed.tier[r]||0, precio = (E,t=0) => Math.round((3000+E.rec.length*1500)*TAM[t].c/100)*100;
  // Lo que se le manda al servidor de un recinto
  const plano = q => ({h:q.h,x:q.x,z:q.z,t:q.t,g:q.g,v:q.v,s:q.s,d:q.d,e:q.e,f:q.f});
  // Crían solos: un macho y una hembra mayores de la misma raza, sitio libre y que hayan comido en el último día. Si hay varias parejas, por turnos. Sale siempre de la misma raza
  const pareja = (E,q) => { const n = {}; for (const b of q.b) if (mayor(E,b)) n[b.r] = (n[b.r]||0)|1<<b.s; const L = Object.keys(n).filter(r => n[r]===3).map(Number).sort((a,b) => a-b); return L.length ? L[q.cri%L.length] : -1; };
  function cria(E,q) { if (q.b.length<2||q.b.length>=CABEN||ahora(E)-q.com>86400||!q.cri) return null; const r = pareja(E,q); return r<0 ? null : q.cri+CRIA[nivel(r)]-ahora(E); }
  // El sexo sale de la hora de la cría anterior: los dos ven el mismo
  const sale = (q,r) => { const v = Math.sin(q.cri*.7391+r)*43758.5453; return v-Math.floor(v)<.5 ? 0 : 1; };
  // La cría que toca. Su número sale de lo que ya saben los dos, así que aunque la apunten a la vez es una sola
  const nace = (E,q) => { const r = pareja(E,q); return {k:('n'+q.id.slice(-3)+q.cri.toString(36)).padEnd(10,'0').slice(0,10), h:q.h, r, n:'', de:'', c:q.id, t:q.cri+CRIA[nivel(r)], cria:1, s:sale(q,r)}; };

  // La excursión: ocho niños que entran por la carretera a ver la colección. Todo sale de la hora de la campana, así que los dos ven a los mismos niños en los mismos sitios
  const EXC = {dura:280, cada:900, n:12, min:2}, PREG = ['¿Cómo se llama esta raza?','¿Puedo tocarlo?','¿Muerde?','¿De dónde es?','¡Quiero uno en casa!','¿Por qué es así?'];
  const va = E => { const s = ahora(E)-E.visita; return E.visita&&s>=0&&s<EXC.dura ? s : -1; }, atendido = (E,i) => E.visita>0&&E.pedidos[i]>=E.visita, atendidos = E => E.pedidos.filter((_,i) => atendido(E,i)).length;
  const acabada = E => E.visita>0&&(atendidos(E)>=EXC.n||ahora(E)>=E.visita+EXC.dura), contentos = E => E.rec.filter(q => contento(E,q)).length, puede = E => hecha(E,'escuela')&&ahora(E)-E.visita>=EXC.cada&&contentos(E)>=EXC.min;
  // Por dónde se anda en el prado, sorteando lo que haya puesto cada uno. Se rehace solo cuando se mueve algo
  let red = {f:''}; const H = PRADO.h;
  function camino0(E,ini) { // árbol de caminos más cortos desde una casilla
    const N = red.n, P = new Int32Array(N*H).fill(-2), Q = [ini]; P[ini] = -1; for (let u=0;u<Q.length;u++) { const c = Q[u], i = Math.floor(c/H), j = c%H; for (const [a,b] of [[1,0],[0,1],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]) { const x = i+a, z = j+b, n = x*H+z; if (x<0||x>=N||z<0||z>=H||P[n]!==-2||red.no[n]||a&&b&&(red.no[i*H+z]||red.no[x*H+j])) continue; P[n] = c; Q.push(n); } } return P;
  }
  function rutas(E) {
    if (red.f===E.firma) return red; const N = PRADO.w*E.tierra, no = new Uint8Array(N*H); red = {f:E.firma,n:N,no,de:new Map(),fr:new Map()}; const tapa = (r,m) => { for (let i=Math.max(0,Math.floor(PRADO.x-r.x1-m));i<=Math.min(N-1,Math.floor(PRADO.x-r.x0+m));i++) for (let j=Math.max(0,Math.floor(r.z0-m-PRADO.z0));j<=Math.min(H-1,Math.floor(r.z1+m-PRADO.z0));j++) { const c = centro(i,j); if (c.x>r.x0-m&&c.x<r.x1+m&&c.z>r.z0-m&&c.z<r.z1+m) no[i*H+j] = 1; } };
    for (const q of E.rec) tapa(caja(q),.32); for (const q of E.ado) { const A = ADO[q.k]; if (!A.paso) tapa({x0:q.x-A.r,x1:q.x+A.r,z0:q.z-A.r,z1:q.z+A.r},.1); } red.ini = 24; no[24] = 0; red.pu = camino0(E,24); return red;
  }
  // Las casillas desde las que se ve un recinto, primero las de delante
  function frentes(E,q) { const R = rutas(E); let L = R.fr.get(q.id); if (L) return L; L = []; const r = caja(q), [i1,j0] = casilla(r.x0-1.3,r.z0-1.3), [i0,j1] = casilla(r.x1+1.3,r.z1+1.3); for (let i=Math.max(0,i0);i<=Math.min(R.n-1,i1);i++) for (let j=Math.max(0,j0);j<=Math.min(H-1,j1);j++) { const n = i*H+j, c = centro(i,j); if (R.pu[n]===-2) continue; L.push({n,...c,p:(c.z>r.z1?0:c.z<r.z0?20:8)+Math.abs(c.x-q.x)+Math.abs(c.z-r.z1)}); } L.sort((a,b) => a.p-b.p||a.n-b.n); R.fr.set(q.id,L = L.slice(0,4)); return L; }
  // De la casilla a a la b, en línea recta por donde se pueda
  function tramo(E,a,b) {
    const R = rutas(E), k = a+'>'+b; if (R.de.has(k)) return R.de.get(k); const P = a===R.ini ? R.pu : camino0(E,a), C = []; for (let n=b,g=0;n>=0&&g<4000;n=P[n],g++) C.unshift([Math.floor(n/H),n%H]); const ve = ([a,b],[c,d]) => { const n = Math.ceil(Math.hypot(c-a,d-b)*4); for (let i=0;i<=n;i++) { const x = a+(c-a)*i/n, z = b+(d-b)*i/n; for (const [e,f] of [[.3,.3],[-.3,.3],[.3,-.3],[-.3,-.3]]) if (R.no[Math.round(x+e)*H+Math.round(z+f)]) return false; } return true; };
    const O = [C[0]]; for (let i=1;i<C.length;i++) if (i===C.length-1||!ve(O.at(-1),C[i+1])) O.push(C[i]); const L = O.map(([i,j]) => { const c = centro(i,j); return [c.x,c.z]; }); if (R.de.size>300) R.de.clear(); R.de.set(k,L); return L;
  }
  function niños(E) {
    const s = E.visita ? ahora(E)-E.visita : -1; if (s<0||s>EXC.dura+24) return []; const R = rutas(E), L = E.rec.filter(q => q.b.length&&frentes(E,q).length); if (!L.length) return []; const OUT = [], largo = R => { let l = 0; for (let i=1;i<R.length;i++) l += Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]); return l; };
    const mira = (w,i) => { const q = L[(w*5+w+E.visita%97)%L.length], F = frentes(E,q), c = F[i%4%F.length], u = Math.floor(i%4/F.length)*.45+(i>3?.25:0); return {n:c.n,x:c.x+u,z:c.z+(i>3?.3:0),a:Math.atan2(q.x-c.x,q.z-c.z)}; }, sigue = (R,d) => { for (let j=0;j<R.length-1;j++) { const [a,b] = [R[j],R[j+1]], l = Math.hypot(b[0]-a[0],b[1]-a[1]); if (d<l) return {x:a[0]+(b[0]-a[0])*d/l,z:a[1]+(b[1]-a[1])*d/l,a:Math.atan2(b[0]-a[0],b[1]-a[1]),go:1}; d -= l; } return null; };
    // Si queda lejos van más deprisa: siempre llegan antes de tener algo que preguntar
    const anda = (R,s,m) => s<0 ? {x:R[0][0],z:R[0][1],go:0} : sigue(R,s*Math.max(4.2,largo(R)/m)), FUERA = [[0,16.6],[-5,12.5],[-20,12.5]];
    for (let i=0;i<8;i++) { const A = mira(i,i), F = i<4 ? mira(8+i,i) : A, c = i<4&&s>=150, fin = c ? F : A;
      let o; if (s>=EXC.dura) { o = anda([[fin.x,fin.z],...tramo(E,R.ini,fin.n).slice().reverse(),...FUERA.slice().reverse()],s-EXC.dura-i*.3,20); if (!o) continue; } else if (c) o = anda([[A.x,A.z],...tramo(E,A.n,F.n),[F.x,F.z]],s-150,20); else { if (s<i*.6) continue; o = anda([...FUERA,...tramo(E,R.ini,A.n),[A.x,A.z]],s-i*.6,20); }
      if (o) { OUT.push({i,...o,a:o.a||0}); continue; } const w = c ? 8+i : i, pide = s>=(c ? 172+i*9 : 26+i*13)&&!atendido(E,w) ? {w,txt:PREG[(w+E.visita)%PREG.length]} : null; OUT.push({i,x:fin.x,z:fin.z,a:fin.a,go:0,pide}); } return OUT;
  }
  // Lo que se puede llevar: con estrella, mayor, sin encargo ni suelto por la finca, y dejando siempre uno en casa
  const elegibles = (S,h,r) => Sim.folkOf(S,h).filter(o => Sim.rank(h,o)===r&&!o.old&&!o.free&&(h==='hen' ? o.age>=1 : (o.g??1)>=1)), lleva = S => Object.keys(DATA.breeds).flatMap(h => Sim.folkOf(S,h).length<2 ? [] : DATA.breeds[h].map((_,r) => ({h,r})).filter(q => nivel(q.r)).flatMap(q => [0,1].map(s => ({...q,s,n:elegibles(S,h,q.r).filter(o => o.s===s).length}))).filter(q => q.n));
  function saca(S,h,r,s) { const L = Sim.folkOf(S,h), o = elegibles(S,h,r).filter(o => o.s===s).sort((a,b) => (a.love||0)-(b.love||0))[0]; if (!o||L.length<2) return null; L.splice(L.indexOf(o),1); return {k:o.u||Sim.uid(),h,r,n:String(o.name||'').replace(/[^\p{L} ]/gu,'').slice(0,12),t:0,s,o}; }
  // Un animal del pueblo a la granja. Si ya está allí (se repitió el aviso), no se mete dos veces
  const cabe = (S,h) => { const n = Sim.folkOf(S,h).length; return n>0&&n<(h==='hen' ? Sim.coop(S).cap : Sim.penCap(S,h)); };
  function mete(S,b,g=1) { const L = Sim.folkOf(S,b.h); if (L.some(o => o.u===b.k)) return; const m = L[0]||{x:0,z:0,a:0}, o = {x:m.x,z:m.z,a:m.a,tx:null,tz:null,w:1,k:0,pet:Math.random()*10,u:b.k,s:b.s===1?1:0}; if (b.h==='hen') Object.assign(o,{k:Sim.henK(b.r),age:g,prog:0,eat:0}); else { Object.assign(o,{r:b.r,g}); if (b.h==='sheep') o.wool = 0; else o.m = 0; } if (b.n) o.name = b.n; L.push(o); if (!S.found.includes(b.h+b.r)) S.found.push(b.h+b.r); Sim.ficha(S,b.h,b.r,o.s,o); }
  // Si una copia vieja de la partida aún tiene un animal que ya está en el pueblo, se quita de la granja
  function repetidos(S,E) { const p = mio(S).pend; let n = 0; for (const b of E.bichos) { if (b.cria||p.some(o => o.k===b.k)) continue; const L = Sim.folkOf(S,b.h), i = L.findIndex(o => o.u===b.k); if (i>=0) { L.splice(i,1); n++; } } return n; }

  // ---- Andar ----
  const RUINAS = [{x:16.4,z:-9.6,w:4.6,d:3},{x:0,z:-10.4,w:5.4,d:3},{x:-16.6,z:-8.8,w:3.8,d:3.2}]; // lo que se levantará en otros capítulos
  let mm = {f:'',L:[]}; const delPrado = E => { if (mm.f!==E.firma) mm = {f:E.firma,L:[...E.rec.map(caja),...E.ado.filter(q => !ADO[q.k].paso).map(q => { const r = ADO[q.k].r*.85; return {x0:q.x-r,x1:q.x+r,z0:q.z-r,z1:q.z+r}; })]}; return mm.L; };
  // p: quien anda. Del prado solo cuenta lo que tiene cerca
  function muros(E,p) {
    const M = RUINAS.map(r => ({x0:r.x-r.w/2,x1:r.x+r.w/2,z0:r.z-r.d/2,z1:r.z+r.d/2})); M.push({x0:TABLON.x-1.1,x1:TABLON.x+1.1,z0:TABLON.z-1.25,z1:TABLON.z-.85}); if (enMarcha(E)) M.push({x0:MONTON.x-1,x1:MONTON.x+1,z0:MONTON.z-1.5,z1:MONTON.z-.7});
    for (const k in SITIO) { const n = FASES.findIndex(f => f.k===k)+1, s = estado(E,n), r = SITIO[k].r; if (r&&(k!=='fuente'||s==='hecha'||s==='marcha')) M.push(r); } if (hecha(E,'huerto')) M.push({x0:10.4,x1:15.4,z0:3.9,z1:8.1}); const V = VERJA; if (hecha(E,'escuela')) { M.push({x0:V.x-.2,x1:V.x+.2,z0:-14,z1:V.z0},{x0:V.x-.2,x1:V.x+.2,z0:V.z1,z1:19}); M.push({x0:-160,x1:limite(E),z0:-14,z1:19}); for (const r of delPrado(E)) if (r.x0<p.x+1.5&&r.x1>p.x-1.5&&r.z0<p.z+1.5&&r.z1>p.z-1.5) M.push(r); } else { M.push({x0:-23,x1:-20.6,z0:-14,z1:19}); for (const r of delPrado(E)) if (r.x0<p.x+1.5&&r.x1>p.x-1.5&&r.z0<p.z+1.5&&r.z1>p.z-1.5) M.push(r); } return M;
  }
  const push = (p,w,r) => { const x = Math.max(w.x0,Math.min(w.x1,p.x)), z = Math.max(w.z0,Math.min(w.z1,p.z)), dx = p.x-x, dz = p.z-z, d = Math.hypot(dx,dz); if (d>=r) return; if (d>1e-4) { p.x = x+dx/d*r; p.z = z+dz/d*r; return; } const L = [[p.x-w.x0,-1,0],[w.x1-p.x,1,0],[p.z-w.z0,0,-1],[w.z1-p.z,0,1]].sort((a,b) => a[0]-b[0])[0]; p.x += L[1]*(L[0]+r); p.z += L[2]*(L[0]+r); };
  function anda(p,dt,ix,iz,v,M) {
    const m = Math.min(1,Math.hypot(ix,iz)); p.v = m>.05 ? m : 0; if (!p.v) return; const l = Math.hypot(ix,iz); p.x += ix/l*v*m*dt; p.z += iz/l*v*m*dt; let d = Math.atan2(ix,iz)-p.a; d = Math.atan2(Math.sin(d),Math.cos(d)); p.a += d*Math.min(1,dt*14);
    for (let i=0;i<2;i++) for (const w of M) push(p,w,.42); p.x = Math.max(MUNDO.x0,Math.min(MUNDO.x1,p.x)); p.z = Math.max(MUNDO.z0,Math.min(MUNDO.z1,p.z));
  }

  // ---- Lo que llega de fuera ----
  const REAL = v => Number.isFinite(v) ? v : 0, cosas = o => { const r = {}; for (const g in o&&typeof o==='object'?o:{}) if (Object.hasOwn(DATA.goods,g)) r[g] = num(o[g]); return r; };
  // Convierte la respuesta del servidor en E. Solo pasa lo conocido. null si no vale
  function lee(r) {
    if (!r||typeof r!=='object'||!Number.isFinite(r.ahora)||!Array.isArray(r.fases)) return null; const d = r.datos&&typeof r.datos==='object' ? r.datos : {}, o = r.otro;
    const E = {id:num(r.id), dif:r.ahora-Date.now()/1000, hechas:num(r.hechas), con:{codigo:String(r.con&&r.con.codigo||'').slice(0,12),nombre:String(r.con&&r.con.nombre||'').slice(0,16)}, datos:{}, otro:null,
      fases:r.fases.filter(f => f&&FASES[f.n-1]).map(f => ({n:num(f.n), pide:cosas(f.pide), cada:cosas(f.cada), mio:cosas(f.mio), suyo:cosas(f.suyo), precio:num(f.precio), eur_mio:num(f.eur_mio), eur_suyo:num(f.eur_suyo), dura:Math.max(1,num(f.dura)), ayudas:num(f.ayudas), empieza:REAL(f.empieza), acaba:REAL(f.acaba)}))};
    for (const v of VEC) E.datos[v.id] = Math.min(v.pasos.length,num(d[v.id]));
    const T = r.ahora+60, hora = v => Math.min(T,num(v)), raza = q => q&&typeof q==='object'&&Object.hasOwn(DATA.breeds,q.h)&&Number.isInteger(q.r)&&q.r>0&&q.r<DATA.breeds[q.h].length; E.visita = hora(d.vis);
    const ent = (v,m) => Math.min(m,num(v)), X = v => Math.max(MUNDO.x0,Math.min(MUNDO.x1,Math.round(REAL(v)*2)/2)), Z = v => Math.max(MUNDO.z0,Math.min(MUNDO.z1,Math.round(REAL(v)*2)/2)); E.tierra = Math.max(1,ent(d.tierra,PRADO.n)); E.rec = []; E.ado = []; E.capa = {cam:[],val:[],flo:[]};
    for (const c of Object.keys(d).sort()) { const q = d[c]; if (/^rec[a-z0-9]{8}$/.test(c)) { if (!q||typeof q!=='object'||!Object.hasOwn(DATA.breeds,q.h)||E.rec.length>=TOPE.rec) continue; const id = c.slice(3); E.rec.push({id,h:q.h,x:X(q.x),z:Z(q.z),t:ent(q.t,TAM.length-1),g:ent(q.g,1),v:ent(q.v,5),s:ent(q.s,5),d:ent(q.d,8),e:ent(q.e,8),f:ent(q.f,8),com:hora(d['com'+id]),mim:hora(d['mim'+id]),cri:hora(d['cri'+id])}); }
      else if (/^ado[a-z0-9]{8}$/.test(c)) { if (q&&typeof q==='object'&&Object.hasOwn(ADO,q.k)&&E.ado.length<TOPE.ado) E.ado.push({id:c.slice(3),k:q.k,x:X(q.x),z:Z(q.z),g:ent(q.g,3)}); } else if (/^(cam|val|flo)[0-7]$/.test(c)&&q&&typeof q.s==='string'&&/^[0-6]{0,420}$/.test(q.s)) E.capa[c.slice(0,3)][+c[3]] = q.s; }
    E.fac = {}; for (const k of [...CASAS,'plaza']) { const q = d['fac'+k], o = E.fac[k] = {}; if (q&&typeof q==='object') for (const c in k==='plaza'?PLAZA:FAC) { const L = (k==='plaza'?PLAZA:FAC)[c]; o[c] = ent(q[c],(L.c||L.t).length-1); } }
    E.sale = {}; E.bichos = []; E.par = new Set(Object.keys(d).filter(c => /^par[a-z]+\d+$/.test(c)).map(c => c.slice(3)));
    for (const c in d) if (/^b[a-z0-9]{10}$/.test(c)&&raza(d[c])) { const q = d[c]; E.bichos.push({k:c.slice(1),h:q.h,r:q.r,c:String(q.c||'').replace(/[^a-z0-9]/g,'').slice(0,8),n:String(q.n||'').replace(/[^\p{L} ]/gu,'').slice(0,12),de:String(q.de||'').replace(/[^A-Z0-9]/g,'').slice(0,12),t:hora(q.t),cria:q.cria?1:0,s:q.s===1?1:q.s===0?0:undefined}); } else if (/^s[a-z0-9]{10}$/.test(c)&&Number.isFinite(d[c])) E.sale[c.slice(1)] = d[c]; E.pedidos = Array.from({length:EXC.n},(_,i) => hora(d['ped'+i]));
    if (o&&REAL(o.hace)<20) { const l = o.look||{}; E.otro = {x:Math.max(MUNDO.x0,Math.min(MUNDO.x1,REAL(o.x))), z:Math.max(MUNDO.z0,Math.min(MUNDO.z1,REAL(o.z))), a:REAL(o.a), tabla:o.tabla?1:0, saluda:num(o.saluda), hace:REAL(o.hace), look:{sex:l.sex==='h'?'h':'m',skin:Math.min(5,num(l.skin)),hair:Math.min(6,num(l.hair)),ropa:Math.min(5,num(l.ropa))}}; }
    return indexa(E);
  }
  // Lo que se le manda al servidor para abrir la fase n
  const abre = n => { const f = FASES[n-1]; return {n, clave:f.k, pide:f.pide, cada:f.cada, precio:f.precio, dura:f.dura*60}; };

  const API = {hecha, FAC, PLAZA, CASAS, DECO, enPueblo, estatuas, hayRaza, PRADO, TIERRA, limite, TOPE, TAM, PINTA, ADO, caja, casilla, centro, pintado, pinta, estorba, hueco, tocado, indexa, plano, pareja, rutas, frentes, CABEN, VERJA, CAMPANA, ESTILO, COME, de, busca, sueltos, expuestas, mayor, talla, hay, juntas, completa, parejas, especie, hambre, quiere, contento, racion, CRIA, CRECE, nivel, precio, cria, nace, EXC, va, atendido, atendidos, acabada, contentos, puede, niños, elegibles, lleva, saca, cabe, mete, repetidos, NOMBRE, MUNDO, ENTRADA, SALIDA, TABLON, MONTON, SITIO, FASES, CAPITULOS, VEC, VI, RUINAS, MAIZ, ahora, fila, hechas, estado, enMarcha, juntando, esperando, siguiente, falta, hucha, avance, mio, tengo, aparta, resuelve, paso, vive, vecinos, mision, rutina, frase, llegada, muros, anda, lee, abre}; return API;
})();
if (typeof module!=='undefined') module.exports = {Pueblo};
