// Mi corral: dibujo del pueblo, con las piezas, la cámara y los personajes de world.js (World.kit). Solo lee: qué hay lo dice Pueblo.
const PuebloDib = k => {
  const {T, P, Build, Many, xf, view, fx, col, person, part, heroLook, tree, pine, bush, flower, fence, windowAt} = k, PU = Pueblo, B = () => new Build();
  let sc = null, sol, obras = null, clave = '', time = 0, agua = 0; const vistos = {};
  // Una semilla fija: el pueblo es igual en los dos móviles
  let sem = 7; const rnd = () => (sem = sem*16807%2147483647)/2147483647, uno = L => L[Math.floor(rnd()*L.length)], PIEDRA = ['#cfc6b8','#b9b0a2','#ddd5c8'];
  // La gente de aquí. Las caras se añaden a las de los vecinos de la granja
  Object.assign(k.GENTE,{eusebia:{skin:k.SKIN[0],hair:'#e9e6e1',shirt:'#5f6fae',pants:k.PANTS[1],w:0,s:.9,x:['mono','gafas'],bib:'#e9e2f4'}, tomas:{skin:k.SKIN[2],hair:k.HAIR[0],shirt:'#e08a3a',pants:k.PANTS[0],w:0,s:1.06,x:['gorra']}});
  P.pb_tabla = new Many(B().box(1.7,.1,.24,0,0,0,'#d9a566',{r:.02}).box(1.7,.1,.24,.06,.11,.03,'#c98b4b',{r:.02}),30);
  P.pb_geranio = new Many(B().cyl(.15,.2,.24,0,0,0,'#d9764a',{n:10}).ball(.19,0,.36,0,'#5fae3a',{lod:1}).ball(.09,-.11,.46,.09,'#e2324b',{lod:1}).ball(.09,.11,.48,.06,'#ff6f8a',{lod:1}).ball(.08,.01,.55,-.02,'#e2324b',{lod:1}),4);
  P.pb_gota = new Many(B().ball(.07,0,0,0,'#bfeaf7',{lod:3}),40,false);
  P.pb_farol = new Many(B().cyl(.1,.07,1.9,0,0,0,'#4a4f5c',{n:8}).cyl(.2,.2,.08,0,0,0,'#4a4f5c',{n:10}).box(.36,.07,.36,0,1.84,0,'#4a4f5c',{r:.03}).cyl(.3,.04,.22,0,2.22,0,'#4a4f5c',{n:8}),4);
  P.pb_luz = new Many(B().box(.28,.32,.28,0,1.9,0,'#ffffff',{r:.05}),4); P.pb_maleta = new Many(B().box(.5,.36,.18,0,.05,0,'#9a5b3a',{r:.05}).box(.16,.07,.05,0,.41,0,'#5b3a29',{r:.02}),2);

  // ---- Lo que no cambia ----
  function suelo() {
    const b = B(), d = B(); b.add(new T.PlaneGeometry(290,110),xf(-55,0,0,-Math.PI/2),'#a9c862'); for (let i=0;i<60;i++) b.disc((rnd()-.5)*64,(rnd()-.5)*50,1+rnd()*3,.006+i*.0002,uno(['#b6cf6e','#9dbf57','#bfcd78','#c9c27a']),.6+rnd()*.3);
    b.flat(-55,19.6,280,3.6,.1,.03,'#f1dfb4'); b.flat(-55,19.6,280,3,.1,.04,'#8f98a8'); for (let x=-160;x<37;x+=2.4) b.flat(x,19.6,1.1,.13,.05,.05,'#f7f3e6');
    for (let i=0;i<40;i++) { const x = (rnd()-.5)*66, z = -15.5-rnd()*16; rnd()<.55 ? pine(d,x,z,1+rnd()*.7) : tree(d,x,z,1+rnd()*.5); } for (const X of [22.6,-138]) for (let i=0;i<7;i++) tree(d,X+rnd()*4,-12+i*4.4,.9+rnd()*.5); for (let i=0;i<90;i++) { const x = -35-rnd()*104, z = -15.5-rnd()*14; rnd()<.5 ? pine(d,x,z,1+rnd()*.7) : tree(d,x,z,1+rnd()*.5); }
    for (const [x,z,s] of [[-19,3.4,1],[18.8,1,.95],[11.6,13.4,1.1],[-6.4,-9.4,.9],[7.6,-10.4,.9]]) tree(d,x,z,s); fence(d,-133,17.9,-2.6,17.9,'#d6c3a1'); fence(d,-133,-12.9,-21,-12.9,'#d6c3a1'); fence(d,2.6,17.9,21,17.9,'#d6c3a1');
    PU.RUINAS.forEach((r,i) => ruina(d,r.x,r.z,r.w,r.d,i));
    // El cartel de la entrada y el tablón, lo único que sigue en pie
    for (const s of [-1,1]) { d.box(.26,2.9,.26,s*2.3,0,17.3,'#8a5a38',{r:.05}); d.ball(.17,s*2.3,2.98,17.3,'#ffc93c',{lod:1}); } d.box(4.9,.75,.16,0,2.1,17.3,'#c98b4b',{r:.08}); d.box(4.6,.5,.18,0,2.22,17.3,'#fff6e6',{r:.05});
    const t = PU.TABLON; for (const s of [-1,1]) d.box(.15,2,.15,t.x+s*.95,0,t.z-1.05,'#8a5a38',{r:.03}); d.box(2.2,1.25,.12,t.x,.72,t.z-1.05,'#c98b4b',{r:.05}); d.roof(2.6,.8,.4,t.x,2,t.z-1.05,'#b9604a',{wall:'#c98b4b'}); [['#ffffff',-.6,.05],['#ffe27a',0,-.04],['#ffd0dc',.6,.07]].forEach(([c,x,r],i) => { d.box(.46,.6,.03,t.x+x,.98+i%2*.12,t.z-.97,c,{r:.01,rz:r}); d.ball(.045,t.x+x,1.55+i%2*.12,t.z-.94,'#e2574c',{lod:1}); });
    // El buzón caído, delante de una tapia
    d.box(1.8,.7,.3,-14.6,0,.1,PIEDRA[1],{r:.1}); d.cyl(.05,.05,1,-13.9,.08,.7,'#8a5a38',{n:6,rz:1.25}); d.box(.4,.3,.5,-13.2,.05,.65,'#e2574c',{r:.08,rz:.4}); sc.add(b.parts(false),d.parts());
  }
  const hierba = (d,x,z,n,r) => { for (let i=0;i<n;i++) d.box(.05,.25+rnd()*.35,.05,x+(rnd()-.5)*r*2,0,z+(rnd()-.5)*r*2,uno(['#8fae45','#a7bf55','#c2b85a']),{r:.01,rz:(rnd()-.5)*.6}); }, hiedra = (d,x,z,n) => { for (let i=0;i<n;i++) d.ball(.17+rnd()*.12,x+(rnd()-.5)*.5,.25+i*.24,z+rnd()*.1,uno(['#5a8f3c','#6fa648','#4c7d34']),{lod:1,sz:.5}); };
  // Paredes a medio caer, sin tejado. La de atrás es la más alta: así se ve lo de dentro
  function ruina(d,x,z,w,h,i=0) {
    const a = ['#d2c6b2','#c6b9a4','#d8cbb9','#cabda8'][i%4], n = Math.round(w/.8), q = w/n; d.box(w+.3,.14,h+.3,x,0,z,'#b3a893',{r:.05});
    for (let j=0;j<n;j++) { d.box(q+.02,1.1+Math.abs(Math.sin(j*1.9+i*2))*1.3,.32,x-w/2+q*(j+.5),0,z-h/2+.16,a,{r:.07,dark:.15}); if (Math.abs(j-(n-1)/2)>.8) d.box(q+.02,.35+Math.abs(Math.sin(j*2.7+i))*.7,.32,x-w/2+q*(j+.5),0,z+h/2-.16,a,{r:.07,dark:.15}); }
    for (const s of [-1,1]) for (let j=0;j<3;j++) d.box(.32,1.5-j*.42+rnd()*.3,h/3+.02,x+s*(w/2-.16),0,z-h/2+h/3*(j+.5),a,{r:.07,dark:.15}); d.box(w*.7,.16,.18,x,.3,z,'#6b4a33',{r:.03,ry:.4,rz:.14});
    hiedra(d,x-w/2+.3,z+h/2+.05,4); hiedra(d,x+w/2-.4,z-h/2+.4,6); hierba(d,x,z+h/2+.5,14,1.4); for (let j=0;j<7;j++) d.box(.25+rnd()*.3,.18+rnd()*.14,.25+rnd()*.2,x+(rnd()-.5)*(w+1),0,z+h/2+.3+rnd()*.8,uno(['#b9a48c','#96543f',...PIEDRA]),{r:.05,ry:rnd()*3});
  }
  // Una casa: ruina, en obras o arreglada. c: pared, tejado y puerta
  // fa: la fachada elegida entre los dos
  function casa(d,k0,s,[w,r,p],flores,fa={}) {
    const C = c => fa[c]&&PU.FAC[c].c[fa[c]]; w = C('w')||w; r = C('r')||r; p = C('p')||p;
    const {x,z} = PU.SITIO[k0]; if (s==='ruina') return ruina(d,x,z-.1,5.4,2.7,k0==='casa1'?0:2); d.box(5.8,.3,2.9,x,0,z-.2,'#c9b8a4',{r:.06}); d.box(5.4,s==='hecha'?2.5:1.7,2.5,x,.2,z-.2,s==='hecha'?w:'#d8cbb9',{r:.1,dark:.12}); const f = z+1.05;
    d.box(1.2,1.72,.14,x,.2,f,'#ffffff',{r:.05}); d.box(.96,1.58,.16,x,.2,f+.03,s==='hecha'?p:'#5b4a3f',{r:.05}); d.box(1.6,.16,.7,x,0,f+.35,'#d8c7b1',{r:.05}); for (let i=0;i<8;i++) if (Math.abs(i-3.5)>1) d.ball(.25,x-2.45+i*.7,.28,f,PIEDRA[i%2],{lod:1,sy:.7,sz:.35});
    if (s==='hecha') { d.roof(6.3,3.6,1.6,x,2.55,z-.2,r,{wall:w}); d.box(.55,1.2,.55,x+1.8,3.2,z-.6,w,{r:.05}); d.box(.7,.15,.7,x+1.8,4.35,z-.6,r,{r:.04}); d.ball(.07,x+.33,.95,f+.14,'#ffd84a',{lod:1});
      for (const q of [-1,1]) { const X = x+q*1.75; windowAt(d,X,1,f+.02,.8,.78); for (const e of [-1,1]) d.box(.2,.9,.08,X+e*.6,.94,f+.04,p,{r:.03}); d.box(1.1,.2,.28,X,.66,f+.15,'#a56b3f',{r:.05}); if (flores) for (let i=0;i<4;i++) d.ball(.11,X-.4+i*.27,.94,f+.2,['#e2324b','#ff6f8a'][i%2],{lod:1}); } for (let i=0;i<12;i++) { const X = x-2.6+i*.47; if (Math.abs(X-x)>1) flower(d,X,f+.45+(i%3)*.14,uno(['#ff7fa5','#ffd84a','#ffffff'])); } frente(d,x,f,fa.x||0,r); return; }
    // Andamio y materiales
    for (const q of [-2.9,-1,1,2.9]) d.cyl(.05,.05,3.5,x+q,0,f+.75,'#b9793f',{n:6}); for (const y of [1.55,2.9]) d.box(6.1,.1,.6,x,y,f+.6,'#e0b67c',{r:.02}); for (let i=0;i<8;i++) d.box(.5,.05,.06,x+2.4,.25+i*.34,f+1.02-i*.02,'#d9a566',{r:.01}); for (let i=0;i<4;i++) d.box(.14,.14,2.8,x-1.9+i*1.25,1.95+(i%2)*.05,z-.3,'#c98b4b',{r:.03}); sacos(d,x-2.2,f+1.5);
  }
  // Lo que se le añade a la fachada: macetas, hiedra, toldo, farolillos o banderines
  function frente(d,x,f,n,r) {
    if (n===1) { for (const q of [-1,1]) { d.cyl(.24,.32,.42,x+q*1.02,0,f+.35,'#d9764a',{n:12}); d.ball(.34,x+q*1.02,.62,f+.35,'#5fae3a',{lod:1}); for (let i=0;i<6;i++) d.ball(.08,x+q*1.02+Math.cos(i*1.05)*.26,.72+(i%2)*.1,f+.4+Math.sin(i*1.05)*.2,['#ff7fa5','#ffd84a','#ffffff'][i%3],{lod:1}); } for (const q of [-1.75,1.75]) for (let i=0;i<4;i++) d.ball(.1,x+q-.4+i*.27,.92,f+.22,['#ff7fa5','#ffd84a'][i%2],{lod:1}); }
    else if (n===2) { for (const q of [-1,1]) for (let i=0;i<13;i++) d.ball(.2+(i%3)*.04,x+q*(2.62-(i>8?(i-8)*.36:0)),.2+Math.min(i,8)*.27,f+.02+(i%2)*.05,['#5a8f3c','#6fa648','#4c7d34'][i%3],{lod:1,sz:.5}); }
    else if (n===3) { for (let i=0;i<9;i++) d.box(.56,.07,1.05,x-2.24+i*.56,2.02,f+.5,i%2?'#fffaf0':r,{rx:.38,r:.02}); for (const q of [-1,1]) d.cyl(.04,.04,1.85,x+q*2.42,0,f+.94,'#fffaf0',{n:6}); }
    else if (n===4) { for (let i=0;i<9;i++) { const u = i/8; d.ball(.12,x-2.5+u*5,2.3-Math.sin(u*Math.PI*3)**2*.18,f+.22,['#ffe27a','#ff9a6a','#8fd6ee'][i%3],{lod:1,sy:1.2}); } d.box(5.2,.03,.03,x,2.42,f+.22,'#43301f',{r:.01}); }
    else if (n===5) { for (let i=0;i<13;i++) { const u = i/12; d.box(.26,.26,.03,x-2.5+u*5,2.1-Math.sin(u*Math.PI)*.16,f+.16,TONO[i%4],{r:.02,rz:.78}); } }
  }
  // La granja escuela: el establo es una casa más; detrás de la verja, los recintos
  function escuela(d,s,fa) {
    casa(d,'escuela',s,['#f6e2c0','#4f8f5f','#c9703a'],0,fa); if (s==='ruina') hierba(d,-14,12,40,4); if (s!=='hecha') { for (let z=-12;z<18;z+=1.5) if (Math.abs(z-3.4)>1.6) bush(d,-22.2,z,1.1); return; }
    // Rótulo con una huella, y la campana en su poste
    d.box(2.5,.62,.12,-14,2.05,7.36,'#4f8f5f',{r:.08}); d.box(2.3,.44,.14,-14,2.14,7.36,'#fff6e6',{r:.05}); d.ball(.1,-14,2.3,7.44,'#c9703a',{lod:1}); for (const q of [-1,0,1]) d.ball(.05,-14+q*.11,2.44+(q?0:.04),7.44,'#c9703a',{lod:1});
    const c = PU.CAMPANA; d.box(.16,2.2,.16,c.x+.55,0,c.z-.9,'#8a5a38',{r:.04}); d.box(.9,.14,.14,c.x+.2,2.1,c.z-.9,'#8a5a38',{r:.03}); d.cyl(.26,.12,.3,c.x-.05,1.66,c.z-.9,'#ffc93c',{n:14}); d.ball(.07,c.x-.05,1.63,c.z-.9,'#8a5a38',{lod:1});
    // La verja, el paseo y los caminos entre recintos
    const V = PU.VERJA, m = (V.z0+V.z1)/2; fence(d,V.x,-12.6,V.x,V.z0,'#fffaf0'); fence(d,V.x,V.z1,V.x,17.9,'#fffaf0'); for (const z of [V.z0,V.z1]) { d.box(.26,2.7,.26,V.x,0,z,'#8a5a38',{r:.05}); d.ball(.18,V.x,2.8,z,'#ffc93c',{lod:1}); } d.box(.18,.6,V.z1-V.z0+.4,V.x,2.1,m,'#4f8f5f',{r:.06});
    d.flat(-13,m,20.8,2.6,.9,.021,'#c9a56a'); d.flat(-13,m,20.4,2.2,.8,.027,'#e9cd95');
  }

  // ---- El prado: lo pone cada pareja a su gusto ----
  // Las piezas que se repiten se modelan una vez y se copian giradas en su sitio
  const PZ = {}, pieza = (n,f) => { if (!PZ[n]) { const b = B(), v = sem; sem = 7+n.length*31+n.charCodeAt(0)*17; f(b); sem = v; PZ[n] = b; } return PZ[n]; };
  function pega(d,b,x,z,a=0,s=1) { const c = Math.cos(a), e = Math.sin(a), n = d.p.length/3; for (let i=0;i<b.p.length;i+=3) { const X = b.p[i], Z = b.p[i+2], p = b.n[i], q = b.n[i+2]; d.p.push(x+(X*c+Z*e)*s,b.p[i+1]*s,z+(Z*c-X*e)*s); d.n.push(p*c+q*e,b.n[i+1],q*c-p*e); } for (const v of b.c) d.c.push(v); for (const v of b.h) d.h.push(v); for (const v of b.i) d.i.push(n+v); }
  const {DIB, mata, TONO} = k.deco; // las mismas piezas que en la finca, en decoradib.js
  // Un metro de valla hacia la derecha, con su poste de salida. v: 0 madera, 1 blanca, 2 piedra, 3 seto, 4 troncos, 5 colores
  const POSTE = v => pieza('poste'+v,b => { if (v===2) b.box(.36,.72,.36,0,0,0,PIEDRA[2],{r:.08}); else if (v===3) b.ball(.29,0,.3,0,'#5f9f45',{lod:1,sy:1.25}); else if (v===4) { b.cyl(.11,.1,.78,0,0,0,'#8a5a38',{n:8}); b.cyl(.1,.1,.02,0,.77,0,'#d9a566',{n:8}); } else b.box(.15,v===5?.74:.82,.15,0,0,0,['#b07a48','#fffaf0'][v]||'#fffaf0',{r:.05,dark:.15}); });
  const VALLA = v => pieza('valla'+v,b => { if (v<2) for (const y of [.28,.55]) b.box(1,.1,.07,.5,y,0,['#b07a48','#fffaf0'][v],{r:.03}); else if (v===2) for (let i=0;i<2;i++) { b.box(.52,.3,.3,.26+i*.5,0,0,PIEDRA[i],{r:.09}); b.box(.5,.26,.28,i*.5+.3,.27,0,PIEDRA[1+i],{r:.09}); } else if (v===3) for (let i=1;i<4;i++) b.ball(.27,i*.25,.28,0,i%2?'#6fb352':'#5f9f45',{lod:1,sy:1.2}); else if (v===4) for (const y of [.24,.54]) b.cyl(.065,.065,1,.5,y-.5,0,'#a5703f',{n:7,rz:1.5708}); else { b.box(1,.08,.05,.5,.3,0,'#fffaf0',{r:.02}); for (let i=0;i<4;i++) b.box(.17,.6,.06,.12+i*.25,.06,.02,TONO[i],{r:.05}); } });
  // Una valla de recinto, de esquina a esquina
  function cerco(d,v,x0,z0,x1,z1) { const l = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(l)), a = -Math.atan2(z1-z0,x1-x0), P = VALLA(v), q = l/n; for (let i=0;i<n;i++) { const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n; pega(d,POSTE(v),x,z); const m = d.p.length; pega(d,P,0,0); for (let j=m;j<d.p.length;j+=3) { const X = d.p[j]*q, Z = d.p[j+2]; d.p[j] = x+X*Math.cos(a)+Z*Math.sin(a); d.p[j+2] = z+Z*Math.cos(a)-X*Math.sin(a); const N = d.n[j], M = d.n[j+2]; d.n[j] = N*Math.cos(a)+M*Math.sin(a); d.n[j+2] = M*Math.cos(a)-N*Math.sin(a); } } pega(d,POSTE(v),x1,z1); }
  const FLOR = (t,n) => pieza(`flor${t}${n}`,b => { const N = t===4?2:t===6?5:5; for (let i=0;i<N;i++) mata(b,t,(((i*.41+n*.23)%1)-.5)*.86,(((i*.67+n*.37)%1)-.5)*.86,i+n); });
  const adorno = (d,q) => pega(d,k.deco.pieza(q.k),q.x,q.z,-(q.g||0)*Math.PI/2);
  // Lo que se pone en los rincones de un recinto
  const RIN = [null,b => { b.box(1.1,.75,.75,0,.1,0,'#fff1dc',{r:.05}); b.ball(.24,0,.36,.37,'#5b4a3f',{lod:1,sz:.2}); b.roof(1.4,1,.45,0,.85,0,'#c9573f',{wall:'#fff1dc'}); },b => { b.disc(0,0,.8,.036,'#d8c39a',.72); b.disc(0,0,.66,.042,'#74cbe4',.72); },b => tree(b,0,0,.6),b => { for (const [x,z,r] of [[-.15,0,.4],[.35,-.1,.26],[-.1,.38,.2]]) b.ball(r,x,r*.5,z,PIEDRA[1],{lod:1,sy:.8}); },b => { b.cyl(.2,.2,1.1,0,-.3,0,'#9a6a42',{n:10,rz:1.5708}); b.cyl(.15,.15,1.12,0,-.31,0,'#d9a566',{n:10,rz:1.5708}); },b => { for (let i=0;i<7;i++) mata(b,1+i%3,Math.cos(i*.9)*.38,Math.sin(i*.9)*.3,i); },b => { b.cyl(.06,.05,1.2,0,0,0,'#4a4f5c',{n:7}); b.box(.24,.26,.24,0,1.18,0,'#ffe07a',{r:.04}); b.cyl(.22,.03,.14,0,1.43,0,'#4a4f5c',{n:7}); },b => { b.ball(.28,0,.28,0,'#e2574c'); b.ball(.285,0,.28,0,'#fffaf0',{sx:.35}); }];
  function recinto(d,q) {
    const c = PU.caja(q), {x,z} = q, W = c.w/2-.1, Z = c.d/2-.1; d.flat(x,z,c.w-.15,c.d-.15,.25,.05,['#a5cf62','#ecd6a4','#e8c964','#b4d874','#b98a5a','#cfc6b8'][q.s]);
    const n = Math.round(c.w*c.d), en = i => [x+(((i*.6180+q.x*.37)%1+1)%1-.5)*(c.w-.7),z+(((i*.7548+q.z*.71)%1+1)%1-.5)*(c.d-.7)]; if (q.s===2) for (let i=0;i<n*1.3;i++) { const [a,b] = en(i); d.box(.3,.02,.04,a,.06,b,'#f6e08f',{r:.005,s:1,ry:i}); } if (q.s===3) for (let i=0;i<n;i++) { const [a,b] = en(i); mata(d,[1,2,5][i%3],a,b,i); } if (q.s===5) for (let i=0;i<n*1.5;i++) { const [a,b] = en(i); d.disc(a,b,.24+(i%3)*.05,.056+(i%9)*.0008,PIEDRA[i%3],.8); }
    for (const [a,b,e,f] of [[-W,-Z,W,-Z],[-W,-Z,-W,Z],[W,-Z,W,Z],[-W,Z,W,Z]]) cerco(d,q.v,x+a,z+b,x+e,z+f); for (const [k0,a,b] of [['d',-W+.75,-Z+.6],['e',-W+.7,Z-.6],['f',W-.7,Z-.6]]) if (q[k0]) pega(d,pieza('rin'+q[k0],RIN[q[k0]]),x+a,z+b,0,k0==='d'?1:.85);
    // El cartel con las estrellas de su mejor raza y el comedero
    d.box(1.5,.44,.1,x,.72,z+Z+.16,'#8a5a38',{r:.05}); d.box(1.36,.32,.12,x,.78,z+Z+.16,'#fff6e6',{r:.03}); for (let j=0;j<q.n;j++) d.ball(.075,x+(j-(q.n-1)/2)*.26,.94,z+Z+.24,q.n>3?'#b45cf0':'#ffc21f',{lod:1,sz:.5}); d.box(1,.26,.4,x+W-.75,0,z-Z+.5,'#8a5a38',{r:.05}); d.box(.84,.04,.26,x+W-.75,.24,z-Z+.5,'#ffd24a',{r:.02});
  }
  // Lo pintado de un prado: caminos con el borde redondeado, vallas y flores
  const FONDO = ['','#c9a56a','#a9a295','#9c5a40','#8f999e','#8a5f38','#dcc48a'];
  function capas(d,E,p) {
    const W = PU.PRADO.w, H = PU.PRADO.h, dentro = (x,z,L) => L.some(r => x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1), L = E.rec.map(PU.caja), ES = [[.38,.38],[-.38,.38],[.38,-.38],[-.38,-.38]];
    for (let i=p*W;i<p*W+W;i++) for (let j=0;j<H;j++) {
      const {x,z} = PU.PRADO&&PU.centro(i,j), t = PU.pintado(E,'cam',i,j), c = t&&PU.PINTA.cam[t].t; if (t) { const v = (a,b) => PU.pintado(E,'cam',i+a,j+b)>0, m = v(1,0), n = v(-1,0), a = v(0,1), b = v(0,-1);
        // Cada casilla es un cuadro con las esquinas de fuera redondeadas
        const s = (g,r,y,col) => { const o = new T.Shape(), h = .5+g, e = [n||b,n||a,m||a,m||b], x0 = m?-.5:-h, x1 = n?.5:h, y0 = a?-.5:-h, y1 = b?.5:h, q = (k0) => e[k0] ? 0 : r; o.moveTo(x0+q(3),y1); o.lineTo(x1-q(0),y1); o.quadraticCurveTo(x1,y1,x1,y1-q(0)); o.lineTo(x1,y0+q(1)); o.quadraticCurveTo(x1,y0,x1-q(1),y0); o.lineTo(x0+q(2),y0); o.quadraticCurveTo(x0,y0,x0,y0+q(2)); o.lineTo(x0,y1-q(3)); o.quadraticCurveTo(x0,y1,x0+q(3),y1); d.add(new T.ShapeGeometry(o,3),xf(x,y,z,-Math.PI/2),col); };
        s(.12,.42,.022,FONDO[t]); s(0,.34,.028,c); const k0 = i*7+j*13; if (t===3) for (let u=0;u<4;u++) d.flat(x+(u%2-.5)*.5+(j%2)*.0,z+((u>>1)-.5)*.5,.42,.2,.03,.033,u%3?'#b96849':'#d98d6c'); else if (t===4) for (const [a,b] of ES) d.flat(x+a*.62,z+b*.62,.42,.42,.06,.033,k0%2^(a*b>0)?'#cbd1d4':'#a9b1b6'); else if (t===5) for (let u=0;u<3;u++) d.flat(x,z-.33+u*.33,.98,.28,.03,.033,(k0+u)%2?'#cf9a63':'#b67f4b'); else for (let u=0;u<(t===2?6:3);u++) d.disc(x+Math.sin(k0+u*2.4)*.36,z+Math.cos(k0*1.7+u*2.1)*.36,t===2?.07:.1,.033+u*.0004,t===2?PIEDRA[u%3]:t===6?'#fff0c8':'#f4e2b8'); }
      const f = PU.pintado(E,'flo',i,j); if (f&&!dentro(x,z,L)) pega(d,FLOR(f,(i*5+j*3)%4),x,z,0,1); const v = PU.pintado(E,'val',i,j); if (v&&!dentro(x,z,L)) { pega(d,POSTE(v-1),x,z); if (PU.pintado(E,'val',i-1,j)) pega(d,VALLA(v-1),x,z); if (PU.pintado(E,'val',i,j+1)) pega(d,VALLA(v-1),x,z,-Math.PI/2); }
    }
  }
  // Donde acaba lo comprado: una valla, un cartel y maleza detrás
  function linde(d,E) { const x = PU.limite(E); if (E.tierra>=PU.PRADO.n) { fence(d,x,-12.6,x,17.9,'#d6c3a1'); return; } fence(d,x,-12.6,x,17.9,'#d6c3a1'); d.box(.1,1.2,.1,x+.35,0,6,'#8a5a38',{r:.03}); d.box(1.3,.62,.1,x+.35,.85,6.05,'#fff6e6',{r:.05}); d.box(.5,.12,.12,x+.35,1.1,6.06,'#58b947',{r:.02}); d.box(.12,.5,.12,x+.35,.91,6.06,'#58b947',{r:.02}); for (let X=x-2;X>-133;X-=2.6) { const z = -10.5+rnd()*26; rnd()<.3 ? tree(d,X,z,.7+rnd()*.3) : bush(d,X,z,.8+rnd()*.7); hierba(d,X-1,-10+rnd()*25,7,1.5); } }
  // Cada prado tiene dos mallas, lo puesto y lo pintado, y se rehace solo la que cambia
  const prado = {}; let grupo = null, oculto = '';
  function malla(k0,f,hazla,sombra=true) { const m = prado[k0]; if (m&&m.f===f) return; if (m&&m.o) { grupo.remove(m.o); m.o.children.forEach(o => o.geometry.dispose()); } const d = B(); hazla(d); const o = d.p.length ? d.parts(sombra) : null; if (o) grupo.add(o); prado[k0] = {f,o}; }
  // Lo que se pone fuera del prado, en la plaza y las calles
  function calles(E) { if (!grupo) { grupo = new T.Group(); sc.add(grupo); } const A = E.ado.filter(q => PU.enPueblo(q)&&q.id!==oculto); malla('calles',JSON.stringify(A.map(q => [q.k,q.x,q.z,q.g])),d => A.forEach(q => adorno(d,q))); }
  function campo(E) {
    const w = PU.PRADO.w, X = PU.PRADO.x, de = x => Math.min(PU.PRADO.n-1,Math.max(0,Math.floor((X-x)/w))); malla('linde',''+E.tierra,d => { sem = 31; linde(d,E); });
    for (let p=0;p<E.tierra;p++) { const c = X-w*(p+.5), ve = Math.abs(c-view.x)<view.w+w/2+4; for (const n of ['p','c']) { const m = prado[n+p]; if (m&&m.o) m.o.visible = ve; } if (!ve) continue; const R = E.rec.filter(q => de(q.x)===p&&q.id!==oculto), A = E.ado.filter(q => de(q.x)===p&&!PU.enPueblo(q)&&q.id!==oculto);
      malla('p'+p,JSON.stringify([R.map(q => [PU.plano(q),q.n]),A.map(q => [q.k,q.x,q.z,q.g])]),d => { R.forEach(q => recinto(d,q)); A.forEach(q => adorno(d,q)); });
      malla('c'+p,['cam','val','flo'].map(k0 => [p-1,p,p+1].map(n => E.capa[k0][n]||'').join('.')).join('|')+E.rec.filter(q => Math.abs(q.x-c)<w).map(q => [q.x,q.z,q.t,q.g]).join('/'),d => capas(d,E,p)); }
  }
  // Lo que se está colocando va aparte, con su sombra verde o roja
  let sombra = null; function fantasma(o) {
    const k0 = o ? o.tipo+JSON.stringify({...(o.tipo==='rec'?PU.plano(o.q):o.q),x:0,z:0}) : ''; if (!sombra||sombra.k!==k0) { if (sombra&&sombra.g) { sc.remove(sombra.g); sombra.g.traverse(m => m.geometry&&m.geometry.dispose()); } sombra = {k:k0,g:null}; if (o) { const d = B(), q = {...o.q,x:0,z:0,n:o.q.n||0}, r = o.tipo==='rec' ? PU.caja(q) : {w:PU.ADO[q.k].r*2,d:PU.ADO[q.k].r*2}; o.tipo==='rec' ? recinto(d,q) : adorno(d,q); const g = new T.Group(); g.add(d.parts()); sombra.m = new T.MeshBasicMaterial({color:'#58b947',transparent:true,opacity:.5,depthWrite:false}); const s = new T.Mesh(new T.PlaneGeometry(r.w+.5,r.d+.5),sombra.m); s.rotation.x = -Math.PI/2; s.position.y = .085; g.add(s); sc.add(g); sombra.g = g; } }
    if (o&&sombra.g) { sombra.g.position.set(o.q.x,.02,o.q.z); sombra.m.color.set(o.ok?'#f2ffc4':'#e2402f'); }
  }
  const sacos = (d,x,z) => { for (const [a,y,b] of [[0,0,0],[.5,0,.06],[.24,.26,.03]]) d.ball(.28,x+a,y+.15,z+b,'#e9d3a6',{lod:1,sy:.6}); d.cyl(.24,.28,.36,x+1.15,0,z,'#7c8696',{n:12}); d.cyl(.22,.22,.02,x+1.15,.34,z,'#b9b4ac',{n:12}); };
  function plaza(d,s,fa={}) {
    if (s==='ruina') { for (let i=0;i<26;i++) d.disc((rnd()-.5)*9,(rnd()-.5)*7,.25+rnd()*.4,.03+i*.0005,uno(PIEDRA),.7); for (const [x,z,r] of [[-1.6,.6,1.2],[1.4,-.7,1.3],[.2,1.4,1],[-.4,-1.4,1.1],[2.8,1.2,.9],[-3,-1,.9]]) { bush(d,x,z,r); hierba(d,x,z,8,.9); } return; }
    const su = fa.s&&PU.PLAZA.s.c[fa.s], os = (c,m) => '#'+new T.Color(c).multiplyScalar(m).getHexString(), LO = su ? [os(su,.9),os(su,1.08),os(su,.82)] : ['#d8c9ac','#efe5d0','#cfc1a6'], fu = s==='hecha' ? fa.f||0 : 0, [Q1,Q2,Q3] = [['#cfc6b8','#e4ddd0','#d8d0c2'],['#3f8fbf','#ffffff','#ffc93c'],['#d9a0a8','#fff3ea','#e8b7bd'],['#f1f2f4','#ffffff','#e3e6ea']][fu];
    d.disc(0,0,5.6,.03,su?os(su,.78):'#c9bca4'); d.disc(0,0,5.3,.045,su||'#e6dac2'); for (let r=1;r<4;r++) for (let i=0;i<r*9;i++) { const a = i/(r*9)*6.283+r*.3; d.disc(Math.cos(a)*(1.3+r*1.1),Math.sin(a)*(1.3+r*1.1),.34,.055,uno(LO),.8); }
    d.cyl(1.5,1.5,.5,0,0,0,Q1,{n:24,dark:.15}); d.cyl(1.58,1.58,.12,0,.46,0,Q2,{n:24}); d.cyl(1.32,1.32,.02,0,.57,0,s==='hecha'?'#6cc9e6':'#8d8475',{n:24}); d.cyl(.24,.17,1.3,0,.5,0,Q3,{n:12});
    if (s==='hecha') { d.cyl(.3,.72,.22,0,1.7,0,Q2,{n:18}); d.cyl(.62,.62,.02,0,1.91,0,'#8fd9ee',{n:18}); if (fu===1) for (let i=0;i<20;i++) { const a = i*Math.PI/10; d.box(.26,.26,.05,Math.sin(a)*1.5,.12,Math.cos(a)*1.5,i%2?'#ffffff':'#ffc93c',{ry:a,r:.02}); } if (fu===2) for (let i=0;i<22;i++) { const a = i*.2856; d.ball(.15,Math.sin(a)*1.55,.6,Math.cos(a)*1.55,'#6fb352',{lod:1}); d.ball(.09,Math.sin(a+.1)*1.58,.72,Math.cos(a+.1)*1.58,['#ff7fa5','#ffffff','#ffd84a','#b48cf2'][i%4],{lod:1}); } if (fu===3) { d.ball(.3,0,2.2,0,'#ffcb35',{sy:.9,sz:1.15}); d.ball(.17,0,2.52,.2,'#ffcb35',{lod:1}); d.ball(.14,0,2.36,-.32,'#ffcb35',{lod:1,sy:1.4}); } else d.ball(.17,0,2.12,0,'#ffc93c'); for (const [x,z,r] of [[-4,-1.6,1.2],[4,-1.6,-1.2]]) { d.box(1.5,.1,.45,x,.42,z,'#c98b4b',{r:.03,ry:r}); d.box(1.5,.4,.08,x*1.05,.55,z-.02,'#c98b4b',{r:.03,ry:r}); d.box(.9,.42,.3,x,0,z,'#5a5f6e',{r:.04,ry:r}); } for (const [x,z] of [[-3.3,-3.6],[3.3,-3.6]]) { d.cyl(.34,.44,.5,x,0,z,'#d9764a',{n:12}); d.ball(.5,x,.85,z,'#5fae3a',{lod:1}); for (let i=0;i<5;i++) d.ball(.09,x+Math.cos(i*1.26)*.4,.95,z+Math.sin(i*1.26)*.4,'#ff7fa5',{lod:1}); } }
    else { sacos(d,-3,1.6); for (const q of [-1,1]) d.cyl(.05,.05,2.6,q*.75,0,.9,'#b9793f',{n:6,rz:q*.2}); d.box(1.7,.09,.4,0,1.7,.75,'#e0b67c',{r:.02}); }
  }
  function camino(d,s) {
    const L = [[0,11,2.4,11.6],[-5.4,-1.5,8.6,1.8],[5.4,-1.5,8.6,1.8]]; if (s==='ruina') { for (let i=0;i<30;i++) d.disc((rnd()-.5)*2.2,6+rnd()*11,.2+rnd()*.35,.02+i*.0004,uno(['#c9ad7a','#b9a06e',PIEDRA[0]]),.7); hierba(d,0,11,24,3); return; }
    for (const [x,z,w,h] of L) { d.flat(x,z,w+.4,h+.4,.9,.021,'#c9a56a'); d.flat(x,z,w,h,.8,.027,'#e9cd95'); } if (s!=='hecha') { sacos(d,2,9.4); for (const q of [-1.5,1.5]) for (let z=6.5;z<16;z+=2.4) { d.cyl(.04,.04,.6,q,0,z,'#e2574c',{n:5}); d.ball(.07,q,.62,z,'#ffffff',{lod:1}); } return; }
    for (let i=0;i<70;i++) { const x = (rnd()-.5)*2, z = 5.8+rnd()*10.6; d.disc(x,z,.16+rnd()*.14,.034+i*.0001,uno(['#f4e2b8','#d9bd86']),.8); } for (const q of [-1,1]) for (let z=6.4;z<16.6;z+=1.1) d.ball(.17,q*1.5,.06,z,uno(PIEDRA),{lod:1,sy:.7}); for (const [x,z] of [[-2.2,7.4],[2.1,13],[-2.2,13.8]]) bush(d,x,z,.8,'#ffffff');
  }
  function huerto(d,s) {
    const {x,z} = PU.SITIO.huerto; if (s==='ruina') { hierba(d,x,z,46,2.4); for (const q of [-2.4,-1,1.7]) d.box(.14,.9,.14,x+q,0,z+2,'#9c8a6f',{r:.04,rz:q*.12}); for (let i=0;i<4;i++) bush(d,x-2+i*1.3,z-1+(i%2)*1.6,.7); return; }
    d.flat(x,z,5.2,4.4,.4,.03,'#a9794a'); for (let i=0;i<4;i++) d.box(4.6,.16,.6,x,0,z-1.55+i*1.03,'#8a5a38',{r:.08}); if (s!=='hecha') { sacos(d,x-2,z+2.8); return; }
    fence(d,x-2.7,z-2.3,x+2.7,z-2.3,'#fffaf0'); fence(d,x+2.7,z-2.3,x+2.7,z+2.3,'#fffaf0'); fence(d,x-2.7,z+2.3,x+2.7,z+2.3,'#fffaf0'); for (let i=0;i<4;i++) for (let j=0;j<7;j++) { const X = x-2+j*.67, Z = z-1.55+i*1.03; if (i===0) { d.cyl(.03,.03,.95,X,.1,Z,'#a5794f',{n:5}); d.ball(.24,X,.6,Z,'#5fae3a',{lod:1,sy:1.4}); d.ball(.08,X+.12,.62,Z+.2,'#e2402f',{lod:1}); d.ball(.07,X-.1,.42,Z+.21,'#ff7a3a',{lod:1}); } else if (i===1) { d.ball(.25,X,.26,Z,'#9bd467',{lod:1,sy:.75}); d.ball(.14,X,.38,Z,'#c5ea8f',{lod:1}); } else if (i===2) { d.ball(.2,X,.28,Z,'#7a4fb0',{lod:1}); d.ball(.26,X,.2,Z,'#6fa648',{lod:1,sy:.5}); } else for (let u=0;u<3;u++) d.box(.04,.4,.04,X+(u-1)*.07,.14,Z,'#4f9d3c',{r:.01,rz:(1-u)*.3}); }
    d.box(.1,2,.1,x+1.9,0,z+1.5,'#8a5a38'); d.box(1.1,.1,.1,x+1.9,1.25,z+1.5,'#8a5a38'); d.ball(.24,x+1.9,2,z+1.5,'#f2d9a0'); d.box(.6,.7,.24,x+1.9,.8,z+1.5,'#e2574c',{r:.08}); d.cyl(.42,.36,.05,x+1.9,2.14,z+1.5,'#e0b45a',{n:14}); d.cyl(.24,.17,.22,x+1.9,2.18,z+1.5,'#e0b45a',{n:12});
  }
  // Se rehace entero solo cuando cambia algo: al empezar o acabar una fase
  const aspecto = (E,i) => ({hecha:'hecha',marcha:'obra'})[PU.estado(E,i)]||'ruina';
  function levanta(E) {
    const s = Object.fromEntries(PU.FASES.map((f,i) => [f.k,aspecto(E,i+1)])), g = PU.paso(E,'eusebia')>2, F = E.fac||{}, c = Object.values(s).join()+g+JSON.stringify(F); if (c===clave) return; clave = c; if (obras) { sc.remove(obras); obras.children.forEach(o => o.geometry.dispose()); }
    sem = 99; const d = B(); casa(d,'casa1',s.casa1,['#fff1dc','#c9573f','#4f8f8a'],g,F.casa1); casa(d,'casa2',s.casa2,['#dcebf2','#5f7f9f','#c9703a'],0,F.casa2); plaza(d,s.fuente,F.plaza); camino(d,s.camino); huerto(d,s.huerto); escuela(d,s.escuela,F.escuela); obras = d.parts(); sc.add(obras);
  }

  // ---- Los animales de la granja escuela y los niños ----
  // Pasean por su recinto según el reloj del servidor: los dos los ven igual
  const azar = v => { v = Math.sin(v)*4375.5453; return v-Math.floor(v); }, paseo = (t,q,c,n) => { const u = t/10+n*1.7, i = Math.floor(u), f = Math.min(1,(u-i)*2.4), g = j => [q.x+(azar(j*91.7+n*37.1)-.46)*(c.w-2),q.z+(azar(j*17.3+n*5.9)-.42)*(c.d-1.7)], a = g(i), b = g(i+1), k = f*f*(3-2*f); return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,a:Math.atan2(b[0]-a[0],b[1]-a[1]),go:f<1}; };
  function animales(E) { const t = PU.ahora(E)%86400; for (const q of E.rec) { if (!q.b.length||q.id===oculto||Math.abs(q.x-view.x)>view.w+4||q.z-view.z>view.s+3||q.z-view.z<-view.n-3) continue; const c = PU.caja(q), n0 = parseInt(q.id.slice(-2),36); q.b.slice(0,6).forEach((b,j) => { const o = paseo(t,q,c,n0*4+j); k.bicho(b.h,b.r,o.x,o.z,o.a,({cow:.68,ox:.6,pig:.78,iber:.78,sheep:.74,goat:.78}[b.h]||1)*PU.talla(E,b)*(b.s?1.07:.95),{go:o.go,come:!o.go&&!PU.hambre(E,q)&&Math.sin(time*.8+j*3)>.2,t:time+j}); if (PU.nivel(b.r)>2&&Math.random()<.03) fx.pop.push({k:'bit',s:.9,x:o.x+(Math.random()-.5)*1.1,y:.6+Math.random()*.9,z:o.z,vx:0,vy:1.8,vz:0,t:0,l:.7,c:PU.nivel(b.r)>3?'#c77dff':'#ffd24a',r:Math.random()*6}); }); if (PU.hambre(E,q)) P.corn.at(q.x,1.75+Math.sin(time*3+q.x)*.08,q.z,2,'#fff',time); else if (PU.quiere(E,q)) P.heart.at(q.x,1.95+Math.sin(time*3+q.x)*.08,q.z,1.1,'#fff',0,-.5); } }
  const CAMISA = ['#e2574c','#ffc93c','#58b947','#3f9bbf','#ff8fb4','#8a5bd0','#f28a3a','#4fb0a5'];
  function clase(E,p) { for (const q of PU.niños(E)) { const c = Math.hypot(p.x-q.x,p.z-q.z)<3, a = q.go?q.a:c?Math.atan2(p.x-q.x,p.z-q.z):q.i*1.7; person(q.x,q.z,a,time*15+q.i,q.go?1:0,{skin:k.SKIN[q.i%4],hair:k.HAIR[q.i%5],shirt:CAMISA[q.i],pants:k.PANTS[q.i%4],w:q.i%2,s:.72,cheer:!q.go&&!q.pide&&(time+q.i*1.3)%5<.9}); if (q.pide) { P.ring.at(q.x,.11,q.z,.55+Math.sin(time*5)*.05,'#ff8fb4'); P.heart.at(q.x,1.7+Math.sin(time*4+q.i)*.07,q.z,1,'#fff',0,-.5); } } }

  // ---- Lo que se mueve ----
  const saluda = t => ({tw:Math.sin(t*2)*.1, y:Math.abs(Math.sin(t*5))*.04, r:[-2+Math.sin(t*9)*.25,.25], l:[-.15,-.15]});
  const cerca = {x:0,z:0,a:0,go:0,ph:0};
  function draw(dt,E,p,o) { // o: {S, meta, tabla, saluda, busca:[puntos], ico, luces, llega}
    time += dt; if (!sc) { sc = new T.Scene(); sc.background = new T.Color('#a9c862'); sc.add(new T.HemisphereLight('#f4fbff','#a6b27a',1.75)); sol = new T.DirectionalLight('#fff1d2',2.35); sol.castShadow = true; sol.shadow.mapSize.setScalar(1024); Object.assign(sol.shadow.camera,{left:-13,right:13,top:19,bottom:-15,near:1,far:60}); sol.shadow.normalBias = .04; sol.shadow.bias = -.0005; sc.add(sol,sol.target); suelo(); }
    if (k.actors.parent!==sc) sc.add(k.actors); levanta(E); const ed = o.ed; oculto = ed&&ed.sel&&ed.sel.q.id||''; calles(E); if (PU.hecha(E,'escuela')) campo(E); fantasma(ed&&ed.sel); const t = PU.ahora(E), f = PU.enMarcha(E), quieto = p.v<.05;
    p.go = (p.go||0)+((quieto?0:1)-(p.go||0))*Math.min(1,dt*12); p.ph = (p.ph||0)+dt*(11+p.v*3)*Math.max(.2,p.v); person(p.x,p.z,p.a,p.ph,p.go,{...heroLook(o.S.look),hold:o.tabla,cheer:fx.cheer>0,pose:p.salta>0?{y:Math.sin(p.salta*Math.PI)*.62,r:[-2.4,.4],l:[-2.4,-.4]}:o.saluda?saluda(time):null}); fx.cheer = Math.max(0,(fx.cheer||0)-dt);
    if (o.tabla) P.pb_tabla.at(p.x+Math.sin(p.a)*.5,1.05,p.z+Math.cos(p.a)*.5,.85,'#fff',p.a);
    // El otro: llega su posición cada pocos segundos y aquí va andando hasta ella
    if (E.otro) { const q = E.otro, l = Math.hypot(q.x-cerca.x,q.z-cerca.z); if (!vistos.otro||l>14) Object.assign(cerca,{x:q.x,z:q.z,a:q.a}); vistos.otro = 1; const go = l>.12; if (go) { const v = Math.min(l,Math.max(2.4,l*.55)*dt); cerca.a = Math.atan2(q.x-cerca.x,q.z-cerca.z); cerca.x += Math.sin(cerca.a)*v; cerca.z += Math.cos(cerca.a)*v; } cerca.go += ((go?1:0)-cerca.go)*Math.min(1,dt*9); person(cerca.x,cerca.z,cerca.a,time*13,cerca.go,{...heroLook(q.look),hold:q.tabla,pose:!go&&t-q.saluda<6?saluda(time):null}); if (q.tabla) P.pb_tabla.at(cerca.x+Math.sin(cerca.a)*.5,1.05,cerca.z+Math.cos(cerca.a)*.5,.85,'#fff',cerca.a); } else vistos.otro = 0;
    for (const v of o.gente) { k.vecino({x:v.x,z:v.z,a:v.go?v.a:Math.atan2(p.x-v.x,p.z-v.z),go:v.go,look:v.id,saluda:v.saluda},time); if (v.maleta) P.pb_maleta.at(v.x+Math.cos(v.a)*.55,.12,v.z-Math.sin(v.a)*.55,1,'#fff',v.a); }
    if (PU.hecha(E,'escuela')) { animales(E); clase(E,p); P.disc.at(PU.CAMPANA.x,.095,PU.CAMPANA.z,.6,'#fffdf7'); P.ring.at(PU.CAMPANA.x,.11,PU.CAMPANA.z,.6*(1+Math.sin(time*3)*.03),PU.puede(E)?'#58b947':'#ffc93c'); }
    const luz = o.luces; PU.VI.tomas.pasos[1].puntos.forEach(([x,z],i) => { P.pb_farol.at(x,0,z,1); P.pb_luz.at(x,0,z,1,luz===3||(o.hechos||[]).includes(i)&&luz===2?'#ffe07a':'#8f98a8'); });
    for (const [x,z] of o.busca||[]) { P.ring.at(x,.1,z,.7+Math.sin(time*4)*.05,'#ff8fb4'); if (o.ico==='flower') P.pb_geranio.at(x,Math.abs(Math.sin(time*3))*.12,z,1.2,'#fff',time); }
    // Círculos: tablón, salida, montón de tablas y dónde dejarlas
    const aro = (q,c,r=.7) => { P.disc.at(q.x,.095,q.z,r,'#fffdf7'); P.ring.at(q.x,.11,q.z,r*(1+Math.sin(time*3)*.03),c); }; aro(PU.TABLON,'#ffc93c'); aro(PU.SALIDA,'#58c1e0');
    if (f) { const q = PU.SITIO[PU.FASES[f.n-1].k].ahi, M = PU.MONTON, n = Math.max(0,8-f.ayudas); for (let i=0;i<n;i++) P.pb_tabla.at(M.x+(i%2?.06:-.05),.02+i*.22,M.z-1.1,1); if (n) { if (!o.tabla) aro(M,'#58b947'); else aro(q,'#58b947',.8); } if (Math.random()<dt*3) fx.pop.push({k:'puff',x:q.x+(Math.random()-.5)*4,y:.4,z:q.z-1-Math.random(),vx:0,vy:1.4,vz:0,t:0,l:.8}); }
    if (PU.hecha(E,'fuente')) { agua += dt; for (let i=0;i<30;i++) { const a = i*2.4, u = (agua*.9+i/30)%1; P.pb_gota.at(Math.cos(a)*(.15+u*.95),2+u*1.1-u*u*2.6,Math.sin(a)*(.15+u*.95),1,'#fff'); } }
    const m = o.meta; if (m) { const d = Math.hypot(m.x-p.x,m.z-p.z); P.arrow.at(m.x,2.3+Math.abs(Math.sin(time*4))*.35,m.z,1,'#fff',time*2); if (d>3.2) { const a = Math.atan2(m.x-p.x,m.z-p.z); P.point.put(xf(p.x+Math.sin(a)*1.15,.12,p.z+Math.cos(a)*1.15,0,a+Math.PI,0,1+Math.sin(time*6)*.08)); } }
    for (const q of fx.pop) { q.t += dt; const u = q.t/q.l; if (q.k!=='heart') { q.vy -= dt*(q.k==='bit'?11:1); q.x += q.vx*dt; q.z += q.vz*dt; } q.y = Math.max(.05,q.y+q.vy*dt); if (q.k==='bit') P.bit.at(q.x,q.y,q.z,(q.s||1)*1.2*(1-u*u),q.c,(q.r||0)+q.t*5,q.t*8); else if (q.k==='heart') P.heart.at(q.x,q.y,q.z,.8*Math.min(1,u*6)*(u>.7?(1-u)/.3:1),'#fff',0,-.5); else P.puff.at(q.x,q.y,q.z,1.4*(q.s||1)*Math.max(0,1-u)); } fx.pop = fx.pop.filter(q => q.t<q.l); fx.fly = [];
    for (const i in P) P[i].end(); camara(dt,p,ed); if (k.aire) k.aire(time); k.ren.render(sc,k.cam);
  }
  function camara(dt,p,ed) {
    const {cam} = k, W = innerWidth, H = innerHeight, por = W<H, tan = Math.tan(cam.fov*Math.PI/360), dist = Math.max(10.5/2/(tan*W/H),por?0:12.5/2/tan), zoom = ed ? ed.zoom : 1, u = view.snap||ed&&ed.mueve ? 1 : 1-Math.exp(-dt*7), tx = ed ? ed.x : p.x+(p.v>.05?Math.sin(p.a)*.7:0), tz = ed ? ed.z : Math.min(15.6,p.z+(p.v>.05?Math.cos(p.a)*.7:0));
    view.x += (tx-view.x)*u; view.z += (tz-view.z)*u; view.d += (dist*zoom-view.d)*(view.snap?1:Math.min(u,.2)); view.p += (.76-view.p)*u; view.snap = 0; view.w = Math.max(6,tan*W/H*view.d*1.4+2.5); const y = Math.sin(view.p)*view.d, c = Math.cos(view.p)*view.d, h = cam.fov*Math.PI/360; view.s = c-y/Math.tan(Math.min(1.5,view.p+h))+2.2; view.n = Math.min(45,y/Math.tan(Math.max(.12,view.p-h))-c+2.5);
    cam.position.set(view.x,.6+y,view.z+c); cam.lookAt(view.x,.6,view.z); cam.near = Math.max(.5,view.d-26); cam.far = view.d+45; cam.updateProjectionMatrix(); const X = Math.round(view.x*2)/2, Z = Math.round((view.z-1)*2)/2; sol.position.set(X+9,24,Z+9); sol.target.position.set(X,0,Z); sol.target.updateMatrixWorld(); k.ren.shadowMap.autoUpdate = true;
  }
  // El cartel que lleva al pueblo, en la finca
  let cartel = null; function enFinca(ver,q) { if (!cartel) { const b = B(); b.box(.15,1.75,.15,q.x,0,q.z-1,'#8a5a38',{r:.04}); b.box(1.5,.5,.12,q.x+.05,1.15,q.z-.94,'#c98b4b',{r:.06}); b.box(1.3,.34,.14,q.x+.02,1.23,q.z-.94,'#fff6e6',{r:.04}); b.cyl(.33,0,.3,q.x+.92,1.25,q.z-.94,'#c98b4b',{n:3,rz:-1.57}); cartel = b.mesh(); k.farm.add(cartel); } cartel.visible = ver; if (ver) P.ring.at(q.x,.105,q.z,.62,'#ff8fb4'); }
  return {draw, enFinca, otro:cerca, fiesta(x,z) { for (let i=0;i<46;i++) fx.pop.push({k:'bit',x,y:1.4,z,vx:(Math.random()-.5)*7,vy:3+Math.random()*4,vz:(Math.random()-.5)*7,t:0,l:1.2+Math.random()*.6,c:uno(['#ffd24a','#ff7fa5','#58b947','#4aa8ff']),r:Math.random()*6}); fx.cheer = 1.2; }, corazones(x,z) { for (let i=0;i<4;i++) fx.pop.push({k:'heart',x:x+(i-1.5)*.5,y:1.6,z,vx:0,vy:1+i*.1,vz:0,t:0,l:1.3}); }};
};
