// Dibujos. Todo se pinta por código, en unidades de casilla y mirando hacia +x.
const TAU = Math.PI*2;
const rr = (c,x,y,w,h,r) => { c.beginPath(); c.roundRect(x,y,w,h,r); };
const fillS = (c,f,s,w=.012) => { if (f) { c.fillStyle=f; c.fill(); } if (s) { c.strokeStyle=s; c.lineWidth=w; c.stroke(); } };
const circ = (c,x,y,r,f,s,w) => { c.beginPath(); c.arc(x,y,r,0,TAU); fillS(c,f,s,w); };
const line = (c,x1,y1,x2,y2,w,col) => { c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.lineWidth=w; c.strokeStyle=col; c.lineCap='round'; c.stroke(); };
function rng(seed) { return () => { seed = (seed*1664525+1013904223)>>>0; return seed/4294967296; }; }
const lg = (c,x1,y1,x2,y2,...st) => { const g=c.createLinearGradient(x1,y1,x2,y2); st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s)); return g; };

const PAL = {
  foe:  {cloth:'#59605f', dark:'#3b4141', helm:'#6d7573', helmHi:'#9aa39f', gear:'#2f3231', mark:'#c4382a'},
  ours: {cloth:'#8a7d4e', dark:'#5f5533', helm:'#a3945c', helmHi:'#cdbf86', gear:'#4a4228', mark:'#3f6ea5'},
};
const SKIN = '#c99a72';

// frame 0..3 = ciclo de paso; look = detalles por rango
function soldier(c, P, frame=0, look='') {
  const sw = [0,1,0,-1][frame]*.075;
  c.save(); c.scale(1.3,1.3);
  c.fillStyle='#26221c'; for (const k of [1,-1]) { c.beginPath(); c.ellipse(.01+sw*k, .058*k, .062,.032,0,0,TAU); c.fill(); }
  if (look!=='recluta' && look!=='capitan' && look!=='franco') { rr(c,-.155,-.085,.11,.17,.03); fillS(c,P.gear,'#1d1d18'); line(c,-.1,-.07,-.1,.07,.02,P.dark); }
  c.beginPath(); c.ellipse(-.005,0,.082,.145,0,0,TAU); fillS(c, lg(c,-.05,-.14,.05,.14,P.cloth,P.dark), '#22241f');
  if (look==='cabo') { rr(c,-.05,-.09,.1,.18,.03); fillS(c,P.gear); }
  if (look==='sargento') for (const x of [-.035,-.005,.025]) line(c,x,.105,x+.012,.14,.016,'#f0d060');
  if (look==='capitan') { line(c,-.02,-.13,.03,-.12,.03,'#f0d060'); line(c,-.02,.13,.03,.12,.03,'#f0d060'); }
  const long = look==='franco' ? .47 : look==='capitan' ? .2 : .32;
  line(c,.02,.125,.15,.05,.045,P.cloth); line(c,.02,-.125,.19,.005,.045,P.cloth);
  line(c,.03,.052,long,.012,.028,'#1b1b19'); line(c,-.01,.066,.08,.045,.04,'#4d3722');
  if (look==='franco') { line(c,.13,.04,.2,.03,.035,'#0f0f0f'); }
  circ(c,.15,.048,.022,SKIN); circ(c,.19,.012,.022,SKIN);
  const g = c.createRadialGradient(-.02,-.035,.005,.01,0,.09);
  g.addColorStop(0,P.helmHi); g.addColorStop(.55,P.helm); g.addColorStop(1,P.dark);
  if (look==='capitan') { c.beginPath(); c.ellipse(.06,0,.055,.07,0,0,TAU); c.fillStyle='#15171a'; c.fill(); circ(c,.005,0,.085,g,'#22241f'); circ(c,.005,0,.062,null,P.mark,.022); circ(c,.06,0,.013,'#f0d060'); }
  else if (look==='franco') { circ(c,.01,0,.11,P.dark,'#22241f'); const R=rng(5); for (let i=0;i<16;i++) { const a=R()*TAU; line(c,.01+Math.cos(a)*.05,Math.sin(a)*.05,.01+Math.cos(a)*.13,Math.sin(a)*.13,.014,i%2?'#7b8156':'#565b3a'); } circ(c,.01,0,.065,g); }
  else { circ(c,.012,0,.086,g,'#22241f'); if (look==='sargento') line(c,-.05,0,.07,0,.03,P.mark); if (look==='cabo') circ(c,-.045,0,.018,P.mark); }
  c.restore();
}

