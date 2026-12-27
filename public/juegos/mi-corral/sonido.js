// Sonidos hechos al vuelo con el navegador, sin archivos: cada animal tiene su voz, y la caja, las monedas y las faenas la suya.
// Se apaga en Ajustes. Lo elegido se queda en el aparato, no en la partida.
const Sonido = (() => {
  const KEY = 'mi-corral-sonido'; let on = true, ctx = null, out = null, hiss = null, vol = 1, pan = 0, run = 0, runT = 0, next = 3; const last = {};
  try { on = localStorage.getItem(KEY)!=='no'; } catch {}
  // Los móviles solo dejan sonar después de tocar la pantalla
  function wake() { if (!on) return; if (!ctx) { const C = window.AudioContext||window.webkitAudioContext; if (!C) return; ctx = new C(); const l = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = .55; out.connect(l); l.connect(ctx.destination); hiss = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate); const d = hiss.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; } if (ctx.state!=='running') ctx.resume().catch(() => {}); }
  // Un golpe de sonido con su subida y su bajada
  function end(node,t,l,v,soft=.01) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*vol,t+Math.min(soft,l/2)); g.gain.exponentialRampToValueAtTime(.0001,t+l); node.connect(g); if (ctx.createStereoPanner&&pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); }
  // f: notas por las que pasa. trem: temblor por segundo. lp y bp: filtros, para que parezca una garganta
  function tone(at,f,l,v=.2,{type='sine',trem=0,deep=.5,lp=0,bp=0,q=3,vib=0,soft}={}) {
    const t = ctx.currentTime+at, o = ctx.createOscillator(); o.type = type; f = [].concat(f); o.frequency.setValueAtTime(f[0],t); f.slice(1).forEach((x,i) => o.frequency.exponentialRampToValueAtTime(x,t+l*(i+1)/(f.length-1)));
    let n = o; if (lp||bp) { const b = ctx.createBiquadFilter(); b.type = bp?'bandpass':'lowpass'; b.frequency.value = bp||lp; b.Q.value = bp?q:.7; n.connect(b); n = b; }
    if (trem) { const g = ctx.createGain(), m = ctx.createOscillator(), a = ctx.createGain(); g.gain.value = 1-deep/2; a.gain.value = deep/2; m.frequency.value = trem; m.connect(a); a.connect(g.gain); m.start(t); m.stop(t+l); n.connect(g); n = g; } if (vib) { const m = ctx.createOscillator(), a = ctx.createGain(); m.frequency.value = vib; a.gain.value = f[0]*.05; m.connect(a); a.connect(o.frequency); m.start(t); m.stop(t+l); }
    end(n,t,l,v,soft); o.start(t); o.stop(t+l+.02);
  }
  function noise(at,l,v=.15,hz=3000,q=1,type='bandpass') { const t = ctx.currentTime+at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = hiss; b.type = type; b.frequency.value = hz; b.Q.value = q; s.connect(b); end(b,t,l,v,.004); s.start(t,Math.random()*.5); s.stop(t+l+.02); }
  const r = (a,b) => a+Math.random()*(b-a);
  const VOZ = {
    hen() { const k = r(.9,1.15), n = 2+Math.floor(r(0,3)); for (let i=0;i<n;i++) tone(i*.15,[620*k,430*k],.09,.16,{type:'sawtooth',bp:1100,q:2}); if (Math.random()<.4) tone(n*.15,[560*k,900*k,600*k],.28,.16,{type:'sawtooth',bp:1300,q:2}); },
    rooster() { for (const [a,f,l] of [[0,[620,760],.16],[.2,[760,880],.16],[.4,[880,1180,1120],.5],[.92,[1120,980,560],.75]]) tone(a,f,l,.2,{type:'sawtooth',bp:1500,q:1.4,vib:7}); },
    sheep() { const k = r(.88,1.12); tone(0,[330*k,390*k,340*k],r(.55,.8),.24,{type:'sawtooth',bp:900,q:1.2,trem:9,deep:.75,soft:.05}); },
    goat() { const k = r(.9,1.15); tone(0,[500*k,590*k,470*k],r(.45,.7),.2,{type:'sawtooth',bp:1300,q:1.3,trem:15,deep:.85,soft:.04}); },
    cow() { const k = r(.9,1.1); tone(0,[125*k,165*k,150*k,98*k],r(1,1.4),.42,{type:'sawtooth',lp:560,vib:4,soft:.18}); },
    ox() { tone(0,[82,112,100,66],1.5,.5,{type:'sawtooth',lp:420,vib:3,soft:.2}); },
    pig() { const n = 2+Math.floor(r(0,2)), k = r(.9,1.2); for (let i=0;i<n;i++) { tone(i*.19,[150*k,105*k],.14,.3,{type:'sawtooth',lp:800,trem:42,deep:.9}); noise(i*.19,.12,.1,650,1.5); } },
    iber() { for (let i=0;i<2;i++) { tone(i*.24,[118,84],.18,.32,{type:'sawtooth',lp:650,trem:36,deep:.9}); noise(i*.24,.15,.1,520,1.5); } },
    quail() { for (const [a,f] of [[0,1900],[.12,2300],[.21,2100]]) tone(a,[f,f*1.12],.07,.1); },
    perdiz() { for (let i=0;i<4;i++) tone(i*.13,[900,700],.08,.12,{type:'square',bp:1700,q:3}); },
    pavo() { for (let i=0;i<9;i++) tone(i*.055,[i%2?760:520,i%2?540:700],.055,.15,{type:'sawtooth',bp:1100,q:1.5}); },
    dog() { for (let i=0;i<1+Math.floor(r(0,2));i++) { tone(i*.24,[330,560,210],.13,.26,{type:'sawtooth',lp:1500}); noise(i*.24,.07,.07,1200); } },
    bee() { tone(0,[210,235,205],.9,.05,{type:'sawtooth',lp:1200,trem:24,deep:.4,soft:.2}); }, chirp() { for (let i=0;i<3;i++) tone(i*.1,[r(2600,3300),r(3200,3900)],.06,.05); }, cricket() { for (let i=0;i<4;i++) tone(i*.07,4300,.035,.025); },
  };
  const FX = {
    coin(n=0) { const f = 880*Math.pow(2,Math.min(12,n)/12); tone(0,f,.07,.1,{type:'triangle'}); tone(.05,f*1.5,.2,.12,{type:'triangle'}); }, till() { noise(0,.05,.13,5200,1,'highpass'); tone(.03,1568,.4,.13,{type:'triangle'}); tone(.09,2093,.55,.12,{type:'triangle'}); },
    cut() { noise(0,.09,.13,r(3200,5200),.8); }, sow() { noise(0,.06,.05,1500,1); tone(0,[260,170],.07,.08); }, pick(n=0) { tone(0,[430+n*22,760+n*30],.075,.12); }, drop() { tone(0,[520,330],.07,.1); }, snip() { for (let i=0;i<4;i++) noise(i*.13,.05,.12,6200,2); }, pour() { noise(0,.1,.05,900,.8); },
    build() { for (let i=0;i<3;i++) { tone(i*.16,[210,95],.09,.3,{type:'triangle'}); noise(i*.16,.05,.12,1800,1); } }, tap() { tone(0,[620,540],.035,.05); }, bell() { tone(0,1319,.35,.12,{type:'triangle'}); tone(.14,1760,.5,.12,{type:'triangle'}); }, sad() { tone(0,[330,250],.22,.1,{type:'triangle'}); }, heart() { tone(0,[700,980],.12,.08); tone(.1,[930,1250],.16,.08); },
    trueno() { noise(0,1.6,.32,150,.5,'lowpass'); noise(.25,1.3,.22,90,.5,'lowpass'); }, lluvia() { noise(0,1.1,.035,2600,.4); },
    silba() { tone(0,[1500,2300],.16,.16); tone(.2,[1700,2700,2100],.34,.16); },
    goal() { [523,659,784,1047].forEach((f,i) => tone(i*.09,f,i===3?.5:.16,.15,{type:'triangle'})); }, level() { [523,659,784,1047,1319].forEach((f,i) => { tone(i*.1,f,i===4?.8:.18,.15,{type:'triangle'}); tone(i*.1,f/2,.2,.07); }); }, night() { [660,523,392].forEach((f,i) => tone(i*.22,f,.6,.09)); }, door() { tone(0,[190,120],.12,.2,{type:'triangle'}); noise(.02,.1,.05,700,1); }, whistle() { tone(0,[1500,2300],.16,.11); tone(.2,[1700,2500,1500],.32,.11); },
  };
  // Suena una cosa como mucho cada `gap` segundos, para que muchas a la vez no hagan ruido
  function play(f,name,gap=.07,at,S) { if (!on||!ctx||ctx.state!=='running') return; const t = ctx.currentTime; if (t-(last[name]??-9)<gap) return; vol = 1; pan = 0; if (at&&S&&at.x!==undefined) { const dx = at.x-S.p.x, d = Math.hypot(dx,at.z-S.p.z); vol = Math.max(0,1-d/11); pan = Math.max(-.7,Math.min(.7,dx/9)); if (vol<.06) return; } last[name] = t; try { f(); } catch (e) { console.warn('sonido',e); } }
  const buzz = p => { if (on) try { navigator.vibrate&&navigator.vibrate(p); } catch {} };
  const fx = (n,gap,at,S,...a) => play(() => FX[n](...a),n,gap,at,S), voz = (h,gap,at,S) => play(VOZ[h],'v'+h,gap,at,S);
  function event(e,S) {
    const near = {x:e.x,z:e.z}, here = e.x!==undefined&&near; switch (e.k) {
      case 'coin': if (e.to==='me') { const t = performance.now(); run = t-runT<450 ? run+1 : 0; runT = t; fx('coin',.05,0,0,run); if (!run) buzz(12); } break;
      case 'fly': if (e.to==='me') { const t = performance.now(); run = t-runT<450 ? run+1 : 0; runT = t; fx('pick',.045,0,0,Math.min(12,run)); } else if (e.from==='me') fx('drop',.06); break;
      case 'sale': fx('till',.25,here,S); break; case 'cobro': fx('till',.25,here,S); break; case 'cut': fx('cut',.05,here,S); break; case 'sow': fx('sow',.05,here,S); break; case 'shorn': fx('snip',.2,here,S); break;
      case 'v2': { const n = {visita:'bell',vendedor:'bell',feria:'goal',feria_aviso:'bell',feria_fin:'level',capitulo:'level',tormenta:'trueno',arcoiris:'goal',zorro_fuera:'goal',robo:'sad',comprado:'till',cava:'cut',tortilla:'bell',dice:'pick'}[e.id]; if (n) fx(n,.3); if (e.id==='ladra'&&e.perro) voz('dog',.5); if (e.id==='calma') voz('sheep',.3,here,S); break; }
      case 'hecho': fx('bell',.4,here,S); break;
      case 'built': fx('build',.3,here,S); buzz([18,60,18,60,18]); break; case 'up': fx('bell',.2); break; case 'silba': fx('silba',1,here,S); break; case 'regateo': case 'propina': fx('till',.2,here,S); break; case 'regalo': fx('bell',.3); break; case 'gold': fx('goal',.3); buzz(30); break; case 'lay': if (Math.random()<.3) voz('hen',1.2,here,S); break; case 'heart': fx('heart',.3,here,S); break; case 'sad': fx('sad',.6,here,S); break;
      case 'goal': fx('goal',.5); buzz([20,50,40]); break; case 'level': case 'mast': case 'raza': fx('level',.8); buzz([25,40,25,40,60]); break; case 'order': fx('goal',.5); fx('till',.2); buzz(35); break; case 'neworder': case 'friend': fx('bell',.5); break; case 'doble': case 'racha': fx('heart',.2); buzz(20); break;
      case 'enter': case 'leave': fx('door',.3); break; case 'noche': fx('night',2); break; case 'gallo': case 'amanece': voz('rooster',4); break; case 'fuga': case 'vuelta': case 'pillada': voz('goat',.4); break; case 'born': fx('heart',.5,here,S); break; case 'buff': if (e.b==='dog') voz('dog',.5); else fx('level',.8); break;
    }
  }
  // De vez en cuando, el animal que tengas más a mano dice algo
  function tick(S,dt) {
    if (on&&ctx&&!S.room&&typeof Extra!=='undefined'&&Extra.lluvia(S)>.2) fx('lluvia',.5);
    if (!on||!ctx||S.room||(next -= dt)>0) return; next = r(2.5,6.5); if (Sim.night(S)) { play(VOZ.cricket,'cri',1); return; }
    const L = []; const add = (h,a) => { for (const o of a) { const d = Math.hypot(o.x-S.p.x,o.z-S.p.z); if (d<8) L.push({h,o}); } }; add('hen',S.hens.filter(h => h.age>=1)); add('sheep',S.sheep); for (const h of HERDS) if (S.herd[h].on) add(h==='quail'||h==='ox'?h:h,S.herd[h].a); if (S.bees.length) add('bee',BEES.slice(0,S.bees.length)); if (S.dog) add('dog',[S.dog]);
    if (!L.length) { play(VOZ.chirp,'chi',2); return; } const kinds = [...new Set(L.map(q => q.h))], h = kinds[Math.floor(Math.random()*kinds.length)], q = L.filter(q => q.h===h); voz(h,1.5,q[Math.floor(Math.random()*q.length)].o,S);
  }
  if (typeof document!=='undefined') { for (const k of ['pointerdown','keydown','touchend']) document.addEventListener(k,wake,{passive:true}); document.addEventListener('visibilitychange',() => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (on) ctx.resume().catch(() => {}); }); document.addEventListener('click',e => { if (e.target.closest&&e.target.closest('[data-a]')) fx('tap',.03); }); }
  return {event, tick, VOZ, FX, get on() { return on; }, set(v) { on = !!v; try { localStorage.setItem(KEY,on?'si':'no'); } catch {} if (on) { wake(); setTimeout(() => fx('bell',0),60); } else if (ctx) ctx.suspend().catch(() => {}); }, voz:(h,at,S) => voz(h,.1,at,S), wake};
})();
