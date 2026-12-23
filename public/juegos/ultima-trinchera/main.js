// Pantalla, controles, sonido y bucle del juego
{
const $ = id => document.getElementById(id), cv = $('cv'), ctx = cv.getContext('2d', {alpha:false});
const fmt = n => String(Math.round(n*100)/100).replace('.', ',');
let P = newProfile(), G = null, demo = null, playing = false, paused = true, speed = 1, muted = true;
let kept = null;                      // partida normal que espera mientras se juega un tutorial
let level = 1;                       // nivel elegido en el menú
let sel = null, gun = null, air = false, ghost = null, cam = {x:0,y:0}, K = 40, W = 0, H = 0, DPR = 1, ground = null, base = null, decals = [], soil = 0, GX = 0, GY = 0, time = 0;
let maxDPR = 2, slow = 0;           // si el móvil no llega, se baja la nitidez en vez de ir a tirones
let fx = [], shake = 0, status = 'wait', saveT = 0, freeCache = null;

// ---------- Sprites: se dibujan una vez y luego solo se copian ----------
let cache = new Map();
function sprite(key, size, draw) {
  let s = cache.get(key); if (s) return s;
  const n = Math.max(8, Math.ceil(size*K*DPR)), c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'); x.scale(n/size, n/size); x.translate(size/2, size/2); draw(x);
  const sh = document.createElement('canvas'); sh.width = sh.height = n; const y = sh.getContext('2d');
  y.drawImage(c,0,0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#12100a'; y.fillRect(0,0,n,n);
  s = {c, sh, size}; cache.set(key, s); return s;
}
const X = x => x*K - cam.x, Y = y => y*K - cam.y;
function blit(img, size, x, y, a, sc=1) {
  const co = Math.cos(a)*DPR, si = Math.sin(a)*DPR, w = size*K*sc;
  ctx.setTransform(co, si, -si, co, X(x)*DPR, Y(y)*DPR); ctx.drawImage(img, -w/2, -w/2, w, w);
}
const world = () => ctx.setTransform(K*DPR,0,0,K*DPR,-cam.x*DPR,-cam.y*DPR);
function put(s, x, y, a, d=.05, sc=1) { ctx.globalAlpha = .4; blit(s.sh, s.size, x+d, y+d*1.25, a, sc); ctx.globalAlpha = 1; blit(s.c, s.size, x, y, a, sc); }
const soldierSprite = (t, f) => sprite('s'+t+f, 1.5, c => soldier(c, PAL.foe, f, t));
const partSprite = (t, k) => { const A = ENEMY_ART[t]; return sprite(t+k, A.size*1.15, k==='b' ? A.body : A.tur); };
const baseSprite = t => sprite('B'+t, 1.12, TOWER_BASE[t]);
const topSprite = (t, lv, r=0) => sprite('T'+t+Math.min(lv,4)+'_'+r, 1.9, c => TOWER_TOP[t](c, Math.min(lv,4), r/3));
const puff = () => sprite('puff', 1, c => { const g = c.createRadialGradient(0,0,0,0,0,.5); g.addColorStop(0,'#cfc8b8'); g.addColorStop(.5,'#a8a09099'); g.addColorStop(1,'#8c847400'); circ(c,0,0,.5,g); });
const smoke = () => sprite('smoke', 1, c => { const g = c.createRadialGradient(0,0,0,0,0,.5); g.addColorStop(0,'#2b2823'); g.addColorStop(.5,'#35312a99'); g.addColorStop(1,'#35312a00'); circ(c,0,0,.5,g); });
const flash = () => sprite('flash', 1, c => { const g = c.createRadialGradient(0,0,0,0,0,.5); g.addColorStop(0,'#fff6d0'); g.addColorStop(.3,'#ffc04a'); g.addColorStop(.65,'#e8602499'); g.addColorStop(1,'#e8602400'); circ(c,0,0,.5,g); });
const SPR = {puff, smoke, flash};

// ---------- Tamaño y cámara ----------
function layout() {
  const r = $('view').getBoundingClientRect(); if (!r.width || !r.height) return;
  const mx = K ? (cam.x+W/2)/K : 0, my = K ? (cam.y+H/2)/K : 0, first = !W;
  W = r.width; H = r.height; DPR = Math.min(maxDPR, devicePixelRatio||1);
  cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
  const fit = Math.min(W/(COLS+1.6), H/(ROWS+.3));
  const k = Math.round(fit >= 38 ? fit : Math.max(38, Math.min(H/(ROWS+.1), 48)));
  if (k !== K || !ground || first) { K = k; cache.clear(); }
  paintGround(); cam.x = first ? -K : mx*K-W/2; cam.y = first ? (ROWS*K-H)/2 : my*K-H/2; clampCam();
}
function limits() { const w=(COLS+2)*K, h=ROWS*K; return {x0:w<=W?(COLS*K-W)/2:-K, x1:w<=W?(COLS*K-W)/2:COLS*K+K-W, y0:h<=H?(h-H)/2:0, y1:h<=H?(h-H)/2:h-H}; }
function clampCam() { const l = limits(); cam.x = Math.min(l.x1, Math.max(l.x0, cam.x)); cam.y = Math.min(l.y1, Math.max(l.y0, cam.y)); }
function paintGround() {
  const l = limits(); GX = l.x0; GY = l.y0; ground = ground || document.createElement('canvas'); base = base || document.createElement('canvas');
  const w = Math.ceil((l.x1-l.x0+W)*DPR), h = Math.ceil((l.y1-l.y0+H)*DPR); ground.width = base.width = w; ground.height = base.height = h;
  paintTerrain(base, {w, h, k:K*DPR, ox:-GX*DPR, oy:-GY*DPR}); mixGround();
}
// Restos y embudos: se van borrando y desaparecen a las OLD oleadas. ground = terreno limpio + lo que queda.
// Solo se recompone una vez por segundo; en cada casilla se conservan los PILE más recientes para que no se amontonen.
const OLD = 3, PILE = 3, clock = () => { const S = playing ? G : demo; return S.wave+Math.min(1, S.since/WAVE_GAP); };
function drawDecal(c, d, fade) {
  c.save(); c.translate(d.x, d.y); c.globalAlpha = d.a*fade;
  if (d.k === 'crater') crater(c, 0, 0, d.r);
  else { c.rotate(d.rot); const s = d.k === 'man' ? soldierSprite(d.type, 0) : partSprite(d.type, 'b'), n = s.size; if (d.k === 'man') c.scale(1.05, .8); c.drawImage(s.c, -n/2, -n/2, n, n); c.globalAlpha *= .6; c.drawImage(s.sh, -n/2, -n/2, n, n); }
  c.restore();
}
const groundCtx = () => { const c = ground.getContext('2d'); c.setTransform(K*DPR,0,0,K*DPR,-GX*DPR,-GY*DPR); return c; };
function leave(d) {
  d.at = clock(); d.cell = Math.floor(d.y)*100+Math.floor(d.x);
  const same = decals.filter(o => o.cell === d.cell); if (same.length >= PILE) decals.splice(decals.indexOf(same[0]), 1);
  decals.push(d); if (ground) drawDecal(groundCtx(), d, 1);
}
function mixGround() {
  const now = clock(), c = ground.getContext('2d'); decals = decals.filter(d => now-d.at < OLD);
  c.setTransform(1,0,0,1,0,0); c.globalAlpha = 1; c.drawImage(base, 0, 0); groundCtx(); for (const d of decals) drawDecal(c, d, Math.min(1, 1-(now-d.at)/OLD));
}
function cleanGround() { decals = []; if (ground && base) mixGround(); }

// ---------- Efectos ----------
const add = p => { if (fx.length < 420) { p.t = 0; fx.push(p); } };
const rnd = (a,b) => a+Math.random()*(b-a);
function boom(x, y, r) {
  add({k:'flash', x, y, s:r*2.1, g:.3, life:.2, a:1});
  for (let i=0;i<5+r*4;i++) add({k:'puff', x:x+rnd(-r,r)*.4, y:y+rnd(-r,r)*.4, vx:rnd(-.7,.7), vy:rnd(-.9,.3), s:r*rnd(.5,.9), g:.7, life:rnd(.5,1), a:.6});
  for (let i=0;i<8;i++) { const a=rnd(0,TAU), v=rnd(1.5,4)*r; add({k:'bit', x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:rnd(.2,.45), c:i%2?'#4a3a20':'#ffb84d', s:.05}); }
  if (r > .9) shake = Math.min(7, shake+r*2.5);
  leave({k:'crater', x, y, r:r*.38, a:.3});
}
function plane(c, x, y, col) {
  const f = (pts,k) => { c.beginPath(); pts.forEach(([a,b],i) => i ? c.lineTo(x+a,y+b) : c.moveTo(x+a,y+b)); c.closePath(); c.fillStyle = col||k; c.fill(); if (!col) { c.lineWidth=.03; c.strokeStyle='#23261a'; c.stroke(); } };
  f([[.25,0],[-.25,-1.15],[-.5,-1.15],[-.3,0],[-.5,1.15],[-.25,1.15]],'#767f55'); f([[-.75,0],[-1,-.42],[-1.15,-.42],[-1.05,0],[-1.15,.42],[-1,.42]],'#6b744c'); f([[.95,0],[.7,-.13],[-1,-.09],[-1.1,0],[-1,.09],[.7,.13]],'#8d966a'); if (!col) { c.beginPath(); c.ellipse(x+.5,y,.17,.07,0,0,TAU); c.fillStyle='#26343a'; c.fill(); }
}
const quiet = () => !playing;
const events = {
  build(x,y) { for (let i=0;i<7;i++) add({k:'puff', x:x+rnd(-.3,.3), y:y+rnd(-.3,.3), vx:rnd(-.5,.5), vy:rnd(-.5,.2), s:.4, g:.5, life:.5, a:.5}); snd('build'); },
  fire(t, x, y, bounce, e) {
    const cx=t.x+.5, cy=t.y+.5, ca=Math.cos(t.a), sa=Math.sin(t.a), T=t.type, m = {fusil:.32,mg:.5,tirador:.6,at:.72,antiaereo:.58,granadero:.4,mortero:.25,llamas:.5,misiles:.35,artilleria:.85}[T];
    const px=cx+ca*m, py=cy+sa*m;
    if (T==='llamas') { const d=Math.hypot(x-px,y-py); for (let i=0;i<3;i++) { const v=(d+.2)/.32; add({k:'flash', x:px, y:py, vx:ca*v+rnd(-.5,.5), vy:sa*v+rnd(-.5,.5), s:.18, g:1.7, life:rnd(.26,.36), a:.85}); } snd('flame'); return; }
    add({k:'flash', x:px, y:py, s:T==='at'||T==='artilleria'?.75:T==='fusil'||T==='mg'?.26:.4, g:0, life:.07, a:1});
    if (TOWERS[T].area || T==='at') for (let i=0;i<3;i++) add({k:'puff', x:px, y:py, vx:ca*rnd(.3,1.3), vy:sa*rnd(.3,1.3)-.2, s:.35, g:.6, life:.6, a:.55});
    if (!TOWERS[T].area) add({k:'line', x:px, y:py, x2:x+rnd(-.06,.06), y2:y+rnd(-.06,.06), life:T==='at'?.12:.06, w:T==='at'?.07:T==='antiaereo'?.045:.025});
    if (bounce) for (let i=0;i<2;i++) add({k:'bit', x, y, vx:rnd(-3,3), vy:rnd(-3,3), life:.16, c:'#ffe9a0', s:.035});
    snd(T);
  },
  efire(e, x, y) { const big=e.type!=='franco'; add({k:'line', x:e.x, y:e.y, x2:x, y2:y, life:.1, w:big?.06:.03, c:'#ff9d7a'}); add({k:'flash', x, y, s:big?.7:.3, g:0, life:.12, a:1}); for (let i=0;i<3;i++) add({k:'puff', x, y, vx:rnd(-.6,.6), vy:rnd(-.7,.1), s:.4, g:.5, life:.7, a:.5}); snd(big?'at':'tirador'); },
  blast(x, y, r) { boom(x,y,r); snd(r>1.2?'big':'boom'); },
  die(e, pay) {
    if (ENEMIES[e.type].inf) leave({k:'man', type:e.type, x:e.x, y:e.y, rot:e.a+rnd(-1,1), a:.42});
    else { boom(e.x,e.y,ENEMIES[e.type].r*1.9); snd('boom'); for (let i=0;i<8;i++) add({k:'smoke', x:e.x, y:e.y, vx:rnd(-.3,.3), vy:rnd(-1,-.2), s:.6, g:1, life:rnd(.8,1.8), a:.7});
      leave({k:'wreck', type:e.type, x:e.x, y:e.y, rot:e.a, a:.5}); }
    if (playing) add({k:'text', x:e.x, y:e.y-.2, vy:-.7, life:.8, c:'#d8f08a', txt:'+'+pay});
  },
  plane(x, y) { add({k:'plane', x, y, life:1.5}); snd('misiles'); },
  leak(e) { if (quiet()) return; $('s-lives').classList.remove('bad'); void $('s-lives').offsetWidth; $('s-lives').classList.add('bad'); add({k:'text', x:COLS-.6, y:e.y, vy:-.5, life:1.1, c:'#ff9a78', txt:'-1 vida'}); snd('leak'); },
  radio(e) { add({k:'text', x:e.x, y:e.y-.4, vy:-.4, life:1.2, c:'#fff', txt:'¡Refuerzos!'}); },
  new(type, e) { if (playing && G.level<0) { present(type, e); return; } if (playing && !P.seen.includes(type)) P.seen.push(type); if (playing) { const m=[ENEMIES[type].name, ENEMIES[type].info]; if (gun || air) later=m; else toast(...m); } },
  wave(early, pay) { if (quiet()) return; snd('wave'); if (early && !gun && !air) toast('Adelantada', 'Premio de '+early+' de dinero.'); bank(); },
  over() { if (playing) finish(false); }, won() { if (playing) finish(true); },
};
setEmit((n, ...a) => events[n]?.(...a));

// ---------- Sonido sintetizado ----------
let ac = null, noise = null, out = null; const lastS = {};
function audio() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext||window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .5; out.connect(g); g.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; } catch {} }
//            volumen, duración, filtro inicial y final, grave
const SND = {fusil:[.16,.09,3200,700],mg:[.13,.06,2600,600],tirador:[.3,.22,4200,400],at:[.5,.32,1800,120,110],antiaereo:[.2,.09,1700,300,150],granadero:[.2,.14,900,200,190],mortero:[.32,.2,700,120,120],llamas:[.1,.2,900,500],flame:[.07,.18,1100,500],misiles:[.3,.6,2400,400],artilleria:[.75,.55,900,60,70],boom:[.5,.5,900,60,75],big:[.85,.95,700,40,48],build:[.2,.12,600,200,160]};
function snd(n) {
  if (!ac || muted || !playing || ac.state !== 'running') return; const t = ac.currentTime; if (t-(lastS[n]||0) < .055) return; lastS[n] = t;
  const tone = (f, f2, v, d, type='sine', at=0) => { const o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t+at); o.frequency.exponentialRampToValueAtTime(f2,t+at+d); g.gain.setValueAtTime(v,t+at); g.gain.exponentialRampToValueAtTime(.001,t+at+d); o.connect(g); g.connect(out); o.start(t+at); o.stop(t+at+d); };
  if (n==='leak') return tone(330,140,.25,.35,'square'); if (n==='wave') { tone(392,390,.16,.16,'sawtooth'); return tone(523,520,.16,.3,'sawtooth',.17); } if (n==='level') return [523,659,784].forEach((f,i)=>tone(f,f,.2,.2,'triangle',i*.1));
  const [v,d,a,b,low] = SND[n]||SND.fusil, s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); s.buffer=noise; f.type='lowpass'; f.frequency.setValueAtTime(a,t); f.frequency.exponentialRampToValueAtTime(b,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); s.connect(f); f.connect(g); g.connect(out); s.start(t,Math.random()*.4,d); if (low) tone(low,low*.4,v*.9,d*.9);
}

