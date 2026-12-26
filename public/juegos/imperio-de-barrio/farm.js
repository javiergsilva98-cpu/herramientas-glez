// La finca: cultivos, animales, almacén y envíos a tus negocios. Sin DOM, como sim.js, que la pone en marcha con makeFarm().
// Un día de juego equivale a una semana en el campo: por eso un huerto está listo en un día y un cerdo en 6.
// Todo crece todo el año y se puede repetir cultivo sin perder nada: lo pidió así quien juega. y: kilos por parcela. p: lo que paga el mayorista. w: sed. rot: lo que se estropea al día
const CROPS = {
  brote:{n:'Brotes y rúcula', d:.35, seed:26, y:126, w:1.3, pest:0, hr:.5, c:'#7cc152', t:'Poca cantidad, y el mercado se cansa pronto de ellos.'},
  verdura:{n:'Lechugas y verduras', d:1, seed:42, y:270, w:1.1, pest:.06, c:'#5fae45', t:'Rápida y sirve para casi todo. Se estropea pronto.'},
  patata:{n:'Patatas', d:1.75, seed:75, y:720, w:.7, pest:.03, c:'#6d9a4a', t:'Aguantan semanas guardadas, así que las vendes cuando quieras.'},
  trigo:{n:'Trigo', d:2.25, seed:45, y:1620, w:.35, pest:.01, good:'harina', c:'#e3c052', t:'Casi no pide agua ni trabajo. El molinero del pueblo te lo devuelve hecho harina.'},
  maiz:{n:'Maíz para pienso', d:1.75, seed:48, y:1180, w:.8, pest:.02, good:'pienso', c:'#8fb04a', t:'Alimenta a tus animales por menos de lo que cuesta el pienso comprado.'},
  tomate:{n:'Tomates', d:2, seed:110, y:440, w:1.25, pest:.07, c:'#4f8f3c', fruit:'#d8412f', t:'Dejan mucho, pero piden agua casi a diario.'},
  fresa:{n:'Fresas', d:2.75, seed:230, y:297, w:1.4, pest:.08, c:'#57a04a', fruit:'#e02f4b', t:'Lo que más vale y lo más delicado: si las guardas dos días, se echan a perder.'},
};
// u: unidad. kg: lo que pesa una para el transporte. deep: lo que hay que vender para que el precio baje un 20 %
const GOODS = {
  brote:{n:'Brotes y rúcula', p:2.3, u:'kg', kg:1, rot:.22, deep:170},
  verdura:{n:'Verduras', p:1.3, u:'kg', kg:1, rot:.13, deep:1800}, patata:{n:'Patatas', p:.78, u:'kg', kg:1, rot:.008, deep:4000}, harina:{n:'Harina', p:.23, u:'kg', kg:1, rot:.002, deep:9000},
  pienso:{n:'Pienso', p:.28, u:'kg', kg:1, rot:.002, deep:9000}, tomate:{n:'Tomates', p:1.75, u:'kg', kg:1, rot:.1, deep:2400}, fresa:{n:'Fresas', p:4.2, u:'kg', kg:1, rot:.32, deep:1500},
  salsa:{n:'Tomate en conserva', p:2.75, u:'botes', kg:1, rot:.001, deep:3200}, mermelada:{n:'Mermelada', p:4.4, u:'botes', kg:.5, rot:.001, deep:1600},
  leche:{n:'Leche', p:1.5, u:'litros', kg:1, rot:.18, deep:3000}, huevos:{n:'Huevos', p:2.9, u:'docenas', kg:.8, rot:.03, deep:600}, carne:{n:'Carne de cerdo', p:3.9, u:'kg', kg:1, rot:.09, deep:2200}, salchicha:{n:'Salchichas', p:.66, u:'uds.', kg:.12, rot:.03, deep:13000},
};
// Qué aprovecha cada negocio y cuánto hace falta por unidad de su almacén. Si hay varias opciones, la primera que haya
const USES = {
  perritos:{salchicha:[['salchicha',1]], patata:[['patata',.5]]}, cafeteria:{bocata:[['carne',.22],['huevos',.29]], tarta:[['mermelada',.2],['huevos',.3],['fresa',.21]], cafe:[['leche',.15]]}, panaderia:{harina:[['harina',1]]},
  restaurante:{menu:[['salsa',1],['tomate',1.5],['verdura',2]], carne:[['carne',1.45]], dulce:[['fresa',.21],['huevos',.3]]}, supermercado:{despensa:[['salsa',.8],['mermelada',.5]], fresco:[['tomate',1.2],['verdura',1.6],['huevos',.72],['leche',1.4],['fresa',.5],['patata',2.6]]},
  bar:{tapa:[['salchicha',.35],['tomate',.25]]}, hotel:{desayuno:[['huevos',.5],['mermelada',.25]]},
};
const PLOTS = {A:{n:'La Huerta', x:-35.6, z:8, w:8.6, d:9, c:0}, B:{n:'La Vega', x:-25.2, z:22, w:10, d:12, c:0}, C:{n:'El Llano', x:-35.8, z:21.6, w:9, d:11.4, c:1800}, D:{n:'El Molino', x:-35.8, z:37.6, w:9, d:11, c:2400}, E:{n:'La Hoya', x:-50.6, z:21.8, w:14, d:12, c:3200}, F:{n:'Los Pinos', x:-51, z:-9.8, w:14, d:9, c:4000}};
// Puesto en la entrada de la finca. BASKET: lo que se lleva cada persona de cada cosa
const STAND = {h0:9, h1:20, base:80, k:[1.3,1.55,1.9], pull:[1.22,1,.66], n:['Barato','Normal','Caro']}, BASKET = {brote:.3, verdura:.9, patata:1.6, tomate:1, fresa:.45, huevos:.7, leche:.9, carne:.5, salchicha:4, salsa:.6, mermelada:.35};
// Un huerto pequeño da SMALL veces lo que una parcela entera, y se trabaja en la mitad de tiempo
const SMALL = .4, WIDE = {c:[400,650,950], s:[45,90,150]};
const YARD = {x:-25.6, z:8};
const BARNS = {
  gallinero:{n:'Gallinero', c:[1500,2600,5000], s:[60,600,2400], cap:[0,100,200,400], d:'Gallinas camperas: huevos todos los días.', e:n => `Caben ${n} gallinas`},
  pocilga:{n:'Pocilga', c:[3800,6500,11000], s:[180,2700,7200], cap:[0,12,24,48], d:'Cerdos que en 6 días dan unos 85 kg de carne cada uno.', e:n => `Caben ${n} cerdos`},
  establo:{n:'Establo', c:[3000,3500,6500], s:[180,2700,7200], cap:[0,6,12,24], d:'Vacas en el prado: leche todos los días.', e:n => `Caben ${n} vacas`},
  obrador:{n:'Obrador de embutidos', c:[4600,7000,11000], s:[240,3600,7200], cap:[0,120,240,440], d:'Convierte tu carne en salchichas: 8 por kilo.', e:n => `Hasta ${n} kg de carne al día`},
  conservera:{n:'Obrador de conservas', c:[2800,6000,9500], s:[180,2700,7200], cap:[0,90,200,420], d:'Hace botes de tomate y de mermelada: valen más y no se estropean.', e:n => `Hasta ${n} kg de fruta al día`},
  granero:{n:'Granero', c:[1000,2600,5000], s:[60,1200,3600], cap:[3000,5400,9000,15000], d:'Más sitio para guardar y vender cuando el precio sea bueno.', e:n => `Caben ${n} kg`},
  tractor:{n:'Tractor', c:[3000], s:[30], cap:[0,1], d:'Cosechas un 20 % mayores, y sembrar y recoger lleva la mitad de horas.', e:() => 'Un 20 % más de cosecha y la mitad de horas'},
  riego:{n:'Riego por goteo', c:[2200], s:[120], cap:[0,1], d:'Las parcelas se riegan solas.', e:() => 'No hace falta regar'},
};
// Con la finca heredada, los edificios son modestos y el primer nivel sale más barato
const HEIRK = .3, BARN_LV = {gallinero:'gente', granero:'gente', tractor:'maquinas', riego:'maquinas', pocilga:'taller', establo:'vacas', obrador:'taller', conservera:'taller'};
const CROP_LV = {trigo:'gente', maiz:'gente', tomate:'gente', fresa:'maquinas'};
const JARS = {tomate:['salsa',1], fresa:['mermelada',1.5]};   // botes por kilo
const BOSS = {pay:60, up:1.08, h1:18};
// Los tres puestos de la finca: uno por persona, y cada uno deja resuelto lo suyo
const POSTS = {puesto:{n:'Venta', pay:42, d:'Cobra en el puesto y vende lo que sobra al mayorista.'}, campo:{n:'Tierras', pay:54, d:'Riega, cura, recoge y vuelve a sembrar.'}, animales:{n:'Animales', pay:36, d:'Recoge los huevos, ordeña las vacas y saca los cerdos cuando están listos.'}};
// Lo que aumenta cada cosecha labrando con tractor
const PLOW = 1.2;
const FARM_COST = 9500, HEN = 9, PIG = 70, PIGD = 6, PIGKG = 85, COW = 300, MILK = 34, COWEAT = 14, FEEDP = .38, HOURS = {siembra:1.5, riego:.5, cosecha:2, cura:.5, huevos:.5, cerdos:1, leche:1}, HAND = 52, SHIP = {c:14, kg:800, h:2};
if (typeof module !== 'undefined') module.exports = {CROP_LV,BARN_LV,JARS,BOSS,POSTS,STAND,BASKET,SMALL,WIDE,CROPS,GOODS,USES,PLOTS,YARD,BARNS,FARM_COST,HEN,PIG,PIGD,PIGKG,COW,MILK,COWEAT,FEEDP,HOURS,HAND,SHIP};

