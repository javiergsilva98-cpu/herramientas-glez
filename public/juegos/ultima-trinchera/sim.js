// Reglas del juego. Sin DOM: también se ejecuta en Node para equilibrar las oleadas.
// Unidades: casillas y segundos. El estado G es JSON puro, así se puede guardar en cualquier momento.
// ---- Niveles: campo abierto en cuadrícula, sin camino. Los enemigos van por la ruta más directa a la
// salida que les quede más cerca, según los obstáculos y las defensas que haya en ese momento.
// El nivel 1 está hecho a mano; los demás se generan siempre igual a partir de su número.
// Si cambias mapas ya publicados, sube MAP_REV: las partidas guardadas se adaptan en migrate().
const LEVELS = 50, MAP_REV = 3, COLS = 15, ROWS = 11;
const GATES = [[0,1,2],[4,5,6],[8,9,10]];       // filas de las entradas (columna 0) y de las salidas (última)
const wavesOf = n => n < 0 ? TUT[-n-1].waves.length : 25+Math.round(175*(n-1)/(LEVELS-1));      // de 25 a 200
// Cinco zonas de diez niveles. walls: cuántos muros sueltos; flat: proporción de muros horizontales; len: longitud
const ZONES = [
  {id:'campo',    name:'Campo',         walls:[2,4], flat:.55, len:[3,5], crates:[1,3], drums:[1,3], blocks:[1,2]},
  {id:'desierto', name:'Desierto',      walls:[1,2], flat:.5,  len:[3,4], crates:[0,2], drums:[0,2], blocks:[6,10]},
  {id:'nieve',    name:'Nieve',         walls:[3,4], flat:.85, len:[4,6], crates:[1,3], drums:[1,2], blocks:[1,3]},
  {id:'ciudad',   name:'Ciudad',        walls:[0,1], flat:.5,  len:[3,4], crates:[1,2], drums:[1,3], blocks:[0,2], houses:[4,6]},
  {id:'base',     name:'Base enemiga',  walls:[4,6], flat:.35, len:[3,6], crates:[2,4], drums:[2,4], blocks:[0,1]},
];
const zoneOf = n => ZONES[Math.max(0, Math.min(ZONES.length-1, Math.floor((n-1)/10)))];
const at = (x,y) => y*COLS+x, inside = (x,y) => x>=0 && y>=0 && x<COLS && y<ROWS;
function prng(seed) { let a = (seed*2654435761)>>>0; return () => { a = (a+0x6D2B79F5)|0; let t = Math.imul(a^(a>>>15), 1|a); t = (t+Math.imul(t^(t>>>7), 61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
function solidOf(m) {
  const S = new Uint8Array(COLS*ROWS);
  for (const w of m.walls) for (let x=w.x0;x<=w.x1;x++) for (let y=w.y0;y<=w.y1;y++) S[at(x,y)] = 1;
  for (const h of m.houses||[]) for (let x=h.x;x<h.x+h.w;x++) for (let y=h.y;y<h.y+h.h;y++) S[at(x,y)] = 1;
  for (const [x,y] of [...m.crates,...m.drums,...m.blocks]) S[at(x,y)] = 1;
  return S;
}
const FIRST = {
  walls:[{x0:3,x1:3,y0:1,y1:3},{x0:3,x1:3,y0:7,y1:9},{x0:5,x1:9,y0:3,y1:3},{x0:6,x1:10,y0:7,y1:7}],
  crates:[[3,0],[7,5],[10,1],[5,9]], drums:[[3,10],[7,4],[11,5],[8,10]], blocks:[[12,3],[12,8]],
};
// Tutoriales: niveles -1 a -5. Cada uno presenta un arma y se juega siempre con el mismo equipo, sin contar
// el árbol ni las mejoras del jugador. Oleadas: [enemigo, cuántos, segundos que tardan en salir, retraso]
const ONE = [[4,5,6]];
const TUT = [
  {name:'Fusileros', about:'Colocar torretas y frenar el paso', open:['fusil'], money:250, gates:ONE,
    map:{walls:[{x0:4,x1:4,y0:0,y1:3},{x0:4,x1:4,y0:7,y1:10},{x0:9,x1:9,y0:1,y1:5}], crates:[[9,0]], drums:[[7,9]], blocks:[]},
    waves:[[['recluta',4]],[['recluta',6]],[['recluta',8]],[['recluta',10]],[['recluta',14,11]]]},
  {name:'Nido de ametralladora', about:'Mejorar y vender torretas', open:['fusil','mg'], money:300, gates:ONE,
    map:{walls:[{x0:3,x1:3,y0:1,y1:4},{x0:3,x1:3,y0:7,y1:9},{x0:6,x1:10,y0:5,y1:5}], crates:[[3,0],[8,9]], drums:[[3,10],[11,2]], blocks:[]},
    waves:[[['recluta',7]],[['recluta',10]],[['recluta',13]],[['recluta',10],['cabo',2,4,3]],[['recluta',14],['sargento',1,0,4]],[['recluta',16],['cabo',5,8,2]]]},
  {name:'Granadero', about:'Daño en zona y adelantar oleadas', open:['fusil','mg','granadero'], money:300, gates:GATES,
    map:{walls:[{x0:4,x1:4,y0:0,y1:3},{x0:4,x1:4,y0:7,y1:10},{x0:7,x1:10,y0:3,y1:3},{x0:7,x1:10,y0:8,y1:8}], crates:[[11,5]], drums:[[6,1]], blocks:[]},
    waves:[[['recluta',8,3]],[['recluta',10,3]],[['recluta',14,4]],[['recluta',10,3],['cabo',4,3,4]],[['recluta',12,4],['jeep',2,3,5]],[['cabo',10,4]],[['recluta',18,4],['cabo',8,4,5]]]},
  {name:'Mortero', about:'Largo alcance y a quién apuntar', open:['fusil','mg','granadero','mortero'], money:330, gates:GATES,
    map:{walls:[{x0:3,x1:3,y0:0,y1:6},{x0:7,x1:7,y0:4,y1:10},{x0:10,x1:10,y0:0,y1:5}], crates:[[3,9],[12,8]], drums:[[3,10]], blocks:[]},
    waves:[[['recluta',8]],[['recluta',12,6]],[['recluta',10,5],['cabo',3,4,3]],[['recluta',14,6],['franco',2,4,4]],[['cabo',9,6],['sargento',1]],[['recluta',18,6],['cabo',4,4,3]],[['cabo',10,7],['capitan',1,0,3]],[['recluta',16,6],['cabo',10,6,2],['sargento',2,4,4]]]},
  {name:'Cañón antitanque', about:'Vehículos blindados, velocidad y pausa', open:['fusil','mg','granadero','mortero','at'], money:400, gates:GATES,
    map:{walls:[{x0:4,x1:4,y0:1,y1:4},{x0:4,x1:4,y0:8,y1:10},{x0:7,x1:11,y0:4,y1:4},{x0:6,x1:9,y0:8,y1:8}], crates:[[4,0],[11,9]], drums:[[8,1]], blocks:[]},
    waves:[[['recluta',8]],[['carro',1],['recluta',6]],[['recluta',14]],[['carro',2,6],['cabo',4]],[['cabo',10],['sargento',1,0,4]],[['blindado',1],['recluta',12]],[['carro',2,5],['cabo',8]],[['cabo',14],['sargento',2,4,3]],[['carro',3,8],['recluta',14]],[['pesado',1,0,3],['carro',2,7],['cabo',10]]]},
];
let MAP = null, SOLID = null; const maps = [];
function useLevel(n) { MAP = maps[n] ||= n < 0 ? {...TUT[-n-1].map, id:n, gates:TUT[-n-1].gates, exits:TUT[-n-1].gates} : n === 1 ? {...FIRST, id:1, gates:GATES, exits:GATES} : makeMap(n); SOLID = MAP.solid ||= solidOf(MAP); }
function makeMap(n) {
  let best = null, score = -1e9; const Z = zoneOf(n);
  for (let k=0;k<90;k++) {
    const R = prng(n*1009+k*37), int = (a,b) => a+Math.floor(R()*(b-a+1)), m = {id:n, gates:GATES, exits:GATES, walls:[], crates:[], drums:[], blocks:[], houses:[]}, used = new Set();
    const free = (x,y) => x>=2 && x<=12 && y>=0 && y<ROWS && !used.has(at(x,y)), take = (x,y) => used.add(at(x,y));
    const wall = (x0,y0,x1,y1) => { for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) if (!free(x,y)) return; for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) take(x,y); m.walls.push({x0,x1,y0,y1}); };
    // Una barrera casi completa cerca de la entrada junta a la tropa en un hueco
    const bx = int(3,5), gap = int(1,7), gw = int(2,3);
    for (const [a,b] of [[0,gap-1],[gap+gw,ROWS-1]]) if (b-a>=2) { const top = a===0, y0 = top?a+1:a, y1 = top?b:b-1; if (y1>=y0) wall(bx,y0,bx,y1); const e = top?0:ROWS-1; take(bx,e); (R()<.5?m.crates:m.drums).push([bx,e]); }
      else for (let y=a;y<=b;y++) { take(bx,y); m.crates.push([bx,y]); }
    if (Z.houses) for (let i=int(...Z.houses);i>0;i--) { const w=int(1,3), h=w===1?2:int(1,2), x=int(bx+2,12-w+1), y=int(0,ROWS-h); let ok=true; for (let a=x-1;a<=x+w;a++) for (let b=y-1;b<=y+h;b++) if (used.has(at(a,b))&&inside(a,b)) ok=false; if (ok) { for (let a=x;a<x+w;a++) for (let b=y;b<y+h;b++) take(a,b); m.houses.push({x,y,w,h}); } }
    for (let i=int(...Z.walls);i>0;i--) { const L=int(...Z.len); if (R()<Z.flat) { const x=int(bx+2,12-L+1), y=int(1,9); wall(x,y,x+L-1,y); } else { const x=int(bx+2,12), y=int(0,ROWS-L); wall(x,y,x,y+L-1); } }
    for (const [list,c] of [[m.crates,Z.crates],[m.drums,Z.drums],[m.blocks,Z.blocks]]) for (let i=int(...c);i>0;i--) { const x=int(bx+1,12), y=int(0,10); if (free(x,y)) { take(x,y); list.push([x,y]); } }
    SOLID = solidOf(m); const F = flood([]);
    let ok = true, open = 0; for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) if (!SOLID[at(x,y)]) { open++; if (F.D[at(x,y)] > 1e8) ok = false; }
    if (!ok || open < 105) continue;
    const seen = {}; let len = 0; for (const g of GATES) { let c = [0,g[1]]; len += F.D[at(...c)]; while (c) { seen[c] = (seen[c]||0)+1; c = nextCell(F, c[0], c[1]); } }
    const shared = Object.values(seen).filter(v => v===3).length, sc = Math.min(shared,9)*1.5 - Math.abs(len/3-19)*1.2 + R()*3;
    if (shared >= 5 && sc > score) { score = sc; best = m; }
  }
  return best || {...FIRST, id:n, gates:GATES, exits:GATES};
}

// Distancia de cada casilla a la salida (Dijkstra en 8 direcciones, sin cortar esquinas)
const DIRS = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
function flood(towers, extra) {
  const wall = SOLID.slice(); for (const t of towers) wall[at(t.x,t.y)] = 1; if (extra) wall[at(extra[0],extra[1])] = 1;
  const D = new Float64Array(COLS*ROWS).fill(1e9), Q = [];
  for (const y of MAP.exits.flat()) { D[at(COLS-1,y)] = 0; Q.push([0,COLS-1,y]); }
  while (Q.length) {
    let b = 0; for (let i=1;i<Q.length;i++) if (Q[i][0]<Q[b][0]) b = i;
    const [d,x,y] = Q[b]; Q[b] = Q[Q.length-1]; Q.pop(); if (d > D[at(x,y)]) continue;
    for (const [dx,dy,c] of DIRS) { const X=x+dx,Y=y+dy; if (!inside(X,Y)||wall[at(X,Y)]||(dx&&dy&&(wall[at(X,y)]||wall[at(x,Y)]))) continue;
      const n = d+c; if (n < D[at(X,Y)]-1e-4) { D[at(X,Y)] = n; Q.push([n,X,Y]); } }
  }
  return {D, wall};
}
let cache = {};
function field(G) { if (cache.G !== G || cache.v !== G.fv) cache = {G, v:G.fv, f:flood(G.towers)}; return cache.f; }
function nextCell(F, x, y) {
  let best = null, b = F.D[at(x,y)];
  for (const [dx,dy,c] of DIRS) { const X=x+dx,Y=y+dy; if (!inside(X,Y)||F.wall[at(X,Y)]||(dx&&dy&&(F.wall[at(X,y)]||F.wall[at(x,Y)]))) continue;
    const n = F.D[at(X,Y)]+c*.001; if (n < b-1e-4) { b = n; best = [X,Y]; } }
  return best;
}
// ¿Se puede ir en línea recta de (x,y) a (X,Y) sin rozar nada?
function clear(F, x, y, X, Y) {
  const n = Math.ceil(Math.hypot(X-x,Y-y)/.2), m = .3;
  for (let i=1;i<=n;i++) { const px=x+(X-x)*i/n, py=y+(Y-y)*i/n;
    for (const [a,b] of [[-m,-m],[m,-m],[-m,m],[m,m]]) { const cx=Math.floor(px+a), cy=Math.floor(py+b); if (cy<0||cy>=ROWS||cx>=COLS||(cx>=0&&F.wall[at(cx,cy)])) return false; } }
  return true;
}
const ENEMIES = {
  recluta:   {name:'Recluta', hp:84, speed:.95, armor:0, reward:8, inf:1, r:.2, info:'Poca vida, pero vienen muchos.', best:'Fusileros o nido de ametralladora'},
  cabo:      {name:'Cabo', hp:190, speed:.9, armor:0, reward:13, inf:1, r:.2, info:'Lleva chaleco: aguanta el doble que un recluta.', best:'Nido de ametralladora'},
  sargento:  {name:'Sargento', hp:380, speed:.9, armor:0, reward:29, inf:1, r:.2, info:'Los soldados cercanos corren más y resisten mejor. Elimínalo pronto.', best:'Nido de ametralladora'},
  franco:    {name:'Francotirador', hp:240, speed:.85, armor:0, reward:26, inf:1, r:.2, info:'Se detiene y deja una defensa sin disparar unos segundos.', best:'Mortero, que le gana en alcance'},
  capitan:   {name:'Capitán', hp:840, speed:.7, armor:0, reward:72, inf:1, r:.22, info:'Pide refuerzos por radio mientras siga vivo.', best:'Nido de ametralladora mejorado'},
  jeep:      {name:'Todoterreno', hp:190, speed:2, armor:1, reward:18, r:.36, info:'Muy rápido: los morteros y la artillería suelen fallar.', best:'Nido de ametralladora'},
  blindado:  {name:'Blindado ligero', hp:520, speed:.85, armor:2, reward:40, r:.48, info:'Las balas apenas lo dañan. Al destruirlo bajan cuatro cabos.', best:'Cañón antitanque o mortero'},
  carro:     {name:'Carro de combate', hp:640, speed:.6, armor:4, reward:45, r:.55, info:'Las balas rebotan. Necesitas cañones antitanque o artillería.', best:'Cañón antitanque'},
  pesado:    {name:'Carro pesado', hp:4600, speed:.38, armor:5, reward:400, r:.68, info:'Blindaje máximo y muchísima vida.', best:'Varios cañones antitanque'},
};

// lv: valores por nivel. pen = penetración, se compara con el blindaje del enemigo
const TOWERS = {
  fusil: {area:0, name:'Fusileros', short:'Fusileros', cost:60, info:'Baratos y fiables contra infantería.',
    lv:[{dmg:13,cd:.62,range:2.3,pen:1},{dmg:16,cd:.42,range:2.5,pen:1,up:60},{dmg:23,cd:.33,range:2.8,pen:2,up:120}]},
  mg: {area:0, name:'Nido de ametralladora', short:'Nido MG', cost:130, info:'Ráfagas que frenan oleadas de infantería.',
    lv:[{dmg:8,cd:.13,range:2.4,pen:1},{dmg:11,cd:.12,range:2.6,pen:1,up:120},{dmg:15,cd:.1,range:2.8,pen:2,up:220}]},
  tirador: {area:0, name:'Tirador de élite', short:'Tirador', cost:180, info:'Muchísimo alcance. Contra mandos y francotiradores.',
    lv:[{dmg:150,cd:1.9,range:4.6,pen:2},{dmg:230,cd:1.7,range:5.2,pen:2,up:150},{dmg:340,cd:1.5,range:5.8,pen:3,up:260}]},
  at: {area:0, name:'Cañón antitanque', short:'Antitanque', cost:210, info:'Perfora cualquier blindaje. Poco útil contra soldados sueltos.',
    soft:.35, lv:[{dmg:190,cd:2.3,range:3,pen:5},{dmg:290,cd:2.1,range:3.3,pen:5,up:190},{dmg:430,cd:1.8,range:3.7,pen:5,up:320}]},
  antiaereo: {area:0, name:'Cañón automático', short:'Automático', cost:350, info:'Antiaéreo en tiro directo: cadencia alta y perfora blindados ligeros.',
    lv:[{dmg:34,cd:.2,range:3.2,pen:3},{dmg:48,cd:.18,range:3.5,pen:3,up:300},{dmg:66,cd:.16,range:3.8,pen:4,up:480}]},
  granadero: {area:1, name:'Granadero', short:'Granadero', cost:80, info:'Granadas de corto alcance: daño en zona desde el principio.',
    lv:[{dmg:24,cd:1.5,range:2.4,pen:1,splash:.75,fly:.55},{dmg:36,cd:1.35,range:2.6,pen:1,splash:.8,fly:.55,up:70},{dmg:54,cd:1.2,range:2.8,pen:2,splash:.9,fly:.5,up:130}]},
  mortero: {area:1, name:'Mortero', short:'Mortero', cost:160, info:'Daño en área. No alcanza lo que tiene muy cerca.',
    lv:[{dmg:48,cd:2.5,range:4,min:1.2,pen:2,splash:.85,fly:.95},{dmg:72,cd:2.2,range:4.4,min:1.2,pen:2,splash:.95,fly:.95,up:140},{dmg:105,cd:1.8,range:4.8,min:1.2,pen:3,splash:1.1,fly:.9,up:240}]},
  llamas: {area:1, name:'Lanzallamas', short:'Llamas', cost:260, info:'Chorro de fuego a muy corta distancia. Arrasa grupos apretados.',
    lv:[{dmg:9,cd:.1,range:1.8,pen:2,splash:.6},{dmg:14,cd:.1,range:1.9,pen:2,splash:.65,up:220},{dmg:20,cd:.1,range:2.1,pen:3,splash:.75,up:360}]},
  misiles: {area:1, name:'Lanzacohetes', short:'Cohetes', cost:480, info:'Cohetes guiados que no fallan, ni contra los todoterrenos.',
    lv:[{dmg:420,cd:3.2,range:5,min:1,pen:5,splash:.6,fly:.8},{dmg:620,cd:2.9,range:5.5,min:1,pen:5,splash:.7,fly:.8,up:400},{dmg:900,cd:2.5,range:6,min:1,pen:5,splash:.8,fly:.75,up:640}]},
  artilleria: {area:1, name:'Artillería pesada', short:'Artillería', cost:420, info:'Alcanza casi todo el mapa con una explosión enorme.',
    lv:[{dmg:230,cd:5,range:7,min:2.2,pen:4,splash:1.35,fly:1.35},{dmg:350,cd:4.6,range:8,min:2.2,pen:4,splash:1.5,fly:1.35,up:360},{dmg:540,cd:4,range:10,min:2.2,pen:5,splash:1.7,fly:1.3,up:580}]},
};
// Niveles 4 a 12 de cada torreta: se desbloquean subiendo de nivel de jugador
for (const d of Object.values(TOWERS)) while (d.lv.length < 12) {
  const k = d.lv.length, l = d.lv[k-1], n = {...l, dmg:Math.round(l.dmg*1.42), range:+(l.range+(k<6?.2:.1)).toFixed(1), up:Math.round(l.up*.15)*10};
  if (k < 5) n.cd = +(l.cd*.93).toFixed(3);
  if (l.splash && k < 6) n.splash = +(l.splash+.1).toFixed(2);
  d.lv.push(n);
}

// Especialización: al llegar al nivel máximo disponible (3 o más) cada torreta elige uno de dos caminos
const SPECS = {
  fusil:     [{name:'Asalto', info:'Dispara mucho más rápido.', cd:.65}, {name:'Cazadores', info:'Más alcance y algo más de daño.', range:1.35, dmg:1.15}],
  mg:        [{name:'Cañón pesado', info:'Cada bala hace más daño.', dmg:1.45}, {name:'Munición perforante', info:'Atraviesa el blindaje ligero y daña a los carros.', pen:2}],
  tirador:   [{name:'Calibre pesado', info:'Mucho más daño, también contra blindados.', dmg:1.6, pen:2}, {name:'Tiro rápido', info:'Recarga en mucho menos tiempo.', cd:.62}],
  at:        [{name:'Carga hueca', info:'Mucho más daño por disparo.', dmg:1.55}, {name:'Metralla', info:'Daño completo contra infantería y recarga más rápida.', cd:.85, soft:1}],
  antiaereo: [{name:'Cuatro tubos', info:'Dispara mucho más rápido.', cd:.65}, {name:'Largo alcance', info:'Más alcance y algo más de daño.', range:1.35, dmg:1.15}],
  granadero: [{name:'Racimo', info:'Explosión mucho más amplia.', splash:1.4, dmg:1.1}, {name:'Automático', info:'Lanza granadas mucho más rápido.', cd:.6}],
  mortero:   [{name:'Bomba pesada', info:'Explosión mucho más amplia.', splash:1.45, dmg:1.1}, {name:'Fuego rápido', info:'Dispara mucho más a menudo.', cd:.6}],
  llamas:    [{name:'Napalm', info:'El fuego hace mucho más daño.', dmg:1.5}, {name:'Alta presión', info:'El chorro llega más lejos y abarca más.', range:1.4, splash:1.15}],
  misiles:   [{name:'Cabeza pesada', info:'Mucho más daño por cohete.', dmg:1.6}, {name:'Salva', info:'Recarga en mucho menos tiempo.', cd:.62}],
  artilleria:[{name:'Obús gigante', info:'Explosión más amplia y con más daño.', splash:1.35, dmg:1.25}, {name:'Carga rápida', info:'Recarga en mucho menos tiempo.', cd:.62}],
};

// Árbol permanente: se compra con las estrellas ganadas. Cada rama se abre de arriba abajo.
// per: efecto por rango; mod: valor que cambia en treeMods
const TREE = [
  {name:'Armamento', nodes:[
    {id:'dmg',   name:'Daño', info:'Cada disparo de tus torretas quita más vida.',      text:'+{} % de daño', per:2, max:10},
    {id:'cd',    name:'Cadencia', info:'Tus torretas disparan más seguido.',  text:'+{} % de velocidad de disparo', per:1.5, max:10},
    {id:'range', name:'Alcance', info:'Tus torretas alcanzan a enemigos que están más lejos.',   text:'+{} % de alcance', per:1, max:10}]},
  {name:'Suministros', nodes:[
    {id:'cost',  name:'Torretas más baratas', info:'Poner una torreta nueva cuesta menos dinero.', text:'-{} % al construir', per:1.5, max:10},
    {id:'up',    name:'Mejoras más baratas', info:'Subir de nivel o especializar una torreta cuesta menos dinero.',  text:'-{} % al mejorar', per:1.5, max:10},
    {id:'pay',   name:'Botín', info:'Cada enemigo que eliminas te da más dinero.',     text:'+{} % de dinero por baja', per:2, max:10}]},
  {name:'Mando', nodes:[
    {id:'xp',    name:'Experiencia', info:'Ganas más experiencia, así que subes antes de nivel de jugador.', text:'+{} % de experiencia', per:2.5, max:10},
    {id:'sup',   name:'Temple', info:'Francotiradores y vehículos pueden dejar una torreta un rato sin disparar, con un aviso rojo. Vuelve a disparar antes.',    text:'-{} % de tiempo sin disparar bajo fuego', per:6, max:10},
    {id:'sell',  name:'Desmontaje', info:'Al vender una torreta recuperas más dinero. Sin mejorar se recupera el 70 % de lo gastado en ella.', text:'+{} % al vender', per:2.5, max:10}]},
];
// Completar las nueve mejoras cuesta 441 estrellas, casi todas las del juego (450 más las del tutorial)
const RANK_COST = [2,2,3,3,4,5,6,7,8,9], OPEN_RANK = 3;
// Árbol anterior (23-12-2026): 5 rangos del doble de efecto. Cada uno pasa a ser dos de los nuevos, y credit
// guarda la diferencia de precio para que nadie pierda ni efecto ni estrellas. Se anula al recuperarlas todas
function upgradeTree(P) {
  if (P.treeV === 2) return P;
  const sum = (c, n) => c.slice(0, n).reduce((a,b) => a+b, 0), tree = {}; let credit = 0;
  for (const [id, n] of Object.entries(P.tree||{})) { tree[id] = n*2; credit += sum(RANK_COST, n*2)-sum([2,3,5,7,9], n); }
  return {...P, tree, credit, treeV:2};
}
const DIFFS = [{id:'maps', name:'Normal', hp:1, xp:1}, {id:'hard', name:'Difícil', hp:1.25, xp:1.5}, {id:'vet', name:'Veterano', hp:1.5, xp:2}];
const TUT_STARS = 2;      // regalo al ganar el primer tutorial y otra vez al terminarlos: una mejora cada vez
const starsWon = P => (P.tut >= 1 ? TUT_STARS : 0) + (P.tut >= TUT.length ? TUT_STARS : 0) + DIFFS.reduce((a,d) => a+Object.values(P[d.id]||{}).reduce((x,y) => x+y, 0), 0);
const starsSpent = P => Object.values(P.tree||{}).reduce((a,n) => a+RANK_COST.slice(0,n).reduce((x,y) => x+y, 0), 0);
const starsFree = P => starsWon(P)-starsSpent(P)+(P.credit||0);
function treeState(P, id) {
  for (const b of TREE) { const i = b.nodes.findIndex(n => n.id===id); if (i < 0) continue;
    const rank = P.tree?.[id]||0, open = i===0 || (P.tree?.[b.nodes[i-1].id]||0) >= OPEN_RANK, cost = RANK_COST[rank];
    return {rank, open, cost, full:rank >= b.nodes[i].max, can:open && rank < b.nodes[i].max && starsFree(P) >= cost}; }
}
function buyNode(P, id) { if (!treeState(P,id)?.can) return false; P.tree = {...P.tree, [id]:(P.tree?.[id]||0)+1}; return true; }
function treeMods(P) {
  const v = {}; for (const b of TREE) for (const n of b.nodes) v[n.id] = (P.tree?.[n.id]||0)*n.per/100;
  return {dmg:1+v.dmg, cd:1/(1+v.cd), range:1+v.range, cost:1-v.cost, up:1-v.up, pay:1+v.pay, xp:1+v.xp, sup:1-v.sup, sell:.7+v.sell};
}
// Valores reales de una torreta: nivel + especialización + árbol. Se calculan una vez y se reutilizan.
let statsFor = null, statsMap = new Map();
function stats(G, t, lv=t.lv, spec=t.spec||0) {
  if (statsFor !== G.mod) { statsFor = G.mod; statsMap = new Map(); }
  const key = t.type+lv+'_'+spec; let L = statsMap.get(key); if (L) return L;
  const b = TOWERS[t.type].lv[lv], m = G.mod, k = spec ? SPECS[t.type][spec-1] : {};
  L = {...b, dmg:Math.round(b.dmg*m.dmg*(k.dmg||1)*10)/10, cd:b.cd*m.cd*(k.cd||1), range:Math.round(b.range*m.range*(k.range||1)*100)/100, pen:Math.min(5,b.pen+(k.pen||0)), soft:k.soft || TOWERS[t.type].soft || 1};
  if (b.splash) L.splash = b.splash*(k.splash||1);
  statsMap.set(key, L); return L;
}

// ---- Nivel de jugador. Se conserva entre partidas; cada nivel da a elegir una mejora ----
const START_OPEN = ['fusil','mg','granadero','mortero','at'], UNLOCKS = ['tirador','llamas','antiaereo','artilleria','misiles'], AIR = 'aereo';
const BASE_MONEY = 250, MONEY_STEP = 50, BASE_MAXLV = 2, TOP_MAXLV = 12;
const newProfile = () => ({v:1, curve:2, xp:0, picks:[], maps:{}, hard:{}, vet:{}, inf:{}, tree:{}, treeV:2, credit:0, tut:0, seen:[], games:0, kills:0});
const xpNeed = l => 400 + 450*(l-1);                 // experiencia para pasar del nivel l al l+1
// Reinicio pedido por el jugador (22-12-2026): lo guardado antes de la curva 2 se descarta. Los perfiles
// nuevos ya llevan curve 2, así que no se repite. No cambies este número salvo para otro reinicio.
const validSave = d => !!d && d.v === 1 && d.P?.curve === 2;
function levelOf(xp) { let l = 1; while (xp >= xpNeed(l)) { xp -= xpNeed(l); l++; } return {level:l, into:xp, need:xpNeed(l)}; }
const pendingPicks = P => levelOf(P.xp).level - 1 - P.picks.length;
function perks(P) {
  const n = k => P.picks.filter(p => p === k).length;
  return {open:[...START_OPEN, ...P.picks.filter(p => UNLOCKS.includes(p))], maxLv:Math.min(TOP_MAXLV, BASE_MAXLV+n('nivel')), start:BASE_MONEY+MONEY_STEP*n('dinero'), air:n(AIR)>0};
}
function options(P) {
  // Las armas se desbloquean en orden: solo se ofrece la primera que falta, y el apoyo aéreo al final
  const k = perks(P), next = UNLOCKS.find(t => !k.open.includes(t)) || (k.air ? null : AIR);
  return [...(next ? [next] : []), ...(k.maxLv < TOP_MAXLV ? ['nivel'] : []), 'dinero'];
}
function choose(P, G, id) {
  if (pendingPicks(P) < 1 || !options(P).includes(id)) return false;
  P.picks.push(id);
  if (G) { gear(G, P); if (id === 'dinero' && G.level > 0) G.money += MONEY_STEP; }
  return true;
}

// Las oleadas salen cada WAVE_GAP segundos aunque queden enemigos vivos; se puede adelantar la siguiente a partir de WAVE_MIN.
const WAVE_GAP = 15, WAVE_MIN = 3, EARLY_PAY = 3;    // EARLY_PAY: dinero por segundo adelantado
// Las oleadas se generan siempre igual para cada nivel. i mide lo avanzado que va el jugador.
const FROM = {cabo:2, jeep:4, sargento:6, blindado:8, franco:10, carro:12, capitan:15, pesado:18};
function waveGroups(n, w) {
  if (n < 0) return TUT[-n-1].waves[w-1].map(([type, count, span=9, delay=0]) => [type, count, count>1 ? span/(count-1) : 0, delay]);
  const R = prng(n*7919+w*104729), i = w+Math.min(w,1.2*(n-1)), c = Math.min(22, 6.5+.6*w+.04*n), g = [], last = w === wavesOf(n), has = t => i >= FROM[t];
  const add = (type, count, delay=0, span=10.5) => { count = Math.max(1, Math.round(count)); g.push([type, count, count>1 ? span/(count-1) : 0, delay]); };
  const grunt = i > 30 ? 'cabo' : 'recluta';
  if (last || (w%10===0 && has('pesado'))) { add('pesado', 1+(last?n/12:w/60), 3, 6); add('carro', c*.22, 1); add('cabo', c*.5); add('sargento', 2, 3, 5); return g; }
  const kinds = ['mob','mob']; if (has('sargento')) kinds.push('line','line'); if (has('jeep')) kinds.push('fast'); if (has('blindado')) kinds.push('armor'); if (has('carro')) kinds.push('armor'); if (has('franco')) kinds.push('snipe'); if (has('capitan')) kinds.push('staff');
  const k = w < 4 ? 'mob' : kinds[Math.floor(R()*kinds.length)];
  if (k==='mob') { add(grunt, c*1.15); if (has('cabo')) add('cabo', 1+c*.15, 3, 7); }
  else if (k==='line') { add('cabo', c*.6); add(grunt, c*.4, 1); add('sargento', 1+w/45, 3, 6); }
  else if (k==='fast') { add('jeep', 2+c*.22, 1, 9); add(grunt, c*.5); }
  else if (k==='armor') { add('blindado', c*.12, 2, 7); if (has('carro')) add('carro', 1+c*.16, 1, 9); add('cabo', c*.35); }
  else if (k==='snipe') { add('franco', 1+c*.16, 2, 8); add(grunt, c*.7); }
  else { add('capitan', 1+w/90, 2, 6); add('sargento', 2, 3, 5); add('cabo', c*.55); }
  return g;
}
const BEND = 30;
const HARD = .055, PAY = 1.03, SUPPLY = 62, TOUGH = .7125;       // dureza por oleada, paga por baja, suministros, vida base
const LEVEL_HP = [[1,1.05],[3,.92],[6,.82],[10,.78],[20,.74],[30,.58],[40,.55],[43,.51],[44,.45],[45,.49],[50,.43]];                              // dureza de cada nivel: puntos [nivel, factor], ver levelHp
function levelHp(n) { let a = LEVEL_HP[0]; for (const b of LEVEL_HP) { if (n <= b[0]) { const f = b[0]===a[0] ? 0 : (n-a[0])/(b[0]-a[0]); return a[1]*Math.pow(b[1]/a[1], f); } a = b; } return a[1]; }
const hpScale = (n, w) => TOUGH*levelHp(n)*(1+HARD*(w-1)*(1+w/BEND));
// En el modo infinito la dureza crece además un 3 % por oleada desde la 30
const hpNow = (G, w) => hpScale(G.level, w)*DIFFS[G.diff].hp*(G.inf && w>wavesOf(G.level) ? Math.pow(1.03, w-wavesOf(G.level)) : 1);
const payScale = w => PAY*(1+.02*(w-1));

// diff: 0 normal, 1 difícil, 2 veterano. inf: modo infinito
function newGame(P = newProfile(), level = 1, diff = 0, inf = false) {
  useLevel(level);
  return gear({v:1, level, diff, inf, strike:0, xp:0, money:level < 0 ? TUT[-level-1].money : perks(P).start, lives:LIVES, wave:0, t:0, since:0, active:false, over:false, won:false, kills:0, leaks:{}, dealt:{}, nid:1, fv:0, rev:MAP_REV,
    towers:[], enemies:[], queue:[], shells:[], seen:level < 0 ? metBefore(level) : P.seen ? [...P.seen] : []}, P);
}
// Enemigos ya presentados en los tutoriales anteriores a este
const metBefore = n => [...new Set(TUT.slice(0,-n-1).flatMap(t => t.waves.flat().map(g => g[0])))];
// Lo que el jugador tiene disponible en esta partida
function gear(G, P) {
  const t = G.level < 0 && TUT[-G.level-1], k = perks(P);
  G.open = t ? t.open : k.open; G.maxLv = t ? BASE_MAXLV : k.maxLv; G.air = !t && k.air; G.mod = treeMods(t ? {} : P); return G;
}
const LIVES = 25;
const XP_WAVE = 20;
const starXp = (n, stars) => n < 0 ? 0 : Math.round(XP_WAVE*wavesOf(n)*[0,.1,.25,.5][stars]);   // extra al ganar, según las estrellas
const starsOf = lives => lives >= 20 ? 3 : lives >= 10 ? 2 : lives > 0 ? 1 : 0;
let emit = () => {};                  // main.js lo sustituye para efectos y sonido
const setEmit = f => { emit = f; };

// Devuelve '' si se puede construir o el motivo por el que no
function whyNot(G, x, y) {
  if (!inside(x,y) || SOLID[at(x,y)] || G.towers.some(t => t.x===x && t.y===y)) return 'Casilla ocupada';
  if (x===0 || x===COLS-1) return 'Deja libres las entradas y la salida';
  const near = G.enemies.filter(e => e.x>x-.28 && e.x<x+1.28 && e.y>y-.28 && e.y<y+1.28);
  if (near.length) return 'Hay enemigos en esa casilla';
  const F = flood(G.towers, [x,y]);
  for (const g of MAP.gates) for (const r of g) if (F.D[at(0,r)] > 1e8) return 'No puedes cerrar el paso del todo';
  for (const e of G.enemies) if (e.x>0 && F.D[at(Math.floor(e.x),Math.floor(e.y))] > 1e8) return 'Dejarías enemigos encerrados';
  return '';
}
const canBuild = (G,x,y) => !whyNot(G,x,y);
const costOf = (G, type) => Math.round(TOWERS[type].cost*G.mod.cost);
function build(G, type, x, y) {
  const c = costOf(G,type);
  if (!canBuild(G,x,y) || !G.open.includes(type) || G.money < c) return null;
  G.money -= c;
  const t = {id:G.nid++, type, x, y, lv:0, cd:.3, a:Math.PI, mode:'first', spent:c, sup:0, rec:0, kills:0};
  G.towers.push(t); G.fv++; emit('build', x+.5, y+.5); return t;
}
const upCost = (G, t) => { const n = TOWERS[t.type].lv[t.lv+1]; return n ? Math.round(n.up*G.mod.up) : 0; };
const canSpec = (G, t) => !t.spec && t.lv >= 2 && t.lv+1 >= G.maxLv;
const specCost = (G, t) => Math.round(TOWERS[t.type].lv[t.lv].up*1.5*G.mod.up);
function specialize(G, t, k) { const c = specCost(G,t); if (!canSpec(G,t) || G.money < c || !SPECS[t.type][k-1]) return false; G.money -= c; t.spent += c; t.spec = k; emit('build', t.x+.5, t.y+.5); return true; }
function upgrade(G, t) {
  const c = upCost(G,t); if (!c || t.lv+1 >= G.maxLv || G.money < c) return false;
  G.money -= c; t.spent += c; t.lv++; emit('build', t.x+.5, t.y+.5); return true;
}
const sellValue = (G, t) => Math.floor(t.spent*G.mod.sell);
function sell(G, t) { G.money += sellValue(G,t); G.towers.splice(G.towers.indexOf(t),1); G.fv++; emit('build', t.x+.5, t.y+.5); }

// Al continuar una partida se aplican las mejoras permanentes conseguidas desde entonces
function refresh(G, P) { gear(G, P); G.diff ||= 0; G.strike ||= 0; G.leaks ||= {}; G.dealt ||= {}; return G; }
const addXp = (G, n) => { G.xp += Math.round(n*G.mod.xp*DIFFS[G.diff].xp*(G.inf?.5:1)); };
const lastWave = G => !G.inf && G.wave >= wavesOf(G.level);
const canCall = G => !G.over && !G.won && !lastWave(G) && (G.wave === 0 || G.since >= WAVE_MIN);
const earlyBonus = G => G.wave ? Math.max(0, Math.floor((WAVE_GAP-G.since)*EARLY_PAY*(1+G.wave/30))) : 0;
const supply = n => SUPPLY+8*Math.min(n,40);         // suministros que llegan con cada oleada nueva
function startWave(G) {
  if (!canCall(G)) return 0;
  const early = earlyBonus(G), pay = G.wave ? supply(G.wave) : 0;
  G.money += early+pay; addXp(G, XP_WAVE);
  G.wave++; G.active = true; G.since = 0;
  for (const [type,n,gap,delay] of waveGroups(G.level, G.wave)) for (let i=0;i<n;i++) G.queue.push({type, n:G.wave, t:G.t+delay+i*gap});
  G.queue.sort((a,b) => a.t-b.t);
  emit('wave', early, pay); return 1;
}
function spawn(G, type, n=G.wave, from=null) {
  const d = ENEMIES[type], hp = d.hp*hpNow(G, n), k = d.inf ? .6 : .2;
  const gates = MAP.gates.length<3 ? [0] : n===1 ? [1] : [0,1,2];      // la primera oleada entra solo por el centro
  const g = MAP.gates[gates[Math.random()*gates.length|0]], row = g[Math.random()*3|0];
  const e = {id:G.nid++, type, n, hp, max:hp, ox:(Math.random()-.5)*k, oy:(Math.random()-.5)*k, ph:Math.random()*6, stop:0, act:2+Math.random()*2, calls:4, a:0, ta:0, buff:0, left:99};
  if (from) { e.x=from.x+(Math.random()-.5)*.3; e.y=from.y+(Math.random()-.5)*.3; if (Math.floor(e.x)!==Math.floor(from.x)||Math.floor(e.y)!==Math.floor(from.y)) { e.x=from.x; e.y=from.y; } }
  else { e.x=-1; e.y=row+.5+e.oy*.5; }
  G.enemies.push(e);
  if (!G.seen.includes(type)) { G.seen.push(type); emit('new', type, e); }
  return e;
}
// Mira hasta 7 casillas por delante y va en línea recta al punto más lejano que ve libre
function plan(F, e) {
  let x = Math.max(0,Math.floor(e.x)), y = Math.floor(e.y), c = [x,y], far = null, near = null;
  for (let i=0;i<7;i++) {
    const n = nextCell(F, c[0], c[1]); if (!n) break; c = n; if (!near) near = [n[0]+.5, n[1]+.5];
    let hit = null; for (const k of [1,.4,0]) { const X=c[0]+.5+e.ox*k, Y=c[1]+.5+e.oy*k; if (clear(F, e.x, e.y, X, Y)) { hit = [X,Y]; break; } }
    if (hit) far = hit; else if (far) break;
  }
  const t = far || near; if (t) { e.gx = t[0]; e.gy = t[1]; }
  return !!t;
}
function move(G, e, dist, dt) {
  const F = field(G);
  e.look = (e.look||0)-dt;
  if (e.gx === undefined || e.fv !== G.fv || e.look <= 0 || Math.hypot(e.gx-e.x, e.gy-e.y) <= dist) {
    if (Math.floor(e.x) >= COLS-1 && e.x > COLS-.6) return true;
    e.fv = G.fv; e.look = .3+Math.random()*.2;
    if (!plan(F, e)) { e.gx = COLS-.4; e.gy = e.y; }        // ya está en la salida
  }
  const d = Math.hypot(e.gx-e.x, e.gy-e.y) || 1, m = Math.min(dist, d);
  e.vx = (e.gx-e.x)/d; e.vy = (e.gy-e.y)/d; e.x += e.vx*m; e.y += e.vy*m;
  const x = Math.max(0,Math.min(COLS-1,Math.floor(e.x))), y = Math.floor(e.y);
  e.left = F.D[at(x,y)] + (x+.5-e.x);
  return false;
}
const factor = (pen, armor) => pen >= armor ? 1 : Math.pow(.33, armor-pen);
function hurt(G, e, dmg, pen, t) {
  if (e.hp <= 0) return;
  const d = ENEMIES[e.type], f = factor(pen, d.armor);
  const hit = dmg*f*(e.buff>0 && e.type!=='sargento' ? .75 : 1), by = t ? t.type : AIR;
  G.dealt[by] = (G.dealt[by]||0)+Math.min(e.hp, hit);        // solo cuenta la vida que quita de verdad
  e.hp -= hit;
  if (e.hp > 0) return;
  const pay = Math.round(d.reward*payScale(e.n)*G.mod.pay);
  G.kills++; if (t) t.kills++;
  G.money += pay; emit('die', e, pay);
  if (e.type === 'blindado') for (let i=0;i<4;i++) spawn(G, 'cabo', e.n, e);
}
// Apoyo aéreo: cinco bombas en línea. El daño crece con la oleada para que siempre sirva.
const AIR_CD = 60, AIR_R = 1;
function airStrike(G, x, y) {
  if (!G.air || G.strike > 0 || !G.wave) return false;
  G.strike = AIR_CD; const dmg = 260*hpNow(G, G.wave);
  for (let i=0;i<5;i++) G.shells.push({kind:'bomb', x0:x-1.8+i*.8, y0:y, x:x-1.6+i*.8, y:y+(Math.random()-.5)*.4, t:0, fly:.75+i*.09, dmg, pen:5, splash:AIR_R, by:-1, to:0});
  emit('plane', x, y); return true;
}
function blast(G, x, y, r, dmg, pen, t) {
  emit('blast', x, y, r);
  for (const e of [...G.enemies]) {
    const d = Math.hypot(e.x-x, e.y-y) - ENEMIES[e.type].r*.6;
    if (d < r) hurt(G, e, dmg*(1-.55*Math.max(0,d)/r), pen, t);
  }
}
const turn = (a,b,m) => { let d = (b-a+Math.PI*3)%(Math.PI*2)-Math.PI; return Math.abs(d)<=m ? b : a+Math.sign(d)*m; };

function pick(G, t, L) {
  let best = null, bk = -1e9; const cx=t.x+.5, cy=t.y+.5, far=(L.range+.15)**2, near=(L.min||0)**2;
  for (const e of G.enemies) {
    if (e.hp<=0 || e.x<-.2) continue;
    const dx = e.x-cx, dy = e.y-cy, d2 = dx*dx+dy*dy; if (d2>far || d2<near) continue;
    const D = ENEMIES[e.type];
    let k = t.mode==='first' ? -e.left : t.mode==='strong' ? e.hp : -d2;
    if (factor(L.pen,D.armor)<.2) k -= 1e6;       // no malgastar munición si hay algo mejor
    if (k>bk) { bk=k; best=e; }
  }
  return best;
}

useLevel(1);
// PACE: ritmo del combate (movimiento, disparos y proyectiles). El reloj de las oleadas no cambia.
const PACE = .58;
function step(G, dt) {
  if (G.over) return;
  G.t += dt;
  if (G.wave && !G.won) { G.since += dt; if (G.since >= WAVE_GAP) startWave(G); }
  while (G.queue.length && G.queue[0].t <= G.t) { const q = G.queue.shift(); spawn(G, q.type, q.n); }
  if (G.strike>0) G.strike = Math.max(0, G.strike-dt);
  dt *= PACE;

  // Enemigos
  for (const e of G.enemies) { e.buff -= dt; }
  for (const l of G.enemies) if (l.type==='sargento') for (const e of G.enemies) if (ENEMIES[e.type].inf && Math.hypot(e.x-l.x,e.y-l.y)<1.3) e.buff=.15;
  for (const e of [...G.enemies]) {
    const D = ENEMIES[e.type]; if (e.hp<=0) continue;
    e.act -= dt;
    if (e.stop>0) e.stop -= dt;
    let out = false;
    if (e.stop<=0) { const v = D.speed*(e.buff>0?1.22:1); e.ph += v*dt*9; out = move(G, e, v*dt, dt); e.a = turn(e.a, Math.atan2(e.vy||0,e.vx||0), (D.inf?9:5)*dt); }
    if (e.type==='franco' || e.type==='carro' || e.type==='pesado') {
      const range = e.type==='franco'?3.2:2.7;
      let tg = null, bd = range;
      for (const t of G.towers) { const d=Math.hypot(t.x+.5-e.x,t.y+.5-e.y); if (d<bd && t.sup<=0) { bd=d; tg=t; } }
      const want = tg ? Math.atan2(tg.y+.5-e.y, tg.x+.5-e.x) : e.a;
      e.ta = turn(e.ta, want, 2.2*dt);
      if (e.act<=0 && tg && e.x>.2) {
        if (e.type==='franco' && !e.aim) { e.stop=.9; e.aim=1; e.act=.8; }
        else if (Math.abs(turn(e.ta,want,.2)-want)<.01) {
          e.aim=0; e.act = e.type==='franco'?4.5:5; tg.sup = (e.type==='franco'?2.2:e.type==='carro'?2:3)*G.mod.sup;
          emit('efire', e, tg.x+.5, tg.y+.5);
        }
      } else if (!tg) e.aim=0;
    } else e.ta = e.a;
    if (e.type==='capitan' && e.act<=0 && e.calls>0 && e.x>.5) { e.calls--; e.act=6; e.stop=.8; emit('radio', e); for (let i=0;i<3;i++) spawn(G, 'recluta', e.n, e); }
    if (out) {
      e.hp = 0; G.lives = Math.max(0, G.lives-1); G.leaks[e.type] = (G.leaks[e.type]||0)+1; emit('leak', e);
      if (!G.lives) { G.over = true; emit('over'); return; }
    }
  }
  G.enemies = G.enemies.filter(e => e.hp>0);

  // Defensas
  for (const t of G.towers) {
    t.rec = Math.max(0, t.rec-dt*4);
    if (t.sup>0) { t.sup -= dt; continue; }
    const L = stats(G,t); t.cd -= dt;
    const e = pick(G,t,L); if (!e) continue;
    const cx=t.x+.5, cy=t.y+.5; let tx=e.x, ty=e.y;
    if (L.fly && e.stop<=0) { const v = ENEMIES[e.type].speed*L.fly*.6; tx += (e.vx||0)*v; ty += (e.vy||0)*v; }
    const want = Math.atan2(ty-cy,tx-cx);
    t.a = turn(t.a, want, (L.fly?2.5:t.type==='at'?4:9)*dt);
    if (t.cd>0 || Math.abs(Math.sin((want-t.a)/2))>.06) continue;
    t.cd = L.cd+Math.max(t.cd, -dt); t.rec = 1;
    if (L.fly) { G.shells.push({kind:t.type, x0:cx, y0:cy, x:tx+(Math.random()-.5)*.25, y:ty+(Math.random()-.5)*.25, t:0, fly:L.fly, dmg:L.dmg, pen:L.pen, splash:L.splash, by:t.id, to:t.type==='misiles' ? e.id : 0}); emit('fire', t, tx, ty); }
    else if (L.splash) { emit('fire', t, e.x, e.y); for (const o of [...G.enemies]) if (Math.hypot(o.x-e.x,o.y-e.y) < L.splash) hurt(G, o, L.dmg*(ENEMIES[o.type].inf?1:.6), L.pen, t); }
    else { const f = factor(L.pen, ENEMIES[e.type].armor); emit('fire', t, e.x, e.y, f<.5, e); hurt(G, e, L.dmg*(ENEMIES[e.type].inf ? L.soft : 1), L.pen, t); }
  }
  G.enemies = G.enemies.filter(e => e.hp>0);
  for (const s of G.shells) { s.t += dt;
    if (s.to) { const e = G.enemies.find(e => e.id === s.to); if (e) { s.x = e.x; s.y = e.y; } }
    if (s.t>=s.fly) { s.done=1; blast(G, s.x, s.y, s.splash, s.dmg, s.pen, s.by < 0 ? null : G.towers.find(t=>t.id===s.by) || {type:s.kind}); } }
  G.shells = G.shells.filter(s => !s.done); G.enemies = G.enemies.filter(e => e.hp>0);

  if (lastWave(G) && !G.won && !G.queue.length && !G.enemies.length) { G.won = true; G.active = false; addXp(G, starXp(G.level, starsOf(G.lives))); emit('won'); }
}
// Adapta una partida guardada con una versión anterior del mapa: devuelve el dinero de lo que ya no cabe
function migrate(G) {
  if (G) useLevel(G.level);
  if (!G || G.rev === MAP_REV) return G;
  const back = f => { G.towers = G.towers.filter(t => f(t) ? (G.money += t.spent, false) : true); };
  back(t => SOLID[at(t.x,t.y)] || t.x===0 || t.x===COLS-1);
  const shut = () => { const D = flood(G.towers).D; return MAP.gates.flat().some(y => D[at(0,y)] > 1e8); };
  if (shut()) back(() => true);
  const F = flood(G.towers);
  for (const e of G.enemies) { e.gx = undefined; if (e.x > 0 && F.D[at(Math.min(COLS-1,Math.floor(e.x)),Math.floor(e.y))] > 1e8) { e.x = -.5; e.y = 5.5; } }
  G.rev = MAP_REV; G.fv++; return G;
}
if (typeof module !== 'undefined') module.exports = {upgradeTree, starsSpent, TUT, costOf, canSpec, specCost, specialize, SPECS, TREE, treeState, buyNode, starsWon, starsFree, stats, airStrike, refresh, DIFFS, newProfile, levelOf, pendingPicks, options, choose, newGame, step, build, upgrade, upCost, canBuild, whyNot, startWave, sell, flood, field, migrate, validSave, nextCell, at, useLevel, wavesOf, waveGroups, zoneOf, perks, xpNeed, starsOf, starXp, GATES, get MAP() { return MAP; }, TOWERS, ENEMIES, COLS, ROWS};