// ---------- Dibujo ----------
function drawTower(t) {
  const x=t.x+.5, y=t.y+.5, b=baseSprite(t.type), r = RECOILS[t.type] ? Math.round(t.rec*3) : 0, top = topSprite(t.type, t.lv, r), kick = r ? 0 : t.rec*.035;
  blit(b.c, b.size, x, y, 0); put(top, x-Math.cos(t.a)*kick, y-Math.sin(t.a)*kick, t.a, .04);
}
function drawEnemy(e) {
  const D = ENEMIES[e.type];
  if (D.inf) put(soldierSprite(e.type, e.stop>0 ? 0 : (e.ph|0)&3), e.x, e.y, e.aim ? e.ta : e.a, .05);
  else { put(partSprite(e.type,'b'), e.x, e.y, e.a, .07); if (ENEMY_ART[e.type].tur) put(partSprite(e.type,'t'), e.x, e.y, e.ta, .04); }
}
function render(S) {
  const sx = shake ? rnd(-shake,shake) : 0, sy = shake ? rnd(-shake,shake) : 0; cam.x += sx; cam.y += sy;
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha = 1; ctx.drawImage(ground, Math.round((GX-cam.x)*DPR), Math.round((GY-cam.y)*DPR));
  world();
  if (gun) { if (freeCache?.v !== S.fv || freeCache.G !== S) { const f=[]; const q = {...S, enemies:[]}; for (let x=0;x<COLS;x++) for (let y=0;y<ROWS;y++) if (canBuild(q,x,y)) f.push([x,y]); freeCache = {v:S.fv, G:S, f}; }
    ctx.fillStyle = '#f4eeca'; ctx.globalAlpha = .17; ctx.beginPath(); for (const [x,y] of freeCache.f) ctx.rect(x+.05,y+.05,.9,.9); ctx.fill(); ctx.globalAlpha = 1; }
  for (const t of S.towers) drawTower(t);
  for (const e of S.enemies) if (!ENEMIES[e.type].inf) drawEnemy(e);
  for (const e of S.enemies) if (ENEMIES[e.type].inf) drawEnemy(e);
  world();
  for (const t of S.towers) {
    if (t.lv>3) { circ(ctx,t.x+.17,t.y+.83,.17,'#ffd95e','#1c1e12',.04); ctx.font='700 .26px "Barlow Condensed",sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#1c1e12'; ctx.fillText(t.lv+1,t.x+.17,t.y+.92); }
    else for (let i=0;i<t.lv;i++) { const a=t.x+.14+i*.13, b=t.y+.93; ctx.beginPath(); ctx.moveTo(a-.06,b); ctx.lineTo(a,b-.09); ctx.lineTo(a+.06,b); ctx.lineWidth=.075; ctx.strokeStyle='#1c1e12'; ctx.stroke(); ctx.lineWidth=.045; ctx.strokeStyle='#ffd95e'; ctx.stroke(); }
    if (t.spec) { ctx.beginPath(); ctx.moveTo(t.x+.7,t.y+.97); ctx.lineTo(t.x+.7,t.y+.66); ctx.lineTo(t.x+.97,t.y+.75); ctx.lineTo(t.x+.7,t.y+.85); ctx.lineWidth=.045; ctx.strokeStyle='#1c1e12'; ctx.stroke(); ctx.fillStyle=t.spec===1?'#e2572b':'#4f94d8'; ctx.fill(); }
    if (t.sup>0) { circ(ctx,t.x+.82,t.y+.18,.17,'#e2572b','#2a1208',.03); line(ctx,t.x+.82,t.y+.09,t.x+.82,t.y+.19,.045,'#fff'); circ(ctx,t.x+.82,t.y+.27,.025,'#fff'); }
  }
  for (const e of S.enemies) if (e.hp < e.max) { const w=ENEMIES[e.type].inf?.42:ENEMIES[e.type].r*1.5, y=e.y-(ENEMIES[e.type].inf?.36:ENEMIES[e.type].r*.85+.1); ctx.fillStyle='#17150dcc'; ctx.fillRect(e.x-w/2-.02,y-.02,w+.04,.1); const f=e.hp/e.max; ctx.fillStyle=f>.5?'#a9c95a':f>.25?'#eab23d':'#e2572b'; ctx.fillRect(e.x-w/2,y,w*f,.06); }
  // Proyectiles con arco y sombra
  for (const s of S.shells) { const p=s.t/s.fly, x=s.x0+(s.x-s.x0)*p, y=s.y0+(s.y-s.y0)*p, rocket=s.kind==='misiles', h=s.kind==='bomb'?(1-p)*1.8:4*p*(1-p)*(rocket?.4:s.kind==='granadero'?.7:1.5), r={granadero:.06,mortero:.08,misiles:.07,artilleria:.12,bomb:.1}[s.kind];
    ctx.globalAlpha=.35; circ(ctx,x+.05,y+.06,r,'#000'); ctx.globalAlpha=1; circ(ctx,x,y-h,r*(1+h*.4),'#2e2d22','#d9c98a',.02);
    if (rocket || s.kind==='artilleria') add({k:rocket?'flash':'puff', x, y:y-h, s:rocket?.3:.2, g:.3, life:.25, a:.5}); }
  if (air) { ctx.fillStyle='#e2572b22'; ctx.fillRect(0,0,COLS,ROWS); }
  // Partículas
  for (const p of fx) { const q=p.t/p.life;
    if (SPR[p.k]) { const s=SPR[p.k](), w=p.s+p.g*q; ctx.globalAlpha=p.a*(1-q); ctx.drawImage(s.c,p.x-w/2,p.y-w/2,w,w); }
    else if (p.k==='plane') { const x=p.x-7+14*q; ctx.globalAlpha=.35; plane(ctx,x+.5,p.y+.9,'#0c0d08'); ctx.globalAlpha=1; plane(ctx,x,p.y-.5); }
    else if (p.k==='bit') { ctx.globalAlpha=1-q; ctx.fillStyle=p.c; ctx.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s); }
    else if (p.k==='line') { ctx.globalAlpha=1-q*.7; line(ctx,p.x+(p.x2-p.x)*q*.6,p.y+(p.y2-p.y)*q*.6,p.x2,p.y2,p.w,p.c||'#fff0b0'); }
    else if (p.k==='text') { ctx.globalAlpha=Math.min(1,2-2*q); ctx.font='700 .34px "Barlow Condensed",sans-serif'; ctx.textAlign='center'; ctx.lineWidth=.07; ctx.strokeStyle='#17150d'; ctx.lineJoin='round'; ctx.strokeText(p.txt,p.x,p.y); ctx.fillStyle=p.c; ctx.fillText(p.txt,p.x,p.y); } }
  ctx.globalAlpha = 1;
  const ring = (x,y,L,ok) => { ctx.beginPath(); ctx.arc(x,y,L.range,0,TAU); if (L.min) ctx.arc(x,y,L.min,0,TAU,true); ctx.fillStyle=ok?'#fff6cf26':'#e2572b30'; ctx.fill(); ctx.lineWidth=.045; ctx.strokeStyle=ok?'#fff6cfdd':'#ff7a4d'; ctx.beginPath(); ctx.arc(x,y,L.range,0,TAU); ctx.stroke(); if (L.min) { ctx.beginPath(); ctx.arc(x,y,L.min,0,TAU); ctx.setLineDash([.12,.12]); ctx.stroke(); ctx.setLineDash([]); } };
  if (sel) { ring(sel.x+.5,sel.y+.5,stats(S,sel),true); if (sel.lv+1<S.maxLv) { ctx.setLineDash([.15,.12]); ctx.strokeStyle='#a9c95a'; ctx.beginPath(); ctx.arc(sel.x+.5,sel.y+.5,stats(S,sel,sel.lv+1).range,0,TAU); ctx.stroke(); ctx.setLineDash([]); } }
  if (gun && ghost) { ring(ghost.x+.5,ghost.y+.5,stats(G,{type:gun,lv:0}),!ghost.no); ctx.fillStyle=ghost.no?'#e2572b77':'#a9c95a66'; ctx.fillRect(ghost.x,ghost.y,1,1); ctx.globalAlpha=.8; drawTower({type:gun,x:ghost.x,y:ghost.y,lv:0,a:Math.PI,rec:0}); }
  ctx.globalAlpha = 1; cam.x -= sx; cam.y -= sy;
}