// X: lo que necesita de sim.js
const makeFarm = X => {
const {trip,shipFee,home,top,money,say,eur,clamp,day,need,dayNeed,itemCost,store,held,gainXp,zero,sums,name,stopped,event} = X, R = Math.random, nf = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'.');
const trips = [];                                  // furgonetas que salen, para la maqueta
const on = S => S.lvl>=need(S,'granja');
const plot = () => ({crop:null, g:0, w:.7, q:0, n:0, last:null, pest:0, ripe:0, plan:null});
const book = (S,n,k,u,q) => { money(S,n,k,S.farm,q); if (BOOK[k.split(':')[0]].z!==2) S.week.profit += n; };
const barn = (S,k) => S.farm ? S.farm.up[k]||0 : 0, cap = (S,k) => Math.max(BARNS[k].cap[barn(S,k)], k==='gallinero'&&S.farm&&S.farm.heir ? 20 : 0);
const stored = F => Object.entries(F.stock).reduce((s,[k,n]) => s+n*GOODS[k].kg,0), roomLeft = S => Math.max(0,cap(S,'granero')-stored(S.farm));
const pigs = F => F.pigs.reduce((s,p) => s+p.n,0), feedDay = F => F.hens*.8+pigs(F)*13+F.cows*COWEAT;
// Lo que cabe en el tanque: día y medio de leche
const tank = F => F.cows*MILK*1.5;

