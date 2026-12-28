// Empleados: cada uno elige tarea, va andando hasta el sitio y la hace a la vista. Usa las mismas cantidades que el jugador.
// Staff(k) recibe de sim.js lo que necesita y devuelve step(), hire() y teach().
const Staff = k => {
  const {enCamino, rel, gate, hm, miel, use, night, penCap, PEN, coop, foodCap, yields, beeOut, streak, covey, DATA, OAKS, ready, POS, DOOR, HERDS, KINDS, owed, ow, sells, stall, vatMax, barnCap, tileAt, troughCap, walls, farmKey, gain, xp, BEES, sum} = k;
  const REPONE = ['repone','repone2','repone3'], carga = id => ['comida','campo','tienda','obrador',...REPONE].includes(id)||DATA.staff[id]&&DATA.staff[id].f ? 2 : 1; // los que andan todo el día con género cargan el doble
  const hyp = (x,z) => Math.sqrt(x*x+z*z), L = (w,f) => DATA.team[f][w.lvl], load = w => sum(w.pack), room = w => L(w,'cap')*carga(w.k)-load(w), say = (S,e) => { if (!S.room) S.ev.push(e); };
  // Reserva: de cada cosa dejan siempre un poco en el granero para el jugador y, si hay un encargo, todo lo que pide
  // Elaborado: lo que sale de los talleres y del obrador. De eso basta con guardar DATA.llena.hecho
  const hecho = g => DATA.goods[g].fab||['cheese','chorizo','jamon'].includes(g), keep = (S,g) => Math.max(owed(S,g),Math.min(hecho(g) ? DATA.llena.hecho : 99,DATA.keep[S.tool.estante]*(DATA.goods[g].gour ? .5 : 1))), spare = (S,g) => Math.floor(S.barn[g]-keep(S,g)), short = (S,g) => S.barn[g]<keep(S,g)&&!DATA.goods[g].raw;
  const has = (S,id) => S.staff.some(w => w.k===id), top = w => ({x:w.x,z:w.z,y:1.2});

  // ---- Caminos: cuadrícula de la finca con las vallas marcadas ----
  const H = .4, X0 = -14.2, Z0 = -9.2, W = 109, D = 166; let grid = null, key = '';
  const cell = p => Math.max(0,Math.min(W-1,Math.round((p.x-X0)/H)))+W*Math.max(0,Math.min(D-1,Math.round((p.z-Z0)/H))), at = i => ({x:X0+i%W*H, z:Z0+(i/W|0)*H});
  function mark(S) { const n = farmKey(S); if (n===key) return; key = n; grid = new Uint8Array(W*D); const q = walls(S), zmax = S.dehesa?56.8:S.sur?35.2:16; for (let i=0;i<W*D;i++) { const p = at(i); if (p.z>zmax) grid[i] = 1; else for (const w of q) if (p.x>w.x0-.38&&p.x<w.x1+.38&&p.z>w.z0-.38&&p.z<w.z1+.38) { grid[i] = 1; break; } } }
  // ¿Se llega a pie a todos estos puntos desde el camino central? Para no dejar nada encerrado al colocar
  function reach(S,pts,back) { key = ''; mark(S); const seen = new Uint8Array(W*D), q = [closest({x:0,z:-4.6})]; seen[q[0]] = 1; for (let n=0;n<q.length;n++) { const c = q[n], x = c%W; for (const o of [1,-1,W,-W]) { const e = c+o; if (e<0||e>=W*D||(o===1&&x===W-1)||(o===-1&&!x)||grid[e]||seen[e]) continue; seen[e] = 1; q.push(e); } } key = ''; const ok = pts.every(p => { for (const a of [0,-H,H]) for (const b of [0,-H,H]) if (seen[cell({x:p.x+a,z:p.z+b})]) return true; return false; }); if (back) use(back); return ok; }
  const free = p => !grid[cell(p)], clear = (a,b) => { const d = hyp(b.x-a.x,b.z-a.z), n = Math.ceil(d/.2); for (let i=1;i<=n;i++) if (!free({x:a.x+(b.x-a.x)*i/n, z:a.z+(b.z-a.z)*i/n})) return false; return true; };
  const closest = p => { const c = cell(p); if (!grid[c]) return c; let b = -1, d = 9; for (let i=0;i<W*D;i++) if (!grid[i]) { const q = at(i), e = hyp(q.x-p.x,q.z-p.z); if (e<d) { d = e; b = i; } } return b; };
  // Devuelve los puntos por los que pasar, ya sin rodeos, o null si no se puede llegar
  function route(S,a,b) {
    mark(S); const s = closest(a), t = closest(b); if (s<0||t<0) return null; const end = grid[cell(b)] ? at(t) : {x:b.x,z:b.z}; if (free(a)&&clear(a,end)) return [end];
    const from = new Int16Array(W*D).fill(-1), q = [t]; from[t] = t; for (let n=0;n<q.length&&from[s]<0;n++) { const c = q[n], x = c%W; for (const o of [1,-1,W,-W]) { const e = c+o; if (e<0||e>=W*D||(o===1&&x===W-1)||(o===-1&&!x)||grid[e]||from[e]>=0) continue; from[e] = c; q.push(e); } }
    if (from[s]<0) return null; const pts = [at(s)]; for (let c=s;c!==t;) { c = from[c]; pts.push(at(c)); } pts.push(end);
    const out = [pts[0]]; for (let i=0;i<pts.length-1;) { let j = Math.min(pts.length-1,i+40); while (j>i+1&&!clear(pts[i],pts[j])) j--; out.push(pts[j]); i = j; } return out;
  }

  // ---- Tareas ----
  // job: {x,z,r: a qué distancia vale, k: gesto, l: segundos, face: a dónde mira, ok(): sigue haciendo falta, end(): lo que pasa. Si end devuelve true, repite}
  const barnDoor = {x:DOOR.barn.x, z:DOOR.barn.z+.35}, near = (w,o) => hyp(o.x-w.x,o.z-w.z), best = (w,a) => a.reduce((b,o) => !b||near(w,o)<near(w,b) ? o : b, null);
  const give = (S,w,g,to) => { w.pack[g]--; say(S,{k:'fly', g, from:top(w), to}); }, got = (S,w,g,n,from) => { w.pack[g] += n; for (let i=0;i<n;i++) say(S,{k:'fly', g, from, to:top(w)}); };
  const troughs = S => [{h:'hen', f:() => S.trough, add:() => S.trough++, cap:troughCap(S), ...rel(POS.trough,-1.55,.3), tx:rel(POS.trough,0,.3).x, tz:rel(POS.trough,0,.3).z}].concat(S.pen ? [{h:'sheep', f:() => S.trough2, add:() => S.trough2++, cap:foodCap(S,'sheep'), ...rel(POS.trough2,-1.6,0), tx:POS.trough2.x, tz:POS.trough2.z}] : [], S.sur ? HERDS.filter(h => S.herd[h].on&&!DATA.herd[h].feed).map(h => { const q = DATA.herd[h], s = S.herd[h], l = q.pen.gx===hm(q.pen).x0; return {h, f:() => s.food, add:() => s.food++, cap:foodCap(S,h), ...rel(q.trough,l?-1.55:1.55,0), tx:q.trough.x, tz:q.trough.z}; }) : []);
  // Guardar en el granero desde la puerta. Cada cosa ocupa como mucho una parte, para que quepa de todo
  const fits = (S,g) => S.barn[g]<barnCap(S), toBarn = (S,w,only,tope=1e9) => { const g = KINDS.find(g => w.pack[g]&&fits(S,g)&&(!only||g===only)); return g&&{...barnDoor, k:'put', l:.24, face:{x:barnDoor.x,z:12}, ok:() => w.pack[g]>0&&fits(S,g)&&S.barn[g]<tope, end() { give(S,w,g,{x:barnDoor.x,z:13.8,y:.8}); S.barn[g]++; return w.pack[g]>0; }}; };
  // Lo que gastan el obrador y los talleres se queda en el granero, para ellos, y la gente de la tiendita no lo toca
  const FABS = k.fab.FABS, used = (S,g) => S.obrador&&(g==='milk'||g==='meat')||S.up.obrador>=0&&S.obrador&&S.gourmet&&g==='iberico'||FABS.some(f => S.fab[f].on&&k.fab.recOf(S,f).in[g]);
  // Con algún taller, animales, huerto y frutales llenan primero el granero hasta aquí (meta); lo que pasa de ahí va a la tiendita, y si tampoco cabe, al granero hasta arriba
  const meta = (S,g) => { if (!S.obrador&&!FABS.some(f => S.fab[f].on)) return 0; const G = DATA.goods[g]; if (hecho(g)) return Math.min(DATA.llena.hecho,barnCap(S)*DATA.llena.taller); return barnCap(S)*(used(S,g) ? DATA.llena.taller : G.gour ? DATA.llena.gour : DATA.llena.otro); };
  const need1 = (S,g) => used(S,g)&&spare(S,g)<8; // primero, que el taller tenga con qué trabajar
  const space = (S,g) => DATA.goods[g].gour ? k.gourmet(S).cap : stall(S).cap, wants = (S,g) => sells(S,g)&&S.shop[g]<space(S,g);
  const toShop = (S,w) => { const g = KINDS.find(g => w.pack[g]&&wants(S,g)); const s = g&&(DATA.goods[g].gour ? POS.gourmet : POS.stall); return g&&{x:s.x+({tienda:1.2,repone:-.9,repone2:-2,repone3:2.3}[w.k]||0), z:s.z, k:'put', l:.24, face:{x:s.x,z:-9}, ok:() => w.pack[g]>0&&wants(S,g), end() { give(S,w,g,{x:k.shelf(S,g).x,z:POS.counter.z,y:1.1}); S.shop[g]++; S.st.put++; return w.pack[g]>0; }}; };
  // Lo que gasta un taller, al granero hasta su meta. Lo demás: un mínimo en el granero, luego que el mostrador no esté pelado, y luego la meta
  const urge = (S,g) => short(S,g)||need1(S,g)||S.barn[g]<meta(S,g)&&(used(S,g)||S.barn[g]<meta(S,g)*.35||!(wants(S,g)&&S.shop[g]<space(S,g)*.25));
  const reparte = (S,w) => { const g = KINDS.find(g => w.pack[g]&&fits(S,g)&&urge(S,g)); return g&&toBarn(S,w,g,Math.max(meta(S,g),Math.ceil(keep(S,g)),used(S,g)?Math.ceil(keep(S,g))+8:0))||toShop(S,w)||toBarn(S,w); };
  // Los de los talleres lo dejan en el granero, que les pilla de camino, y de ahí lo llevan a la tiendita los reponedores; sin reponedores, lo reparten ellos
  const almacen = (S,w) => has(S,'repone')&&toBarn(S,w)||reparte(S,w);
  const fetch = (S,w,g,n) => ({...barnDoor, k:'grab', l:.24, face:{x:barnDoor.x,z:12}, ok:() => S.barn[g]>0&&room(w)>0, end() { S.barn[g]--; got(S,w,g,1,{x:barnDoor.x,z:13.8,y:.8}); return --n>0; }});

  // Cuidador de un solo animal (h): recoge lo suyo, lo lleva a la tiendita o al granero y llena su comedero
  // Fruta: va de árbol en árbol con la que esté madura y la lleva a la tiendita o al granero
  function fruit(S,w) {
    const r = room(w), useful = g => wants(S,g)||fits(S,g), t = best(w,S.trees.filter(t => t.f>=1&&r>=DATA.tree.k[t.k].out&&useful(t.k))); w.idle = t ? 0 : (w.idle||0)+1;
    if (load(w)&&(!t&&(load(w)>=L(w,'cap')*.6||w.idle>5)||t&&r<4)) return reparte(S,w); if (!t) return null; const n = DATA.tree.k[t.k].out;
    return {x:t.x+.35, z:t.z+.85, r:.45, k:t.k==='olive'?'shake':'pick', l:1.3, face:t, ok:() => t.f>=1&&S.trees.includes(t), begin() { t.f = .999; }, end() { t.f = 0; S.st.fruit += n; got(S,w,t.k,n,{x:t.x,z:t.z+.5,y:1.6}); }};
  }
  function keeper(S,w,h) {
    if (h==='tree') return fruit(S,w);
    const r = room(w), a = [], most = o => Math.min(yields(S,h,o),L(w,'cap')), Q = DATA.herd[h], P = Q&&S.herd[h], good = h==='hen' ? 'egg' : h==='sheep' ? 'wool' : h==='bee' ? 'honey' : Q.g, feed = Q&&Q.feed||'corn';
    // Echar de comer: maíz del granero o, a los ibéricos, bellotas de las encinas
    const T = h==='bee' ? null : h==='iber' ? {f:() => P.food, add:() => P.food++, cap:foodCap(S,h), ...rel(Q.trough,1.55,0), tx:Q.trough.x, tz:Q.trough.z} : troughs(S).find(t => t.h===h);
    if (T&&w.pack[feed]) { if (T.f()<=T.cap-1) return {x:T.x, z:T.z, k:'feed', l:.3, face:{x:T.tx,z:T.tz}, ok:() => w.pack[feed]>0&&T.f()<=T.cap-1, end() { give(S,w,feed,{x:T.tx,z:T.tz+Math.random()-.5,y:.5}); T.add(); S.st.fed++; return true; }}; const b = toBarn(S,w,feed); if (b) return b; if (feed==='acorn'||!fits(S,feed)) w.pack[feed] = 0; }
    if (T&&!load(w)&&T.f()<T.cap*(feed==='corn'&&has(S,'comida')?.08:.4)) {
      if (feed==='corn') { const n = spare(S,'corn'); if (n>0) return fetch(S,w,'corn',n); }
      else { const t = best(w,OAKS.map((o,i) => ({...o,i})).filter(o => S.oaks[o.i]>=1)); if (t) return {x:t.x+.6, z:t.z+.7, r:.4, k:'shake', l:1.4, face:t, ok:() => S.oaks[t.i]>=1, end() { S.oaks[t.i] = 0; S.st.acorn += DATA.oak.out; got(S,w,'acorn',Math.min(room(w),DATA.oak.out),{x:t.x,z:t.z+.5,y:1.8}); }}; }
    }
    // Si ya no cabe ni en la tiendita ni en el granero, no recoge más; y si se queda cargado, lo vende a mitad de precio a un mayorista
    const useful = g => wants(S,g)||fits(S,g); if (load(w)&&!KINDS.some(g => w.pack[g]&&useful(g))) { if ((w.stuck = (w.stuck||0)+1)>12) { let n = 0; for (const g of KINDS) { n += w.pack[g]*DATA.goods[g].p*.5; w.pack[g] = 0; } gain(S,Math.round(n)); say(S,{k:'cobro', x:w.x, z:w.z, n:Math.round(n)}); w.stuck = 0; } } else w.stuck = 0;
    if (h==='hen') { if (r>0&&S.basket) a.push({x:POS.basket.x,z:POS.basket.z,b:1}); for (const e of S.eggs) if (S.t-e.t>(e.gold?60:5)&&(e.gold||r>0)) a.push({x:e.x,z:e.z,e}); }
    else if (h==='sheep') { if (S.cur!=='racha') for (const o of S.sheep) if (o.wool>=1&&r>=most(o)) a.push({x:o.x,z:o.z,s:o}); }
    else if (h==='bee') { if (r>=beeOut(S)) S.bees.forEach((o,i) => { if (o.h>=1) a.push({...rel(BEES[i],0,.95),y:o,i}); }); }
    // Los que se crían para carne: solo con el recinto lleno, y cuando ya son gigantes y no van a crecer más; los demás son cosa del jugador. Entre los gigantes, el más corriente, dejando siempre un macho y una hembra mayores para criar. Un ★★ solo si ya no queda otra cosa (si no, el recinto se para); los jubilados, nunca
    else if (Q.mode==='raise') { const big = P.a.filter(o => o.g>=1&&!o.old), some = big.filter(o => (o.r||0)<2), queda = o => big.some(q => q!==o&&q.s===o.s), o = P.a.length>=penCap(S,h)&&big.length>2&&((L => L.length ? L : big.filter(queda))(some.filter(queda))).sort((a,b) => (b.gi>=1)-(a.gi>=1)||(a.gi>=1 ? 0 : (b.gi||0)-(a.gi||0))||(a.r||0)-(b.r||0))[0]; if (o&&(h==='ox'||o.gi>=1)&&r>=most(o)) a.push({x:o.x,z:o.z,c:o}); }
    else for (const o of P.a) if (!o.free&&ready(h,o)&&r>=most(o)) a.push({x:o.x,z:o.z,m:o});
    for (let i=a.length;i--;) if (!(a[i].e&&a[i].e.gold)&&!useful(good)) a.splice(i,1);
    const t = best(w,a); w.idle = t ? 0 : (w.idle||0)+1; // con poca carga espera un rato antes de hacer el viaje
    if (load(w)&&((!t&&(load(w)>=L(w,'cap')*.6||w.idle>Math.max(4,near(w,POS.stall)*.4)))||(t&&r<3))) return reparte(S,w); if (!t) return null;
    if (t.b) return {...t, r:1, k:'grab', l:.24, face:t, ok:() => S.basket>0&&room(w)>0, end() { S.basket--; S.st.egg++; got(S,w,'egg',1,POS.basket); return true; }};
    if (t.e) return {...t, r:.7, k:'grab', l:.3, face:t, ok:() => S.eggs.includes(t.e), end() { S.eggs.splice(S.eggs.indexOf(t.e),1); if (t.e.gold) { S.st.gold++; S.coins += 30; say(S,{k:'cobro', x:t.x, z:t.z, n:30}); } else { S.st.egg++; got(S,w,'egg',1,t.e); } }};
    if (t.s) return {...t, r:1.05, k:'shear', l:1.5, face:t.s, hold:t.s, ok:() => t.s.wool>=1, begin() { t.s.wool = .999; t.s.w = 2; }, end() { t.s.wool = 0; t.s.jump = .5; S.st.shear++; got(S,w,'wool',most(t.s),{x:t.s.x,z:t.s.z,y:.8}); say(S,{k:'shorn', x:t.s.x, z:t.s.z}); }};
    if (t.c) return {...t, r:h==='ox'?1.6:1.2, k:'grab', l:1, face:t.c, hold:t.c, ok:() => P.a.includes(t.c)&&!t.c.old, end() { const n = most(t.c); P.a.splice(P.a.indexOf(t.c),1); if (t.c.gi>=1) S.st.giant++; S.st[{pig:'pig',iber:'iberico',ox:'ox'}[h]]++; got(S,w,Q.g,n,{x:t.c.x,z:t.c.z,y:.6}); say(S,{k:'shorn', x:t.c.x, z:t.c.z}); }};
    if (t.m) { const f = Q.mode==='flock'?'g':'m', bird = Q.mode==='flock'||Q.act; return {...t, r:h==='cow'?1.5:1.1, k:bird?'grab':'milk', l:bird?.7:1.8, face:t.m, hold:t.m, ok:() => ready(h,t.m)&&!t.m.free&&P.a.includes(t.m), begin() { t.m[f] = .999; t.m.w = 2.4; }, end() { const n = most(t.m)+(h==='perdiz'?covey(S,t.m,room(w)-most(t.m)):0); t.m[f] = 0; if (h==='goat'||h==='cow') S.st[h]++; S.st[Q.g] += n; got(S,w,Q.g,n,{x:t.m.x,z:t.m.z,y:.5}); }}; }
    return {x:t.x, z:t.z, k:'smoke', l:1.6, face:BEES[t.i], ok:() => t.y.h>=1, begin() { t.y.h = .999; }, end() { t.y.h = 0; miel(S,t.i,beeOut(S)); S.st.honey += beeOut(S); got(S,w,'honey',beeOut(S),{...BEES[t.i],y:.9}); }};
  }
  // ¿Tiene ya ese animal en la granja?
  const owns = (S,h) => h==='hen'||(h==='tree' ? S.trees.length>0 : h==='sheep' ? S.pen>0 : h==='bee' ? S.bees.length>0 : S.herd[h].on>0), shut = (S,id) => { const h = DATA.staff[id].h; return DATA.staff[id].f ? !S.fab[DATA.staff[id].f].on : h ? !owns(S,h) : id==='repone' ? !has(S,'tienda') : id==='repone2' ? !has(S,'repone') : id==='repone3' ? !has(S,'repone2') : id==='obrador' ? !S.obrador : id==='comida'&&!S.pen; };
  // Antes había una sola persona para todos los animales: se reparte en un cuidador por cada animal que ella atendía, con su misma formación
  function split(S) { const i = S.staff.findIndex(w => w.k==='corral'); if (i<0) return; const w = S.staff[i], N = ['hen','sheep','bee','goat','cow','quail','perdiz','pavo'].filter(h => owns(S,h)&&!has(S,'a_'+h)); S.staff.splice(i,1,...N.map((h,j) => ({k:'a_'+h, lvl:w.lvl, x:w.x+(j%3)*.5, z:w.z+Math.floor(j/3)*.5, a:0, pack:j?{}:w.pack})));
    // Y si con esa gente no llega a lo que costó, se devuelve la diferencia
    const T = DATA.team.c, paid = 1000+T.slice(0,w.lvl).reduce((a,c) => a+c,0), worth = N.reduce((n,h) => { let v = DATA.staff['a_'+h].c; for (let l=0;l<w.lvl;l++) v += teachCost({k:'a_'+h,lvl:l}); return n+v; },0); if (worth<paid) S.cash += paid-worth; }
  const teachCost = w => { const c = DATA.staff[w.k].c; return DATA.staff[w.k].h||DATA.staff[w.k].f ? DATA.team.k[w.lvl]===undefined ? undefined : Math.round(c*DATA.team.k[w.lvl]/10)*10 : DATA.team.c[w.lvl]; };
  // Donde esperan: junto a la entrada de su recinto
  const rest = (S,w) => { if (w.k==='buey') return rel(DATA.plots[0],5,7); if (DATA.staff[w.k].f) { const q = k.fab.FAB[DATA.staff[w.k].f]; return rel(q,1.05,.35); } const h = DATA.staff[w.k].h; if (!h) return REST[w.k]; if (h==='hen') { const c = coop(S), p = gate('coop',-1.5); return {x:Math.max(c.x0+1,Math.min(c.x1-1,p.x)), z:Math.max(c.z0+1,Math.min(c.z1-1,p.z))}; } if (h==='sheep') return gate('sheep',-1.2); if (h==='tree') { const t = S.trees[0]||{x:-8,z:-5}; return {x:t.x+.9, z:t.z+1}; } if (h==='bee') return rel(BEES[0],1,1.4); return gate(h,-1.2); };

  const PLAN = {
    // Buey al arado: siembra de una pasada las matas vacías más cercanas
    buey(S) { const bare = []; S.tiles.forEach((g,i) => { if (g<0) bare.push({...tileAt(i),i}); }); const t = best(S.staff.find(w => w.k==='buey'),bare); if (!t) return null; return {x:t.x, z:t.z, r:.9, k:'sow', l:1, face:t, ok:() => S.tiles[t.i]<0, end() { const L = bare.filter(b => S.tiles[b.i]<0).sort((a,b) => near(a,t)-near(b,t)).slice(0,ow(S,'ox','arado')); for (const b of L) { S.tiles[b.i] = 0; S.st.sow++; say(S,{k:'sow', x:b.x, z:b.z, from:{x:t.x,z:t.z}}); } }}; },
    // Campo: siega y siembra lo que tenga más cerca y reparte el maíz por los comederos
    campo(S,w) {
      const low = troughs(S).filter(t => t.f()<=t.cap*.75).sort((a,b) => a.f()/a.cap-b.f()/b.cap)[0], ripe = [], bare = []; S.tiles.forEach((g,i) => { if (g>=1) ripe.push({...tileAt(i),i}); else if (g<0) bare.push({...tileAt(i),i}); });
      // Los ibéricos comen bellotas: varea una encina y se las lleva
      const ib = S.herd.iber, I = DATA.herd.iber; if (ib.on&&ib.food<=foodCap(S,'iber')*.6) { if (w.pack.acorn) return {...rel(I.trough,1.55,0), k:'feed', l:.3, face:I.trough, ok:() => w.pack.acorn>0&&ib.food<=foodCap(S,'iber')-1, end() { give(S,w,'acorn',{x:I.trough.x,z:I.trough.z,y:.5}); ib.food++; S.st.fed++; return true; }}; const t = room(w)>=DATA.oak.out&&best(w,OAKS.map((o,i) => ({...o,i})).filter(o => S.oaks[o.i]>=1)); if (t) return {x:t.x+.6, z:t.z+.7, r:.4, k:'shake', l:1.4, face:t, ok:() => S.oaks[t.i]>=1, end() { S.oaks[t.i] = 0; S.st.acorn += DATA.oak.out; got(S,w,'acorn',DATA.oak.out,{x:t.x,z:t.z+.5,y:1.8}); }}; }
      // Con formación siega y siembra de una pasada las matas de al lado
      const pasada = (L,t,vale) => L.filter(q => vale(q.i)&&near(q,t)<(w.lvl>3 ? 1.9 : 1.3)).sort((a,b) => near(a,t)-near(b,t)).slice(0,[1,2,3,3,5,7][w.lvl]);
      const poco = S.barn.corn<meta(S,'corn'), plenty = !low&&S.barn.corn>=Math.max(meta(S,'corn'),barnCap(S)*.5)&&!wants(S,'corn'), cut = room(w)>0&&!plenty ? best(w,ripe) : null, sow = best(w,bare);
      if (w.pack.corn&&(!cut||(low&&low.f()<1&&w.pack.corn>3))) { const help = has(S,'comida'), save = (help ? !(low&&low.f()<1&&S.barn.corn<3)&&(poco||!wants(S,'corn')) : poco&&!low||(short(S,'corn')||used(S,'corn')&&spare(S,'corn')<12&&!(low&&low.f()<1))&&S.t>=(w.save||0))&&toBarn(S,w,'corn'); if (save) { w.save = S.t+60; return save; } if (low) return {x:low.x, z:low.z, k:'feed', l:.3, face:{x:low.tx,z:low.tz}, ok:() => w.pack.corn>0&&low.f()<=low.cap-1, end() { give(S,w,'corn',{x:low.tx,z:low.tz+Math.random()-.5,y:.5}); low.add(); S.st.fed++; return true; }}; const b = reparte(S,w); if (b) return b; }
      const t = cut&&(!sow||near(w,cut)<=near(w,sow)+.1) ? cut : sow; if (!t) return null;
      if (t===cut) return {x:t.x, z:t.z, r:1.05, k:'cut', l:.42, face:t, ok:() => S.tiles[t.i]>=1, end() { for (const q of pasada(ripe,t,i => S.tiles[i]>=1)) { if (room(w)<1) break; S.tiles[q.i] = -1; const n = room(w)>1&&k.twin(S,q.i) ? 2 : 1; got(S,w,'corn',n,{...q,y:.8}); S.st.corn += n; say(S,{k:'cut', x:q.x, z:q.z}); } }};
      return {x:t.x, z:t.z, r:1.05, k:'sow', l:.42, face:t, ok:() => S.tiles[t.i]<0, end() { for (const q of pasada(bare,t,i => S.tiles[i]<0)) { S.tiles[q.i] = 0; S.st.sow++; say(S,{k:'sow', x:q.x, z:q.z, from:{x:w.x,z:w.z}}); } }};
    },
    // Comida: un saco del granero y al comedero más vacío, y así hasta gastarlo. Si uno está a cero, usa también la reserva
    comida(S,w) {
      const low = troughs(S).filter(t => t.f()<=t.cap-1).sort((a,b) => a.f()/a.cap-b.f()/b.cap)[0];
      if (w.pack.corn) return low ? {x:low.x, z:low.z, k:'feed', l:.26, face:{x:low.tx,z:low.tz}, ok:() => w.pack.corn>0&&low.f()<=low.cap-1, end() { give(S,w,'corn',{x:low.tx,z:low.tz+Math.random()-.5,y:.5}); low.add(); S.st.fed++; return true; }} : toBarn(S,w,'corn');
      if (!low||low.f()>low.cap*.65) return null; const n = low.f()<2 ? S.barn.corn-owed(S,'corn') : spare(S,'corn'); return n>0 ? fetch(S,w,'corn',n) : null;
    },
    // Dependiente: atiende, repone desde el granero
    tienda(S,w) {
      // Con alguien a quien servir, no se mueve del mostrador
      if (!load(w)&&S.folk.some(f => f.s==='wait'&&S.shop[f.g]>0)) return near(w,REST.tienda)<3 ? null : {...REST.tienda, rest:1};
      // Los encargos no son cosa suya: solo repone, y sin tocar lo que hace falta para ellos
      if (load(w)) return toShop(S,w)||toBarn(S,w); if (has(S,'repone')) return null;
      const g = KINDS.filter(g => sells(S,g)&&spare(S,g)>0&&S.shop[g]<space(S,g)*.5&&!used(S,g)).sort((a,b) => S.shop[a]-S.shop[b])[0]; return g ? fetch(S,w,g,spare(S,g)) : null;
    },
    // Reposición: trae del granero de todo lo que falte en el mostrador, en un solo viaje. Mientras, el dependiente no se mueve de su sitio
    repone(S,w) {
      if (load(w)) return toShop(S,w)||toBarn(S,w);
      // Lo que gastan los talleres solo se toca si pasa de su meta, salvo que en la tiendita esté casi agotado. Cuenta lo que ya lleva el otro, para no traer los dos lo mismo
      const piso = g => Math.max(keep(S,g),meta(S,g)&&van(g)<space(S,g)*.25 ? Math.min(meta(S,g),barnCap(S)*DATA.llena.justo) : meta(S,g)*(used(S,g)||hecho(g) ? 1 : .5));
      const van = g => S.shop[g]+S.staff.reduce((n,o) => n+(REPONE.includes(o.k)||o.rep ? o.pack[g]||0 : 0),0), low = () => KINDS.filter(g => sells(S,g)&&S.barn[g]>piso(g)&&van(g)<space(S,g)*.95).sort((a,b) => (S.barn[b]>=barnCap(S)*.9)-(S.barn[a]>=barnCap(S)*.9)||van(a)/space(S,a)-van(b)/space(S,b))[0];
      // No sale por una cosa suelta: espera a que falte un viaje que merezca la pena o a que algo se esté acabando. Y si ya va otro de camino al granero, eso le toca a él
      const L = KINDS.filter(g => sells(S,g)&&S.barn[g]>piso(g)&&van(g)<space(S,g)*.95), otros = S.staff.filter(o => o!==w&&(REPONE.includes(o.k)||o.rep)&&o.job&&o.job.k==='grab'&&o.job.x===barnDoor.x).length; if (!(near(w,barnDoor)<1.2&&load(w))&&(otros||!L.some(g => van(g)<space(S,g)*.35))&&L.reduce((n,g) => n+Math.min(space(S,g)-van(g),S.barn[g]-piso(g)),0)<Math.min(18,(load(w)+room(w))*.5)*(1+otros)) return null;
      return low() ? {...barnDoor, k:'grab', l:.2, face:{x:barnDoor.x,z:12}, ok:() => room(w)>0&&!!low(), end() { const g = low(); S.barn[g]--; got(S,w,g,1,{x:barnDoor.x,z:13.8,y:.8}); return true; }} : null;
    },
    repone2:(S,w) => PLAN.repone(S,w),
    repone3:(S,w) => PLAN.repone(S,w),
    // Obrador: lleva leche y carne del granero y saca el queso y el chorizo a la tiendita
    obrador(S,w) {
      if (!S.obrador) return null; const door = rel(DOOR.obrador,0,.3), V = DATA.vat, K = Object.keys(V), face = rel(DOOR.obrador,0,-3.7), boca = {...rel(DOOR.obrador,0,-.9),y:.8}, max = vatMax(S), at = near(w,door)<3;
      // Qué materia prima hace falta y cuánta: llena las máquinas en un solo viaje, repartiendo la carga entre las que la piden
      const hay = v => S.ob[v].a+w.pack[V[v].a], sobra = v => DATA.goods[V[v].a].raw ? S.barn[V[v].a] : spare(S,V[v].a), pide = m => K.filter(v => hay(v)<m&&sobra(v)>=V[v].need&&!w.pack[V[v].a]).sort((a,b) => hay(a)/V[a].need-hay(b)/V[b].need), lleva = L => fetch(S,w,V[L[0]].a,Math.min(sobra(L[0]),max-hay(L[0]),Math.ceil(room(w)/L.length)));
      const raw = K.find(v => w.pack[V[v].a]&&S.ob[v].a<max);
      if (raw) { const mas = near(w,barnDoor)<1.2&&room(w)>0 ? pide(max*.5) : []; if (mas.length) return lleva(mas); const v = V[raw]; return {...door, k:'put', l:.26, face, ok:() => w.pack[v.a]>0&&S.ob[raw].a<max, end() { give(S,w,v.a,boca); S.ob[raw].a++; return true; }}; }
      // Lo hecho lo saca por tandas: todo lo que haya si ya está allí; si no, cuando se junta un viaje o lleva un rato sin nada mejor que hacer
      const outs = K.filter(v => S.ob[v].b&&(wants(S,V[v].b)||fits(S,V[v].b))).sort((a,b) => S.ob[b].b-S.ob[a].b), out = outs[0], n = outs.reduce((n,v) => n+S.ob[v].b,0), need = pide(max*.25);
      w.idle = n&&!need.length&&!load(w) ? (w.idle||0)+1 : 0;
      if (out&&room(w)>0&&(at||!load(w)&&(n>=12||w.idle>8))) { const v = V[out]; return {...door, k:'grab', l:.26, face, ok:() => S.ob[out].b>0&&room(w)>0, end() { S.ob[out].b--; got(S,w,v.b,1,boca); return true; }}; }
      if (load(w)) return almacen(S,w); return need.length ? lleva(need) : null;
    },
  };
  // Taller: lleva del granero lo que pide la receta y saca lo hecho a la tiendita o al granero
  // Las recetas que ahora se pueden hacer con lo que hay dentro, lo que lleva su empleado y lo que sobra en el granero. La elegida, primero
  const recetas = (S,f) => { const F = k.fab, s = S.fab[f], hang = DATA.fab[f].hang, w = S.staff.find(w => w.k==='f_'+f); return DATA.fab[f].rec.map((r,i) => ({r,i})).filter(o => o.i===s.rec||F.recOpen(S,f,o.i)).sort((a,b) => (b.i===s.rec)-(a.i===s.rec)).map(o => o.r).filter(r => Object.keys(r.in).every(g => (hang ? 0 : s.in[g]||0)+(w ? w.pack[g] : 0)+Math.max(0,spare(S,g))>=r.in[g])); };
  // Lo que conviene traer ahora: [qué, cuánto]. Llena la despensa del taller mientras la máquina trabaja, para que no se quede a medias ni pare de noche
  function falta(S,w,f) {
    const F = k.fab, s = S.fab[f], hang = DATA.fab[f].hang, R = recetas(S,f), mucho = g => S.barn[g]>=barnCap(S)*DATA.llena.otro;
    for (const r of R) { const I = Object.keys(r.in), tope = g => mucho(g) ? 99 : r.in[g]*Math.max(4,F.trays(S,f)*2), hay = g => (s.in[g]||0)+w.pack[g];
      const g = I.filter(g => F.takes(S,f,g)&&!(hang&&w.pack[g])&&!w.pack[g]&&!(hang&&s.hang.length&&F.trays(S,f)-s.hang.length<F.trays(S,f)/5)&&spare(S,g)>=(hang ? s.hang.length ? Math.min(6,F.trays(S,f)-s.hang.length) : 1 : Math.min(r.in[g],Math.max(1,r.in[g]-hay(g))))&&(hang||hay(g)+r.in[g]*(hay(g)>=r.in[g]*2 ? 2 : 1)<=Math.min(tope(g),F.hold(S,f)))&&(r===R[0]||mucho(g)||I.every(g => DATA.goods[g].gour)&&I.some(mucho))).sort((a,b) => hay(a)/r.in[a]-hay(b)/r.in[b])[0];
      if (g) return [g,Math.min(spare(S,g),hang ? F.trays(S,f)-s.hang.length : Math.min(tope(g),F.hold(S,f))-hay(g),Math.ceil(L(w,'cap')*carga(w.k)/I.length))]; }
    return null;
  }
  function crafts(S,w,f,noche) {
    const F = k.fab, s = S.fab[f]; if (!s.on) return null; if (w.rep) { if (load(w)) return toShop(S,w)||toBarn(S,w); w.rep = 0; } const p = {x:F.FAB[f].x, z:F.FAB[f].z}, T = F.FAB[f], face = rel(T,.4,-3), inn = {...rel(T,.2,-1.9),y:.9}, bring = KINDS.find(g => w.pack[g]&&F.takes(S,f,g)), g = !noche&&room(w)>0&&falta(S,w,f);
    if (bring) { if (g&&near(w,barnDoor)<1.2) return fetch(S,w,...g); return {...p, k:'put', l:.26, face, ok:() => w.pack[bring]>0&&F.takes(S,f,bring), end() { give(S,w,bring,inn); F.put(S,f,bring); return true; }}; }
    if (F.out(S,f)&&room(w)>0&&(near(w,p)<2||!load(w))&&(F.out(S,f)>=(w.lvl>3?6:3)||!g||near(w,p)<2)) return {...p, k:'grab', l:.26, face, ok:() => F.out(S,f)>0&&room(w)>0, end() { const g = F.take(S,f); if (g) got(S,w,g,1,{...rel(T,2,-1.8),y:1}); return true; }};
    if (load(w)) return almacen(S,w); if (g||noche) return g ? fetch(S,w,...g) : null;
    const j = PLAN.repone(S,w); if (j) w.rep = 1; return j; // sin nada que hacer en su taller, echa una mano reponiendo la tiendita
  }
  const REST = {get campo() { return rel(DATA.plots[0],5.2,2.8); }, tienda:{x:5.4,z:-6.7}, repone:{x:7,z:-6.7}, repone2:{x:3.4,z:-6.7}, repone3:{x:8.6,z:-6.7}, comida:{x:-4.4,z:16.6}, get obrador() { return rel(DOOR.obrador,2,1.1); }};

  // Cuánto trabaja cada uno. De lo último que ha hecho de día (unos dos minutos): b, parte del tiempo ocupado; p, parado porque algo se lo impide (ahí formar no ayuda); m, qué se lo impide; n, segundos medidos
  const MIDE = 120, trabajo = w => w.tr ||= {b:0,p:0,n:0,m:''}, espera = (S,q) => S.folk.some(f => f.s==='wait'&&(!q||S.shop[f.g]>0));
  function mide(S,w,dt) { const o = trabajo(w), b = w.rep ? 0 : w.act||w.job&&!w.job.rest||w.k==='tienda'&&espera(S,1) ? 1 : 0, a = dt/Math.min(MIDE,o.n += dt), p = !b&&w.pega ? 1 : 0; o.b += (b-o.b)*a; o.p += (p-o.p)*a; if (p) o.m = w.pega; if (o.n>1e6) o.n = 1e6; }
  // Por qué no tiene nada que hacer. Vacío si solo es que va al día
  function pega(S,w) {
    const D = DATA.staff[w.k]; if (!D) return ''; const G = g => DATA.goods[g].n.toLowerCase(), lleno = 'Granero y tiendita llenos', full = g => !wants(S,g)&&!fits(S,g);
    if (D.f) { const g = k.fab.lack(S,D.f); if (KINDS.some(g => w.pack[g]&&full(g))) return lleno; return g&&!recetas(S,D.f).length&&!S.fab[D.f].hang.length ? S.barn[g]>=1 ? `Solo queda la reserva de ${G(g)}` : `Le falta género: ${G(g)}` : ''; }
    if (D.h) { const h = D.h, Q = DATA.herd[h], g = h==='hen' ? 'egg' : h==='sheep' ? 'wool' : h==='bee' ? 'honey' : Q ? Q.g : null; if (g&&full(g)||KINDS.some(g => w.pack[g]&&full(g))) return lleno; if (h==='tree') return S.trees.length&&S.trees.every(t => full(t.k)) ? lleno : ''; const T = troughs(S).find(t => t.h===h); return T&&T.f()<1||h==='iber'&&S.herd.iber.food<1 ? `Falta ${h==='iber' ? 'bellota' : 'maíz'} en el comedero` : ''; }
    if (w.k==='tienda') return espera(S) ? 'Piden cosas que no hay' : ''; if (REPONE.includes(w.k)) return KINDS.some(g => sells(S,g)&&S.shop[g]<space(S,g)*.5) ? 'No hay más género que traer' : '';
    if (w.k==='obrador') return Object.keys(DATA.vat).every(v => S.ob[v].a<DATA.vat[v].need) ? 'Falta leche o carne' : ''; if (w.k==='comida') return troughs(S).some(t => t.f()<t.cap*.4) ? 'Falta maíz en el granero' : ''; return w.k==='campo'&&full('corn') ? lleno : '';
  }
  function go(S,w,j) { w.job = j; w.path = route(S,w,j); w.fresh = 0; if (!w.path) { w.job = null; w.wait = 2; return; } if (j.hold) j.hold.w = 14; }
  function step(S,dt) {
    for (const w of S.staff) {
      const quick = L(w,'pace'); w.go = 0; if (!night(S)) mide(S,w,dt);
      if (w.act) { const c = w.act; c.t += dt; w.a = c.a; if (c.t<c.l) continue; w.act = null; const j = w.job; if (!j||!j.end) continue; if (!j.begin&&!j.ok()) { w.job = null; continue; } let mas = j.end(); for (let n=1;n<L(w,'manos')&&mas&&j.ok();n++) mas = j.end(); if (mas&&j.ok()) start(w,j,quick); else w.job = null; continue; }
      if (w.job) {
        const j = w.job, p = w.path[0], last = w.path.length===1; if (!p||(last&&hyp(j.x-w.x,j.z-w.z)<=(j.r||.12))) { w.path = []; if (j.rest) { w.job = null; w.a = ['tienda',...REPONE].includes(w.k) ? Math.PI : .35; w.wait = 1.2; w.home = 1; continue; } if (j.ok()) start(w,j,quick); else { w.job = null; if (j.hold) j.hold.w = 0; } continue; }
        if ((w.fresh += dt)>.6) { w.fresh = 0; if (!j.rest&&!j.ok()) { w.job = null; if (j.hold) j.hold.w = 0; continue; } }
        const dx = p.x-w.x, dz = p.z-w.z, d = hyp(dx,dz), v = L(w,'v')*(enCamino(S,w)?DATA.ir:1)*dt; w.go = 1; if (d<=v) { w.x = p.x; w.z = p.z; w.path.shift(); } else { w.x += dx/d*v; w.z += dz/d*v; } if (d>.01) { const a = Math.atan2(dx,dz)-w.a; w.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*10); } continue;
      }
      // De noche acaban lo que tenían entre manos y se van a descansar
      if ((w.wait -= dt)>0) continue; if (night(S)&&!(w.k==='tienda'&&(!k.closed(S)||S.folk.some(f => f.s==='wait')))) { const f = DATA.staff[w.k]&&DATA.staff[w.k].f, j = f&&load(w) ? crafts(S,w,f,1) : null; if (j&&j.k==='put') { w.home = 0; go(S,w,j); continue; } w.wait = 1; if (!w.home) go(S,w,{...rest(S,w), rest:1}); else w.zz = 1; continue; } w.zz = 0; const j = DATA.staff[w.k]&&DATA.staff[w.k].h ? keeper(S,w,DATA.staff[w.k].h) : DATA.staff[w.k]&&DATA.staff[w.k].f ? crafts(S,w,DATA.staff[w.k].f) : PLAN[w.k](S,w); if (j) { w.home = 0; w.pega = w.rep ? pega(S,w) : ''; go(S,w,j); } else { w.wait = 1; w.pega = pega(S,w); if (!w.home) go(S,w,{...rest(S,w), rest:1}); }
    }
  }
  function start(w,j,quick) { if (j.begin&&!w.act) j.begin(); w.act = {k:j.k, t:0, l:j.l*quick, a:Math.atan2(j.face.x-w.x,j.face.z-w.z)}; if (hyp(j.face.x-w.x,j.face.z-w.z)<.05) w.act.a = w.a; }
  function hire(S,id) { const c = k.cost(S,DATA.staff[id].c); if (has(S,id)||S.cash<c||shut(S,id)) return false; S.cash -= c; S.staff.push(wake({k:id, lvl:0, x:POS.board.x+.8, z:POS.board.z+.3, a:0, pack:k.zero()})); xp(S,40); say(S,{k:'built', id:'staff', x:POS.board.x+.8, z:POS.board.z+.3}); return true; }
  function teach(S,id) { const w = S.staff.find(w => w.k===id), c = w&&teachCost(w); if (!c||S.cash<k.cost(S,c)) return false; S.cash -= k.cost(S,c); w.lvl++; w.tr = null; xp(S,30); return true; }
  // Lo que no se guarda: a mitad de tarea se vuelve a empezar
  function wake(w) { w.act = null; w.job = null; w.path = []; w.wait = .3; w.go = 0; w.home = 0; w.pack = {...k.zero(),...w.pack}; return w; }
  return {trabajo, keep, spare, carga, reach, step, hire, teach, wake, route, load, split, shut, teachCost};
};
if (typeof module!=='undefined') module.exports = Staff;