// ---------- Bucle ----------
let prev = 0, acc = 0, hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now-prev)/1000 || 0); prev = now; if (!ground) return;
  slow = dt > .024 && dt < .1 ? slow+dt : Math.max(0, slow-dt*2);
  if (slow > 1.2 && maxDPR > 1 && DPR > 1) { maxDPR = Math.max(1, DPR-.5); slow = 0; cache.clear(); layout(); }
  const S = playing ? G : demo, run = !playing || (!paused && !Coach.holding);
  if (run) { time += dt; acc += dt*(playing ? speed : 1); let n = 0; while (acc >= 1/60 && n++ < 12) { step(S, 1/60); acc -= 1/60; if (S !== (playing ? G : demo)) break; } if (n > 11) acc = 0;
    const fd = dt*.75; for (const p of fx) { p.t += fd; if (p.vx) p.x += p.vx*fd; if (p.vy) p.y += p.vy*fd; } let j = 0; for (const p of fx) if (p.t < p.life) fx[j++] = p; fx.length = j;
    shake = shake > .3 ? shake*Math.pow(.002, dt) : 0; }
  if (run && (soil += dt) > 1) { soil = 0; if (decals.length) mixGround(); }
  if (!playing && (demo.over || demo.won)) newDemo();
  render(playing ? G : demo);
  if (playing && (hudT -= dt) < 0) { hudT = .1; hud(); if (!paused && (saveT += .1) > 12) { saveT = 0; persist(); } }
}
function newDemo() {
  playing = false; decals = [];
  const p = newProfile(); p.seen = Object.keys(ENEMIES); p.picks = [...UNLOCKS,'nivel']; demo = newGame(p, level); demo.money = 1e6; demo.lives = 1e6; demo.wave = 14;
  [['mg',2,4],['fusil',4,4],['at',5,6],['granadero',2,6],['artilleria',9,3],['llamas',7,9],['misiles',10,7],['antiaereo',7,0],['mortero',9,7],['tirador',12,4]].forEach(([t,x,y]) => { const q = build(demo,t,x,y); if (q) upgrade(demo,q); });
  demo.since = 3; startWave(demo); for (let i=0;i<60*9;i++) step(demo,1/60); fx = []; if (ground) mixGround();
}