function buy(S,label) {
  if (S.farm) return {ok:false,msg:''}; if (!on(S)) return {ok:false,msg:`La finca llega con el nivel ${need(S,'granja')}`}; if (S.cash<FARM_COST) return {ok:false,msg:'No te llega el dinero'};
  const F = fresh(S,label||'Finca La Vega',FARM_COST); book(S,-FARM_COST,'prop'); S.flags.farm = 1; S.dirty = 1; return {ok:true,msg:`${F.label} ya es tuya`};
}
const stand = () => ({on:1, tier:1, fame:.4, all:0, n:0, v:0, out:0, last:null});
function fresh(S,label,paid) {
  const F = S.farm = {id:'farm', type:'finca', lot:null, label, since:day(S), paid, keep:{}, stand:stand(), mk:null, plots:{A:plot(),B:plot()}, up:{gallinero:0,pocilga:0,establo:0,obrador:0,conservera:0,granero:0,riego:0,tractor:0}, work:null, hens:0, nest:0, pigs:[], cows:0, milk:0, jobs:[], feedOk:1, make:1, jars:1, boss:null, deal:{sell:0,first:null}, posts:1, picked:0, flow:{}, flows:[], pigAuto:0, stock:{}, used:0, staff:[], price:{}, press:{}, auto:{}, today:zero(), hist:[], wk:0, out:{}, next:{}};
  for (const k in GOODS) { F.stock[k] = 0; F.price[k] = .92+R()*.16; F.press[k] = 0; } S.dirty = 1; return F;
}
// La finca con la que se empieza: tres huertos pequeños, un corral con 20 gallinas y una cosecha a punto
function heir(S) {
  const F = fresh(S,'La finca de la abuela',0); F.heir = 1; F.hens = 20; F.nest = 9; F.stock.pienso = 60; F.plots.C = plot(); for (const k in F.plots) F.plots[k].k = SMALL; Object.assign(F.plots.A,{crop:'verdura', g:1, w:.6, q:.8, n:1}); S.flags.farm = 1; return F;
}
// Ampliar un huerto pequeño a parcela entera
const smallOnes = F => Object.keys(F.plots).filter(k => F.plots[k].k), wideCost = S => WIDE.c[Math.max(0,3-smallOnes(S.farm).length)], wideSecs = S => WIDE.s[Math.max(0,3-smallOnes(S.farm).length)];
function widen(S,id) { const F = S.farm, P = F.plots[id], c = wideCost(S); if (!P||!P.k) return {ok:false,msg:''}; if (F.work) return {ok:false,msg:'Ya hay una obra en la finca'}; if (S.cash<c) return {ok:false,msg:'No te llega el dinero'}; const s = wideSecs(S); book(S,-c,'works'); F.paid += c; F.work = {kind:'finca', k:'plot-'+id, from:S.now, end:S.now+s*1000}; S.flags.wide = 1; S.dirty = 1; return {ok:true,msg:`Empiezan a roturar ${PLOTS[id].n}`}; }
// ---------- Horas de trabajo: las tuyas y las de los jornaleros ----------
const myHours = S => S.me==='farm' ? 10 : 4, left = S => Math.max(0,myHours(S)-S.farm.used);
const hoursFor = (S,k,id,c) => { const P = id&&S.farm.plots[id], x = c||(P&&P.crop); return HOURS[k]*((k==='siembra'||k==='cosecha')&&barn(S,'tractor')?.5:1)*(P&&P.k?.5:1)*(x&&(k==='siembra'||k==='cosecha')?CROPS[x].hr||1:1); };
// ---------- Tareas ----------
// Cada persona hace una sola cosa a la vez y está ocupada hasta que la acaba. El resultado llega al terminar, no al pedirlo.
// F.jobs: k tarea, p parcela, c cultivo, h horas que lleva, d horas hechas, w quién (0 = tú), pay lo ya pagado, re volver a sembrar, e aviso al que responde.
// Lo que pidas de más espera en tu cola. De noche (de 0 a 6) nadie trabaja: se sigue por la mañana
const mineOf = F => F.jobs.filter(j => !j.w), nowOf = (F,w) => F.jobs.find(j => j.w===w), active = (F,j) => nowOf(F,j.w)===j;
const PAIR = {riego:'cura', cura:'riego'}, taken = (F,p,k) => F.jobs.some(j => j.p===p&&!(k&&PAIR[k]===j.k)), doing = (S,k) => !!S.farm&&S.farm.jobs.some(j => j.k===k);
const waitOf = F => mineOf(F).reduce((s,j) => s+j.h-j.d,0), awake = S => S.t%DAYH+H0<24;
// Estás con algo de la finca ahora mismo, así que no puedes atender en otro sitio
const mine = S => !!S.farm&&awake(S)&&!!nowOf(S.farm,0);
const DO = {siembra:['Sembrar','Sembrando'], riego:['Regar','Regando'], cosecha:['Cosechar','Cosechando'], cura:['Tratar la plaga','Tratando la plaga'], huevos:['Recoger huevos','Recogiendo huevos'], cerdos:['Sacar los cerdos','Sacando los cerdos'], leche:['Ordeñar las vacas','Ordeñando las vacas']};
const jobName = (j,now) => (j.n||DO[j.k][now?1:0]+(j.c?` ${CROPS[j.c].n.toLowerCase()}`:''))+(j.p?` en ${PLOTS[j.p].n}`:'');
const span = h => { const m = Math.max(5,Math.round(h*12)*5), a = Math.floor(m/60), r = m%60; return a ? `${a} h${r?` ${r} min`:''}` : `${r} min`; };
// who: quién la hace, si no eres tú. Tus tareas salen de tus horas del día
function begin(S,k,who,p,c,pay,x) {
  const F = S.farm, h = hoursFor(S,k,p,c); if (!who) { if (left(S)+1e-9<h) return {ok:false,msg:S.me==='farm'?'Hoy ya no te quedan horas. Alguien en las tierras te ayudaría':'No te quedan horas hoy. Trabaja un día en la finca o contrata a alguien'}; F.used += h; }
  if (pay) book(S,-pay,'seed'); const ahead = who ? 0 : waitOf(F), j = {id:'t'+S.seq++, k, p:p||null, c:c||null, h, d:0, w:who||0, pay:pay||0, ...x}; F.jobs.push(j); S.dirty = 1;
  return {ok:true, j, msg:ahead ? `En cola: ${jobName(j).replace(/^./,l => l.toLowerCase())}. Empiezas en ${span(ahead)}` : `${jobName(j,1)}: ${awake(S)?span(h):'empiezas a las 6'}`};
}
// Un aviso que te ocupa unas horas: se hace en cuanto acabes lo que tengas entre manos
function errand(S,n,h,e) { const F = S.farm, i = F.jobs.findIndex(j => !j.w), j = {id:'t'+S.seq++, k:'aviso', p:null, c:null, h, d:0, w:0, pay:0, n, e}; F.used += h; F.jobs.splice(i<0?F.jobs.length:i+1,0,j); S.dirty = 1; return `${n}: ${i<0?`te lleva ${span(h)}`:'te pones en cuanto acabes lo de ahora'}`; }
function cancel(S,id) { const F = S.farm, j = F.jobs.find(x => x.id===id); if (!j||j.k==='aviso') return {ok:false,msg:''}; F.jobs = F.jobs.filter(x => x!==j); if (!j.w) F.used = Math.max(0,F.used-(j.h-j.d)); if (j.pay) book(S,j.pay,'seed'); S.dirty = 1; return {ok:true,msg:'Tarea quitada'}; }
const FINISH = {
  siembra(S,j,P) { if (!P||P.crop) return null; Object.assign(P,{crop:j.c, g:0, w:Math.max(P.w,.55), q:0, n:0, pest:0, ripe:0}); S.flags.sow = 1; return `${PLOTS[j.p].n}: ${CROPS[j.c].n.toLowerCase()} en la tierra, listo en ${daysTxt(CROPS[j.c].d)}`; },
  riego(S,j,P) { if (!P) return null; P.w = 1; S.flags.water = 1; return `${PLOTS[j.p].n}: regado`; },
  cura(S,j,P) { if (!P) return null; P.pest = 0; return `${PLOTS[j.p].n}: plaga controlada`; },
  cosecha(S,j,P) { if (!P||!P.crop||P.g<1) return null; const c = P.crop, k = goodOf(c), n = yieldOf(P); put(S,k,n); P.last = c; P.crop = null; P.g = P.ripe = 0; P.pest = 0; S.flags.crop = 1; S.farm.picked = (S.farm.picked||0)+1; gainXp(S,5);
    if (j.re) { const r = sow(S,j.p,c); if (r.ok) { const F = S.farm; F.jobs = [r.j,...F.jobs.filter(x => x!==r.j)]; } else say(`${PLOTS[j.p].n} se queda sin sembrar. ${r.msg}`,'bad'); }
    return `${PLOTS[j.p].n}: ${nf(n)} ${GOODS[k].u} de ${GOODS[k].n.toLowerCase()}`; },
  huevos(S) { const F = S.farm, n = F.nest; F.nest = 0; put(S,'huevos',n); S.flags.eggs = 1; return `${nf(n)} docenas de huevos`; },
  leche(S) { const F = S.farm, n = F.milk; F.milk = 0; put(S,'leche',n); S.flags.milk = 1; return `${nf(n)} litros de leche`; },
  cerdos(S) { const F = S.farm, n = fat(F); if (!n) return null; F.pigs = F.pigs.filter(p => p.g<1); put(S,'carne',n*PIGKG); if (F.pigAuto) buyPigs(S,n); return `${nf(n*PIGKG)} kg de carne`; },
  aviso(S,j) { return event(S,j.e); },
};
function finish(S,j,off) { const F = S.farm; F.jobs = F.jobs.filter(x => x!==j); S.dirty = 1; const m = FINISH[j.k](S,j,j.p&&F.plots[j.p]); if (m===null&&j.pay) book(S,j.pay,'seed'); if (m&&!j.w&&!off) say(m,'good'); }
const at = (F,p) => F.staff.find(e => e.role===p), dayEnd = F => F.boss?BOSS.h1:16;
// El trabajo de un rato: dt horas desde las h. Quien trabaja para ti empieza tareas de 8 a 16, o a 18 con Tomasa, y acaba la que tenga a medias
function labor(S,dt,h,off) {
  const F = S.farm; if (!F||h>=24) return; buyers(S,dt,h,off);
  for (const w of [0,...F.staff.filter(e => e.role!=='puesto').map(e => e.id)]) { if (!w&&S.task) continue; let t = dt;
    for (let i=0;i<20&&t>1e-9;i++) { let j = nowOf(F,w); if (!j) { if (!w||h<8||h>=dayEnd(F)) break; const e = F.staff.find(x => x.id===w); if ((e.chk||0)>S.t&&(e.chk||0)<S.t+1) break; const n = todo(S,e.role); if (n) n(w); j = nowOf(F,w); if (!j) { e.chk = S.t+.25; break; } }
      const u = Math.min(t,j.h-j.d); j.d += u; t -= u; if (j.d>=j.h-1e-9) finish(S,j,off); } }
}

// ---------- Parcelas ----------
const yieldOf = (P) => { const c = CROPS[P.crop]; return c.y*(P.k||1)*(P.n?P.q/P.n:1)*(P.ripe>36?Math.max(.3,1-(P.ripe-36)/24*.09):1); };
const seedOf = (P,c) => Math.round(CROPS[c].seed*(P.k||1)), daysTxt = d => d<1 ? `unas ${Math.round(d*24)} horas` : `${String(d).replace('.',',')} días`;
const grows = (S,c) => !CROP_LV[c]||S.lvl>=need(S,CROP_LV[c]);
const goodOf = c => CROPS[c].good||c;
function sow(S,id,c,who) {
  const F = S.farm, P = F.plots[id], C = CROPS[c]; if (!grows(S,c)) return {ok:false,msg:`Llega con el nivel ${need(S,CROP_LV[c])}`}; if (!P||P.crop) return {ok:false,msg:'Ahí ya hay algo sembrado'}; if (taken(F,id)) return BUSY; if (S.cash<seedOf(P,c)) return {ok:false,msg:'No te llega para la semilla'};
  return begin(S,'siembra',who,id,c,seedOf(P,c));
}
const BUSY = {ok:false,msg:'Ya hay una tarea pedida ahí'};
function water(S,id,who) { const F = S.farm, P = F.plots[id]; if (!P) return {ok:false,msg:''}; if (P.w>.9) return {ok:false,msg:'La tierra ya está húmeda'}; return taken(F,id,'riego') ? BUSY : begin(S,'riego',who,id); }
function cure(S,id,who) { const F = S.farm, P = F.plots[id], c = P&&P.k?15:45; if (!P||!P.pest) return {ok:false,msg:''}; if (taken(F,id,'cura')) return BUSY; if (S.cash<c) return {ok:false,msg:'No te llega el dinero'}; return begin(S,'cura',who,id,null,c); }
function put(S,k,n) { const F = S.farm, kg = GOODS[k].kg, fit = Math.min(n,roomLeft(S)/kg), rest = n-fit; F.stock[k] += fit; if (rest>.5) { const v = rest*priceOf(S,k)*.85; book(S,v,'f:'+k,0,rest); say(`No cabía todo en el granero: ${nf(rest)} ${GOODS[k].u} de ${GOODS[k].n.toLowerCase()} vendidos en el campo por ${eur(v)}`); } }
function harvest(S,id,who,re) { const F = S.farm, P = F.plots[id]; if (!P||!P.crop||P.g<1) return {ok:false,msg:'Todavía no está listo'}; return taken(F,id) ? BUSY : begin(S,'cosecha',who,id,null,0,re?{re:1}:null); }
function clear(S,id) { const P = S.farm.plots[id]; if (!P||!P.crop) return {ok:false,msg:''}; if (taken(S.farm,id)) return BUSY; P.last = P.crop; P.crop = null; P.g = P.ripe = P.pest = 0; S.dirty = 1; return {ok:true,msg:'Parcela limpia'}; }
function buyPlot(S,id) { const F = S.farm, c = PLOTS[id].c; if (S.lvl<need(S,'gente')) return {ok:false,msg:`Llega con el nivel ${need(S,'gente')}`}; if (F.plots[id]) return {ok:false,msg:''}; if (S.cash<c) return {ok:false,msg:'No te llega el dinero'}; book(S,-c,'prop'); F.paid += c; F.plots[id] = plot(); S.dirty = 1; return {ok:true,msg:`${PLOTS[id].n} ya es tuya`}; }
// Lo que se puede esperar de sembrar algo hoy
function forecast(S,id,c) { const C = CROPS[c], P = S.farm.plots[id]; const d = C.d, seed = seedOf(P,c), n = C.y*(P.k||1)*(barn(S,'tractor')?PLOW:1), k = goodOf(c), v = n*GOODS[k].p*S.farm.price[k]; return {days:d, n, k, v, seed, net:v-seed, day:(v-seed)/Math.max(.7,d)}; }