function camo(c, seed, cols, x,y,w,h, n=14) {
  const R=rng(seed); c.save(); c.clip();
  for (let i=0;i<n;i++) { c.beginPath(); c.ellipse(x+R()*w,y+R()*h,.05+R()*.12,.03+R()*.06,R()*3,0,TAU); c.fillStyle=cols[i%cols.length]; c.fill(); }
  c.restore();
}
function tracks(c, L, W, tw, wheels) {
  for (const k of [-1,1]) {
    const y = k>0 ? W/2-tw : -W/2;
    rr(c,-L/2,y,L,tw,.04); fillS(c,'#24231f','#121210');
    for (let x=-L/2+.03;x<L/2-.02;x+=.05) line(c,x,y+.015,x,y+tw-.015,.012,'#46433b');
  }
}
function tankHull(c, big) {
  const L=big?1.34:1.08, W=big?.82:.66, t=big?.17:.14;
  tracks(c,L,W,t);
  const y=-W/2+t*.55, h=W-t*1.1;
  c.beginPath(); c.moveTo(-L/2+.03,y); c.lineTo(L/2-.14,y); c.lineTo(L/2-.01,y+.1); c.lineTo(L/2-.01,y+h-.1); c.lineTo(L/2-.14,y+h); c.lineTo(-L/2+.03,y+h); c.closePath();
  fillS(c, lg(c,0,y,0,y+h,'#858b80','#5c6259'), '#262823',.016);
  camo(c, big?9:4, big?['#4a4f49','#6b5f4d']:['#5d6156','#777c6a'], -L/2,y,L,h, big?26:18);
  line(c,L/2-.15,y+.03,L/2-.15,y+h-.03,.014,'#33362f');
  for (let i=0;i<6;i++) line(c,-L/2+.08+i*.035,y+.07,-L/2+.08+i*.035,y+h-.07,.014,'#2b2d28');
  for (const k of [-1,1]) { circ(c,L/2-.07,k*(h/2-.07),.022,'#e8e2c0','#333'); rr(c,-L/2-.03,k*(h/2-.08)-.04,.08,.08,.02); fillS(c,'#3c3a31','#1c1b17'); }
  if (big) for (const k of [-1,1]) for (let i=0;i<5;i++) { rr(c,-L/2+.12+i*.21,k>0?W/2-.045:-W/2-.012,.19,.057,.012); fillS(c,'#6c6f63','#2a2b26'); }
}
function tankTurret(c, big) {
  const r=big?.27:.21, B=big?.86:.66;
  line(c,r*.6,0,B,0,big?.075:.055,'#2f312c'); line(c,r*.6,-.008,B-.02,-.008,big?.04:.028,'#7d8277');
  rr(c,B-.09,-.05,.1,.1,.02); fillS(c,'#4b4f47','#22241f');
  if (big) { line(c,B*.5,0,B*.6,0,.1,'#5b5f56'); }
  c.beginPath(); c.moveTo(r*1.05,-r*.42); c.lineTo(r*.4,-r); c.lineTo(-r*.9,-r*.86); c.lineTo(-r*1.25,-r*.5); c.lineTo(-r*1.25,r*.5); c.lineTo(-r*.9,r*.86); c.lineTo(r*.4,r); c.lineTo(r*1.05,r*.42); c.closePath();
  fillS(c, lg(c,-r,-r,r,r,'#a0a698','#62685d'), '#22241f',.018);
  camo(c, big?3:7, ['#6a6f62','#7f826f'], -r,-r,r*2,r*2,8);
  circ(c,-r*.15,-r*.38,r*.27,'#7e8477','#2a2c27'); circ(c,-r*.2,-r*.43,r*.13,'#a9afa0');
  circ(c,-r*.3,r*.42,r*.2,'#6d7267','#2a2c27');
  line(c,-r*1.1,r*.35,-r*1.5,r*.45,.01,'#222');
  line(c,r*.05,r*.15,r*.4,r*.15,.05,PAL.foe.mark);
}
function wheels(c, xs, W, R=.1) { for (const x of xs) for (const k of [-1,1]) { rr(c,x-R,k*W/2-.055,R*2,.11,.03); fillS(c,'#23221e','#100f0d'); } }
function apc(c) {
  wheels(c,[-.36,-.13,.12,.35],.52);
  c.beginPath(); c.moveTo(-.5,-.2); c.lineTo(-.44,-.26); c.lineTo(.3,-.26); c.lineTo(.54,-.13); c.lineTo(.54,.13); c.lineTo(.3,.26); c.lineTo(-.44,.26); c.lineTo(-.5,.2); c.closePath();
  fillS(c, lg(c,0,-.26,0,.26,'#8b9184','#5a6056'), '#262823',.016); camo(c,12,['#666b5e','#79705a'],-.5,-.26,1,.52,16);
  line(c,.3,-.25,.3,.25,.012,'#33362f'); line(c,.3,-.09,.53,0,.01,'#33362f'); line(c,.3,.09,.53,0,.01,'#33362f');
  for (const k of [-1,1]) { rr(c,-.36,k*.12-.07,.2,.14,.02); fillS(c,'#757b6e','#2f322c'); circ(c,.37,k*.13,.03,'#1f2a2e'); }
  line(c,-.05,-.17,.15,-.17,.03,PAL.foe.mark);
}
function apcTurret(c) { line(c,.05,0,.36,0,.03,'#1f201d'); circ(c,0,0,.125,lg(c,-.1,-.1,.1,.1,'#a4aa9b','#646a5f'),'#22241f',.016); circ(c,-.03,-.04,.045,'#7a8073','#2a2c27'); }
function jeep(c) {
  wheels(c,[-.24,.24],.4,.09);
  rr(c,-.38,-.19,.76,.38,.06); fillS(c, lg(c,0,-.19,0,.19,'#7d8477','#565c52'),'#23251f',.016);
  rr(c,-.32,-.15,.36,.3,.03); fillS(c,'#2d2c26');
  for (const y of [-.08,.08]) { rr(c,-.09,y-.055,.1,.11,.02); fillS(c,'#57503c'); }
  line(c,.07,-.16,.07,.16,.03,'#a9c0c4'); line(c,.12,-.1,.33,-.1,.01,'#3a3e36'); line(c,.12,.1,.33,.1,.01,'#3a3e36');
  for (const k of [-1,1]) circ(c,.36,k*.13,.025,'#efe8c4');
  c.save(); c.translate(-.03,-.08); c.scale(.62,.62); circ(c,0,0,.11,PAL.foe.helm,'#22241f'); c.restore();
  circ(c,-.22,.02,.07,PAL.foe.helm,'#22241f'); line(c,-.18,.03,.22,.05,.03,'#1b1b19'); circ(c,-.38,0,.09,'#26251f','#111'); circ(c,-.38,0,.04,'#6d7266');
}