// ---------- Interfaz ----------
const set = (id, v) => { const e=$(id); if (e._v !== v) { e._v = v; e.textContent = v; } };
const bar = (id, f) => { $(id).style.transform = 'scaleX('+Math.max(0,Math.min(1,f)).toFixed(3)+')'; };
function hud() {
  set('lives', G.lives); set('money', G.money);
  const L = levelOf(P.xp+G.xp), n = pendingPicks(P)+(L.level-levelOf(P.xp).level); set('lvln', 'Jugador nv. '+L.level); bar('xpbar', L.into/L.need);
  if (L.level > (hud.l||L.level)) snd('level'); hud.l = L.level; $('pickbtn').hidden = n < 1 || !!gun;
  const total = G.inf ? Infinity : wavesOf(G.level); set('w-name', 'Oleada '+G.wave+(G.inf?'':'/'+total));
  const b = $('next'), left = WAVE_GAP-G.since;
  if (!G.wave) { set('w-txt', 'Coloca tus defensas'); set('next', 'Empezar'); b.disabled = false; bar('w-bar',0); }
  else if (G.wave >= total) { set('w-txt', 'La última: aguanta'); set('next', 'Última'); b.disabled = true; bar('w-bar',1); }
  else { set('w-txt', 'Siguiente en '+Math.max(1,Math.ceil(left))+' s'); bar('w-bar', G.since/WAVE_GAP); b.disabled = !canCall(G); set('next', b.disabled ? 'Espera' : 'Adelantar +$'+earlyBonus(G)); }
  for (const e of $('guns').children) { const t=e.dataset.t, lock=!G.open.includes(t); e.classList.toggle('lock',lock); e.classList.toggle('poor',!lock && G.money<costOf(G,t)); const em=e.querySelector('em'), c=costOf(G,t); if (em._v!==c) { em._v=c; em.textContent=c; } e.classList.toggle('sel',gun===t); e.querySelector('svg').style.display = lock ? '' : 'none'; }
  $('air').hidden = !G.air || !!gun; $('wave').classList.toggle('hasair', !!G.air); $('air').classList.toggle('on',air); $('air').classList.toggle('wait',G.strike>0||!G.wave); set('air-t', G.strike>0 ? Math.ceil(G.strike) : ''); 
  sheet();
  let l=0, r=0; for (const e of G.enemies) { const x=X(e.x); if (x < -K*.3) { if (e.x > .2) l++; } else if (x > W+K*.3) r++; }
  $('edgeL').hidden = !l; $('edgeR').hidden = !r; set('edgeL', '‹ '+l); set('edgeR', r+' ›');
}
function sheet() {
  if (sel && !G.towers.includes(sel)) sel = null;
  document.body.classList.toggle('tower', !!sel);
  const el = $('sheet'), key = sel ? [sel.id,sel.lv,sel.mode,sel.spec,G.maxLv,G.money>=(canSpec(G,sel)?specCost(G,sel):upCost(G,sel))].join() : 'none'; if (el._k === key) return; el._k = key;
  if (!sel) { el.innerHTML = '<p class="empty">Toca una torreta del mapa para ver su daño, velocidad y alcance, mejorarla o venderla.</p>'; return; }
  const D=TOWERS[sel.type], a=stats(G,sel), cap=sel.lv+1>=G.maxLv, b=cap?null:stats(G,sel,sel.lv+1), sp=canSpec(G,sel), c=sp?specCost(G,sel):upCost(G,sel);
  const row = (n,f,u='') => `<dt>${n}</dt><dd>${f(a)}${u}</dd><dd class="up">${b ? (f(b)!==f(a) ? '→ '+f(b)+u : 'igual') : ''}</dd>`;
  const label = sp ? 'Especializar $'+c : b ? 'Mejorar $'+c : G.maxLv>=TOP_MAXLV ? 'Nivel máximo' : 'Sube de nivel de jugador para más';
  el.innerHTML = `<h2>${D.name}<small>Nivel ${sel.lv+1} de ${G.maxLv}. ${sel.spec?SPECS[sel.type][sel.spec-1].name:D.area?'Daño en zona':'A un objetivo'}</small></h2><div class="two"><button class="act sell" id="b-sell">Vender $${sellValue(G,sel)}</button><button class="x" id="b-x" aria-label="Cerrar">×</button></div>
  <dl>${row('Daño',l=>fmt(l.dmg<20?l.dmg:Math.round(l.dmg)))}${row('Velocidad',l=>fmt(Math.round(10*PACE/l.cd)/10),'/s')}${row('Alcance',l=>fmt(l.range))}</dl><button class="act" id="b-up" ${!(b||sp)||G.money<c?'disabled':''}>${label}</button>
  <div class="seg"><span>Apunta al</span>${[['first','Primero'],['strong','Más vida'],['near','Más cercano']].map(([k,n])=>`<button data-m="${k}" class="${sel.mode===k?'on':''}">${n}</button>`).join('')}</div>`;
}
$('sheet').onclick = e => { const b=e.target.closest('button'); if (!b || !sel) return; if (b.id==='b-up') { if (canSpec(G,sel)) { specDlg(sel); return; } upgrade(G,sel); } else if (b.id==='b-sell') { sell(G,sel); sel=null; } else if (b.id==='b-x') sel=null; else if (b.dataset.m) sel.mode=b.dataset.m; persist(); hud(); };
const LOCK = '<svg viewBox="0 0 20 20"><path d="M5 9V6.5a5 5 0 0 1 10 0V9h1.5v9h-13V9zm2.4 0h5.2V6.5a2.6 2.6 0 0 0-5.2 0z"/></svg>';
function icon(t, px=96) { const c=document.createElement('canvas'); c.width=c.height=px; const x=c.getContext('2d'), z=['at','artilleria'].includes(t)?1.45:1.12; x.scale(px/z,px/z); x.translate(z/2,z/2); TOWER_BASE[t](x); x.rotate(-Math.PI/4); TOWER_TOP[t](x,0,0); return c; }
for (const t of Object.keys(TOWERS)) { const D=TOWERS[t], b=document.createElement('button'); b.className='gun'+(D.area?' area':''); b.dataset.t=t; b.setAttribute('aria-label',D.name+', '+D.cost); b.append(icon(t)); b.insertAdjacentHTML('beforeend',`<span>${D.short}</span><em>${D.cost}</em>${LOCK}`); $('guns').append(b); }
$('guns').onclick = e => { const b=e.target.closest('.gun'); if (b && playing) pickGun(b.dataset.t); };
function pickGun(t) {
  air = false;
  if (!G.open.includes(t)) { toast(TOWERS[t].name, 'Se desbloquea al subir de nivel de jugador.'); return; }
  gun = gun===t ? null : t; ghost = null; sel = null; hint(); hud();
}
function hint() {
  const on = !!gun || air; $('hint').hidden = !on; document.body.classList.toggle('building', on); if (on && !hinting && $('toast').classList.contains('on')) { later=toasted; $('toast').classList.remove('on'); } hinting = on; if (!on && later) { toast(...later); later=null; } if (air) { $('h-name').textContent='Apoyo aéreo.'; $('h-txt').className=''; $('h-txt').textContent='Toca dónde quieres el bombardeo.'; $('h-ok').hidden=true; return; } if (!gun) return; const D=TOWERS[gun], s=$('h-txt'); $('h-name').textContent = D.name+'.';
  const c = costOf(G,gun), poor = G.money < c, no = poor ? 'Te faltan $'+(c-G.money)+'.' : ghost?.no; s.className = no?'no':''; s.textContent = no || (ghost ? 'Toca otra vez.' : D.info); $('h-ok').hidden = !ghost || !!no;
}
function place() { if (!ghost) return; const no = whyNot(G,ghost.x,ghost.y); if (no || G.money<costOf(G,gun)) { ghost.no=no; hint(); return; } build(G,gun,ghost.x,ghost.y); ghost=null; if (G.money<costOf(G,gun)) gun=null; persist(); hint(); hud(); }
$('h-ok').onclick = place; $('h-no').onclick = () => { gun=ghost=null; air=false; hint(); hud(); };
let toastT, later = null, toasted = null, hinting = false; function toast(a, b) { toasted=[a,b]; const e=$('toast'); e.innerHTML=`<b>${a}.</b> ${b}`; e.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>e.classList.remove('on'),3400); }

// Arrastrar mueve el mapa; solo un toque sin arrastre construye o selecciona
let drag = null;
const cell = e => { const r=cv.getBoundingClientRect(); return [Math.floor((e.clientX-r.left+cam.x)/K), Math.floor((e.clientY-r.top+cam.y)/K)]; };
const aim = (x,y) => { if (!inside(x,y)) { ghost=null; hint(); return; } if (!ghost || ghost.x!==x || ghost.y!==y) { ghost={x,y,no:whyNot(G,x,y)}; hint(); } };
cv.onpointerdown = e => { if (!playing || drag) return; drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false}; try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = e => {
  if (drag && drag.id===e.pointerId) { const dx=e.clientX-drag.x, dy=e.clientY-drag.y; if (!drag.moved && Math.hypot(dx,dy) > 9) drag.moved=true; if (drag.moved) { cam.x=drag.cx-dx; cam.y=drag.cy-dy; clampCam(); } }
  else if (gun && e.pointerType==='mouse') aim(...cell(e));
};
cv.onpointercancel = () => { drag=null; };
cv.onpointerup = e => {
  if (!drag || drag.id!==e.pointerId) return; const d=drag; drag=null; if (d.moved || paused) return; const [x,y]=cell(e), t=G.towers.find(t=>t.x===x&&t.y===y);
  if (air) { air=false; if (inside(x,y)) airStrike(G,x+.5,y+.5); hint(); hud(); persist(); return; }
  if (gun && !t) { const same=ghost && ghost.x===x && ghost.y===y; aim(x,y); if (same || e.pointerType==='mouse') place(); }
  else { gun=ghost=null; air=false; sel = t && t!==sel ? t : null; hint(); hud(); if (sel) requestAnimationFrame(()=>{ const m=K; if (X(sel.x)<m) cam.x=sel.x*K-m; if (X(sel.x+1)>W-m) cam.x=(sel.x+1)*K-W+m; clampCam(); }); }
};
$('air').onclick = () => { if (!playing || !G.air) return; if (G.strike>0 || !G.wave) { toast('Apoyo aéreo', G.wave ? 'Listo en '+Math.ceil(G.strike)+' s.' : 'Disponible cuando empiece la primera oleada.'); return; } const on=!air; gun=ghost=sel=null; air=on; hint(); hud(); };
$('next').onclick = () => { audio(); if (startWave(G)) { persist(); hud(); } };
$('speed').onclick = () => { speed = speed===1?2:1; $('speed').textContent=speed+'x'; $('speed').classList.toggle('on',speed>1); };
$('mute').onclick = () => { muted=!muted; $('waves').style.display=muted?'none':''; $('mute').setAttribute('aria-label',muted?'Activar sonido':'Silenciar'); };
$('pause').onclick = () => pauseDlg(); $('lvl').onclick = () => { if (!playing) { audio(); pendingPicks(P)>0 ? pickDlg(titleDlg) : levelDlg(); return; } bank(); pendingPicks(P)>0 ? pickDlg() : levelDlg(); }; $('pickbtn').onclick = () => { bank(); pickDlg(); };
addEventListener('keydown', e => { if (!playing || !$('dlg').hidden || e.ctrlKey || e.metaKey) return; const n='1234567890'.indexOf(e.key); if (n>=0) pickGun(Object.keys(TOWERS)[n]); else if (e.key==='Escape') { gun=ghost=sel=null; air=false; hint(); hud(); } else if (e.key==='p') pauseDlg(); else if (e.key==='n') $('next').click(); else if (e.key==='f') $('speed').click(); else if (e.key==='u' && sel) { canSpec(G,sel) ? G.money>=specCost(G,sel) && specDlg(sel) : upgrade(G,sel); hud(); } else if (e.key==='b') $('air').click(); });