// ---------- Animales ----------
function buyHens(S,n) { const F = S.farm; n = Math.min(n,cap(S,'gallinero')-F.hens); if (n<1) return {ok:false,msg:'No caben más gallinas'}; if (S.cash<n*HEN) return {ok:false,msg:'No te llega el dinero'}; book(S,-n*HEN,'works'); F.hens += n; S.flags.hens = 1; S.dirty = 1; return {ok:true,msg:`${n} gallinas nuevas`}; }
function buyPigs(S,n) { const F = S.farm; n = Math.min(n,cap(S,'pocilga')-pigs(F)); if (n<1) return {ok:false,msg:'No caben más cerdos'}; if (S.cash<n*PIG) return {ok:false,msg:'No te llega el dinero'}; book(S,-n*PIG,'animal'); F.pigs.push({n,g:0}); S.dirty = 1; return {ok:true,msg:`${n} lechones nuevos`}; }
function buyCows(S,n) { const F = S.farm; n = Math.min(n,cap(S,'establo')-F.cows); if (n<1) return {ok:false,msg:'No caben más vacas'}; if (S.cash<n*COW) return {ok:false,msg:'No te llega el dinero'}; book(S,-n*COW,'works'); F.cows += n; S.dirty = 1; return {ok:true,msg:n>1?`${n} vacas nuevas en el prado`:'Una vaca nueva en el prado'}; }
function milk(S,who) { const F = S.farm; if (F.milk<5) return {ok:false,msg:'Aún no hay leche'}; return doing(S,'leche') ? BUSY : begin(S,'leche',who); }
function eggs(S,who) { const F = S.farm; if (F.nest<1) return {ok:false,msg:'Aún no hay huevos'}; return doing(S,'huevos') ? BUSY : begin(S,'huevos',who); }
const fat = F => F.pigs.filter(p => p.g>=1).reduce((s,p) => s+p.n,0);
function slaughter(S,who) { if (!fat(S.farm)) return {ok:false,msg:'Aún no han crecido'}; return doing(S,'cerdos') ? BUSY : begin(S,'cerdos',who); }
function buyFeed(S,kg) { const F = S.farm; kg = Math.min(kg,roomLeft(S)); if (kg<1) return {ok:false,msg:'No cabe más en el granero'}; const c = kg*FEEDP; if (S.cash<c) return {ok:false,msg:'No te llega el dinero'}; book(S,-c,'feed'); F.stock.pienso += kg; return {ok:true,msg:`${nf(kg)} kg de pienso`}; }

// ---------- Obras ----------
const buildCost = (S,k) => Math.round((BARNS[k].c[barn(S,k)]||0)*(S.farm.heir&&!barn(S,k)?HEIRK:1)/10)*10, buildSecs = (S,k) => Math.round(BARNS[k].s[barn(S,k)]*(1-.08*(S.perks.obra||0)));
function build(S,k) { const F = S.farm, B = BARNS[k], c = buildCost(S,k); if (S.lvl<need(S,BARN_LV[k])) return {ok:false,msg:`Llega con el nivel ${need(S,BARN_LV[k])}`}; if (barn(S,k)>=B.c.length) return {ok:false,msg:'Ya está al máximo'}; if (F.work) return {ok:false,msg:'Ya hay una obra en la finca'}; if (S.cash<c) return {ok:false,msg:'No te llega el dinero'}; book(S,-c,'works'); F.paid += c; F.work = {kind:'finca', k, from:S.now, end:S.now+buildSecs(S,k)*1000}; S.dirty = 1; return {ok:true,msg:`Empieza la obra: ${B.n.toLowerCase()}`}; }
function works(S) { const F = S.farm; if (F&&F.work&&F.work.end<=S.now) { const k = F.work.k; F.work = null; S.dirty = 1; if (k.startsWith('plot-')) { const id = k.slice(5); delete F.plots[id].k; say(`${PLOTS[id].n} ya es una parcela entera`,'good'); } else { F.up[k]++; say(`${F.label}: ${BARNS[k].n.toLowerCase()} terminado`,'good'); } } }
const workName = F => F.work.k.startsWith('plot-') ? 'ampliar '+PLOTS[F.work.k.slice(5)].n : BARNS[F.work.k].n.toLowerCase();

// ---------- Vender al mayorista ----------
const fair = (S,k) => GOODS[k].p*S.farm.price[k], deal = S => S.farm.boss?BOSS.up:1, priceOf = (S,k) => fair(S,k)*deal(S)*(1-S.farm.press[k]);
const saleOf = (S,k,n) => { const p0 = S.farm.press[k], p1 = Math.min(.5,p0+n/GOODS[k].deep*.2); return n*fair(S,k)*deal(S)*(1-(p0+p1)/2); };
const reserve = F => feedDay(F)*3;
const spareOf = (F,k) => Math.max(0,F.stock[k]-(k==='pienso'?reserve(F):0));
function sell(S,k,part=1) { const F = S.farm, n = spareOf(F,k)*part; if (n<.5) return {ok:false,msg:'No queda nada que vender'}; const v = saleOf(S,k,n); book(S,v,'f:'+k,0,n); S.stats.earned += v; F.press[k] = Math.min(.5,F.press[k]+n/GOODS[k].deep*.2); F.stock[k] -= n; F.today.sales += v; track(F,'fuera',k,n,n*fair(S,k)); S.flags.fsell = 1; return {ok:true,msg:`${nf(n)} ${GOODS[k].u} de ${GOODS[k].n.toLowerCase()}: ${eur(v)}`}; }

