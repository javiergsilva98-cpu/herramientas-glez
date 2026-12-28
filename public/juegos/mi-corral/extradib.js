// Dibujo de las sorpresas, los vecinos con historia y los adornos. World lo llama una vez al empezar y en cada imagen.
// Solo lee: qué hay y dónde lo dice Extra.actors(S). k son las piezas de world.js: mallas, colores y la función de dibujar personas.
const ExtraDib = k => {
  const {T, P, Build, Many, farm, person, part, pon, xf, view, fx, col, hemi, sun} = k, B = () => new Build(), M = (b,n,sombra=true) => new Many(b,n,sombra);
  const SK = k.SKIN, HA = k.HAIR, PA = k.PANTS;
  // Cada vecino tiene siempre la misma cara y algo suyo: moño, boina, bigote, gafas…
  const GENTE = {
    Carmen:{skin:SK[1],hair:HA[5],shirt:'#e2574c',pants:PA[1],w:0,s:.96,x:['mono','gafas'],bib:'#fff6e6'}, Paco:{skin:SK[2],hair:HA[5],shirt:'#6e7f5a',pants:PA[2],w:0,s:1,x:['boina','bigote']},
    Lola:{skin:SK[3],hair:HA[0],shirt:'#ff8fb4',pants:PA[0],w:1,s:1,x:['lazo']}, Manuel:{skin:SK[1],hair:HA[1],shirt:'#ffffff',pants:PA[1],w:0,s:1.08,x:['bigote'],bib:'#d9503f'}, Rosario:{skin:SK[0],hair:HA[4],shirt:'#ffc93c',pants:PA[3],w:1,s:.98,x:['pamela']},
    'Julián':{skin:SK[0],hair:HA[2],shirt:'#3f9bbf',pants:PA[2],w:0,s:.94,x:['gorra']}, Pilar:{skin:SK[2],hair:HA[1],shirt:'#b48cf2',pants:PA[0],w:1,s:1,x:['gafas']}, 'Andrés':{skin:SK[4],hair:HA[0],shirt:'#ff9a4d',pants:PA[3],w:0,s:1.04,x:['gorra']},
    vendedor:{skin:SK[3],hair:HA[1],shirt:'#7657ad',pants:PA[2],w:0,s:1.02,x:['chistera','bigote']}, feria:{skin:SK[1],hair:HA[5],shirt:'#2f5d8a',pants:PA[1],w:0,s:1.02,x:['chistera','banda']},
  };
  // ---- Piezas. Las de la cabeza se miden desde los pies, como el sombrero del granjero ----
  const X = {
    mono:B().ball(.19,0,1.98,-.12,'#fff'), boina:B().ball(.47,.04,1.76,-.04,'#33415c',{sy:.34,rz:-.12}).ball(.04,.07,1.94,-.04,'#33415c',{lod:1}), bigote:B().ball(.085,-.085,1.27,.385,'#8a8480',{lod:1,sx:1.5,sy:.55,sz:.6,rz:.25}).ball(.085,.085,1.27,.385,'#8a8480',{lod:1,sx:1.5,sy:.55,sz:.6,rz:-.25}),
    gafas:B().add(new T.TorusGeometry(.105,.016,6,16),xf(-.15,1.42,.4,0,-.25),'#43301f').add(new T.TorusGeometry(.105,.016,6,16),xf(.15,1.42,.4,0,.25),'#43301f').box(.09,.018,.018,0,1.42,.425,'#43301f',{r:.005}),
    lazo:B().ball(.12,-.11,1.93,.05,'#ffc93c',{lod:1,sx:1.2,sz:.5,rz:-.3}).ball(.12,.11,1.93,.05,'#ffc93c',{lod:1,sx:1.2,sz:.5,rz:.3}).ball(.06,0,1.93,.1,'#e8a91e',{lod:1}), pamela:B().cyl(.66,.62,.05,0,1.74,-.08,'#ffe9b0',{n:22,rx:-.14}).cyl(.38,.3,.24,0,1.78,-.1,'#ffe9b0',{n:18,rx:-.14}).cyl(.39,.38,.08,0,1.79,-.1,'#e2574c',{n:18,rx:-.14}),
    gorra:B().ball(.5,0,1.7,-.03,'#58b947',{sy:.68}).box(.5,.05,.34,0,1.7,.5,'#3f9130',{r:.025,rx:.12}), chistera:B().cyl(.54,.54,.05,0,1.77,-.05,'#33291f',{n:22,rx:-.08}).cyl(.33,.36,.42,0,1.8,-.07,'#33291f',{n:20,rx:-.08}).cyl(.342,.335,.1,0,1.83,-.05,'#e2574c',{n:20,rx:-.08}),
    banda:B().box(.13,.66,.03,0,.5,.3,'#ffc93c',{r:.01,rz:.62}),
    flecha:B().cyl(0,.34,.42,0,0,0,'#fff',{n:16}).cyl(.13,.13,.36,0,.4,0,'#fff',{n:12}), punta:(() => { const c = new T.Shape(); c.moveTo(0,.34); c.lineTo(.3,-.2); c.lineTo(0,-.06); c.lineTo(-.3,-.2); return B().add(new T.ShapeGeometry(c),xf(0,0,0,-Math.PI/2),'#fff'); })(),
    // Carro del vendedor: caja, ruedas, toldo a rayas y cosas colgando
    carro:(b => { b.box(1.5,.5,.85,0,.45,0,'#7657ad',{r:.08,dark:.12}).box(1.62,.1,.97,0,.93,0,'#c98b4b',{r:.04}); for (const x of [-.45,.45]) for (const z of [-.46,.46]) b.cyl(.27,.27,.08,x,.23,z,'#8a5a38',{n:14,rx:1.57}).cyl(.1,.1,.1,x,.22,z,'#ffc93c',{n:10,rx:1.57}); for (const x of [-.7,.7]) for (const z of [-.38,.38]) b.cyl(.035,.035,1.15,x,1,z,'#8a5a38',{n:6}); for (let i=0;i<6;i++) b.box(.3,.07,1.2,-.75+i*.3,2.12,0,i%2?'#fff6e6':'#e2574c',{r:.02}).ball(.15,-.75+i*.3,2.1,.6,i%2?'#fff6e6':'#e2574c',{lod:1,sy:.6,sz:.25}); b.box(.3,.22,.3,-.45,1.02,.05,'#3f9bbf',{r:.05}).ball(.15,0,1.15,.1,'#ffc93c',{lod:1}).cyl(.1,.13,.28,.4,1.02,.05,'#e08a5a',{n:10}).ball(.14,.4,1.4,.05,'#58b947',{lod:1}); return b; })(B()),
    // Tarima de la feria con banderines y tres copas
    podio:(b => { b.box(2,.18,1.2,0,0,0,'#c98b4b',{r:.05}).box(2.04,.06,1.24,0,.15,0,'#e2574c',{r:.03}); for (const x of [-.95,.95]) b.cyl(.05,.05,2.1,x,.1,-.5,'#fff6e6',{n:8}).ball(.09,x,2.25,-.5,'#ffc93c',{lod:1}); for (let i=0;i<7;i++) b.box(.2,.24,.03,-.78+i*.26,1.78-Math.sin((i+.5)/7*Math.PI)*.2,-.5,['#e2574c','#ffc93c','#58b947','#3f9bbf'][i%4],{r:.01}); for (const [x,h,c] of [[0,.42,'#ffc93c'],[-.45,.28,'#cfd6de'],[.45,.18,'#d08a4c']]) b.box(.4,h,.4,x,.2,-.15,'#fff6e6',{r:.04}).cyl(.05,.12,.16,x,.28+h,-.15,c,{n:10}).cyl(.09,.05,.06,x,.21+h,-.15,c,{n:10}); return b; })(B()),
    zorro:B().ball(.2,0,.36,0,'#e8792e',{sz:1.8,dark:.1}).ball(.15,0,.3,.18,'#fff6e6',{sz:1.2}), zorroC:B().ball(.17,0,0,.02,'#e8792e').ball(.12,0,-.05,.12,'#fff6e6',{sz:1.3,sy:.7}).ball(.04,0,-.03,.29,'#2c2320',{lod:1}).ball(.026,-.08,.05,.15,'#2c2320',{lod:1}).ball(.026,.08,.05,.15,'#2c2320',{lod:1}).cyl(.075,.01,.2,-.11,.1,-.02,'#c9601f',{n:6,rz:.15}).cyl(.075,.01,.2,.11,.1,-.02,'#c9601f',{n:6,rz:-.15}), zorroP:B().cyl(.035,.045,.24,0,-.22,0,'#4a2c1c',{n:7}), zorroK:B().ball(.13,0,0,-.2,'#e8792e',{sz:2.1}).ball(.095,0,0,-.42,'#fff6e6',{sz:1.3}),
    monton:B().ball(.55,0,0,0,'#8a5636',{sy:.5}).ball(.25,.3,.05,.25,'#9c6640',{lod:1,sy:.6}).ball(.2,-.35,.05,.2,'#7a4a2e',{lod:1,sy:.6}).cyl(.03,.03,.5,.05,.2,0,'#fff6e6',{n:6,rz:.5}).ball(.055,.17,.68,0,'#fff6e6',{lod:1}).ball(.055,.23,.62,0,'#fff6e6',{lod:1}), hoyo:B().disc(0,0,.5,.03,'#5b3a29').ball(.2,.45,.02,.2,'#8a5636',{lod:1,sy:.6}).ball(.17,-.42,.02,.24,'#9c6640',{lod:1,sy:.6}).ball(.15,.05,.02,.5,'#8a5636',{lod:1,sy:.6}),
    // Escarapela de la feria, en blanco para teñirla
    cinta:B().cyl(.2,.2,.05,0,0,0,'#fff',{n:12,rx:1.57}).box(.1,.36,.03,-.07,-.42,0,'#fff',{r:.01,rz:-.2}).box(.1,.36,.03,.07,-.42,0,'#fff',{r:.01,rz:.2}), cintaC:B().cyl(.12,.12,.05,0,0,.03,'#fffdf7',{n:12,rx:1.57}),
    tortilla:B().cyl(.42,.42,.62,0,0,0,'#c98b4b',{n:14}).cyl(.46,.46,.05,0,.6,0,'#fff6e6',{n:18}).cyl(.3,.34,.05,0,.65,0,'#ffffff',{n:18}).cyl(.24,.26,.09,0,.69,0,'#ffcf4a',{n:16}).disc(0,0,.2,.785,'#e8a53a'),
    // Adornos de la finca
    farol:B().cyl(.13,.1,.12,0,0,0,'#4a4f5c',{n:10}).cyl(.045,.045,1.35,0,.1,0,'#4a4f5c',{n:8}).box(.42,.05,.05,.12,1.4,0,'#4a4f5c',{r:.02}).cyl(.03,.13,.08,.28,1.28,0,'#4a4f5c',{n:8}).ball(.13,.28,1.18,0,'#ffe27a',{sy:1.15}).cyl(.1,.06,.05,.28,1,0,'#4a4f5c',{n:8}),
    veleta:B().cyl(.2,.14,.16,0,0,0,'#9aa3ad',{n:10}).cyl(.04,.04,1.45,0,.1,0,'#6b7280',{n:8}).box(.6,.04,.04,0,1.15,0,'#6b7280',{r:.01}).box(.04,.04,.6,0,1.15,0,'#6b7280',{r:.01}).ball(.07,0,1.55,0,'#ffc93c',{lod:1}), veletaG:B().box(.95,.05,.04,0,0,0,'#d9503f',{r:.01}).cyl(.1,.01,.18,.52,-.065,0,'#d9503f',{n:4,rz:-1.57}).box(.05,.24,.04,-.45,-.1,0,'#d9503f',{r:.01}).ball(.13,-.03,.17,0,'#d9503f',{sx:1.35,sz:.35}).ball(.075,.13,.32,0,'#d9503f',{lod:1,sz:.45}).ball(.04,.13,.42,0,'#ffc93c',{lod:1,sz:.5}).ball(.13,-.22,.26,0,'#d9503f',{lod:1,sx:.65,sy:1.3,sz:.3}),
    enano:B().cyl(.17,.12,.32,0,.06,0,'#3f9bbf',{n:12}).ball(.07,-.09,.05,.05,'#5b3a29',{lod:1,sz:1.4}).ball(.07,.09,.05,.05,'#5b3a29',{lod:1,sz:1.4}).cyl(.175,.17,.05,0,.18,0,'#5b3a29',{n:12}).ball(.14,0,.47,0,'#f7c9a3').ball(.13,0,.4,.05,'#ffffff',{sy:1.2}).ball(.035,0,.48,.14,'#f29a80',{lod:1}).ball(.018,-.05,.53,.125,'#2c2320',{lod:1}).ball(.018,.05,.53,.125,'#2c2320',{lod:1}).cyl(.15,.01,.42,0,.55,-.01,'#e2574c',{n:12,rx:-.08}),
    fuente:B().cyl(.62,.66,.28,0,0,0,'#c9c2b6',{n:20,dark:.15}).cyl(.52,.52,.02,0,.28,0,'#6ec6ea',{n:20}).cyl(.1,.09,.62,0,.2,0,'#dcd6ca',{n:10}).cyl(.12,.32,.12,0,.8,0,'#c9c2b6',{n:16}).cyl(.27,.27,.02,0,.915,0,'#8fd6ee',{n:16}).ball(.07,0,.98,0,'#dcd6ca',{lod:1}),
    banco:(b => { for (const x of [-.45,.45]) b.box(.08,.36,.42,x,0,0,'#6b7280',{r:.02}).box(.08,.5,.08,x,.34,-.2,'#6b7280',{r:.02}); ['#e2574c','#ffc93c','#58b947'].forEach((c,i) => b.box(1.15,.06,.13,0,.36,-.13+i*.15,c,{r:.02})); ['#3f9bbf','#ff8fb4'].forEach((c,i) => b.box(1.15,.13,.05,0,.52+i*.18,-.2,c,{r:.02})); return b; })(B()),
    molinillo:B().cyl(.05,.04,1.1,0,0,0,'#fff6e6',{n:8}).ball(.12,.18,.05,.08,'#6dbb3c',{lod:1,sy:.7}).ball(.12,-.15,.05,.1,'#7bd267',{lod:1,sy:.7}), aspasM:(b => { ['#e2574c','#ffc93c','#58b947','#3f9bbf'].forEach((c,i) => { const a = i*1.571; b.box(.36,.17,.03,Math.cos(a)*.2,Math.sin(a)*.2-.085,0,c,{r:.02,rz:a+.35}); }); return b.ball(.055,0,0,.03,'#fffdf7',{lod:1}); })(B()),
    espanta:B().cyl(.05,.05,1.5,0,0,0,'#8a5a38',{n:8}).box(1.25,.07,.07,0,1.02,0,'#8a5a38',{r:.02}).cyl(.24,.19,.5,0,.62,0,'#c9503f',{n:10}).cyl(.09,.1,.34,.38,.99,0,'#c9503f',{n:8,rz:1.57}).cyl(.09,.1,.34,-.38,.99,0,'#c9503f',{n:8,rz:1.57}).ball(.1,.64,1.05,0,'#ffe08a',{lod:1}).ball(.1,-.64,1.05,0,'#ffe08a',{lod:1}).box(.13,.13,.02,.09,.74,.21,'#ffc93c',{r:.01}).ball(.2,0,1.34,0,'#ffe9b8').ball(.026,-.07,1.38,.18,'#2c2320',{lod:1}).ball(.026,.07,1.38,.18,'#2c2320',{lod:1}).box(.12,.02,.02,0,1.27,.19,'#a8322c',{r:.005}).cyl(.36,.34,.04,0,1.48,0,'#d9a54a',{n:14}).cyl(.2,.1,.22,0,1.5,0,'#d9a54a',{n:12}),
    bebedero:B().cyl(.2,.13,.1,0,0,0,'#c9c2b6',{n:12}).cyl(.08,.08,.6,0,.08,0,'#dcd6ca',{n:10}).cyl(.12,.4,.12,0,.66,0,'#c9c2b6',{n:18}).cyl(.34,.34,.02,0,.775,0,'#8fd6ee',{n:18}), pajaro:B().ball(.09,0,.1,0,'#fff',{sz:1.35}).ball(.065,0,.2,.08,'#fff',{lod:1}).cyl(.02,.005,.06,0,.17,.15,'#ffb02e',{n:5,rx:1.57}).box(.05,.02,.13,0,.1,-.15,'#fff',{r:.01}),
  };
  const Q = {}, NP = {zorroP:4, cinta:12, cintaC:12, pajaro:6, bigote:4, gafas:4, gorra:3, monton:3, hoyo:3}, ADO = ['farol','veleta','enano','fuente','banco','molinillo','espanta','bebedero']; for (const id in X) Q[id] = P['x_'+id] = M(X[id],NP[id]||(ADO.includes(id)||['veletaG','aspasM'].includes(id)?12:2));
  const FIJO = ['bigote','lazo','pamela','boina','gafas','gorra','chistera','banda']; // lo que ya trae su color
  const adorno = (id,x,z,t) => { let o = Q[id]; if (!o) { if (!Decora.vale(id)) return; o = Q[id] = P['x_'+id] = new Many(k.deco.pieza(id),1); } o.at(x,0,z,1); if (id==='veleta') Q.veletaG.at(x,1.62,z,1,'#fff',Math.sin(t*.35+x)*1.1+Math.sin(t*1.1)*.15); else if (id==='molinillo') Q.aspasM.at(x,1.12,z+.06,1.15,'#fff',0,0,-t*2.6-x);
    else if (id==='bebedero') { const u = (t*.12+x*.37)%1; if (u<.62) Q.pajaro.at(x+.2,.76,z+.12,1,'#5cb8ec',2.2+Math.sin(t*.9)*.6,Math.sin(t*5)>.6?.45:0); } else if (id==='fuente'&&Math.random()<.22&&Math.abs(x-view.x)<view.w) fx.pop.push({k:'bit',s:.5,x,y:1.05,z,vx:(Math.random()-.5)*1.3,vy:2,vz:(Math.random()-.5)*1.3,t:0,l:.6,c:'#bfe9fb',r:0}); };

  // ---- Lluvia: una sola malla de rayitas que baja y vuelve a empezar ----
  let gotas = null, arco = null, noria = null, rueda = null;
  function llueve(f,t) {
    if (f<=0) { if (gotas) gotas.visible = false; return; }
    if (!gotas) { const N = 420, H = 11, a = new Float32Array(N*12); for (let i=0;i<N;i++) { const x = (Math.random()-.5)*17, z = (Math.random()-.5)*24, y = Math.random()*H; for (const [j,h] of [[0,0],[1,H]]) a.set([x,y+h,z,x-.07,y+h-.55,z],(i*2+j)*6); } const g = new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(a,3)); gotas = new T.LineSegments(g,new T.LineBasicMaterial({color:'#dff2ff',transparent:true,depthWrite:false})); gotas.frustumCulled = false; farm.add(gotas); }
    gotas.visible = true; gotas.material.opacity = f*.62; gotas.position.set(view.x,-(t*17%11),view.z); if (Math.random()<f*.5) fx.pop.push({k:'puff',s:.32,x:view.x+(Math.random()-.5)*9,y:.06,z:view.z+(Math.random()-.5)*13,vx:0,vy:.7,vz:0,t:0,l:.3});
  }
  // Nubes: el cielo se apaga, encima de lo que ya haya puesto la hora del día
  const GRIS = {luz:new T.Color('#c3d2e6'), hierba:new T.Color('#5f9a4a')}; let fondo = null;
  function nubes(f) { if (!f) return; hemi.intensity *= 1-.12*f; hemi.color.lerp(GRIS.luz,f*.7); sun.intensity *= 1-.62*f; fondo = farm.background.lerp(GRIS.hierba,f*.6); }
  function arcoiris(S) {
    const f = S.v2&&S.v2.arco>S.t ? Math.min(1,(S.v2.arco-S.t)/6,(45-(S.v2.arco-S.t))/3+.02) : 0; if (f<=0) { if (arco) arco.visible = false; return; }
    if (!arco) { arco = new T.Group(); ['#ff5a4a','#ff9a3a','#ffd84a','#5bd24a','#4aa8ff','#9a6cf0'].forEach((c,i) => { const m = new T.Mesh(new T.TorusGeometry(6.4-i*.3,.16,6,40,Math.PI),new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false})); m.scale.z = .3; arco.add(m); }); arco.scale.setScalar(.6); farm.add(arco); }
    arco.visible = true; arco.children.forEach(m => { m.material.opacity = f*.55; }); arco.position.set(view.x,-.3,view.z-3);
  }
  // La noria del pueblo asoma por el oeste, fuera de la finca. Parada hasta que Paco la arregla
  function girar(S,t,h) {
    const n = S.v2&&S.v2.hist.Paco||0, on = n>=3; if (!n) { if (noria) noria.visible = false; return; }
    if (!noria) { const b = B(); for (const s of [-1,1]) b.box(.24,3,.24,-.8,0,s*.55,'#8a5a38',{r:.05,rz:-.26}).box(.24,3,.24,.8,0,s*.55,'#8a5a38',{r:.05,rz:.26}); b.flat(0,.95,6.4,1.5,.5,.05,'#6ec6ea').box(6.6,.2,.2,0,0,1.75,'#b9b1a4',{r:.06}).box(6.6,.2,.2,0,0,.15,'#b9b1a4',{r:.06}); noria = new T.Group(); noria.add(b.mesh());
      const r = B(); r.cyl(.2,.2,1.1,0,-.55,0,'#6b7280',{n:10,rx:0}); const w = B(); for (let i=0;i<8;i++) { const a = i*Math.PI/4; for (const s of [-1,1]) w.box(4.1,.1,.08,0,-.05,s*.3,'#c98b4b',{r:.02,rz:a}); w.box(.5,.36,.62,Math.cos(a)*2.05,Math.sin(a)*2.05-.18,0,i%2?'#e2574c':'#ffc93c',{r:.05,rz:0}); } w.add(new T.TorusGeometry(2.05,.07,6,28),xf(0,0,.3),'#a56b3f').add(new T.TorusGeometry(2.05,.07,6,28),xf(0,0,-.3),'#a56b3f').cyl(.22,.22,.9,0,-.45,0,'#6b7280',{n:12,rx:1.57}); rueda = w.mesh(); rueda.position.y = 2.55; noria.add(rueda); noria.position.set(-16.9,0,2.6); farm.add(noria); }
    noria.visible = view.x<-3.5; if (on) rueda.rotation.z = -t*.45; else rueda.rotation.z = .2;
  }

  // ---- Lo que se mueve ----
  const quien = (o,extra={}) => ({...(GENTE[o.look]||k.guest(o.look?String(o.look).length*7:3)),...extra});
  function vecino(o,t) {
    const L = quien(o), go = o.go?1:0; person(o.x,o.z,o.a+(go?0:Math.sin(t*.8+o.x)*.12),t*12+o.x,go,{...L,pose:!go&&o.saluda ? {tw:Math.sin(t*2)*.1, y:Math.abs(Math.sin(t*5))*.04, r:[-2+Math.sin(t*9)*.25,.25], l:[-.15,-.15]} : null, cheer:o.ya&&o.look!=='vendedor'});
    if (L.bib) part(P.bib,L.bib); for (const x of L.x||[]) part(Q[x],FIJO.includes(x)?'#fff':L.hair);
  }
  function zorro(o,t) {
    const go = o.go?1:0, ph = t*(go?18:3), y = go?Math.abs(Math.sin(ph))*.06:0; pon(o.x,y,o.z,o.a,1.35); part(Q.zorro,'#fff'); part(Q.zorroC,'#fff',0,go?.5:.44+Math.sin(t*1.7)*.04,.4,go?0:.2); part(Q.zorroK,'#fff',0,.42,-.3,go?.15:-.35+Math.sin(t*2.5)*.25); const s = go?Math.sin(ph)*.7:0; for (const [x,z,d] of [[-.1,.22,1],[.1,.22,-1],[-.1,-.22,-1],[.1,-.22,1]]) part(Q.zorroP,'#fff',x,.24,z,s*d);
    if (o.huevo) P.egg.at(o.x+Math.sin(o.a)*.95,.52,o.z+Math.cos(o.a)*.95,.9);
  }
  const ORO = ['','#ffc21f','#b9c4d0','#d08a4c'];
  function escarapelas(S) { const L = S.v2.cintas; for (const h in L) { if (!Sim.has1(S,h)) continue; const u = h==='hen'?'coop':h, g = h==='hen' ? {gx:Place.hm(Sim.coop(S)).x0, gz0:POS.gate.z0} : h==='sheep' ? {gz0:PEN.gz0,gx:Place.hm(PEN).x0} : DATA.herd[h].pen, p = Place.at(u,g.gx,g.gz0); Q.cinta.at(p.x,1.32,p.z+.14,1,ORO[L[h]]); Q.cintaC.at(p.x,1.32,p.z+.16,1); } }
  function draw(S,t,plan) {
    const v = S.v2; if (!v) return; llueve(Extra.lluvia(S),t); arcoiris(S); girar(S,t);
    v.puestos.forEach((o,i) => { if (!(plan&&plan.ado&&plan.n===i)) adorno(o.k,o.x,o.z,t); }); if (plan&&plan.ado) adorno(plan.ado,(plan.r.x0+plan.r.x1)/2,(plan.r.z0+plan.r.z1)/2,t);
    escarapelas(S); if (v.hist.Carmen>=3&&S.clock<150) Q.tortilla.at(DOOR.house.x+1.5,0,DOOR.house.z-.15,1);
    for (const o of Extra.actors(S)) {
      if (o.k==='persona') { vecino(o,t); if (!o.go&&!o.ya) P.ring.at(o.x,.105,o.z,.8,o.who?'#ff8fb4':o.look==='feria'?'#ffc93c':'#b48cf2'); }
      else if (o.k==='zorro') zorro(o,t); else if (o.k==='carro') Q.carro.at(o.x,o.go?Math.abs(Math.sin(t*9))*.03:0,o.z,1); else if (o.k==='podio') { if (!o.go) Q.podio.at(o.x,0,o.z,1); } else if (o.k==='monton') { Q[o.ya?'hoyo':'monton'].at(o.x,0,o.z,1); if (!o.ya) P.ring.at(o.x,.105,o.z,.75+Math.sin(t*3)*.03,'#ff8fb4'); }
    }
    if (S.anfitrion) { const o = S.anfitrion, a = Math.atan2(S.p.x-o.x,S.p.z-o.z); person(o.x,o.z,a,0,0,{...k.heroLook(o.look||S.look),hero:0,pose:{tw:0,y:Math.abs(Math.sin(t*5))*.04,r:[-2+Math.sin(t*9)*.25,.25],l:[-.15,-.15]}}); part(P.bib,PA[0]); part(P.hat,'#fff'); }
    // Flecha del capítulo, rosa, cuando el sitio no está a la vista
    const m = !plan&&Extra.meta(S); if (m) { const d = Math.hypot(m.x-S.p.x,m.z-S.p.z); Q.flecha.at(m.x,2.75+Math.abs(Math.sin(t*4))*.3,m.z,.8,'#ff8fb4',t*2); if (d>3.2) { const a = Math.atan2(m.x-S.p.x,m.z-S.p.z); Q.punta.put(xf(S.p.x+Math.sin(a)*1.55,.115,S.p.z+Math.cos(a)*1.55,0,a+Math.PI,0,.85),'#ff8fb4'); } }
  }
  return {draw, nubes, luz:S => S.v2 ? S.v2.puestos.filter(o => o.k==='farol') : [], GENTE, vecino};
};