// ---------- Ventanas ----------
let dlgActs = [];
function dialog(html, acts=[], cls='') { paused=true; $('dlg').className=cls; $('peek').hidden=true; document.body.classList.toggle('home', cls==='title'); $('box').innerHTML=html+acts.map(([n,,c='',k=''],i)=>`<button class="act ${c}" data-i="${i}" data-k="${k}">${n}</button>`).join(''); dlgActs=acts; $('dlg').hidden=false; }
const close = () => { $('dlg').hidden=true; document.body.classList.remove('home'); paused=false; };
$('box').onclick = e => { const q=e.target.closest('[data-t]'); if (q && !q.disabled) { if (buyNode(P,q.dataset.t)) { const y=$('box').querySelector('.tree').scrollTop; persist(true); treeDlg(); $('box').querySelector('.tree').scrollTop=y; } return; } const n=e.target.closest('[data-n]'); if (n && !n.disabled) { audio(); askLevel(+n.dataset.n); return; } const v=e.target.closest('[data-s]'); if (v) { audio(); askSurvival(+v.dataset.s); return; } const b=e.target.closest('[data-i]'); if (b && !b.classList.contains('off')) { audio(); dlgActs[b.dataset.i][1](); } };
const START = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.900l-6.400 3.500 1.400-7.100-5.300-5 7.200-.9z"/></svg>';
const stars = n => '<div class="stars" role="img" aria-label="'+n+' de 3 estrellas">'+[1,2,3].map(i=>START.replace('<svg','<svg class="'+(i<=n?'on':'')+'"')).join('')+'</div>';
const SAVED = {wait:'Buscando tu progreso…', cloud:'El progreso se guarda en tu cuenta.', local:'El progreso se guarda solo en este dispositivo.', anon:'Juegas sin cuenta: el progreso se guarda solo en este dispositivo.'};
const running = () => G && !G.over && !G.won;
function titleDlg() {
  if (playing) { Coach.stop(); playing=false; if (demo) cleanGround(); }
  if (G && G.level<0) { bankOnly(); G=kept; kept=null; level=unlocked(); }      // los tutoriales no se guardan a medias
  if (running()) level=G.level; sel=gun=ghost=null; air=false; hint(); document.body.classList.remove('tower'); if (!demo || demo.level!==level || MAP.id!==level) { newDemo(); if (W) paintGround(); }
  const run=running(), a=[], free=starsFree(P), next=P.tut<TUT.length ? P.tut+1 : 0, rookie=next && !P.skip && !Object.keys(P.maps).length;
  document.body.classList.toggle('fresh', !!(rookie && !P.tut && !run));
  if (rookie && !P.tut && !run) {        // recién llegado: solo empezar
    dialog(`<h1>Última trinchera</h1><p>Coloca torretas para cortar el paso y obligar al enemigo a dar más vueltas. Si se cuelan ${LIVES}, pierdes.</p>`, [['Empezar', () => start(-1), 'main', 'main'], ['Ya sé jugar, saltar el tutorial', () => { P.skip=true; persist(true); titleDlg(); }, 'link', 'skip'], ...loginAct()], 'title');
    homeHud(); return;
  }
  if (run) a.push([`Continuar ${G.inf ? 'supervivencia' : `nivel ${G.level}`}, oleada ${G.wave}`, resume, 'main', 'main']);
  else if (rookie) a.push([`Tutorial ${next} de ${TUT.length}`, () => start(-next), 'main', 'main']);
  const mode=(run || rookie ? 'alt' : 'main')+' half mode';
  a.push([`<b>Campaña</b><span>${LEVELS} niveles</span>`, levelsDlg, mode, 'levels'], ['<b>Supervivencia</b><span>Oleadas sin fin</span>', survivalDlg, mode, 'surv'],
    [`Árbol de mejoras${free?`<em>${free}${START}</em>`:''}`, treeDlg, 'alt half', 'tree'], ['Tutorial', tutorialDlg, 'alt half', 'tut'], ...loginAct());
  dialog(`<h1>Última trinchera</h1><p>Coloca torretas para cortar el paso y obligar al enemigo a dar más vueltas. Si se cuelan ${LIVES}, pierdes.</p>`, a, 'title');
  homeHud();
}
// Solo en la web y sin sesión iniciada
const loginAct = () => status==='anon' ? [['Iniciar sesión para guardar', () => { location.href='/login?next='+encodeURIComponent(location.pathname); }, 'link', 'login']] : [];
// En el inicio, arriba a la izquierda, el nivel real del jugador
function homeHud() { const L=levelOf(P.xp), n=pendingPicks(P); set('lvln', 'Jugador nv. '+L.level+(n>0?': elige mejora':'')); bar('xpbar', L.into/L.need); }
const unlocked = () => Math.min(LEVELS, 1+Math.max(0, ...Object.keys(P.maps).map(Number)));
const mini = n => '<i>'+[1,2,3].map(i=>`<u class="${i<=n?'on':''}"></u>`).join('')+'</i>';
function levelsDlg() {
  const top=unlocked();
  dialog('<h2>Campaña</h2><div class="lvls">'+ZONES.map((z,k)=>`<h3>${z.name}</h3><div class="grid">`+[...Array(10).keys()].map(i=>{ const n=k*10+i+1; return `<button data-n="${n}" class="z-${z.id}" ${n>top?'disabled':''} aria-label="Nivel ${n}${n>top?', bloqueado':''}"><b>${n}</b>${n>top?'':mini(P.maps[n]||0)}</button>`; }).join('')+'</div>').join('')+'</div>', [[`Jugar nivel ${top}`, () => askLevel(top), 'main'], ['Volver', titleDlg, 'alt']], 'tall');
  $('box').querySelector(`[data-n="${top}"]`)?.scrollIntoView({block:'center'});
}
const LOST = () => G && !G.over && !G.won && G.wave>0 ? `<p>Tienes una partida a medias en el nivel ${G.level}, oleada ${G.wave}. Si empiezas otra, la perderás. La experiencia ganada se conserva.</p>` : '';
// Vista previa: el mapa pintado en pequeño. Se guarda para no volver a dibujarlo
const thumbs = new Map();
function thumb(n) {
  let c = thumbs.get(n); if (c) return c;
  const back = MAP.id, k = 24; useLevel(n); c = document.createElement('canvas'); c.width = Math.round((COLS+1.6)*k); c.height = Math.round((ROWS+.6)*k);
  paintTerrain(c, {w:c.width, h:c.height, k, ox:.8*k, oy:.3*k}); useLevel(back);
  c.className = 'map'; c.setAttribute('role','img'); c.setAttribute('aria-label','Mapa del nivel '+n); thumbs.set(n, c); return c;
}
const showMap = n => $('box').querySelector('h2').after(thumb(n));
$('box').addEventListener('pointerover', e => {
  const b = e.pointerType==='mouse' && e.target.closest('[data-n],[data-s]'), p = $('peek'); if (!b || b.disabled) { p.hidden = true; return; }
  p.replaceChildren(thumb(+(b.dataset.n||b.dataset.s))); p.hidden = false; const r=b.getBoundingClientRect(), w=p.offsetWidth, h=p.offsetHeight;
  p.style.left = Math.max(8, Math.min(innerWidth-w-8, r.left+r.width/2-w/2))+'px'; p.style.top = (r.top-h-8 > 8 ? r.top-h-8 : r.bottom+8)+'px';
});
$('box').addEventListener('pointerleave', () => { $('peek').hidden = true; });
function askLevel(n) {
  const won=P.maps[n];
  const row=(d,k)=>{ const D=DIFFS[k], lock=k && !P[DIFFS[k-1].id][n]; return [`${D.name}${lock?`. Supera antes ${DIFFS[k-1].name.toLowerCase()}`:k?`, x${fmt(D.xp)} de experiencia`:''} ${lock?'':mini(P[D.id][n]||0)}`, () => start(n,k), (k?'alt':'main')+(lock?' off':'')]; };
  dialog(`<h2>Nivel ${n}</h2><p>${zoneOf(n).name}. ${wavesOf(n)} oleadas.</p>${LOST()}`, [...(won ? [row(0,0), row(0,1), row(0,2), [`Supervivencia${P.inf[n]?`. Récord: oleada ${P.inf[n]}`:''}`, () => askSurvival(n), 'alt']] : [['Jugar', () => start(n), 'main']]), ['Volver', levelsDlg, 'alt']], 'pick');
  showMap(n);
}
function survivalDlg() {
  const won=Object.keys(P.maps).map(Number).sort((a,b)=>a-b), best=Math.max(0, ...Object.values(P.inf));
  dialog(`<h2>Supervivencia</h2><p>${won.length ? `Elige uno de los mapas que ya has ganado y aguanta oleadas sin fin.${best?` Tu mejor marca es la oleada ${best}.`:''}` : 'Oleadas sin fin para batir tu récord. Gana cualquier nivel y su mapa aparecerá aquí.'}</p>${won.length ? '<div class="lvls"><div class="grid">'+won.map(n=>`<button data-s="${n}" class="z-${zoneOf(n).id}" aria-label="Nivel ${n}${P.inf[n]?', récord oleada '+P.inf[n]:''}"><b>${n}</b><small>${P.inf[n]?'Oleada '+P.inf[n]:'Sin récord'}</small></button>`).join('')+'</div></div>' : ''}`, [['Volver', titleDlg, 'alt']], won.length ? 'tall' : '');
}
function askSurvival(n) {
  dialog(`<h2>Supervivencia</h2><p>Mapa del nivel ${n}. ${P.inf[n]?`Tu récord es la oleada ${P.inf[n]}.`:'Aún no tienes récord aquí.'} Da la mitad de experiencia.</p>${LOST()}`, [['Empezar', () => start(n,0,true), 'main'], ...(P.inf[n] ? [['Compartir récord', () => shareDlg(n, () => askSurvival(n)), 'alt']] : []), ['Volver', survivalDlg, 'alt']], 'pick');
  showMap(n);
}