const ENEMY_ART = {
  jeep:{body:jeep,size:1}, blindado:{body:apc,tur:apcTurret,size:1.3}, carro:{body:tankHull,tur:tankTurret,size:1.6},
  pesado:{body:c=>tankHull(c,1),tur:c=>tankTurret(c,1),size:2},
};

// ---- Defensas ----
function sandbags(c, r=.42, gap=0, n=13, seed=2) {
  const R=rng(seed);
  for (let ring=0;ring<1;ring++) for (let i=0;i<n;i++) {
    const a = gap/2+(i+.5)/n*(TAU-gap); c.save(); c.rotate(a); c.translate(r,0); c.rotate(Math.PI/2+(R()-.5)*.15);
    rr(c,-.105,-.058,.21,.116,.045); fillS(c, lg(c,0,.058,0,-.058,'#c3ad78','#8b784b'), '#4b3f24',.014);
    line(c,.075,-.03,.075,.03,.012,'#6b5b37'); c.restore();
  }
}
const pit = (c,r=.4) => { const g=c.createRadialGradient(0,0,.05,0,0,r); g.addColorStop(0,'#6b5637'); g.addColorStop(.8,'#57442a'); g.addColorStop(1,'#7a6542'); circ(c,0,0,r,g); };
function crate(c,x,y,a=0) { c.save(); c.translate(x,y); c.rotate(a); rr(c,-.08,-.055,.16,.11,.012); fillS(c,'#6b6a3a','#2f2e18'); line(c,-.03,-.05,-.03,.05,.012,'#45441f'); line(c,.03,-.05,.03,.05,.012,'#45441f'); c.restore(); }
function shells(c,x,y,n) { for (let i=0;i<n;i++) { line(c,x,y+i*.045,x+.1,y+i*.045,.03,'#b08d3e'); line(c,x+.1,y+i*.045,x+.125,y+i*.045,.022,'#51542f'); } }

