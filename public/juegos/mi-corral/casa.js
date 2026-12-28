// La casa: empieza en ruinas, se restaura por fases y se amuebla. Reglas y dibujo de los muebles; no toca la pantalla.
// S.casa = {f: fase, m: muebles puestos [{k,x,z,r,c}], g: guardados [{k,c}], p: colores elegidos, d: lo ya dejado para la siguiente obra {producto: cuánto}, v: sube con cada cambio}
if (typeof Casa==='undefined') globalThis.Casa = (() => {
  // Cada fase dice cómo es la casa y qué cuesta llegar a ella. x y z: medidas por dentro
  const F = [
    {n:'Casa en ruinas', x:4, z:3.2},
    {n:'Casa con tejado', x:4, z:3.2, c:250, need:{}, d:'Tapa el agujero del tejado y saca los escombros. Podrás poner muebles.'},
    {n:'Casa reformada', x:4, z:3.2, c:3500, need:{wool:8}, d:'Paredes nuevas, ventanas y flores. Podrás elegir los colores de fuera.'},
    {n:'Casa con salón', x:5.2, z:3.7, c:30000, need:{honey:12}, d:'Un ala nueva y mucho más sitio por dentro.'},
    {n:'Casa de dos plantas', x:6.2, z:4.3, c:160000, need:{wool:30, cheese:10}, d:'Una planta más, balcón y aún más sitio.'},
    {n:'Casa señorial', x:7.2, z:4.8, c:600000, need:{jamon:4, honey:30}, d:'Torre, porche y jardín. La mejor casa del valle.'},
  ];
  // Muebles. w, d: lo que ocupan. h: puntos de hogar. f: fase desde la que se venden. pared: se cuelga al fondo. suelo: se pisa. fijo: no se vende
  const M = {
    cama:{n:'Cama', w:2, d:2.4, h:0, fijo:1}, espejo:{n:'Espejo', w:1.2, d:.35, h:0, fijo:1}, cocina:{n:'Cocina', w:2.4, d:.9, h:0, fijo:1}, album:{n:'Álbum', w:1.8, d:.65, h:0, fijo:1},
    planta:{n:'Planta', w:.8, d:.8, c:60, h:1, f:1}, silla:{n:'Silla', w:.7, d:.7, c:80, h:1, f:1}, mesa:{n:'Mesa', w:1.4, d:1, c:140, h:2, f:1}, alfombra:{n:'Alfombra', w:2.4, d:1.6, c:180, h:2, f:1, suelo:1}, cuadro:{n:'Cuadro', w:1, d:.15, c:220, h:2, f:1, pared:1}, retrato:{n:'Retrato de raza', w:1.05, d:.15, c:1500, h:4, f:1, pared:1, raza:1}, lampara:{n:'Lámpara', w:.6, d:.6, c:260, h:2, f:1}, cojin:{n:'Cama del perro', w:1, d:.9, c:300, h:2, f:1},
    flores:{n:'Jarrón con flores', w:.6, d:.6, c:450, h:2, f:2}, sillon:{n:'Sillón', w:1.1, d:1, c:700, h:3, f:2}, estante:{n:'Librería', w:1.5, d:.5, c:900, h:3, f:2}, redonda:{n:'Alfombra redonda', w:2.4, d:2.4, c:1100, h:3, f:2, suelo:1}, armario:{n:'Armario', w:1.4, d:.7, c:1400, h:3, f:2}, reloj:{n:'Reloj de cuco', w:.9, d:.15, c:1800, h:3, f:2, pared:1}, baul:{n:'Baúl', w:1.1, d:.7, c:2200, h:3, f:2},
    sofa:{n:'Sofá', w:2.2, d:1, c:6000, h:5, f:3}, chimenea:{n:'Chimenea', w:1.8, d:.7, c:9000, h:6, f:3}, tocadiscos:{n:'Tocadiscos', w:.9, d:.7, c:12000, h:5, f:3}, rueca:{n:'Rueca', w:1.3, d:.5, c:14000, h:5, f:3}, tapiz:{n:'Tapiz', w:1.6, d:.15, c:16000, h:5, f:3, pared:1},
    comedor:{n:'Mesa de comedor', w:2, d:1.8, c:35000, h:7, f:4}, acuario:{n:'Acuario', w:1.6, d:.7, c:45000, h:7, f:4}, banera:{n:'Bañera', w:2, d:1.1, c:50000, h:7, f:4}, tele:{n:'Televisor', w:1.5, d:.7, c:60000, h:7, f:4},
    piano:{n:'Piano', w:2, d:1.2, c:140000, h:10, f:5}, gallina:{n:'Gallina de oro', w:1, d:1, c:250000, h:12, f:5}, fuente:{n:'Fuente', w:1.8, d:1.8, c:320000, h:12, f:5},
  };
  const ALTO = ['espejo','cocina','armario','estante','chimenea'];
  const TONO = ['#e2574c','#3f9bbf','#58b947','#ffc93c','#ff8fb4','#b48cf2','#fff6e6','#a56b3f'];
  // Colores que se eligen. papel y suelo, dentro; pared, techo y puerta, fuera
  const P = {
    papel:{n:'Paredes', c:['#a8dcd1','#ffd9a8','#f7b9c4','#bcd7f2','#d9c8f2','#c9e3a6','#fff0d2','#e98f7a']},
    suelo:{n:'Suelo', c:['#e2a868','#b9763f','#f0d3a0','#8a5a38','#cfd6dc','#e8b7a0']},
    dibujo:{n:'Dibujo de la pared', c:['Rayas','Liso','Lunares','Flores','Rombos','Madera'], txt:1},
    losa:{n:'Tipo de suelo', c:['Tablas','Baldosas','Ajedrez','Espiga'], txt:1},
    pared:{n:'Fachada', c:['#fff3dd','#ffd9a8','#f7b9c4','#bfe0f5','#cfe8b4','#e9dcff','#f2a27c','#ffffff'], fuera:1},
    techo:{n:'Tejado', c:['#e2574c','#3f8fbf','#4f9d3c','#7657ad','#6e7887','#e8903c','#ff8fb4','#8a5a38'], fuera:1},
    puerta:{n:'Puerta', c:['#3f8fbf','#e2574c','#4f9d3c','#ffc93c','#7657ad','#8a5a38'], fuera:1},
  };
  const NEW = () => ({f:0, v:0, d:{}, g:[], p:{papel:0,suelo:0,dibujo:0,losa:0,pared:0,techo:0,puerta:0}, m:[{k:'cama',x:-2.9,z:-2,r:0,c:0},{k:'espejo',x:.2,z:-3,r:0,c:3},{k:'cocina',x:2.75,z:-2.75,r:0,c:0},{k:'album',x:3.65,z:1.1,r:3,c:0}]});
  const FIJOS = Object.keys(M).filter(k => M[k].fijo);
  // Una partida antigua, o con algo raro, se completa sola
  function wake(S) {
    const n = NEW(), c = S.casa = {...n,...S.casa}; c.f = Math.max(0,Math.min(F.length-1,c.f|0)); c.p = {...n.p,...c.p}; const ok = o => o&&M[o.k]; { const q = (F[c.f+1]||{}).need||{}, d = c.d&&typeof c.d==='object' ? c.d : {}; c.d = {}; for (const g in q) { const n = Math.min(q[g],Math.floor(d[g])||0); if (n>0) c.d[g] = n; } }
    c.g = (c.g||[]).filter(o => ok(o)&&!M[o.k].fijo); c.m = (c.m||[]).filter(o => ok(o)&&Number.isFinite(o.x+o.z)); for (const k of FIJOS) if (!c.m.some(o => o.k===k)) c.m.push(n.m.find(o => o.k===k)); return c;
  }
  const size = o => { const m = M[o.k], t = (o.r||0)%2; return t ? [m.d,m.w] : [m.w,m.d]; }, rect = o => { const [w,d] = size(o); return {x0:o.x-w/2,x1:o.x+w/2,z0:o.z-d/2,z1:o.z+d/2}; };
  const DX = [0,1,0,-1], DZ = [1,0,-1,0], front = (o,q=.5) => { const r = o.r||0, l = M[o.k].d/2+q; return {x:o.x+DX[r]*l, z:o.z+DZ[r]*l}; };
  const at = (S,k) => S.casa.m.find(o => o.k===k), solid = o => !M[o.k].suelo&&!M[o.k].pared;
  // Pone las medidas y los puntos de la casa como están en esta partida
  let last = null, lastV = -1;
  function use(S,ROOMS) { const c = S.casa; if (!c||last===c&&lastV===c.v) return; last = c; lastV = c.v; const R = ROOMS.house; R.x = F[c.f].x; R.z = F[c.f].z; for (const k of FIJOS) { const o = at(S,k); R.st[k] = {...front(o), n:M[k].n, px:o.x, pz:o.z}; } }
  const rects = S => S.casa.m.filter(solid).map(rect);
  // Ventanas del fondo: ahí no se cuelga nada
  const wins = f => { const x = F[f].x; return f>=4 ? [-x*.62,0,x*.62] : f===3 ? [-x*.62,x*.62] : [-x*.72]; };
  const inter = (a,b,g=0) => a.x0-g<b.x1&&a.x1+g>b.x0&&a.z0-g<b.z1&&a.z1+g>b.z0;
  // ¿Cabe aquí este mueble? Devuelve por qué no, o nada. n: su número si ya estaba puesto
  function check(S,o,n=-1) {
    const R = F[S.casa.f], m = M[o.k], r = rect(o), e = .02; if (r.x0<-R.x-e||r.x1>R.x+e||r.z0<-R.z-e||r.z1>R.z+e) return 'Se sale de la casa';
    const L = S.casa.m.filter((_,i) => i!==n); if (m.pared) return wins(S.casa.f).some(x => Math.abs(x-o.x)<.65+m.w/2) ? 'Ahí hay una ventana' : L.some(q => M[q.k].pared&&inter(rect(q),r)) ? 'Ahí ya hay algo colgado' : L.some(q => ALTO.includes(q.k)&&inter(rect(q),{...r,z1:r.z1+.4})) ? 'Lo tapa: '+M[estorbo(S,o,n).k].n.toLowerCase() : '';
    if (ALTO.includes(o.k)&&L.some(q => M[q.k].pared&&inter({...rect(q),z1:rect(q).z1+.4},r))) return 'Taparía lo que hay colgado'; if (m.suelo) return ''; if (L.some(q => solid(q)&&inter(rect(q),r,-.02))) return 'Choca con: '+M[estorbo(S,o,n).k].n.toLowerCase(); if (inter(r,{x0:-.95,x1:.95,z0:R.z-1.7,z1:R.z+1})) return 'Taparía la puerta';
    const no = reach(S,[...L,o]); return no ? 'No se podría llegar: '+M[no.k].n.toLowerCase() : '';
  }
  // El mueble que no le deja sitio, para señalarlo
  const estorbo = (S,o,n=-1) => { const m = M[o.k], r = rect(o); if (m.suelo) return null; return S.casa.m.find((q,i) => { if (i===n) return false; const p = M[q.k].pared, b = rect(q); return m.pared ? p&&inter(b,r)||ALTO.includes(q.k)&&inter(b,{...r,z1:r.z1+.4}) : p ? ALTO.includes(o.k)&&inter({...b,z1:b.z1+.4},r) : solid(q)&&inter(b,r,-.02); })||null; };
  // Si no cabe por poco, el hueco más cercano. Lo colgado solo se mueve a los lados
  const VUELTA = []; for (let x=-6;x<=6;x++) for (let z=-6;z<=6;z++) if (x||z) VUELTA.push([x/4,z/4,Math.hypot(x,z)]); VUELTA.sort((a,b) => a[2]-b[2]); const LADOS = [...Array(40)].map((_,i) => [(i%2?-1:1)*(1+(i>>1))/4,0,0]);
  function hueco(S,o,n=-1) { let caros = 0; for (const [x,z,d] of M[o.k].pared ? LADOS : VUELTA) { if (d>6.1) continue; const q = snap(S,{...o,x:o.x+x,z:o.z+z}), no = check(S,q,n); if (!no) return q; if (no.startsWith('No se')&&++caros>25) return null; } return null; }
  // Se camina desde la puerta y hay que llegar a la cama, la cocina, el espejo y el álbum
  function malla(S,L) {
    const R = F[S.casa.f], q = .2, nx = Math.floor((R.x-.4)*2/q)+1, nz = Math.floor((R.z*2-.6)/q)+1, X = i => -R.x+.4+i*q, Z = j => -R.z+.4+j*q, B = L.filter(solid).map(rect), seen = new Uint8Array(nx*nz);
    const free = (i,j) => { const x = X(i), z = Z(j); for (const b of B) { const dx = x-Math.max(b.x0,Math.min(b.x1,x)), dz = z-Math.max(b.z0,Math.min(b.z1,z)); if (dx*dx+dz*dz<.17) return false; } return true; };
    const s = [[Math.round((R.x-.4)/q),nz-4]]; seen[s[0][0]+s[0][1]*nx] = 1; while (s.length) { const [i,j] = s.pop(); for (const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]) if (a>=0&&b>=0&&a<nx&&b<nz&&!seen[a+b*nx]&&free(a,b)) { seen[a+b*nx] = 1; s.push([a,b]); } }
    const L2 = []; for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) if (seen[i+j*nx]) L2.push({x:X(i),z:Z(j)}); return L2;
  }
  // Devuelve el primero al que no se podría llegar, o nada
  function reach(S,L) { const C = malla(S,L); return L.filter(o => M[o.k].fijo).find(o => { const p = front(o); return !C.some(q => (q.x-p.x)**2+(q.z-p.z)**2<.2); }); }
  // Si un mueble se pone encima de alguien, se aparta al sitio libre más cercano
  function aparta(S,p) { const C = malla(S,S.casa.m), d = q => (q.x-p.x)**2+(q.z-p.z)**2; if (!C.length) return; const q = C.reduce((a,b) => d(b)<d(a) ? b : a); if (d(q)>.03) { p.x = q.x; p.z = q.z; } }
  // Lleva un punto cualquiera al hueco de la rejilla más cercano. Lo que se cuelga va siempre al fondo
  function snap(S,o) { const R = F[S.casa.f], [w,d] = size(o), g = v => Math.round(v*4)/4, lim = (v,a) => Math.max(-a,Math.min(a,v)); o.x = lim(g(o.x),R.x-w/2); o.z = M[o.k].pared ? -R.z+.08 : lim(g(o.z),R.z-d/2); if (M[o.k].pared) o.r = 0; return o; }
  // Primer sitio libre, cerca de donde estás
  function first(S,k,p,c=0) { const R = F[S.casa.f], L = []; for (let x=-R.x;x<=R.x;x+=.5) for (let z=-R.z;z<=R.z;z+=.5) L.push([x,z]); L.sort((a,b) => (a[0]-p.x)**2+(a[1]-p.z)**2-(b[0]-p.x)**2-(b[1]-p.z)**2); for (const [x,z] of L) { const o = snap(S,{k,x,z,r:0,c}); if (!check(S,o)) return o; } return snap(S,{k,x:0,z:0,r:0,c}); }
  // Al crecer la casa, lo que estaba pegado a una pared se va con ella
  function grow(S) { const c = S.casa, a = F[c.f], b = F[c.f+1], ax = b.x-a.x, az = b.z-a.z; c.f++; for (const o of c.m) { if (Math.abs(o.x)>a.x*.3) o.x += Math.sign(o.x)*ax; if (o.z<-a.z*.2) o.z -= az; else if (o.z>a.z*.4) o.z += az; } c.v++; }
  // Puntos de hogar: solo cuenta el primero de cada clase, así que vale la pena variar
  const hogar = S => [...new Set(S.casa.m.map(o => o.k))].reduce((n,k) => n+M[k].h,0)+S.casa.f*2;

  // ---- Dibujo: cada mueble mira hacia delante (z positiva) y está centrado en el suelo. c: su color ----
  const W1 = '#a56b3f', W2 = '#c98b4b', W3 = '#8a5a38', CR = '#fff6e6', legs = (b,w,d,h,c=W1,t=.1) => { for (const s of [-1,1]) for (const q of [-1,1]) b.box(t,h,t,s*(w/2-t/2-.03),0,q*(d/2-t/2-.03),c,{r:.02}); };
  const DIB = {
    cama(b,c) { b.box(2,.35,2.4,0,0,0,W1,{r:.08}); b.box(1.9,.35,2.3,0,.3,.02,'#ffffff',{r:.14}); b.box(1.96,.38,1.5,0,.32,.45,c,{r:.14}); b.box(2,1.2,.2,0,0,-1.1,W3,{r:.1}); b.box(1.2,.25,.5,0,.62,-.75,CR,{r:.12}); },
    espejo(b,c) { b.box(1.15,2.1,.14,0,.1,-.08,c,{r:.12}); b.box(.9,1.82,.16,0,.24,-.06,'#cdeef6',{r:.1}); b.box(.1,1.1,.17,.18,.7,-.05,'#ffffff',{r:.03,rz:-.35}); },
    cocina(b,c) { b.box(2.3,1,.8,0,0,-.03,CR,{r:.06}); b.box(2.4,.1,.88,0,1,0,'#8f98a8',{r:.03}); b.box(.8,.62,.06,-.5,.2,.39,'#4a4f5c',{r:.05}); b.box(.9,.7,.05,.6,.15,.38,c,{r:.05}); b.cyl(.26,.26,.05,-.5,1.1,.02,'#3b3f4a'); b.cyl(.22,.3,.13,-.5,1.14,.02,'#5a5f6e'); b.box(.5,.05,.09,-.05,1.2,.02,'#3b3f4a',{r:.02}); b.cyl(.2,.2,.02,-.5,1.22,.02,'#ffd84a'); b.box(2.2,.1,.4,0,1.95,-.24,W1,{r:.03}); ['#e2574c','#58b947','#ffc64d','#3f9bbf'].forEach((k,i) => b.cyl(.14,.14,.32,-.7+i*.45,2.05,-.24,k)); },
    album(b,c) { b.box(1.7,1.1,.55,0,0,0,W1,{r:.06}); b.box(1.8,.1,.62,0,1.08,0,W2,{r:.03}); b.box(1.5,.7,.05,0,.2,.27,c,{r:.05}); [['#ffc93c',.5],['#d5dbe3',0],['#e39a5c',-.5]].forEach(([k,x]) => { b.cyl(.13,.1,.1,x,1.18,0,'#5b3a29'); b.cyl(.06,.18,.3,x,1.26,0,k); b.ball(.17,x,1.6,0,k,{sy:.7}); }); },
    planta(b,c) { b.cyl(.3,.22,.45,0,0,0,c); b.cyl(.27,.27,.04,0,.43,0,'#5b3a29'); b.ball(.42,0,.95,0,'#5fae3a',{lod:1,sy:1.2}); b.ball(.28,.22,1.15,.1,'#79c44a',{lod:1}); b.ball(.24,-.22,1.05,.12,'#6dbb3c',{lod:1}); },
    silla(b,c) { legs(b,.62,.62,.45); b.box(.64,.1,.64,0,.42,0,W2,{r:.04}); b.box(.52,.08,.52,0,.51,.02,c,{r:.04}); b.box(.62,.65,.09,0,.5,-.27,W1,{r:.05}); },
    mesa(b,c) { legs(b,1.3,.9,.65,W1,.12); b.box(1.4,.1,1,0,.65,0,W2,{r:.04}); b.box(.5,.02,1.02,0,.75,0,c,{r:.01}); b.cyl(.14,.1,.14,.4,.76,.1,'#ffffff'); b.cyl(.2,.2,.04,-.35,.76,0,'#ffffff'); b.ball(.1,-.35,.86,0,'#ffb347',{lod:1}); },
    alfombra(b,c) { b.box(2.4,.03,1.6,0,0,0,c,{r:.02}); b.box(2.1,.034,1.3,0,0,0,CR,{r:.02}); b.box(1.85,.038,1.05,0,0,0,c,{r:.02}); for (let i=0;i<8;i++) for (const s of [-1,1]) b.box(.1,.02,.05,s*1.24,0,-.7+i*.2,CR,{r:.01}); },
    cuadro(b,c) { b.box(1,.85,.1,0,1.35,0,'#ffc64d',{r:.04}); b.box(.84,.69,.12,0,1.43,0,'#bfe6f5',{r:.02}); b.box(.84,.28,.125,0,1.43,0,'#7bc558',{r:.02}); b.ball(.13,.2,1.95,.05,'#ffd84a',{lod:1,sz:.3}); b.ball(.15,-.15,1.72,.05,c,{lod:1,sz:.4}); },
    lampara(b,c) { b.cyl(.26,.28,.06,0,0,0,W3); b.cyl(.04,.04,1.3,0,.05,0,'#ffc64d'); b.cyl(.2,.36,.45,0,1.3,0,c); b.ball(.14,0,1.32,0,'#fff3b0',{lod:1}); },
    cojin(b,c) { b.cyl(.5,.46,.24,0,0,0,c); b.cyl(.38,.38,.05,0,.2,0,CR); b.ball(.1,.15,.32,.1,'#ffffff',{lod:1,sx:1.6}); },
    flores(b,c) { b.cyl(.26,.26,.6,0,0,0,W1); b.cyl(.18,.12,.32,0,.6,0,c); for (let i=0;i<6;i++) { const a = i*1.05; b.ball(.11,Math.cos(a)*.17,1.05+(i%2)*.12,Math.sin(a)*.17,['#ff7fa5','#ffd84a','#ffffff'][i%3],{lod:1}); } b.ball(.17,0,.98,0,'#6dbb3c',{lod:1}); },
    sillon(b,c) { b.box(1.1,.45,1,0,.06,0,c,{r:.12,dark:.15}); b.box(1.1,1,.3,0,.1,-.35,c,{r:.13}); for (const s of [-1,1]) b.box(.26,.62,.95,s*.42,.1,.02,c,{r:.12}); b.box(.6,.16,.65,0,.48,.12,CR,{r:.08}); },
    estante(b,c) { b.box(1.5,2,.1,0,0,-.2,W3,{r:.03}); for (const s of [-1,1]) b.box(.1,2,.5,s*.7,0,0,W1,{r:.03}); for (let y=0;y<4;y++) { b.box(1.4,.08,.48,0,.06+y*.6,0,W2,{r:.02}); if (y<3) for (let i=0;i<8;i++) if ((i+y*3)%7) b.box(.12,.34+((i*3+y)%3)*.05,.28,-.55+i*.155,.14+y*.6,.02,[c,'#ffc64d','#58b947','#3f9bbf','#ff8f6b'][(i+y)%5],{r:.02}); } },
    redonda(b,c) { b.disc(0,0,1.2,.012,CR); b.disc(0,0,1.08,.016,c); b.disc(0,0,.72,.02,'#ffd9a8'); b.disc(0,0,.35,.024,c); },
    armario(b,c) { b.box(1.4,2.1,.65,0,.08,0,W1,{r:.06}); b.box(1.5,.14,.72,0,2.12,0,W3,{r:.04}); for (const s of [-1,1]) { b.box(.6,1.75,.06,s*.33,.22,.32,c,{r:.05}); b.ball(.05,s*.1,1.1,.38,'#ffd84a',{lod:1}); } },
    reloj(b,c) { b.box(.6,.6,.2,0,1.4,.05,W1,{r:.04}); b.box(.62,.1,.3,-.17,2.03,.05,c,{r:.03,rz:.6}); b.box(.62,.1,.3,.17,2.03,.05,c,{r:.03,rz:-.6}); b.ball(.22,0,1.68,.14,CR,{sz:.2}); b.box(.03,.16,.03,0,1.68,.2,'#3b2a20'); b.box(.11,.03,.03,.05,1.67,.2,'#3b2a20'); for (const s of [-1,1]) { b.box(.02,.45,.02,s*.14,.95,.05,'#8f98a8'); b.cyl(.05,.04,.16,s*.14,.85,.05,'#ffc64d'); } },
    baul(b,c) { b.box(1.1,.45,.7,0,0,0,c,{r:.06,dark:.15}); b.box(1.14,.28,.74,0,.44,0,c,{r:.14}); for (const s of [-1,1]) b.box(.1,.74,.77,s*.35,0,0,W3,{r:.03}); b.box(.18,.2,.06,0,.38,.37,'#ffd84a',{r:.03}); },
    sofa(b,c) { b.box(2.2,.45,1,0,.06,0,c,{r:.12,dark:.15}); b.box(2.2,1,.3,0,.1,-.35,c,{r:.13}); for (const s of [-1,1]) { b.box(.26,.62,.95,s*.97,.1,.02,c,{r:.12}); b.box(.8,.16,.65,s*.42,.48,.12,CR,{r:.08}); } b.box(.42,.42,.16,-.6,.62,-.08,'#ffc64d',{r:.08,rx:-.2}); },
    chimenea(b,c) { b.box(1.8,1.2,.6,0,0,0,'#b7ada0',{r:.05}); for (let i=0;i<9;i++) b.ball(.17,-.75+(i%3)*.75,.2+(i/3|0)*.4,.29,['#a39a8d','#c9c2b6'][i%2],{lod:1,sz:.25,sx:1.3}); b.box(.9,.75,.08,0,.05,.3,'#2f2320',{r:.06}); b.box(1.95,.14,.75,0,1.2,.02,W1,{r:.04}); b.box(1,1.6,.45,0,1.3,-.08,'#c9c2b6',{r:.05}); for (const s of [-1,1]) b.cyl(.07,.07,.5,s*.12,.02,.36,W3,{n:8,rz:1.2*s}); b.ball(.2,0,.32,.36,'#ff8a2a',{lod:1,sy:1.4,sz:.4}); b.ball(.12,.02,.3,.42,'#ffd84a',{lod:1,sy:1.4,sz:.4}); b.cyl(.09,.07,.2,-.6,1.34,.05,c); b.cyl(.09,.07,.2,.6,1.34,.05,c); },
    tocadiscos(b,c) { b.box(.9,.7,.65,0,0,0,W1,{r:.05}); b.box(.75,.45,.04,0,.12,.32,c,{r:.03}); b.box(.8,.14,.6,0,.7,0,CR,{r:.04}); b.cyl(.24,.24,.03,-.08,.84,0,'#2f2320'); b.cyl(.08,.08,.035,-.08,.84,0,c); b.cyl(.06,.3,.36,.12,1.1,-.02,'#ffc64d',{n:16,rz:-.5}); b.cyl(.04,.04,.35,.08,.84,-.06,'#ffc64d'); },
    rueca(b,c) { b.box(1.1,.1,.3,0,.4,0,W1,{r:.03}); for (const s of [-1,1]) for (const q of [-1,1]) b.box(.07,.42,.07,s*.45,0,q*.2,W3,{r:.02}); b.cyl(.48,.48,.07,-.22,.92,0,W2,{n:20,rx:Math.PI/2}); b.cyl(.36,.36,.09,-.22,.92,0,CR,{n:20,rx:Math.PI/2}); b.box(.07,.75,.07,.4,.45,0,W3,{r:.02}); b.ball(.2,.4,1.25,0,c,{lod:1,sy:1.3}); },
    tapiz(b,c) { b.cyl(.04,.04,1.6,0,1.55,0,'#ffc64d',{n:8,rz:Math.PI/2}); b.box(1.4,1.35,.05,0,1,0,c,{r:.02}); b.box(1.2,1.1,.07,0,1.12,0,CR,{r:.02}); b.ball(.26,-.05,1.6,.04,'#ffffff',{lod:1,sz:.2}); b.ball(.13,.2,1.78,.05,'#3b2a20',{lod:1,sz:.3}); b.box(1.2,.24,.08,0,1.14,0,'#7bc558',{r:.02}); for (let i=0;i<7;i++) b.box(.06,.14,.04,-.6+i*.2,.88,0,'#ffc64d',{r:.01}); },
    comedor(b,c) { legs(b,1.7,.85,.7,W1,.14); b.box(1.9,.12,1,0,.7,0,W2,{r:.05}); b.box(.6,.02,1.02,0,.82,0,c,{r:.01}); b.cyl(.16,.12,.2,0,.83,0,'#ffffff'); b.ball(.18,0,1.12,0,'#ff7fa5',{lod:1}); for (const x of [-.55,.55]) for (const s of [-1,1]) { b.cyl(.14,.14,.03,x,.83,s*.3,'#ffffff'); b.box(.45,.08,.4,x,.42,s*.66,c,{r:.03}); b.box(.45,.6,.07,x,.42,s*.85,W1,{r:.04}); for (const t of [-1,1]) b.box(.06,.42,.06,x+t*.18,0,s*.8,W1); } },
    acuario(b,c) { b.box(1.6,.65,.65,0,0,0,c,{r:.06}); b.box(1.5,.8,.58,0,.66,0,'#7fd3ee',{r:.03}); b.box(1.55,.08,.63,0,1.44,0,'#4a4f5c',{r:.02}); b.box(1.5,.1,.6,0,.66,0,'#f0d9a0',{r:.02}); [[-.4,1.1,'#ff8a2a'],[.1,.95,'#ffd84a'],[.45,1.2,'#ff7fa5']].forEach(([x,y,k]) => { b.ball(.1,x,y,.29,k,{lod:1,sx:1.5,sz:.4}); b.ball(.06,x-.17,y,.29,k,{lod:1,sy:1.4,sz:.4}); }); for (const x of [-.6,.3,.62]) b.box(.05,.45,.03,x,.72,.29,'#58b947',{r:.01,rz:.12}); },
    banera(b,c) { b.box(2,.65,1.05,0,.12,0,'#ffffff',{r:.25}); b.box(1.75,.06,.8,0,.74,0,'#8fd6ee',{r:.02}); for (let i=0;i<9;i++) b.ball(.13+(i%3)*.04,-.7+(i%5)*.3,.82,-.2+(i%3)*.2,'#ffffff',{lod:1}); for (const s of [-1,1]) for (const q of [-1,1]) b.ball(.1,s*.75,.08,q*.35,'#ffc64d',{lod:1}); b.cyl(.04,.04,.35,.85,.75,-.3,'#ffc64d'); b.box(.3,.06,.06,.72,1.08,-.3,'#ffc64d',{r:.02}); b.ball(.1,-.3,.95,.05,'#ffd84a',{lod:1,sx:1.3}); b.box(.5,.05,1.1,-.65,.76,0,c,{r:.02}); },
    tele(b,c) { b.box(1.5,.5,.6,0,0,0,W1,{r:.05}); b.box(1.15,.85,.55,0,.52,-.02,c,{r:.1}); b.box(.75,.6,.06,-.12,.64,.25,'#bfe6f5',{r:.08}); b.box(.75,.2,.065,-.12,.64,.25,'#7bc558',{r:.03}); for (const y of [.8,1.05]) b.ball(.06,.42,y,.27,'#ffd84a',{lod:1}); for (const s of [-1,1]) b.box(.03,.5,.03,s*.14,1.35,0,'#8f98a8',{r:.01,rz:-s*.45}); },
    piano(b,c) { b.box(2,1.15,.6,0,0,-.25,c,{r:.05}); b.box(2,.14,.45,0,.62,.2,c,{r:.04}); b.box(1.8,.05,.28,0,.76,.22,'#ffffff',{r:.01}); for (let i=0;i<10;i++) if (i%4!==2) b.box(.07,.04,.16,-.8+i*.175,.81,.16,'#2f2320',{r:.01}); for (const s of [-1,1]) b.box(.12,.62,.12,s*.9,0,.32,c,{r:.03}); b.box(.6,.35,.05,0,.9,.08,CR,{r:.02,rx:-.2}); b.box(.8,.4,.3,0,0,.45,W1,{r:.05}); },
    gallina(b,c) { b.cyl(.45,.5,.4,0,0,0,'#b7ada0',{n:20}); b.cyl(.48,.48,.06,0,.38,0,c,{n:20}); const g = '#ffcc33'; b.ball(.34,0,.82,-.04,g,{sz:1.15}); b.ball(.2,0,1.2,.2,g); b.ball(.17,0,1,-.42,g,{lod:1,sy:1.4,sz:.6}); b.ball(.07,0,1.42,.2,'#ffe58a',{lod:1,sy:1.3}); b.ball(.06,0,1.17,.42,'#e8a52a',{lod:1,sz:1.4}); },
    fuente(b,c) { b.cyl(.9,.82,.4,0,0,0,'#d8d0c4',{n:26}); b.cyl(.76,.76,.03,0,.39,0,'#8fd6ee',{n:26}); b.cyl(.14,.2,.7,0,.35,0,'#d8d0c4',{n:14}); b.cyl(.45,.2,.2,0,1,0,'#d8d0c4',{n:20}); b.cyl(.38,.38,.03,0,1.18,0,'#8fd6ee',{n:20}); b.ball(.14,0,1.36,0,c,{lod:1,sy:1.3}); for (let i=0;i<6;i++) { const a = i*1.047; b.ball(.05,Math.cos(a)*.52,.85,Math.sin(a)*.52,'#cdeef6',{lod:1,sy:3}); } },
  };
  return {estorbo, hueco, aparta, F, M, P, TONO, NEW, FIJOS, DIB, wake, use, rects, rect, check, snap, first, grow, hogar, at, front, wins, solid};
})();
if (typeof module!=='undefined') module.exports = globalThis.Casa;