// ---------- Tutoriales y visita guiada ----------
function tutorialDlg() {
  dialog(`<h2>Tutorial</h2><p>Cinco niveles cortos, uno por arma.${P.tut<TUT.length?` Ganas ${P.tut?`${TUT_STARS} estrellas más`:`${TUT_STARS} estrellas con el primero y otras ${TUT_STARS}`} al terminarlos.`:''}${running()?' Tu partida a medias se queda guardada.':''}</p>`, [...TUT.map((t,i) => { const k=i+1, lock=k>P.tut+1; return [`<b>${k}. ${t.name}${k<=P.tut?' ✓':''}</b><span>${lock?`Supera antes el tutorial ${i}`:t.about}</span>`, () => start(-k), (k===P.tut+1?'main':'alt')+' two-line'+(lock?' off':'')]; }), ['Visita guiada', () => { titleDlg(); tour(); }, 'alt', 'tour'], ['Volver', titleDlg, 'alt']], 'pick');
}
const area = (x,y,w=1,h=1) => () => { const r=cv.getBoundingClientRect(); return {left:r.left+X(x), top:r.top+Y(y), width:w*K, height:h*K}; };
const look = (x,y) => { cam.x=(x+.5)*K-W/2; cam.y=(y+.5)*K-H/2; clampCam(); };
const drop = () => { gun=ghost=null; hint(); hud(); }, towerAt = (x,y) => G.towers.find(t => t.x===x && t.y===y);
// Pasos para elegir un arma y ponerla en una casilla concreta
const teach = (t, x, y, title, text, where='Toca la casilla marcada y tócala otra vez para construir.') => [
  {at:`.gun[data-t="${t}"]`, title, text, enter:drop, done:() => gun===t || !!towerAt(x,y)},
  {at:area(x,y), title:'Colócalo aquí', text:where, enter:() => look(x,y), done:() => !!towerAt(x,y)},
];
const launch = {at:'#next', title:'Empieza la primera oleada', text:'Pulsa cuando estés listo. Después llega una nueva cada 15 segundos.', enter:() => { drop(); sel=null; hud(); }, done:() => G.wave>0};
const LESSONS = [
  () => [
    {at:area(-.9,4,2.8,3), title:'Por aquí entran', text:`Los soldados cruzan de izquierda a derecha por el camino más corto. Si se cuelan ${LIVES}, pierdes.`, enter:() => look(0,5)},
    ...teach('fusil',5,7,'Tus fusileros','Son baratos y buenos contra soldados. El número es su precio. Tócalos para elegirlos.'),
    {at:area(5,3), title:'Pon otra torreta', text:'Los soldados rodean tus torretas, así que también sirven para alargarles el camino. Toca dos veces la casilla marcada.', enter:() => { gun='fusil'; ghost=null; sel=null; hint(); hud(); look(5,3); }, done:() => !!towerAt(5,3)},
    launch,
    {at:'#s-money', when:() => G.wave>0 && G.kills+P.kills>0 && G.since>5, title:'Dinero', text:'Ganas dinero con cada baja y con cada oleada. Gástalo en más torretas sin esperar al final.', enter:drop},
    {at:'#s-lives', title:'Vidas', text:'Son los soldados que aún se pueden colar.'},
  ],
  () => [
    ...teach('mg',5,7,'Arma nueva: nido de ametralladora','Dispara ráfagas muy rápidas. Es la mejor contra muchos soldados seguidos.'),
    {at:area(5,7), title:'Toca tu torreta', text:'Así ves su daño, su velocidad y su alcance.', enter:() => { drop(); look(5,7); }, done:() => sel===towerAt(5,7) && !!sel},
    {at:'#b-up', title:'Mejórala', text:'Cada mejora la hace más fuerte. Muchas veces compensa más que poner otra.', done:() => towerAt(5,7)?.lv>0},
    {at:'#b-sell', title:'Vender', text:'Si te equivocas de sitio, véndela y recuperas parte del dinero.'},
    launch,
    {at:'#lvl', when:() => G.wave>1 && G.since>3, title:'Tu nivel de jugador', text:'La barra sube con cada oleada. En cada nivel eliges una mejora permanente: un arma nueva, torretas más altas o más dinero.', enter:drop},
  ],
  () => [
    ...teach('granadero',5,7,'Arma nueva: granadero','El círculo rojo indica daño en zona: hiere a todos los que estén juntos.'),
    launch,
    {at:'#next', when:() => G.wave===1 && canCall(G) && G.since>4, title:'Adelanta la oleada', text:'Si vas sobrado, llama a la siguiente antes de tiempo y ganas dinero extra.', enter:() => { drop(); sel=null; hud(); }, done:() => G.wave>1},
  ],
  () => [
    ...teach('mortero',8,8,'Arma nueva: mortero','Llega muy lejos y daña en zona, pero no alcanza lo que tiene pegado.','Desde detrás del muro cubre medio mapa. Toca dos veces la casilla marcada.'),
    {at:area(8,8), title:'Toca el mortero', text:'Vamos a elegir a quién dispara.', enter:() => { drop(); look(8,8); }, done:() => sel===towerAt(8,8) && !!sel},
    {at:'[data-m="strong"]', title:'Apunta al más fuerte', text:'Cada torreta puede apuntar al primero, al que tiene más vida o al más cercano.', done:() => towerAt(8,8)?.mode==='strong'},
    launch,
  ],
  () => [
    ...teach('at',6,5,'Arma nueva: cañón antitanque','Las balas rebotan en los carros de combate. Este cañón los atraviesa.'),
    launch,
    {at:'#speed', when:() => G.wave>0 && G.since>4, title:'Velocidad', text:'Pulsa aquí para que todo vaya el doble de rápido.', enter:drop},
    {at:'#pause', title:'Pausa', text:'Para la partida cuando quieras. En Campaña y Supervivencia puedes salir y seguir otro día.'},
  ],
];
function foeIcon(type, px) {
  const D=ENEMIES[type], size=D.inf ? .95 : ENEMY_ART[type].size*1.05, pic=document.createElement('canvas'), c=pic.getContext('2d');
  pic.width=pic.height=px; c.scale(px/size,px/size); c.translate(size/2,size/2); if (D.inf) soldier(c, PAL.foe, 0, type); else { ENEMY_ART[type].body(c); ENEMY_ART[type].tur?.(c); }
  return pic;
}
// Al salir un enemigo por primera vez en un tutorial, la partida se para y se presenta con sus datos reales
function present(type, e) {
  const D=ENEMIES[type], pic=foeIcon(type, 168);
  Coach.push({at:() => area(e.x-D.r-.3, e.y-D.r-.3, 2*D.r+.6, 2*D.r+.6)(), title:D.name, text:D.info, pic,
    facts:[['Vida', Math.round(e.max)], ['Blindaje', D.armor ? D.armor+' de 5' : 'Ninguno'], ['Velocidad', D.speed<.7 ? 'Lenta' : D.speed<1.2 ? 'Normal' : 'Muy rápida'], ['Mejor arma', D.best]],
    when:() => e.x > .1, enter:() => { drop(); look(e.x, e.y); }});
}
function tour() {
  const dmg=P.tree.dmg||0, home = () => !!$('box').querySelector('[data-k="tree"]'), end = () => { P.toured=true; persist(true); };
  Coach.run([
    {menu:true, at:'[data-k="tree"]', title:'Árbol de mejoras', text:'Aquí encontrarás el árbol de mejoras, con ventajas permanentes para todas tus partidas. Tócalo.', done:() => !!$('box').querySelector('.tree')},
    {menu:true, at:'.bal', title:'Tus estrellas', text:'Se gastan aquí. Cada nivel de Campaña da hasta 3, según las vidas que conserves.'},
{menu:true, at:'.tree .node', title:'Mejoras', text:`Cada una explica lo que hace y tiene 10 rangos. Con ${OPEN_RANK} se abre la de debajo.`},
    ...(treeState(P,'dmg').can ? [{menu:true, at:'[data-t="dmg"]', title:'Compra tu primera mejora', text:'Todas tus torretas harán más daño para siempre. Pulsa el precio.', done:() => (P.tree.dmg||0) > dmg}] : []),
    {menu:true, at:'.bal', title:'Puedes cambiar de idea', text:'Al final de esta pantalla puedes recuperar todas las estrellas gastadas y repartirlas de otra forma.'},
    {menu:true, at:'#box .act[data-k="back"]', title:'Vuelve al inicio', text:'Pulsa Volver para seguir.', done:home},
    {menu:true, at:'[data-k="levels"]', title:'Campaña', text:'Son 50 niveles en cinco zonas. Al ganar uno se abre el siguiente, y también su modo difícil, que da más experiencia.'},
    {menu:true, at:'[data-k="surv"]', title:'Supervivencia', text:'Elige un mapa que ya hayas ganado y aguanta oleadas sin fin para batir tu récord.'},
    {menu:true, at:'#lvl', title:'Tu nivel', text:'Aquí ves tu nivel de jugador y lo que falta para el siguiente. Tócalo cuando quieras para ver los detalles.'},
    {menu:true, at:'[data-k="tut"]', title:'Tutorial', text:'Desde aquí sigues con los demás tutoriales, repites los que quieras o vuelves a ver esta visita.'},
  ], end);
}
// Resumen al perder: quién se ha colado y qué armas han hecho más daño
function lossReport() {
  const top = o => Object.entries(o).sort((a,b) => b[1]-a[1]).slice(0,3), leaks=top(G.leaks), dealt=top(G.dealt), all=Object.values(G.dealt).reduce((a,b) => a+b, 0);
  if (!leaks.length) return '';
  const row = (pic, name, val) => `<li>${pic}<span>${name}</span><b>${val}</b></li>`;
  return `<div class="report"><h3>Se te han colado</h3><ul>${leaks.map(([t,n]) => row(`<i data-foe="${t}"></i>`, ENEMIES[t].name, n)).join('')}</ul>${all ? `<h3>Lo que más daño ha hecho</h3><ul>${dealt.map(([t,n]) => row(`<i data-gun="${t}"></i>`, t===AIR ? 'Apoyo aéreo' : TOWERS[t].short, Math.round(100*n/all)+' %')).join('')}</ul>` : ''}<p>Contra ${ENEMIES[leaks[0][0]].name.toLowerCase()}, lo mejor: ${ENEMIES[leaks[0][0]].best[0].toLowerCase()+ENEMIES[leaks[0][0]].best.slice(1)}.</p></div>`;
}
function drawReport() {
  for (const e of $('box').querySelectorAll('[data-foe]')) e.append(foeIcon(e.dataset.foe, 72));
  for (const e of $('box').querySelectorAll('[data-gun]')) if (TOWERS[e.dataset.gun]) e.append(icon(e.dataset.gun, 72));
}
// Mensaje listo para enviar. Si el navegador no deja compartir ni copiar, queda seleccionado
const GAME_URL = Save.web ? location.origin+location.pathname : 'https://claude.ai/artifact/KMT8MKpYP4ErwHuyCqbx8N';
function sendDlg(title, full, note, back, more=[]) {
  const say = t => { $('box').querySelector('.note').textContent=t; };
  const pick = () => { const e=$('box').querySelector('textarea'); e.focus(); e.select(); e.setSelectionRange(0, e.value.length); return e; };
  const copy = async () => { try { await navigator.clipboard.writeText($('box').querySelector('textarea').value); say('Copiado. Pégalo donde quieras.'); } catch { pick(); say(document.execCommand?.('copy') ? 'Copiado. Pégalo donde quieras.' : 'Mantén pulsado el texto para copiarlo.'); } };
  dialog(`<h2>${title}</h2><textarea rows="4" aria-label="Mensaje">${full}</textarea><p class="note" role="status">${note}</p>`, [
    ...(navigator.share ? [['Compartir', async () => { try { await navigator.share({text:$('box').querySelector('textarea').value}); } catch (e) { if (e.name!=='AbortError') copy(); } }, 'main']] : []),
    ['Copiar', copy, navigator.share ? 'alt' : 'main'], ...more, ['Volver', back, 'alt']]);
}
const shareDlg = (n, back) => sendDlg('Compartir récord', `He aguantado hasta la oleada ${P.inf[n]} de Supervivencia en el mapa ${n} de Última trinchera. ¿A que no me superas? ${GAME_URL}`, 'Puedes cambiar el texto antes de enviarlo.', back);