const TOWER_BASE = {
  granadero: c => { pit(c); sandbags(c,.42,0,13,15); crate(c,-.22,-.18,.8); },
  llamas: c => { circ(c,0,0,.44,'#3a2f1e'); sandbags(c,.42,0,13,21); for (const y of [-.1,.1]) { rr(c,-.36,y-.075,.2,.15,.07); fillS(c,'#8e3a24','#34130b'); } },
  antiaereo: c => { circ(c,0,0,.46,'#5e4c30'); for (let i=0;i<4;i++) { c.save(); c.rotate(i*Math.PI/2+.78); line(c,.1,0,.46,0,.07,'#5e5b34'); circ(c,.46,0,.055,'#3a3920'); c.restore(); } crate(c,-.3,.28); crate(c,-.12,.38,.1); },
  fusil: c => { pit(c); sandbags(c); },
  mg: c => { pit(c); sandbags(c,.42,0,13,8); crate(c,-.2,.2,.6); },
  mortero: c => { pit(c,.42); sandbags(c,.43,0,14,4); shells(c,-.32,.1,4); },
  at: c => { circ(c,0,0,.44,'#6a573866'); c.save(); c.restore(); crate(c,-.32,.3,.3); shells(c,-.38,-.34,3); },
  artilleria: c => { circ(c,0,0,.48,'#5e4c30'); for (let i=0;i<9;i++) line(c,-.44+i*.11,-.18,-.44+i*.11,.18,.014,'#46381f'); crate(c,-.34,.34,.2); crate(c,-.34,-.35,-.2); shells(c,.18,.3,4); },
  tirador: c => { circ(c,0,0,.4,'#4c5230'); const R=rng(6); for (let i=0;i<70;i++) { const a=R()*TAU,r=.2+R()*.24; line(c,Math.cos(a)*r,Math.sin(a)*r,Math.cos(a)*(r+.07),Math.sin(a)*(r+.07),.02,['#6f7a3e','#59632f','#8a8a50'][i%3]); } },
  misiles: c => { rr(c,-.44,-.44,.88,.88,.08); fillS(c,'#7c776a','#4b483f',.02); rr(c,-.36,-.36,.72,.72,.05); fillS(c,'#8d887a'); for (const [x,y] of [[-.38,-.38],[.38,-.38],[-.38,.38],[.38,.38]]) circ(c,x,y,.025,'#3e3b33'); crate(c,-.28,.3); },
};
const O = PAL.ours;
// Parte que gira. lv de 0 a 4 cambia el aspecto. rec = retroceso 0..1
const TOWER_TOP = {
  fusil: (c,lv) => { const n=Math.min(3,1+lv), pos=[[[0,0]],[[.02,-.14],[.02,.14]],[[.1,0],[-.08,-.19],[-.08,.19]]][n-1]; for (const [x,y] of pos) { c.save(); c.translate(x,y); c.scale(.82,.82); soldier(c,O,0,lv>2?'cabo':'recluta'); c.restore(); } },
  mg: (c,lv) => { c.save(); c.translate(-.13,0); c.scale(.85,.85); soldier(c,O,0,'x'); c.restore(); line(c,.08,0,.2,.12,.022,'#2a2a26'); line(c,.08,0,.2,-.12,.022,'#2a2a26'); rr(c,-.02,-.05,.2,.1,.02); fillS(c,'#33342e','#141412'); for (const y of (lv>1?[-.03,.03]:[0])) { line(c,.15,y,.47,y,.034,'#1d1d1a'); line(c,.2,y-.006,.42,y-.006,.012,'#6b6b62'); } rr(c,.02,.05,.1,.09,.01); fillS(c,'#5c5b32','#26250f'); },
  mortero: (c,lv) => { circ(c,-.04,0,.12,'#3a3b33','#1a1a16'); line(c,-.05,0,.2,0,.11+lv*.008,'#23241f'); line(c,-.04,-.015,.18,-.015,.045,'#737667'); circ(c,.2,0,.056+lv*.004,'#0c0c0b','#5a5c50',.018); for (const y of [-.24,.24]) { c.save(); c.translate(-.13,y); c.scale(.66,.66); c.rotate(-y*3); soldier(c,O,0,'recluta'); c.restore(); } },
  at: (c,lv,rec=0) => { for (const k of [-1,1]) { line(c,-.05,k*.05,-.46,k*.2,.05,'#5e5a35'); line(c,-.46,k*.15,-.46,k*.26,.045,'#3a3820'); }
    c.save(); c.translate(-.09*rec,0); line(c,-.12,0,.62+lv*.02,0,.055,'#26271f'); line(c,-.08,-.01,.58,-.01,.024,'#8b8752'); rr(c,.56+lv*.02,-.045,.1,.09,.015); fillS(c,'#4e4c2c','#1f1e10'); rr(c,-.16,-.055,.16,.11,.02); fillS(c,'#55532f','#1f1e10'); c.restore();
    wheels(c,[.05],.44,.1); c.beginPath(); c.moveTo(.1,-.28); c.lineTo(.17,-.12); c.lineTo(.17,.12); c.lineTo(.1,.28); c.lineTo(.06,.28); c.lineTo(.11,.1); c.lineTo(.11,-.1); c.lineTo(.06,-.28); c.closePath(); fillS(c,'#8d8852','#33311b',.014);
    c.save(); c.translate(-.22,.12); c.scale(.7,.7); soldier(c,O,0,'recluta'); c.restore(); },
  artilleria: (c,lv,rec=0) => { for (const k of [-1,1]) { line(c,-.02,k*.08,-.54,k*.27,.07,'#57552f'); line(c,-.02,k*.075,-.5,k*.255,.025,'#8a8650'); rr(c,-.6,k*.29-.07,.09,.14,.02); fillS(c,'#3c3b20','#1a190c'); }
    wheels(c,[.02],.56,.14);
    c.save(); c.translate(-.13*rec,0); line(c,-.2,0,.72+lv*.03,0,.095,'#25261e'); line(c,-.15,-.018,.68,-.018,.035,'#949058'); line(c,.1,0,.36,0,.125,'#5d5a33'); rr(c,.68+lv*.03,-.07,.12,.14,.02); fillS(c,'#48472a','#1c1b0e'); rr(c,-.27,-.085,.2,.17,.025); fillS(c,'#504e2c','#1c1b0e'); c.restore();
    rr(c,.02,-.25,.07,.5,.02); fillS(c,'#8d8852','#33311b',.014);
    for (const [x,y] of [[-.26,-.36],[-.36,.02]]) { c.save(); c.translate(x,y); c.scale(.66,.66); soldier(c,O,0,'recluta'); c.restore(); } },
  tirador: (c,lv) => { c.save(); c.translate(-.06,0); soldier(c,{...O,cloth:'#6c7040',dark:'#474b28',helm:'#757a48'},0,'franco'); c.restore(); if (lv>1) { c.save(); c.translate(-.16,.2); c.scale(.75,.75); soldier(c,O,0,'recluta'); c.restore(); } },
  misiles: (c,lv,rec=0) => { circ(c,0,0,.25,'#4d4c2d','#1f1e10',.016); rr(c,-.26,-.25,.56,.5,.04); fillS(c,lg(c,0,-.25,0,.25,'#8d8852','#5e5b34'),'#29280f',.018); const n=lv>1?4:lv>0?3:2; for (let i=0;i<n;i++) { const y=-.19+(i+.5)*.38/n; line(c,-.18,y,.3,y,.3/n,'#33321c'); circ(c,.3,y,.12/n+.012,'#0f0f0c'); if (rec<.6) { c.beginPath(); c.moveTo(.4,y); c.lineTo(.3,y-.1/n-.01); c.lineTo(.3,y+.1/n+.01); c.fillStyle='#d9d4bd'; c.fill(); } } line(c,-.2,-.25,-.2,.25,.02,PAL.ours.mark); },
};
Object.assign(TOWER_TOP, {
  granadero: (c,lv) => { for (const [x,y] of lv>1?[[0,-.14],[0,.14]]:[[0,0]]) { c.save(); c.translate(x,y); soldier(c,O,0,'x'); line(c,.12,.05,.36,.02,.07,'#34352c'); line(c,.14,.04,.34,.012,.025,'#7e8068'); circ(c,.19,.05,.05,'#4a4930','#1d1c12'); c.restore(); } },
  llamas: (c,lv) => { c.save(); c.translate(-.08,0); soldier(c,O,0,'recluta'); for (const y of [-.05,.05]) { rr(c,-.2,y-.045,.16,.09,.04); fillS(c,'#a8452b','#34130b'); } c.restore(); line(c,.05,.05,.44+lv*.015,.01,.05,'#2b2a24'); line(c,.38,.012,.46+lv*.015,.008,.07,'#8a8576'); circ(c,.47+lv*.015,.008,.025,'#ffb03a'); },
  antiaereo: (c,lv) => { rr(c,-.24,-.2,.36,.4,.05); fillS(c,lg(c,0,-.2,0,.2,'#8d8852','#5e5b34'),'#29280f',.018); for (const y of lv>1?[-.12,-.04,.04,.12]:[-.08,.08]) { line(c,.05,y,.56,y,.036,'#24251e'); line(c,.1,y-.007,.5,y-.007,.013,'#86846a'); circ(c,.57,y,.028,'#15150f'); } c.save(); c.translate(-.12,0); c.scale(.7,.7); soldier(c,O,0,'recluta'); c.restore(); rr(c,.08,-.22,.04,.44,.01); fillS(c,'#a19b62','#33311b'); },
});
const RECOILS = {at:1, artilleria:1, misiles:1};