// ---------- El puesto ----------
const onShow = F => Object.keys(BASKET).filter(k => !F.keep[k]&&F.stock[k]>=BASKET[k]);
const standFlow = (S,n) => { const F = S.farm, s = F.stand, w = S.weather[0]; return STAND.base/(STAND.h1-STAND.h0)*s.fame*STAND.pull[s.tier]*({lluvia:.6,calor:.95,nubes:1,sol:1.1}[w])*(.55+.15*Math.min(4,n)); };
const standPrice = (S,k) => fair(S,k)*STAND.k[S.farm.stand.tier];
const openStand = (F,h) => F.stand.on&&h>=STAND.h0&&h<STAND.h1;
// Con alguien en la venta se cobra a todos. Con el juego cerrado y sin nadie, solo la mitad deja el dinero en la caja
function standHour(S,h,off) {
  const F = S.farm, s = F.stand; if (!openStand(F,h)) return; const L = onShow(F), n = standFlow(S,L.length||1); if (!L.length) { s.out += n; s.fame = Math.max(.2,s.fame-.006); return; }
  if (at(F,'puesto')) serve(S,n); else if (off) { serve(S,n/2); s.gone = (s.gone||0)+n/2; }
}
// Compradores que esperan a que les cobres: llegan en grupos, aguantan WAIT horas y, si nadie los atiende, la mitad deja el dinero en la caja y el resto se va
const WAIT = 1.5, waiting = F => (F.stand.q||[]).reduce((n,x) => n+x.n,0);
function buyers(S,dt,h,off) {
  const F = S.farm, s = F.stand, Q = s.q = s.q||[]; if (at(F,'puesto')) { if (Q.length) { serve(S,waiting(F)); s.q = []; } return; }
  const shut = off||!openStand(F,h)||!onShow(F).length; while (Q.length&&(shut||S.t-Q[0].t>=WAIT)) { const n = Q.shift().n; serve(S,n/2); s.gone = (s.gone||0)+n/2; S.dirty = 1; } if (shut) return;
  s.acc = (s.acc||0)+standFlow(S,onShow(F).length)*dt; if (s.acc>=1&&!(s.nt>S.t&&s.nt<S.t+1)) { const n = Math.floor(s.acc); Q.push({n,t:S.t}); s.acc -= n; s.nt = S.t+.3+R()*.35; S.dirty = 1; }
}
function charge(S) {
  const F = S.farm, n = F?waiting(F):0; if (!n) return {ok:false,msg:'Ahora no espera nadie'}; const v = serve(S,n); F.stand.q = []; F.stand.hand = (F.stand.hand||0)+n; gainXp(S,n*.2); S.dirty = 1; return {ok:true,n,v};
}
function serve(S,n) {
  const F = S.farm, s = F.stand, L = onShow(F); if (!L.length||!n) return 0; let v = 0; for (const k of L) { const q = Math.min(F.stock[k],n*BASKET[k]*Math.min(1,2.1/L.length)), m = q*standPrice(S,k); F.stock[k] -= q; v += m; book(S,m,'f:'+k,0,q); track(F,'puesto',k,q,q*fair(S,k)); }
  s.n += n; s.all += n; s.v += v; F.today.sales += v; S.stats.earned += v; gainXp(S,v*.01); s.fame = Math.min(1,s.fame+.0045*n/standFlow(S,L.length)*Math.min(1,.4+L.length*.2)*[1.25,1,.6][s.tier]); return v;
}
// ---------- Envíos a tus negocios ----------
const takers = S => S.biz.filter(b => USES[b.type]&&!(b.work&&b.work.kind==='reforma'));
// Qué se mandaría para tantos días. val: lo que vale a precio de mayorista. old: lo que cobraría el proveedor. part: qué parte de cada cosa le toca, si no llega para todos
const perDay = (S,b,it,N) => b.type==='panaderia' ? Object.entries(b.bakePlan).reduce((s,[k,n]) => s+n*TYPES.panaderia.products[k].use.harina,0) : N['i:'+it]||0;
const tapped = (b,it) => b.type==='cafeteria'&&it==='cafe';
function load(S,b,days,part,all) {
  const F = S.farm, N = dayNeed(S,b), L = [], left = {}; let room = Math.max(0,store(S,b)-held(b)), kg = 0, val = 0, old = 0;
  for (const it in USES[b.type]) { if (tapped(b,it)) continue; let want = Math.min(room,Math.ceil(perDay(S,b,it,N)*days*1.08-b.stock[it]-b.orders.filter(o => o.k===it).reduce((s,o) => s+o.q,0)));
    for (const [k,r] of USES[b.type][it]) { if (want<1) break; const have = all ? 1e9 : left[k]===undefined ? F.stock[k]*(part&&part[k]!==undefined?part[k]:1) : left[k], q = Math.floor(Math.min(want,have/r)); if (q<1) continue; left[k] = have-q*r; want -= q; room -= q; const p = Math.min(fair(S,k)*r,itemCost(S,b,it)*.92); L.push({it,k,q,n:q*r,p}); kg += q*r*GOODS[k].kg; val += q*p; old += q*itemCost(S,b,it); } }
  // La leche del café va a su propio tanque: no quita sitio en el almacén y se gasta antes que lo comprado
  if (tapped(b,'cafe')&&!home(S,b)) { const k = 'leche', r = USES.cafeteria.cafe[0][1], have = all ? 1e9 : F.stock[k]*(part&&part[k]!==undefined?part[k]:1), q = Math.floor(Math.min(perDay(S,b,'cafe',N)*days*1.08-(b.tap||0),have/r)); if (q>=1) { const p = Math.min(fair(S,k)*r,itemCost(S,b,'cafe')*.92); L.push({it:'cafe',k,q,n:q*r,p,tap:1}); kg += q*r*GOODS[k].kg; val += q*p; old += q*itemCost(S,b,'cafe'); } }
  const vans = home(S,b) ? 0 : Math.ceil(kg/SHIP.kg); return {L, kg, val, old, vans, cost:vans*shipFee(S), save:old-val};
}
// Apunta a dónde va lo que sale de la finca: un negocio, «puesto» o «fuera»
function track(F,to,k,n,v,save) { const o = F.flow[to] = F.flow[to]||{v:0,save:0,g:{},i:{}}; o.v += v; o.save += save||0; o.g[k] = (o.g[k]||0)+n; return o; }
function ship(S,b,days,part) {
  const F = S.farm, x = load(S,b,days,part), near = home(S,b); if (!x.L.length) return {ok:false,msg:'No hay en la finca nada que le haga falta'}; if (S.cash<x.cost) return {ok:false,msg:'No te llega para el transporte'};
  if (x.cost) { money(S,-x.cost,shipFee(S)<SHIP.c?'van':'deliv',b); trip(S,x.vans,x.cost); } S.week.profit -= x.cost; b.today.stock += x.cost+x.val;
  for (const l of x.L) { F.stock[l.k] = Math.max(0,F.stock[l.k]-l.n); money(S,-l.q*l.p,'s:'+l.it,b,l.q); money(S,l.q*l.p,'own',F); if (l.tap) b.tap = (b.tap||0)+l.q; else b.orders.push({k:l.it,q:l.q,at:S.t+(near?.3:SHIP.h),own:1}); F.today.sales += l.q*l.p; const o = track(F,b.id,l.k,l.n,l.n*fair(S,l.k)); o.i[l.it] = (o.i[l.it]||0)+l.q; }
  F.flow[b.id].save += x.save-x.cost; b.fresh = S.t+days*DAYH+SHIP.h; F.sent = (F.sent||0)+x.vans; F.saved = (F.saved||0)+x.save-x.cost; S.flags.ship = 1; if (near) return {ok:true,msg:`${name(b)} cargado en la finca`,x}; S.flags.ship2 = 1; trips.push(b.id); return {ok:true,msg:`Sale una furgoneta hacia ${name(b)}`,x};
}
// Reparto de cada mañana, solo: primero lo que gastan tus negocios. Si no llega para todos, a partes iguales (o antes al que hayas dicho). Lo que falte se compra al proveedor
function deliver(S) {
  const F = S.farm, T = takers(S).filter(b => !stopped(S,b)), due = T.filter(b => day(S)>=(F.next[b.id]||0)), want = {}; if (!due.length) return;
  const need1 = (b,o) => { const N = dayNeed(S,b); for (const it in USES[b.type]) for (const [k,r] of USES[b.type][it]) { o[k] = (o[k]||0)+perDay(S,b,it,N)*r*1.08; if (F.stock[k]>r) break; } };
  for (const b of T) need1(b,want); const part = {}; for (const k in want) part[k] = Math.min(1,F.stock[k]/Math.max(.01,want[k])); due.sort((a,b) => (b.id===F.deal.first)-(a.id===F.deal.first)); const stock0 = {...F.stock};
  for (const b of due) { const mine = {}, sh = {}; need1(b,mine); for (const k in mine) sh[k] = b.id===F.deal.first||part[k]>=1 ? 1 : clamp(stock0[k]*mine[k]/want[k]/Math.max(.01,F.stock[k]));
    let best = 0, bv = home(S,b) ? -1 : 0; for (let d=1;d<=(home(S,b)?1:3);d++) { const x = load(S,b,d,sh), v = (x.save-x.cost)/d; if (x.L.length&&v>bv) { bv = v; best = d; } }
    if (best) { const r = ship(S,b,best,sh); F.next[b.id] = day(S)+(r.ok?best:1); }
    top(S,b); }
}
// Cada cuánto necesita y cuánto le llega. Sale de los últimos días
function flows(S) {
  const F = S.farm, D = [F.flow,...F.flows.slice(-3)], n = Math.max(1,D.length-(S.t%DAYH<4&&D.length>1?1:.0)), sum = {}; let all = 0;
  for (const f of D) for (const to in f) { const o = sum[to] = sum[to]||{to,v:0,save:0,g:{},i:{},days:0}; o.v += f[to].v; o.save += f[to].save; o.days++; all += f[to].v; for (const k in f[to].g) o.g[k] = (o.g[k]||0)+f[to].g[k]; for (const k in f[to].i) o.i[k] = (o.i[k]||0)+f[to].i[k]; }
  for (const b of takers(S)) { const o = sum[b.id] = sum[b.id]||{to:b.id,v:0,save:0,g:{},i:{}}; o.biz = b; const N = dayNeed(S,b), d = Math.max(1,Math.min(n,day(S)-b.since+1)); let has = 0, full = 0; o.cov = {}; for (const it in USES[b.type]) { const w = perDay(S,b,it,N), c = TYPES[b.type].items[it].c, got = Math.min(w,(o.i[it]||0)/d); if (w<.01) continue; o.cov[it] = got/w; has += got*c; full += w*c; } o.cover = full ? has/full : 0; }
  return {all, n, list:Object.values(sum).filter(o => o.biz||o.to==='puesto'||o.to==='fuera'||o.v>0).map(o => ({...o, part:all?o.v/all:0})).sort((a,b) => !!b.biz-!!a.biz||b.v-a.v)};
}
// Lo que sobra cada mañana: se guarda para el puesto, para los negocios y para los obradores, y el resto va al mayorista
function surplus(S) {
  const F = S.farm, T = takers(S); for (const k in GOODS) { if (k==='pienso'||F.auto[k]) continue; let keep = F.stand.on&&BASKET[k]&&!F.keep[k] ? standFlow(S,3)*(STAND.h1-STAND.h0)*BASKET[k]*(GOODS[k].rot>.2?1:1.6) : 0;
    for (const b of T) for (const it in USES[b.type]) for (const [g,r] of USES[b.type][it]) if (g===k) keep += (dayNeed(S,b)['i:'+it]||0)*r*1.5;
    if (JARS[k]&&F.jars) keep += cap(S,'conservera')*1.5; if (k==='carne'&&F.make) keep += cap(S,'obrador')*2; const n = F.stock[k]-keep; if (n<=GOODS[k].deep*.01) continue;
    // Lo que aguanta espera a un precio normal, si hay sitio
    if (GOODS[k].rot<.02&&F.price[k]<.95&&stored(F)<cap(S,'granero')*.6) continue; sell(S,k,n/F.stock[k]); }
}