// ---------- Pasar el progreso de un sitio a otro con un enlace ----------
const MOVE_URL = Save.web ? GAME_URL : 'https://herramientas-glez.vercel.app/juegos/ultima-trinchera', MOVE_KEY = '#traer=';
async function moveDlg() {
  const back=levelDlg, paste=['Tengo un enlace o código', pasteDlg, 'alt']; let code;
  try { code=await Save.pack(JSON.parse(JSON.stringify(snapshot(), round))); } catch { dialog('<h2>Pasar mi progreso</h2><p>Este navegador no puede preparar el enlace. Prueba a actualizarlo.</p>', [['Volver', back, 'main']]); return; }
  sendDlg('Pasar mi progreso', MOVE_URL+MOVE_KEY+code, 'Abre este enlace donde quieras seguir jugando. Lleva dentro una copia de tu progreso: no se borra de aquí.', back, [paste]);
}
function pasteDlg() {
  dialog('<h2>Traer mi progreso</h2><textarea rows="4" aria-label="Enlace o código"></textarea><p class="note" role="status">Pega el enlace que has copiado en el otro sitio.</p>', [['Traer', async () => { const d=await readCode($('box').querySelector('textarea')?.value||''); if (d) bringDlg(d); else { const n=$('box').querySelector('.note'); if (n) n.textContent='Ese enlace no vale o está incompleto. Cópialo de nuevo entero.'; } }, 'main'], ['Volver', levelDlg, 'alt']]);
}
// Comprueba que la copia tiene la forma esperada y que su partida a medias funciona, para no guardar algo que rompa el juego
async function readCode(text) {
  const d=await Save.unpack(text); if (!validSave(d)) return null;
  const base=newProfile(), kind = v => Array.isArray(v) ? 'array' : v===null ? 'null' : typeof v; d.P={...base, ...d.P};
  for (const k in base) if (kind(d.P[k])!==kind(base[k])) return null;
  if (!(d.P.xp>=0 && d.P.xp<1e8)) return null;
  if (d.G) try { const t=JSON.parse(JSON.stringify(d.G)); if (!(t.level>=1 && t.level<=LEVELS)) throw 0; migrate(t); refresh(t, d.P); for (let i=0;i<300;i++) step(t,1/60); } catch { d.G=null; }
  useLevel(level); return d;
}
function bringDlg(d) {
  const L=levelOf(d.P.xp).level, won=Object.keys(d.P.maps).length, end = () => { if (location.hash) history.replaceState(null, '', location.pathname); };
  dialog(`<h2>Traer progreso</h2><p>Jugador nivel ${L}, ${won} ${won===1?'nivel superado':'niveles superados'} y ${starsWon(d.P)} estrellas${d.G?`, con una partida a medias en el nivel ${d.G.level}`:''}.</p><p>Si aquí ya tienes progreso, se conserva el perfil con más experiencia y lo mejor de cada nivel.</p>`, [
    ['Traer este progreso', () => { d.P.reset=Save.resets; if (running()) d.G=null; if (d.G) migrate(d.G); adopt(d); if (d.G) G=d.G; level=G?G.level:unlocked(); newDemo(); layout(); persist(true); end(); titleDlg(); }, 'main'],
    ['Ahora no', () => { end(); titleDlg(); }, 'alt']]);
}
async function bringFromLink() {
  if (playing || !location.hash.startsWith(MOVE_KEY)) return;
  const d=await readCode(location.hash.slice(MOVE_KEY.length)); if (playing) return;
  if (d) bringDlg(d); else dialog('<h2>Traer progreso</h2><p>El enlace no vale o está incompleto. Cópialo de nuevo entero.</p>', [['Entendido', () => { history.replaceState(null, '', location.pathname); titleDlg(); }, 'main']]);
}
function finishTutorial(win, k) {
  const gift=win && k===1 && !P.tut, done=win && k===TUT.length && P.tut<k, report=win ? '' : lossReport();
  if (win) P.tut=Math.max(P.tut,k); const first=win && k===1 && !P.toured, home=() => { newDemo(); titleDlg(); };
  bankOnly(); persist(true); Coach.stop(); sel=gun=ghost=null; hint(); hud(); paused=true;
  const text = first ? `${gift?`Te llevas ${TUT_STARS} estrellas. `:''}Ahora te enseño en qué gastarlas y qué más hay en el inicio.` : k<TUT.length ? `Ahora toca el siguiente: ${TUT[k].name.toLowerCase()}.` : `Ya conoces todas las armas del principio. El resto se desbloquean al subir de nivel de jugador.${done ? `</p><p class="rec"><b>Te llevas ${TUT_STARS} estrellas más.</b> Úsalas en el árbol de mejoras.` : ''}`;
  const acts = !win ? [['Reintentar', () => start(-k), 'main']] : first ? [['Ver la visita guiada', () => { home(); tour(); }, 'main'], ['Tutorial 2: '+TUT[1].name, () => start(-2), 'alt']]
    : k<TUT.length ? [[`Tutorial ${k+1}: ${TUT[k].name}`, () => start(-k-1), 'main']] : done ? [['Gastar mis estrellas', () => { home(); treeDlg(); }, 'main']] : [];
  if (!first) acts.push(['Salir al inicio', home, acts.length ? 'alt' : 'main']);
  setTimeout(() => pickDlg(() => { dialog(win ? `<h2>Tutorial ${k} superado</h2><p>${text}</p>` : `<h2>Han roto la línea</h2>${report || '<p>Prueba a poner más torretas donde los soldados pasan más tiempo.</p>'}`, acts); drawReport(); }), win?900:500);
}
function treeDlg() {
  const free=starsFree(P), star='<span class="st">'+START+'</span>';
  dialog(`<h2>Árbol de mejoras</h2><p class="bal">${star}<b>${free}</b> ${free===1?'estrella libre':'estrellas libres'} de ${starsWon(P)}. Las ventajas son permanentes.</p><div class="tree">`+TREE.map(b=>`<h3>${b.name}</h3>`+b.nodes.map((n,i)=>{ const q=treeState(P,n.id), now=fmt(q.rank*n.per), nx=fmt((q.rank+1)*n.per);
    return `<div class="node ${q.open?'':'off'}"><div><b>${n.name}</b><p>${n.info}</p><span>${q.open ? (q.rank?n.text.replace('{}',now):'Sin comprar')+(q.full?'':`. Siguiente: ${nx}\u00a0%`) : `Necesita ${OPEN_RANK} rangos en ${b.nodes[i-1].name.toLowerCase()}`}</span><i>${[...Array(n.max).keys()].map(k=>`<u class="${k<q.rank?'on':''}"></u>`).join('')}</i></div><button data-t="${n.id}" ${q.can?'':'disabled'} aria-label="Comprar ${n.name}">${q.full?'Máx.':star+q.cost}</button></div>`; }).join('')).join('')+'</div>',
    [...(starsSpent(P) ? [['Recuperar todas las estrellas', () => { P.tree={}; P.credit=0; persist(true); treeDlg(); }, 'alt']] : []), ['Volver', titleDlg, 'alt', 'back']], 'tall');
}
function specDlg(t) {
  const c=specCost(G,t), D=TOWERS[t.type];
  dialog(`<h2>Especializa: ${D.name}</h2><p>Elige un camino por $${c}. No se puede cambiar.</p><div class="opts"></div>`, [['Ahora no', close, 'alt']]);
  dlgActs=[...dlgActs, ...[1,2].map(k=>['',()=>{ specialize(G,t,k); persist(); close(); hud(); }])];
  SPECS[t.type].forEach((q,i)=>{ const b=document.createElement('button'); b.className='opt'; b.dataset.i=i+1; b.append(Object.assign(document.createElement('strong'),{textContent:i?'B':'A',className:i?'blue':'red'})); b.insertAdjacentHTML('beforeend',`<span><b>${q.name}</b>${q.info}</span>`); $('box').querySelector('.opts').append(b); });
}
function start(n, diff=0, inf=false) {
  bankOnly(); if (n<0) { if (running() && G.level>0) kept=G; } else { kept=null; P.games++; level=n; }
  G=newGame(P, n, diff, inf); begin(); persist(true); if (n<0) Coach.run(LESSONS[-n-1]());
}
function resume() { level=G.level; useLevel(level); refresh(G,P); begin(); if (G.wave) { pauseDlg(); } }
function begin() { Coach.stop(); playing=true; speed=1; $('speed').textContent='1x'; $('speed').classList.remove('on'); fx=[]; decals=[]; acc=0; hud.l=0; layout(); paintGround(); cam.x=-K; clampCam(); close(); hud(); if (!G.wave && G.level>0) G.level>1 || G.diff || G.inf ? toast(`Nivel ${G.level}`, `${zoneOf(G.level).name}. ${G.inf?'Oleadas sin fin':wavesOf(G.level)+' oleadas'}${G.diff?', '+DIFFS[G.diff].name.toLowerCase():''}.`) : toast('Tu turno', 'Elige una torreta abajo y toca una casilla. Arrastra para mover el mapa.'); }
function pauseDlg() {
  if (G.level<0) { dialog(`<h2>En pausa</h2><p>Tutorial ${-G.level}, oleada ${G.wave} de ${wavesOf(G.level)}. Si sales, tendrás que empezar este tutorial de nuevo.</p>`, [['Seguir', close, 'main'], ['Salir', titleDlg, 'alt']]); return; }
  dialog(`<h2>En pausa</h2><p>Nivel ${G.level}${G.diff?' '+DIFFS[G.diff].name.toLowerCase():''}${G.inf?' supervivencia':''}, oleada ${G.wave}${G.inf?'':' de '+wavesOf(G.level)}. Te quedan ${G.lives} vidas. Si sales, la partida se guarda y puedes seguir otro día.</p>`, [['Seguir', close, 'main'], ['Guardar y salir', () => { bank(); persist(true); titleDlg(); }, 'alt']]); }