// ---- Terreno ----
function noise2(seed) {
  const R=rng(seed), N=64, t=new Float32Array(N*N); for (let i=0;i<t.length;i++) t[i]=R();
  return (x,y) => { const xi=Math.floor(x),yi=Math.floor(y); let u=x-xi,v=y-yi; u=u*u*(3-2*u); v=v*v*(3-2*v);
    const a=(yi&63)*64,b=((yi+1)&63)*64,p=xi&63,q=(xi+1)&63; return (t[a+p]*(1-u)+t[a+q]*u)*(1-v)+(t[b+p]*(1-u)+t[b+q]*u)*v; };
}
// T: {w,h (px), k (px por casilla), ox, oy, rot} ; rot = mapa traspuesto para móvil en vertical
function crateBig(c,x,y,a) { c.save(); c.translate(x+.08,y+.1); c.rotate(a); c.fillStyle='#14110988'; c.fillRect(-.36,-.36,.76,.76); c.restore(); c.save(); c.translate(x,y); c.rotate(a); rr(c,-.36,-.36,.72,.72,.03); fillS(c,lg(c,-.3,-.3,.3,.3,'#8f8a4c','#5d5a2e'),'#26240f',.025); for (const t of [-.2,0,.2]) line(c,-.34,t,.34,t,.014,'#3f3d1f'); line(c,-.3,-.34,-.3,.34,.05,'#6d6936'); line(c,.3,-.34,.3,.34,.05,'#4f4c26'); c.fillStyle='#e9e2bd'; c.fillRect(-.14,-.09,.28,.05); c.fillRect(-.14,.02,.18,.05); c.restore(); }
function drum(c,x,y,col) { c.beginPath(); c.ellipse(x+.12,y+.14,.36,.31,.7,0,TAU); c.fillStyle='#14110988'; c.fill(); circ(c,x,y,.3,lg(c,x-.25,y-.25,x+.25,y+.25,col[0],col[1]),'#1d1712',.025); circ(c,x,y,.235,null,'#0004',.02); circ(c,x-.12,y+.06,.045,'#2b2620','#ddd5',.01); circ(c,x+.13,y-.09,.025,'#2b2620'); line(c,x-.15,y-.17,x+.05,y-.22,.03,'#ffffff55'); }
function slab(c,x,y,a) { c.save(); c.translate(x+.07,y+.09); c.rotate(a); c.fillStyle='#14110977'; c.fillRect(-.4,-.4,.82,.82); c.restore(); c.save(); c.translate(x,y); c.rotate(a); rr(c,-.41,-.41,.82,.82,.04); fillS(c,lg(c,-.4,-.4,.4,.4,'#b7b4a8','#7f7c71'),'#3b3932',.025); rr(c,-.31,-.31,.62,.62,.03); fillS(c,null,'#6f6c62',.018); line(c,-.38,.1,-.05,-.02,.018,'#4c4a43'); line(c,-.05,-.02,.1,-.36,.014,'#4c4a43'); for (const [p,q] of [[-.3,-.3],[.3,.3]]) circ(c,p,q,.04,'#514f47'); c.restore(); }
function wall(c,w) { c.fillStyle='#14110988'; c.fillRect(w.x0+.3,w.y0+.2,w.x1-w.x0+.66,w.y1-w.y0+.94); c.save(); const flat=w.x1>w.x0; if (flat) { c.translate(w.x0,w.y0+1); c.rotate(-Math.PI/2); } const x=flat?0:w.x0, y0=flat?0:w.y0, y1=flat?w.x1-w.x0:w.y1; for (let y=y0;y<=y1;y++) { rr(c,x+.14,y+.02,.72,.96,.04); fillS(c,lg(c,x+.14,0,x+.86,0,look.wall[0],look.wall[1],look.wall[2]),'#2c2a25',.02); rr(c,x+.36,y+.05,.28,.9,.03); fillS(c,lg(c,x+.36,0,x+.64,0,look.wall[3],look.wall[4])); line(c,x+.22,y+.3,x+.32,y+.62,.014,'#57554d'); circ(c,x+.5,y+.22,.035,'#5a584f'); circ(c,x+.5,y+.78,.035,'#5a584f'); } c.restore(); }
function hazard(c,x0,y0,x1,y1) { const n=Math.round(Math.hypot(x1-x0,y1-y0)/.2), dx=(x1-x0)/n, dy=(y1-y0)/n; line(c,x0,y0,x1,y1,.11,'#26231c'); c.lineCap='butt'; for (let i=0;i<n;i+=2) { c.beginPath(); c.moveTo(x0+dx*i,y0+dy*i); c.lineTo(x0+dx*(i+1),y0+dy*(i+1)); c.lineWidth=.09; c.strokeStyle='#d98a2b'; c.stroke(); } }
// Colores de cada zona. g: suelo base y cuánto cambia; wall: canto y tapa de los muros; tree: copa
const LOOK = {
  campo:    {g:[88,98,52,62,34,30], tuft:['#3f4a22','#a39a5c','#4d5628'], dirt:'#86683c', wall:['#8f8d83','#a9a79b','#77756b','#d3d0c2','#aeab9e'], tree:['#2f3a1a','#435224','#5d6e33','#80904a'], trees:230},
  desierto: {g:[176,142,92,34,26,22], tuft:['#8a7340','#c9ae74','#6f6a3a'], dirt:'#9c7440', wall:['#a07a4c','#bd9562','#86653d','#dbb888','#c09a68'], tree:['#4a5226','#5f6a33','#7a8444','#98a05c'], trees:60},
  nieve:    {g:[188,198,206,36,32,26], tuft:['#7d8a86','#eef3f5','#9aa6a4'], dirt:'#8f8a80', wall:['#7d838a','#959ba1','#686e75','#f4f7f9','#dfe6ea'], tree:['#22332c','#31493c','#c9d6d6','#f3f7f8'], trees:260},
  ciudad:   {g:[108,106,102,24,22,18], tuft:['#8a8880','#5c5b57','#76803f'], dirt:'#5a554d', wall:['#8a5a45','#a26c52','#724834','#c4917a','#a87560'], tree:['#33401f','#4a5a2a','#64743a','#86945a'], trees:90},
  base:     {g:[104,108,100,22,20,16], tuft:['#5e6358','#3d423a','#757a62'], dirt:'#4d483c', wall:['#5d656b','#737c82','#495056','#99a3a8','#7a848a'], tree:['#28301e','#3a452a','#4f5b38','#6a754e'], trees:110},
};
let look = LOOK.campo;
function rock(c,x,y,R) { const n=7, r=.36, pts=[...Array(n).keys()].map(i=>{ const a=i/n*TAU+R()*.4, q=r*(.75+R()*.35); return [Math.cos(a)*q,Math.sin(a)*q]; }); const path=(dx,dy,k)=>{ c.beginPath(); pts.forEach(([a,b],i)=>i?c.lineTo(x+dx+a*k,y+dy+b*k):c.moveTo(x+dx+a*k,y+dy+b*k)); c.closePath(); };
  path(.09,.11,1); c.fillStyle='#14110977'; c.fill(); path(0,0,1); fillS(c,lg(c,x-r,y-r,x+r,y+r,'#c9a271','#7d5c38'),'#4a341d',.025); path(-.05,-.06,.55); c.fillStyle='#e0bd8c88'; c.fill(); line(c,x-.02,y+.02,x+.16,y+.2,.018,'#5b4126'); }