// ---------- Capataz ----------
// No ocupa ninguno de los tres puestos: los organiza. Elige qué sembrar, repone animales y pienso, saca más al mayorista y alarga la jornada
function hireBoss(S) { const F = S.farm; if (F.boss) return {ok:false,msg:''}; if (S.lvl<need(S,'capataz')) return {ok:false,msg:`Llega con el nivel ${need(S,'capataz')}`}; F.boss = {id:'cap', n:'Tomasa', look:412, pay:BOSS.pay}; F.deal.sell = 1; F.feedOk = 1; F.pigAuto = 1; S.flags.boss = 1; S.flags.hand = 1; S.dirty = 1; return {ok:true,msg:'Tomasa organiza la finca desde hoy'}; }
function fireBoss(S) { quit(S,S.farm.boss&&S.farm.boss.id); S.farm.boss = null; return {ok:true,msg:'Vuelves a llevar tú la finca'}; }
// Qué sembrar: lo que más deja, sin repetir demasiado, o antes lo que gastan tus negocios
function choose(S,id) {
  const F = S.farm, used = {}, want = {}; for (const P of Object.values(F.plots)) if (P.crop) used[P.crop] = (used[P.crop]||0)+(P.k||1);
  for (const b of takers(S)) for (const it in USES[b.type]) for (const [g] of USES[b.type][it]) { want[g] = 1; for (const c in JARS) if (JARS[c][0]===g&&barn(S,'conservera')) want[c] = 1; } if (F.hens>60||pigs(F)>4||F.cows>2) want.pienso = 1;
  let best = null, bv = -1e9; for (const c in CROPS) { if (!grows(S,c)) continue; const f = forecast(S,id,c), g = goodOf(c), P = F.plots[id]; let v = f.day*(1-.28*(used[c]||0))*(want[g]&&F.stock[g]<f.n*1.2?1.7:1)*(JARS[g]&&barn(S,'conservera')?1.25:1)*(1-F.press[g]); if (CROPS[c].d<1) v *= P.k?.8:.35; if (F.stock[g]>GOODS[g].deep*.8) v *= .6; if (v>bv) { bv = v; best = c; } } return best;
}
// Pone en tu cola todo lo pendiente, hasta donde lleguen tus horas. Lo que se cosecha se vuelve a sembrar igual
// Merece la pena ordeñar
const milky = F => F.cows>0&&F.milk>=tank(F)*.3;
const thirsty = P => P.crop&&P.g<1&&P.w<.35, again = (S,P) => !P.crop&&P.last;
function doAll(S) {
  const F = S.farm, L = Object.entries(F.plots), T = [], add = (f,q) => { for (const [id,P] of L) if (q(P)&&!taken(F,id)) T.push(() => f(id,P)); };
  add(id => harvest(S,id,0,1),P => P.crop&&P.g>=1); if (F.nest>=3&&!doing(S,'huevos')) T.push(() => eggs(S)); if (milky(F)&&!doing(S,'leche')) T.push(() => milk(S)); if (fat(F)&&!doing(S,'cerdos')) T.push(() => slaughter(S));
  add(id => cure(S,id),P => P.pest&&P.g<1); add(id => water(S,id),thirsty); add((id,P) => sow(S,id,P.last),P => again(S,P));
  let n = 0; for (const f of T) { const r = f(); if (!r.ok) { if (r===BUSY) continue; return n ? {ok:true,msg:`${n} ${n>1?'tareas':'tarea'} en marcha. ${r.msg}`} : r; } n++; }
  return n ? {ok:true,msg:n>1?`${n} tareas en cola: ${span(waitOf(F))} de trabajo`:'Tarea en marcha'} : {ok:false,msg:'No hay nada pendiente'};
}
const pending = S => { const F = S.farm, land = at(F,'campo'), pen = at(F,'animales'); return (land?0:Object.entries(F.plots).filter(([id,P]) => !taken(F,id)&&((P.crop&&P.g>=1)||P.pest||thirsty(P)||again(S,P))).length)+(!pen&&F.nest>=3&&!doing(S,'huevos')?1:0)+(!pen&&milky(F)&&!doing(S,'leche')?1:0)+(!pen&&fat(F)&&!doing(S,'cerdos')?1:0); };
const team = F => F.staff.length+(F.boss?1:0);
// Horas que pide la finca cada día y las que ponen quienes trabajan en ella
const beastDay = S => (S.farm.hens?.5:0)+(pigs(S.farm)?.3:0)+(S.farm.cows?2:0), workDay = S => { const F = S.farm; let h = 0; for (const id in F.plots) h += (barn(S,'riego')?0:hoursFor(S,'riego',id)*.6)+(hoursFor(S,'siembra',id,'verdura')+hoursFor(S,'cosecha',id,'verdura'))/2; return h; };
function bossDay(S) { const F = S.farm; if (!F.boss) return; const H = cap(S,'gallinero'), C = cap(S,'pocilga'); if (H-F.hens>=5&&S.cash>1200+(H-F.hens)*HEN*2) buyHens(S,H-F.hens); if (C&&!F.pigs.length&&S.cash>1500+C*PIG) buyPigs(S,Math.min(C,Math.ceil(C/2))); }

