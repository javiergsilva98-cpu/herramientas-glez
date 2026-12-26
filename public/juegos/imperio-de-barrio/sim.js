// Reglas del juego, sin DOM. S es la partida entera y se puede guardar tal cual en JSON.
// S.t = horas de juego transcurridas (se paran y se aceleran). S.now = reloj real en ms (obras: ni pausa ni x2 les afectan).
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'), require('./farm.js'));
const Sim = (() => {
const R = Math.random, clamp = (v,a=0,b=1) => v<a?a:v>b?b:v, pick = a => a[Math.floor(R()*a.length)], gauss = () => (R()+R()+R()+R()-2)*1.2;
const eur = n => { const r = Math.round(n), s = String(Math.abs(r)).replace(/\B(?=(\d{3})+$)/g,'.'); return (r<0?'-':'')+s+'\u00a0€'; };
const isNight = S => S.t%DAYH>=OPENH, day = S => Math.floor(S.t/DAYH), hour = S => H0 + S.t%DAYH, perk = (S,k) => S.perks[k]||0;
const room = (S,k) => S.office ? S.office.rooms[k]||0 : 0, spec = (S,k) => S.specs[k] ? S.specs[k].stars : 0;
const biz = (S,id) => S.biz.find(b => b.id===id), at = (S,lot) => S.biz.find(b => b.lot===lot);
const lotOf = b => LOT[b.lot], place = b => b.lot ? LOT[b.lot] : SPOT[b.spot];
const out = [];                                   // avisos cortos para la pantalla
const say = (text, kind='') => { if (out.length<40) out.push({text, kind}); };

const ERA = 2;
// start: «granja» en las partidas nuevas, «puesto» en las de antes
function newGame(now,start='granja') {
  const S = dressed({v:1, start, dayh:DAYH, t:3, now, seq:1, cash:400, lvl:1, xp:0, perks:{}, choose:0, offer:null, biz:[], lots:{}, me:null, task:null, office:null, specs:{}, firms:[], hold:{}, news:[], inbox:[], goal:0, zone:{}, weather:[], city:null, pool:[], poolDay:-9,
    week:{profit:0, n:0}, taxDebt:0, log:[], stats:{earned:0, served:0, best:0, days:0}, cap:2, gapEv:14, flags:{xp2:1,msr:1}, supply:null, seen:{}, pend:[], times:{k:'normal', end:6}, lastEv:[],
    era:ERA, areas:{}, jobs:{on:[], offers:[], rep:50, done:0, failed:0, next:0}, brand:null, fr:{list:[], cand:[], day:-9},
    farm:null, fleet:null, haul:{cur:{n:0,o:0,cost:0,goods:0}, days:[]}, riv:{plan:null, next:0, war:null, beat:0, poach:0}, later:[], tales:{}, taleAt:0,
    bank:{score:50, loans:[], busts:0, paid:0, log:[], v2:1}, red:0, redNews:null, ultim:0, report:null});
  for (const l of LOTS) {
    const s = START[l.id], o = S.lots[l.id] = {own:null, k:.94+R()*.12, off:0};
    if (WORN.includes(l.id)) o.worn = 1; if (s==='ruin') o.ruin = 1;
    else if (s) o.npc = {type:s[0], stars:s[1], prob: s[1]<3.4 ? pick(['plaga','tuberias','personal','deuda']) : R()<.25 ? 'tuberias' : null};
    else if (l.home) o.npc = null;
  }
  for (const z in ZONES) S.zone[z] = 1;
  for (const f of FIRMS) { const h = [f.p]; for (let i=0;i<59;i++) h.push(Math.max(.5, h[h.length-1]*(1+gauss()*f.vol))); S.firms.push({id:f.id, p:h[59], h, sh:0}); }
  S.weather.push('sol','sol',rollWeather());        // el primer día, sin sorpresas
  if (start==='granja') S.cash = 300; S.books = {cur:newDay(S), days:[]}; if (start==='granja') { farm.heir(S); S.me = 'farm'; return S; }
  const b = open(S, 'perritos', {spot:'plaza'}); b.rating = 3; b.clean = 78; b.known = .28;
  b.stock.salchicha = 18; b.stock.bebida = 10;
  const e = candidate(S, 'perritos', 2); Object.assign(e, {n:'Lucía', spd:2, care:3, pot:4, trait:'normal', role:'atender', pay:46}); b.staff.push(e);
  S.me = b.id; return S;
}
const dressed = S => { dress(S); for (const k in styled) if (k.startsWith('perritos')) delete styled[k]; return S; };
// Los dos cocineros que vienen con el foodtruck. Son los mismos cada vez que miras la compra
const truckCrew = S => S.crew0 = S.crew0||[0,0].map(() => Object.assign(candidate(S,'perritos'),{role:'atender'}));
// El foodtruck: sale de la finca cargado con lo que haya
function buyTruck(S,label,part) {
  const c = TRUCK.c+TRUCK.lic, first = part?TRUCK.down:c; if (cart(S)) return {ok:false,msg:''}; if (S.lvl<need(S,'perritos')) return {ok:false,msg:`Llega con el nivel ${need(S,'perritos')}`}; if (S.cash<first) return {ok:false,msg:'No te llega el dinero'};
  if (part) { const n = c-first, total = TRUCK.pay*TRUCK.days; money(S,n,'loan'); S.bank.loans.push({n, total, left:total, day:TRUCK.pay, days:TRUCK.days, size:.2}); }
  const b = open(S,'perritos',{spot:TRUCK.spot}); b.known = .35; b.rating = 3; if (label) rename(S,b,label); pay(S,b,'inv',c,'setup'); S.flags.t_perritos = 1; S.dirty = 1; b.staff.push(...truckCrew(S)); S.crew0 = null; if (S.farm) { farm.ship(S,b,1); S.farm.next[b.id] = day(S)+1; S.farm.deal.sell = 1; restock(S,b); } return {ok:true,msg:`${name(b)} ya es tuyo`,b};
}
const rollWeather = () => { const r = R(); return r<.55 ? 'sol' : r<.72 ? 'nubes' : r<.87 ? 'lluvia' : 'calor'; };

function open(S, type, where) {
  const T = TYPES[type], b = {id:'n'+S.seq++, type, lot:where.lot||null, spot:where.spot||null, plan:where.spot ? [where.spot,where.spot,where.spot] : null, move:0, stock:{}, off:{}, tier:1, sup:1, mode:1, up:{cap:0,cal:0,alm:0,amb:0}, work:null, staff:[], mgr:null, rating:3, clean:100, orders:[], ads:[], tired:0, wear:0, broken:0, shut:0,
    baked:{}, bakePlan:{pan:120,bollo:70,tarta:10}, wasteY:0, today:zero(), hist:[], now:{want:0,cap:0,served:0,rev:0}, parts:null, fans:0, notes:[], since:day(S), auto:null, lost:0, acc:0, fill:{d:0, q:null}, patch:0, idea:0, echo:0, spoil:null, pool:null, poolDay:-9, style:null, brand:0, label:null, known:.14, members:0, sale:0, jobs:1};
  if (T.items) for (const k in T.items) b.stock[k] = 0;
  S.biz.push(b); return b;
}
const zero = () => ({sales:0, stock:0, wages:0, rent:0, other:0, inv:0, n:0, lost:0, dry:0, busy:0});

// ---------- Tamaño, equipo y calidad ----------
const size = b => b.lot ? SIZES[lotOf(b).size] : SIZES.X;
const big = (S,b) => b.lot ? S.lots[b.lot].exp ? 1 : 0 : b.ext ? 1 : 0;
// Puestos del negocio: los que da el tamaño, dos más al ampliar y uno más cada dos niveles de la mejora de rapidez. En el foodtruck, dos cocineros, un tercero con la mejora y otro con la segunda ventanilla
const slotsAt = (S,b,cap,ext) => Math.min(CREW[b.type].length, b.type==='lavanderia' ? (size(b).slots>4||ext?3:2) : size(b).slots + ext*(b.lot?2:1) + (b.lot?Math.floor(cap/2):cap>1?1:0));
const slots = (S,b) => slotsAt(S,b,b.up.cap,big(S,b));
const rolesOf = b => Object.keys(JOBS[b.type]), posts = (S,b,n=slots(S,b)) => { const o = {}; for (const r of rolesOf(b)) o[r] = 0; for (const c of CREW[b.type].slice(0,n)) o[LETTER[c]]++; return o; };
const jobN = (b,r,many) => { const J = JOBS[b.type][r]; return J ? many?J.s:J.n : ''; }, freeOf = (S,b,r) => (posts(S,b)[r]||0)-b.staff.filter(e => e.role===r).length;
// Qué función abre la siguiente ampliación del local o de la mejora de rapidez
const opens = (S,b,cap,ext) => { const n = slots(S,b), m = slotsAt(S,b,cap,ext); return [...CREW[b.type].slice(n,m)].map(c => LETTER[c]); };
// Se pueden completar todas. Lo que cuenta es el orden: cada una hace más caras y largas las siguientes
const UPTOP = 20, upUsed = b => b.up.cap+b.up.cal+b.up.alm+b.up.amb;
const sizeK = (S,b) => size(b).k*(1+.35*big(S,b));
const store = (S,b) => Math.round(TYPES[b.type].store*sizeK(S,b)*(1+.35*b.up.alm));
const held = b => Object.values(b.stock).reduce((a,n) => a+n, 0) + b.orders.reduce((a,o) => a+o.q, 0);
// Estás limpiando, reparando o con una tarea de la finca: mientras, no atiendes
const tied = S => !!S.task||farm.mine(S);
const crew = (b,role) => b.staff.filter(e => e.role===role && !e.away);
const force = (e,h) => (.62+.14*e.spd)*(.72+.004*e.mood)*(e.trait==='rapido'?1.15:1)*(e.trait==='dormilon'&&h<11?.75:1);
const care = b => { const a = b.staff.filter(e => !e.away && (e.role==='atender'||e.role==='cocina')); return a.length ? a.reduce((s,e) => s+e.care+(e.trait==='amable'?.8:0), 0)/a.length : 2.6; };
// Quién pide el género sin que se lo digas: cualquiera que lo tenga entre sus funciones
const refills = b => b.staff.some(e => !e.away && (JOBS[b.type][e.role]||{}).rep);
const cooks = b => crew(b,'cocina');
function quality(S,b) {
  const T = TYPES[b.type]; let q = 20 + (b.idea||0) + SUPPLY[b.sup].q + b.up.cal*9 + care(b)*4.2 + b.up.amb*1.5 + ((styleOf(b)||{}).q||0);
  if (T.cook) { const c = cooks(b); q += c.length ? c.reduce((s,e) => s+e.care+e.spd,0)/c.length*1.8-6 : -12; }
  if (b.bread) q += 7; if (b.fresh>S.t) q += 4; if (b.mode===2 && !['panaderia','lavanderia','bar','discoteca','electronica','logistica'].includes(b.type)) q += 4;
  return clamp(q, 2, 100);
}
const unlocked = (b,p) => !p.need || b.up[p.need[0]]>=p.need[1];
const styleOf = b => b.style ? SPECIAL[b.type][b.style] : null, styled = {};
// Productos de un negocio, con el peso que les da su especialidad
function goods(b) { const s = styleOf(b), P = TYPES[b.type].products; if (!s || !s.w) return P; const id = b.type+b.style; return styled[id] = styled[id] || Object.fromEntries(Object.entries(P).map(([k,p]) => [k,{...p, id:k, w:p.w*(s.w[k]||1)}])); }
const menu = b => Object.entries(goods(b)).filter(([k,p]) => unlocked(b,p) && !b.off[k] && (p.mode===undefined || (b.mode===p.mode && b.stock.viejo>=1)));
const machines = (S,b) => Math.round(4*sizeK(S,b)*(1+.33*b.up.cap));
const seats = (S,b) => TYPES[b.type].seat ? Math.round(TYPES[b.type].seat*sizeK(S,b)*(1+.16*b.up.cap)) : 0;
const oven = (S,b) => Math.round(1300*sizeK(S,b)*(1+.25*b.up.cap)*(cooks(b).length ? .7+.3*cooks(b).reduce((s,e) => s+force(e,12),0) : .4));
const costK = (S,b,k) => SUPPLY[b?b.sup:1].k*(1-.02*room(S,'compras'))*(1-.025*spec(S,'compras'))*(1-.03*perk(S,'prov'))*(S.supply&&S.supply.item===k ? S.supply.k : 1)*(S.deal&&S.deal.end>S.t ? S.deal.k : 1)*(own$(S)?1-FLEET.off:1)*(1-storeOff(S));
// Un almacén logístico propio abarata el género de todos los demás, más cuanto más sitio te guardes
const storeOff = S => { let v = 0; for (const b of S.biz) if (b.type==='logistica' && !stopped(S,b)) v = Math.max(v,TYPES.logistica.own[b.mode]+.006*b.up.alm); return v; };
const itemCost = (S,b,k) => { let c = TYPES[b.type].items[k].c*costK(S,b,k); if (b.bread && TYPES[b.type].items[k].bread) c *= .75; return c; };
// Lo que el modo elegido hace al precio y a la afluencia
const modeP = b => b.type==='ropa' ? [.7,1,1.15][b.mode] : b.type==='supermercado' ? [.94,1,1.07][b.mode] : TYPES[b.type].mp ? TYPES[b.type].mp[b.mode] : 1, modePull = b => b.type==='ropa' ? [1.45-.4*(b.sale||0),1,.88][b.mode] : b.type==='supermercado' ? [1.25,1,.82][b.mode] : TYPES[b.type].ml ? TYPES[b.type].ml[b.mode] : 1;
// En un supermercado todo el mundo compara: subir de nivel de precios se nota mucho menos en la caja
const tierP = b => b.type==='supermercado' ? 1+(TIERS[b.tier].k-1)*.35 : TYPES[b.type].flat ? 1+(TIERS[b.tier].k-1)*TYPES[b.type].flat : TIERS[b.tier].k;
const price = (b,p) => p.p*tierP(b)*((styleOf(b)||{}).price||1)*(p.fee?[.67,1,1.4][b.mode]:p.mode===undefined?modeP(b):1);
// Estación del año y qué día de ella es
const season = S => Math.floor(day(S)/SEASON_D)%4, seasonDay = S => day(S)%SEASON_D, seasonLeft = S => SEASON_D-seasonDay(S);
// Los dos últimos días de cada semana son los fuertes de la noche
const weekend = S => seasonDay(S)>=SEASON_D-2, when$ = (S,b) => { const T = TYPES[b.type], s = styleOf(b)||{}; let k = 1; if (T.wk) k *= (b.wkd===undefined?weekend(S):b.wkd) ? T.wk[1]*(s.peak||1) : T.wk[0]*(s.slow||1); if (T.seas) k *= 1+(T.seas[season(S)]-1)*(s.calm||1); return k; };
// Gasto fijo que depende del modo elegido: mantenimiento de las máquinas o seguridad de la tienda
const modeCost = b => { const T = TYPES[b.type]; return T.machine ? [0,15,45][b.mode] : T.fixm ? T.fixm[b.mode] : 0; }, theft = b => (TYPES[b.type].theft||[0,0,0])[b.mode];
// ---------- Ruido: bares y discotecas ----------
// Sube con la música y con las casas de alrededor, y baja con la insonorización. Al llenarse, el ayuntamiento cierra el local un día
const LOUD = [-.15,.04,.18], noiseDay = (S,b) => { const v = LOUD[b.mode]; if (v<0) return v; const l = lotOf(b); return v*TYPES[b.type].noise*((styleOf(b)||{}).loud||1)*(1-.15*b.up.amb)*(1+.2*Math.min(3,LOTS.filter(m => m.home&&near(m,l)<15).length)); }, noiseFine = b => Math.round(TYPES[b.type].setup*.02/50)*50;
function noiseStep(S,b,off) {
  b.noise = clamp((b.noise||0)+noiseDay(S,b),0,off?.95:2); if (b.mgr) { if (b.noise>.8&&b.mode) { b.loud = b.mode; b.mode = 0; say(`El gerente de ${name(b)} baja la música: los vecinos se quejan`); } else if (b.noise<.35&&b.loud) { b.mode = b.loud; b.loud = 0; } }
  if (b.noise>=1) { const c = noiseFine(b); pay(S,b,'other',c,'misc'); b.noise = .4; b.shut = S.t+DAYH; b.rating = Math.max(1,b.rating-.15); say(`Demasiado ruido: ${name(b)} cierra hoy y paga ${eur(c)} de multa`,'bad'); } else if (b.noise>.7&&!off&&b.mode) say(`Los vecinos de ${name(b)} están hartos del ruido. Baja la música unos días`,'bad');
}
// ---------- Hotel: solo se vende una habitación limpia ----------
const rooms = (S,b) => Math.round(TYPES.hotel.rooms*sizeK(S,b)*(1+.16*b.up.cap)), made = (S,b) => Math.round(3+(b.mgr?5:0)+(S.me===b.id&&!tied(S)?5:0)+crew(b,'limpiar').reduce((s,e) => s+force(e,12)*10,0)), ready = (S,b) => Math.min(rooms(S,b),made(S,b));
// ---------- Gimnasio: vive de los socios ----------
// Cada socio va unas tres veces por semana. Si en la hora punta no caben, o el sitio no convence, se dan de baja
const VISIT = .42, hoursSum = T => T.hours.reduce((s,v) => s+v,0), openHrs = T => T.hours.filter(v => v).length;
const visits = (b,c) => b.members*VISIT*TYPES.gimnasio.hours[c]/hoursSum(TYPES.gimnasio);
const feeDay = b => b.type==='gimnasio' ? b.members*price(b,TYPES.gimnasio.products.cuota)*formK(b) : 0;
const crowdK = (S,b) => Math.min(2,b.members*VISIT*1.5/hoursSum(TYPES.gimnasio)/Math.max(.1,limits(S,b,18)[0]));
const leaveK = (S,b) => 2*(.035+.3*Math.max(0,crowdK(S,b)-.88)+.05*Math.max(0,3.6-b.rating))*((styleOf(b)||{}).stay||1)*[1.1,1,.85][b.mode];
const joinDay = (S,b) => { let v = 0; for (let i=0;i<OPENH;i++) v += walkIn(S,b,H0+i); return v*[1.6,1,.68][b.mode]*2*Math.max(0,1-.8*Math.max(0,crowdK(S,b)-.85)*4); };
const walkIn = (S,b,h,w) => demand(S,{...b,members:-1},h,w);
function gymStep(S,b,h,dt) {
  const T = TYPES.gimnasio, joins = 2*b.want1*[1.6,1,.68][b.mode]*Math.max(0,1-3.2*Math.max(0,crowdK(S,b)-.85)); b.joined = (b.joined||0)+joins*dt; const out = b.members*leaveK(S,b)*dt/openHrs(T); b.left = (b.left||0)+out; b.members = Math.max(0,b.members+joins*dt-out);
  const v = feeDay(b)*dt/openHrs(T); if (v>0) { money(S,v,'p:cuota',b); b.today.sales += v; S.stats.earned += v; S.week.profit += v; gainXp(S,v*.01); }
}

// ---------- Clientes ----------
const near = (a,c) => Math.hypot(a.x-c.x, a.z-c.z);
const flow$ = (S,b,pl,h) => TYPES[b.type].b2b||street(S,pl,h);
function street(S, pl, h) { const c = Math.floor(clamp(h-H0,0,17)), m = ZONES[pl.zone].mix; let v = 0; for (const k in m) v += m[k]*CURVE[k][c]; const Z = ZONES[pl.zone].hrs; return pl.flow*(h-H0<OPENH?1:.08)*v*(Z?Z[c<6?0:c<12?1:2]:1)*(S.city&&S.city.zone===pl.zone ? S.city.k : 1); }
const areaOn = (S,k) => !k || !!(S.areas[k]&&S.areas[k].open), lotOn = (S,l) => areaOn(S,l.area), spots = S => SPOTS.filter(s => areaOn(S,AREAS[s.zone]?s.zone:null));
let synMemo = {}, synKey = '';
function synergy(S,b) { if (!b.lot) return []; const k = Math.floor(S.t)+'|'+S.biz.map(c => c.lot+c.type).join(); if (k!==synKey) { synKey = k; synMemo = {}; } return synMemo[b.lot+b.type] || (synMemo[b.lot+b.type] = links(S,b)); }
function links(S,b) { const l = place(b), r = [];
  for (const [a,c,k,why] of SYNERGY) if (a===b.type && LOTS.some(m => m!==l && near(m,l)<15 && typeAt(S,m.id)===c)) r.push({k, why});
  let n = 0; for (const m of LOTS) if (m!==l && near(m,l)<13 && typeAt(S,m.id)===b.type && !(S.lots[m.id].npc||{}).riv) n++;
  const same = S.biz.filter(c => c!==b && c.type===b.type).length; if (same) r.push({k:-Math.min(.36,.07*same), why:`Ya tienes ${same+1} ${TYPES[b.type].pl||TYPES[b.type].s.toLowerCase()+'s'}: se reparten la clientela`});
  if (n) r.push({k:-.12*n, why: n>1 ? `${n} competidores al lado` : 'Un competidor al lado'});
  let rv = 0; for (const x of rivalOf(S,b)) { const k = Math.min(HIT(S,b,x),.22-rv); if (k>0) { rv += k; r.push({k:-k, why:`${RIVALS[S.lots[x.id].npc.riv].n} te quita clientes`}); } } const W = S.riv.war; if (W && W.biz===b.id && W.end>S.t) r.push({k:-W.k, why:'Guerra de precios de tu rival'});
  const homes = LOTS.filter(m => m.home && S.lots[m.id].tenant && near(m,l)<15).length; if (homes) r.push({k:.08*homes, why:'Tus inquilinos son clientes'});
  return r; }
const typeAt = (S,id) => { const b = at(S,id); if (b) return b.type; const o = S.lots[id]; return o.npc ? o.npc.type : o.tenant && o.tenant.type || null; };
const adK = (S,b) => { let k = b.echo>S.t ? ADS.creador.echo : 0; for (const a of b.ads) if (a.end>S.t) k += a.k; for (const c of S.biz) if (c.id!==b.id) for (const a of c.ads) if (a.all && a.end>S.t) k += a.k; if (b.brand) for (const a of brandAds(S)) k += a.k; return 1+k; };
// Campañas de la marca en marcha
const brandAds = S => ((S.brand&&S.brand.ads)||[]).filter(a => a.end>S.t);
const tierK = (S,mix,i) => { let v = 0; for (const k in mix) v += mix[k]*PRICEY[k][i]; return v*TIMES[S.times.k].m[i]; };
// Gente que querría entrar por hora
function demand(S,b,h,w) {
  const T = TYPES[b.type], pl = place(b), c = Math.floor(clamp(h-H0,0,17)), m = ZONES[pl.zone].mix, sp = styleOf(b)||{}, sa = sp.aff||{}; let aff = 0; for (const k in m) aff += m[k]*T.aff[k]*(sa[k]||1);
  const q = quality(S,b), gap = q-TIERS[b.tier].q, poor = tierK(S,m,b.tier);
  const val = gap<0 ? Math.max(.25, 1+gap/45) : 1+Math.min(.2, gap/200);
  w = w || S.weather[0]; const sky = b.lot ? (w==='lluvia' ? .9 : 1) + (big(S,b)&&lotOf(b).exp==='terraza'&&(w==='sol'||w==='calor') ? .1 : 0) : w==='lluvia' ? .55 : w==='calor' ? 1.12 : 1;
  let syn = 1; for (const s of synergy(S,b)) syn += s.k;
  const n = menu(b).length, all = Object.keys(T.products).length;
  const fans = b.type==='peluqueria' ? b.staff.reduce((s,e) => s+(e.fans||0),0)*.045*T.hours[c] : 0;
  const fresh = b.type==='ropa' ? .7+.3*FRESH[seasonDay(S)] : 1, g = b.type==='gimnasio', own = g&&b.members>0 ? visits(b,c)*(w==='lluvia'?.94:1) : 0;
  const come = flow$(S,b,pl,h)*b.known*T.pull*modePull(b)*when$(S,b)*fresh*(sp.pull||1)*(sp.hrs?sp.hrs[c<6?0:c<12?1:2]:1)*T.hours[c]*aff*(.1+.3*b.rating)*poor*val*sky*Math.max(.4,syn)*adK(S,b)*(.72+.28*n/all)*(1+.06*b.up.amb)*(1+.04*perk(S,'fama'))*(1+.02*room(S,'despacho'))*brandK(S,b)*(1+(b.lot?.12*(sizeK(S,b)-1):0));
  if (g) { if (b.members<0) return come; b.want1 = come; } return fit(S,b,h,fans+own+come);
}
const workPer = b => { let k = 0; for (const [,p] of menu(b)) k += p.w*p.k*(p.need?.3:1); const T = TYPES[b.type]; let base = 0; for (const p of Object.values(T.products)) if (!p.need) base += p.w*p.k; return Math.max(.5, k/base); };
// Clientes por hora que se pueden atender y qué lo frena. Con `who`, en vez del equipo real, se calcula con esa gente en sala y en cocina
function limits(S,b,h,who) {
  const T = TYPES[b.type], fast = 1+(b.lot?.17:.08)*b.up.cap, w = workPer(b), tp = who ? 0 : temps(S,b), hands = r => who ? who[r]||0 : crew(b,r).reduce((s,e) => s+force(e,h),0)+tp*TEMP; let c, k = 'gente';
  if (T.machine) c = Math.max(0, machines(S,b)-b.broken)*T.machine*(1+.25*tp), k = 'maquinas';
  else { c = hands('atender') + (!who && S.me===b.id && !tied(S) ? .95*(1+.2*perk(S,'manos')) : 0); if (b.type==='peluqueria') { const m = Math.round(3*sizeK(S,b)+b.up.cap); if (c>m) { c = m; k = 'sitio'; } } if (T.lift) { const m = lifts(S,b); if (c>m) { c = m; k = 'sitio'; } } c *= T.rate*fast/w; }
  if (T.cookRate) { const m = hands('cocina')*T.cookRate*fast/w; if (c>m) { c = m; k = 'cocina'; } }
  if (T.seat) { const m = seats(S,b)*(b.type==='restaurante' ? .75 : b.type==='gimnasio' ? 1.2 : T.seatK||1.6)*(b.type==='cafeteria'&&b.mode===0 ? 1.4 : 1); if (c>m) { c = m; k = 'sitio'; } }
  if (T.rooms) { const r = who ? rooms(S,b) : ready(S,b), m = r*T.hours[Math.floor(clamp(h-H0,0,17))]/hoursSum(T); if (c>m) { c = m; k = r<rooms(S,b) ? 'camas' : 'sitio'; } }
  if (T.mc) c *= T.mc[b.mode];
  // Por una ventanilla no sale más: un camión o un puesto nunca rinde como un local
  if (!b.lot) { const m = (S.start==='granja'?6.9:9.2)+.35*b.up.cap+(b.up.cap>1?2.8:0)+3.6*big(S,b); if (c>m) { c = m; k = 'sitio'; } }
  // Sin quien reponga, las estanterías se vacían a media mañana
  if (b.type==='supermercado' && !who && !b.mgr && !crew(b,'almacen').length) c *= .65;
  if (b.type==='cafeteria') c *= [1.25,1,.8][b.mode]; if (b.type==='peluqueria') c *= [1.25,1,.8][b.mode]; if (b.type==='restaurante') c *= [1.3,1,.75][b.mode];
  return [c*(b.power||1)*((styleOf(b)||{}).cap||1), k];
}
const lifts = (S,b) => Math.round(TYPES.mecanico.lift*sizeK(S,b)+.8*b.up.cap);
const capacity = (S,b,h) => limits(S,b,h)[0];
// Lo que daría de sí este local, con sus mejoras de ahora y el equipo completo. Se reservan dos puestos para limpiar y reponer
function potential(S,b,h) {
  const T = TYPES[b.type]; if (T.machine) return machines(S,b)*T.machine*((styleOf(b)||{}).cap||1);
  if (!b.lot) return limits(S,b,h,{atender:slots(S,b)*.95})[0];
  const n = Math.max(T.cook?2:1,slots(S,b)-2), a = T.cookRate ? clamp(Math.round(n*T.cookRate/(T.rate+T.cookRate)),1,n-1) : T.cook ? n-1 : n, who = {atender:a*.95, cocina:(n-a)*.95};
  return limits(S,b,h,who)[0];
}
// Quien ve el sitio a rebosar pasa de largo sin entrar ni quejarse: nunca se junta mucha más gente de la que el local podría atender
// Mientras quede algo que ampliar se nota la cola; con todo hecho, quien no cabe vuelve a otra hora y ya no resta
function fit(S,b,h,v) { const p = Math.max(potential(S,b,h),capacity(S,b,h)), x = v/Math.max(.1,p), k = topped(S,b) ? .15 : .4; return x<=.85 ? v : p*(.85+k*(1-Math.exp(-(x-.85)/k))); }
const canExt = (S,b) => b.lot ? !!lotOf(b).exp&&!big(S,b) : !b.ext, topped = (S,b) => b.up.cap>=5&&!canExt(S,b);
// Segunda ventanilla del foodtruck: su ampliación, cuando la cocina ya está al máximo
const winN = S => S.start==='granja' ? 'segunda ventanilla' : 'segundo mostrador', WINDOW = 4500, winSecs = S => 600*obraK(S), winOk = b => !b.lot&&!b.ext&&b.up.cap>=5;
function addWindow(S,b) { if (!winOk(b)||b.work) return {ok:false,msg:b.work?'Ya hay una obra en marcha aquí':'Antes sube la cocina al máximo'}; if (WINDOW>S.cash) return {ok:false,msg:'No te llega el dinero'}; pay(S,b,'inv',WINDOW); b.work = {kind:'ventana', from:S.now, end:S.now+winSecs(S)*1000, cost:WINDOW}; return {ok:true,msg:'Obra en marcha. El negocio sigue abierto'}; }
// Qué puede hacer un negocio al que no le cabe más gente. Nunca aconseja una mejora que ya está hecha
function wayOut(S,b) {
  const T = TYPES[b.type], up = T.up.cap[0].toLowerCase(), dear = b.tier<3;
  if (b.work&&(b.work.kind==='ventana'||b.work.k==='cap')||b.lot&&S.lots[b.lot].work) return {s:'La obra que está en marcha lo aliviará.'};
  if (b.up.cap<5) return {s:`Mejora ${up}${dear?', o sube el precio y vendrán menos y dejarán más':''}.`, go:'mejoras', b:'Mejorar'};
  if (canExt(S,b)) return b.lot ? {s:`«${T.up.cap[0]}» ya está al máximo: ahora toca ampliar el local.`, go:'local', b:'Ampliar'} : {s:`«${T.up.cap[0]}» ya está al máximo: ahora puedes abrir ${S.start==='granja'?'una':'un'} ${winN(S)}.`, go:'mejoras', b:'Abrir'};
  return {s:'Ya da todo lo que puede dar, y quien no cabe vuelve a otra hora.'+(dear?' Si quieres ganar más, prueba a subir el precio.':' Para crecer más, abre otro negocio.'), top:1, ...(dear?{go:'resumen', b:'Precio'}:{})};
}
// Refuerzo: ayuda por un día. No ocupa sitio en el equipo y echa una mano donde haga falta
const TEMP = .95, TEMPMAX = 2, temps = (S,b) => b.temp&&b.temp.end>S.t ? b.temp.n : 0;
const tempCost = (S,b) => Math.max(20,Math.round(wage(2.5,2.5,TYPES[b.type],'atender')*1.7*clamp((DAYH-S.t%DAYH-6)/OPENH,.3,1)/5)*5);
function callTemp(S,b) {
  if (temps(S,b)>=TEMPMAX) return {ok:false,msg:'Ya tienes dos refuerzos hoy'}; if (stopped(S,b)==='obra') return {ok:false,msg:'Está en obras'}; if (hour(S)-H0>=OPENH) return {ok:false,msg:'A estas horas ya está cerrado'}; const c = tempCost(S,b); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'};
  pay(S,b,'other',c,'temp'); b.temp = {n:temps(S,b)+1, end:(Math.floor(S.t/DAYH)+1)*DAYH}; S.flags.temp = 1; return {ok:true,msg:'El refuerzo ya está atendiendo. Se queda hasta el cierre'};
}
// Formación: cada curso, sea cual sea el puesto, hace que se venda más a cada cliente. TRAINK es lo que suma uno por persona de media; TRAINM, cada curso del gerente
const TRAINK = .025, TRAINM = .02, formK = b => 1+TRAINK*(b.staff.length ? Math.min(6,b.staff.reduce((s,e) => s+(e.tr||0),0)/b.staff.length) : 0)+TRAINM*((b.mgr&&b.mgr.tr)||0);
const spendK = b => formK(b)*(b.type==='cafeteria' ? [.9,1,1.15][b.mode] : b.type==='peluqueria' ? [.85,1,1.25][b.mode] : 1);
const ticket = b => menu(b).reduce((s,[,p]) => s+p.w*price(b,p),0)*spendK(b);
const has = (b,p,n) => p.bake ? (b.baked[p.id]||0)>=n : Object.entries(p.use).every(([i,u]) => b.stock[i]>=u*n);
const openAt = (b,h) => h-H0<OPENH && TYPES[b.type].hours[Math.floor(clamp(h-H0,0,17))]>0;
const stopped = (S,b) => b.work&&b.work.kind==='reforma' ? 'obra' : b.shut>S.t ? 'cerrado' : null;
for (const T of Object.values(TYPES)) for (const k in T.products) T.products[k].id = k;

// ---------- Un paso de juego: dt en horas ----------
function runBiz(S,b,h,dt,off) {
  const T = TYPES[b.type], n = b.now; n.want = n.cap = n.served = n.rev = 0;
  // Pedidos en camino
  if (b.orders.length) b.orders = b.orders.filter(o => { if (o.at>S.t) return true; b.stock[o.k] += o.q; return false; });
  if (b.due) rise(S,b);
  if (b.plan) { const s = b.plan[h<12?0:h<18?1:2]; if (s!==b.spot) { b.spot = s; b.move = S.t+.5; } }
  if (h-H0>=OPENH || stopped(S,b) || b.move>S.t) return;   // de noche solo llegan pedidos
  helpers(S,b,h,dt);
  if (!openAt(b,h)) return;
  if (T.products && b.type!=='lavanderia' && !crew(b,'atender').length && !temps(S,b) && (S.me!==b.id || tied(S))) { n.want = demand(S,b,h); b.lost += n.want*dt; b.today.lost += n.want*dt; b.today.busy += n.want*dt; rate(S,b,dt,0,1,1); return; }
  const want = demand(S,b,h); let cap = capacity(S,b,h); if (S.jobs.on.length) cap = Math.max(0,cap-jobWork(S,b,dt,want,cap));
  let c = Math.min(want,cap)*dt, sale = 0, full = 0, sold = 0, workers = crew(b,'atender').length+temps(S,b);
  const M = menu(b), main = M.filter(([,p]) => p.main);
  for (const [,p] of M) { if (p.staff && !workers) continue; full += p.w; }
  let got = 0; const cust = c;
  for (const [k,p] of M) { if (p.staff && !workers) continue;
    let u = cust*p.w*spendK(b), lim = Infinity;
    if (p.bake) lim = b.baked[k]||0; else for (const i in p.use) lim = Math.min(lim, b.stock[i]/p.use[i]);
    const s = Math.min(u,lim); if (p.bake) b.baked[k] = Math.max(0,(b.baked[k]||0)-s); else for (const i in p.use) b.stock[i] = Math.max(0, b.stock[i]-s*p.use[i]);
    const v = s*price(b,p); sale += v; if (v) money(S,v,'p:'+k,b,s); if (u>0) got += p.w*s/u;
  }
  const avail = full ? got/full : 0, served = cust*clamp(avail*1.6); b.avail = avail;
  n.want = want; n.cap = cap; n.served = served/dt; n.rev = sale/dt;
  if (sale) { b.today.sales += sale; b.today.n += served; S.stats.served += served; S.stats.earned += sale; S.week.profit += sale; gainXp(S, sale*.01); }
  b.today.lost += Math.max(0, want*dt-served); b.today.dry += Math.max(0,cust-served); b.today.busy += Math.max(0,want*dt-cust); b.lost += Math.max(0, want*dt-served);
  b.clean = Math.max(0, b.clean - (served*T.dirt*.2/sizeK(S,b)+.25*dt)*(1-.07*b.up.amb)*(1-.1*perk(S,'orden')));
  if (b.type==='peluqueria') for (const e of crew(b,'atender')) e.fans = Math.min(60, (e.fans||0)+served/workers*.05*(e.care/4)*(b.mode===2?1.5:1)*(b.rating>3.5?1:.4));
  if (b.type==='gimnasio') gymStep(S,b,h,dt); if (b.type==='ropa') b.sale = clamp((b.sale||0)+dt/OPENH*(b.mode===0?.12:-.1));
  rate(S,b,dt, cap>0 ? clamp(cap/Math.max(want,.1),0,1) : 0, avail, 0);
  // Averías
  if (T.machine || b.type==='panaderia') { const manitas = b.staff.some(e => e.trait==='manitas'); b.wear += dt*[1.7,1,.35][T.machine?b.mode:1]*(manitas?.6:1); if (T.machine && b.wear>30 && R()<dt*.02*[1.7,1,.35][b.mode] && b.broken<machines(S,b)) { b.broken++; if (!off) say(`Se ha averiado una máquina en ${name(b)}`,'bad'); } }
  // Ánimo del equipo
  const load = cap>0 ? want/cap : 2;
  // Lo aprendido en un curso que pagas tú no encarece a nadie, y un gerente formado mantiene mejor el ánimo
  for (const e of b.staff) { const fair = wage(e.spd,e.care-(e.tr||0)*.5,T,e.role), goal = clamp(66 + 3*((b.mgr&&b.mgr.tr)||0) + (e.pay/fair-1)*140 - Math.min(16,Math.max(0,load-1)*16) + 5*perk(S,'equipo') + 4*spec(S,'personal') + (e.trait==='fiel'?15:0) + (b.clean<35?-12:0), 5, 100); e.mood += (goal-e.mood)*(1-Math.exp(-dt*.05)); }
}
function rate(S,b,dt,wait,avail) {
  const q = quality(S,b), gap = q-TIERS[b.tier].q;
  b.parts = {calidad:clamp(q/88), espera:clamp(wait*1.05-.05), limpieza:clamp(b.clean/85), precio:clamp(.62+gap/60), surtido:clamp(avail)};
  const p = b.parts; // La cola resta, pero poco: quien no puede esperar se va, y a quien atienden sale contento. Sin nadie atendiendo sí es grave
  const line = wait>0 ? .6+.4*p.espera : 0; let s = p.calidad*.32 + line*.2 + p.limpieza*.19 + p.precio*.19 + p.surtido*.1; if (b.type==='restaurante') s += [-.05,0,.04][b.mode]; if (b.type==='gimnasio') s += [-.02,0,.03][b.mode]-.12*clamp(crowdK(S,b)-.85,0,.6);
  // Clientela: qué parte del barrio te conoce. Se corre la voz si atiendes bien; con malas estrellas, se pierde
  const top = clamp(.55+(b.rating-2)*.45,.3,1), k = b.known<top ? .014*Math.pow(b.rating/3,1.5)*(1+2*(adK(S,b)-1))*(.25+.75*clamp(wait)*clamp(avail)) : .01; b.known = clamp(b.known+(top-b.known)*(1-Math.exp(-dt*k)),.05,1);
  b.goal = clamp(1+4.15*s, 1, 5); b.rating += (b.goal-b.rating)*(1-Math.exp(-dt*.055));
}
// Lo que hace el equipo sin que nadie se lo pida
function helpers(S,b,h,dt) {
  const T = TYPES[b.type], cl = crew(b,'limpiar'), m = b.mgr;
  const sweep = JOBS[b.type].atender&&JOBS[b.type].atender.clean; if (sweep) cl.push(...crew(b,'atender'));
  if (cl.length || m) b.clean = Math.min(100, b.clean + dt*((sweep||1)*cl.reduce((s,e) => s+force(e,h)*(2+e.care), 0)/Math.sqrt(sizeK(S,b)) + (m ? 1.6+m.skill*.7 : 0)*(b.clean<80?1:0)));
  if (b.tap>0) pour(S,b);
  if ((refills(b) || m) && S.t>(b.nextOrder||0)) { b.nextOrder = S.t+3; restock(S,b,b.fill&&!b.fill.q ? Math.max(m?1.35:1.25,FILL[b.fill.d]) : undefined,true); }
  // El gerente llama a un refuerzo si lo que se va vale más de lo que cuesta
  if (m && b.now.cap>0 && b.now.want>b.now.cap*1.3 && !temps(S,b)) { const c = tempCost(S,b), left = OPENH-(h-H0); if (c<=m.limit*1.5 && S.cash>c*4 && Math.min(left,6)*Math.min(b.now.want-b.now.cap,TYPES[b.type].rate||2)*ticket(b)*.4>c) callTemp(S,b); }
  if (T.machine && b.broken && (m || crew(b,'limpiar').length) && R()<dt*.25) { if (S.cash>45) { pay(S,b,'other',45,'fix'); b.broken--; } }
}
// Lo que se gasta de cada artículo en un día, según la demanda y la capacidad reales
function dayNeed(S,b,w) {
  const T = TYPES[b.type], u = {}; let c = 0;
  for (let i=0;i<OPENH;i++) if (T.hours[i]) c += Math.min(demand(S,{...b, spot:b.plan?b.plan[i<6?0:i<12?1:2]:null},H0+i,w), Math.max(capacity(S,b,H0+i), .3*T.rate));
  for (const [k,p] of menu(b)) { const n = c*p.w*spendK(b); if (p.bake) u[k] = n; for (const i in p.use) u['i:'+i] = (u['i:'+i]||0)+n*p.use[i]; }
  for (const J of S.jobs.on) if (J.type===b.type) { const n = J.left/Math.max(1,(J.end-S.t)/DAYH)/Math.max(1,S.biz.filter(x => x.type===J.type).length), p = T.products[J.p]; if (p.bake) u[J.p] = (u[J.p]||0)+n; for (const i in p.use) u['i:'+i] = (u['i:'+i]||0)+n*p.use[i]; }
  u.c = c; return u;
}
// Relleno predeterminado de cada negocio: para tantos días de venta, o una cantidad fija de cada artículo (fill.q)
const FILL = [1.15,2.1,3.1];
// Hasta cuánto llenar de cada artículo. Si no cabe todo, se reparte el sitio en proporción
function fillTo(S,b,days) {
  const T = TYPES[b.type], F = b.fill||{d:0,q:null}, need = dayNeed(S,T.wk?{...b,wkd:weekend(S)||seasonDay(S)===SEASON_D-3}:b,S.weather[1]), to = {}; let sum = 0; if (days===undefined && F.q) return {...F.q}; if (days===undefined) days = FILL[F.d];
  for (const k in T.items) { if (T.items[k].own) { to[k] = 0; continue; } const rot = T.items[k].rot, per = b.type==='panaderia' ? bakeUse(b)*1.1 : need['i:'+k]||0; sum += to[k] = Math.ceil(per*(rot>.3 ? Math.min(days,1.1) : b.type==='ropa'&&k==='temp' ? Math.min(days,Math.max(.4,seasonLeft(S)-.5)) : days))+(T.few?2:0); }
  const cap = store(S,b); if (sum>cap) for (const k in to) to[k] = Math.floor(to[k]*cap/sum); return to;
}
function fillList(S,b,days,auto) {
  const to = fillTo(S,b,days), list = []; let room = store(S,b)-held(b);
  for (const k in to) { const have = b.stock[k]+b.orders.filter(o => o.k===k).reduce((a,o) => a+o.q,0); if (have<to[k]*(auto?.6:1)) { const q = Math.min(room, Math.ceil(to[k]-have)); if (q>0) { list.push([k,q]); room -= q; } } }
  return list;
}
// La leche de la finca espera en el tanque de la cafetería y va pasando a la barra según se gasta
function pour(S,b) { const have = b.stock.cafe+b.orders.filter(o => o.k==='cafe').reduce((a,o) => a+o.q,0), q = Math.min(b.tap,fillTo(S,b).cafe-have,store(S,b)-held(b)); if (q>0) { b.tap -= q; b.stock.cafe += q; } }
const listCost = (S,b,list) => list.length ? feeOf(S)+list.reduce((s,[k,q]) => s+q*itemCost(S,b,k),0) : 0;
function restock(S,b,days,auto) {
  if (b.tap>0) pour(S,b); const list = fillList(S,b,days,auto); if (!list.length) return auto ? null : {ok:false, msg:'Ya tienes género para ese tiempo'};
  const total = listCost(S,b,list); if (auto && total>S.cash) { const f = Math.max(0,S.cash*.8/total); for (const l of list) l[1] = Math.floor(l[1]*f); }
  return order(S,b,Object.fromEntries(list.filter(l => l[1]>0)));
}
// Rellenar todos de una vez, cada uno con su relleno predeterminado
const fillAll = S => S.biz.filter(b => !(b.work&&b.work.kind==='reforma')).map(b => ({b, list:fillList(S,b)})).filter(x => x.list.length).map(x => ({...x, cost:listCost(S,x.b,x.list)}));
function restockAll(S) { let n = 0, c = 0, short = 0; const vans = []; for (const x of fillAll(S)) { const r = order(S,x.b,Object.fromEntries(x.list)); if (r.ok) { n++; c += x.cost; vans.push(x.b.id); } else short++; } return n ? {ok:true, msg:`Género pedido en ${n} ${n>1?'negocios':'negocio'}: ${eur(c)}${short?`. En ${short} no ha llegado el dinero`:''}`, vans} : {ok:false, msg:short?'No te llega el dinero':'Todos tienen ya su relleno'}; }
const FEE = 6, BILLS = .08;                       // reparto por pedido; luz, agua y seguros sobre las ventas
// ---------- Furgonetas propias ----------
// Cada pedido y cada envío es un viaje. Mientras queden viajes hoy, salen con lo tuyo: solo gastan gasóleo, y recoger tú el género lo abarata un poco
const vanTrips = S => S.fleet ? Math.floor(S.fleet.n*FLEET.trips*(S.fleet.wear>75?.6:1)) : 0, own$ = S => !!S.fleet&&S.fleet.used<vanTrips(S), feeOf = S => own$(S) ? FLEET.fuel : FEE;
// kind 1: pedido al proveedor. 0: envío de la finca. Se apunta lo que se paga, para poder comparar
function trip(S,kind,cost,goods) { const h = S.haul; h.cur.n++; h.cur.cost += cost; h.cur.goods += goods||0; if (kind) h.cur.o++; if (own$(S)) S.fleet.used++; }
const extMax = S => Math.round(9+S.fleet.rep*.09);
function buyFleet(S) { if (S.fleet) return {ok:false,msg:''}; if (S.lvl<need(S,'transporte')) return {ok:false,msg:`Llega con el nivel ${need(S,'transporte')}`}; if (S.cash<FLEET.c) return {ok:false,msg:'No te llega el dinero'}; money(S,-FLEET.c,'prop'); S.fleet = {n:FLEET.n, wear:12, used:0, ext:1, auto:1, rep:30, last:null, since:day(S)}; S.flags.fleet = 1; S.dirty = 1; return {ok:true,msg:'Ya tienes tu propia empresa de furgonetas'}; }
function moreVan(S,d) { const f = S.fleet; if (d>0) { if (f.n>=FLEET.max) return {ok:false,msg:'No caben más en el garaje'}; if (S.cash<FLEET.van) return {ok:false,msg:'No te llega el dinero'}; money(S,-FLEET.van,'prop'); f.n++; S.dirty = 1; return {ok:true,msg:'Una furgoneta más, con su conductor'}; } if (f.n<2) return {ok:false,msg:'Es la última. Si no la quieres, vende la empresa'}; f.n--; const v = Math.round(FLEET.van*FLEET.back); money(S,v,'propin'); S.dirty = 1; return {ok:true,msg:`Furgoneta vendida por ${eur(v)}`}; }
const fleetVal = S => S.fleet ? Math.round(S.fleet.n*FLEET.van*FLEET.back/50)*50 : 0, fixVans = S => Math.round(FLEET.fix*S.fleet.n*(ownShop(S)?.6:1)), ownShop = S => S.biz.some(b => b.type==='mecanico'&&!stopped(S,b));
function serviceVans(S) { const c = fixVans(S); if (S.cash<c) return {ok:false,msg:'No te llega el dinero'}; money(S,-c,'fix'); S.week.profit -= c; S.fleet.wear = 5; return {ok:true,msg:'Furgonetas revisadas'}; }
function sellFleet(S) { const v = fleetVal(S); money(S,v,'propin'); S.fleet = null; S.dirty = 1; return {ok:true,msg:`Empresa vendida por ${eur(v)}`}; }
function fleetDay(S) {
  const h = S.haul; h.days.push(h.cur); if (h.days.length>7) h.days.shift(); h.cur = {n:0,o:0,cost:0,goods:0}; const f = S.fleet; if (!f) return; const cap = vanTrips(S), ext = f.ext ? Math.min(Math.max(0,cap-f.used),extMax(S)) : 0, pay_ = f.n*(FLEET.driver+FLEET.keep)+ext*FLEET.fuel, inc = ext*FLEET.ext;
  if (inc) money(S,inc,'ext'); money(S,-pay_,'van'); S.week.profit += inc-pay_; f.wear = Math.min(100,f.wear+(2+(f.used+ext)/f.n*.7)*(ownShop(S)?.5:1)); f.rep = clamp(f.rep+(ext?(f.wear>75?-4:2.5):-1),0,100); f.last = {own:f.used, ext, inc, cost:pay_, cap}; f.used = 0; if (f.wear>60&&f.auto&&S.cash>fixVans(S)*3) serviceVans(S);
}
// Lo que ha costado mover el género estos días y lo que habría costado con flota propia
function haulView(S) {
  const D = S.haul.days.length ? S.haul.days : [S.haul.cur], n = D.length, avg = k => D.reduce((s,d) => s+d[k],0)/n, trips = avg('n'), v = S.fleet ? S.fleet.n : FLEET.n, cap = v*FLEET.trips, mine = Math.min(trips,cap), ext = Math.min(cap-mine,S.fleet?extMax(S):9), fix = FLEET.fix*v*(2+FLEET.trips*.7)/55;
  const goods = avg('goods')/(S.fleet?1-FLEET.off:1), now = S.fleet ? avg('o')*FEE+(trips-avg('o'))*SHIP.c : avg('cost'); return {n, trips, now, off:goods*FLEET.off, fuel:mine*FLEET.fuel, ext, extInc:ext*(FLEET.ext-FLEET.fuel), fix, crew:v*(FLEET.driver+FLEET.keep), net:now+goods*FLEET.off-mine*FLEET.fuel+ext*(FLEET.ext-FLEET.fuel)-v*(FLEET.driver+FLEET.keep)-fix};
}
function order(S,b,q) {
  const fee = feeOf(S); let c = fee, n = 0; for (const k in q) { c += q[k]*itemCost(S,b,k); n += q[k]; }
  if (!n) return {ok:false, msg:'No has elegido nada'}; if (held(b)+n>store(S,b)+.5) return {ok:false, msg:'No cabe tanto en el almacén'}; if (c>S.cash) return {ok:false, msg:'No te llega el dinero'};
  b.today.stock += c; S.week.profit -= c; money(S,-fee,own$(S)?'van':'deliv',b); trip(S,1,fee,c-fee); for (const k in q) if (q[k]>0) money(S,-q[k]*itemCost(S,b,k),'s:'+k,b,q[k]); for (const k in q) if (q[k]>0) b.orders.push({k, q:q[k], at:S.t+.5}); S.flags.order = 1; return {ok:true, msg:`Pedido hecho: ${eur(c)}. Llega en un momento`, van:b.id};
}
const bakeUse = b => Object.entries(b.bakePlan).reduce((s,[k,n]) => s+n*TYPES.panaderia.products[k].use.harina, 0);
// Hornadas: lo del día se decide y se paga a las 6, y va saliendo por tandas, siempre por delante de lo que se suele vender. Horas contadas desde las 6
const hm = x => `${Math.floor(H0+x)%DAYH}:${String(Math.round(x%1*60)).padStart(2,'0')}`, BATCH = {pan:[0,2,4,6,8,10], bollo:[0,2.5,4.5,6.5,8.5,10.5], tarta:[0,3,6,9]}, NIGHT0 = 20;
const soldBy = x => { const H = TYPES.panaderia.hours, all = H.reduce((a,v) => a+v,0); let s = 0; for (let i=0;i<H.length;i++) s += H[i]*clamp(x-i); return s/all; };
const batchUp = (k,i) => i>=BATCH[k].length-1 ? 1 : soldBy(BATCH[k][i+1]+2), batchAt = (k,x) => { let i = 0; while (i<BATCH[k].length-1&&BATCH[k][i+1]<=x+1e-6) i++; return i; };
function rise(S,b) { if (!b.due) return; const x = S.t%DAYH; for (const k in b.due) { const f = batchUp(k,batchAt(k,x)); if (f>b.out[k]) { b.baked[k] = (b.baked[k]||0)+b.due[k]*(f-b.out[k]); b.out[k] = f; } } }
// Cómo va cada producto: tanda en marcha, cuánto le falta y a qué hora sale
function ovenView(S,b) {
  const x = S.t%DAYH, sh = [0,.25,.5][b.mode]; return Object.keys(b.bakePlan).map(k => { const B = BATCH[k], o = {k, now:b.baked[k]||0}, n = b.due ? b.due[k] : 0;
    if (x>=NIGHT0||x>=OPENH) return {...o, night:1, p:clamp((x-NIGHT0)/(DAYH-NIGHT0)), at:0, q:b.bakePlan[k]*(1-sh)*batchUp(k,0)};
    if (!b.due) return {...o, done:1, all:0}; const i = batchAt(k,x); if (i>=B.length-1) return {...o, done:1, all:n};
    return {...o, p:clamp((x-B[i])/(B[i+1]-B[i])), at:B[i+1], q:n*(batchUp(k,i+1)-batchUp(k,i))}; });
}
function bake(S,b) {
  let waste = 0; for (const k in b.baked) waste += b.baked[k]*TYPES.panaderia.products[k].use.harina*.32; b.wasteY = waste;
  b.baked = {}; b.due = null; if (stopped(S,b)) return;
  if (b.mgr || b.auto==='bake') { const n = dayNeed(S,b), f = 1/(1-[0,.25,.5][b.mode]); for (const k in b.bakePlan) b.bakePlan[k] = Math.round((n[k]||0)*f*1.04); }
  const use = bakeUse(b), f = Math.min(1, oven(S,b)/Math.max(1,use), b.stock.harina/Math.max(1,use)), sh = [0,.25,.5][b.mode], due = {}; let sold = 0; b.out = {};
  for (const k in b.bakePlan) { const n = b.bakePlan[k]*f, p = TYPES.panaderia.products[k]; due[k] = n*(1-sh); b.out[k] = b.baked[k] = 0; sold += n*sh*p.p*((styleOf(b)||{}).whole||.65); }
  b.due = due; rise(S,b); b.stock.harina = Math.max(0, b.stock.harina-use*f); b.short = f<.97;
  if (sold) { money(S,sold,'whole',b); b.today.sales += sold; b.whole = sold; S.week.profit += sold; S.stats.earned += sold; gainXp(S,sold*.006); } else b.whole = 0;
}

// ---------- Libro de cuentas. Todo lo que mueve S.cash pasa por money(): así las cuentas cuadran siempre con la caja ----------
// S.books.cur es el día en curso y S.books.days los últimos 7 cerrados: {d, c0 y c1: caja al abrir y al cerrar, g: de la empresa, b: por negocio}
// En cada uno, m: euros por concepto (+ entra, - sale) y u: unidades vendidas. Conceptos en BOOK (data.js); 'p:' es un producto y 's:' un artículo
const newDay = S => ({d:day(S), c0:S.cash, g:{}, b:{}});
function money(S,n,k,b,u) {
  S.cash += n; if (!n) return; const C = S.books.cur; let m = C.g;
  if (b) { const e = C.b[b.id] = C.b[b.id]||{n:name(b), t:b.type, m:{}, u:{}}; m = e.m; if (u) e.u[k] = (e.u[k]||0)+u; if (BOOK[k.split(':')[0]].z!==2) b.wk = (b.wk||0)+n; }
  m[k] = (m[k]||0)+n;
}
const cents = o => { for (const k in o) { o[k] = Math.round(o[k]*100)/100; if (!o[k]) delete o[k]; } };
function closeBooks(S) { const C = S.books.cur; C.c1 = S.cash; cents(C.g); for (const i in C.b) { cents(C.b[i].m); cents(C.b[i].u); } S.books.days.push(C); if (S.books.days.length>7) S.books.days.shift(); S.books.cur = newDay(S); }
// Lo que se pagará al cerrar hoy, con lo que hay ahora
// El director de personal: lo que se paga de cada sueldo. A la finca se le apunta en payK, porque lleva sus cuentas aparte
const payK = S => 1-.04*spec(S,'personal'), setPay = S => { if (S.farm) S.farm.payK = payK(S); };
const payroll = S => S.biz.reduce((s,b) => s+(stopped(S,b)==='obra'?0:b.staff.reduce((a,e) => a+e.pay,0)+(b.mgr?b.mgr.pay:0)),0)+(S.farm?farm.wages(S.farm)/(S.farm.payK||1):0);
function due(S,b) { const T = TYPES[b.type], m = {}, w = b.staff.reduce((s,e) => s+e.pay,0); if (stopped(S,b)!=='obra') { m.staff = -w*payK(S); if (b.mgr) m.mgr = -b.mgr.pay*payK(S); if (modeCost(b)) m.fix = -modeCost(b); if (b.lot) m.bills = -b.today.sales*BILLS; } if (b.lot && S.lots[b.lot].own==='rent') m.rent = -S.lots[b.lot].rent; return m; }
const taxNow = (S,more=0) => Math.max(0,(S.week.profit+more)*(.2-.024*spec(S,'fiscal')));
// Lo que se cargará al cerrar el día (en negativo): sueldos, alquileres y recibos
const dawnDue = S => { let v = 0; for (const b of S.biz) v += Object.values(due(S,b)).reduce((s,x) => s+x,0); if (S.farm) v += Object.values(farm.due(S.farm)).reduce((s,x) => s+x,0); for (const k in S.specs) v -= S.specs[k].pay; for (const l of LOTS) if (S.lots[l.id].own==='rent'&&!at(S,l.id)) v -= S.lots[l.id].rent; return v; };
const taxRate = S => .2-.024*spec(S,'fiscal');
// Lo que tributa un día normal: lo ganado esta semana, y para los días que faltan, el ritmo de la anterior. Las obras y reformas ya están descontadas, así que en semanas de obras sale menos
function taxBase(S) { const n = S.week.n+(S.t%DAYH)/DAYH, w = S.week.profit+dawnDue(S); return Math.max(0,S.lastBase!==undefined ? (w+S.lastBase*(7-n))/7 : n>=.5 ? w/n : S.log.length ? S.log[S.log.length-1] : 0); }
// Lo que ahorraría al día un especialista con esas estrellas, donde se puede contar en euros: impuestos y género
function specSave(S,k,st) {
  if (k==='fiscal') return taxBase(S)*.024*st;
  if (k==='compras') { const now = 1-.025*spec(S,'compras'); return S.biz.reduce((s,b) => s+lately(b,'stock'),0)/now*.025*st; }
  if (k==='personal') return payroll(S)*.04*st;
  return null;
}
// Suma de un periodo: 'hoy', 'ayer' o 'semana'. Devuelve {g, b, days, c0, c1} con los conceptos sumados; en hoy, due aparte por negocio
function ledger(S,when) {
  const L = when==='hoy' ? [S.books.cur] : when==='ayer' ? S.books.days.slice(-1) : S.books.days.slice(-7), o = {g:{}, b:{}, days:L.length, c0:L.length?L[0].c0:0, c1:L.length?(when==='hoy'?S.cash:L[L.length-1].c1):0}, add = (a,m) => { for (const k in m) a[k] = (a[k]||0)+m[k]; };
  for (const x of L) { add(o.g,x.g); for (const i in x.b) { const e = o.b[i] = o.b[i]||{m:{}, u:{}}; e.n = x.b[i].n; e.t = x.b[i].t; add(e.m,x.b[i].m); add(e.u,x.b[i].u); } }
  for (const b of S.biz) { const e = o.b[b.id]; if (when==='hoy') { const x = o.b[b.id] = e||{m:{},u:{}}; x.due = due(S,b); } if (o.b[b.id]) { o.b[b.id].n = name(b); o.b[b.id].t = b.type; } }
  if (S.farm) { if (when==='hoy') { const x = o.b.farm = o.b.farm||{m:{},u:{}}; x.due = farm.due(S.farm); } if (o.b.farm) { o.b.farm.n = S.farm.label; o.b.farm.t = 'finca'; } }
  return o;
}
// Ingresos, gastos y lo que va aparte (obras, compras, préstamos...). El beneficio no cuenta lo de aparte
function sums(m,d) { const o = {inc:0, exp:0, out:0}; for (const x of [m,d||{}]) for (const k in x) { const z = BOOK[k.split(':')[0]].z; o[z===0?'inc':z===1?'exp':'out'] += x[k]; } o.net = o.inc+o.exp; return o; }
const KIND = {wages:'staff', rent:'rent', inv:'works', other:'misc', stock:'s'};
function pay(S,b,kind,n,k) { money(S,-n,k||KIND[kind],b); S.week.profit -= n; if (b) b.today[kind] += n; }
// Nivel que hace falta para algo
const need = (S,k) => LV[k]||(TYPES[k]?TYPES[k].lvl:1);
function gainXp(S,n) { S.xp += n; while (S.xp>=xpFor(S.lvl+1)) { S.lvl++; S.choose++; S.up = S.lvl; say(`Nivel de empresario ${S.lvl}`,'level'); } }

// Los impuestos son de toda la empresa: a cada negocio se le apunta su parte, según lo que ganó en la semana
function payTax(S,tax) { const sum = Math.max(S.week.profit,S.biz.reduce((s,b) => s+Math.max(0,b.wk||0),0)); if (tax>0) { let rest = tax; for (const b of S.biz) if (b.wk>0) { const v = tax*b.wk/sum; rest -= v; money(S,-v,'tax',b); } if (rest>.005) money(S,-rest,'tax'); else S.cash -= rest; } for (const b of S.biz) b.wk = 0; }

// Nota del día de un negocio, de 0 a 100, y lo que ha perdido en cada cosa
function mark(b) {
  const t = b.today, all = t.n+t.lost; if (t.n<1) return {v:0, miss:{cerrado:100}};
  const miss = {estrellas:30*(1-clamp((b.rating-2)/2.2)), colas:25*clamp(t.busy/all*1.6), género:25*clamp(t.dry/all*3), limpieza:20*(1-clamp((b.clean-25)/50))};
  return {v:100-Object.values(miss).reduce((s,v) => s+v,0), miss};
}
// Experiencia del día: la nota media, y un 25 % más por cada negocio de más. Llevarlo bien acelera de verdad: una nota de 60 da la mitad que una de 100,
// y cada día seguido por encima de 85 suma un 6 % más, hasta el 30 %
const STREAK = [85,.06,5];
function dayXp(S,marks,off) {
  if (!marks.length) return {xp:0, v:0, bad:null}; const v = marks.reduce((s,m) => s+m.v,0)/marks.length, sum = {}; for (const m of marks) for (const k in m.miss) sum[k] = (sum[k]||0)+m.miss[k]/marks.length;
  const w = Object.entries(sum).sort((a,b) => b[1]-a[1])[0], st = S.streak = v>=STREAK[0] ? Math.min(99,(S.streak||0)+(off?0:1)) : 0, run = STREAK[1]*Math.min(STREAK[2],Math.max(0,st-1)), xp = 100*Math.pow(v/100,1.4)*(1+run)*(1+.25*Math.min(12,marks.length-1))*(off?.5:1); if (v>=75) S.flags.good = 1; gainXp(S,xp); return {xp:Math.round(xp), v:Math.round(v), st, run, bad:w&&w[1]>4?w[0]:null};
}

// Cambios al cerrar el día
function closeDay(S,off) {
  let net = 0; S.stats.days++; const marks = [], turn = seasonDay(S)===0;
  for (const b of S.biz) {
    if (stopped(S,b)!=='obra') marks.push({...mark(b), id:b.id, busy:Math.round(b.today.busy), dry:Math.round(b.today.dry), all:Math.round(b.today.n+b.today.lost)});
    const T = TYPES[b.type], shut = stopped(S,b)==='obra';
    if (b.type==='ropa') { if (turn) { const n = Math.round(b.stock.temp); b.stock.viejo += b.stock.temp; b.stock.temp = 0; if (n>4) say(`Empieza ${SEASONS[season(S)]}: ${n} prendas de ${name(b)} han pasado de moda. En rebajas aún se venden`,'bad'); } else if (seasonLeft(S)===2&&!off) say(`En 2 días cambia la temporada. A ${name(b)} le quedan ${Math.round(b.stock.temp)} prendas de ${SEASONS[season(S)]}`); }
    if (T.theft) { let v = b.today.sales*theft(b); b.stole = 0; for (const k of ['movil','compu','acces']) { const c = T.items[k].c, n = Math.min(b.stock[k],v*(k==='compu'?.3:k==='movil'?.6:1)/c); b.stock[k] -= n; v -= n*c; b.stole += n*c; } }
    if (T.noise&&!shut) noiseStep(S,b,off);
    if (b.type==='gimnasio') { b.moves = [Math.round(b.joined||0),Math.round(b.left||0)]; b.joined = b.left = 0; }
    if (!shut) { pay(S,b,'wages',b.staff.reduce((s,e) => s+e.pay, 0)*payK(S)); if (b.mgr) pay(S,b,'wages',b.mgr.pay*payK(S),'mgr'); if (modeCost(b)) pay(S,b,'other',modeCost(b),'fix'); if (b.lot) pay(S,b,'other',b.today.sales*BILLS,'bills'); }
    if (b.lot && S.lots[b.lot].own==='rent') pay(S,b,'rent',S.lots[b.lot].rent);
    for (const k in b.stock) b.stock[k] *= 1-T.items[k].rot*Math.pow(.86,b.up.alm)*(1-.06*spec(S,'compras'));
    if (b.spoil && b.spoil.day<=day(S)) { b.stock[b.spoil.k] = Math.max(0,b.stock[b.spoil.k]-b.spoil.q); b.spoil = null; }
    const t = b.today; t.net = t.sales-t.stock-t.wages-t.rent-t.other; net += t.net; b.hist.push({net:Math.round(t.net), sales:Math.round(t.sales), stock:Math.round(t.stock), wages:Math.round(t.wages), rent:Math.round(t.rent), other:Math.round(t.other), n:Math.round(t.n), lost:Math.round(t.lost)}); if (b.hist.length>14) b.hist.shift();
    b.prev = {...t}; b.today = zero(); b.tired = Math.max(0,b.tired-1); b.ads = b.ads.filter(a => a.end>S.t); if (b.mgr) manage(S,b);
    for (const e of [...b.staff]) { if (e.away) { e.away--; } if (e.mood<24 && R()<.45) { fire(S,b,e.id,true); say(`${e.n} deja ${name(b)}: estaba quemado con el trabajo`,'bad'); } }
  }
  for (const l of LOTS) { const o = S.lots[l.id]; o.off = 0;
    if (o.tenant) { if (R()<o.tenant.risk) { o.tenant.late = (o.tenant.late||0)+1; } else { money(S,o.tenant.pay,'let'); S.week.profit += o.tenant.pay; net += o.tenant.pay; } }
    if (o.own==='rent' && !at(S,l.id)) { money(S,-o.rent,'empty'); S.week.profit -= o.rent; net -= o.rent; }
    if (o.own==='rent' && day(S)>=(o.review||1e9)) { o.review = day(S)+15; const up = .05-.008*spec(S,'abogado'); o.rent = Math.round(o.rent*(1+up)); say(`Sube el alquiler de ${l.n} a ${eur(o.rent)} al día`); }
  }
  let sal = 0; for (const k in S.specs) sal += S.specs[k].pay; if (sal) { money(S,-sal,'specs'); S.week.profit -= sal; net -= sal; }
  net += brandDay(S,off); jobsDay(S,off);
  const fm = S.farm&&farm.mark(S); if (fm) marks.push({...fm,id:'farm'}); S.marks = {day:day(S), L:marks};
  if (S.farm) missions(S); setPay(S); farm.close(S); fleetDay(S); payLoans(S,off);
  if (++S.week.n>=7) { const k = .2-.024*spec(S,'fiscal'), tax = Math.max(0,S.week.profit*k); S.lastBase = Math.max(0,S.week.profit)/7; payTax(S,tax); S.lastTax = Math.round(tax); if (tax) say(`Impuestos de la semana: ${eur(tax)}`); S.week = {profit:0,n:0};
    for (const f of FIRMS) { const h = S.hold[f.id]; if (h && f.div) { const v = h.n*S.firms.find(x => x.id===f.id).p*f.div; money(S,v,'div'); if (v>1) say(`Dividendos de ${f.n}: ${eur(v)}`,'good'); } } }
  // El resultado del día sale del libro: ingresos menos gastos, sin obras, compras ni préstamos
  const C = S.books.cur; net = [C.g,...Object.values(C.b).map(e => e.m)].reduce((s,m) => s+sums(m).net,0);
  S.log.push(Math.round(net)); if (S.log.length>30) S.log.shift(); S.stats.best = Math.max(S.stats.best,net);
  makeReport(S,net,sal,dayXp(S,marks,off));
  S.last = {net, sal}; if (S.stats.days<3) say(`Cierre del día: ${net>=0?'+':''}${eur(net)}`, net>=0?'good':'bad');
  closeBooks(S); overdraft(S,off); if (!off) rivals(S);
  if (S.times.end<=day(S)) { const k = S.times.k==='normal' ? pick(['crisis','auge']) : 'normal'; S.times = {k, end:day(S)+(k==='normal'?5+Math.floor(R()*4):4+Math.floor(R()*3))}; say(`${TIMES[k].n}. ${TIMES[k].d}`,k==='crisis'?'bad':''); }
  // Barrio
  for (const z in S.zone) { const mine = S.biz.filter(b => place(b).zone===z), a = mine.length ? (mine.reduce((s,b) => s+b.rating,0)/mine.length-3)*.0022*Math.min(3,mine.length) : 0; S.zone[z] = clamp(S.zone[z]*(1+a+gauss()*.004+(1-S.zone[z])*.003), .7, 2); }
  S.weather.shift(); S.weather.push(rollWeather());
}
function dawn(S) {
  if (S.city && S.city.end<=S.t) S.city = null; if (S.supply && S.supply.end<=S.t) S.supply = null;
  if (!S.city && S.stats.days>2 && R()<.16) { const z = pick(Object.keys(ZONES).filter(k => areaOn(S,AREAS[k]?k:null))), c = pick([['Fiesta de barrio',1.6,1],['Obras en la calle',.62,3],['Mercadillo',1.4,2],['Congreso',1.45,2]]); S.city = {zone:z, k:c[1], n:c[0], end:S.t+c[2]*DAYH-1}; say(`${c[0]} en ${ZONES[z].n}: ${c[1]>1?'+':'-'}${Math.round(Math.abs(c[1]-1)*100)} % de gente`, c[1]>1?'good':'bad'); }
  const breadOf = S.biz.some(b => b.type==='panaderia' && !stopped(S,b));
  for (const b of S.biz) { b.bread = breadOf && (b.type==='cafeteria'||b.type==='restaurante'); if (b.type==='panaderia') bake(S,b); }
  farm.dawn(S);
}

// ---------- Gerente ----------
function manage(S,b) {
  const m = b.mgr, T = TYPES[b.type], n = b.now; let left = m.limit;
  for (const e of b.staff) if (e.mood<40 && R()<.2+m.skill*.12) { e.pay = Math.round(e.pay*1.06); e.mood += 12; }
  if (b.plan && b.plan.length) { const best = [8,14,20].map(h => spots(S).map(s => { let v = 0; for (let i=-2;i<4;i++) v += demand(S,{...b,spot:s.id},Math.min(23,h+i)); return [v*(1+gauss()*.3/m.skill),s.id]; }).sort((a,c) => c[0]-a[0])[0][1]); b.plan = best; }
  const t = b.prev, over = t.lost/Math.max(1,t.n+t.lost), q = quality(S,b);
  if (m.goal==='ganar') { let bt = b.tier, bv = -1; for (let i=0;i<4;i++) { const c = {...b,tier:i}; const v = dayNeed(S,c).c*(TIERS[i].k-.3)*(q<TIERS[i].q-8?.6:1)*(1+gauss()*.05*(5-m.skill)); if (v>bv) { bv = v; bt = i; } } b.tier = bt; }
  if (m.goal==='cuidar') { b.tier = q>=TIERS[3].q+8 ? 3 : q>=TIERS[2].q+8 ? 2 : 1; if (b.sup===0) b.sup = 1; }
  const open_ = rolesOf(b).filter(r => (r==='atender'||r==='cocina')&&freeOf(S,b,r)>0); if (over>.22 && open_.length && b.staff.length<slots(S,b) && R()<.5) { const c = candidate(S,b.type,m.skill), r = open_.length>1 ? T.cookRate&&cooks(b).length<crew(b,'atender').length?'cocina':'atender' : open_[0]; c.pay = Math.round(c.pay*PAYK[r]); if (c.pay<=left) { c.role = r; b.staff.push(c); left -= c.pay; say(`El gerente de ${name(b)} contrata a ${c.n}`); } }
  if (m.goal==='crecer') { if (!b.work && upUsed(b)<UPTOP) { const k = over>.15 ? 'cap' : pick(['cal','amb','cal','alm']); const c = upCost(S,b,k); if (b.up[k]<5 && c<=m.limit*4 && c<S.cash*.25) upgrade(S,b,k); } if (over<.08 && !b.tired && ADS.octavillas.c<=left && S.cash>500) advertise(S,b,'octavillas'); }
}

// ---------- Personal ----------
const wage = (spd,cr,T,role) => Math.round((26+(spd+cr)*6.2)*T.pay*(PAYK[role]||1));
function candidate(S,type,bonus=0) {
  const T = TYPES[type], lift = (room(S,'escuela')*.12+spec(S,'personal')*.22+perk(S,'olfato')*.15+Math.min(.8,S.lvl*.07)+bonus*.05), v = () => clamp(Math.round((1.3+R()*2.4+lift)*2)/2,1,5), spd = v(), cr = v();
  return {id:'e'+S.seq++, n:pick(NAMES), look:Math.floor(R()*1e6), spd, care:cr, pot:clamp(Math.ceil(Math.max(spd,cr)+R()*2),2,5), pay:Math.round(wage(spd,cr,T)*(.93+R()*.16)), mood:72, trait:R()<.55?'normal':pick(['rapido','amable','ambicioso','fiel','manitas','dormilon']), role:'atender', xp:0};
}
// Cada negocio tiene sus candidatos, y cambian cada dos días
function pool(S,b,fresh) { if (fresh || !b.pool || day(S)>=b.poolDay+2) { b.pool = [0,0,0].map(() => candidate(S,b.type)); b.poolDay = day(S); } return b.pool; }
function hire(S,b,id,role) {
  if (b.staff.length>=slots(S,b)) return {ok:false, msg:'No cabe más gente en este local'}; const i = pool(S,b).findIndex(c => c.id===id); if (i<0) return {ok:false, msg:'Ya no está disponible'};
  if (!role||freeOf(S,b,role)<1) role = rolesOf(b).find(r => freeOf(S,b,r)>0); if (!role) return {ok:false, msg:'Todos los puestos están cubiertos'};
  const e = b.pool.splice(i,1)[0]; e.role = role; e.pay = Math.round(e.pay*PAYK[role]); b.staff.push(e); S.flags.hire = 1; return {ok:true, msg:`${e.n} empieza ahora mismo: ${jobN(b,role).toLowerCase()}`};
}
// Cambiar de función. Si la otra está cubierta, se intercambian. Cada función tiene su sueldo
function assign(S,b,id,role) {
  const e = b.staff.find(x => x.id===id); if (!e||e.role===role||!JOBS[b.type][role]) return {ok:false,msg:''}; const o = freeOf(S,b,role)>0 ? null : b.staff.find(x => x.role===role), put = (x,r) => { x.pay = Math.round(x.pay*PAYK[r]/PAYK[x.role]); x.role = r; }, was = e.role; if (!o&&freeOf(S,b,role)<1) return {ok:false,msg:'Ese puesto no existe todavía en este local'};
  put(e,role); if (o) put(o,was); S.dirty = 1; return {ok:true,msg:o?`${e.n} y ${o.n} se cambian el puesto`:`${e.n} pasa a ${jobN(b,role).toLowerCase()} y cobra ${eur(e.pay)} al día`};
}
function fire(S,b,id,self) { const e = b.staff.find(x => x.id===id); if (!e) return {ok:false,msg:''}; b.staff = b.staff.filter(x => x!==e); if (!self) { const c = e.pay*2; pay(S,b,'other',c,'hr'); return {ok:true, msg:`Has despedido a ${e.n}. Finiquito: ${eur(c)}`}; } return {ok:true,msg:''}; }
const courseCost = (S,b,e) => Math.round(e.pay*(1.6+Math.min(e.spd,e.care)*.5)*(1-.06*room(S,'escuela')));
// Qué mejora el próximo curso: lo que lleve más bajo, hasta su tope
const courseNext = e => e.spd<=e.care&&e.spd<e.pot ? 'spd' : e.care<e.pot ? 'care' : e.spd<e.pot ? 'spd' : null, courseGain = b => TRAINK/Math.max(1,b.staff.length);
// Curso del gerente: una estrella más de talento
const mgrCourseCost = (S,b) => Math.round(b.mgr.pay*(3+b.mgr.skill*1.2)*(1-.06*room(S,'escuela'))/5)*5, mgrCourseH = S => DAYH*(1-.06*room(S,'escuela'));
function trainMgr(S,b) { const m = b.mgr; if (!m) return {ok:false,msg:''}; if (m.course) return {ok:false,msg:'Ya está en un curso'}; if (m.skill>=5) return {ok:false,msg:'Ya tiene todo el talento'}; const c = mgrCourseCost(S,b); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; pay(S,b,'other',c,'hr'); m.course = S.t+mgrCourseH(S); S.flags.train = 1; S.dirty = 1; return {ok:true,msg:`${m.n} empieza el curso. Sigue llevando el negocio mientras tanto`}; }
function train(S,b,id) {
  const e = b.staff.find(x => x.id===id); if (!e) return {ok:false,msg:''}; const c = courseCost(S,b,e); if (e.course) return {ok:false,msg:'Ya está en un curso'}; if (e.spd>=e.pot && e.care>=e.pot) return {ok:false,msg:'Ya ha llegado a su tope'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'};
  pay(S,b,'other',c,'hr'); e.course = S.t+9*(1-.06*room(S,'escuela'))*(e.trait==='ambicioso'?.6:1); S.flags.train = 1; return {ok:true,msg:`${e.n} empieza el curso. Sigue trabajando mientras tanto`};
}
const raise = (S,b,id) => { const e = b.staff.find(x => x.id===id); if (!e) return {ok:false,msg:''}; e.pay = Math.round(e.pay*1.08); e.mood = Math.min(100,e.mood+14); return {ok:true,msg:`${e.n} cobra ahora ${eur(e.pay)} al día`}; };
function mgrOptions(S,b) { if (!b.mgrPool || day(S)>=b.mgrDay+3) { b.mgrDay = day(S); b.mgrPool = [1,2,3].map(i => { const sk = clamp(i+Math.floor(R()*2)+(spec(S,'personal')>2?1:0),1,5); return {id:'g'+S.seq++, n:pick(NAMES), look:Math.floor(R()*1e6), skill:sk, pay:Math.round((38+sk*20)*TYPES[b.type].pay*Math.sqrt(sizeK(S,b)))}; }); } return b.mgrPool; }
function hireMgr(S,b,id) { if (S.lvl<need(S,'gerente')) return {ok:false,msg:`Los gerentes llegan con el nivel ${need(S,'gerente')}`}; const m = mgrOptions(S,b).find(x => x.id===id); if (!m) return {ok:false,msg:''}; b.mgr = {...m, goal:'ganar', limit:80}; b.mgrPool = null; S.flags.mgr = 1; if (S.me===b.id) S.me = null; return {ok:true,msg:`${m.n} se hace cargo de ${name(b)}`}; }

// ---------- Mejoras, obras y publicidad ----------
const obraK = S => 1-.08*perk(S,'obra');
const upCost = (S,b,k) => { const T = TYPES[b.type]; return Math.round((90+T.setup*.085)*sizeK(S,b)*(1+.75*b.up[k]+.35*b.up[k]*b.up[k])*(1+.06*upUsed(b))/5)*5; };
const upSecs = (S,b,k) => Math.round((8+TYPES[b.type].tier*14)*Math.pow(1.95,b.up[k])*(1+.04*upUsed(b))*obraK(S));
function upgrade(S,b,k) {
  if (b.work) return {ok:false,msg:'Ya hay una obra en marcha aquí'}; if (b.up[k]>=5) return {ok:false,msg:'Esta mejora ya está al máximo'}; const c = upCost(S,b,k); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'};
  pay(S,b,'inv',c); b.work = {kind:'mejora', k, from:S.now, end:S.now+upSecs(S,b,k)*1000, cost:c}; S.flags.up = 1; return {ok:true,msg:'Obra en marcha. El negocio sigue abierto'};
}
const rushCost = (S,w) => Math.max(10, Math.round((w.end-S.now)/1000*1.1/5)*5);
function rush(S,w) { const c = rushCost(S,w), b = S.biz.find(b => b.work===w); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-c,'works',b); S.week.profit -= c; w.end = S.now+(w.end-S.now)/2; return {ok:true,msg:'Turno doble: queda la mitad'}; }
const adLvl = (S,k) => LV[k] ? need(S,k) : ADS[k].lvl;
const partyOk = (S,b) => b.known<.6 && day(S)-b.since<5;
function adCost(S,b,k) { if (ADS[k].party) return Math.round((ADS[k].c+TYPES[b.type].setup*.05)/10)*10; return Math.round(ADS[k].c*(b.lot?Math.sqrt(sizeK(S,b)):.8)); }
function advertise(S,b,k) {
  const A = ADS[k], c = adCost(S,b,k); if (S.lvl<adLvl(S,k)) return {ok:false,msg:`Llega con el nivel ${adLvl(S,k)}`}; if (A.party && (!partyOk(S,b)||b.party)) return {ok:false,msg:'La inauguración ya pasó'}; if (b.ads.some(a => a.id===k && a.end>S.t)) return {ok:false,msg:'Ya está en marcha'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'};
  const m = ZONES[place(b).zone].mix; let v = A.k*(1-.3*Math.min(2,b.tired)); if (A.young) v *= .7+(m.est+m.tur)*.8; pay(S,b,'other',c,'ads'); let msg = `${A.n}: +${Math.round(v*100)} % de gente`;
  if (A.risk && b.rating<3.5) { v = .25; b.rating = Math.max(1,b.rating-.4); msg = 'El creador ha contado que no le gustó: baja tu valoración'; }
  else if (A.party) { b.party = 1; b.known = Math.min(1,b.known+A.party); msg = 'Fiesta en marcha: medio barrio se acerca a conocerte'; }
  else if (A.echo) b.echo = S.t+(A.days+12)*DAYH;
  b.ads.push({id:k, k:v, end:S.t+A.days*DAYH, all:A.all}); b.tired += A.all?1:1.5; S.flags.ad = 1; return {ok:true,msg};
}
// Tareas hechas en persona: mientras tanto dejas de atender
function doTask(S,b,kind) {
  if (S.task) return {ok:false,msg:'Ya estás con otra tarea'}; const k = 1-.2*Math.min(3,perk(S,'manos')); if (kind==='limpiar' && b.clean>94) return {ok:false,msg:'Está reluciente'}; if (kind==='reparar' && !b.broken) return {ok:false,msg:'No hay nada averiado'};
  S.task = {biz:b.id, kind, from:S.t, end:S.t+(kind==='limpiar'?.35:.6)*k}; return {ok:true,msg:''};
}
function repairAll(S,b) { const c = 60*b.broken; if (!b.broken) return {ok:false,msg:'No hay nada averiado'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; pay(S,b,'other',c,'fix'); b.broken = 0; b.wear = 0; return {ok:true,msg:`Técnico pagado: ${eur(c)}`}; }

// ---------- Especialidad ----------
const styleCost = (S,b) => Math.max(120,Math.round(TYPES[b.type].setup*.16*sizeK(S,b)*(b.style?1.6:1)/10)*10);
// Qué le falta para poder especializarse, o null si ya puede
const styleNeed = (S,b) => S.lvl<need(S,'especialidad') ? `Llega con el nivel ${need(S,'especialidad')}` : upUsed(b)<2 ? `Necesita 2 mejoras: lleva ${upUsed(b)}` : b.rating<3.3&&!b.style ? 'Necesita 3,3 estrellas' : null;
function setStyle(S,b,k) { const c = styleCost(S,b), no = styleNeed(S,b); if (no) return {ok:false,msg:no}; if (b.style===k) return {ok:false,msg:'Ya es su especialidad'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; pay(S,b,'inv',c); b.style = k; b.shut = Math.max(b.shut,S.t+3); S.flags.style = 1; synKey = ''; return {ok:true,msg:`${name(b)} será ${SPECIAL[b.type][k].n.toLowerCase()}. Abre en tres horas`}; }
// Lo que cambiaría: gente y gasto por cliente, frente a no tener especialidad
function styleView(S,b,k) { const f = st => { const c = {...b, style:st, shut:0}; let n = 0; for (let h=0;h<OPENH;h++) n += demand(S,{...c, spot:b.plan?b.plan[h<6?0:h<12?1:2]:null},H0+h,'nubes'); let v = 0; for (const [,p] of menu(c)) v += p.w*price(c,p); return [n,v]; }, a = f(null), z = f(k); return {people:z[0]/Math.max(.01,a[0])-1, spend:z[1]/Math.max(.01,a[1])-1, cap:((SPECIAL[b.type][k].cap||1)/(workPer({...b,style:k})/workPer({...b,style:null})))-1}; }

// ---------- Locales ----------
const priceK = S => (1-.04*perk(S,'regateo'))*(1-.03*spec(S,'abogado'));
const FL = {S:1.25, M:2.1, L:3.3, H:2.2};
const rentOf = (S,id) => { const l = LOT[id], o = S.lots[id]; return Math.round((22+l.flow*.42)*FL[l.size]*(ZONES[l.zone].rent||1)*S.zone[l.zone]*o.k*(o.ruin?.5:o.worn?.82:1)*(l.exp?1.06:1)*(o.exp?1.3:1)*(1+.22*(o.lux||0))); };
const value = (S,id) => { const o = S.lots[id], l = LOT[id]; return Math.round(rentOf(S,id)*(l.home?171*(1+.1*(o.lux||0))/(1+.22*(o.lux||0)):310)*(o.ruin?1.2:1)/100)*100; };
// Lo que pagaría un comprador: sin obras no pasa de lo que te costó y un poco más cada día; con obras, cobras lo que has mejorado
const salePrice = (S,id) => { const o = S.lots[id], v = value(S,id)*.96; return Math.round(o.paid ? Math.min(v, o.paid*(.96+.006*(day(S)-(o.since||0)))+(o.plus||0)*.96) : v); };
const improved = (S,id,f) => { const v = value(S,id); f(); S.lots[id].plus = (S.lots[id].plus||0)+Math.max(0,value(S,id)-v); };
const bizValue = (S,o) => Math.round(TYPES[o.npc.type].setup*(.35+o.npc.stars*.12)*(o.npc.riv?.55+o.npc.hp/125:1)*1.25/50)*50;
const buyCost = (S,id) => Math.round((value(S,id)*priceK(S)+(S.lots[id].npc?bizValue(S,S.lots[id]):0))/50)*50;
const deposit = (S,id) => Math.round(rentOf(S,id)*priceK(S)*2 + (S.lots[id].npc?bizValue(S,S.lots[id])*priceK(S):0));
const lotFree = (S,id) => { const o = S.lots[id]; return !o.own; };
const minLvl = (S,l) => need(S,l.home?'casas':'locales');
function takeOver(S,id) { const o = S.lots[id]; if (!o.npc) return; const n = o.npc; if (n.riv) { S.riv.beat++; S.riv.next = Math.max(S.riv.next,day(S)+9); } o.npc = null; o.had = TYPES[n.type].fam;
  if (S.lvl<need(S,n.type)) { say(`Aún no sabes llevar ese tipo de negocio: el local queda vacío`); return; }
  const b = open(S,n.type,{lot:id}); b.rating = n.stars; b.known = .8; if (n.type==='gimnasio') b.members = Math.round(150*sizeK(S,b)*(n.stars-1.5)/2); b.clean = 60; b.up.cap = n.stars>3.5?1:0; b.up.cal = n.stars>3.9?1:0; for (const k in TYPES[n.type].items) b.stock[k] = 25; b.staff.push(candidate(S,n.type)); if (TYPES[n.type].cook) b.staff.push({...candidate(S,n.type),role:'cocina'});
  if (n.prob==='plaga') { b.clean = 8; b.rating -= .5; say('Sorpresa: había una plaga. Hay que limpiar a fondo','bad'); }
  if (n.prob==='tuberias') { b.power = .7; b.fix = Math.round(TYPES[n.type].setup*.12/10)*10; say(`Sorpresa: la instalación está vieja y rinde un 30 % menos. Arreglarla cuesta ${eur(b.fix)}`,'bad'); }
  if (n.prob==='personal') { for (const e of b.staff) e.mood = 26; say('Sorpresa: el equipo está muy descontento','bad'); }
  if (n.prob==='deuda') { const d = Math.round(TYPES[n.type].setup*.1/10)*10; pay(S,b,'other',d); say(`Sorpresa: debían ${eur(d)} a proveedores y te toca pagarlos`,'bad'); }
}
function fixPower(S,b) { if (b.fix>S.cash) return {ok:false,msg:'No te llega el dinero'}; pay(S,b,'inv',b.fix); b.power = 0; b.fix = 0; return {ok:true,msg:'Instalación nueva: rinde al 100 %'}; }
function rentLot(S,id) { const l = LOT[id], o = S.lots[id], c = deposit(S,id); if (S.lvl<minLvl(S,l)||l.home) return {ok:false,msg:l.home?'Las casas solo se compran':`Llega con el nivel ${minLvl(S,l)}`}; if (!lotOn(S,l)) return {ok:false,msg:'Ese barrio aún no está abierto'}; if (o.own) return {ok:false,msg:'Ya es tuyo'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; o.rent = Math.round(rentOf(S,id)*priceK(S)); money(S,-c,'prop'); S.week.profit -= c; o.own = 'rent'; o.review = day(S)+15; S.flags.lot = 1; takeOver(S,id); return {ok:true,msg:`${l.n} es tuyo por ${eur(o.rent)} al día`}; }
function buyLot(S,id,f=1) { const l = LOT[id], o = S.lots[id], full = buyCost(S,id), c = Math.round(full*f); if (S.lvl<minLvl(S,l)) return {ok:false,msg:`Llega con el nivel ${minLvl(S,l)}`}; if (!lotOn(S,l)) return {ok:false,msg:'Ese barrio aún no está abierto'}; if (o.own==='buy') return {ok:false,msg:'Ya es tuyo'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'};
  if (f<1) { if (o.off) return {ok:false,msg:'Hoy ya has hecho una oferta. Prueba mañana'}; if (R()>haggle(S,f)) { o.off = 1; return {ok:false,msg:'El dueño dice que no. Mañana puedes volver a intentarlo'}; } }
  money(S,-c,'prop'); o.own = 'buy'; o.paid = c; o.since = day(S); o.plus = 0; o.rent = 0; S.flags.lot = 1; if (l.home) S.flags.home = 1; else S.flags.buy = 1; takeOver(S,id); return {ok:true,msg:`Has comprado ${l.n} por ${eur(c)}`}; }
const haggle = (S,f) => clamp((f===.95?.62:f===.9?.38:.16)+spec(S,'abogado')*.06, 0, .95);
function sellLot(S,id) { const l = LOT[id], o = S.lots[id], b = at(S,id); if (b) return {ok:false,msg:'Antes tienes que cerrar o vender el negocio'}; if (o.work) return {ok:false,msg:'Hay una obra en marcha'}; if (o.own==='rent') { o.own = null; o.rent = 0; return {ok:true,msg:`Has dejado el alquiler de ${l.n}`}; } const v = salePrice(S,id); money(S,v,'propin'); S.week.profit += Math.max(0,v-(o.paid||v)); Object.assign(o,{own:null,tenant:null,offers:null}); return {ok:true,msg:`Vendido por ${eur(v)}`}; }
// Abrir un negocio: siempre hay que equiparlo y sacar la licencia. Solo los locales viejos o en ruina necesitan además una reforma
function openCost(S,id,type) {
  const k = SIZES[LOT[id].size].k, T = TYPES[type], o = S.lots[id], same = o.had===T.fam, ten = v => Math.round(v/10)*10, c = {equip:ten(T.setup*1.15*k*(same?.65:1)), lic:ten(90+T.setup*.1), refo:o.ruin?ten((900+T.setup*.8)*k):o.worn?ten((450+T.setup*.4)*k):0, stock:0};
  const I = Object.values(T.items); c.stock = ten(T.store*.35*k*I.reduce((s,x) => s+x.c,0)/I.length); c.total = c.equip+c.lic+c.refo; c.same = same; return c;
}
const reformCost = (S,id,type) => openCost(S,id,type).total;
const reformSecs = (S,id,type) => { const o = S.lots[id], T = TYPES[type]; return Math.round((T.secs*.6*(o.had===T.fam?.65:1)+(o.ruin?120+T.secs*1.7:o.worn?60+T.secs*.8:0))*[1,1.3,1.7]['SML'.indexOf(LOT[id].size)]*obraK(S)); };
// Lo que se va cada día sin contar género ni recibos: para no abrir y quedarse sin caja
const fixedDay = S => S.biz.reduce((s,b) => s+b.staff.reduce((a,e) => a+e.pay,0)+(b.mgr?b.mgr.pay:0),0)*payK(S)+LOTS.reduce((s,l) => s+(S.lots[l.id].own==='rent'?S.lots[l.id].rent:0),0);
function reform(S,id,type,label,brand) {
  const T = TYPES[type], o = S.lots[id], c = openCost(S,id,type); if (S.lvl<need(S,type)) return {ok:false,msg:`Llega con el nivel ${need(S,type)}`}; if (at(S,id)) return {ok:false,msg:'Cierra antes el negocio que hay'}; if (o.tenant) return {ok:false,msg:'Está alquilado'}; const sg = brand&&S.brand ? signOf(S,id,type) : 0; if (c.total+sg>S.cash) return {ok:false,msg:'No te llega el dinero'};
  const b = open(S,type,{lot:id}), refo = c.refo>0; if (label) rename(S,b,label); pay(S,b,'inv',c.equip+c.lic,'setup'); if (refo) pay(S,b,'inv',c.refo); b.work = {kind:'reforma', refo, from:S.now, end:S.now+reformSecs(S,id,type)*1000, cost:c.total}; o.had = T.fam; if (sg) { pay(S,b,'inv',sg); b.brand = 1; b.known = Math.max(.08,.14+brandEff(S)*.9); } if (refo) improved(S,id,() => { o.ruin = o.worn = 0; }); S.flags['t_'+type] = 1; return {ok:true,msg:refo?'Empieza la reforma':'Empieza la puesta en marcha'};
}
// Nombre propio de un negocio. Es texto libre: se cambian los signos que en una página serían código
const cleanName = v => String(v||'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g,'').replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”').replace(/'/g,'’').replace(/`/g,'’').replace(/&/g,'＆').replace(/\s+/g,' ').slice(0,22).trim();
function rename(S,b,v) { const n = cleanName(v); if (n) b.label = n; else b.label = null; S.dirty = 1; return {ok:true,msg:n?`Ahora se llama ${n}`:'Vuelve a su nombre de siempre'}; }
const suggest = (S,type) => { const used = S.biz.map(b => b.label), L = SHOPS[type].filter(n => !used.includes(n)); return pick(L.length?L:SHOPS[type]); };
function closeBiz(S,b) { if (!b.lot) return {ok:false,msg:'El puesto es tu origen: no se cierra'}; const sell = Math.round(TYPES[b.type].setup*.2*(.4+b.rating*.15)); money(S,-b.staff.reduce((s,e) => s+e.pay,0),'hr',b); money(S,sell,'bizin',b); forget(S,b); S.biz = S.biz.filter(x => x!==b); S.inbox = S.inbox.filter(e => e.biz!==b.id); if (S.me===b.id) S.me = null; if (S.task&&S.task.biz===b.id) S.task = null; return {ok:true,msg:`Cerrado. Recuperas ${eur(sell)} por el mobiliario`}; }
const expCost = (S,id) => { const l = LOT[id]; return Math.round(({terraza:3200,planta:9000,anexo:6000}[l.exp])*SIZES[l.size].k/100)*100; };
const expSecs = (S,id) => ({terraza:240,planta:1500,anexo:900})[LOT[id].exp]*obraK(S);
function expand(S,id) { const l = LOT[id], o = S.lots[id], b = at(S,id), c = expCost(S,id); if (!l.exp||o.exp||o.work) return {ok:false,msg:'No se puede ampliar'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'};
  if (o.own==='rent') { if (o.asked===day(S)) return {ok:false,msg:'El dueño ya te ha dicho hoy que no'}; if (R()>.6+spec(S,'abogado')*.08) { o.asked = day(S); return {ok:false,msg:'El dueño no da permiso. Prueba mañana'}; } o.rent = Math.round(o.rent*1.3); }
  if (b) pay(S,b,'inv',c); else { money(S,-c,'works'); S.week.profit -= c; } o.work = {kind:'ampliar', from:S.now, end:S.now+expSecs(S,id)*1000}; S.flags.expand = 1; return {ok:true,msg:'Empieza la ampliación. El negocio sigue abierto'}; }
// Mejorar una casa: sube la renta de los próximos inquilinos, y también la del que ya está
const LUX = ['Cocina y baño','Ventanas y calefacción','Reforma completa'], luxCost = (S,id) => Math.round(value(S,id)*.12/50)*50, luxSecs = (S,id) => [150,600,1500][S.lots[id].lux||0]*obraK(S);
function luxe(S,id) { const o = S.lots[id], c = luxCost(S,id); if (o.own!=='buy'||!LOT[id].home||(o.lux||0)>=3||o.work) return {ok:false,msg:'Ahora no se puede'}; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-c,'works'); S.week.profit -= c; o.work = {kind:'casa', from:S.now, end:S.now+luxSecs(S,id)*1000}; return {ok:true,msg:'Obra en marcha en la casa'}; }
function tenants(S,id) { const o = S.lots[id], l = LOT[id]; if (o.own!=='buy'||o.ruin||at(S,id)) return []; if (!o.offers || o.offDay!==day(S)) { const r = rentOf(S,id); o.offDay = day(S); o.offers = [['Paga bien, pero se retrasa',1.18,.2],['Equilibrado',1,.08],['Muy fiable',.88,.01]].map(([d,k,risk]) => ({id:'q'+S.seq++, n:l.home?pick(NAMES):pick(['Librería','Floristería','Zapatería','Juguetería','Óptica','Ferretería'])+' '+pick(['Sol','Norte','Luna','Rex','Mar']), d, pay:Math.round(r*k*(.96+R()*.08)), risk})); } return o.offers; }
function letTo(S,id,q) { const o = S.lots[id], t = tenants(S,id).find(x => x.id===q); if (!t) return {ok:false,msg:''}; o.tenant = {...t, since:day(S)}; o.offers = null; S.flags.tenant = 1; return {ok:true,msg:`${t.n} pagará ${eur(t.pay)} al día`}; }
function evict(S,id) { const o = S.lots[id], c = o.tenant.late>1 ? 0 : o.tenant.pay*4; money(S,-c,'misc'); o.tenant = null; return {ok:true,msg:c?`Contrato terminado. Indemnización: ${eur(c)}`:'Contrato terminado por impago'}; }

// ---------- Oficina, especialistas y bolsa ----------
const roomCost = (S,k) => { const l = room(S,k); return Math.round(ROOMS[k].c*(1+1.1*l+.55*l*l)/50)*50; };
const roomSecs = (S,k) => Math.round(ROOMS[k].s*Math.pow(1.95,room(S,k))*obraK(S));
const OFFICE = 3500, OFFICE_S = 90;
function buildOffice(S) { if (S.lvl<need(S,'oficina')) return {ok:false,msg:`La oficina llega con el nivel ${need(S,'oficina')}`}; if (S.office) return {ok:false,msg:''}; if (S.cash<OFFICE) return {ok:false,msg:'No te llega el dinero'}; money(S,-OFFICE,'office'); S.office = {rooms:{despacho:0}, work:{k:'despacho', from:S.now, end:S.now+OFFICE_S*1000*obraK(S)}}; return {ok:true,msg:'Empieza la obra de tu oficina'}; }
function buildRoom(S,k) { const O = S.office, l = room(S,k), R_ = ROOMS[k]; if (!O) return {ok:false,msg:''}; if (O.work) return {ok:false,msg:'Ya hay una obra en la oficina'}; if (l>=R_.max) return {ok:false,msg:'Está al máximo'}; if (S.lvl<(R_.lvl||0)) return {ok:false,msg:`Llega con el nivel ${R_.lvl}`}; if (k!=='despacho' && l>=room(S,'despacho')) return {ok:false,msg:'Antes mejora el despacho'}; const c = roomCost(S,k); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-c,'office'); S.week.profit -= c; O.work = {k, from:S.now, end:S.now+roomSecs(S,k)*1000}; return {ok:true,msg:'Obra en marcha'}; }
function specOptions(S,k) { S.specPool = S.specPool||{}; const p = S.specPool[k]; if (!p || day(S)>=p.day+4) S.specPool[k] = {day:day(S), list:[1,2,3].map(i => { const st = clamp(i-1+Math.floor(R()*3),1,Math.min(5,2+Math.floor(room(S,'despacho')/2)+1)); return {id:'s'+S.seq++, n:pick(NAMES), look:Math.floor(R()*1e6), stars:st, pay:35+st*45, fee:200+st*350}; })}; return S.specPool[k].list; }
function hireSpec(S,k,id) { const c = specOptions(S,k).find(x => x.id===id); if (!c) return {ok:false,msg:''}; if (!S.specs[k] && Object.keys(S.specs).length>=room(S,'reuniones')) return {ok:false,msg:'Amplía la sala de reuniones para tener otro especialista'}; if (c.fee>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-c.fee,'specs'); S.week.profit -= c.fee; S.specs[k] = {...c}; setPay(S); delete S.specPool[k]; S.flags.spec = 1; return {ok:true,msg:`${c.n} se une a tu oficina`}; }
const fireSpec = (S,k) => { delete S.specs[k]; setPay(S); return {ok:true,msg:'Ya no trabaja en tu oficina'}; };
const firmsOpen = S => room(S,'inversion') ? Math.min(6,2+room(S,'inversion')) : 0, commission = S => Math.max(.002,.012-.0015*room(S,'inversion'));
const invested = S => FIRMS.reduce((s,f) => s+(S.hold[f.id]?S.hold[f.id].cost:0),0), portfolio = S => S.firms.reduce((s,f) => s+(S.hold[f.id]?S.hold[f.id].n*f.p:0),0);
function buyStock(S,id,amt) { const f = S.firms.find(x => x.id===id); if (FIRMS.findIndex(x => x.id===id)>=firmsOpen(S)) return {ok:false,msg:'Mejora la sala de inversiones'}; amt = Math.min(amt,S.cash/(1+commission(S)),investCap(room(S,'inversion'))-invested(S)); if (amt<1) return {ok:false,msg:S.cash<1?'No te llega el dinero':'Has llegado a tu límite de inversión'}; const h = S.hold[id] = S.hold[id]||{n:0,cost:0}; h.n += amt/f.p; h.cost += amt; money(S,-amt*(1+commission(S)),'shares'); S.flags.stock = 1; return {ok:true,msg:`Inviertes ${eur(amt)}`}; }
function sellStock(S,id,part) { const f = S.firms.find(x => x.id===id), h = S.hold[id]; if (!h) return {ok:false,msg:''}; const v = h.n*part*f.p, gain = v-h.cost*part, net = v*(1-commission(S)); money(S,net,'sharesin'); S.week.profit += gain; h.n *= 1-part; h.cost *= 1-part; if (part===1) delete S.hold[id]; return {ok:true,msg:`Vendes por ${eur(net)}: ${gain>=0?'ganas':'pierdes'} ${eur(Math.abs(gain))}`}; }
function market(S) {
  for (const f of S.firms) { const F = FIRMS.find(x => x.id===f.id); f.sh *= .8; const pull = (F.p-f.p)/F.p*.0012; f.p = Math.max(.3, f.p*(1+.00035+pull+gauss()*F.vol*.75+f.sh)); f.h.push(+f.p.toFixed(3)); if (f.h.length>72) f.h.shift(); }
  for (const n of S.news) if (!n.done && n.at<=S.t) { n.done = 1; const f = S.firms.find(x => x.id===n.id), F = FIRMS.find(x => x.id===n.id); n.hit = R()<n.odds; f.sh += n.s*F.vol*(n.hit ? .55+R()*.5 : -1-R()*.6); }
  S.news = S.news.filter(n => S.t-n.at<30); if (room(S,'inversion') && R()<.09 && !S.news.some(n => !n.done)) { const f = FIRMS[Math.floor(R()*firmsOpen(S))], n = pick(NEWS); const q = S.firms.find(x => x.id===f.id); q.p = Math.max(.3,q.p*(1+n[1]*f.vol*1.8)); q.h[q.h.length-1] = +q.p.toFixed(3);   // al salir el rumor, el precio ya se mueve
    S.news.push({id:f.id, x:n[0], s:n[1], odds:.5+spec(S,'analista')*.04, at:S.t+4+R()*5, made:S.t}); }
}

// ---------- Banco ----------
// score: historial de 0 a 100. Decide cuánto te prestan y con qué interés
const TERMS = [10,20,30], GRADES = [[80,'Excelente'],[62,'Bueno'],[42,'Normal'],[22,'Flojo'],[0,'Malo']];
const grade = S => GRADES.find(g => S.bank.score>=g[0])[1];
// Todo lo que mueve el historial queda apuntado en bank.log, para que se vea por qué sube o baja. Lo mismo varios días seguidos se suma en una línea
const trust = (S,n,why) => { const B = S.bank, was = B.score; B.score = clamp(was+n,0,100); const d = B.score-was, L = B.log = B.log||[], l = L[L.length-1]; if (Math.abs(d)<.001) return; if (l&&l.t===why&&l.n*d>0) { l.n += d; l.to = day(S); } else { L.push({t:why, n:d, day:day(S), to:day(S)}); if (L.length>8) L.shift(); } };
const debt = S => S.bank.loans.reduce((s,l) => s+l.left,0), income = S => { const a = S.log.slice(-7); return a.length ? Math.max(0,a.reduce((s,v) => s+v,0)/a.length) : 0; };
const creditMax = S => { const k = S.bank.score, home = LOTS.reduce((s,l) => s+(S.lots[l.id].own==='buy'?value(S,l.id):0),0); return Math.floor((500+S.lvl*S.lvl*(20+k*1.2)+income(S)*(1.5+k*.075)+home*(.15+k*.004))/100)*100; };
const loanMax = S => S.bank.loans.length>=3 ? 0 : Math.max(0,Math.floor((creditMax(S)-debt(S))/100)*100);
const loanRate = (S,days) => (.17-.0013*S.bank.score)*(.5+days/40);
function borrow(S,n,days=20) { if (S.bank.loans.length>=3) return {ok:false,msg:'El banco no da más de tres préstamos a la vez'}; n = Math.min(n,loanMax(S)); if (n<100) return {ok:false,msg:'El banco no te presta más por ahora'}; const total = Math.round(n*(1+loanRate(S,days))); money(S,n,'loan'); S.bank.loans.push({n, total, left:total, day:Math.ceil(total/days), days, size:Math.min(1,n/Math.max(1,creditMax(S)*.4))}); S.flags.loan = 1; return {ok:true,msg:`El banco te presta ${eur(n)}. Devuelves ${eur(Math.ceil(total/days))} al día durante ${days} días`}; }
// Reglas del historial. Cuota a tiempo: entre .4 y 1 al día, según lo grande que sea el préstamo. Devolverlo: de 3 a 10; si es pronto, en proporción a lo ya pagado, para que pedir y devolver en el acto no lo suba.
// Sin deudas ni números rojos sube solo hasta CALM. Cuota sin dinero: MISS, una vez al día aunque haya varios préstamos. Números rojos: RED desde el segundo día, y nunca el mismo día que una cuota fallida
const TRUST = {calm:62, day:.5, miss:-5, red:-3};
function settle(S,l,early) { S.bank.loans = S.bank.loans.filter(x => x!==l); S.bank.paid++; trust(S,(3+7*l.size)*(early?Math.min(1,(1-l.left/l.total)*1.5):1),'Préstamo devuelto'); say('Préstamo devuelto: mejora tu historial','good'); }
// Devolver antes ahorra la mitad del interés pendiente
const early = l => Math.round(l.left-(l.total-l.n)*(l.left/l.total)*.5);
function repay(S,i=0) { const l = S.bank.loans[i]; if (!l) return {ok:false,msg:''}; const c = early(l), p = l.n*l.left/l.total; if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-p,'loanback'); money(S,p-c,'int'); settle(S,l,true); return {ok:true,msg:`Devuelves ${eur(c)}`}; }
function payLoans(S,off) { let sum = 0, miss = 0, ok = 0; const had = S.bank.loans.length; for (const l of [...S.bank.loans]) { const q = Math.min(l.day,l.left); if (S.cash<q) miss++; else ok = Math.max(ok,.4+.6*l.size); const p = q*l.n/l.total; money(S,-p,'loanback'); money(S,p-q,'int'); l.left -= q; sum += q; if (l.left<=0&&S.cash>=0) settle(S,l); else if (l.left<=0) { S.bank.loans = S.bank.loans.filter(x => x!==l); S.bank.paid++; } }
  S.bank.miss = miss; if (ok&&!miss) trust(S,ok,'Cuotas pagadas a tiempo'); if (miss&&!off) { trust(S,TRUST.miss,'Cuota sin dinero para pagarla'); say('No había dinero para la cuota del banco: baja tu historial','bad'); }
  if (!had&&S.cash>=0&&S.bank.score<TRUST.calm) trust(S,Math.min(TRUST.day,TRUST.calm-S.bank.score),'Días sin deudas ni números rojos'); return sum; }

// ---------- Números rojos y quiebra ----------
// Para cambiar las reglas basta con esta línea: días de plazo, recargo diario y con qué dinero e historial se vuelve a empezar
const BUST = {days:5, fee:.03, cash:400, score:8};
function overdraft(S,off) {
  if (S.cash>=0) { S.red = S.ultim = 0; return; } if (off) return;      // con el juego cerrado el plazo no corre
  if (S.ultim) return bust(S);
  S.red++; if (S.red>1&&!S.bank.miss) { trust(S,TRUST.red,'Días en números rojos'); say('Sigues en números rojos: baja tu historial en el banco','bad'); } money(S,S.cash*BUST.fee,'int'); const left = BUST.days-S.red;
  if (left>0) S.redNews = {left}; else S.ultim = 1;       // se acabó el plazo: última oportunidad, vender deprisa y mal
}
// Compradores con prisa: pagan al momento y muy por debajo de lo que vale
function quickOffers(S) {
  const L = [], sh = portfolio(S); if (sh>1) L.push({id:'s', kind:'s', t:'Todas tus acciones', s:'A precio de mercado', m:Math.round(sh*.97)});
  for (const b of S.biz) if (b.lot) { const own = S.lots[b.lot].own==='buy', k = .85+(+b.id.slice(1)*7%5)*.05; L.push({id:'b:'+b.id, kind:b.type, t:name(b), s:own?'El negocio con su equipo. El local sigue siendo tuyo':'El negocio con su equipo. Dejas el alquiler', m:Math.round(TYPES[b.type].setup*sizeK(S,b)*(.3+.07*b.rating)*k/50)*50}); }
  for (const l of LOTS) if (S.lots[l.id].own==='buy') L.push({id:'l:'+l.id, kind:l.home?'casa':'llave', t:l.n, s:at(S,l.id)?'Vendes el local y tu negocio sigue, de alquiler':l.home?'La casa':'El local', m:Math.round(Math.min(salePrice(S,l.id),value(S,l.id)*.7)/50)*50});
  if (S.fleet) L.push({id:'v:', kind:'transporte', t:'Tu empresa de furgonetas', s:'Todas las furgonetas. Los envíos vuelven a pagarse sueltos', m:Math.round(fleetVal(S)*.75/50)*50});
  if (S.farm&&S.start!=='granja') L.push({id:'f:', kind:'granja', t:S.farm.label, s:'La finca entera, con animales y edificios', m:Math.round(farm.value(S)*.65/50)*50});
  return L.sort((a,b) => a.m-b.m);
}
function dropLot(S,id) { const o = S.lots[id]; o.tenant = o.offers = null; if (at(S,id)) { o.own = 'rent'; o.rent = rentOf(S,id); o.review = day(S)+15; } else { o.own = null; o.work = null; } o.paid = o.plus = 0; }
function quickSell(S,id) {
  const q = quickOffers(S).find(x => x.id===id); if (!q || S.cash>=0) return {ok:false,msg:'Esa oferta ya no está'}; const [k,x] = id.split(':');
  if (k==='s') S.hold = {}; else if (k==='f') farm.drop(S); else if (k==='v') S.fleet = null; else if (k==='l') dropLot(S,x); else { const b = biz(S,x), o = S.lots[b.lot]; sellBiz(S,b,0); S.inbox = S.inbox.filter(e => e.biz!==x); if (o.own==='rent') { o.own = null; o.rent = 0; } }
  money(S,q.m,k==='s'?'sharesin':k==='l'||k==='f'||k==='v'?'propin':'bizin'); S.dirty = 1; const safe = S.cash>=0; if (safe) { if (S.ultim) trust(S,-8,'Venta urgente para no quebrar'); S.ultim = S.red = 0; S.redNews = null; } return {ok:true, safe, msg:`Vendido por ${eur(q.m)}`};
}
// ---------- Finanzas del grupo ----------
// Media de los últimos tres días cerrados de cada negocio, más lo que no es de ninguno
function finance(S) {
  const KS = ['sales','stock','wages','rent','other','net'], rows = S.biz.map(b => { const h = b.hist.filter(x => x.wages!==undefined).slice(-3), r = {b, days:h.length}; for (const k of KS) r[k] = h.length ? h.reduce((s,x) => s+x[k],0)/h.length : b.prev ? b.prev[k]||0 : 0; return r; }).sort((a,b) => b.net-a.net);
  let homes = 0, empty = 0, sal = 0; for (const l of LOTS) { const o = S.lots[l.id]; if (o.tenant) homes += o.tenant.pay*(1-o.tenant.risk); if (o.own==='rent'&&!at(S,l.id)) empty += o.rent; } for (const k in S.specs) sal += S.specs[k].pay;
  const loan = S.bank.loans.reduce((s,l) => s+Math.min(l.day,l.left),0), fr = frIncome(S), fm = farm.avg(S), net = rows.reduce((s,r) => s+r.net,0)+homes+fr+fm-empty-sal-loan;
  const fixed = S.biz.reduce((s,b) => s+(b.staff.reduce((a,e) => a+e.pay,0)+(b.mgr?b.mgr.pay:0))*payK(S)+(b.lot&&S.lots[b.lot].own==='rent'?S.lots[b.lot].rent:0),0)+empty+sal+loan+(S.farm?-Object.values(farm.due(S.farm)).reduce((a,v) => a+v,0):0);
  const tax = Math.max(0,net)*(.2-.024*spec(S,'fiscal')); return {rows, homes, fr, fm, empty, sal, loan, net, tax, fixed};
}
// Riesgo de quiebra de 0 a 100, con sus motivos. v: 0 bien, 1 regular, 2 mal
function risk(S) {
  const f = finance(S), cash = Math.max(0,S.cash), cover = f.fixed>0 ? cash/f.fixed : 99, d = debt(S), all = Math.max(1,worth(S)+d), lev = d/all, pos = f.rows.filter(r => r.net>0), sum = pos.reduce((s,r) => s+r.net,0), top = sum>0 ? pos[0].net/sum : 1, L = [];
  const n1 = n => n.toFixed(n<10?1:0).replace('.',',').replace(',0','');
  L.push({n:'Colchón', v:cover>=8?0:cover>=3?1:2, t:cover>60?'Tu dinero cubre los gastos fijos de más de 60 días.':`Tu dinero cubre ${n1(cover)} días de sueldos, alquileres y cuotas.`, w:30});
  const end = f.net<0 ? cash/-f.net : null; L.push({n:'Resultado', v:f.net<0?2:f.net<f.fixed*.15?1:0, t:f.net<0?`Pierdes ${eur(-f.net)} al día. A este ritmo te quedas sin dinero en ${end<1?'menos de un día':n1(end)+' días'}.`:`Ganas ${eur(f.net)} al día${f.net<f.fixed*.15?', muy poco para tus gastos':''}.`, w:f.net<0&&end<6?45:30});
  L.push({n:'Deuda', v:lev<.25?0:lev<.5?1:2, t:d?`Debes el ${Math.round(lev*100)} % de lo que tienes. Las cuotas son ${eur(f.loan)} al día.`:'No debes nada.', w:25});
  L.push({n:'Dependencia', v:S.biz.length<2?1:top<.5?0:top<.8?1:2, t:S.biz.length<2?'Vives de un solo negocio.':sum>0?`${name(pos[0].b)} trae el ${Math.round(top*100)} % de lo que ganas.`:'Ningún negocio gana dinero ahora.', w:15});
  const p = S.cash<0 ? 100 : Math.round(clamp(L.reduce((s,x) => s+x.w*[0,.45,1][x.v],0),2,98)), k = S.cash<0||p>=70 ? 3 : p>=45 ? 2 : p>=22 ? 1 : 0;
  return {p, k, n:['Bajo','Moderado','Alto','Crítico'][k], list:L, end};
}
function bust(S) {
  S.farm = S.fleet = null; if (S.start==='granja') { farm.heir(S); S.farm.plots.A = {...S.farm.plots.B}; }
  S.jobs.on = []; S.jobs.offers = []; S.fr.list = []; S.fr.cand = []; if (S.brand) S.brand = {...S.brand, fame:Math.min(30,S.brand.fame), gone:[], ads:[], ad:0}; for (const b of S.biz) b.brand = 0;
  const n = S.biz.length-(cart(S)?1:0), owed = -S.cash+debt(S); S.biz = S.biz.filter(b => b.type==='perritos'); for (const l of LOTS) { const o = S.lots[l.id]; Object.assign(o,{own:null,tenant:null,offers:null,work:null,rent:0}); }
  money(S,BUST.cash-S.cash,'bust'); S.later = S.later.filter(x => !x.d.bz); S.riv.war = S.riv.plan = null; S.hold = {}; S.specs = {}; S.inbox = []; S.task = null; S.bank.loans = []; S.bank.score = BUST.score; S.bank.log = [{t:'Quiebra', n:-1, day:day(S), to:day(S), bust:1}]; S.bank.busts++; S.ultim = 0; S.week = {profit:0,n:0}; S.red = 0; S.log = []; S.dirty = 1;
  const c = S.biz[0]; if (c) { S.me = c.id; c.mgr = null; c.staff = c.staff.slice(0,1); c.shut = 0; } else S.me = 'farm'; S.redNews = {bust:1, n, owed};
}
const worth = S => S.cash+portfolio(S)-debt(S)+LOTS.reduce((s,l) => s+(S.lots[l.id].own==='buy'?value(S,l.id):0),0)+S.biz.reduce((s,b) => s+TYPES[b.type].setup*.35,0)+farm.value(S)+fleetVal(S);

// ---------- Bandeja: problemas y oportunidades, siempre con opciones ----------
// Ninguna opción es siempre la buena: depende de cómo esté el negocio, y el texto da las pistas.
// o: [texto, consecuencia, qué pasa]; best: lo más sensato según la situación; bad: lo que sale si nadie decide
const has$ = (S,k,n) => S.farm&&S.farm.stock[k]>=n, take$ = (S,k,n,v) => { S.farm.stock[k] -= n; S.stats.earned += v; S.farm.today.sales += v; money(S,v,'f:'+k,S.farm,n); S.week.profit += v; }, cost$ = (S,v) => { money(S,-v,'seed',S.farm); S.week.profit -= v; };
const pickOf = (v,S,b,e) => typeof v==='function' ? v(S,b,e) : v, who = (b,e) => b.staff.find(x => x.id===e.who), odds = p => `${Math.round(clamp(p,.02,.98)*100)} % de que salga bien`;
const PART = {calidad:'la calidad', espera:'la espera', limpieza:'la limpieza', precio:'los precios', surtido:'que falta género'};
const jokeP = b => b.rating>=4 ? .68 : b.rating>=3.4 ? .45 : .2, quitP = (S,b,w) => { const f = wage(w.spd,w.care,TYPES[b.type],w.role); return clamp((f/w.pay-1)*2.2+(58-w.mood)/90+.08-(w.trait==='fiel'?.4:0),.02,.9); };
const spare = (S,b) => b.now.cap>0 ? b.now.want/b.now.cap : 1, perDay = (S,b,k) => dayNeed(S,b)['i:'+k]||0;
const EV = {
  averia:{when:(S,b) => ['panaderia','cafeteria','restaurante','perritos'].includes(b.type), w:2.4, make:(S,b) => ({c:Math.round((35+TYPES[b.type].setup*.02)/5)*5, m:b.staff.some(e => e.trait==='manitas')?1:0, p:.92-.27*(b.patch||0)}),
    t:(e,b) => `${{perritos:'La plancha',panaderia:'El horno',cafeteria:'La cafetera',restaurante:'La cocina'}[b.type]} falla`, x:(e,b) => `${b.patch?`Ya se ha reparado ${b.patch} ${b.patch>1?'veces':'vez'} y cada vez aguanta menos.`:'Es la primera vez que da problemas.'}${e.m?' Tienes a alguien manitas en el equipo.':''}`,
    o:[[e => `Reparar por ${eur(e.c)}`,e => odds(e.p),(S,b,e) => { pay(S,b,'other',e.c,'fix'); if (R()>e.p) { b.shut = S.t+4; return 'La reparación no aguanta: cuatro horas cerrado'; } b.patch = (b.patch||0)+1; return 'Reparado y funcionando'; }],[e => `Comprar una nueva por ${eur(e.c*2.8)}`,'Como nueva: no fallará en mucho tiempo y gusta a los clientes',(S,b,e) => { pay(S,b,'inv',e.c*2.8); b.patch = 0; b.rating = Math.min(5,b.rating+.12); return 'Equipo nuevo'; }],[e => e.m?'Que la arregle tu manitas':'Cerrar y arreglarla tú',e => e.m?'Dos horas cerrado, gratis':'Medio día cerrado, gratis',(S,b,e) => { b.shut = S.t+(e.m?2:9); return e.m?'Arreglada en dos horas':'Cerrado medio día'; }]], best:(S,b,e) => e.m?2:e.p<.6?1:0, bad:2},
  aumento:{when:(S,b) => b.staff.some(e => e.spd+e.care>=5), w:2, make:(S,b) => { const e = pick(b.staff.filter(e => e.spd+e.care>=5)); return {who:e.id, n:e.n, p:Math.round(e.pay*1.12)}; }, t:e => `${e.n} pide un aumento`, x:(e,b) => { const w = who(b,e); if (!w) return 'Ya no trabaja aquí.'; const f = wage(w.spd,w.care,TYPES[b.type],w.role); return `Cobra ${eur(w.pay)} al día, y alguien con su nivel suele cobrar ${eur(f)}. Su ánimo está al ${Math.round(w.mood)} %.`; },
    o:[[e => `Subirle a ${eur(e.p)} al día`,'Para siempre, y se queda contento',(S,b,e) => { const w = who(b,e); if (w) { w.pay = e.p; w.mood = Math.min(100,w.mood+25); } return 'Lo agradece y trabaja con más ganas'; }],[e => `Darle una prima de ${eur(e.p*2)}`,'Una sola vez. Anima, pero volverá a pedirlo',(S,b,e) => { pay(S,b,'other',e.p*2,'hr'); const w = who(b,e); if (w) w.mood = Math.min(100,w.mood+12); return 'Se calma por un tiempo'; }],[() => 'Decirle que no','Si está mal pagado o quemado, puede irse',(S,b,e) => { const w = who(b,e); if (w) { if (R()<quitP(S,b,w)) { fire(S,b,w.id,true); return `${e.n} se marcha`+(w.fans>5?' y se lleva a sus clientes':''); } w.mood -= 14; } return 'Lo acepta, algo desanimado'; }]], best:(S,b,e) => { const w = who(b,e); return !w ? 2 : quitP(S,b,w)<.25 ? 2 : wage(w.spd,w.care,TYPES[b.type],w.role)>w.pay ? 0 : 1; }, bad:2},
  enfermo:{when:(S,b) => b.staff.length>0, w:1.7, make:(S,b) => { const e = pick(b.staff); return {who:e.id,n:e.n,c:Math.round(e.pay*1.6)}; }, t:e => `${e.n} está enfermo`, x:(e,b) => `Su puesto: ${jobN(b,(who(b,e)||{role:'atender'}).role).toLowerCase()}. Ahora mismo el local va ${b.now.want>b.now.cap*.8?'muy lleno':'tranquilo'}.`,
    o:[[e => `Contratar un sustituto por ${eur(e.c)}`,'Todo sigue igual',(S,b,e) => { pay(S,b,'other',e.c,'hr'); return 'Sustituto en su puesto'; }],[() => 'Pasar el día sin él','Una persona menos hasta mañana, y te lo agradece',(S,b,e) => { const w = who(b,e); if (w) { w.away = 1; w.mood = Math.min(100,w.mood+8); } return 'Se recupera en casa'; }],[() => 'Pedirle que venga igual','Gratis, pero puede contagiar a otro',(S,b,e) => { const w = who(b,e); if (w) w.mood -= 18; const o = b.staff.filter(x => x!==w); if (o.length && R()<.45) { pick(o).away = 1; if (w) w.away = 1; return 'Ha contagiado a un compañero: hoy faltan los dos'; } return 'Cumple, pero lo recordará'; }]], best:(S,b,e) => spare(S,b)>.75||crew(b,'atender').length<2 ? 0 : 1, bad:1},
  critica:{when:(S,b) => b.rating>2 && b.parts, w:1.7, make:(S,b) => { const p = Object.entries(b.parts).sort((a,c) => a[1]-c[1])[0]; return {k:p[0]}; }, t:() => 'Una mala crítica se comparte mucho', x:(e,b) => `Un cliente de ${name(b)} se queja de ${PART[e.k]}. ${b.parts&&b.parts[e.k]>.6?'La verdad es que ahora eso va bien.':'Y razón no le falta.'}`,
    o:[[() => 'Pedir perdón e invitarle a volver','60 €. Funciona si ya va mejor lo que critica',(S,b,e) => { pay(S,b,'other',60); if (R()<(b.parts[e.k]>.6?.85:.25)) { b.rating += .15; return 'Vuelve, le gusta y cambia la crítica'; } b.rating -= .15; return 'Vuelve, se encuentra lo mismo y lo cuenta otra vez'; }],[() => 'Contestar con gracia',(e,b) => `${odds(jokeP(b))}. Depende de tu fama`,(S,b) => { if (R()<jokeP(b)) { b.ads.push({id:'viral',k:.35,end:S.t+DAYH}); return 'La respuesta gusta mucho: +35 % de gente un día'; } b.rating -= .35; return 'Ha sentado fatal'; }],[() => 'No hacer nada','Si tienes buena fama, casi no se nota',(S,b) => { b.rating -= b.rating>3.9 ? .06 : .22; return b.rating>3.9 ? 'Nadie le hace mucho caso' : 'La crítica cala entre la gente'; }]], best:(S,b,e) => b.parts[e.k]>.6 ? 0 : jokeP(b)>.6 ? 1 : 2, bad:2},
  sanidad:{when:(S,b) => b.clean<45, w:8, make:(S,b) => ({c:Math.round((60+TYPES[b.type].setup*.015)/10)*10}), t:(e,b) => `Inspección de sanidad en ${name(b)}`, x:(e,b) => `La limpieza está al ${Math.round(b.clean)} %. Por debajo del 60 % pueden multarte.`,
    o:[[e => `Limpieza urgente por ${eur(e.c)}`,'Pasas la inspección seguro',(S,b,e) => { pay(S,b,'other',e.c); b.clean = 100; return 'Reluciente. Inspección superada'; }],[() => 'Cerrar y limpiar vosotros','Gratis, cinco horas cerrado',(S,b) => { b.shut = S.t+5; b.clean = 100; return 'Persiana bajada y a limpiar'; }],[() => 'Que pasen',(e,b) => `${odds(b.clean/65)}. Si no, multa de ${eur(e.c*2.5)}`,(S,b,e) => { if (R()<b.clean/65) return 'Han hecho la vista gorda'; pay(S,b,'other',e.c*2.5); b.rating -= .3; return `Multa de ${eur(e.c*2.5)}`; }]], best:(S,b) => b.clean>52 ? 2 : spare(S,b)>.6 ? 0 : 1, bad:2},
  grande:{when:(S,b) => ['perritos','cafeteria','panaderia','restaurante','lavanderia'].includes(b.type) && b.rating>3, w:2, make:(S,b) => { const T = TYPES[b.type], k = Object.keys(T.items)[0], q = Math.round(store(S,b)*(.12+R()*.12)/5)*5, p = Object.values(T.products)[0], u = p.use[k]||1; return {k,q,g:p.p*TIERS[b.tier].k*q/u,m:Math.round(q/u*p.p*TIERS[b.tier].k*(.55+R()*.75))}; }, t:(e,b) => `Encargo grande para ${name(b)}`, x:(e,b) => `Una empresa quiere que le sirvas hoy ${e.q} de ${TYPES[b.type].items[e.k].n.toLowerCase()} y ofrece ${eur(e.m)}. En el mostrador sacarías unos ${eur(e.g)}, si lo vendes todo. Tienes ${Math.floor(b.stock[e.k])}.`,
    o:[[e => `Aceptar por ${eur(e.m)}`,(e,b) => b.stock[e.k]>=e.q?'Tienes bastante género':'No te llega el género: quedarías mal',(S,b,e) => serve(S,b,e,e.m)],[e => `Pedir ${eur(e.m*1.3)}`,'La mitad de las veces aceptan; si no, se van',(S,b,e) => R()<.5 ? serve(S,b,e,Math.round(e.m*1.3)) : 'Han buscado a otro'],[() => 'Rechazar','No pasa nada',() => 'Otra vez será']], best:(S,b,e) => b.stock[e.k]<e.q ? 2 : e.m>e.g*.85 ? 0 : e.m>e.g*.62 ? 1 : 2, bad:2},
  oferta:{when:() => true, w:1.4, make:(S,b) => { const ks = Object.keys(TYPES[b.type].items).filter(k => !TYPES[b.type].items[k].own), k = pick(ks), q = Math.floor(Math.max(0,store(S,b)-held(b))*(.25+R()*.5)), f = TYPES[b.type].items[k].rot>0 ? 1+Math.floor(R()*4) : 9; return {k,q,f,c:Math.round(q*itemCost(S,b,k)*(.35+R()*.4))}; }, ok:e => e.q>=15, t:() => 'Ganga de un proveedor', x:(e,b) => `Le sobran ${e.q} de ${TYPES[b.type].items[e.k].n.toLowerCase()} por ${eur(e.c)}. ${e.f>8?'No caduca.':e.f>1?`Caduca en ${e.f} días.`:'Caduca mañana.'} Tienes ${Math.floor(b.stock[e.k])}.`,
    o:[[e => `Comprar todo por ${eur(e.c)}`,'Lo que no vendas antes de caducar se tira',(S,b,e) => take(S,b,e,1)],[e => `Comprar la mitad por ${eur(e.c*.58)}`,'Un poco más caro por unidad',(S,b,e) => take(S,b,e,.5)],[() => 'Dejarlo pasar','No pasa nada',() => 'Otra vez será']], best:(S,b,e) => { const u = perDay(S,b,e.k)*Math.min(4,e.f)-b.stock[e.k]; return u>=e.q*.8 ? 0 : u>=e.q*.4 ? 1 : 2; }, bad:2},
  comprador:{when:(S,b) => b.lot && b.rating>3.8 && S.biz.length>3 && day(S)-b.since>10, w:.5, make:(S,b) => ({m:Math.round(TYPES[b.type].setup*(1.1+R()*1.1)*sizeK(S,b)/100)*100}), t:(e,b) => `Quieren comprarte ${name(b)}`, x:(e,b) => `Ofrecen ${eur(e.m)} por el negocio, con equipo y muebles. El local sigue siendo tuyo. Últimamente deja ${eur(b.hist.slice(-5).reduce((s,x) => s+x.net,0)/Math.max(1,Math.min(5,b.hist.length)))} al día.`,
    o:[[() => 'Seguir con él','Nada cambia',() => 'Se queda en casa'],[e => `Vender por ${eur(e.m)}`,'Pierdes el negocio y su equipo',(S,b,e) => sellBiz(S,b,e.m)],[e => `Pedir ${eur(e.m*1.25)}`,'Uno de cada tres lo acepta; si no, se van',(S,b,e) => R()<.34 ? sellBiz(S,b,Math.round(e.m*1.25)) : 'Se han echado atrás']], best:0, bad:0},
  patrocinio:{when:(S,b) => S.lvl>1 && b.lot, w:1.2, make:(S,b) => ({c:Math.round((60+TYPES[b.type].setup*.02)/10)*10, z:place(b).zone}), t:() => 'El equipo del barrio busca patrocinador', x:(e,b) => `Llevarían el nombre de ${name(b)} en la camiseta. Por la zona pasan sobre todo ${mainCrowd(e.z)}.`,
    o:[[e => `Patrocinarlos por ${eur(e.c)}`,'Seis días de publicidad. A las familias les encanta',(S,b,e) => { pay(S,b,'other',e.c,'ads'); const k = .06+ZONES[e.z].mix.fam*.3; b.ads.push({id:'equipo',k,end:S.t+6*DAYH}); return `Tu nombre por todo el barrio: +${Math.round(k*100)} % de gente`; }],[() => 'Invitarles después del partido','Gastas género y dan buena fama',(S,b) => { for (const k in b.stock) b.stock[k] *= .82; b.rating = Math.min(5,b.rating+.08); return 'Lo han pasado en grande y lo cuentan'; }],[() => 'Esta vez no','No pasa nada',() => 'Buscarán a otro']], best:(S,b,e) => ZONES[e.z].mix.fam>.3 ? 0 : b.rating<4 ? 1 : 2, bad:2},
  critico:{when:(S,b) => S.lvl>2 && b.lot, w:1.2, make:(S,b) => ({c:Math.round((50+TYPES[b.type].setup*.02)/10)*10}), t:(e,b) => `Una guía va a visitar ${name(b)}`, x:(e,b) => `Publicará lo que vea. Ahora tienes ${b.rating.toFixed(1).replace('.',',')} estrellas y la limpieza al ${Math.round(b.clean)} %.`,
    o:[[() => 'Que venga sin avisar a nadie',(e,b) => `${odds(guideP(b))}. Verá lo que hay`,(S,b) => visit(S,b,guideP(b))],[e => `Preparar algo especial por ${eur(e.c)}`,(e,b) => odds(guideP(b)+.22),(S,b,e) => { pay(S,b,'other',e.c); return visit(S,b,guideP(b)+.22); }],[() => 'Pedir que lo deje para otro día','Ni ganas ni pierdes',() => 'Volverá más adelante']], best:(S,b) => guideP(b)>.75 ? 0 : guideP(b)>.45 ? 1 : 2, bad:0},
  caja:{when:(S,b) => b.staff.length>1 && !b.mgr && b.prev && b.prev.sales>200, w:1, make:(S,b) => { const e = pick(b.staff); return {who:e.id, n:e.n, m:Math.round(b.prev.sales*.08), g:R()<(e.mood<50?.7:.25)?1:0}; }, t:() => 'Falta dinero en la caja', x:(e,b) => `Faltan ${eur(e.m)} en ${name(b)}. Alguien apunta a ${e.n}, con el ánimo al ${Math.round((who(b,e)||{mood:50}).mood)} %.`,
    o:[[e => `Hablar en serio con ${e.n}`,'Si no ha sido, le va a doler',(S,b,e) => { const w = who(b,e); if (!w) return 'Ya no trabaja aquí'; if (e.g) { money(S,e.m,'back',b); w.mood -= 5; return 'Lo reconoce y lo devuelve'; } w.mood -= 30; return 'No había sido. Está muy dolido'; }],[() => 'Poner un control de caja por 90 €','No vuelve a pasar en este negocio y nadie se molesta',(S,b) => { pay(S,b,'other',90); b.safe = 1; return 'Caja controlada'; }],[() => 'Darlo por perdido','Quizá se repita',(S,b,e) => { if (e.g && R()<.6) { money(S,-e.m,'misc',b); b.today.other += e.m; return 'Ha vuelto a pasar'; } return 'No se vuelve a hablar de ello'; }]], best:(S,b,e) => ((who(b,e)||{mood:60}).mood<45) ? 0 : 1, bad:2, ok2:b => !b.safe},
  idea:{when:(S,b) => (b.idea||0)<6 && b.staff.some(e => e.care>=2.5), w:1.4, make:(S,b) => { const e = [...b.staff].sort((a,c) => c.care-a.care)[0]; return {who:e.id, n:e.n, p:clamp(.18+e.care*.15,.3,.9), c:Math.round((70+TYPES[b.type].setup*.03)/10)*10}; }, t:e => `${e.n} tiene una idea`, x:(e,b) => `Quiere probar algo nuevo en ${name(b)}. Su trato con la gente es de ${((who(b,e)||{care:3}).care).toFixed(1).replace('.',',')} sobre 5.`,
    o:[[e => `Darle ${eur(e.c)} para hacerlo bien`,e => `${odds(e.p)}: calidad +2 para siempre`,(S,b,e) => { pay(S,b,'inv',e.c); return tryIdea(S,b,e,e.p); }],[() => 'Que lo pruebe con lo que hay',e => `${odds(e.p-.3)}. Si falla, baja la valoración`,(S,b,e) => { const r = tryIdea(S,b,e,e.p-.3); if (!r.startsWith('Ha')) b.rating -= .15; return r; }],[() => 'Mejor no arriesgar','Se queda algo desanimado',(S,b,e) => { const w = who(b,e); if (w) w.mood -= 8; return 'Se guarda la idea'; }]], best:(S,b,e) => e.p>.55 ? 0 : 2, bad:2},
  // Los de la finca (f:1), mientras la llevas tú
  fencargo:{f:1, make:S => { const F = S.farm, L = Object.keys(BASKET).filter(k => F.stock[k]>=BASKET[k]*12), k = L.length?pick(L):'huevos', n = Math.max(k==='huevos'?8:15,Math.round(F.stock[k]*(.4+R()*.7))); return {k,n,v:Math.round(n*GOODS[k].p*F.price[k]*(1.3+R()*.35)),w:pick(['Un cocinero del pueblo','La dueña de una casa rural','El bar de la gasolinera'])}; },
    t:e => 'Un encargo para hoy', x:(e,b,S) => `${e.w} quiere ${e.n} ${GOODS[e.k].u} de ${GOODS[e.k].n.toLowerCase()} y paga ${eur(e.v)}, bastante más que el mayorista.`,
    o:[[() => 'Vendérselo',(e,b,S) => has$(S,e.k,e.n)?'Lo tienes en el granero':`Te faltan ${Math.ceil(e.n-S.farm.stock[e.k])}: le darías lo que tengas y pagaría menos`,(S,b,e) => { const n = Math.min(e.n,S.farm.stock[e.k]), all = n>=e.n; if (n<1) return 'No tenías nada que darle y se ha ido'; take$(S,e.k,n,e.v*n/e.n*(all?1:.8)); if (all) S.farm.stand.fame = Math.min(1,S.farm.stand.fame+.05); return all?'Se va encantado y hablará bien de tu finca':'Se lo lleva, algo decepcionado'; }],[() => 'Decirle que no','Lo tuyo se queda para el puesto',() => 'Se busca otro proveedor']], best:0, bad:1},
  fzorro:{f:1, make:S => ({n:Math.max(3,Math.round(S.farm.hens*(.12+R()*.12)))}), when:S => S.farm.hens>8&&!S.flags.valla, t:() => 'Un zorro ronda el gallinero', x:e => `Has visto huellas junto a la valla. Si entra, se llevaría unas ${e.n} gallinas.`,
    o:[[() => 'Arreglar la valla por 60 €','No entrará',(S) => { cost$(S,60); return 'La valla queda como nueva'; }],[() => 'Vigilar esta tarde','Gastas 2 horas y casi siempre basta',(S,b,e) => { if (R()<.15) { S.farm.hens -= Math.ceil(e.n/2); return `Se te escapa y se lleva ${Math.ceil(e.n/2)} gallinas`; } return 'Has espantado al zorro y no vuelve'; },[2,'Vigilar el gallinero']],[() => 'Dejarlo estar','La mitad de las veces entra',(S,b,e) => { if (R()<.5) { S.farm.hens = Math.max(0,S.farm.hens-e.n); return `El zorro se ha llevado ${e.n} gallinas`; } return 'Esta vez no ha entrado'; }]], best:1, bad:2},
  fferia:{f:1, make:S => ({k:1.7+R()*.5}), when:S => Object.keys(BASKET).reduce((s,k) => s+S.farm.stock[k]*GOODS[k].p,0)>40, t:() => 'Hoy hay mercadillo en el pueblo', x:e => `Pagan casi el doble que el mayorista, pero hay que ir a vender. Cabe en la furgoneta de un vecino la mitad de lo que tengas.`,
    o:[[() => 'Ir a vender','Gastas 3 horas y 20 € del puesto',(S,b,e) => { cost$(S,20); let v = 0; for (const k in BASKET) { const n = Math.min(S.farm.stock[k]*.5,GOODS[k].deep*.12); if (n<.5) continue; const m = n*GOODS[k].p*S.farm.price[k]*e.k; take$(S,k,n,m); v += m; } return `Has vendido ${eur(v)} en el mercadillo`; },[3,'Vender en el mercadillo']],[() => 'Quedarte en la finca','Aprovechas las horas aquí',() => 'Otra vez será']], best:0, bad:1},
  fcole:{f:1, make:S => ({v:60+Math.round(R()*5)*10}), t:() => 'Un colegio quiere visitar la finca', x:e => `Son 25 niños que nunca han visto una gallina. Pagan ${eur(e.v)}.`,
    o:[[e => `Enseñarles la finca por ${eur(e.v)}`,'Gastas 2 horas, y las familias volverán al puesto',(S,b,e) => { money(S,e.v,'own',S.farm); S.week.profit += e.v; S.farm.stand.fame = Math.min(1,S.farm.stand.fame+.12); return 'Los niños se van con la cara manchada de tierra. Tu puesto será más conocido'; },[2,'Enseñar la finca']],[() => 'Hoy no puede ser','No pierdes tiempo',() => 'Lo entienden']], best:0, bad:1},
  fabono:{f:1, make:() => ({c:45}), when:S => Object.values(S.farm.plots).some(P => P.crop&&P.g<.6), t:() => 'Un vecino te ofrece estiércol', x:() => 'Le sobra un remolque. Con él, lo que tienes sembrado crecería más deprisa.',
    o:[[e => `Comprarlo por ${eur(e.c)}`,'Todo lo sembrado adelanta un 20 %',(S,b,e) => { cost$(S,e.c); for (const P of Object.values(S.farm.plots)) if (P.crop&&P.g<.9) P.g = Math.min(.95,P.g+.2); return 'La tierra lo agradece'; }],[() => 'No, gracias','Crecerá a su ritmo',() => 'Se lo ofrecerá a otro']], best:1, bad:1},
  impago:{lot:1, t:e => `${e.n} no paga`, x:e => `Tu inquilino de ${LOT[e.lot].n} se retrasa otra vez.`,
    o:[[() => 'Darle tiempo','Puede ponerse al día',(S,b,e) => { const o = S.lots[e.lot]; if (!o.tenant) return ''; o.tenant.late = 0; if (R()<.6) { money(S,o.tenant.pay*2,'let'); return `Se pone al día: +${eur(o.tenant.pay*2)}`; } return 'Sigue sin pagar'; }],[() => 'Bajarle un 10 % la renta','Pagará con más facilidad',(S,b,e) => { const o = S.lots[e.lot]; if (o.tenant) { o.tenant.late = 0; o.tenant.pay = Math.round(o.tenant.pay*.9); o.tenant.risk *= .4; } return 'Respira aliviado'; }],[() => 'Terminar el contrato','Buscas otro inquilino',(S,b,e) => { S.lots[e.lot].tenant = null; return 'El local queda libre'; }]], best:0, bad:0},
  trigo:{city:1, t:e => `Sube ${e.n}`, x:e => `Los proveedores cobran un ${Math.round((e.k-1)*100)} % más durante tres días. Un buen momento para tirar de almacén.`, o:[[() => 'Entendido','',() => '']], best:0, bad:0},
};
const mainCrowd = z => PEOPLE[Object.entries(ZONES[z].mix).sort((a,b) => b[1]-a[1])[0][0]];
const guideP = b => clamp((b.rating-2.6)*.42+(b.clean-60)/250,.05,.95);
function visit(S,b,p) { if (R()<p) { b.rating = Math.min(5,b.rating+.2); b.ads.push({id:'guia',k:.25,end:S.t+3*DAYH}); return 'Sales recomendado: +25 % de gente tres días'; } b.rating -= .3; return 'La reseña es dura: baja tu valoración'; }
function serve(S,b,e,m) { if (b.stock[e.k]<e.q) { b.rating -= .25; return 'No tenías bastante género: has quedado mal'; } b.stock[e.k] -= e.q; money(S,m,'job',b); b.today.sales += m; S.week.profit += m; S.stats.earned += m; gainXp(S,m*.02); return `Encargo servido: +${eur(m)}`; }
function take(S,b,e,f) { const c = Math.round(e.c*(f<1?.58:1)), q = Math.floor(e.q*f); if (S.cash<c) return 'No te llega el dinero'; if (e.f<9) b.spoil = {k:e.k, q:Math.max(0,Math.round(b.stock[e.k]+q-perDay(S,b,e.k)*e.f)), day:day(S)+e.f}; pay(S,b,'stock',c,'s:'+e.k); b.stock[e.k] += q; return 'Género en el almacén'; }
function sellBiz(S,b,m) { money(S,m,'bizin',b); S.week.profit += m; S.biz = S.biz.filter(x => x!==b); if (S.me===b.id) S.me = null; if (S.task&&S.task.biz===b.id) S.task = null; return `Vendido por ${eur(m)}`; }
function tryIdea(S,b,e,p) { const w = who(b,e); if (R()<p) { b.idea = (b.idea||0)+2; if (w) w.mood = Math.min(100,w.mood+15); return 'Ha sido un acierto: sube la calidad'; } if (w) w.mood -= 5; return 'No ha gustado. Otra vez será'; }
// ---------- Avisos con historia ----------
// Personajes que vuelven: lo que decides hoy trae otra escena días después. later(S,días,id,datos,recuerdo) la deja apuntada
const later = (S,d,id,x,hint) => { const {k,id:_,biz:_b,end,from,rec,...keep} = x; S.later.push({at:S.t+d*DAYH, id, d:keep, hint}); };
const purse = (S,k=1) => Math.max(60, Math.round(clamp((income(S)*.5+Math.max(0,S.cash)*.03)*k,60,6000)/10)*10);
const allAds = (S,id,k,days,f=() => 1) => { for (const b of S.biz) if (f(b)) b.ads.push({id,k,end:S.t+days*DAYH}); };
const avgStars = S => S.biz.reduce((s,b) => s+b.rating,0)/Math.max(1,S.biz.length), low = (b,v) => { b.rating = clamp(b.rating+v,1,5); };
const gain = (S,m,k) => { money(S,m,k||(m<0?'talec':'tale')); S.week.profit += Math.max(0,m); }, nico = (S,e) => { const b = biz(S,e.bz); return b && b.staff.find(x => x.id===e.who); };
Object.assign(EV, {
  toni1:{p:'Toni', t:() => 'Tu primo Toni te pide dinero', x:e => `Quiere montar un puesto de helados en la playa y le faltan ${eur(e.m)}. Dice que esta vez va en serio.`,
    o:[[e => `Prestarle ${eur(e.m)}`,'Volverá en unos días, con buenas o malas noticias',(S,b,e) => { gain(S,-e.m); later(S,4+R()*2,'toni2',{m:e.m,ok:R()<.58},`Le prestaste ${eur(e.m)} para sus helados.`); return 'Toni te da un abrazo'; }],[e => `Prestarle ${eur(e.m/2)}`,'Arriesgas menos, y a él le costará más arrancar',(S,b,e) => { gain(S,-e.m/2); later(S,4+R()*2,'toni2',{m:Math.round(e.m/2),ok:R()<.42},`Le prestaste ${eur(e.m/2)} para sus helados.`); return 'Algo es algo, dice'; }],[() => 'Decirle que no','No pierdes nada, pero la familia habla',(S,b,e) => { if (R()<.4) later(S,6,'toni5',{m:e.m},'No le prestaste dinero.'); return 'Se va sin decir mucho'; }]], best:(S,b,e) => S.cash>e.m*6 ? 0 : 2, bad:2},
  toni2:{p:'Toni', t:e => e.ok?'Toni vuelve con una sonrisa':'Toni vuelve cabizbajo', x:e => e.ok ? `Los helados se venden solos. Trae ${eur(e.m*1.4)} por los ${eur(e.m)} que le dejaste, y te propone seguir de socio.` : `El puesto no arranca. De los ${eur(e.m)} que le dejaste solo tiene la mitad.`,
    o:[[e => e.ok?`Cobrar ${eur(e.m*1.4)}`:`Aceptar ${eur(e.m/2)} y olvidarlo`,'Se acabó la historia',(S,b,e) => { const v = Math.round(e.m*(e.ok?1.4:.5)); gain(S,v); return `Recibes ${eur(v)}`; }],[e => e.ok?'Seguir de socio':'Darle más tiempo',e => e.ok?'Puede doblar lo que tienes dentro, o perder una parte':'Puede devolvértelo todo, o nada',(S,b,e) => { later(S,6+R()*3,'toni4',{m:e.m,v:Math.round(e.ok?(R()<.6?e.m*2.4:e.m*.7):(R()<.55?e.m*1.1:0))},e.ok?'Sois socios en los helados.':'Le diste más tiempo para devolverte el dinero.'); return 'Os dais la mano'; }],[e => e.ok?`Cobrar solo ${eur(e.m)}`:'Perdonarle la deuda','Lo contará por todo el barrio',(S,b,e) => { if (e.ok) gain(S,e.m); allAds(S,'boca',e.ok?.08:.12,5); return 'Toni no para de hablar bien de ti: viene más gente cinco días'; }]], best:0, bad:0},
  toni4:{p:'Toni', t:e => e.v>e.m?'Toni trae buenas noticias':e.v?'Toni salva lo que puede':'Toni cierra el puesto', x:e => e.v>e.m ? `Ha sido el verano de los helados. Tu parte son ${eur(e.v)}.` : e.v ? `La temporada ha sido floja. Tu parte son ${eur(e.v)}.` : 'No ha podido ser. No queda nada que repartir.', o:[[e => e.v?`Cobrar ${eur(e.v)}`:'Qué se le va a hacer','',(S,b,e) => { gain(S,e.v); return e.v ? `Recibes ${eur(e.v)}` : 'Al menos sigue siendo tu primo'; }]], best:0, bad:0},
  toni5:{p:'Toni', t:() => 'A Toni le va bien sin ti', x:e => `Encontró a otro socio y el puesto funciona. Te ofrece entrar ahora, más caro: ${eur(e.m*1.6)} por una parte.`, o:[[e => `Entrar por ${eur(e.m*1.6)}`,'El negocio ya funciona: menos riesgo y menos premio',(S,b,e) => { gain(S,-Math.round(e.m*1.6)); later(S,6,'toni4',{m:e.m*1.6,v:Math.round(e.m*1.6*(R()<.8?1.45:.8))},'Entraste tarde en los helados.'); return 'Bienvenido a bordo'; }],[() => 'Felicitarle y ya está','No pasa nada',() => 'Os reís recordando el día que te lo pidió']], best:0, bad:1},
  nico1:{p:'Nico', ok:(S,e) => biz(S,e.bz)&&biz(S,e.bz).staff.length<slots(S,biz(S,e.bz)), t:() => 'Nico busca su primer trabajo', x:e => `Acaba de cumplir 18 años, no tiene experiencia y quiere entrar en ${e.bn}. Le sobran ganas.`,
    o:[[e => `Contratarle por ${eur(e.pay)} al día`,'Empieza torpe. Aprenderá, y luego querrá más',(S,b,e) => { join(S,e,1.6,2); later(S,7,'nico2',e,`Trabaja en ${e.bn} y está aprendiendo.`); return 'Nico empieza hoy mismo'; }],[e => `Contratarle y pagarle un curso de ${eur(e.c)}`,'Empieza mejor, y no lo olvidará',(S,b,e) => { gain(S,-e.c); join(S,e,2.6,2.8,'fiel'); later(S,7,'nico2',{...e,cur:1},`Trabaja en ${e.bn}. Le pagaste un curso.`); return 'Nico no se lo cree'; }],[() => 'Decirle que vuelva con experiencia','No ocupa ningún puesto',(S,b,e) => { later(S,9,'nico3',e,'Le dijiste que volviera con experiencia.'); return 'Se va, pero dice que volverá'; }]], best:1, bad:2},
  nico2:{p:'Nico', ok:(S,e) => nico(S,e), t:() => 'Nico ya no es el nuevo', x:e => `En una semana ha aprendido más que nadie en ${e.bn}. Otro negocio le ha tentado${e.cur?', y te lo cuenta porque le pagaste el curso':''}.`, pre:(S,e) => { const w = nico(S,e); if (w) { w.spd = Math.min(5,w.spd+1.3); w.care = Math.min(5,w.care+1.2); } },
    o:[[e => `Subirle a ${eur(e.pay*1.6)} al día`,'Su sueldo justo ahora. Se queda encantado',(S,b,e) => { const w = nico(S,e); if (w) { w.pay = Math.round(e.pay*1.6); w.mood = 95; w.pot = 5; w.trait = 'fiel'; } return 'Tienes a alguien para muchos años'; }],[() => 'Prometerle algo para más adelante',e => e.cur?'Confía en ti, pero no lo olvidará':'Puede que no espere',(S,b,e) => { const w = nico(S,e); if (w && !e.cur && R()<.4) { fire(S,biz(S,e.bz),w.id,true); return 'No ha esperado: se va con el otro'; } later(S,5,'nico4',e,'Le prometiste mejorar su sueldo.'); return 'Vale, dice. Se fía de tu palabra'; }],[() => 'Dejarle ir','Se despide bien, y queda el hueco',(S,b,e) => { const w = nico(S,e); if (w) fire(S,biz(S,e.bz),w.id,true); later(S,10,'nico3',e,'Le dejaste marchar a otro negocio.'); return 'Os despedís con un apretón de manos'; }]], best:0, bad:1},
  nico3:{p:'Nico', ok:(S,e) => biz(S,e.bz)&&biz(S,e.bz).staff.length<slots(S,biz(S,e.bz)), t:() => 'Nico vuelve, y con experiencia', x:e => `Ha trabajado en otro sitio y ahora es bueno de verdad. Todavía quiere entrar en ${e.bn}.`, o:[[e => `Contratarle por ${eur(e.pay*1.7)} al día`,'Rápido y buen trato desde el primer día',(S,b,e) => { join(S,{...e,pay:Math.round(e.pay*1.7)},3.6,3.6); return 'Por fin, dice'; }],[() => 'No tienes sitio para él','No pasa nada',() => 'Seguirá su camino']], best:0, bad:1},
  nico4:{p:'Nico', ok:(S,e) => nico(S,e), t:() => 'Nico te recuerda tu promesa', x:() => 'Dijiste que mejorarías su sueldo. Ha cumplido de sobra.', o:[[e => `Cumplirla: ${eur(e.pay*1.7)} al día`,'Se queda, y el equipo lo ve',(S,b,e) => { const w = nico(S,e), B = biz(S,e.bz); if (w) { w.pay = Math.round(e.pay*1.7); w.trait = 'fiel'; for (const x of B.staff) x.mood = Math.min(100,x.mood+15); } return 'Todo el equipo trabaja más contento'; }],[() => 'Pedirle más paciencia','Se irá, y el equipo tomará nota',(S,b,e) => { const w = nico(S,e), B = biz(S,e.bz); if (w) { fire(S,B,w.id,true); for (const x of B.staff) x.mood -= 12; } return 'Nico se marcha ese mismo día'; }]], best:0, bad:1},
  carmen1:{p:'Carmen', t:() => 'Carmen quiere escribir sobre ti', x:S => 'Es la periodista del barrio y prepara un reportaje sobre quienes empiezan desde cero.', o:[[() => 'Contarlo tal como fue','Saldrá lo que vea en tus negocios',(S) => { later(S,3,'carmen2',{},'Le contaste tu historia tal como fue.'); return 'Toma nota de todo'; }],[() => 'Adornarlo un poco','Quedará mejor, si nadie lo comprueba',(S) => { if (R()<.45) { allAds(S,'boca',.2,5); return 'El reportaje queda precioso: más gente en todos tus negocios cinco días'; } later(S,3,'carmen3',{},'Le contaste tu historia, con adornos.'); return 'Le encanta. Quizá demasiado'; }],[() => 'No tienes tiempo','No pasa nada',() => 'Otra vez será']], best:0, bad:2},
  carmen2:{p:'Carmen', t:() => 'Carmen te deja elegir el titular', x:() => 'El reportaje sale mañana y te enseña tres titulares.', o:[[() => '«El negocio de toda la familia»','Atrae a familias: mejor si tienes locales en el Barrio',(S) => { allAds(S,'boca',.3,5,b => place(b).zone==='barrio'); allAds(S,'boca',.06,5,b => place(b).zone!=='barrio'); return 'Las familias lo comentan a la salida del colegio'; }],[() => '«Aquí se hacen las cosas bien»','Solo se lo creerán donde tengas buenas estrellas',(S) => { let n = 0; for (const b of S.biz) if (b.rating>=3.9) { n++; b.ads.push({id:'boca',k:.2,end:S.t+5*DAYH}); } else low(b,-.08); return n ? `Sube la gente en ${n} ${n>1?'negocios':'negocio'} con buena nota` : 'Nadie se lo ha creído'; }],[() => '«Buen precio en cada esquina»','Funciona donde cobras barato o normal',(S) => { allAds(S,'boca',.18,5,b => b.tier<2); return 'Se nota donde los precios acompañan'; }]], best:(S) => avgStars(S)>=4 ? 1 : 2, bad:2},
  carmen3:{p:'Carmen', t:() => 'Carmen ha comprobado tu historia', x:() => 'Algunas cosas no le cuadran. Antes de publicar, te llama.', o:[[() => 'Reconocerlo','Un pequeño tirón de orejas en el periódico',(S) => { for (const b of S.biz) low(b,-.08); return 'Lo agradece y casi ni lo menciona'; }],[() => 'Negarlo todo','35 % de que salga bien. Si no, lo pagarás caro',(S) => { if (R()<.35) return 'No puede demostrarlo y lo deja pasar'; for (const b of S.biz) low(b,-.3); return 'Lo publica en portada: bajan todas tus valoraciones'; }],[() => 'Enseñarle tus negocios por dentro','Funciona si están limpios de verdad',(S) => { const c = S.biz.reduce((s,b) => s+b.clean,0)/S.biz.length; if (c>=72) { allAds(S,'boca',.1,4); return 'Se queda con lo bueno: viene algo más de gente'; } for (const b of S.biz) low(b,-.15); return 'Ha visto la suciedad, y lo cuenta'; }]], best:0, bad:1},
  marga1:{p:'Marga', ok:(S,e) => biz(S,e.bz), t:() => 'Marga no puede dormir', x:e => `Vive encima de ${e.bn} y el ruido la tiene harta. Es la presidenta de la comunidad.`, o:[[e => `Insonorizar por ${eur(e.c)}`,'Lo arreglas de raíz',(S,b,e) => { pay(S,biz(S,e.bz),'inv',e.c); later(S,5,'marga2',e,`Insonorizaste ${e.bn} por ella.`); return 'Marga no se lo esperaba'; }],[() => 'Invitarla a lo que quiera','Barato. Puede bastar, o no',(S,b,e) => { const B = biz(S,e.bz); pay(S,B,'other',30); later(S,4,R()<.5?'marga2':'marga3',e,'La invitaste a lo que quisiera.'); return 'Acepta, de momento'; }],[() => 'Decirle que es lo que hay','Gratis, pero preside la comunidad',(S,b,e) => { later(S,4,'marga3',e,'Le dijiste que el ruido es lo que hay.'); return 'Marga cierra la puerta sin despedirse'; }]], best:(S,b,e) => S.cash>e.c*5 ? 0 : 1, bad:2},
  marga2:{p:'Marga', ok:(S,e) => biz(S,e.bz), t:() => 'Marga te trae a los vecinos', x:e => `La comunidad quiere celebrar su reunión anual en ${e.bn}. Son muchos, y hablan mucho.`, o:[[e => `Cobrarles ${eur(e.m)}`,'Un buen día de caja',(S,b,e) => { gain(S,e.m); return `Recibes ${eur(e.m)}`; }],[e => `Hacerles precio: ${eur(e.m*.4)}`,'Ganas menos y sube tu fama en la zona',(S,b,e) => { const B = biz(S,e.bz); gain(S,Math.round(e.m*.4)); low(B,.15); B.ads.push({id:'boca',k:.15,end:S.t+6*DAYH}); return 'Se van encantados y vuelven toda la semana'; }]], best:1, bad:0},
  marga3:{p:'Marga', ok:(S,e) => biz(S,e.bz), t:() => 'La comunidad te ha denunciado', x:e => `Marga ha reunido firmas contra ${e.bn}. El ayuntamiento pide explicaciones.`, o:[[e => `Insonorizar ahora por ${eur(e.c*1.5)}`,'Más caro que antes, pero se acaba',(S,b,e) => { pay(S,biz(S,e.bz),'inv',e.c*1.5); return 'Marga retira la denuncia'; }],[e => `Pagar la multa de ${eur(e.c*.7)}`,'Más barato, y el mal ambiente se queda',(S,b,e) => { const B = biz(S,e.bz); pay(S,B,'other',e.c*.7); low(B,-.2); return 'Pagas, y los vecinos lo cuentan a su manera'; }],[() => 'Recurrir',(e,b,S) => `${Math.round((.3+.11*spec(S,'abogado'))*100)} % de ganar. Con un buen abogado, más`,(S,b,e) => { const B = biz(S,e.bz); if (R()<.3+.11*spec(S,'abogado')) return 'Te dan la razón'; pay(S,B,'other',e.c*1.6); low(B,-.2); return `Pierdes: ${eur(e.c*1.6)} de multa y costas`; }]], best:(S) => spec(S,'abogado')>3 ? 2 : 0, bad:1},
  vaz1:{p:'Vázquez', t:() => 'Vázquez tiene un trato para ti', x:e => `Reparte género por media ciudad. Si le adelantas ${eur(e.m)}, te hará un 30 % de descuento durante cinco días. No firma nada.`, o:[[e => `Adelantarle ${eur(e.m)}`,'Si cumple, compensa cuanto más género gastes',(S,b,e) => { gain(S,-e.m); later(S,2,R()<.7?'vaz2':'vaz3',{m:e.m},`Le adelantaste ${eur(e.m)} sin firmar nada.`); return 'Vázquez cuenta los billetes dos veces'; }],[e => `Pedirle un contrato, por ${eur(e.m*1.25)}`,'Más caro, y sin sorpresas',(S,b,e) => { gain(S,-Math.round(e.m*1.25)); later(S,2,'vaz2',{m:e.m},'Firmasteis un contrato.'); return 'Refunfuña, pero firma'; }],[() => 'Pasar de él','No pasa nada',() => 'Dice que te arrepentirás']], best:1, bad:2},
  vaz2:{p:'Vázquez', t:() => 'Vázquez cumple', x:() => 'Sus camiones están listos. Durante cinco días, tu género cuesta un 30 % menos.', o:[[() => 'Trato hecho','Buen momento para llenar los almacenes',(S) => { S.deal = {k:.7,end:S.t+5*DAYH}; return 'Género un 30 % más barato durante cinco días'; }]], best:0, bad:0},
  vaz3:{p:'Vázquez', t:() => 'Vázquez no coge el teléfono', x:e => `Ni género, ni descuento, ni tus ${eur(e.m)}.`, o:[[() => 'Denunciarle',(e,b,S) => `${Math.round((.4+.1*spec(S,'abogado'))*100)} % de recuperarlo todo, dentro de unos días`,(S,b,e) => { later(S,5,'vaz4',{m:e.m,ok:R()<.4+.1*spec(S,'abogado')},'Le denunciaste.'); return 'El caso está en marcha'; }],[() => 'Ir a buscarle','Recuperas la mitad hoy',(S,b,e) => { gain(S,Math.round(e.m/2)); return `Te devuelve ${eur(e.m/2)} de mala gana`; }]], best:(S) => spec(S,'abogado')>1 ? 0 : 1, bad:1},
  vaz4:{p:'Vázquez', t:() => 'Hay sentencia sobre Vázquez', x:e => e.ok ? `Tiene que devolverte ${eur(e.m*1.15)}, con intereses.` : 'Se ha declarado insolvente. No verás ese dinero.', o:[[() => 'Entendido','',(S,b,e) => { if (e.ok) gain(S,Math.round(e.m*1.15)); return e.ok ? `Recibes ${eur(e.m*1.15)}` : 'La próxima vez, con contrato'; }]], best:0, bad:0},
  elena1:{p:'Elena', t:() => 'Elena prepara la fiesta del barrio', x:e => `Es la concejala de comercio y busca a alguien que ponga ${eur(e.m)} para las fiestas de ${ZONES[e.z].n}. Recuerda bien los favores.`, o:[[e => `Pagar la fiesta: ${eur(e.m)}`,'Dos días con mucha gente en la zona, y te deberá una',(S,b,e) => { gain(S,-e.m); S.city = {zone:e.z,k:1.7,n:'Tu fiesta',end:S.t+2*DAYH}; later(S,4,'elena2',e,`Pagaste la fiesta de ${ZONES[e.z].n}.`); return `Fiesta en ${ZONES[e.z].n}: un 70 % más de gente dos días`; }],[e => `Poner solo las bebidas: ${eur(e.m*.3)}`,'Algo de publicidad en la zona',(S,b,e) => { gain(S,-Math.round(e.m*.3)); allAds(S,'boca',.15,3,b => place(b).zone===e.z); return 'Tu nombre está en todos los vasos'; }],[() => 'Este año no','No pasa nada',() => 'Lo apunta en su libreta']], best:(S,b,e) => S.biz.filter(b => place(b).zone===e.z).length>1 ? 0 : 1, bad:2},
  elena2:{p:'Elena', t:() => 'Elena te debe un favor', x:() => 'La fiesta salió en todas partes. Te pregunta qué necesitas.', o:[[() => 'Que agilice mis licencias','Todas tus obras en marcha terminan en la mitad de tiempo',(S) => { let n = 0; const f = w => { if (w && w.end>S.now) { w.end = S.now+(w.end-S.now)/2; n++; } }; for (const b of S.biz) f(b.work); for (const l of LOTS) f(S.lots[l.id].work); if (S.office) f(S.office.work); return n ? `${n} ${n>1?'obras aceleradas':'obra acelerada'}` : 'No tenías ninguna obra en marcha'; }],[() => 'Una rebaja de impuestos','Esta semana pagas la mitad',(S) => { S.week.profit *= .5; return 'La mitad de impuestos esta semana'; }],[() => 'Que me recomiende','Publicidad municipal en todos tus negocios',(S) => { allAds(S,'boca',.14,5); return 'Tus negocios salen en la guía del ayuntamiento'; }]], best:(S) => S.week.profit>4000 ? 1 : 2, bad:2},
});
function join(S,e,spd,care,trait) { const b = biz(S,e.bz); if (!b) return; const c = candidate(S,b.type); Object.assign(c,{id:e.who, n:'Nico', spd, care, pot:5, trait:trait||'normal', pay:e.pay, look:91, mood:85, role:'atender'}); b.staff.push(c); }
const TALE_FACE = {Toni:35, Nico:91, Carmen:1130, Marga:1050, 'Vázquez':24, Elena:1100};
// Cómo empieza cada historia. Devuelve sus datos, o null si ahora no pega
const TALES = {
  toni1:S => ({m:purse(S,1.4)}), carmen1:S => S.biz.length>1 ? {} : null, vaz1:S => S.biz.filter(b => TYPES[b.type].fam==='comida').length>1 ? {m:purse(S,.7)} : null, elena1:S => { const z = [...new Set(S.biz.map(b => place(b).zone))]; return {z:pick(z), m:purse(S,1.1)}; },
  nico1:S => { const l = S.biz.filter(b => b.lot && b.staff.length<slots(S,b) && !stopped(S,b)); if (!l.length) return null; const b = pick(l); return {bz:b.id, bn:name(b), who:'p'+S.seq++, pay:Math.round(wage(1.6,2,TYPES[b.type],'atender')*.85), c:Math.round((80+TYPES[b.type].setup*.012)/10)*10}; },
  marga1:S => { const l = S.biz.filter(b => b.lot && !stopped(S,b) && b.type!=='lavanderia'); if (!l.length) return null; const b = pick(l); return {bz:b.id, bn:name(b), c:Math.round((150+TYPES[b.type].setup*.05)/10)*10, m:Math.round((120+TYPES[b.type].setup*.07)/10)*10}; },
};
// Devuelve true si ha puesto un aviso de historia o de cadena rival
function story(S) {
  const due = S.later.find(x => x.at<=S.t); if (due && S.inbox.length<5) { S.later = S.later.filter(x => x!==due); const D = EV[due.id]; if (D && (!D.ok || D.ok(S,due.d))) { if (D.pre) D.pre(S,due.d); push(S,due.id,null,{...due.d,tale:1}); return true; } }
  if (S.lvl<3 || !S.biz.length || S.t<S.taleAt || S.later.length>2 || S.inbox.length>2) return false; S.taleAt = S.t+(3.5+R()*2.5)*DAYH;
  const l = Object.keys(TALES).filter(k => day(S)-(S.tales[k]===undefined?-99:S.tales[k])>16 && !S.later.some(x => EV[x.id].p===EV[k].p)); if (!l.length) return false; const k = pick(l), d = TALES[k](S); if (!d) { S.taleAt = S.t+DAYH; return false; } S.tales[k] = day(S); push(S,k,null,{...d,tale:1}); return true;
}

// ---------- Cadenas rivales ----------
const branches = S => LOTS.filter(l => S.lots[l.id].npc && S.lots[l.id].npc.riv), rivalMax = S => S.lvl<need(S,'rivales') ? 0 : S.lvl<14 ? 1 : S.lvl<18 ? 2 : 3;
const facing = (S,l,type) => S.biz.filter(b => b.lot && b.type===type && (lotOf(b).zone===l.zone || near(lotOf(b),l)<15));   // tus negocios a los que afecta esa sucursal
const rivalOf = (S,b) => b.lot ? branches(S).filter(l => S.lots[l.id].npc.type===b.type && (l.zone===lotOf(b).zone || near(l,lotOf(b))<15)) : [];
// Una vez al día y solo con el juego abierto: abren, crecen o se hunden según lo bien que lo hagas tú
function rivals(S) {
  const V = S.riv, d = day(S); if (V.war && V.war.end<=S.t) V.war = null; if (S.lvl<need(S,'rivales')) return;
  for (const l of branches(S)) { const o = S.lots[l.id], n = o.npc, m = facing(S,l,n.type).filter(b => !stopped(S,b)); if (!m.length) { n.hp = Math.min(75,n.hp+1); continue; }
    const best = Math.max(...m.map(b => b.rating)), k = clamp((best-n.stars)*11+gauss()*3,-5,14); n.hp = clamp(n.hp-k,0,100); n.trend = k; if (n.hp>0) continue;
    o.npc = null; o.had = TYPES[n.type].fam; V.beat++; V.next = d+9; const xp = 60+S.lvl*25; gainXp(S,xp); for (const b of m) b.ads.push({id:'rival',k:.12,end:S.t+5*DAYH}); say(`${RIVALS[n.riv].n} cierra en ${l.n}: no ha podido contigo. Sus clientes vienen a verte`,'good'); }
  if (V.plan) { if (d<V.plan.day) return; const p = V.plan, o = S.lots[p.lot]; V.plan = null; if (o.own||(o.npc&&(o.npc.riv||o.npc.type!==p.type))) return; o.npc = {type:p.type, stars:RIVALS[p.riv].stars, prob:null, riv:p.riv, hp:55, trend:0}; S.dirty = 1; say(`${RIVALS[p.riv].n} abre ${TYPES[p.type].s.toLowerCase()} en ${LOT[p.lot].n}`,'mail'); return; }
  if (d<V.next || branches(S).length>=rivalMax(S)) return;
  const free = LOTS.filter(l => lotOn(S,l) && !l.home && !S.lots[l.id].own && !S.lots[l.id].npc && !S.lots[l.id].ruin);
  // Compran un negocio que ya hay, o cogen un local libre si quedan bastantes para ti
  const L = []; for (const l of LOTS) { const n = S.lots[l.id].npc; if (n && !n.riv && lotOn(S,l) && !S.lots[l.id].own) for (const k in RIVALS) if (RIVALS[k].types.includes(n.type) && facing(S,l,n.type).length && !facing(S,l,n.type).some(b => rivalOf(S,b).length) && !branches(S).some(x => S.lots[x.id].npc.riv===k)) L.push({lot:l.id, riv:k, type:n.type, buy:1}); }
  if (free.length>3) for (const l of free) for (const k in RIVALS) for (const t of RIVALS[k].types) { const f = facing(S,l,t); if (f.length && !f.some(b => rivalOf(S,b).length) && !branches(S).some(x => S.lots[x.id].npc.riv===k)) L.push({lot:l.id, riv:k, type:t}); }
  if (!L.length) return; V.next = d+8+Math.floor(R()*5); V.plan = {...pick(L), day:d+3}; push(S,'llega',null,{...V.plan});
}
const HIT = (S,b,l) => { const n = S.lots[l.id].npc; return clamp(.09+(n.stars-b.rating)*.07+(RIVALS[n.riv].cheap&&b.tier>1?.04:0),.02,.15); };
const RN = e => RIVALS[e.riv].n;
Object.assign(EV, {
  llega:{rival:1, t:e => `${RN(e)} va a abrir cerca de ti`, x:e => `${e.buy?`Van a comprar el negocio de ${TYPES[e.type].s.toLowerCase()} de`:`Pondrán ${TYPES[e.type].s.toLowerCase()} en`} ${LOT[e.lot].n} dentro de tres días. ${RIVALS[e.riv].d}`,
    o:[[(e,b) => 'Quedarte antes con el local',(e,b,S) => S.lots[e.lot].own ? 'Ya es tuyo' : `Entrada de ${eur(deposit(S,e.lot))} y ${eur(rentOf(S,e.lot))} al día`,(S,b,e) => { const r = S.lots[e.lot].own ? {ok:true} : rentLot(S,e.lot); if (!r.ok) return `${r.msg}. ${RN(e)} sigue adelante`; S.riv.plan = null; return `${LOT[e.lot].n} es tuyo. Tendrán que buscar en otra parte`; }],[(e) => 'Fidelizar a tus clientes','220 €. Cinco días con más gente en tus negocios de ese tipo',(S,b,e) => { gain(S,-220,'brandc'); allAds(S,'boca',.16,5,b => b.type===e.type); return 'Tus clientes ya tienen su tarjeta'; }],[() => 'Que vengan','Si tu negocio es mejor, se irán solos',() => 'Que gane el mejor']], best:2, bad:2},
  fichaje:{rival:1, when:(S,b) => b.staff.length>1 && !!branches(S).length && S.t>(S.riv.poach||0), w:1.6, make:(S,b) => { S.riv.poach = S.t+6*DAYH; const e = [...b.staff].sort((a,c) => c.spd+c.care-a.spd-a.care)[0], l = branches(S).find(l => TYPES[S.lots[l.id].npc.type].fam===TYPES[b.type].fam)||branches(S)[0]; return {who:e.id, n:e.n, riv:S.lots[l.id].npc.riv, p:Math.round(e.pay*1.2)}; },
    t:e => `${RN(e)} quiere llevarse a ${e.n}`, x:(e,b) => { const w = who(b,e); return w ? `Le ofrecen ${eur(e.p)} al día. Con sus ${eur(w.pay)} de ahora y el ánimo al ${Math.round(w.mood)} %, se lo está pensando.` : 'Ya no trabaja aquí.'; },
    o:[[e => `Igualar: ${eur(e.p)} al día`,'Se queda seguro',(S,b,e) => { const w = who(b,e); if (w) { w.pay = e.p; w.mood = Math.min(100,w.mood+15); } return `${e.n} se queda`; }],[e => `Una prima de ${eur(e.p*2)}`,(e,b) => stay(b,e,.3),(S,b,e) => { pay(S,b,'other',e.p*2,'hr'); return leave(S,b,e,.3); }],[() => 'Confiar en que se quede',(e,b) => stay(b,e,0),(S,b,e) => leave(S,b,e,0)]], best:(S,b,e) => { const p = loyal(b,e,0); return p>.7 ? 2 : p>.45 ? 1 : 0; }, bad:2},
  guerra:{rival:1, when:(S,b) => !S.riv.war && rivalOf(S,b).length>0, w:1.2, make:(S,b) => ({riv:S.lots[rivalOf(S,b)[0].id].npc.riv, c:Math.round((80+TYPES[b.type].setup*.015)/10)*10}), t:e => `${RN(e)} tira los precios`, x:(e,b) => `Van a vender muy barato durante cuatro días para quitarte clientes en ${name(b)}. Tu precio ahora es ${TIERS[b.tier].n.toLowerCase()}.`,
    o:[[(e,b) => b.tier ? 'Bajar un nivel de precio' : 'Seguir igual de barato','Neutraliza su oferta, y ganas menos por cliente',(S,b) => { b.tier = Math.max(0,b.tier-1); return 'Se quedan sin argumento'; }],[e => `Dar un detalle a cada cliente: ${eur(e.c)}`,'Pierdes la mitad de la gente que perderías',(S,b,e) => { pay(S,b,'other',e.c,'ads'); S.riv.war = {biz:b.id,k:.08,end:S.t+4*DAYH}; return 'Muchos prefieren quedarse contigo'; }],[() => 'Aguantar',(e,b) => b.rating>=4?'Con tus estrellas, lo notarás menos':'Unos días con bastante menos gente',(S,b) => { S.riv.war = {biz:b.id,k:b.rating>=4?.1:.17,end:S.t+4*DAYH}; return 'Unos días duros, pero pasarán'; }]], best:(S,b) => b.rating>=4.1 ? 2 : spare(S,b)>1.1 ? 2 : 1, bad:2},
  traspaso:{rival:1, when:(S,b) => rivalOf(S,b).some(l => S.lots[l.id].npc.hp<40), w:4, make:(S,b) => { const l = rivalOf(S,b).find(l => S.lots[l.id].npc.hp<40), n = S.lots[l.id].npc; return {riv:n.riv, lot:l.id, m:Math.round(TYPES[n.type].setup*.3/50)*50}; }, ok:e => e.m>0, t:e => `${RN(e)} quiere irse de ${LOT[e.lot].n}`, x:e => `No aguantan tu ritmo y te ofrecen el traspaso con equipo y muebles por ${eur(e.m)}. El local va de alquiler.`,
    o:[[e => `Quedártelo por ${eur(e.m)}`,(e,b,S) => `Y ${eur(rentOf(S,e.lot))} al día de alquiler`,(S,b,e) => grab(S,e,e.m)],[e => `Ofrecer ${eur(e.m*.6)}`,'La mitad de las veces aceptan; si no, se quedan',(S,b,e) => R()<.5 ? grab(S,e,Math.round(e.m*.6)) : 'Prefieren aguantar un poco más'],[() => 'Dejar que se hundan','Si sigues siendo mejor, cerrarán y vendrán sus clientes',() => 'No hay prisa']], best:(S,b,e) => S.cash>e.m*3 ? 0 : 2, bad:2},
});
// ---------- Contratos con plazo ----------
// Una empresa pide una cantidad en unos días. La sirven entre todos tus negocios de ese tipo, en los huecos o con prioridad
const jobMax = S => areaOn(S,'fragua') ? 3 : 2, jobBiz = (S,J) => S.biz.filter(b => b.type===J.type && !(b.work&&b.work.kind==='reforma'));
const unitWork = (t,p) => { const P = TYPES[t].products, all = Object.values(P).filter(x => !x.need).reduce((s,x) => s+x.w*x.k,0); return Math.max(.12, P[p].k/all*.62); };
// Lo que te sobra al día para ese encargo sin quitar sitio a nadie, y lo máximo si le das prioridad
function jobRoom(S,J) { let free = 0, all = 0; for (const b of jobBiz(S,J)) for (let i=0;i<OPENH;i++) if (TYPES[b.type].hours[i]) { const c = capacity(S,b,H0+i), d = demand(S,{...b, spot:b.plan?b.plan[i<6?0:i<12?1:2]:null},H0+i,'nubes'); free += Math.max(0,c-d); all += c*.6; } return {free:free/J.u, all:all/J.u}; }
// Se mira el día entero: las ofertas llegan a las 6, con casi todo cerrado
const canServe = (S,b) => TYPES[b.type].hours.some((v,i) => v && capacity(S,b,H0+i)>0);
function jobOffer(S) {
  const T = [...new Set(S.biz.filter(b => !stopped(S,b) && canServe(S,b)).map(b => b.type))].filter(t => !S.jobs.offers.some(o => o.type===t)); if (!T.length) return null;
  const type = pick(T), C = CLIENTS[type].filter(([,p]) => S.biz.some(b => b.type===type && unlocked(b,TYPES[type].products[p]))); if (!C.length) return null;
  const [who,p] = pick(C), J = {type, p, who, u:unitWork(type,p)}, r = jobRoom(S,J), hard = pick([0,0,1,1,2]), days = pick([[2,3],[3,4],[4,6]][hard]), fast = hard===1&&R()<.4 ? 1 : 0;
  // Fácil: cabe en los huecos. Medio: hay que dar prioridad o ampliar. Difícil: solo creciendo o apretando
  const perDay = Math.min(r.all*[.5,.85,1.15][hard], [r.free*.55+r.all*.06, r.free*.8+r.all*.22, r.free*.9+r.all*.5][hard])*(.85+R()*.3);
  const b = jobBiz(S,J)[0], P = TYPES[type].products[p], each = P.p*TIERS[clamp(b.tier,1,2)].k*[.82,.98,1.16][hard]*(fast?1.12:1)*(.92+S.jobs.rep*.0016);
  // Nunca pide más de lo que pesa ese negocio en tus ventas
  const sales = S.biz.filter(b => b.type===type).reduce((s,b) => s+Math.max(b.prev?b.prev.sales:0,b.hist.length?b.hist[b.hist.length-1].sales:0),0), top = Math.max(120,sales)*[.28,.5,.85][hard]/each;
  let n = Math.min(perDay,top)*(fast?days-1:days); n = n<30 ? Math.round(n) : Math.round(n/5)*5; if (n<4) return null; const pay = Math.round(each*n/10)*10;
  return {id:'j'+S.seq++, ...J, n, left:n, days:fast?days-1:days, hard, pay, fine:Math.round(pay*[.12,.2,.3][hard]/10)*10, stars:R()<.3?[3,3.5,4][hard]:0, till:S.t+DAYH*2};
}
function jobsDay(S,off) {
  if (S.lvl<need(S,'contratos')) return; const Q = S.jobs; Q.offers = Q.offers.filter(o => o.till>S.t+1 && S.biz.some(b => b.type===o.type));
  if (off || Q.offers.length>=3 || day(S)<Q.next) return; const o = jobOffer(S); if (!o) return; Q.next = day(S)+(R()<.5?1:2); Q.offers.push(o); if (!Q.on.length) say(`${o.who} busca quien le sirva: mira Contratos`,'mail');
}
const starsOf = (S,t) => Math.max(0,...S.biz.filter(b => b.type===t).map(b => b.rating));
function signJob(S,id) { const Q = S.jobs, o = Q.offers.find(x => x.id===id); if (!o) return {ok:false,msg:'Esa oferta ya no está'}; if (Q.on.length>=jobMax(S)) return {ok:false,msg:`No puedes con más de ${jobMax(S)} contratos a la vez`}; if (o.stars && starsOf(S,o.type)<o.stars) return {ok:false,msg:`Piden ${String(o.stars).replace('.',',')} estrellas`};
  Q.offers = Q.offers.filter(x => x!==o); Q.on.push({...o, from:S.t, end:S.t+o.days*DAYH, first:0, by:{}}); S.flags.job = 1; return {ok:true,msg:`Firmado con ${o.who}: ${o.n} en ${o.days} días`}; }
// Servir encargos: devuelve la capacidad por hora que se han llevado
function jobWork(S,b,dt,want,cap) {
  let used = 0; for (const J of [...S.jobs.on]) { if (J.type!==b.type) continue; const p = TYPES[b.type].products[J.p], team = Math.max(1,jobBiz(S,J).length), hrs = Math.max(1,(J.end-S.t)*TYPES[b.type].hours.filter(x => x).length/DAYH-1);
    const spare = Math.max(0,cap-used-want), pace = J.left*J.u/hrs*1.25/team, rate = J.first ? Math.max(spare,Math.min((cap-used)*.75,pace)) : spare; let n = Math.min(J.left, rate*dt/J.u);
    if (p.bake) n = Math.min(n,b.baked[J.p]||0); else for (const i in p.use) n = Math.min(n,b.stock[i]/p.use[i]); if (n<=0) continue;
    if (p.bake) b.baked[J.p] -= n; else for (const i in p.use) b.stock[i] = Math.max(0,b.stock[i]-n*p.use[i]);
    J.left -= n; J.by[b.id] = (J.by[b.id]||0)+n; used += n*J.u/dt; if (J.left<=.01) endJob(S,J,true); }
  return used;
}
function endJob(S,J,ok) {
  const Q = S.jobs; Q.on = Q.on.filter(x => x!==J); const did = J.n-J.left, poor = ok && J.stars && starsOf(S,J.type)<J.stars, m = ok ? Math.round(J.pay*(poor?.8:1)) : Math.round(J.pay*did/J.n*.5)-J.fine, sum = Object.values(J.by).reduce((s,n) => s+n,0)||1;
  S.week.profit += m; if (m>0) { S.stats.earned += m; gainXp(S,m*(ok?.03:.01)); }
  let rest = m; for (const b of S.biz) if (J.by[b.id]) { const v = m*J.by[b.id]/sum; money(S,v,m>0?'job':'fine',b); if (m>0) b.today.sales += v; else b.today.other -= v; rest -= v; } if (Math.abs(rest)>.005) money(S,rest,m>0?'job':'fine'); else S.cash += rest;
  if (ok) { Q.done++; Q.rep = clamp(Q.rep+4+J.hard*3,0,100); say(`Contrato cumplido con ${J.who}: +${eur(m)}${poor?', con descuento por perder estrellas':''}`,'good'); } else { Q.failed++; Q.rep = clamp(Q.rep-14,0,100); say(`No llegaste a tiempo con ${J.who}: ${m<0?'pagas':'cobras solo'} ${eur(Math.abs(m))}`,'bad'); } S.dirty = 1;
}
const jobTick = S => { for (const J of [...S.jobs.on]) if (J.end<=S.t) endJob(S,J,false); };
const dropJob = (S,id) => { const J = S.jobs.on.find(x => x.id===id); if (!J) return {ok:false,msg:''}; endJob(S,J,false); return {ok:true,msg:''}; };

// ---------- Barrios nuevos ----------
const areaN = S => Object.keys(S.areas).length, areaCost = S => AREA_COST[Math.min(AREA_COST.length-1,areaN(S))], areaLvl = S => AREA_LVL[Math.min(AREA_LVL.length-1,areaN(S))], areaSecs = S => Math.round(AREA_SECS[Math.min(AREA_SECS.length-1,areaN(S))]*obraK(S));
function openArea(S,k) { if (S.areas[k]) return {ok:false,msg:''}; if (S.lvl<areaLvl(S)) return {ok:false,msg:`Llega con el nivel ${areaLvl(S)}`}; if (Object.values(S.areas).some(a => a.work)) return {ok:false,msg:'Ya estás abriendo otro barrio'}; const c = areaCost(S); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-c,'prop'); S.week.profit -= c; S.areas[k] = {open:0, work:{from:S.now, end:S.now+areaSecs(S)*1000}}; return {ok:true,msg:`Empiezan las obras de acceso a ${AREAS[k].n}`}; }

// ---------- Marca y franquicias ----------
// fame: de 0 a 100. En 40 nadie la distingue; por encima trae hasta un 17 % más de gente a los negocios que la llevan, y por debajo se la quita.
// La fama persigue lo que aportan los negocios que están dentro. Los de fuera ni dan ni reciben
const BRAND_COST = 600, BRAND_MID = 40, BRAND_OUT = 6, brandOn = S => room(S,'despacho')>=1, brandEff = S => S.brand ? clamp((S.brand.fame-BRAND_MID)*.003,-.12,.17) : 0;
// Al entrar, lo bueno llega poco a poco y lo malo, entero. Quien nace con la marca lo tiene desde el primer día
const brandK = (S,b) => { if (!b.brand||!S.brand) return 1; const e = brandEff(S); return 1+(e>0?e*Math.min(1,.25+.15*(day(S)-(b.brandAt===undefined?-9:b.brandAt))):e); };
// Lo que suma o resta cada negocio. Cuentan más los conocidos, y los que se sacan se recuerdan unos días. extra: uno de fuera, para saber qué aportaría
function brandParts(S,extra) {
  const L = S.biz.filter(b => (b.brand||b===extra)&&!(b.work&&b.work.kind==='reforma')).map(b => ({b, r:b.rating, w:.3+.7*b.known})); for (const f of S.fr.list) L.push({f, r:f.stars, w:.5}); for (const g of (S.brand&&S.brand.gone)||[]) if (g.until>S.t) L.push({g, r:g.r, w:g.w});
  const W = L.reduce((s,x) => s+x.w,0), k = 16*(1+.2*clamp(W-1,0,6))/Math.max(1,W); for (const x of L) x.pts = (x.r-3.4)*x.w*k; return L;
}
const brandGoal = S => clamp(BRAND_MID+brandParts(S).reduce((s,x) => s+x.pts,0),0,100), brandPts = (S,b) => (brandParts(S,b).find(x => x.b===b)||{pts:0}).pts;
const forget = (S,b) => { if (S.brand&&b.brand) (S.brand.gone = S.brand.gone||[]).push({r:b.rating, w:.3+.7*b.known, until:S.t+BRAND_OUT*DAYH}); };
// Clientes y euros al día que le da o le quita la marca; si está fuera, lo que ganaría estando dentro
function brandGain(S,b) { const a = dayModel(S,{...b,brand:1,brandAt:b.brand?b.brandAt:undefined}), z = dayModel(S,{...b,brand:0}); return {want:a.want-z.want, serv:a.serv-z.serv, eur:a.serv*a.each-z.serv*z.each}; }
const frMax = S => room(S,'marca')*2;
function makeBrand(S,n,col) { n = String(n||'').replace(/\s+/g,' ').trim().slice(0,18); if (!brandOn(S)) return {ok:false,msg:'Antes construye tu oficina'}; if (n.length<2) return {ok:false,msg:'Escribe un nombre'}; if (S.brand) { S.brand.n = n; S.brand.col = col; S.dirty = 1; return {ok:true,msg:'Marca cambiada'}; } if (S.cash<BRAND_COST) return {ok:false,msg:'No te llega el dinero'}; money(S,-BRAND_COST,'brandc'); S.week.profit -= BRAND_COST; S.brand = {n, col, fame:BRAND_MID, ad:0, gone:[], day:day(S)}; S.dirty = 1; return {ok:true,msg:`${n} ya es tu marca`}; }
const signIn = (t,k) => Math.round(TYPES[t].setup*.05*k/10)*10+90, signOf = (S,id,t) => signIn(t,SIZES[LOT[id].size].k);
const brandBiz = S => S.biz.filter(b => b.brand), signCost = (S,b) => signIn(b.type,sizeK(S,b));
function wearBrand(S,b) { if (!S.brand) return {ok:false,msg:'Aún no tienes marca'}; if (b.brand) { forget(S,b); b.brand = 0; b.brandOut = S.t+BRAND_OUT*DAYH; S.dirty = 1; return {ok:true,msg:`${name(b)} sale de la marca. La gente aún lo asociará unos días`}; } if (b.brandOut>S.t) return {ok:false,msg:`Acaba de salir: podrá volver en ${Math.ceil((b.brandOut-S.t)/DAYH)} días`}; const c = signCost(S,b); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; pay(S,b,'inv',c); b.brand = 1; b.brandAt = day(S); S.dirty = 1; return {ok:true,msg:`${name(b)} ya luce tu marca`}; }
// Negocio modelo: el mejor que tengas con la marca puesta y cuatro estrellas. Sin él no hay franquicias de ese tipo
const model = (S,t) => S.biz.filter(b => b.type===t && b.brand && b.rating>=3.9 && b.hist.length).sort((a,b) => b.rating-a.rating)[0]||null;
const FR_FEE = [[.03,'3 %'],[.06,'6 %'],[.09,'9 %']], FR_CARE = [['Nada',0],['Visitas',.012],['Formación y visitas',.028]], FR_BASE = {lavanderia:1200, cafeteria:2700, panaderia:2300, peluqueria:3000, restaurante:4400, ropa:3600, supermercado:9000, gimnasio:3400, bar:3900, mecanico:5200, electronica:9500, logistica:5400, hotel:6200, discoteca:7400};
const frSales = f => FR_BASE[f.type]*(.45+f.stars*.16)*f.k*f.pull, frPay = f => frSales(f)*(FR_FEE[f.fee][0]-FR_CARE[f.care][1]), frIncome = S => S.fr.list.reduce((s,f) => s+frPay(f),0);
const frFee = (S,c) => Math.round(TYPES[c.type].setup*(.1+S.brand.fame*.0045)/100)*100+500;
// Publicidad para todos los que llevan la marca, en un solo pago. Con más fama trae más gente; repetir enseguida cansa
const lately = (b,k) => { const h = b.hist.slice(-3); return h.length ? h.reduce((s,x) => s+(x[k]||0),0)/h.length : 0; };
const brandAdCost = (S,id) => { const A = BRAND_ADS[id]; return Math.round((A.base+A.days*A.rate*brandBiz(S).reduce((s,b) => s+Math.max(100,lately(b,'sales')),0)+A.base*.3*S.fr.list.length)/10)*10; };
const brandAdK = (S,id) => BRAND_ADS[id].k*(.7+S.brand.fame*.0075)*(1-.25*Math.min(2,S.brand.tired||0));
// Lo que dejaría al día en cada negocio, contando solo a quien se puede atender y sin prometer más de lo que vende de verdad (si le falta género, por ejemplo)
let adSeen = null;
function brandAdView(S,id) {
  const key = [id,Math.floor(S.t),S.brand.fame|0,(S.brand.tired||0).toFixed(1),...brandBiz(S).map(b => [b.id,b.tier,b.ads.length,b.staff.length,Object.values(b.up).join('')].join('_'))].join(); if (adSeen&&adSeen.S===S&&adSeen.m[key]) return adSeen.m[key]; if (!adSeen||adSeen.S!==S||Object.keys(adSeen.m).length>12) adSeen = {S,m:{}};
  const k = brandAdK(S,id), base = {...S,brand:{...S.brand,ads:[]}}, on = {...S,brand:{...S.brand,ads:[{id,k,end:S.t+DAYH}]}}, L = brandBiz(S).filter(b => !(b.work&&b.work.kind==='reforma')).map(b => { const a = dayModel(base,{...b}), z = dayModel(on,{...b}); const n = lately(b,'n'), f = b.hist.length&&a.serv>0 ? Math.min(1,n/a.serv) : 1; return {b, want:z.want-a.want, serv:z.serv-a.serv, eur:Math.max(0,z.serv*z.each-a.serv*a.each)*f}; });
  return adSeen.m[key] = {k, cost:brandAdCost(S,id), day:brandAdCost(S,id)/BRAND_ADS[id].days, eur:L.reduce((s,x) => s+x.eur,0), n:L.reduce((s,x) => s+x.serv,0), full:L.filter(x => x.want>1&&x.serv<x.want*.4).map(x => x.b)};
}
function brandAd(S,id) {
  const A = BRAND_ADS[id], n = brandBiz(S).length; if (!A||!S.brand) return {ok:false,msg:''}; if (S.lvl<A.lvl) return {ok:false,msg:`Llega con el nivel ${A.lvl}`}; if (!n) return {ok:false,msg:'Antes mete algún negocio en la marca'}; if (brandAds(S).length||S.brand.ad>S.t) return {ok:false,msg:'Ya hay una campaña en marcha'};
  const c = brandAdCost(S,id), k = brandAdK(S,id); if (c>S.cash) return {ok:false,msg:'No te llega el dinero'}; money(S,-c,'brandc'); S.week.profit -= c; S.brand.ads = [{id,k,end:S.t+A.days*DAYH}]; S.brand.tired = (S.brand.tired||0)+1; S.flags.ad = 1; S.dirty = 1;
  return {ok:true,msg:`${A.n}: +${Math.round(k*100)} % de gente en ${n===1?'tu negocio':`tus ${n} negocios`} con la marca`};
}
function frCands(S) { const Q = S.fr; if (!S.brand) return []; if (day(S)>=Q.day+3) { Q.day = day(S); const T = Object.keys(FR_BASE).filter(t => model(S,t)); Q.cand = []; if (T.length) for (let i=0;i<Math.min(3,1+Math.floor(S.brand.fame/22));i++) { const used = [...Q.list,...Q.cand].map(f => f.city), city = pick(CITIES.filter(c => !used.includes(c))); if (!city) break; const sk = clamp(Math.round(1+R()*2+S.brand.fame/40+R()),1,5); Q.cand.push({id:'f'+S.seq++, n:pick(NAMES), look:Math.floor(R()*1e6), city, type:pick(T), skill:sk, honest:R(), k:+(.8+R()*.45).toFixed(2), max:sk>3?1:sk>1?2:1}); } } return Q.cand; }
// Cuanto mejor es quien la pide, menos porcentaje acepta. max: hasta qué porcentaje firma
function grant(S,id,fee) { const c = S.fr.cand.find(x => x.id===id); if (!c) return {ok:false,msg:'Ya no le interesa'}; if (S.fr.list.length>=frMax(S)) return {ok:false,msg:'Sube el departamento de marca para tener más'}; const m = model(S,c.type); if (!m) return {ok:false,msg:'Necesitas un negocio modelo con cuatro estrellas'}; if (fee>c.max+(S.brand.fame>60?1:0)) { S.fr.cand = S.fr.cand.filter(x => x!==c); return {ok:false,msg:`${c.n} no acepta ese porcentaje y se va`}; }
  const f = frFee(S,c); money(S,f,'fr'); S.week.profit += f; S.fr.cand = S.fr.cand.filter(x => x!==c); S.fr.list.push({...c, fee, care:1, pull:+(.6+S.brand.fame/125).toFixed(3), stars:3.4, since:day(S), got:0}); S.flags.fr = 1; gainXp(S,f*.01); return {ok:true,msg:`${c.n} abre en ${c.city} y te paga ${eur(f)} de entrada`}; }
function frStarsGoal(S,f) { const m = model(S,f.type); return clamp(1.55+f.skill*.3+(m?m.rating:3)*.28+[-.35,.15,.55][f.care]-[0,.08,.25][f.fee]-(f.honest<.25&&!f.care?.4:0),1,5); }
function endFr(S,id,own) { const f = S.fr.list.find(x => x.id===id); if (!f) return {ok:false,msg:''}; S.fr.list = S.fr.list.filter(x => x!==f); if (own) { const c = Math.round(TYPES[f.type].setup*.12/50)*50; money(S,-c,'frc'); S.week.profit -= c; return {ok:true,msg:`Rompes el contrato con ${f.n}: ${eur(c)}`}; } return {ok:true,msg:''}; }
function brandDay(S,off) {
  const B = S.brand; if (!B) return 0; let m = 0; B.gone = (B.gone||[]).filter(g => g.until>S.t);
  for (const f of S.fr.list) { f.stars += (frStarsGoal(S,f)-f.stars)*.13+gauss()*.05; f.stars = clamp(f.stars,1,5); f.pull = +(.6+B.fame/125).toFixed(3); const v = frPay(f)*(.9+R()*.2); f.got += v; m += v; }
  // La fama va poco a poco hacia lo que aportan sus negocios. Anunciar una marca mala sirve de poco
  const push_ = Math.max(B.ad>S.t?4.5:0,...(B.ads||[]).filter(a => a.end>S.t-DAYH/2).map(a => BRAND_ADS[a.id].fame)); B.ads = brandAds(S); if (!B.ads.length) B.tired = Math.max(0,(B.tired||0)-.25);
  const goal = brandGoal(S), k = goal>B.fame ? .09*(1+.08*room(S,'marca')) : .12, was = B.fame; B.fame = clamp(B.fame+(goal-B.fame)*k+(push_?(goal<BRAND_MID?1:push_)*(1-B.fame/100):0),0,100);
  if (B.fame<was-.8&&!(B.told>day(S)-4)) { const x = brandParts(S).filter(x => x.b).sort((a,b) => a.pts-b.pts)[0]; if (x&&x.pts<-2) { B.told = day(S); say(`${name(x.b)} está dañando tu marca`,'bad'); } }
  money(S,m,m<0?'frc':'fr'); S.week.profit += m; S.stats.earned += Math.max(0,m); if (m>0) gainXp(S,m*.01);
  for (const f of [...S.fr.list]) if (f.stars<2) { endFr(S,f.id); B.fame = Math.max(0,B.fame-6); say(`Cierra tu franquicia de ${f.city}: tenía muy mala fama`,'bad'); }
  if (!off && S.fr.list.length && S.inbox.length<5 && R()<.2+S.fr.list.length*.02) { const L = S.fr.list.filter(f => !S.inbox.some(e => e.fr===f.id)); if (L.length) { const f = pick(L), id = f.honest<.35 && R()<.5 ? 'frtrampa' : f.stars>4 && S.fr.list.length<frMax(S) && R()<.5 ? 'frotra' : pick(['frayuda','frobra']); push(S,id,null,{fr:f.id, n:f.n, city:f.city, c:Math.round((300+TYPES[f.type].setup*.05)/50)*50}); } }
  return m;
}
const frOf = (S,e) => S.fr.list.find(f => f.id===e.fr), frDo = f => (S,b,e) => { const x = frOf(S,e); return x ? f(S,x,e) : 'Esa franquicia ya no existe'; }, fame = (S,v) => { if (S.brand) S.brand.fame = clamp(S.brand.fame+v,0,100); };
Object.assign(EV, {
  frayuda:{brand:1, t:e => `${e.n} necesita ayuda en ${e.city}`, x:() => 'Las ventas no arrancan y no sabe por qué. Te pide que mandes a alguien de tu equipo.',
    o:[[e => `Mandar a tu mejor gente: ${eur(e.c)}`,'La franquicia mejora bastante',frDo((S,f,e) => { gain(S,-e.c,'frc'); f.stars = clamp(f.stars+.5,1,5); f.k = Math.min(1.4,f.k+.05); return `${f.n} ha aprendido mucho`; })],[() => 'Una llamada y consejos','A veces basta',frDo((S,f) => { if (R()<.45) { f.stars = clamp(f.stars+.25,1,5); return 'Ha sabido aplicar tus consejos'; } return 'No ha servido de mucho'; })],[() => 'Que se apañe','Bajará su valoración',frDo((S,f) => { f.stars = clamp(f.stars-.3,1,5); return 'Se siente algo solo'; })]], best:0, bad:2},
  frtrampa:{brand:1, t:e => `Quejas sobre ${e.city}`, x:e => `Varios clientes dicen que ${e.n} usa género barato y no sigue tu receta. Lleva tu nombre en la puerta.`,
    o:[[e => `Inspección sorpresa: ${eur(e.c*.5)}`,'Lo corrige, y no lo repetirá en un tiempo',frDo((S,f,e) => { gain(S,-e.c*.5,'frc'); f.honest = Math.min(1,f.honest+.4); f.stars = clamp(f.stars+.2,1,5); return `${f.n} pide perdón y rectifica`; })],[() => 'Romper el contrato','Pierdes sus pagos, pero tu marca queda limpia',frDo((S,f) => { endFr(S,f.id); fame(S,2); return `Ya no hay local en ${f.city}`; })],[() => 'Mirar a otro lado','Baja la fama de tu marca',frDo((S,f) => { f.stars = clamp(f.stars-.4,1,5); fame(S,-5); return 'La gente lo comenta'; })]], best:0, bad:2},
  frobra:{brand:1, t:e => `${e.n} quiere reformar`, x:e => `En ${e.city} se les queda pequeño. Te propone pagar la obra a medias.`,
    o:[[e => `Poner ${eur(e.c*2)}`,'Venderá un 20 % más para siempre',frDo((S,f,e) => { gain(S,-e.c*2,'frc'); f.k = Math.min(1.7,f.k*1.2); return `${f.city} crece, y tu parte también`; })],[() => 'Que la pague entera','La mitad de las veces la hace igual',frDo((S,f) => { if (R()<.5) { f.k = Math.min(1.7,f.k*1.12); return 'Se anima y la paga'; } f.stars = clamp(f.stars-.15,1,5); return 'Lo deja para otro año'; })],[() => 'Mejor no','Todo sigue igual',() => 'Queda como está']], best:0, bad:2},
  frotra:{brand:1, t:e => `${e.n} quiere abrir otro local`, x:e => `Le va tan bien en ${e.city} que te pide un segundo local en una ciudad cercana.`,
    o:[[() => 'Adelante','Otra franquicia con la misma persona',frDo((S,f) => { if (S.fr.list.length>=frMax(S)) return 'No te caben más franquicias'; const used = S.fr.list.map(x => x.city), city = pick(CITIES.filter(c => !used.includes(c))); if (!city) return 'No quedan ciudades libres'; const m = frFee(S,f); gain(S,m,'fr'); S.fr.list.push({...f, id:'f'+S.seq++, city, k:f.k*.92, stars:3.5, since:day(S), got:0}); return `Abre en ${city} y te paga ${eur(m)}`; })],[() => 'Mejor que cuide el que tiene','Se centra en su local y mejora',frDo((S,f) => { f.stars = clamp(f.stars+.2,1,5); return 'Le parece bien'; })]], best:0, bad:1},
});
const loyal = (b,e,x) => { const w = who(b,e); return w ? clamp((w.mood-22)/75+x+(w.trait==='fiel'?.35:0),.05,.98) : 1; }, stay = (b,e,x) => `${Math.round(loyal(b,e,x)*100)} % de que se quede`;
function leave(S,b,e,x) { const w = who(b,e); if (!w) return ''; if (R()<loyal(b,e,x)) { w.mood = Math.min(100,w.mood+5); return `${e.n} prefiere seguir contigo`; } fire(S,b,w.id,true); return `${e.n} se va con ${RN(e)}`; }
function grab(S,e,m) { const o = S.lots[e.lot]; if (!o.npc || !o.npc.riv) return 'Ya no está en venta'; if (S.cash<m) return 'No te llega el dinero'; money(S,-m,'prop'); S.week.profit -= m; o.rent = Math.round(rentOf(S,e.lot)*priceK(S)); o.own = 'rent'; o.review = day(S)+15; S.flags.lot = 1; S.riv.beat++; S.riv.next = day(S)+9; takeOver(S,e.lot); return `${LOT[e.lot].n} ahora es tuyo`; }

function eventTick(S,off) {
  for (const e of [...S.inbox]) if (e.end<=S.t) { const b = biz(S,e.biz), m = b&&b.mgr, D = EV[e.id]; const i = m ? e.rec||0 : pickOf(D.bad,S,b,e); const r = answer(S,mailId(e),i); if (r.msg) say((m?`Gerente de ${name(b)}: `:'')+r.msg, m?'':'bad'); }
  if (isNight(S)) return;                          // de noche nadie llama
  if (!off && S.t%2===0 && story(S)) return;
  if (S.t<S.gapEv || S.inbox.length>=(off?3:5)) return;
  if (S.stats.days<1) return; S.gapEv = S.t+7+R()*11/Math.sqrt(Math.max(1,S.biz.length)); if (S.farm&&S.start==='granja'&&!S.farm.boss&&R()<(S.biz.length?.3:1)) return country(S);
  for (const l of LOTS) { const o = S.lots[l.id]; if (o.tenant && o.tenant.late>=2) return push(S,'impago',null,{lot:l.id,n:o.tenant.n}); }
  if (S.lvl>2 && R()<.07 && !S.supply) { const c = pick([['cafe','el café'],['harina','la harina'],['carne','la carne'],['salchicha','la carne de salchicha'],['detergente','el detergente']]), k = 1.25+R()*.35; if (S.biz.some(b => c[0] in b.stock)) { S.supply = {item:c[0],k,end:S.t+3*DAYH}; return push(S,'trigo',null,{n:c[1],k}); } }
  const ok = S.biz.filter(b => !stopped(S,b)); if (!ok.length) return; const b = pick(ok), l = Object.entries(EV).filter(([k,D]) => D.when && !D.f && (!off||!D.rival) && D.when(S,b) && (!D.ok2||D.ok2(b)) && !S.inbox.some(e => e.id===k&&e.biz===b.id)), W = ([k,D]) => D.w*(S.lastEv.includes(k)?.25:1), sum = l.reduce((s,x) => s+W(x),0); let r = R()*sum; for (const [k,D] of l) if ((r -= W([k,D]))<=0) { const d = D.make(S,b); if (D.ok && !D.ok(d)) return; return push(S,k,b,d); }
}
// Algo que pasa en la finca. Con capataz no llega nada de esto
function country(S) { const L = Object.keys(EV).filter(k => EV[k].f&&(!EV[k].when||EV[k].when(S))&&!S.lastEv.slice(-2).includes(k)&&!S.inbox.some(e => e.id===k)); if (L.length) { const k = pick(L); push(S,k,null,EV[k].make(S)); } }
// mid es el número del aviso. No puede llamarse k: varios avisos guardan ahí su género o su precio y lo pisaban, y entonces el botón no encontraba el aviso
const mailId = e => String(e.mid||e.k);
function push(S,id,b,d) { S.inbox.push({mid:'m'+S.seq++, id, biz:b?b.id:null, ...d, end:S.t+(b&&b.mgr?7:d&&d.tale?20:12), from:S.t}); const e = S.inbox[S.inbox.length-1], n = EV[id].o.length; S.lastEv = [...S.lastEv.slice(-3),id];
  // Lo que haría el gerente: acierta según su talento
  if (b&&b.mgr) { e.rec = pickOf(EV[id].best,S,b,e); if (R()>.42+b.mgr.skill*.115) e.rec = Math.floor(R()*n); }
  if (!b||!b.mgr) say(EV[id].t(S.inbox[S.inbox.length-1],b),'mail'); }
function view(S,e) { const D = EV[e.id], b = biz(S,e.biz), f = v => typeof v==='function' ? v(e,b) : v; return {who:D.p, face:TALE_FACE[D.p], riv:e.riv, brand:D.brand&&S.brand, title:D.t(e,b), text:D.x(e,b,S), opts:D.o.map(o => ({t:f(o[0]), s:typeof o[1]==='function' ? o[1](e,b,S) : o[1]})), rec:e.rec, best:pickOf(D.best,S,b,e), mgr:b&&b.mgr, left:e.end-S.t, biz:b, info:D.o.length<2}; }
function answer(S,k,i) { const e = S.inbox.find(x => mailId(x)===String(k)); if (!e) return {ok:false,msg:''}; const b = biz(S,e.biz); S.inbox = S.inbox.filter(x => x!==e); if ((e.biz && !b)||(EV[e.id].f&&!S.farm)) return {ok:false,msg:''}; S.flags.mail = 1; const O = EV[e.id].o[i]; if (O[3]) return {ok:true,msg:farm.errand(S,O[3][1],O[3][0],{...e,i})}; const msg = O[2](S,b,e); if (b) b.rating = clamp(b.rating,1,5); return {ok:true,msg}; }

// ---------- Parte del día ----------
function makeReport(S,net,sal,xp) {
  const f = net<0&&S.cash>0 ? S.cash/-net : 0;
  S.report = {xp, end:f&&f<5?Math.max(1,Math.floor(f)):0, day:day(S), net:Math.round(net), sal, seen:0, sales:Math.round(S.biz.reduce((s,b) => s+b.prev.sales,0)), inv:Math.round(S.biz.reduce((s,b) => s+(b.prev.inv||0),0)), rows:S.biz.filter(b => !(b.work&&b.work.kind==='reforma')).map(b => { const t = b.prev, all = Math.max(1,t.n+t.lost); let k = 'ok', x = 'Sin problemas', go = 'resumen', w = 0;
    const put = (v,key,text,to) => { if (v>w) { w = v; k = key; x = text; go = to; } };
    if (t.dry/all>.06) put(t.dry/all*1.3,'stock',`${Math.round(t.dry)} clientes se fueron por falta de género`,'stock');
    if (t.busy/all>.15) put(t.busy/all,'cap',`${Math.round(t.busy)} clientes no cabían o no quisieron esperar`,TYPES[b.type].machine||b.staff.length>=slots(S,b)?'mejoras':'equipo');
    if (b.clean<45) put(.3+(45-b.clean)/60,'clean','Acabó el día sucio','resumen');
    if (b.parts&&b.parts.precio<.42) put(.35,'price','Se vio caro para su calidad','resumen');
    if (b.wasteY>40&&b.type==='panaderia') put(.2,'waste',`Se tiró género por ${eur(b.wasteY)}`,'stock');
    if (t.net<0&&!w) put(.25,'loss','Gastó más de lo que vendió','resumen');
    if (!w&&t.n+t.lost>0&&canServe(S,b)&&t.lost<t.n*.03&&b.rating<3.3) put(.15,'low','Le faltan clientes: mejora su valoración','resumen');
    const e = S.books.cur.b[b.id]; return {id:b.id, net:Math.round(e?sums(e.m).net:0), k, x, go, w}; }).sort((a,b) => b.w-a.w)};
}

// ---------- PROVISIONAL: qué te separa del 100 ----------
// Lista para probar el juego, en Cuentas, Ayuda. Se quita en la versión final: este bloque, S.marks en closeDay, tipsBox y A.tip en main.js y .tip en style.css
// Dos clases de cosas: puntos que restó la nota de ayer (cuadran con ella) y euros al día que se dejan de ganar
const FIX = {
  cerrado:(S,b,m) => stopped(S,b) ? ['No ha abierto','Está cerrado o en obras. Volverá a contar cuando abra.','resumen'] : m.dry>=1 ? [`No atendió a nadie: ${m.dry} se fueron por falta de género`,'Rellena ahora y pon a alguien que reponga, para que no se quede vacío.','stock'] : [`No atendió a nadie`,b.staff.length?'Mira en Resumen qué lo tiene parado.':'No tiene a nadie trabajando.',b.staff.length?'resumen':'equipo'],
  estrellas:(S,b) => { const t = `Tiene ${b.rating.toFixed(1).replace('.',',')} estrellas y el máximo se da con 4,2`; if (b.goal>=4.2) return [t,'Ya va subiendo sola. No cambies nada y dale unos días.','resumen']; const p = b.parts; if (!p) return [t,'Atiende bien unos días y subirá.','resumen'];
    const w = {calidad:.32*(1-p.calidad), espera:.2*.4*(1-p.espera), limpieza:.19*(1-p.limpieza), precio:.19*(1-p.precio), surtido:.1*(1-p.surtido)}, k = Object.keys(w).sort((x,y) => w[y]-w[x])[0], U = TYPES[b.type].up;
    const F = {calidad:b.sup<1?['compras género barato: pasa a Normal','stock']:b.up.cal<5?[`la calidad. Sube la mejora «${U.cal[0]}»`,'mejoras']:['la calidad. Contrata a gente con más esmero o compra género selecto','equipo'], espera:['la rapidez. Hace falta más gente o más sitio','equipo'], limpieza:['la limpieza. Pon a alguien que limpie o limpia tú','equipo'], precio:b.tier>0?['el precio, alto para la calidad que das. Baja un nivel o mejora la calidad','resumen']:['la calidad no llega ni para el precio más bajo','mejoras'], surtido:['que falta género','stock']}[k]; return [t,`Lo que más la frena: ${F[0]}.`,F[1]]; },
  colas:(S,b,m) => { const c = check(S,b), q = c&&c.P.find(p => p.id==='cola'); return [`${m.busy} de ${m.all} clientes se fueron por la cola`,q?q.s:'Con el equipo de ahora ya debería bastar. Si mañana sigue, contrata a alguien más.',q?q.go:'equipo']; },
  género:(S,b,m) => [`${m.dry} de ${m.all} clientes se fueron por falta de género`,b.type==='panaderia'?'Sube la hornada y comprueba que no falte harina.':refills(b)||b.mgr?'Pasa el relleno a 2 o 3 días, o mejora el almacén si no cabe.':'Nadie repone. Rellena antes de abrir o pon a alguien que lo haga.','stock'],
  limpieza:(S,b) => [`Cerró con la limpieza al ${Math.round(b.clean)} %`,`Con 75 % o más no resta nada. ${crew(b,'limpiar').length?'Quien limpia no da abasto: límpialo tú un rato o suma a alguien.':'Pon a alguien que limpie, o límpialo tú a media tarde.'}`,'equipo'],
  siembra:(S,F) => { const e = farm.at(F,'campo'); return ['Tierras vacías o cosecha sin recoger',!e?S.lvl<need(S,'gente')?`Recoge y vuelve a sembrar en cuanto un huerto esté listo. Con el nivel ${need(S,'gente')} podrás contratar a alguien que lo haga.`:'Contrata a alguien para las tierras: recoge y vuelve a sembrar solo.':!F.up.tractor&&S.lvl>=need(S,'maquinas')?`${e.n} no llega a todo. Con el tractor tarda la mitad.`:!F.up.riego&&S.lvl>=need(S,'maquinas')?`${e.n} no llega a todo. Con el riego por goteo se ahorra regar.`:!F.boss?`Comprueba que cada huerto tenga elegido qué sembrar después.`:'Hay más tierra de la que da tiempo a trabajar.',!e?S.lvl<need(S,'gente')?'campos':'gente':F.up.tractor&&F.up.riego?'campos':'obras']; },
  riego:(S,F) => ['Huertos que se quedaron sin agua',farm.at(F,'campo')?'El riego por goteo lo resuelve del todo.':'Riega antes de que se sequen. Más adelante, alguien en las tierras o el riego por goteo lo hacen solos.',farm.at(F,'campo')?'obras':'campos'],
  puesto:(S,F) => ['El puesto de la entrada estuvo vacío',Object.values(F.keep).some(Boolean)?'Tienes cosas marcadas para no venderlas ahí. Marca alguna más.':'Guarda siempre algo que vender de 9 a 20: huevos, leche o verdura.','puesto'],
  animales:(S,F) => ['Animales desatendidos',`Faltó pienso, o los huevos${F.cows?' o la leche':''} llegaron al tope. ${farm.at(F,'animales')?F.feedOk?'Comprueba que no falte dinero para pienso.':'Activa que el pienso se compre solo.':S.lvl<need(S,'gente')?'Recoge y echa pienso cada día.':'Alguien en Animales lo hace solo.'}`,farm.at(F,'animales')||S.lvl<need(S,'gente')?'animales':'gente'],
};
let tipsAt = null;
function tips(S) {
  const key = [S.t.toFixed(1),day(S),Math.round(S.cash/50),S.biz.length,S.seq,S.biz.map(b => b.tier+''+b.sup+b.staff.length+Object.values(b.up)).join()].join(); if (tipsAt&&tipsAt.S===S&&tipsAt.key===key) return tipsAt.v;
  const M = S.marks, L = [], E = [], seen = {}, n = M?M.L.length:0;
  if (M) for (const m of M.L) for (const k in m.miss) { const pts = m.miss[k]/n, o = m.id==='farm'?S.farm:biz(S,m.id); if (pts<.05||!o) continue; const [t,s,go] = FIX[k](S,o,m); seen[m.id+k] = 1; if (k==='cerrado') seen[m.id+'género'] = seen[m.id+'colas'] = 1; L.push({pts, id:m.id, k, t, s, go}); }
  L.sort((a,b) => b.pts-a.pts);
  const eur$ = (id,v,t,s,go,c) => { if (v>=8&&isFinite(v)) E.push({eur:v, id, t, s, go, cost:c||0}); }, pays = (c,g) => `Cuesta ${eur(c)} y se paga en ${c/g<1.5?'un día':`unos ${Math.round(c/g)} días`}.`, SAME = {cola:'colas', genero:'género', estrellas:'estrellas'};
  for (const b of S.biz) { const c = check(S,b); if (!c) continue; for (const p of c.P) if (!p.soft&&!(SAME[p.id]&&seen[b.id+SAME[p.id]])) eur$(b.id,p.loss,p.t,p.s,p.go);
    // La mejora que más renta, si hay dinero
    if (!b.work&&upUsed(b)<UPTOP) { let best = null; for (const k of ['cap','amb','alm','cal']) { if (b.up[k]>=5) continue; const x = upCost(S,b,k), g = dayModel(S,{...b,up:{...b.up,[k]:b.up[k]+1}}).net-c.d.net; if (x<=S.cash&&g>8&&x/g<25&&(!best||g/x>best.g/best.x)) best = {k,x,g}; } if (best) eur$(b.id,best.g,`Te compensa la mejora «${TYPES[b.type].up[best.k][0]}»`,pays(best.x,best.g),'mejoras',best.x); } }
  const F = S.farm; if (F) {
    const H = farm.cap(S,'gallinero')-F.hens, C = farm.cap(S,'establo')-F.cows, hg = .5*GOODS.huevos.p-.8*FEEDP, cg = MILK*GOODS.leche.p*.9-COWEAT*FEEDP, h = Math.min(H,Math.floor(S.cash/HEN)), c = Math.min(C,Math.floor(S.cash/COW));
    if (h>=10) eur$('farm',h*hg,`Caben ${H} gallinas más`,pays(h*HEN,h*hg),'animales',h*HEN); if (c>=1) eur$('farm',c*cg,`${C>1?`Caben ${C} vacas`:'Cabe una vaca'} más en el establo`,pays(c*COW,c*cg),'animales',c*COW);
    if (S.lvl>=need(S,'gente')&&S.cash>400) for (const p of ['campo','puesto']) if (!farm.at(F,p)&&Object.keys(F.plots).length) { const [t,s,v] = p==='campo'?['Nadie lleva las tierras','Mientras lo haces tú, se quedan horas sin sembrar ni recoger.',POSTS.campo.pay*.8]:['Nadie cobra en el puesto','Si no llegas a tocar la moneda, se pierde la mitad de esa venta.',farm.standFlow(S,3)*11*3*.25]; eur$('farm',v,t,s,'gente'); }
    if (S.lvl>=need(S,'maquinas')&&!F.up.tractor&&!F.work&&S.cash>=farm.buildCost(S,'tractor')) { const g = Math.max(20,Object.values(F.plots).reduce((s,P) => s+(P.k||1),0)*45), x = farm.buildCost(S,'tractor'); eur$('farm',g,'Te falta el tractor',`Un 20 % más de cosecha en la mitad de horas. ${pays(x,g)}`,'obras',x); }
  }
  E.sort((a,b) => b.eur-a.eur); const picks = [], used = {}; for (const e of E) { const u = used[e.id] = (used[e.id]||0)+1; if (u<=2) picks.push(e); }
  // Hasta 5: primero lo que resta nota, y siempre sitio para dos de dinero si las hay
  const a = L.filter(x => x.pts>=1).slice(0,Math.max(3,5-picks.length)), list = [...a,...picks.slice(0,5-a.length)], v = M ? M.L.reduce((s,m) => s+m.v,0)/n : null;
  const out = {day:M?M.day:0, v, rest:L.filter(x => !a.includes(x)).reduce((s,x) => s+x.pts,0), lost:v===null?0:100-v, list, L, E, rows:M?M.L.filter(m => m.id==='farm'?S.farm:biz(S,m.id)).map(m => ({id:m.id, v:m.v})):[]}; tipsAt = {S,key,v:out}; return out;
}
// ---------- Diagnóstico: un día normal del negocio tal como está ahora ----------
// Con las mismas fórmulas del juego, hora a hora y sin sorpresas de tiempo: sirve para saber qué falla antes de que se note en la caja
// Lo que solo se llena dos días a la semana se mira por la media de la semana, no por el día de hoy
function dayModel(S,b) {
  if (TYPES[b.type].wk&&b.wkd===undefined) { const a = dayModel(S,{...b,wkd:0}), z = dayModel(S,{...b,wkd:1}), k = 2/SEASON_D; for (const i in z) if (typeof z[i]==='number') z[i] = a[i]*(1-k)+z[i]*k; for (const i in z.lim) z.lim[i] *= k; return z; }
  const T = TYPES[b.type], o = {hrs:[], pass:0, want:0, cap:0, serv:0, lim:{}}; let v = 0, g = 0;
  for (let i=0;i<OPENH;i++) { if (!T.hours[i]) { o.hrs.push(null); continue; }
    const c = b.plan ? {...b, spot:b.plan[i<6?0:i<12?1:2]} : b, w = demand(S,c,H0+i,'nubes'), [m,k] = limits(S,c,H0+i), s = Math.min(w,m); o.hrs.push([w,m,s]); o.pass += flow$(S,c,place(c),H0+i); o.want += w; o.cap += m; o.serv += s; if (w>m*1.05) o.lim[k] = (o.lim[k]||0)+w-m; }
  const att = crew(b,'atender').length+temps(S,b); for (const [,p] of menu(b)) { if (p.staff&&!att) continue; const n = p.w*spendK(b); v += n*price(b,p); for (const i in p.use) g += n*p.use[i]*itemCost(S,b,i); }
  o.ticket = v; o.each = v*(1-(b.lot?BILLS:0))-g;                      // lo que deja cada cliente, sin contar gastos fijos
  o.staff = b.staff.reduce((s,e) => s+e.pay,0)*payK(S); o.mgr = b.mgr ? b.mgr.pay*payK(S) : 0; o.rent = b.lot&&S.lots[b.lot].own==='rent' ? S.lots[b.lot].rent : 0; o.fix = modeCost(b)+o.serv*v*theft(b);
  o.ads = b.ads.filter(a => a.end>S.t&&ADS[a.id]&&!ADS[a.id].party).reduce((s,a) => s+adCost(S,b,a.id)/ADS[a.id].days,0);
  o.fixed = o.staff+o.mgr+o.rent+o.fix+o.ads; o.fee = feeDay(b); o.net = o.serv*o.each+o.fee*(1-BILLS)-o.fixed; o.sales = o.serv*v+o.fee; return o;
}
// ---------- Vista previa de un negocio ----------
// Se monta uno de mentira, con un equipo normal, en un local concreto o en el que mejor le vaya de los que hay libres
const TEAM = {perritos:['atender','atender'], lavanderia:['limpiar'], cafeteria:['atender','atender','limpiar'], panaderia:['cocina','atender'], peluqueria:['atender','atender'], restaurante:['cocina','atender','atender','limpiar'], ropa:['atender','atender'], supermercado:['atender','atender','atender','almacen'], gimnasio:['atender','limpiar'], bar:['atender','atender','limpiar'], mecanico:['atender','atender'], electronica:['atender','atender'], logistica:['atender','atender','limpiar'], hotel:['atender','limpiar','limpiar'], discoteca:['atender','atender','atender','limpiar']};
function preview(S,type,id) {
  const T = TYPES[type], mob = type==='perritos', X = {...S,biz:S.biz.slice(),seq:1e6,jobs:{...S.jobs,on:[]}}, team = TEAM[type].map((role,i) => ({id:'v'+i,role,spd:2.5,care:3,mood:75,trait:'normal',pay:wage(2.5,3,T,role)})), day_ = b => { const o = dayModel(X,b); return o; };
  const run = l => { X.lots = l ? {...S.lots,[l.id]:{...S.lots[l.id],npc:null,own:S.lots[l.id].own||'rent',rent:S.lots[l.id].rent||Math.round(rentOf(S,l.id))}} : S.lots; X.biz = S.biz.filter(b => mob ? b.type!==type : b.lot!==l.id); const b = open(X,type,mob?{spot:'plaza'}:{lot:l.id}); if (mob) b.plan = ['campus','plaza','playa'].map(k => spots(S).some(s => s.id===k)?k:'plaza'); b.staff = team; b.rating = 3.6; b.clean = 85; for (const k in b.stock) b.stock[k] = 50; if (type==='panaderia') b.baked = {pan:99,bollo:99,tarta:99};
    b.known = 1; if (type==='gimnasio') { b.members = 60; for (let i=0;i<12;i++) b.members = (b.members+Math.min(400,joinDay(X,b)/Math.max(.02,leaveK(X,b))))/2; } const full = day_(b); b.known = mob ? .3 : .24; b.rating = 3.1; if (type==='gimnasio') b.members = 70*sizeK(X,b); const start = day_(b); return {l, b, full, start}; };
  let best = null; const size_ = ['supermercado','gimnasio','logistica','hotel','discoteca'].includes(type) ? 'ML' : 'SM'; if (mob) best = run(null); else if (id) best = run(LOT[id]); else { const L = LOTS.filter(l => !l.home&&lotOn(S,l)&&!S.lots[l.id].npc&&!S.lots[l.id].tenant&&!at(S,l.id)&&!S.lots[l.id].ruin&&size_.includes(l.size)), A = L.length ? L : LOTS.filter(l => !l.home&&lotOn(S,l)); const R_ = A.map(run).sort((a,b) => b.full.net-a.full.net); best = R_[Math.floor(R_.length*.25)]; }
  const l = best.l, c = l ? openCost(S,l.id,type) : {equip:TRUCK.c, lic:TRUCK.lic, refo:0, stock:60}, mine = l&&S.lots[l.id].own, dep = !l||mine ? 0 : deposit(S,l.id), pay_ = team.reduce((s,e) => s+e.pay,0), r10 = v => Math.round(v/10)*10;
  return {type, lot:l, team, pay:pay_, cost:c, dep, total:(l?c.total:c.equip+c.lic)+dep+c.stock, rent:best.full.rent, start:r10(best.start.net), full:r10(best.full.net), clients:Math.round(best.full.serv), first:Math.round(best.start.serv), ticket:best.full.ticket, members:type==='gimnasio'?Math.round(best.b.members):0, uses:USES[type]?[...new Set(Object.values(USES[type]).flat().map(u => u[0]))]:[]};
}
const checks = new WeakMap();
function check(S,b) {
  const key = [Math.floor(S.t*2),b.tier,b.mode,b.sup,b.style,b.brand&&S.brand?S.brand.fame|0:-1,b.brand?brandAds(S).map(a => a.id).join():'',b.rating.toFixed(1),b.broken,Object.values(b.up),b.plan,b.ads.length,temps(S,b),S.me===b.id&&!tied(S),b.mgr&&b.mgr.id,Math.round((b.members||0)/8),b.staff.map(e => e.id+e.role+e.pay+(e.away||''))].join(), was = checks.get(b); if (was&&was.key===key) return was.v;
  const v = examine(S,b); checks.set(b,{key,v}); return v;
}
const LOAD_OK = .15, LOAD_BAD = .35;                               // parte de la clientela que se pierde: naranja y rojo
function examine(S,b) {
  if (stopped(S,b)==='obra') return null;
  const T = TYPES[b.type], d = dayModel(S,b), P = [], days = day(S)-b.since, isNew = days<4, q = quality(S,b), pr = b.prev, k = Math.max(0,d.each), full = d.want>0 ? 1-d.serv/d.want : 0;
  const add = (id,loss,t,s,go) => { if (loss>8) P.push({id,loss,t,s,go}); };
  // 1. Cola
  const lim = Object.entries(d.lim).sort((x,y) => y[1]-x[1])[0], hot = d.hrs.map((x,i) => x&&x[0]>x[1]*1.12?H0+i:0).filter(Boolean), out_ = wayOut(S,b);
  if (full>.04) add('cola',(d.want-d.serv)*k,Math.round(d.want-d.serv)<2?'Se va 1 cliente al día por la cola':`Se van ${Math.round(d.want-d.serv)} clientes al día por la cola`,`Pasa sobre todo ${span(hot)}. ${{gente:'Falta gente atendiendo.',cocina:'La cocina va más lenta que la sala.',sitio:'No falta gente: falta sitio. '+out_.s,maquinas:'Las máquinas van llenas. '+out_.s,camas:'No da tiempo a preparar todas las habitaciones: hace falta más gente limpiando.'}[lim?lim[0]:'gente']}`,lim&&(lim[0]==='sitio'||lim[0]==='maquinas')?out_.go||'resumen':'equipo');
  // 2. Género: lo que pasó ayer
  if (pr&&pr.dry>1) { const ov = b.type==='panaderia'&&bakeUse(b)>oven(S,b)*1.04; add('genero',pr.dry*k,ov?`El pan se acabó antes de tiempo: ${Math.round(pr.dry)} se fueron sin él`:`Ayer se fueron ${Math.round(pr.dry)} por falta de género`,ov?`El horno da para el ${Math.round(oven(S,b)/bakeUse(b)*100)} % de la hornada. Hace falta más gente en el obrador o mejorar el horno.`:b.type==='panaderia'&&!b.mgr&&!b.auto?'Sube la hornada, y comprueba que quede harina.':`Rellena para más días${refills(b)?'':', o cubre el puesto de quien repone'}.`,ov?'equipo':'stock'); }
  // 3. Lo que frena la entrada, comparado con un negocio bien llevado
  const alt = f => Math.max(0,dayModel(S,{...b,...f}).serv-d.serv)*k, ent = {conocida:b.known, estrellas:(.1+.3*b.rating)/1.45};
  if (b.known<.7) P.push({id:'conocida', loss:alt({known:.9}), soft:1, t:`Solo te conoce el ${Math.round(b.known*100)} % del barrio`, s:isNew?'Es normal al empezar: crece cada día si atiendes bien.':'Crece con buenas estrellas, y antes con publicidad.', go:'publi'});
  if (b.rating<3.8) add('estrellas',alt({rating:4.3}),`Con ${b.rating.toFixed(1).replace('.',',')} estrellas entra menos gente`,'Mira en Resumen qué parte de la valoración está más baja.','resumen');
  let dear = null; for (const t of [b.tier-1,b.tier+1]) if (TIERS[t]) { const x = dayModel(S,{...b,tier:t}), g = x.net-d.net, gap = q-TIERS[t].q; if (gap>-6&&g>(dear?dear.g:0)) dear = {g,t}; }
  if (dear&&dear.g>d.sales*.08) add('precio',dear.g,dear.t<b.tier?'El precio echa a gente':'Podrías cobrar más',dear.t<b.tier?'Con un nivel menos vendrían bastantes más.':'Tu calidad aguanta un nivel de precios más alto.','resumen');
  if (b.brand&&brandEff(S)<-.01) add('marca',Math.max(9,-brandGain(S,b).eur),`Tu marca le quita un ${Math.round(-brandEff(S)*100)} % de clientes`,'Tiene mala fama por los negocios flojos que la llevan.','local');
  if (b.type==='gimnasio'&&crowdK(S,b)>.9) add('lleno',b.members*.3*(crowdK(S,b)-.88)*price(b,T.products.cuota)*12,'En la hora punta no cabe nadie más',`Por eso se dan de baja unos ${Math.max(1,Math.round(b.members*.3*(crowdK(S,b)-.88)))} socios al día. ${out_.s}`,out_.go||'resumen');
  if (b.type==='supermercado'&&!b.mgr&&!crew(b,'almacen').length) add('reponer',Math.max(40,(Math.min(d.want,d.serv/.65)-d.serv)*k),'Nadie repone las estanterías','Sin alguien reponiendo atendéis a un 35 % menos de gente.','equipo');
  if (T.noise&&(b.noise||0)>.6&&b.mode) add('ruido',Math.max(40,d.sales*.12),'Los vecinos se quejan del ruido',`Quedan unos ${Math.max(1,Math.ceil((1-b.noise)/Math.max(.01,noiseDay(S,b))))} días para que os cierren uno. Baja la música una temporada o insonoriza en Mejoras.`,'resumen');
  if (T.theft&&b.mode<2) { const x = dayModel(S,{...b,mode:b.mode+1}), g = x.net-d.net; if (g>10) add('robos',g,`Os roban unos ${eur(d.sales*theft(b))} al día`,'Con más seguridad perderías menos de lo que cuesta.','resumen'); }
  if (b.type==='ropa'&&b.stock.viejo>6) add('restos',b.stock.viejo*2.2,`${Math.round(b.stock.viejo)} prendas pasadas de moda`,'Ocupan sitio y solo se venden en rebajas.','resumen');
  // 4. Lo que sobra
  const att = crew(b,'atender'), ck = cooks(b), aux = b.staff.filter(e => e.role==='limpiar'||e.role==='almacen'), use = {}; let idle = 0;
  use.serv = d.cap>0 ? d.serv/d.cap : 0;
  if (!T.machine&&!T.wk&&att.length>(b.lot?1:2)) { const e = [...att].sort((x,y) => y.pay-x.pay)[0], c = {...b,staff:b.staff.filter(x => x!==e)}, x = dayModel(S,c), g = x.net-d.net; if (g>12) { idle = g; add('sobra',g,'Te sobra alguien atendiendo',`El equipo está ocupado el ${Math.round(use.serv*100)} % del día. Con uno menos ganarías más.`,'equipo'); } }
  if (T.machine&&att.length) { const x = dayModel(S,{...b,staff:b.staff.filter(e => e.role!=='atender')}), g = x.net-d.net; if (g>12) { idle = g; add('sobra',g,'Quien atiende no se paga solo','Los encargos que saca dejan menos que su sueldo.','equipo'); } }
  if (aux.length&&!T.rooms) {
    const cl = crew(b,'limpiar'), dirt = (d.serv*T.dirt*.2/sizeK(S,b)+.25*d.hrs.filter(Boolean).length)*(1-.07*b.up.amb), m = b.mgr ? (1.6+b.mgr.skill*.7)*OPENH : 0, can = cl.reduce((s,e) => s+force(e,14)*(2+e.care),0)/Math.sqrt(sizeK(S,b))*OPENH; use.aux = cl.length ? Math.min(1,Math.max(0,dirt)/Math.max(1,can)) : null;
    if (b.mgr&&m>dirt) {
      const c = aux.reduce((s,e) => s+e.pay,0), many = aux.length>1, who = aux.map(e => `${jobN(b,e.role)} (${e.n.split(' ')[0]})`).join(' y '), need_ = (m/(1-.07*b.up.amb)-.25*d.hrs.filter(Boolean).length)*sizeK(S,b)/(T.dirt*.2), room_ = freeOf(S,b,'atender')>0;
      idle += c; add('apoyo',c,`${many?'Sobran':'Sobra'} ${who}: ${eur(c)} al día`,`Tu gerente ya limpia y repone por su cuenta, y le da tiempo con ${Math.round(d.serv)} clientes al día. ${room_&&full>.04?`${many?'Pueden':'Puede'} pasar a ${jobN(b,'atender').toLowerCase()}, que ahí sí hace falta gente`:`Prescinde de ${many?'esos sueldos':'ese sueldo'}`}. ${need_<d.cap*1.6?`Volverá a hacer falta si pasas de unos ${Math.max(Math.ceil(d.serv)+1,Math.round(need_/10)*10)} clientes al día.`:'En este local no volverá a hacer falta mientras tengas gerente.'}`,'equipo');
    }
    else if (cl.length>1&&use.aux<.4) { const c = Math.min(...cl.map(e => e.pay)); idle += c; add('apoyo',c,'Limpia más gente de la que hace falta',`Están ocupados el ${Math.round(use.aux*100)} % del tiempo.`,'equipo'); }
  }
  const ads = b.ads.filter(a => a.end>S.t&&ADS[a.id]&&!ADS[a.id].party).map(a => { const c = {...b,ads:b.ads.filter(x => x!==a)}, cost = adCost(S,b,a.id)/ADS[a.id].days; return {id:a.id, cost, gain:Math.max(0,d.serv*d.each-(x => x.serv*x.each)(dayModel(S,c)))}; });
  for (const a of ads) if (a.gain<a.cost*.8) add('anuncio',a.cost-a.gain,`${ADS[a.id].n}: cuesta más de lo que trae`,`Sale por ${eur(a.cost)} al día y te deja ${eur(a.gain)}.${full>.08?' Ya no cabe más gente en las horas buenas.':''}`,'publi');
  if (d.rent>d.sales*.28&&!isNew) add('alquiler',d.rent-d.sales*.15,'El alquiler pesa demasiado',`Se lleva el ${Math.round(d.rent/Math.max(1,d.sales)*100)} % de lo que vendes.`,'local');
  P.sort((x,y) => (x.soft||0)-(y.soft||0)||y.loss-x.loss); if (P[0]&&P[0].soft===undefined&&P.some(p => p.soft&&p.loss>P[0].loss*2)) P.sort((x,y) => y.loss-x.loss);
  const mg = d.sales>0 ? d.net/d.sales : -1, need = k>0 ? Math.max(0,d.fixed-d.fee*(1-BILLS))/k : Infinity, low = Object.entries(ent).sort((x,y) => x[1]-y[1])[0];
  const parts = {beneficio:clamp(mg/.4), atención:clamp(1-full*1.8), personal:clamp(1-idle/Math.max(1,d.staff+d.mgr)*1.6), valoración:clamp((b.rating-2)/2.5)}, note = Math.round(100*(parts.beneficio*.4+parts.atención*.25+parts.personal*.15+parts.valoración*.2));
  // Naranja: ya hay algo que te limita. Rojo: pierde dinero de forma estable o se va más de un tercio de la gente
  const hard = P.filter(p => !p.soft), sum = hard.reduce((s,p) => s+p.loss,0), bad = !isNew&&d.net<-15||full>LOAD_BAD ? 2 : full>LOAD_OK||(hard[0]&&hard[0].loss>Math.max(35,d.sales*.14))||(!isNew&&need>d.serv*.9) ? 1 : 0;
  return {d, P, full, use, ads, need, note, parts, bad, isNew, low:low&&low[1]<.8?low[0]:null, sum};
}
const span = L => { if (!L.length) return 'en las horas buenas'; const R_ = []; for (const h of L) { const l = R_[R_.length-1]; if (l&&l[1]===h) l[1] = h+1; else R_.push([h,h+1]); } R_.sort((a,b) => (b[1]-b[0])-(a[1]-a[0])); return R_.slice(0,2).sort((a,b) => a[0]-b[0]).map(r => `de ${r[0]} a ${r[1]}`).join(' y '); };
// Gravedad para el mapa y las listas: lo urgente de ahora mismo o lo que dice el diagnóstico
function alertLevel(S,b) { const a = diagnose(S,b).bad||0, c = check(S,b); return Math.max(a,c?c.bad:0); }

// ---------- Qué frena a un negocio ahora mismo ----------
function diagnose(S,b) {
  const T = TYPES[b.type], h = hour(S), n = b.now, st = stopped(S,b);
  if (st==='obra') return {k:'obra', t:b.work.refo===false?'Preparando la apertura':'En reforma', s:'Abrirá solo en cuanto terminen.'};
  if (st) return {k:'shut', t:'Cerrado unas horas', s:'Volverá a abrir enseguida.'};
  if (b.move>S.t) return {k:'move', t:'De camino', s:'El puesto se está moviendo.'};
  if (b.fix) return {k:'fix', t:'Instalación vieja: rinde un 30 % menos', s:`Arreglarla cuesta ${eur(b.fix)}.`, bad:1, go:'fix', b:'Arreglar'};
  if (T.machine ? 0 : !crew(b,'atender').length && !temps(S,b) && S.me!==b.id) return {k:'staff', t:'No hay nadie atendiendo', s:'Contrata a alguien o ponte tú.', bad:2, go:'equipo', b:'Equipo'};
  if (T.cook && !cooks(b).length && !(T.cookRate&&temps(S,b))) return {k:'staff', t:`Falta alguien en ${T.cook.toLowerCase()}`, s:T.cookRate?'Sin cocina no sale ningún plato.':'Horneas menos y peor.', bad:2, go:'equipo', b:'Equipo'};
  if (b.broken) return {k:'broken', t:`${b.broken} ${b.broken>1?'máquinas averiadas':'máquina averiada'}`, s:`De ${machines(S,b)} que tienes.`, bad:b.broken>1?2:1, go:'reparar', b:'Reparar'};
  if (b.type==='panaderia' ? (b.stock.harina<bakeUse(b) && !b.orders.length) : false) return {k:'stock', t:'No hay harina para hornear mañana', s:`Quedan ${Math.floor(b.stock.harina)} y necesitas ${Math.round(bakeUse(b))}.`, bad:2, go:'stock', b:'Pedir'};
  const outs = menu(b).filter(([k,p]) => p.bake ? openAt(b,h) && h<17 && (b.baked[k]||0)<1 : Object.keys(p.use).some(i => b.stock[i]<p.use[i]*(T.few?1:3)));
  if (outs.length) return {k:'stock', t:`Se acaba: ${outs[0][1].n.toLowerCase()}`, s:b.type==='panaderia'&&(v => v&&!v.done&&!v.night)(ovenView(S,b).find(v => v.k===outs[0][0]))?`Sale otra tanda a las ${hm(ovenView(S,b).find(v => v.k===outs[0][0]).at)}.`:b.orders.length?'El pedido está en camino.':b.type==='panaderia'?'Mañana hornea más.':'Sin género, el cliente se va.', bad:b.orders.length?1:2, go:'stock', b:'Pedir'};
  if (b.clean<45) return {k:'clean', t:'Está sucio', s:'Baja la valoración y puede venir sanidad.', bad:b.clean<30?2:1, go:'limpiar', b:'Limpiar'};
  const low = b.staff.find(e => e.mood<34); if (low) return {k:'mood', t:`${low.n} está a punto de irse`, s:'Está agotado o cobra poco.', bad:1, go:'equipo', b:'Equipo'};
  if (T.noise && (b.noise||0)>.7 && b.mode) return {k:'noise', t:'Los vecinos se quejan del ruido', s:'Si sigue así, os cerrarán un día. Baja la música.', bad:b.noise>.88?2:1, go:'resumen', b:'Música'};
  if (b.parts && b.parts.precio<.42) return {k:'price', t:'Se ve caro para lo que ofreces', s:'Baja el precio o sube la calidad.', bad:1, go:'resumen', b:'Precio'};
  if (n.want>n.cap*1.12 && openAt(b,h)) {
    const out_ = wayOut(S,b), ck = check(S,b), bad = ck ? ck.full>LOAD_BAD ? 2 : ck.full>LOAD_OK ? 1 : 0 : 1, why = limits(S,b,h)[1], free = slots(S,b)-b.staff.length, up = T.up.cap[0].toLowerCase(), idle = b.staff.length-crew(b,'atender').length-cooks(b).length, x = `Vienen ${Math.round(n.want)} por hora y atendéis a ${Math.round(n.cap)}. `;
    if (why==='maquinas') return {k:'cap', t:out_.top?'Va a tope':'Faltan máquinas', s:x+(b.up.cap<5?'Pon más lavadoras, o llama a un refuerzo para hoy.':out_.s), bad:out_.top?0:bad, go:out_.go, b:out_.b};
    if (why==='camas') return {k:'cap', t:'Faltan habitaciones limpias', s:x+`Hoy da tiempo a preparar ${ready(S,b)} de ${rooms(S,b)}. Hace falta más gente en limpieza de habitaciones.`, bad, go:'equipo', b:'Equipo'};
    if (why==='sitio') return {k:'cap', full:1, t:out_.top?'Va a tope':!b.lot?'La ventanilla no da para más':b.type==='peluqueria'?'No quedan sillones libres':T.lift?'No quedan elevadores libres':T.rooms?'Hotel completo':T.noise?'El local está lleno':b.type==='logistica'?'El almacén está lleno':T.seat?'No quedan mesas libres':'No cabe más gente', s:x+out_.s, bad:out_.top?0:bad, go:out_.go, b:out_.b};
    return {k:'cap', t:why==='cocina'?'La cocina no da abasto':'Hay más clientes de los que podéis atender', s:x+(free>0?`${free>1?`Quedan ${free} puestos sin cubrir`:'Queda un puesto sin cubrir'}.`:idle>1?`El equipo está completo, pero ${idle} no atienden: cámbiales de puesto.`:`El equipo está completo. Un refuerzo os saca del apuro hoy${b.up.cap>=5&&canExt(S,b)?`, y al ampliar${b.lot?' el local':''} se abren más puestos`:''}${(x_ => x_[0]?`, y con ${up} de nivel ${2*Math.floor(b.up.cap/2)+2} se abre un puesto más`:'')(opens(S,b,2*Math.floor(b.up.cap/2)+2,big(S,b)))}.`), bad, go:free>0||idle>1||b.up.cap>=5?'equipo':'mejoras', b:free>0?'Contratar':idle>1||b.up.cap>=5?'Equipo':'Mejorar'};
  }
  if (openAt(b,h) && n.want<n.cap*.55 && b.known<.6) return {k:'low', t:'Aún te conoce poca gente', s:'Irán viniendo más cada día si atiendes bien. La publicidad lo acelera.', go:'publi', b:'Publicidad'};
  if (openAt(b,h) && n.want<n.cap*.55) return {k:'low', t:'Sobra capacidad: faltan clientes', s:'Prueba con publicidad, mejor valoración'+(b.lot?'.':' u otro sitio.'), go:'publi', b:'Publicidad'};
  return {k:'ok', t:openAt(b,h)?'Todo va bien':'Cerrado hasta que abra', s:openAt(b,h)?'Equipo y clientes, equilibrados.':'Buen momento para preparar mañana.'};
}
const NM = b => b.label ? b.label : b.lot ? `${TYPES[b.type].s} de ${lotOf(b).n.replace(/ \d+$/,'')}` : TYPES.perritos.n;
const name = b => NM(b);

// ---------- Objetivos: guían los primeros pasos y marcan el camino ----------
const cart = S => S.biz.find(b => b.type==='perritos'), any = (S,t) => S.biz.some(b => b.type===t && !(b.work&&b.work.kind==='reforma'));
const GOALS = [
  {t:'Pide género para tu puesto', ok:S => S.flags.order, r:[40,6], go:'stock', h:'Toca tu puesto y abre Género. Sin salchichas no hay perritos.'},
  {t:'Atiende a 25 clientes', ok:S => S.stats.served>=25, n:S => [S.stats.served,25], r:[60,8], go:'resumen', h:'Tú también cuentas: si estás en el puesto, atiendes como uno más.'},
  {t:'Deja el puesto limpio, al 85 %', ok:S => cart(S)&&cart(S).clean>=85, r:[50,6], go:'resumen', h:'Los clientes puntúan la limpieza. Mientras limpias no atiendes.'},
  {t:'Haz tu primera mejora', ok:S => S.flags.up, r:[80,10], go:'mejoras', h:'Empieza por lo que te frena: cada mejora encarece las siguientes.'},
  {t:'Contrata a otra persona', ok:S => S.biz.reduce((s,b) => s+b.staff.length,0)>=2, r:[60,10], go:'equipo', h:'Con dos en el puesto hay menos cola, y ellos mismos piden el género.'},
  {t:'Haz una campaña de publicidad', ok:S => S.flags.ad, r:[60,10], go:'publi', h:'Solo compensa si tu equipo puede atender a más gente.'},
  {t:'Cierra un día bien llevado', ok:S => S.flags.good, r:[120,15], go:'resumen', h:'Consigue 75 puntos de 100: buenas estrellas, poca cola, limpio y con género.'},
  {t:'Sube a nivel 2', ok:S => S.lvl>=2, r:[400,0], go:'resumen', h:'Cada día bien llevado te da experiencia. La verás en el parte de la mañana.'},
  {t:'Alquila o compra tu primer local', ok:S => S.flags.lot, r:[150,10], go:'locales', h:'Antes de firmar verás todo lo que cuesta abrir. No te quedes sin caja.'},
  {t:'Abre una lavandería', ok:S => any(S,'lavanderia'), r:[250,15], go:'locales', h:'Funciona casi sola. Le van bien los estudiantes y las familias.'},
  {t:'Sube a nivel 3', ok:S => S.lvl>=3, r:[400,0], go:'negocios', h:'Dos negocios bien llevados suben más rápido que uno.'},
  {t:'Abre una cafetería', ok:S => any(S,'cafeteria'), r:[400,20], go:'locales', h:'Busca oficinas. Al lado de una lavandería entra más gente.'},
  {t:'Sube a nivel 4', ok:S => S.lvl>=4, r:[400,0], go:'negocios', h:'Mira en el parte del día qué te resta puntos.'},
  {t:'Pon un gerente', ok:S => S.flags.mgr, r:[250,20], go:'negocios', h:'Limpia, pide género y resuelve problemas. Tú le das una orden.'},
  {t:'Construye tu oficina', need:'oficina', ok:S => room(S,'despacho')>=1, r:[400,30], go:'oficina', h:'Sus ventajas valen para todos tus negocios.'},
  {t:'Crea tu marca', need:'marca', ok:S => !!S.brand, r:[300,30], go:'marca', h:'Se crea en la oficina, en la pestaña Marca. Tú eliges qué negocios la llevan.'},
  {t:'Ficha a un especialista', ok:S => S.flags.spec, r:[300,30], go:'oficina', h:'Necesitas la sala de reuniones.'},
  {t:'Invierte en bolsa', ok:S => S.flags.stock, r:[200,30], go:'oficina', h:'Necesitas la sala de inversiones. Se puede ganar y perder.'},
  {t:'Abre una panadería', need:'panaderia', ok:S => any(S,'panaderia'), r:[800,50], go:'locales', h:'Abastece a tus cafeterías y restaurantes: género más barato y mejor.'},
  {t:'Compra una casa y alquílala', need:'casas', ok:S => LOTS.some(l => l.home&&S.lots[l.id].tenant), r:[1000,60], go:'locales', h:'Renta fija, y tus inquilinos compran en tus negocios.'},
  {t:'Compra una finca', need:'granja', ok:S => S.flags.farm, r:[600,50], go:'finca', h:'Está al oeste de la ciudad. Dos parcelas para empezar.'},
  {t:'Recoge tu primera cosecha', need:'granja', ok:S => S.flags.crop, r:[400,40], go:'finca', h:'Siembra algo y que no le falte agua.'},
  {t:'Abastece un negocio desde la finca', need:'granja', ok:S => S.flags.ship, r:[500,50], go:'finca', h:'En Envíos verás a quién le sirve lo que tienes y cuánto ahorras.'},
  {t:'Consigue 4,5 estrellas en un negocio', ok:S => S.biz.some(b => b.rating>=4.5), r:[1000,80], go:'negocios', h:'Calidad, limpieza, poca espera y un precio justo.'},
  {t:'Abre una peluquería', need:'peluqueria', ok:S => any(S,'peluqueria'), r:[1600,80], go:'locales', h:'Cuida a tus peluqueros: la clientela es suya.'},
  {t:'Llega a un patrimonio de 100.000 €', ok:S => worth(S)>=1e5, n:S => [worth(S),1e5], r:[2500,100], go:'cuentas', h:'Cuentan el dinero, los locales comprados y las acciones.'},
  {t:'Abre una tienda de ropa', need:'ropa', ok:S => any(S,'ropa'), r:[1800,90], go:'locales', h:'La estación cambia cada semana: pide lo justo de temporada.'},
  {t:'Cumple un contrato', need:'contratos', ok:S => S.jobs.done>0, r:[900,70], go:'contratos', h:'Empresas que piden una cantidad en unos días. Mira si te sobra sitio antes de firmar.'},
  {t:'Abre un restaurante', need:'restaurante', ok:S => any(S,'restaurante'), r:[3000,120], go:'locales', h:'Cocina y sala tienen que ir a la par.'},
  {t:'Abre un supermercado', need:'supermercado', ok:S => any(S,'supermercado'), r:[3500,130], go:'locales', h:'Necesita un local grande, mucho almacén y alguien que reponga.'},
  {t:'Abre un barrio nuevo', need:'barrios', ok:S => Object.values(S.areas).some(a => a.open), r:[3000,150], go:'barrios', h:'Hay cuatro, muy distintos. Tú eliges el primero.'},
  {t:'Concede tu primera franquicia', need:'franquicia', ok:S => S.flags.fr, r:[4000,200], go:'marca', h:'Otros abren con tu nombre y te pagan cada día.'},
  {t:'Abre un bar de copas', need:'bar', ok:S => any(S,'bar'), r:[2000,100], go:'locales', h:'Vive de la noche. Vigila las quejas de los vecinos.'},
  {t:'Abre un taller mecánico', need:'mecanico', ok:S => any(S,'mecanico'), r:[2600,110], go:'locales', h:'Pocos coches que dejan mucho. Además cuida tus furgonetas.'},
  {t:'Abre una tienda de electrónica', need:'electronica', ok:S => any(S,'electronica'), r:[3800,140], go:'locales', h:'Ventas grandes y poco margen. No la dejes sin seguridad.'},
  {t:'Abre un almacén logístico', need:'logistica', ok:S => any(S,'logistica'), r:[4500,160], go:'locales', h:'Abarata el género de todos tus negocios.'},
  {t:'Abre un hotel', need:'hotel', ok:S => any(S,'hotel'), r:[7000,220], go:'locales', h:'Busca turistas, y gente que prepare las habitaciones.'},
  {t:'Abre una discoteca', need:'discoteca', ok:S => any(S,'discoteca'), r:[7000,220], go:'locales', h:'Casi todo se gana los dos últimos días de la semana.'},
  {t:'Ten 8 negocios a la vez', ok:S => S.biz.length>=8, n:S => [S.biz.length,8], r:[5000,250], go:'negocios', h:'Con buenos gerentes, se llevan casi solos.'},
  {t:'Llega a un patrimonio de 1.000.000 €', ok:S => worth(S)>=1e6, n:S => [worth(S),1e6], r:[15000,600], go:'cuentas', h:'Tu primer millón.'},
  {t:'Abre los tres barrios', ok:S => Object.values(S.areas).filter(a => a.open).length>=3, n:S => [Object.values(S.areas).filter(a => a.open).length,3], r:[15000,800], go:'barrios', h:'La ciudad entera, a tu alcance.'},
  {t:'Ten 8 franquicias a la vez', ok:S => S.fr.list.length>=8, n:S => [S.fr.list.length,8], r:[20000,1000], go:'marca', h:'Sube el departamento de marca para tener más.'},
  {t:'Llega a un patrimonio de 3.000.000 €', ok:S => worth(S)>=3e6, n:S => [worth(S),3e6], r:[40000,1500], go:'cuentas', h:'Ya no eres del barrio: el barrio es tuyo.'},
];
// Objetivos de quien empieza en la finca. Después de los locales, siguen los de siempre
const hands = S => S.farm&&S.farm.staff.length+(S.farm.boss?1:0), GOALS2 = [
  {t:'Recoge tu primera cosecha', ok:S => S.flags.crop, r:[20,6], go:'finca:campos', h:'La Huerta ya tiene lechugas listas. Toca la cesta que hay encima.'},
  {t:'Siembra un huerto', ok:S => S.flags.sow, r:[20,6], go:'finca:campos', h:'Los brotes están listos en unas 8 horas. Lo demás tarda uno o dos días y deja más.'},
  {t:'Recoge los huevos', ok:S => S.flags.eggs, r:[20,6], go:'finca:animales', h:'Si los nidos se llenan, las gallinas dejan de poner.'},
  {t:'Que 15 personas compren en tu puesto', ok:S => S.farm&&S.farm.stand.all>=15, n:S => [S.farm?S.farm.stand.all:0,15], r:[30,8], go:'finca:puesto', h:'Cuando salga una moneda sobre el puesto, tócala para cobrar. Con más cosas distintas, para más gente.'},
  {t:'Vende lo que sobre al mayorista', ok:S => S.flags.fsell, r:[30,8], go:'finca:almacen', h:'Paga menos que el puesto, pero se lo lleva todo de una vez.'},
  {t:'Cierra un día bien llevado', ok:S => S.flags.good, r:[50,12], go:'finca:campos', h:'75 puntos de 100: huertos sembrados, con agua, y algo que vender en el puesto.'},
  {t:'Amplía un huerto', ok:S => S.flags.wide, r:[80,15], go:'finca:campos', h:'Una parcela entera da más del triple. Mira cuánto te queda para semillas.'},
  {t:'Contrata a alguien para la finca', need:'gente', ok:S => hands(S)>0, r:[80,15], go:'finca:gente', h:'En la venta, en las tierras o con los animales: cada uno deja resuelto lo suyo.'},
  {t:'Compra el tractor o el riego', need:'maquinas', ok:S => S.farm&&(S.farm.up.tractor||S.farm.up.riego), r:[120,20], go:'finca:obras', h:'El tractor da un 20 % más de cosecha y ahorra la mitad de horas. El riego, todas las de regar.'},
  {t:'Monta un obrador', need:'taller', ok:S => S.farm&&(S.farm.up.obrador||S.farm.up.conservera), r:[150,25], go:'finca:obras', h:'Embutidos con tus cerdos o conservas con tu tomate: lo mismo vale más y aguanta.'},
  {t:'Contrata a Tomasa, la capataz', need:'capataz', ok:S => S.farm&&S.farm.boss, r:[150,25], go:'finca:gente', h:'Elige qué sembrar, repone animales y vende mejor. Solo te avisa de lo importante.'},
  {t:'Compra el foodtruck', need:'perritos', ok:S => !!cart(S), r:[150,25], go:'camion', h:'Sale cada mañana cargado con lo que da tu finca.'},
  {t:'Atiende a 60 clientes en el foodtruck', ok:S => S.stats.served>=60, n:S => [S.stats.served,60], r:[100,20], go:'resumen', h:'Contrata a alguien o atiende tú. Muévelo donde haya gente a cada hora.'},
  {t:'Mejora el foodtruck', ok:S => S.flags.up, r:[80,15], go:'mejoras', h:'Empieza por lo que te frena: cada mejora encarece las siguientes.'},
  {t:'Haz una campaña de publicidad', ok:S => S.flags.ad, r:[60,15], go:'publi', h:'Solo compensa si tu equipo puede atender a más gente.'},
  {t:'Alquila o compra tu primer local', need:'locales', ok:S => S.flags.lot, r:[150,20], go:'locales', h:'Antes de firmar verás qué hace cada negocio y todo lo que cuesta abrirlo.'},
  {t:'Abre una lavandería', need:'lavanderia', ok:S => any(S,'lavanderia'), r:[250,25], go:'locales', h:'Funciona casi sola. Le van bien los estudiantes y las familias.'},
  {t:'Abre una cafetería', need:'cafeteria', ok:S => any(S,'cafeteria'), r:[400,30], go:'locales', h:'Busca oficinas. Al lado de una lavandería entra más gente.'},
  {t:'Abastece un negocio desde la finca', ok:S => S.flags.ship, r:[200,30], go:'finca:inicio', h:'Es automático: cada mañana sale lo tuyo que gasta cada negocio. Cuenta el foodtruck, y también cualquier local que use algo de la finca.'},
  ...GOALS.slice(GOALS.findIndex(g => g.t==='Pon un gerente')).filter(g => g.need!=='granja').flatMap(g => g.need==='casas' ? [g,{t:'Compra la empresa de furgonetas', need:'transporte', ok:S => S.flags.fleet, r:[800,60], go:'transporte', h:'Compara antes lo que te cuesta cada envío con lo que costaría tenerla.'}] : [{...g, need:g.need||(g.t==='Pon un gerente'?'gerente':g.go==='oficina'?'oficina':undefined)}]),
];
// Hasta tres objetivos a la vez: los primeros sin cumplir que ya puedes hacer. S.goal es el primero pendiente y S.gd los hechos por delante
const goalList = S => S.start==='granja'?GOALS2:GOALS;
function goalsNow(S,n=3) { const L = goalList(S), out = [], gd = S.gd||{}; for (let i=S.goal;i<L.length&&out.length<n;i++) if (!gd[i]&&(!L[i].need||S.lvl>=need(S,L[i].need))) out.push(i); if (!out.length&&S.goal<L.length) out.push(S.goal); return out; }
const goalNow = S => goalList(S)[S.goal];
const goalHint = (S,g) => g.need&&S.lvl<need(S,g.need) ? `Llega con el nivel ${need(S,g.need)}. ${g.h}` : g.h;
function claim(S,i=S.goal) { const g = goalList(S)[i]; i = +i; S.gd = S.gd||{}; if (!g || i<S.goal || S.gd[i] || !g.ok(S)) return {ok:false,msg:g?goalHint(S,g):''}; S.gd[i] = 1; while (S.gd[S.goal]) { delete S.gd[S.goal]; S.goal++; } money(S,g.r[0],'goal'); gainXp(S,g.r[1]); return {ok:true,msg:`Objetivo cumplido: +${eur(g.r[0])}`}; }
function perkOffer(S) { if (!S.choose) return null; if (!S.offer) S.offer = Object.keys(PERKS).filter(k => perk(S,k)<PERKMAX).sort(() => R()-.5).slice(0,3); return S.offer; }
function choosePerk(S,k) { if (!S.offer||!S.offer.includes(k)) return; S.perks[k] = perk(S,k)+1; S.offer = null; S.choose--; }

// ---------- Misiones de los primeros días ----------
// Desde el primer día hasta el primer local. Cada una enseña una parte del juego y paga al cobrarla. S.ms: 1 cumplida, 2 cobrada.
// Las que llevan w son trabajos: horas que ocupan. fx: lo que cambian al acabar. d: desde qué día salen. go: a dónde llevan
const truckOn = S => S.biz.some(b => b.type==='perritos');
const MISSIONS = [
  // La única que sale en cualquier partida: presenta al primero. De los demás no se avisa
  {id:'morado', all:1, t:'Encuentra al ciudadano morado', h:'Pasea cerca de aquí y le da 100 € a quien lo encuentra: tócalo en el mapa. Vendrán más a lo largo de los días, por cualquier calle y sin avisar.', r:[0,0], gift:100, go:'morado', when:S => S.vio&&S.vio.on&&S.vio.on.first, ok:() => false},
  {id:'cobrar', t:'Cobra a cinco compradores del puesto', h:'Cuando salga la moneda sobre el puesto, tócala.', r:[20,3], go:'puesto', when:S => S.flags.crop&&!farm.at(S.farm,'puesto'), ok:S => S.farm.stand.hand>=5, n:S => [Math.min(5,S.farm.stand.hand||0),5]},
  {id:'regar', t:'Riega un huerto', h:'Con poca agua, lo sembrado crece mucho más despacio.', r:[25,3], go:'campos', when:S => S.flags.sow, ok:S => S.flags.water||farm.barn(S,'riego')},
  {id:'pajar', t:'Vacía el pajar de la abuela', h:'Un chatarrero se queda con los aperos viejos.', r:[60,3], w:1.5, when:S => S.flags.crop, say:'El pajar está vacío'},
  {id:'surtido', t:'Ten tres cosas a la venta en el puesto', h:'Con más donde elegir, para más gente. Prueba a sembrar cultivos distintos.', r:[40,4], go:'puesto', when:S => S.flags.eggs, ok:S => farm.onShow(S.farm).length>=3, n:S => [farm.onShow(S.farm).length,3]},
  {id:'cartel', t:'Pinta el cartel del puesto', h:'Te conocerá más gente y pararán más.', r:[30,3], w:1, when:S => S.farm.stand.all>=3, fx:S => { S.farm.stand.fame = Math.min(1,S.farm.stand.fame+.1); }, say:'El cartel ya se ve desde la carretera'},
  {id:'cuentas', t:'Mira en qué ganas y en qué gastas', h:'Está en Cuentas: ahí sale lo que entra y lo que se va. Toca tu finca para verlo con detalle.', auto:1, r:[20,2], go:'cuentas', when:S => S.stats.days>=1, ok:S => S.flags.vcuentas},
  {id:'lleno', t:'Ten todos los huertos ocupados a la vez', h:'La tierra vacía no da nada.', r:[40,4], go:'campos', when:S => S.flags.sow, ok:S => Object.values(S.farm.plots).every(P => P.crop), n:S => { const L = Object.values(S.farm.plots); return [L.filter(P => P.crop).length,L.length]; }},
  {id:'lena', t:'Corta leña para vender', h:'Una tarde de hacha que se paga bien.', r:[75,3], w:2, d:1, say:'La leña está cortada y apilada'},
  {id:'precio', t:'Cambia el precio del puesto', h:'Prueba otro precio en Ventas y mira cuánta gente para.', r:[25,3], go:'puesto', d:1, auto:1, ok:S => S.flags.tier||S.farm.stand.tier!==1},
  {id:'valla', t:'Arregla la valla del corral', h:'Con ella, ningún zorro se llevará tus gallinas.', r:[50,3], w:1.5, d:1, fx:S => { S.flags.valla = 1; }, say:'El corral ya es seguro'},
  {id:'cosechas', t:'Recoge tres cosechas', h:'Cuando recojas una, vuelve a sembrar.', r:[40,4], go:'campos', d:1, ok:S => S.farm.picked>=3, n:S => [Math.min(3,S.farm.picked),3]},
  {id:'cestas', t:'Prepara cestas para los vecinos', h:'Llevan 12 kg de verdura y 4 docenas de huevos, y valen mucho más que por separado.', r:[85,4], w:1, d:1, need:{verdura:12,huevos:4}, say:'Las cestas están listas'},
  {id:'previa', t:'Mira cómo será tu foodtruck', h:'Qué hace, qué equipo pide y cuánto deja. Es tu primer paso hacia la ciudad.', r:[20,2], go:'previa', auto:1, d:1, when:S => !S.biz.length, ok:S => S.flags.vprevia},
  {id:'dia', t:'Vende 150 € en un día', h:'Entre el puesto y el mayorista.', r:[60,5], go:'almacen', d:1, ok:S => S.farm.today.sales>=150, n:S => [S.farm.today.sales,150]},
  {id:'canal', t:'Abre un canal desde el arroyo', h:'Al terminar, todos tus huertos quedan regados.', r:[60,3], w:2, d:2, fx:S => { for (const P of Object.values(S.farm.plots)) P.w = 1; }, say:'El agua ya corre por los huertos'},
  {id:'pueblo', t:'Da a conocer la finca en el pueblo', h:'Reparte hojas en la plaza: pararán más en tu puesto.', r:[45,3], w:1.5, d:2, fx:S => { S.farm.stand.fame = Math.min(1,S.farm.stand.fame+.12); }, say:'En el pueblo ya te conocen'},
  {id:'abono', t:'Abona los huertos con la gallinaza', h:'Lo que tengas sembrado crecerá un poco más deprisa.', r:[40,3], w:1.5, d:2, fx:S => { for (const P of Object.values(S.farm.plots)) if (P.crop&&P.g<.9) P.g += .1; }, say:'La tierra está abonada y todo crece mejor'},
  {id:'gallinas', t:'Ten 40 gallinas', h:'Amplía el gallinero en Edificios y compra más: son huevos todos los días.', r:[120,6], go:'animales', d:1, need1:'gente', ok:S => S.farm.hens>=40, n:S => [S.farm.hens,40]},
  {id:'horno', t:'Arregla el horno de leña', h:'Una panadera del pueblo te lo alquila por una temporada.', r:[90,3], w:2, d:3, say:'El horno vuelve a tirar'},
  {id:'tierra', t:'Consigue más tierra', h:'Amplía dos huertos o compra una parcela nueva.', r:[200,8], go:'campos', d:2, ok:S => Object.keys(S.farm.plots).length>3||farm.smallOnes(S.farm).length<=1},
  {id:'receta', t:'Prueba recetas para el foodtruck', h:'El bar del pueblo te compra lo que salga.', r:[90,4], w:2, d:3, when:S => S.lvl>=3, say:'Ya tienes carta para el foodtruck'},
  // Con el foodtruck en marcha, mientras se ahorra para el primer local
  {id:'tapas', t:'Reparte degustaciones del foodtruck', h:'Quien prueba, vuelve: te conocerá más gente.', r:[90,8], w:1.5, when:truckOn, fx:S => { const b = S.biz.find(x => x.type==='perritos'); if (b) b.known = Math.min(1,b.known+.1); }, say:'Medio barrio ha probado tu comida'},
  {id:'cole', t:'Prepara la merienda de un colegio', h:'Un encargo grande, pagado al momento.', r:[160,8], w:2, when:truckOn, say:'La merienda ha sido un éxito'},
  {id:'ingresa', t:'Vende 400 € en un día en la finca', h:'Entre el puesto y el mayorista. Con más tierra sembrada es más fácil.', r:[180,10], go:'almacen', when:truckOn, ok:S => S.farm.today.sales>=400, n:S => [S.farm.today.sales,400]},
  {id:'boda', t:'Sirve la comida de una boda', h:'En el pueblo ya hablan de tu cocina.', r:[220,8], w:2.5, when:S => truckOn(S)&&S.ms.cole===2, say:'Los novios están encantados'},
  // Se repite: siempre hay algo que hacer mientras crece lo sembrado
  {id:'vecino', t:'Echa una mano en la finca de al lado', h:'Pagan el rato de trabajo. Puedes ir dos veces al día.', r:[40,1], w:2, d:1, rep:2, say:'El vecino te lo agradece'},
];
const MISSION = Object.fromEntries(MISSIONS.map(m => [m.id,m])), missionsOn = S => S.start==='granja'&&!!S.farm&&!!S.farm.heir&&!S.flags.lot&&S.biz.length<2&&S.lvl<9;
// Hasta tres a la vez: lo que ya puedes cobrar o tienes entre manos siempre está
function missions(S,n=3) {
  const all = missionsOn(S), M = S.ms = S.ms||{}, F = S.farm||{jobs:[],stock:{}}, L = [];
  for (const m of MISSIONS) { if (!all&&!m.all&&M[m.id]!==1&&!F.jobs.some(j => j.e&&j.e.m===m.id)) continue; if (M[m.id]===2) { if (!m.rep||(S.msd&&S.msd[0]===day(S)&&S.msd[1]>=m.rep)) continue; delete M[m.id]; } const job = F.jobs.find(j => j.e&&j.e.m===m.id), on = job||M[m.id]||(day(S)>=(m.d||0)&&(!m.need1||S.lvl>=need(S,m.need1))&&(!m.when||m.when(S))); if (!on) continue; if (!m.w&&!M[m.id]&&m.ok(S)) M[m.id] = 1;
    const lack = m.need&&Object.entries(m.need).find(([k,q]) => F.stock[k]<q); L.push({id:m.id, t:m.t, h:m.h, r:m.r, gift:m.gift||0, go:m.go, work:m.w||0, job, done:M[m.id]===1, n:m.n?m.n(S):null, can:!!m.w&&!job&&!lack&&farm.left(S)+1e-9>=m.w, lack:lack?`Te faltan ${Math.ceil(lack[1]-F.stock[lack[0]])} ${GOODS[lack[0]].u} de ${GOODS[lack[0]].n.toLowerCase()}`:''}); }
  // Siempre algún trabajo entre las tres, para que no todo sea esperar
  const top = L.filter(x => x.done||x.job), rest = L.filter(x => !x.done&&!x.job), out = [...top]; const w = rest.find(x => x.can); if (w&&!top.some(x => x.job)&&out.length<n) out.push(w); for (const x of rest) if (out.length<n&&!out.includes(x)) out.push(x); return out.slice(0,Math.max(n,top.length));
}
function startMission(S,id) {
  const m = MISSION[id], x = missions(S,99).find(x => x.id===id); if (!m||!m.w||!x||x.job||x.done) return {ok:false,msg:''}; if (x.lack) return {ok:false,msg:x.lack}; if (!x.can) return {ok:false,msg:'Hoy no te quedan horas para eso'};
  for (const k in m.need||{}) S.farm.stock[k] -= m.need[k]; return {ok:true,msg:farm.errand(S,m.t,m.w,{m:id})};
}
// Las de mirar o probar algo se cobran solas en cuanto lo haces: no hay que volver al mapa a tocarlas
const autoMissions = S => missions(S,99).filter(m => m.done&&MISSION[m.id].auto).map(m => claimMission(S,m.id));
function didMission(S,id) { const m = MISSION[id]; if (!m) return null; S.ms = S.ms||{}; S.ms[id] = 1; if (m.fx) m.fx(S); return `${m.say}. Cobra tu misión`; }
function claimMission(S,id) { const m = MISSION[id]; if (!m||!S.ms||S.ms[id]!==1) return {ok:false,msg:m?m.h:''}; S.ms[id] = 2; if (m.rep) S.msd = [day(S),S.msd&&S.msd[0]===day(S)?S.msd[1]+1:1]; money(S,m.r[0],'goal'); gainXp(S,m.r[1]); return {ok:true,msg:`Misión cumplida: +${eur(m.r[0])}`}; }

// ---------- El ciudadano morado ----------
// Sale de vez en cuando por una calle al azar, sin avisar, y da dinero a quien lo toca. Solo con el juego abierto y nunca más de VIO.max al día.
// S.vio: d día, n los que han salido hoy, next cuándo sale el siguiente, on el que hay ahora ({s: por dónde, left: segundos reales que le quedan}), tot encontrados
const VIO = {pay:100, max:5};
function wander(S,h) {
  const v = S.vio = S.vio||{d:-1,n:0,next:0,on:null,tot:0}, d = day(S); if (v.d!==d) { v.d = d; v.n = v.on ? 1 : 0; v.next = Math.max(v.next,S.t+1+R()*3); }
  if (v.on||d<1||h<7||h>=22||v.n>=VIO.max) return; if (!v.tot) { v.on = {s:0,first:1}; v.n++; return; }
  if (S.t>=v.next) { v.on = {s:Math.random(), left:75+R()*60}; v.n++; }
}
const goneVio = S => { S.vio.on = null; S.vio.next = S.t+1.5+R()*3.5; };
function catchVio(S) { const v = S.vio; if (!v||!v.on) return {ok:false,msg:''}; const first = v.on.first; goneVio(S); v.tot++; if (first) { S.ms = S.ms||{}; S.ms.morado = 2; } money(S,VIO.pay,'goal'); return {ok:true,msg:first?`El ciudadano morado te da ${eur(VIO.pay)}. Volverá, pero sin avisar`:`¡Encontrado! El ciudadano morado te da ${eur(VIO.pay)}`}; }

// ---------- Avance del tiempo ----------
const idleK = S => .5+.03*room(S,'control');
const capHours = S => S.cap + room(S,'control') + .5*perk(S,'noche');
function works(S) {
  for (const b of S.biz) if (b.work && b.work.end<=S.now) { const w = b.work; b.work = null; S.dirty = 1; if (w.kind==='mejora') { b.up[w.k]++; say(`${name(b)}: ${TYPES[b.type].up[w.k][0].toLowerCase()} a nivel ${b.up[w.k]}`,'good'); } else if (w.kind==='ventana') { b.ext = 1; say(`${name(b)}: ya funciona ${S.start==='granja'?'la':'el'} ${winN(S)}, y hay un puesto más de cocinero`,'good'); } else { b.since = day(S); b.rating = 3; b.clean = 100; if (b.type==='gimnasio') b.members = Math.round(70*sizeK(S,b)); if (b.type==='panaderia') bake(S,b); say(`Ya puedes abrir: ${name(b)}`,'good'); } }
  for (const l of LOTS) { const o = S.lots[l.id]; if (o.work && o.work.end<=S.now && o.work.kind==='casa') { o.work = null; const r0 = rentOf(S,l.id); improved(S,l.id,() => { o.lux = (o.lux||0)+1; }); o.offers = null; if (o.tenant) o.tenant.pay = Math.round(o.tenant.pay*rentOf(S,l.id)/r0); say(`${l.n}: casa mejorada`,'good'); }
    if (o.work && o.work.end<=S.now) { o.work = null; improved(S,l.id,() => { o.exp = 1; }); S.dirty = 1; say(`Ampliación terminada en ${l.n}`,'good'); } }
  for (const k in S.areas) { const a = S.areas[k]; if (a.work && a.work.end<=S.now) { a.work = null; a.open = 1; S.flags.area = 1; S.dirty = 1; say(`${AREAS[k].n} ya está abierto: hay locales nuevos`,'good'); } }
  farm.works(S); const O = S.office; if (O && O.work && O.work.end<=S.now) { const k = O.work.k; O.work = null; O.rooms[k] = (O.rooms[k]||0)+1; S.dirty = 1; if (k==='despacho'&&O.rooms[k]===1) S.pend.push('marca'); say(`${ROOMS[k].n}: nivel ${O.rooms[k]}`,'good'); }
}
function advance(S,hours,off) {
  while (hours>1e-6) {
    const next = Math.floor(S.t+1e-9)+1, dt = Math.min(hours, next-S.t, off?.5:.25), h = hour(S); hours -= dt;
    if (S.task && S.task.end<=S.t) { const b = biz(S,S.task.biz); if (b) { if (S.task.kind==='limpiar') { b.clean = Math.min(100,b.clean+42/Math.sqrt(sizeK(S,b))); S.flags.clean = 1; } else { b.broken = Math.max(0,b.broken-1); } } S.task = null; }
    for (const b of S.biz) { runBiz(S,b,h,dt,off); for (const e of b.staff) if (e.course && e.course<=S.t) { const k = courseNext(e); e.course = 0; if (k) { e[k] = Math.min(e.pot,e[k]+.5); e.tr = (e.tr||0)+1; } if (!off) say(`${e.n} ha terminado su curso${k?`: ${k==='spd'?'rapidez':'trato'} ${e[k].toFixed(1).replace('.',',')}, y se vende más a cada cliente`:''}`,'good'); }
      const m = b.mgr; if (m&&m.course&&m.course<=S.t) { m.course = 0; m.skill = Math.min(5,m.skill+1); m.tr = (m.tr||0)+1; m.pay = Math.round(m.pay*1.06); S.dirty = 1; say(`${m.n} ha terminado su curso: ya tiene ${m.skill} estrellas de talento`,'good'); } }
    farm.labor(S,dt,h,off); if (!off) wander(S,h); S.t += dt; if (Math.abs(S.t-Math.round(S.t))<1e-6) { S.t = Math.round(S.t); farm.tick(S,off); if (!isNight(S)) { market(S); jobTick(S); } if (S.t%DAYH===0) { closeDay(S,off); dawn(S); } eventTick(S,off); }
  }
}
// Con el juego abierto: secs reales, speed 0, 1, 2 o 5. Las obras van siempre con el reloj real.
function live(S,now,speed) { const secs = clamp((now-S.now)/1000,0,2); S.now = Math.max(S.now,now); works(S); if (speed) { const o = S.vio&&S.vio.on; if (o&&!o.first&&(o.left -= secs)<=0) goneVio(S); advance(S,secs/HOUR*speed,false); } }
// Si se salió en pausa, no pasa el tiempo: solo se terminan las obras. Al volver: nunca más rápido que en directo. Sin ti rinden a idleK, hasta el tope de horas. Un negocio sin género cierra y no gasta
function away(S,now) {
  const gone = Math.max(0,(now-S.now)/1000), cap = capHours(S)*3600, run = Math.min(gone,cap), t0 = S.t; if (gone<20||S.pause) { S.now = Math.max(S.now,now); works(S); return null; }
  const w0 = S.cash, ex = S.stats.earned, lv = S.lvl, by = {}; for (const b of S.biz) by[b.id] = 0; out.length = 0; let left = run; const me = S.me;
  while (left>0) { const s = Math.min(20,left); left -= s; S.now += s*1000; works(S);
    const idle = []; S.biz = S.biz.filter(b => { const dry = !b.orders.length && !menu(b).some(([k,p]) => p.bake ? b.stock.harina>20||(b.baked[k]||0)>1 : has(b,p,1)); if (dry && !b.mgr && !refills(b)) { idle.push(b); return false; } return true; });
    advance(S,s/HOUR*idleK(S),true); S.biz.push(...idle); if (idle.length) { S.biz.sort((a,b) => +a.id.slice(1)-+b.id.slice(1)); for (const b of idle) b.dry = 1; } }
  // Volver nunca es un disgusto: con el juego cerrado se pierde como mucho un 5 % del dinero
  const floor = w0>0 ? w0*.95 : w0, saved = S.cash<floor; if (saved) money(S,floor-S.cash,'help');
  S.now = now; works(S); S.me = me==='farm'&&S.farm||S.biz.some(b => b.id===me) ? me : null; const list = out.filter(o => !o.text.startsWith('Cierre del día') && o.kind!=='mail').slice(-6); out.length = 0;
  const dry = S.biz.filter(b => b.dry).map(name); for (const b of S.biz) delete b.dry;
  return {gone, run, capped:gone>cap, k:idleK(S), saved, hours:S.t-t0, cash:S.cash-w0, sales:S.stats.earned-ex, list, dry, mail:S.inbox.length};
}
// Antes solo se guardaban cinco totales por día: se aprovechan, sin desglose por producto ni artículo
function oldBooks(S) {
  const conv = t => { const m = {sales:t.sales, stock:-t.stock, staff:-t.wages, rent:-t.rent, misc:-t.other, works:-(t.inv||0)}; cents(m); return m; };
  S.books = {cur:newDay(S), days:[]}; const n = Math.min(7,Math.max(0,...S.biz.map(b => b.hist.length)));
  for (let i=n;i>0;i--) { const D = {d:day(S)-i, old:1, g:{}, b:{}}; for (const b of S.biz) { const h = b.hist[b.hist.length-i]; if (h) D.b[b.id] = {n:name(b), t:b.type, m:conv(i===1&&b.prev?{...h,inv:b.prev.inv}:h), u:{}}; } S.books.days.push(D); }
  for (const b of S.biz) { const m = conv(b.today); if (Object.keys(m).length) S.books.cur.b[b.id] = {n:name(b), t:b.type, m, u:{}}; S.books.cur.c0 -= Object.values(m).reduce((s,v) => s+v,0); }
}
// Partidas guardadas con una versión anterior: se completan los campos que falten
// Los niveles de la finca hasta el 23 de diciembre de 2026: al acercarse el foodtruck, cada partida conserva su nivel y lo que llevaba avanzado hacia el siguiente
const XP1 = [0,0,110,260,430,610,790,1250,1850,2600,3400,4300,5350,6550,7900,9400,11100];
function revive(S) { if (!S.start) S.start = 'puesto'; farm.revive(S); if (S.ms&&S.ms.rotar) { S.ms.cosechas = S.ms.rotar; delete S.ms.rotar; } if (S.farm&&!S.flags.msr) { S.flags.msr = 1; if (S.flags.crop&&S.stats.days>=2) S.flags.water = 1; } if (!S.books) oldBooks(S); if (!S.trv) for (const b of S.biz) for (const e of b.staff) { const x = e.spd+e.care-(e.pay/((TYPES[b.type].pay)*(PAYK[e.role]||1))-26)/6.2; e.tr = S.flags.train&&x>=.9 ? Math.min(6,Math.floor(x*2)) : 0; }   // cursos hechos antes de contarlos: se deducen del sueldo
  S.trv = 1;
  for (const b of S.biz) if (b.known===undefined) b.known = b.work&&b.work.kind==='reforma' ? .14 : 1; for (const b of S.biz) if (b.type==='perritos') for (const e of b.staff) if (e.role==='almacen') e.role = 'atender'; const N = newGame(S.now,S.start); dressed(S);
  // Partidas de antes de los puestos por función: cada uno pasa a la que más se parece a lo que hacía, y nadie se queda fuera
  for (const b of S.biz) if (!b.jobs) { b.jobs = 1; for (const e of b.staff) if (!JOBS[b.type][e.role]) { const r = b.type==='perritos'||!JOBS[b.type].limpiar ? 'atender' : 'limpiar'; e.pay = Math.round(e.pay*PAYK[r]/(PAYK[e.role]||1)); e.role = r; }
    if (b.type==='perritos') while (b.staff.length<2) { const c = Object.assign(candidate(S,'perritos'),{role:'atender'}); b.staff.push(c); b.fresh2 = 1; } }
   if (S.start==='granja'&&!S.flags.xp2) { S.flags.xp2 = 1; const l = S.lvl, a = XP1[l], b = XP1[l+1]; if (b) S.xp = Math.floor(xpFor(l)+Math.max(0,Math.min(.95,(S.xp-a)/(b-a)))*(xpFor(l+1)-xpFor(l))); } S.xp = Math.max(S.xp,xpFor(S.lvl)); out.length = 0; for (const z in N.zone) if (!(z in S.zone)) S.zone[z] = 1; for (const k in N) if (!(k in S)) S[k] = N[k]; for (const l of LOTS) if (!S.lots[l.id]) S.lots[l.id] = N.lots[l.id]; const B = open({...N,biz:[]},'perritos',{spot:'plaza'}); for (const b of S.biz) { for (const k in B) if (!(k in b)) b[k] = B[k] && typeof B[k]==='object' ? JSON.parse(JSON.stringify(k==='today'?zero():B[k])) : B[k]; for (const t of [b.today,b.prev]) if (t) for (const k in zero()) if (!(k in t)) t[k] = 0; for (const k in TYPES[b.type].items) if (!(k in b.stock)) b.stock[k] = 0; }
  // Hasta el 25 de diciembre de 2026 bajaba por un solo cierre en rojo, varias veces el mismo día y sin avisar, y casi no subía al pagar. A quien no ha quebrado se le deja en lo que le tocaría por lo que ha devuelto
  if (!S.bank.v2) { S.bank.v2 = 1; const B = S.bank, fair = Math.min(90,50+6*B.paid+B.loans.reduce((s,l) => s+(1-l.left/l.total)*l.days*(.4+.6*l.size),0)); if (!B.busts&&fair>B.score+.5) trust(S,fair-B.score,'Revisión de tu historial'); }
  if (S.loan) { S.bank.loans.push({n:Math.round(S.loan.total/1.1), total:S.loan.total, left:S.loan.left, day:S.loan.day, days:12, size:.5}); } delete S.loan; for (const l of LOTS) { const o = S.lots[l.id]; if (o.own==='buy' && o.since===undefined) { o.since = day(S); o.plus = Math.max(0,value(S,l.id)-(o.paid||0)); } }   // lo comprado antes conserva su valor
  if (S.times.end<day(S)-20) S.times = {k:'normal', end:day(S)+3}; for (const f of N.firms) if (!S.firms.some(x => x.id===f.id)) S.firms.push(f); setPay(S); return S; }
// ERA cambia solo cuando la persona pide empezar de cero: las partidas de otra era se descartan en todos sus dispositivos
const valid = d => !!d && d.v===1 && d.dayh===DAYH && d.era===ERA && Array.isArray(d.biz) && typeof d.cash==='number' && isFinite(d.cash) && typeof d.t==='number' && !!d.lots && Array.isArray(d.firms);

// Todo cerrado: se puede pasar deprisa hasta que abra el primero
const resting = S => { const h = hour(S); if (S.farm&&(S.me==='farm'||!S.biz.length)&&!isNight(S)) return false; return !S.biz.some(b => !stopped(S,b) && openAt(b,h)); };
const opensAt = S => { if (S.farm&&(S.me==='farm'||!S.biz.length)) return H0; for (let i=1;i<=DAYH;i++) { const h = H0+Math.floor(S.t%DAYH+i)%DAYH; if (S.biz.some(b => stopped(S,b)!=='obra' && openAt(b,h))) return h; } return H0; };
const farm = makeFarm({trip:(S,n,c) => { for (let i=0;i<n;i++) trip(S,0,c/n); }, shipFee:S => own$(S)?FLEET.fuel:SHIP.c, top:(S,b) => { if (S.farm.next[b.id]) restock(S,b); }, home:(S,b) => b.type==='perritos'&&S.start==='granja', money,say,eur,clamp,day,need,dayNeed,itemCost,store,held,gainXp,zero,sums,name,stopped,event:(S,e) => e.m ? didMission(S,e.m) : EV[e.id].o[e.i][2](S,null,e)});
return {ovenView,hm,tips,GRADES,mailId,EVN:Object.keys(EV),payroll,payK,taxRate,taxBase,dawnDue,specSave,brandAds,brandAdView,brandAdCost,posts,jobN,freeOf,opens,assign,truckCrew,rolesOf,big,catchVio,missions,autoMissions,startMission,claimMission,weekend,when$,noiseDay,noiseFine,rooms,made,ready,lifts,theft,modeCost,storeOff,ownShop,goalsNow,goalList,goalHint,preview,TEAM,vanTrips,buyFleet,moreVan,fleetVal,fixVans,serviceVans,sellFleet,haulView,extMax,own$,feeOf,goalNow,buyTruck,dressed,farm,season,seasonDay,seasonLeft,feeDay,crowdK,leaveK,joinDay,visits,FR_BASE,brandOn,brandEff,brandK,brandParts,brandGoal,brandPts,brandGain,BRAND_MID,signOf,check,alertLevel,dayModel,need,adLvl,openCost,fixedDay,rename,cleanName,suggest,goalHint,limits,potential,temps,tempCost,callTemp,TEMPMAX,ledger,sums,taxNow,BILLS,resting,opensAt,isNight,partyOk,brandDay,frStarsGoal,areaOn,lotOn,spots,areaCost,areaLvl,areaSecs,openArea,jobMax,jobBiz,jobRoom,jobOffer,signJob,dropJob,starsOf,BRAND_COST,makeBrand,brandBiz,signCost,wearBrand,model,FR_FEE,FR_CARE,brandAd,frMax,frSales,frPay,frIncome,frFee,frCands,grant,endFr,newGame,revive,valid,live,away,advance,works,out,eur,day,hour,perk,room,spec,biz,at,lotOf,place,size,slots,UPTOP,upUsed,sizeK,store,held,crew,refills,quality,unlocked,menu,machines,seats,oven,itemCost,price,street,synergy,typeAt,demand,capacity,openAt,stopped,dayNeed,restock,order,bakeUse,FEE,pool,hire,fire,train,courseCost,courseNext,courseGain,formK,TRAINM,mgrCourseCost,mgrCourseH,trainMgr,raise,mgrOptions,hireMgr,upCost,upSecs,upgrade,rushCost,rush,adCost,advertise,doTask,repairAll,fixPower,rentOf,value,bizValue,buyCost,deposit,minLvl,rentLot,buyLot,haggle,sellLot,reformCost,reformSecs,reform,closeBiz,expCost,expSecs,expand,WINDOW,winN,winSecs,winOk,addWindow,wayOut,canExt,topped,tenants,letTo,evict,roomCost,roomSecs,OFFICE,OFFICE_S,buildOffice,buildRoom,specOptions,hireSpec,fireSpec,firmsOpen,commission,invested,portfolio,buyStock,sellStock,tierK,FILL,fillTo,fillList,listCost,fillAll,restockAll,LUX,luxCost,luxSecs,luxe,TERMS,grade,debt,creditMax,loanMax,loanRate,borrow,early,repay,BUST,bust,overdraft,quickOffers,quickSell,finance,risk,salePrice,branches,facing,rivalOf,rivals,styleOf,styleCost,styleNeed,setStyle,styleView,story,TALES,TALE_FACE,EV,push,worth,view,answer,diagnose,name,claim,perkOffer,choosePerk,capHours,idleK,wage,clamp,big};
})();
if (typeof module !== 'undefined') module.exports = Sim;