function house(c,x,y,w,h,k) {
  x+=.07; y+=.07; w-=.14; h-=.14; c.fillStyle='#0d0c0a88'; c.beginPath(); c.moveTo(x+w,y); c.lineTo(x+w+.2,y+.24); c.lineTo(x+w+.2,y+h+.24); c.lineTo(x+.2,y+h+.24); c.lineTo(x,y+h); c.fill();
  if (k%3===2) { rr(c,x,y,w,h,.03); fillS(c,lg(c,x,y,x+w,y+h,'#9a968c','#6f6b63'),'#33312c',.03); rr(c,x+.09,y+.09,w-.18,h-.18,.02); fillS(c,'#837f75','#5b5850',.02); rr(c,x+.2,y+.2,.3,.24,.02); fillS(c,'#5f6469','#2c2f31'); circ(c,x+.35,y+.32,.08,'#2b2e30','#8d9499',.015); if (w>1.2) circ(c,x+w-.36,y+h-.36,.17,'#7f8c92','#33383b',.02); return; }
  const v=h>w, [a,b,d]=k%3?['#7c4536','#5c3026','#2e1510']:['#5d6168','#454950','#23262a']; c.fillStyle=a; c.fillRect(x,y,w,h); c.fillStyle=b; v?c.fillRect(x+w/2,y,w/2,h):c.fillRect(x,y+h/2,w,h/2);
  c.globalAlpha=.35; for (let t=.08;t<(v?h:w);t+=.1) v?line(c,x,y+t,x+w,y+t,.012,d):line(c,x+t,y,x+t,y+h,.012,d); c.globalAlpha=1;
  v?line(c,x+w/2,y,x+w/2,y+h,.05,'#a88674'):line(c,x,y+h/2,x+w,y+h/2,.05,'#a88674'); c.strokeStyle='#1e1512'; c.lineWidth=.03; c.strokeRect(x,y,w,h);
  if (k%2) { const p=x+w*.62,q=y+h*.42; c.beginPath(); [[-.24,-.1],[-.08,-.2],[.12,-.14],[.24,.02],[.1,.18],[-.14,.16]].forEach((o,i)=>i?c.lineTo(p+o[0],q+o[1]):c.moveTo(p+o[0],q+o[1])); c.closePath(); fillS(c,'#14100e','#8d7466',.02); line(c,p-.2,q+.02,p+.18,q+.05,.03,'#4b392d'); } else { rr(c,x+w*.18,y+h*.16,.15,.15,.02); fillS(c,'#77716a','#2e2b27'); }
}
function paintTerrain(cv, T) {
  look = LOOK[zoneOf(MAP.id).id]; const [g0,g1,g2,h0,h1,h2] = look.g;
  const c = cv.getContext('2d'), n = noise2(11+MAP.id*7), n2 = noise2(29+MAP.id*3), R = rng(77+MAP.id*13);
  const M = (x,y) => [x,y];
  // Manto de hierba y tierra a media resolución
  const q=2, w=Math.ceil(T.w/q), h=Math.ceil(T.h/q), im=new ImageData(w,h), d=im.data;
  for (let j=0,o=0;j<h;j++) for (let i=0;i<w;i++,o+=4) {
    let sx=(i*q-T.ox)/T.k, sy=(j*q-T.oy)/T.k, x=sx, y=sy;
    const a=n(x*.45+9,y*.45+9)*.6+n(x*1.3+30,y*1.3)*.4, b=n2(x*4+40,y*4+40), f=n2(x*13+80,y*13+80), g=(R()-.5)*20;
    const dry=Math.min(1,Math.max(0,(a-.36)*2.7)), m=(b-.5)*24+(f-.5)*30+g;
    d[o]=g0+dry*h0+m; d[o+1]=g1+dry*h1+m; d[o+2]=g2+dry*h2+m*.75; d[o+3]=255;
  }
  const tmp=document.createElement('canvas'); tmp.width=w; tmp.height=h; tmp.getContext('2d').putImageData(im,0,0);
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled=true; c.drawImage(tmp,0,0,w*q,h*q);
  c.setTransform(T.k,0,0,T.k,T.ox,T.oy);
  // Tierra removida junto a las entradas y la salida
  for (let i=0;i<150;i++) { const e=i%2, x=e?-1+Math.abs(R()+R()-1)*4.2:COLS+.6-R()*3.4, y=[1.5,5.5,9.5][i%3]+(R()-.5)*3.4, r=.4+R()*.7, g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,look.dirt+'55'); g.addColorStop(1,look.dirt+'00'); circ(c,x,y,r,g); }
  // Matas
  for (let i=0;i<900;i++) { const x=R()*24-5,y=R()*20-5,[a,b]=M(x,y); c.globalAlpha=.5; line(c,a,b,a+(R()-.5)*.09,b-.05-R()*.05,.018,look.tuft[i%3]); }
  c.globalAlpha=1;
  for (let i=0;i<350;i++) { const a=R()*(COLS+2)-1,b=R()*(ROWS+2)-1,s=.008+R()*.018; circ(c,a+.008,b+.01,s,'#33281566'); circ(c,a,b,s,['#bba679','#7f6b45','#d0bd92'][i%3]); }
  // Embudos viejos
  for (const [x,y] of [[1.8,4.2],[5.4,5.6],[9.4,5.2],[4.6,1.4],[12.4,6.6],[1.7,7.6],[13.1,1.4],[8.6,9]]) { const [a,b]=M(x,y); crater(c,a,b,.26); }
  if (look===LOOK.ciudad) for (const y of [1.5,5.5,9.5]) { c.globalAlpha=.3; c.fillStyle='#3a3936'; c.fillRect(-9,y-1.05,34,2.1); c.globalAlpha=.55; for (let x=-9;x<25;x+=1.1) line(c,x,y,x+.5,y,.05,'#d8d2b4'); c.globalAlpha=1; }
  if (look===LOOK.base) { c.globalAlpha=.22; for (let x=-10;x<26;x+=2) line(c,x,-9,x,21,.035,'#0f120f'); for (let y=-9;y<21;y+=2) line(c,-10,y,26,y,.035,'#0f120f'); c.globalAlpha=1; }
  // Cuadrícula muy tenue: el juego va por casillas
  c.globalAlpha=.1; for (let x=1;x<COLS;x++) line(c,x,0,x,ROWS,.02,'#15180c'); for (let y=1;y<ROWS;y++) line(c,0,y,COLS,y,.02,'#15180c'); c.globalAlpha=1;
  // Muro perimetral y puertas
  for (let y=-1;y<=ROWS;y++) { if (![].concat(...MAP.gates).includes(y)) slab(c,-.5,y+.5,0); if (!MAP.exits.flat().includes(y)) slab(c,COLS+.5,y+.5,0); }
  for (const g of MAP.gates) { const a=g[0]+.06,b=g[2]+.94; hazard(c,-.9,a,.9,a); hazard(c,-.9,b,.9,b); for (const y of g) chevron(c,.42,y+.5,.15,'#f1ead2aa'); }
  for (const g of MAP.exits) { const a=g[0]+.06,b=g[2]+.94; hazard(c,COLS-.9,a,COLS+.95,a); hazard(c,COLS-.9,b,COLS+.95,b); for (const y of g) chevron(c,COLS-.45,y+.5,.15,'#f1ead2aa'); }
  for (const w of MAP.walls) wall(c,w);
  (MAP.houses||[]).forEach((h,i)=>house(c,h.x,h.y,h.w,h.h,i+MAP.id));
  MAP.blocks.forEach(([x,y],i)=>look===LOOK.desierto?rock(c,x+.5,y+.5,R):slab(c,x+.5,y+.5,(i%3-1)*.16)); MAP.crates.forEach(([x,y],i)=>crateBig(c,x+.5,y+.5,((i*7)%5-2)*.09));
  MAP.drums.forEach(([x,y],i)=>drum(c,x+.5,y+.5,i%3===1?['#6d8fa6','#2f4a5e']:['#c25a3c','#6d2415']));
  // Árboles, también fuera del mapa
  const list = [];
  for (let i=0;i<look.trees;i++) { const x=R()*34-10,y=R()*30-10; if (x<-1.7||x>COLS+1.7||y<-1||y>ROWS+1) if (!(x<0&&MAP.gates.some(g=>y>g[0]-.4&&y<g[2]+1.4)) && !(x>COLS&&MAP.exits.some(g=>y>g[0]-.4&&y<g[2]+1.4))) list.push([x,y,.8+R()*.5]); }
  for (const [x,y,s] of list) { const [a,b]=M(x,y); for (let i=0;i<3;i++) tree(c,a+(R()-.5)*.5*s,b+(R()-.5)*.5*s,(.24+R()*.13)*s,R); }
}
function crater(c,x,y,r) { const g=c.createRadialGradient(x+.02,y+.03,r*.1,x,y,r); g.addColorStop(0,'#2c2214ee'); g.addColorStop(.5,'#46371fcc'); g.addColorStop(.68,'#9b855899'); g.addColorStop(1,'#7a674200'); circ(c,x,y,r,g); }
function tree(c,x,y,r,R) {
  c.beginPath(); c.ellipse(x+r*.5,y+r*.6,r*1.05,r*.95,.6,0,TAU); c.fillStyle='#1a1d0c66'; c.fill();
  for (const [k,col,dx] of [[1,look.tree[0],.0],[.8,look.tree[1],-.1],[.55,look.tree[2],-.22],[.28,look.tree[3],-.34]]) for (let i=0;i<9;i++) { const a=i/9*TAU+R(), q=r*k*.62; circ(c,x+r*dx+Math.cos(a)*q,y+r*dx+Math.sin(a)*q,r*(.24+.16*k)*(.8+R()*.4),col); }
}

function chevron(c,x,y,r,col) { c.beginPath(); c.moveTo(x-r*.7,y-r); c.lineTo(x+r*.8,y); c.lineTo(x-r*.7,y+r); c.closePath(); c.fillStyle=col; c.fill(); }