// ---------- Jornaleros ----------
const NAMES_ = ['Eusebio','Remedios','Casimiro','Pilar','Anselmo','Vicenta','Fermín','Rosario'];
function hire(S,post='campo') { const F = S.farm; if (S.lvl<need(S,'gente')) return {ok:false,msg:`Llega con el nivel ${need(S,'gente')}`}; if (at(F,post)) return {ok:false,msg:'Ese puesto ya está cubierto'}; const n = NAMES_.find(x => !F.staff.some(e => e.n===x)); F.staff.push({id:'j'+S.seq++, n, look:Math.floor(R()*999), pay:POSTS[post].pay+Math.floor(R()*5), role:post, mood:70, spd:3, care:3}); S.flags.hand = 1; if (post==='puesto') F.deal.sell = 1; S.dirty = 1; return {ok:true,msg:`${n} empieza hoy: ${POSTS[post].n.toLowerCase()}`}; }
// Cambiar a alguien de puesto. Si ya había otra persona, se cambian entre sí
function move(S,id,post) { const F = S.farm, e = F.staff.find(x => x.id===id), o = at(F,post); if (!e||e===o) return {ok:false,msg:''}; if (o) o.role = e.role; e.role = post; if (post==='puesto') F.deal.sell = 1; S.dirty = 1; return {ok:true,msg:`${e.n} pasa a ${POSTS[post].n.toLowerCase()}`}; }
function fire(S,id) { const F = S.farm; quit(S,id); F.staff = F.staff.filter(e => e.id!==id); return {ok:true,msg:'Ya no trabaja en la finca'}; }
// Lo siguiente que haría quien trabaja para ti: devuelve cómo se empieza
function todo(S,post) {
  const F = S.farm; if (post==='animales') return fat(F)&&!doing(S,'cerdos') ? w => slaughter(S,w) : F.nest>=Math.max(6,F.hens*.25)&&!doing(S,'huevos') ? w => eggs(S,w) : milky(F)&&!doing(S,'leche') ? w => milk(S,w) : null;
  const L = Object.entries(F.plots).filter(([id]) => !taken(F,id)), plan = (id,P) => P.plan||(F.boss?choose(S,id):P.last), find = f => { const x = L.find(([,P]) => f(P)); return x&&x[0]; }; let i;
  if ((i = find(P => P.crop&&P.g>=1))) return w => harvest(S,i,w);
  if ((i = find(P => P.pest))&&S.cash>60) return w => cure(S,i,w); if ((i = find(thirsty))) return w => water(S,i,w);
  for (const [id,P] of L) { if (P.crop) continue; const c = plan(id,P); if (c&&S.cash>seedOf(P,c)*1.5) return w => sow(S,id,c,w); } return null;
}
// Quien se va deja su tarea sin hacer
const quit = (S,w) => { for (const j of S.farm.jobs.filter(x => x.w===w)) cancel(S,j.id); };

// ---------- El paso del tiempo ----------
// Cada hora en punto
function tick(S,off) {
  const F = S.farm; if (!F) return; const h = S.t%DAYH+H0, w = S.weather[0], dry = {calor:1.55,sol:1,nubes:.65,lluvia:0}[w];
  for (const id in F.plots) { const P = F.plots[id]; if (w==='lluvia') P.w = Math.min(1,P.w+.12); else P.w = Math.max(0,P.w-dry*(P.crop?CROPS[P.crop].w:.5)/44); if (barn(S,'riego')) P.w = Math.max(.75,P.w); if (!P.crop) continue; const C = CROPS[P.crop];
    if (P.g>=1) { P.ripe++; continue; } { const ok = P.w>0; P.g += (ok?1:.35)/(C.d*24); P.q += (ok?1:.45)*(barn(S,'tractor')?PLOW:1)*(P.pest?.45:1); P.n++; if (P.g>=1-1e-9) { P.g = 1; S.dirty = 1; if (!off&&!at(F,'campo')) say(`${PLOTS[id].n}: ${C.n.toLowerCase()} para cosechar`,'good'); } } }
  standHour(S,h,off); watch(S,h);
  // Comer, crecer y poner
  const eat = feedDay(F)/24; if (eat) { if (F.stock.pienso<eat) { if (F.feedOk) { const r = buyFeed(S,feedDay(F)*2); if (!r.ok&&!F.hungry) say(`${F.label}: no hay pienso para los animales`,'bad'); } } F.hungry = F.stock.pienso<eat ? 1 : 0; F.stock.pienso = Math.max(0,F.stock.pienso-eat); const k = F.hungry ? .25 : 1;
    for (const p of F.pigs) { const g0 = p.g; p.g = Math.min(1,p.g+k/(PIGD*24)); if (g0<1&&p.g>=1&&!off&&!at(F,'animales')) say(`${F.label}: ${p.n} cerdos listos`,'good'); } F.nest = Math.min(F.hens*1.1,F.nest+F.hens*.5/24*k); if (F.cows) F.milk = Math.min(tank(F),F.milk+F.cows*MILK/24*k); }
  if (barn(S,'obrador')&&F.make&&h>=8&&h<18&&F.stock.carne>0) { const n = Math.min(F.stock.carne,cap(S,'obrador')/10); F.stock.carne -= n; F.stock.salchicha += n*8; book(S,-n*.4,'seed'); }
  if (barn(S,'conservera')&&F.jars&&h>=8&&h<18) { let left = cap(S,'conservera')/10; for (const k in JARS) { const [g,r] = JARS[k], n = Math.min(F.stock[k],left); if (n<.01) continue; left -= n; F.stock[k] -= n; F.stock[g] += n*r; book(S,-n*r*.35,'seed'); } }
}
// Lo que se ha descuidado hoy, para la nota del día
function watch(S,h) {
  const F = S.farm, P = Object.values(F.plots), m = F.mk = F.mk||{n:0,siembra:0,riego:0,puesto:0,animales:0}; if (h>=24) return; m.n++;
  m.siembra += P.filter(p => !p.crop||p.ripe>8).length/P.length; m.riego += P.filter(p => p.crop&&p.g<1&&p.w<=.02).length/P.length; if (F.stand.on&&h>=STAND.h0&&h<STAND.h1&&!onShow(F).length) m.puesto += 1.6; if (F.hungry||(F.hens&&F.nest>=F.hens*1.05)||(F.cows&&F.milk>=tank(F)*.98)) m.animales++;
}
function mark(S) { const m = S.farm.mk; if (!m||!m.n) return null; const k = (n,w,x) => w*clamp(m[n]/m.n*x), miss = {siembra:k('siembra',40,1.5), riego:k('riego',25,2), puesto:k('puesto',20,1.3), animales:k('animales',20,1.5)}; return {v:Math.max(0,100-Object.values(miss).reduce((a,b) => a+b,0)), miss}; }
function close(S) {
  const F = S.farm; if (!F) return; const w = wages(F); if (w) book(S,-w,'staff'); book(S,-bills(F),'bills');
  for (const k in GOODS) { F.stock[k] *= 1-GOODS[k].rot; if (F.stock[k]<.05) F.stock[k] = 0; F.price[k] = clamp(F.price[k]+(1-F.price[k])*.12+(R()+R()-1)*.13,.7,1.4); F.press[k] = Math.max(0,F.press[k]-.13); }
  const e = S.books.cur.b.farm; F.hist.push(Math.round(e?sums(e.m).net:0)); if (F.hist.length>14) F.hist.shift(); F.today = zero(); F.flows.push(F.flow); if (F.flows.length>7) F.flows.shift(); F.flow = {}; F.used = waitOf(F); F.mk = null; { const s = F.stand; s.last = {n:Math.round(s.n), v:Math.round(s.v), out:Math.round(s.out)}; s.last.gone = Math.round(s.gone||0); s.n = s.v = s.out = s.gone = 0; }
  for (const id in F.plots) { const P = F.plots[id]; if (P.crop&&!P.pest&&P.g>.1&&P.g<.9&&R()<CROPS[P.crop].pest) { P.pest = 1; say(`${PLOTS[id].n}: hay una plaga en ${CROPS[P.crop].n.toLowerCase()}`,'bad'); } }
}
const wages = F => (F.staff.reduce((s,e) => s+e.pay,0)+(F.boss?F.boss.pay:0))*(F.payK||1), bills = F => 8+Object.keys(F.plots).length*2+Math.round(F.paid*.0006);
// A las 6: salen los envíos y después se vende lo que sobre, si está puesto
function dawn(S,off) { const F = S.farm; if (!F) return; bossDay(S); deliver(S); for (const k in F.auto) if (F.auto[k]) sell(S,k); if (F.deal.sell) surplus(S); }