function bankOnly() { if (G && G.xp) { P.xp += G.xp; G.xp = 0; } if (G && G.kills) { P.kills += G.kills; G.kills = 0; } }
function bank() { bankOnly(); persist(); }
function levelDlg() { const L=levelOf(P.xp), k=perks(P); dialog(`<h2>Jugador nivel ${L.level}</h2><p>Te faltan ${L.need-L.into} de experiencia para el siguiente nivel. Cada nivel te deja elegir una mejora permanente.</p><p>Torretas: ${k.open.length} de 10. Nivel máximo de torreta: ${k.maxLv} de ${TOP_MAXLV}. Dinero inicial: ${k.start}.</p><p>${SAVED[status]}</p>`, playing ? [['Seguir', close, 'main']] : [['Volver', titleDlg, 'main'], ['Pasar mi progreso a otro sitio', moveDlg, 'alt'], ...loginAct()]); }
// Ficha del arma recién desbloqueada, con los valores que tendrá al construirla
const GOOD = {tirador:'Sargentos, capitanes y francotiradores', llamas:'Grupos de soldados muy juntos', antiaereo:'Todoterrenos y blindados ligeros', artilleria:'Carros de combate y grupos grandes', misiles:'Todoterrenos y todo tipo de carros', [AIR]:'Grupos grandes y vehículos'};
function weaponDlg(id, next) {
  const T=TOWERS[id], a=T && stats({mod:treeMods(P)}, {type:id, lv:0});
  const facts = T ? [['Daño', fmt(a.dmg<20 ? a.dmg : Math.round(a.dmg))], ['Disparos', fmt(Math.round(100*PACE/a.cd)/100)+'/s'], ['Alcance', fmt(a.range)], ['Tipo', T.area ? 'Daño en zona' : 'A un objetivo'], ['Precio', '$'+Math.round(T.cost*treeMods(P).cost)]]
    : [['Daño', '5 bombas'], ['Espera', AIR_CD+' s'], ['Alcance', 'Todo el mapa'], ['Tipo', 'Daño en zona'], ['Precio', 'Gratis']];
  dialog(`<h2>${T ? T.name : 'Apoyo aéreo'}</h2><div class="weapon"><i></i><p>${T ? T.info+' La tienes abajo, con las demás torretas.' : 'Pulsa el botón del avión, junto a la oleada, y toca dónde quieres el bombardeo.'}</p><dl>${[...facts, ['Mejor contra', GOOD[id]]].map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`, [['Entendido', next, 'main']]);
  let pic = T && icon(id,168); if (!T) { pic=document.createElement('canvas'); pic.width=pic.height=168; const c=pic.getContext('2d'); c.scale(68,68); plane(c, 1.3, 1.235); }
  $('box').querySelector('.weapon i').append(pic);
}
function pickDlg(after) {
  const n=pendingPicks(P); if (n<1) { after ? after() : (close(), hud()); return; }
  dialog(`<h2>Elige una mejora</h2><p>Es permanente y vale para todas tus partidas.${n>1?' Te quedan '+n+' por elegir.':''}</p><div class="opts"></div>`, []);
  dlgActs = options(P).map(id => ['', () => { choose(P, G && !G.over && !G.won ? G : null, id); snd('level'); persist(true); TOWERS[id] || id===AIR ? weaponDlg(id, () => pickDlg(after)) : pickDlg(after); }]);
  options(P).forEach((id,i) => { const b=document.createElement('button'); b.className='opt'; b.dataset.i=i; const T=TOWERS[id], k=perks(P);
    b.append(T ? icon(id,124) : Object.assign(document.createElement('strong'),{textContent:id==='nivel'?'Nv '+(k.maxLv+1):id===AIR?'Aéreo':'+$'+MONEY_STEP}));
    b.insertAdjacentHTML('beforeend', T ? `<span><small>Siguiente arma</small><b>${T.name}</b>${T.info}</span>` : id==='nivel' ? `<span><b>Torretas hasta el nivel ${k.maxLv+1}</b>Todas podrán mejorarse una vez más.</span>` : id===AIR ? `<span><small>Siguiente arma</small><b>Apoyo aéreo</b>Un bombardeo donde tú digas, cada ${AIR_CD} segundos.</span>` : `<span><b>Más dinero inicial</b>Empezarás cada nivel con ${k.start+MONEY_STEP}.</span>`); $('box').querySelector('.opts').append(b); });
}
function finish(win) {
  if (G.level<0) { finishTutorial(win, -G.level); return; }
  const report=win ? '' : lossReport(), n=win?starsOf(G.lives):0, kills=G.kills, w=G.wave, lives=G.lives, lv=G.level, diff=G.diff, inf=G.inf, M=P[DIFFS[diff].id], best=P.inf[lv]||0; let up=0; if (win) { up=Math.max(0,n-(M[lv]||0)); M[lv]=Math.max(M[lv]||0,n); if (!diff) level=Math.min(LEVELS,lv+1); } if (inf) P.inf[lv]=Math.max(best,w); bankOnly(); persist(true); sel=gun=ghost=null; air=false; hint(); hud(); paused=true;
  // Sin perder ninguna vida se recomienda la siguiente dificultad que aún no ha superado
  const up2 = win && lives>=LIVES ? DIFFS.findIndex((d,i) => i>diff && !P[d.id][lv]) : -1, rec = DIFFS[up2];
  setTimeout(() => pickDlg(() => { dialog(win ? `<h2>Nivel ${lv} superado${diff?' en '+DIFFS[diff].name.toLowerCase():''}</h2>${stars(n)}<p>Has conservado ${lives} de ${LIVES} vidas y ganas ${Math.round(starXp(lv,n)*DIFFS[diff].xp*treeMods(P).xp)} de experiencia extra.${up?` ${up>1?up+' estrellas nuevas':'Una estrella nueva'} para el árbol de mejoras.`:''}${n<3?' Con '+(n<2?10:20)+' vidas o más tendrías '+(n+1)+' estrellas.':''}</p>${rec?`<p class="rec"><b>No se te ha colado nadie.</b> Te recomiendo repetirlo en ${rec.name.toLowerCase()}: da x${fmt(rec.xp)} de experiencia y hasta 3 estrellas más.</p>`:''}` : inf ? `<h2>Oleada ${w}</h2><p>${w>best?'Es tu nuevo récord de supervivencia en el nivel '+lv+'.':'Tu récord de supervivencia en el nivel '+lv+' sigue en la oleada '+best+'.'}</p>${report}` : `<h2>Han roto la línea</h2><p>Llegaste a la oleada ${w} de ${wavesOf(lv)}. La experiencia conseguida se conserva: úsala para volver más fuerte.</p>${report}`, [...(rec ? [[`Probar en ${rec.name.toLowerCase()}`, () => start(lv,up2), 'main']] : []), ...(win && lv<LEVELS ? [[`Jugar nivel ${lv+1}`, () => start(lv+1), rec?'alt':'main']] : []), [win?'Repetir nivel '+lv:'Reintentar', () => start(lv,diff,inf), rec || (win && lv<LEVELS)?'alt':'main'], ...(inf ? [['Compartir récord', () => shareDlg(lv, survivalDlg), 'alt']] : []), ...(up ? [['Árbol de mejoras', () => { newDemo(); titleDlg(); treeDlg(); }, 'alt']] : []), ['Salir al inicio', () => { newDemo(); titleDlg(); }, 'alt']]); drawReport(); }), win?900:500);
}

// ---------- Guardado ----------
const snapshot = () => ({v:1, at:Date.now(), P, G: G && G.level<0 ? kept : running() ? G : null});
const round = (k,v) => typeof v==='number' && v%1 ? Math.round(v*100)/100 : v;      // partidas largas: ocupa la mitad
function persist(now) { saveT=0; Save.put(JSON.parse(JSON.stringify(snapshot(), round)), now); }
Save.status(s => { status=s; if (s==='anon' && !$('dlg').hidden && $('dlg').className==='title') titleDlg(); });
// Al mezclar dos copias se conserva el perfil con más experiencia y la partida más reciente
function adopt(d) {
  if (!validSave(d)) return false; d.P=upgradeTree(d.P); const tut=Math.max(P.tut||0, d.P.tut||0), toured=P.toured||d.P.toured, skip=P.skip||d.P.skip, mine=P.xp+(G?.xp||0), theirs=d.P.xp+(d.G?.xp||0);
  if (theirs > mine || (theirs===mine && d.P.picks.length>P.picks.length)) { const mine={}; for (const f of ['maps','hard','vet','inf']) mine[f]={...P[f]}; P={...newProfile(),...d.P}; for (const f in mine) { P[f]={...P[f]}; for (const k in mine[f]) P[f][k]=Math.max(P[f][k]||0,mine[f][k]); } }
  P.tut=tut; if (toured) P.toured=true; if (skip) P.skip=true; return true;
}
function boot(hot) {
  let at=0; for (const d of [Save.local(), hot]) if (validSave(d) && (migrate(d.G), adopt(d)) && d.at>=at) { at=d.at; G=d.G; }
  level = G ? G.level : unlocked(); newDemo(); layout(); titleDlg(); requestAnimationFrame(frame); if (hot?.play && G) resume();
  Save.cloud().then(d => { if (d===undefined) return; const need=Save.resets, stale=x => (x.P.reset||0)<need;
    // La cuenta ha pedido empezar de cero, o lo que hay aquí es de otra cuenta: se tira lo de este dispositivo
    if (stale({P}) || Save.foreign) { P={...newProfile(), reset:need}; G=kept=null; at=0; level=1; if (playing) { Coach.stop(); playing=false; } d=d && validSave(d) && !stale(d) ? d : null; if (d) { migrate(d.G); adopt(d); G=d.G; level=G?G.level:unlocked(); } newDemo(); layout(); titleDlg(); persist(true); return; }
    // Gana la partida a medias más reciente; al entrar por primera vez en la cuenta, la que vaya más avanzada
    const old=d && (!validSave(d) || stale(d)); if (old) d=null; if (d) { migrate(d.G); if (playing) useLevel(G.level); if (d.at>at && playing && G.level<0) kept=d.G; const fresh=!playing && (Save.joined ? d.G && (!running() || d.G.wave>G.wave) : d.at>at); adopt(d); if (fresh) { G=d.G; } if (!playing) level = G ? G.level : unlocked(); } if (playing) { refresh(G,P); hud(); } else if (!$('dlg').hidden && $('dlg').className==='title') titleDlg(); if (at || playing || old) persist(true); }).then(bringFromLink);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { bank(); persist(true); if (!paused) pauseDlg(); } });
new ResizeObserver(() => { const r=$('view').getBoundingClientRect(); if (Math.round(r.width)!==Math.round(W) || Math.round(r.height)!==Math.round(H)) layout(); }).observe($('view'));
document.fonts?.ready.then(() => {});
window.claude?.hot?.snapshot?.(() => ({...snapshot(), play:playing && G.level>0}));
window.juego = {get G() { return G; }, get P() { return P; }, get K() { return K; }, cam, fx:()=>fx.length, get decals() { return decals; }, mixGround};
addEventListener('hashchange', bringFromLink);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