// ---------- Avisos, valor y venta ----------
const hourOf = S => S.t%DAYH+H0;
function alert(S) {
  const F = S.farm; if (!F) return {v:0}; const L = Object.entries(F.plots).filter(([id]) => !taken(F,id)), land = at(F,'campo'), pen = at(F,'animales'), over = land&&workDay(S)>(dayEnd(F)-8)*1.05, slow = () => ({v:1,t:`${land.n} no llega a todo${barn(S,'tractor')?barn(S,'riego')?'':': el riego le ayudaría':': con un tractor acabaría antes'}`,go:'obras'}), any = f => L.find(([,P]) => f(P)), N = i => PLOTS[i[0]].n; let x;
  // Con capataz solo se avisa de lo que no puede arreglar
  if (F.boss) { if (F.hungry&&feedDay(F)) return {v:2,t:'No hay dinero para el pienso',go:'animales'}; if (!land) return {v:1,t:'Falta alguien en las tierras',go:'gente'}; if (!pen&&(F.hens||pigs(F)||F.cows)) return {v:1,t:'Falta alguien con los animales',go:'gente'}; if (over&&!(barn(S,'tractor')&&barn(S,'riego'))) return slow(); if (stored(F)>cap(S,'granero')*.97) return {v:1,t:'El granero está lleno',go:'almacen'}; return {v:0,t:'Tomasa lo tiene todo en orden',go:'inicio'}; }
  if (F.hungry&&feedDay(F)) return {v:2,t:'Los animales no tienen pienso',go:'animales'}; if ((x = any(P => P.crop&&P.g<1&&P.w<=.02))) return {v:2,t:`${N(x)} se ha quedado sin agua`,go:'campos'}; if ((x = any(P => P.crop&&P.ripe>30))) return {v:2,t:`La cosecha de ${N(x)} se está pasando`,go:'campos'};
  if ((x = any(P => P.pest))) return {v:1,t:`Hay una plaga en ${N(x)}`,go:'campos'}; if (!land) { if ((x = any(P => P.crop&&P.g>=1))) return {v:1,t:`${N(x)} está para cosechar`,go:'campos'}; if ((x = any(P => P.crop&&P.g<1&&P.w<.25))) return {v:1,t:`${N(x)} pide agua`,go:'campos'}; } if (!pen) { if (fat(F)&&!doing(S,'cerdos')) return {v:1,t:'Hay cerdos listos',go:'animales'}; if (F.hens&&F.nest>=F.hens*.9&&!doing(S,'huevos')) return {v:1,t:'Los nidos están llenos de huevos',go:'animales'}; if (F.cows&&F.milk>=tank(F)*.8&&!doing(S,'leche')) return {v:1,t:'Hay que ordeñar las vacas',go:'animales'}; }
  if ((x = any(P => !P.crop&&!(land&&(P.plan||P.last))))) return {v:1,t:`${N(x)} está sin sembrar`,go:'campos'}; if (F.stand.on&&!onShow(F).length&&hourOf(S)>=STAND.h0&&hourOf(S)<STAND.h1) return {v:1,t:'El puesto de la entrada está vacío',go:'puesto'}; if (stored(F)>cap(S,'granero')*.94) return {v:1,t:'El granero está casi lleno',go:'almacen'}; if (over&&!(barn(S,'tractor')&&barn(S,'riego'))&&S.lvl>=need(S,'maquinas')) return slow(); return {v:0,t:'Todo en marcha',go:'inicio'};
}
const value = S => S.farm ? Math.round((S.farm.paid*.8+S.farm.hens*HEN*.5+pigs(S.farm)*PIG*.8+S.farm.cows*COW*.6)/50)*50 : 0;
function drop(S) { S.farm = null; S.flags.sold = 1; if (S.me==='farm') S.me = null; S.dirty = 1; }
function sellAll(S) { if (!S.biz.length) return {ok:false,msg:'Es lo único que tienes. Antes, monta otro negocio'}; const v = value(S), n = S.farm.label; money(S,v,'propin',S.farm); drop(S); return {ok:true,msg:`${n} vendida por ${eur(v)}`}; }
const due = F => { const m = {bills:-bills(F)}, w = wages(F); if (w) m.staff = -w; return m; };
const avg = S => { const h = S.farm ? S.farm.hist.slice(-3) : []; return h.length ? h.reduce((a,b) => a+b,0)/h.length : 0; };
function revive(S) { const F = S.farm; if (!F) return; if (!F.stand) F.stand = stand(); if (!F.keep) F.keep = {}; if (!F.jobs) F.jobs = []; delete F.bank;  if (F.boss===undefined) F.boss = null; if (F.jars===undefined) F.jars = 1; if (F.cows===undefined) F.cows = F.milk = 0; // Hasta el 23 de diciembre de 2026 había estaciones y tierra cansada: lo ya sembrado conserva los kilos que llevaba
  for (const P of Object.values(F.plots)) if ('rep' in P) { delete P.rep; if (P.crop) P.q /= {brote:1.05,verdura:1.1,patata:1.1,maiz:.951,tomate:.958,fresa:.804}[P.crop]||1; } if (F.picked===undefined) F.picked = 0;
  // Quien ya trabajaba pasa a tener puesto: primero las tierras, para que nadie deje de hacer lo que hacía. Con capataz se cubren los tres, porque antes los llevaba ella
  if (!F.posts) { F.posts = 1; for (const P of Object.values(F.plots)) if (P.crop) P.q *= {verdura:1.548,patata:1.482,trigo:1.42,maiz:1.492,tomate:1.568,fresa:1.515}[P.crop]||1; ['campo','puesto','animales'].forEach((p,i) => { if (F.staff[i]) F.staff[i].role = p; else if (F.boss) { const n = NAMES_.find(x => !F.staff.some(e => e.n===x)); F.staff.push({id:'j'+S.seq++, n, look:Math.floor(R()*999), pay:POSTS[p].pay, role:p, mood:70, spd:3, care:3}); } }); if (F.boss) { F.boss.pay = BOSS.pay; const w = at(F,'campo').id; for (const j of F.jobs) if (j.w===F.boss.id) j.w = w; } }
  for (const k in GOODS) { if (!(k in F.stock)) F.stock[k] = 0; if (!(k in F.price)) F.price[k] = 1; if (!(k in F.press)) F.press[k] = 0; } for (const k in BARNS) if (!(k in F.up)) F.up[k] = 0; }
return {labor,cancel,errand,mine,mineOf,nowOf,active,taken,doing,jobName,waitOf,span,doAll,pending,workDay,beastDay,at,dayEnd,move,charge,waiting,openStand,wages,grows,hireBoss,fireBoss,choose,team,surplus,heir,widen,wideCost,wideSecs,smallOnes,workName,seedOf,daysTxt,onShow,standFlow,standPrice,mark,home,trips,on,buy,barn,cap,stored,roomLeft,pigs,feedDay,myHours,left,hoursFor,yieldOf,goodOf,sow,water,cure,harvest,clear,buyPlot,forecast,buyHens,buyPigs,buyCows,milk,milky,tank,eggs,fat,slaughter,buyFeed,buildCost,buildSecs,build,works,fair,priceOf,saleOf,spareOf,sell,takers,load,ship,flows,deliver,hire,fire,todo,tick,close,bills,dawn,alert,value,drop,sellAll,due,avg,revive};
};
if (typeof module !== 'undefined') module.exports.makeFarm = makeFarm;
