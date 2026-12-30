// La finca en 3D: casa en corte, tu casita, huerto y jardín. Cada habitación se rehace sola cuando cambia.
const Mundo = (() => {
  const {T,Build,Many,P,xf,col,rnd,view} = Motor, B = () => new Build(), tono = (c,f) => '#'+col(c).clone().multiplyScalar(f).getHexString();
  Build.prototype.pega = function(o,m) { const nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), b = this.p.length/3; for (let i=0;i<o.p.length;i+=3) { v.set(o.p[i],o.p[i+1],o.p[i+2]).applyMatrix4(m); this.p.push(v.x,v.y,v.z); v.set(o.n[i],o.n[i+1],o.n[i+2]).applyMatrix3(nm).normalize(); this.n.push(v.x,v.y,v.z); } for (const a of ['c','h']) for (const x of o[a]) this[a].push(x); for (const x of o.i) this.i.push(b+x); return this; };
  const CX = i => -6.75+4.5*i, Z0 = -6, ZM = -1.5, ZS = 3.5, LAMPS = [];
  // Muros que chocan: x0,z0,x1,z1
  const MUROS = [[-9.2,-6.2,4.7,-5.9],[-9.2,-6,-8.9,3.6],[4.4,-6,4.7,3.6],[-9.2,3.35,-2.15,3.65],[-.85,3.35,4.7,3.65],[-4.6,-6,-4.4,-1.4],[-.1,-6,.1,-1.4],[-5.1,.3,-4.9,3.5],[-9,.2,-6.3,.4],
    [5.9,-6.2,10.8,-5.9],[5.9,-6,6.15,2.6],[10.5,-6,10.8,2.6],[5.9,2.35,7.6,2.65],[8.8,2.35,10.8,2.65],[7.6,-2.1,10.8,-1.9]];
  for (let i=0;i<3;i++) MUROS.push([CX(i)-2.25,-1.62,CX(i)-1.5,-1.38],[CX(i)-.3,-1.62,CX(i)+2.25,-1.38]);
  const FIJOS = [[-4.5,.95,-2.7,1.6],[3.6,.3,4.5,3.1],[.55,.65,1.65,1.75],[1.6,2.45,2.5,3.3],[-8.9,1.7,-6.9,3.4],[7.2,-1.9,9.4,-1.05],[-7,6.4,-5.4,7.6],[-12,-9,-9.2,-3],[4.7,-9,5.9,-5.2],[10.8,-9,13,-3]];

  // ---- Muebles: siempre de cara al sur, en el origen ----
  function mueble(t,c,raro,viejo) {
    const b = B(), d = tono(c,.8), oro = raro ? '#f0c04a' : tono(c,.65), k = viejo===2 ? 0 : viejo ? .06 : 0; // viejo 2: recto pero sin adornos, recién lijado
   
    if (t==='silla') { for (const [x,z] of [[-.2,-.18],[.2,-.18],[-.2,.2],[.2,.2]]) b.box(.07,.42,.07,x,0,z,d,{r:.02}); b.box(.52,.08,.5,0,.4,0,c,{r:.03}); for (const x of [-.2,0,.2]) b.box(.07,.55,.05,x,.46,-.21,c,{r:.02,rx:-.08}); b.box(.54,.12,.07,k,.95,-.25,oro,{r:.03,rz:k*2}); if (!viejo) b.box(.44,.07,.42,0,.47,.02,'#e98a7c',{r:.03}); if (raro) for (const x of [-.23,.23]) b.box(.06,.06,.95,x,0,0,oro,{r:.02}); }
    if (t==='mesilla') { b.box(.56,.5,.44,0,.1,0,c,{r:.03}); b.box(.64,.06,.5,0,.6,0,d,{r:.02}); b.box(.44,.18,.04,k,.36,.22,tono(c,1.12),{r:.02,rz:k}); b.ball(.035,0,.45,.26,oro); for (const x of [-.22,.22]) b.box(.07,.12,.07,x,0,.14,d,{r:.02}); if (!viejo) b.cyl(.07,.05,.12,.12,.66,0,'#7fb6d6',{n:8}).ball(.09,.12,.85,0,'#ff8fb4').ball(.07,.04,.82,.04,'#ffd24a'); }
    if (t==='lampara') { b.cyl(.2,.16,.07,0,0,0,d,{n:14}); b.cyl(.035,.035,1.25,0,.05,0,oro,{n:8,rz:k}); b.cyl(.32,.18,.36,k*3,1.2,0,viejo?'#9a917f':raro?'#ffd98a':'#fff0cf',{n:16}); if (raro) for (let i=0;i<6;i++) b.ball(.04,Math.sin(i)*.3,1.19,Math.cos(i)*.3,'#e2574c'); }
    if (t==='espejo') { b.box(.8,1.06,.07,0,1.05,0,raro?'#f0c04a':c,{r:.06,rz:k}); b.box(.62,.88,.08,0,1.14,.012,viejo?'#7d8a8c':'#cfeaf2',{r:.05,rz:k}); if (!viejo) b.box(.07,.6,.085,-.14,1.3,.013,'#ffffff',{r:.02,rz:-.35}); if (raro) for (const x of [-.36,0,.36]) b.ball(.09,x,2.12-Math.abs(x)*.2,0,'#f7d060'); }
    if (t==='comoda') { b.box(1.24,.86,.5,0,.1,0,c,{r:.04}); b.box(1.34,.07,.56,0,.95,0,d,{r:.02}); for (let j=0;j<3;j++) { b.box(1.08,.2,.04,j===1?k:0,.18+j*.26,.25,tono(c,1.14),{r:.02,rz:j===1?k:0}); for (const x of [-.3,.3]) b.ball(.04,x,.28+j*.26,.29,oro); } for (const x of [-.52,.52]) b.box(.09,.12,.09,x,0,.16,d,{r:.02}); if (!viejo) b.box(.3,.05,.24,-.35,1.02,0,'#7fb6d6',{r:.01}).box(.26,.05,.2,-.34,1.07,0,'#e98a7c',{r:.01}).cyl(.09,.06,.16,.35,1.02,0,'#fff6e6',{n:10}).copa(.17,.35,1.28,0,'#6dbb3c'); }
    if (t==='escritorio') { b.box(1.36,.07,.62,0,.74,0,c,{r:.02}); for (const x of [-.46,.46]) b.box(.36,.68,.52,x,.06,0,d,{r:.03}); for (const x of [-.46,.46]) for (let j=0;j<3;j++) b.box(.28,.17,.03,x,.12+j*.2,.27,tono(c,1.12),{r:.02}).ball(.028,x,.2+j*.2,.3,oro); if (!viejo) b.box(.44,.03,.3,0,.81,.02,'#5a5f6e',{r:.01}).box(.44,.3,.03,0,.83,-.14,'#7c8696',{r:.01,rx:-.2}).cyl(.05,.05,.1,.45,.81,.05,'#e2574c',{n:9}); if (raro) b.box(1.36,.2,.12,0,.8,-.26,oro,{r:.03}); }
    if (t==='cama') { b.box(1.62,1.15,.12,0,0,-1,c,{r:.05}); b.box(1.3,.6,.06,0,.42,-.93,tono(c,1.15),{r:.04}); b.box(1.62,.55,.1,0,0,1,c,{r:.05}); for (const x of [-.78,.78]) for (const z of [-1,1]) { b.box(.12,raro?2.1:z<0?1.28:.66,.12,x,0,z,d,{r:.03}); b.ball(.09,x,raro?2.16:z<0?1.33:.71,z,oro,{lod:1}); } if (raro) { b.box(1.62,.07,.09,0,2,-1,d,{r:.02}); for (const x of [-.78,.78]) b.box(.08,.07,2,x,2,0,d,{r:.02}).box(.1,.7,.3,x,1.32,-.8,'#ffe3e6',{r:.04}); } }
    return b;
  }
  const pon = (b,o,x,y,z,ry=0,s=1) => b.pega(o,xf(x,y,z,0,ry,0,s).clone());

  // ---- Lo que no cambia ----
  function suelo() {
    const b = B(); b.como(5).add(new T.PlaneGeometry(130,120),xf(0,0,0,-Math.PI/2),'#83bf4c'); const tierra = '#cfa877'; b.como(6);
    b.flat(0,13.6,130,2.6,.1,.016,'#cfa877'); b.flat(-1.5,8,1.7,9.4,.5,.02,tierra); b.flat(3.4,4.7,11.4,1.5,.6,.024,tierra); b.flat(8.2,3.6,1.6,2.6,.5,.028,tierra); b.disc(-6.2,7,2.3,.022,'#d8bd92',.8); b.flat(6.6,8.1,6.2,4.2,.5,.03,'#8a5a38'); b.como(null);
    for (let i=0;i<9;i++) b.cyl(.36,.34,.05,-1.5+(i%2?.24:-.24),.01,4.2+i*.95,['#cfc6b5','#bdb3a2','#d9d1c1'][i%3],{n:9});
    Motor.fence(b,-11,11.6,-2.7,11.6); Motor.fence(b,-.3,11.6,13,11.6); Motor.fence(b,-11,11.6,-11,-7); Motor.fence(b,13,11.6,13,-7);
    for (const x of [-2.7,-.3]) b.como(3).box(.36,1.5,.36,x,0,11.6,'#cbbda2',{r:.05,dark:.2}).como(null).box(.4,.12,.4,x,1.5,11.6,'#c9573f',{r:.03});
    // piedrecitas en los bordes de los caminos
    b.como(8); for (let i=0;i<230;i++) { const u = rnd(), s = rnd()<.5?-1:1, q = i%4, x = q===0 ? -1.5+s*(.86+rnd()*.12) : q===1 ? -2+u*11 : q===2 ? -20+u*42 : -6.2+Math.cos(u*6.28)*2.3, z = q===0 ? 4+u*8.3 : q===1 ? 4.7+s*(.76+rnd()*.12) : q===2 ? 13.6+s*(1.28+rnd()*.2) : 7+Math.sin(u*6.28)*1.84; b.ball(.035+rnd()*.05,x,.015,z,['#cfc6b5','#a89c8a','#ded6c6','#8f8576'][i%4==0?i%3:(i*7)%4],{lod:3,sy:.6,ry:u*6}); } b.como(null);
    // cartel de la casa
    b.box(.12,1.3,.12,-4.2,0,11.1,'#8a5a38',{r:.03}).box(1.7,.7,.1,-4.2,1.05,11.12,'#c98b4b',{r:.05}).box(1.5,.52,.1,-4.2,1.14,11.15,'#fff6e6',{r:.04}).box(.9,.07,.1,-4.2,1.46,11.17,'#c9573f',{r:.01}).box(1.1,.07,.1,-4.2,1.28,11.17,'#7fa386',{r:.01});
    // árboles alrededor: detrás y a los lados, lejos de lo que se usa
    for (let i=0;i<34;i++) { const x = -30+i*1.85+rnd(), z = -10.5-rnd()*9; rnd()<.32 ? Motor.pine(b,x,z,1.1+rnd()*.5) : Motor.tree(b,x,z,1+rnd()*.6); }
    for (let i=0;i<9;i++) for (const s of [-1,1]) Motor.tree(b,(s<0?-13.2:15.4)+s*rnd()*8,-8+i*2.4+rnd(),.9+rnd()*.5); for (let i=0;i<16;i++) rnd()<.5 ? Motor.bush(b,-24+i*3.2+rnd(),17.2+rnd()*3,1.2,'#ffd24a') : Motor.tree(b,-24+i*3.2,19.5+rnd()*3,.8);
    for (const [x,z,f] of [[-9.9,4.6,'#ff8fb4'],[-7.6,4.4,'#ffd24a'],[-4.7,4.4,'#ff8fb4'],[-10.2,9.6,'#fff6e6'],[5.3,-3.6,'#ffd24a'],[11.8,4.4,'#ff8fb4'],[11.9,9.9,'#ffd24a'],[1.3,10.2,'#fff6e6'],[-10,-1.5,'#ffd24a'],[11.6,-1,'#fff6e6']]) Motor.bush(b,x,z,1.1,f);
    for (let i=0;i<120;i++) { const x = -10.5+rnd()*23, z = 5.6+rnd()*5.6; if (Math.abs(x+1.5)<1.3||x>3.2&&x<10&&z<10.6||Math.hypot(x+6.2,z-7)<2.4) continue; Motor.flower(b,x,z,['#ff8fb4','#fff6e6','#ffd24a','#b48cf2','#e2574c'][i%5]); }
    // mesa del jardín
    b.cyl(.09,.09,.7,-6.2,0,7,'#8a5a38',{n:8}).cyl(.62,.62,.08,-6.2,.68,7,'#c98b4b',{n:20}); for (const s of [-1,1]) b.box(.46,.08,.46,-6.2+s*1.05,.42,7,'#c98b4b',{r:.03}).cyl(.05,.05,.42,-6.2+s*1.05,0,7,'#8a5a38',{n:6}).box(.07,.5,.46,-6.2+s*1.27,.46,7,'#c98b4b',{r:.03}); b.cyl(.05,.05,.16,-6.2,.76,7,'#fff6e6',{n:8});
    // pozo y farolas
    b.como(3).cyl(.62,.66,.7,10.9,0,7.3,'#cfc6b8',{n:18,dark:.2}).como(null).cyl(.48,.48,.04,10.9,.69,7.3,'#3f7fa5',{n:14}); for (const s of [-1,1]) b.box(.1,1.5,.1,10.9+s*.55,.4,7.3,'#8a5a38',{r:.02}); b.roof(1.7,1.1,.5,10.9,1.85,7.3,'#b5553a');
    for (const [x,z] of [[-2.9,5.4],[-.1,9.6],[4.2,5.7],[-8.6,8.6],[10.9,4.9]]) { b.cyl(.08,.05,1.7,x,0,z,'#4a4f5c',{n:8}).box(.3,.07,.3,x,1.66,z,'#4a4f5c',{r:.03}).box(.23,.26,.23,x,1.72,z,'#fff3c9',{r:.04}).cyl(.25,.04,.18,x,1.98,z,'#4a4f5c',{n:8}); LAMPS.push([x,1.8,z,1.1]); }
    return b;
  }
  const PIE = '#a89a88', CORTE = '#7a5038';
  function muro(b,x0,z0,x1,z1,h,c) { const w = x1-x0, d = z1-z0; b.como(8).box(w,h,d,(x0+x1)/2,0,(z0+z1)/2,c,{r:.02}).como(null); b.box(w+.05,.07,d+.05,(x0+x1)/2,h,(z0+z1)/2,CORTE,{r:.02}); }
  function tablas(b,x0,z0,x1,z1,c,y=.06) { const n = Math.round((x1-x0)/.46), a = (x1-x0)/n; b.box(x1-x0,.06,z1-z0,(x0+x1)/2,y-.05,(z0+z1)/2,tono(c,.6),{r:.01}); for (let i=0;i<n;i++) { const m = z0+(z1-z0)*(.3+.4*((i*37)%10)/10); for (const [a0,a1] of [[z0,m],[m,z1]]) b.box(a-.025,.05,a1-a0-.025,x0+a*(i+.5),y-.02,(a0+a1)/2,tono(c,[1,.92,1.06,.96][(i*3+(a0===z0?0:1))%4]),{r:.008,s:2}); } }
  function casa(S) { // recepción, pasillo, comedor y trastero
    const b = B(), n = R.listas(S), w = n>1 ? '#f4e6cb' : '#dccdb2'; b.box(14.1,.1,9.9,-2.25,-.04,-1.25,PIE,{r:.05}); tablas(b,-9,-1.5,4.5,3.5,n>1?'#b9793f':'#96683f');
    muro(b,-9.2,-6.2,4.7,-6,2.35,w); muro(b,-9.2,-6,-9,3.6,1.15,w); muro(b,4.5,-6,4.7,3.6,1.15,w); muro(b,-9.2,3.4,-2.15,3.6,.5,w); muro(b,-.85,3.4,4.7,3.6,.5,w);
    muro(b,-4.6,-6,-4.4,-1.4,1.15,w); muro(b,-.1,-6,.1,-1.4,1.15,w); muro(b,-5.1,.3,-4.9,3.4,.8,w); muro(b,-9,.2,-6.3,.4,.6,w); for (let i=0;i<3;i++) { muro(b,CX(i)-2.2,-1.6,CX(i)-1.5,-1.4,.8,w); muro(b,CX(i)-.3,-1.6,CX(i)+2.2,-1.4,.8,w); for (const s of [-1.5,-.3]) b.box(.12,1,.26,CX(i)+s,0,-1.5,'#8a5a38',{r:.02}); b.ball(.12,CX(i)-.1,.62,-1.36,'#f0c04a',{lod:1,sz:.3}); }
    // mostrador con timbre, llaves y libro
    b.box(1.8,.86,.5,-3.6,.03,1.28,'#a56b3f',{r:.05,dark:.15}).box(1.96,.09,.66,-3.6,.88,1.28,'#c98b4b',{r:.03}); for (let i=0;i<4;i++) b.box(.36,.6,.04,-4.26+i*.44,.14,1.54,'#b97b46',{r:.02}); b.ball(.1,-3.05,.98,1.38,'#f0c04a',{lod:1,sy:.7}).box(.34,.03,.24,-3.68,.97,1.3,'#e6e2da',{r:.012}).box(.07,.2,.06,-3.68,.98,1.32,'#d5d0c6',{r:.02}).box(.8,.54,.07,-3.68,1.13,1.34,'#ece8e0',{r:.035,rx:.06}).box(.72,.45,.02,-3.68,1.175,1.3,'#4a90c2',{r:.01,rx:.06}).ball(.055,-3.68,1.4,1.38,'#5dbb46',{lod:1,sz:.4}).box(.56,.025,.2,-3.68,.97,1.05,'#f4f1ea',{r:.01}).ball(.05,-3.27,.985,1.06,'#f4f1ea',{lod:1,sy:.6,sz:1.4}).cyl(.1,.07,.18,-4.3,.97,1.25,'#7fb6d6',{n:10}).copa(.2,-4.3,1.28,1.25,'#ff8fb4');
    b.como(4).box(1.5,.05,.95,-1.5,.05,2.75,'#c9573f',{r:.02}).box(1.3,.05,.78,-1.5,.056,2.75,'#e9b36a',{r:.02}); if (n>1) b.box(2.4,.045,.8,-1.4,.05,-.65,'#7fa386',{r:.02}).box(2.2,.045,.62,-1.4,.056,-.65,'#a9c6a4',{r:.02}); b.como(null);
    // comedor
    b.box(.72,.8,2.7,4.05,.03,1.7,'#a56b3f',{r:.04,dark:.15}).box(.86,.07,2.84,4.05,.82,1.7,'#fff6e6',{r:.03}).box(.02,.3,2.84,3.62,.58,1.7,'#fff6e6',{r:.01}); for (let i=0;i<4;i++) b.box(.6,.05,.56,4.05,.89,.7+i*.67,['#c98b4b','#7c8696','#6d9b58','#e98a7c'][i],{r:.03});
    for (const [x,z] of [[1.1,1.2],[2.05,2.85]]) { b.cyl(.08,.08,.66,x,.03,z,'#8a5a38',{n:8}).como(4).cyl(.52,.52,.07,x,.68,z,'#fff6e6',{n:28}).cyl(.45,.45,.075,x,.681,z,x<2?'#e98a7c':'#8fb9cf',{n:28}).como(null); for (const s of [-1,1]) b.box(.36,.07,.36,x+s*.75,.42,z,'#c98b4b',{r:.03}).cyl(.05,.05,.42,x+s*.75,0,z,'#8a5a38',{n:6}); }
    // trastero: estantería y cajas
    b.box(.5,1.3,1.5,-8.6,.03,1.3,'#7a5a44',{r:.03}).box(.42,.05,1.4,-8.55,.5,1.3,'#96745a',{r:.01}); for (const [x,y,z,c] of [[-8.5,.55,.95,'#c98b4b'],[-8.5,.55,1.6,'#a56b3f'],[-8.5,1.36,1.2,'#b98a5a']]) b.box(.36,.3,.44,x,y,z,c,{r:.03}); b.box(.4,.2,.56,-8.5,1.36,1.7,'#fff6e6',{r:.05}).box(.4,.14,.5,-8.5,1.57,1.7,'#a9cfe0',{r:.05});
    return b;
  }
  function cuarto(i,r) {
    const b = B(), x = CX(i), rota = r.fase<3&&!r.previa, c = rota ? r.fase<2 ? '#c9b48e' : '#c8c0b0' : R.COLOR[r.color][1], N = -5.985; if (r.fase<0) { tablas(b,x-2.15,-6,x+2.15,-1.6,'#6e5a48'); } else tablas(b,x-2.15,-6,x+2.15,-1.6,rota?'#86684c':'#bd7f42');
    b.como(8).box(4.3,2.33,.03,x,0,N,c,{r:.005}); for (const s of [-1,1]) b.box(.03,1.13,4.4,x+s*2.14,0,-3.8,tono(c,.95),{r:.005}); b.como(null); if (!rota) b.box(4.3,.16,.05,x,.02,N+.01,'#fff6e6',{r:.01}).box(4.3,.08,.05,x,2.2,N+.01,'#fff6e6',{r:.01});
    // papel viejo despegándose y desconchones
    b.como(8); if (r.fase<2) for (let k=0;k<9;k++) { b.box(.42,2.2,.02,x-2+k*.5,.05,N+.02,k%2?'#a8b08a':'#b9a37c',{r:.004}); for (let j=0;j<4;j++) b.ball(.06,x-2+k*.5,.4+j*.5,N+.03,'#8d6f5c',{lod:3,sz:.2}); if (k%3===1) b.box(.4,.5,.04,x-2+k*.5,1.5,N+.12,'#d8cba8',{r:.01,rx:.5}); } b.como(null);
    if (rota) { for (let k=0;k<5;k++) b.ball(.2+.12*(k%3),x-1.7+k*.8,.7+(k*.7)%1.4,N+.02,'#b5aa92',{lod:2,sz:.05,sy:.7}); for (let k=0;k<8;k++) b.box(.16+.1*(k%2),.08,.14,x-1.6+(k*1.37)%3.4,.06,-5+(k*.83)%3,['#a89a88','#8f7a60','#c9b48e'][k%3],{r:.02,ry:k}); }
    // ventana
    b.box(1.1,1.05,.06,x-.95,.98,N+.03,'#fff6e6',{r:.02}).box(.92,.86,.07,x-.95,1.08,N+.035,r.fase<1?'#3d4a55':'#a9dcf0',{r:.01}).box(.05,.86,.08,x-.95,1.08,N+.04,'#fff6e6',{r:.01}).box(.92,.05,.08,x-.95,1.48,N+.04,'#fff6e6',{r:.01});
    if (r.fase<1) for (let k=0;k<3;k++) b.box(1.5,.2,.07,x-.95,1.02+k*.32,N+.12,['#96704c','#7f5d40','#a67c54'][k],{r:.02,rz:[.12,-.1,.06][k]});
    if (!rota&&!r.previa) { b.box(1.4,.05,.08,x-.95,2.08,N+.08,'#8a5a38',{r:.02}); b.como(4); for (const s of [-1,1]) for (let k=0;k<3;k++) b.box(.1,1.12+.03*(k%2),.09,x-.95+s*(.5+k*.085),.93,N+.09+.025*(k%2),tono(c,1.25),{r:.045}); b.como(null); }
    if (r.fase<0) { for (let k=0;k<3;k++) b.box(1.5,.16,.08,x-.9,.2+k*.28,-1.34,['#96704c','#7f5d40','#a67c54'][k],{r:.02,rz:[.1,-.12,.05][k]}); return b; }
    // cama: catre, somier o cama antigua
    if (r.fase>=3) { const m = r.m.cama, bx = x-.9, mz = -4.85, C1 = ['#8fb9cf','#e98a7c','#7fa386'][i]; if (m) pon(b,mueble('cama',R.FIN[m.fin][1],m.raro),bx,.03,mz); else b.box(1.5,.7,.08,bx,0,mz-1,'#7f6a56',{r:.03}); b.box(1.42,.2,1.95,bx,.2,mz,'#8f7a60',{r:.03}); const h = .16+.06*r.colchon; b.como(4).box(1.4,h,1.92,bx,.4,mz,'#fffaf0',{r:.07});
      if (r.sucia) { b.box(1.3,.12,1,bx+.1,.42+h,mz+.4,C1,{r:.06,ry:.35}).box(.6,.16,.36,bx-.25,.4+h,mz-.55,'#efe6d2',{r:.07,ry:.6}).box(.5,.05,.4,bx+1.2,.05,mz+1.3,'#fff6e6',{r:.02,ry:.5}); for (let k=0;k<5;k++) b.ball(.12+.05*(k%2),x-.6+(k*.71)%2.4,.075,-3.4+(k*.53)%1.5,'#7a6248',{lod:1,sy:.08}); }
      else { b.box(1.46,.12,1.36,bx,.36+h,mz+.3,C1,{r:.05}).box(1.47,.13,.26,bx,.362+h,mz-.3,'#fffaf0',{r:.05}); for (const s of [-1,1]) b.box(.56,.17,.36,bx+s*.33,.4+h,mz-.68,'#ffffff',{r:.08}); } b.como(null);
      const g = (h,px,pz,ry,y=.03) => { const p = r.m[h]; if (p) pon(b,mueble(p.t,R.FIN[p.fin][1],p.raro),px,y,pz,ry); }; g('mesilla',x+.25,-5.68,0); g('grande',x+1.4,-5.62,0); g('silla',x+1.4,r.m.grande&&r.m.grande.t==='escritorio'?-4.85:-4.3,r.m.grande&&r.m.grande.t==='escritorio'?Math.PI:-.9); g('lampara',x+1.85,-3.65,0); g('espejo',x+1.4,-5.93,0,.05);
      b.como(4).box(1.7,.04,1.1,x+.65,.06,-3.4,tono(C1,.9),{r:.02}).box(1.5,.04,.9,x+.65,.066,-3.4,tono(C1,1.15),{r:.02}).como(14);
      // baño: palangana, ducha o bañera
      const q = x+1.45; b.box(1.35,.04,1.05,q,.055,-2.2,'#dfeaf0',{r:.01}); if (r.bano<1) b.box(.5,.55,.4,q,.06,-2.25,'#8f7a60',{r:.03}).cyl(.2,.28,.14,q,.6,-2.25,'#eef4f8',{n:14}); else if (r.bano<2) b.box(1.1,.1,.9,q,.07,-2.2,'#ffffff',{r:.04}).cyl(.03,.03,1.5,q+.45,.1,-2.55,'#b9c2cc',{n:8}).cyl(.16,.12,.06,q+.3,1.56,-2.5,'#b9c2cc',{n:12}).box(.04,.9,.85,q-.55,.1,-2.2,'#bfe3f0',{r:.01}); else b.box(1.2,.46,.72,q,.1,-2.2,'#ffffff',{r:.18}).box(1,.05,.52,q,.53,-2.2,'#8fd6ee',{r:.02}).ball(.12,q-.2,.6,-2.2,'#ffffff',{lod:1}).ball(.09,q-.02,.6,-2.1,'#ffffff',{lod:1}).cyl(.03,.03,.3,q+.55,.5,-2.2,'#f0c04a',{n:8}); b.como(null);
    } return b;
  }
  function tuya(S) {
    const b = B(), {dorm:d,taller:t} = S.casa, w = d>1 ? '#dfe8d4' : d ? '#efe0c2' : '#cbbca2', w2 = t ? '#e8d9ba' : '#c4b498'; b.box(5.1,.1,9,8.35,-.04,-1.75,PIE,{r:.05}); tablas(b,6.1,-6,10.6,-2,d?'#b9793f':'#7d6148'); tablas(b,6.1,-2,10.6,2.5,t?'#a97345':'#7d6148');
    muro(b,5.9,-6.2,10.8,-6,2.2,w); muro(b,5.9,-6,6.1,2.6,1.05,w); muro(b,10.6,-6,10.8,2.6,1.05,w); muro(b,5.9,2.4,7.6,2.6,.5,w2); muro(b,8.8,2.4,10.8,2.6,.5,w2); muro(b,7.6,-2.1,10.6,-1.9,.75,w2);
    b.box(1.1,1,.06,7.1,1,-5.97,'#fff6e6',{r:.02}).box(.92,.82,.07,7.1,1.09,-5.965,'#a9dcf0',{r:.01}).box(.05,.82,.08,7.1,1.09,-5.96,'#fff6e6',{r:.01});
    const x = 9.3, z = -4.85; if (!d) b.como(4).box(1.2,.16,1.9,x,.05,z,'#d8ccb4',{r:.07}).box(1.1,.07,1.1,x+.05,.19,z+.35,'#9aa58c',{r:.03,ry:.1}).box(.5,.13,.32,x,.2,z-.7,'#efe6d2',{r:.06}).como(null).box(.4,.35,.4,8.1,.05,-5.6,'#a67c54',{r:.03}).cyl(.05,.05,.16,8.1,.4,-5.6,'#fff6e6',{n:8});
    else { pon(b,mueble('cama',d>2?'#efe6d2':'#a56b3f',d>2),x,.03,z); b.box(1.42,.2,1.95,x,.2,z,'#8f7a60',{r:.03}).como(4).box(1.4,.2,1.92,x,.38,z,'#fffaf0',{r:.07}).box(1.46,.12,1.3,x,.53,z+.32,d>1?'#c9573f':'#8fb9cf',{r:.05}); for (const s of d>1?[-1,1]:[0]) b.box(.56,.17,.36,x+s*.33,.57,z-.68,'#fff',{r:.08}); b.como(null); pon(b,mueble('mesilla','#c98b4b'),8.1,.03,-5.7); b.como(4).box(1.5,.04,1.2,7.4,.06,-3.7,'#e9b36a',{r:.02}).como(null); }
    if (d>1) { pon(b,mueble('lampara','#8a5a38'),6.6,.03,-5.6); pon(b,mueble('comoda','#7fa386'),6.45,.03,-3.6,Math.PI/2); b.box(.7,.5,.05,9.3,1.55,-5.97,'#8a5a38',{r:.02}).box(.58,.38,.06,9.3,1.61,-5.965,'#a9cfe0',{r:.01}).box(.58,.14,.065,9.3,1.61,-5.962,'#7fa386',{r:.01}); }
    if (d>2) b.como(4).box(2,.05,1.5,8.2,.065,-3.1,'#b9554a',{r:.02}).box(1.8,.05,1.3,8.2,.07,-3.1,'#efcf7d',{r:.02}).como(null).cyl(.2,.16,.3,10.2,.03,-2.7,'#d9764a',{n:12}).copa(.36,10.2,.75,-2.7,'#5a9d4a');
    // taller
    b.box(2.2,.1,.8,8.3,.78,-1.45,t?'#c98b4b':'#96745a',{r:.03}); for (const s of [-1,1]) b.box(.16,.78,.6,8.3+s*.9,.02,-1.45,'#7a5a44',{r:.03}); b.cyl(.1,.1,.2,9.1,.88,-1.5,'#4f7fa5',{n:12}).cyl(.1,.1,.2,8.85,.88,-1.62,'#c9573f',{n:12}).box(.24,.1,.14,7.5,.88,-1.4,'#7c8696',{r:.03}); b.box(1.4,.04,1.6,8.3,.05,.6,'#d8ccb4',{r:.01,ry:.05});
    for (let i=0;i<5;i++) b.box(.1,.03,.2,7.2+(i*.61)%2.2,.07,-.6+(i*.47)%1.2,'#e9c48a',{r:.01,ry:i});
    if (t) { b.box(.4,1.2,1.7,10.35,.03,.2,'#8a5a38',{r:.03}); for (let j=0;j<3;j++) for (let i=0;i<4;i++) b.cyl(.09,.09,.18,10.28,.2+j*.4,-.4+i*.4,['#c9573f','#4f7fa5','#efcf7d','#7fa386','#fff6e6'][(i+j*2)%5],{n:10}); b.box(.5,.7,.5,6.5,.03,-1.2,'#c9573f',{r:.05}).box(.52,.05,.52,6.5,.36,-1.2,'#7c8696',{r:.01}); }
    if (t>1) b.box(1.1,.7,.7,9.9,.03,1.8,'#7c8696',{r:.05}).cyl(.3,.3,.05,9.9,.7,1.8,'#dfe6ee',{n:18,rx:1.57}).box(.9,.06,.9,6.6,.03,1.6,'#a56b3f',{r:.02}).box(.8,.4,.14,6.6,.09,1.4,'#e9c48a',{r:.02}).box(.8,.3,.14,6.6,.09,1.6,'#c98b4b',{r:.02}); return b;
  }
  // Fachada y tejado: se ven desde el jardín y se levantan al entrar
  function fuera(S) {
    const b = B(), n = R.listas(S), w = n>2 ? '#fff3dc' : n>1 ? '#f1e2c4' : '#d9cbb0', tj = n>1 ? '#d0704a' : '#a8664e', x0 = -9.25, x1 = 4.75;
    b.como(8).box(-2.15-x0,2.45,.24,(x0-2.15)/2,0,3.5,w,{r:.02}).box(x1+.85,2.45,.24,(x1-.85)/2,0,3.5,w,{r:.02}).box(1.4,.5,.24,-1.5,1.95,3.5,w,{r:.02}); for (const x of [x0,x1]) b.box(.24,2.45,9.7,x,0,-1.25,w,{r:.02}); b.como(3).box(6.95,.62,.34,-5.72,0,3.5,'#d2c6ae',{r:.04}).box(5.45,.62,.34,2.02,0,3.5,'#d2c6ae',{r:.04}); for (const x of [x0,x1]) b.box(.34,.62,9.8,x,0,-1.25,'#d2c6ae',{r:.03}).box(.42,2.45,.4,x,0,3.45,'#d2c6ae',{r:.04}); b.como(null).box(1.3,1.95,.1,-1.5,0,3.42,'#7a4a30',{r:.03}).box(1.1,.8,.12,-1.5,1,3.44,'#9a6240',{r:.03}).ball(.06,-1.08,.95,3.55,'#f0c04a').box(1.6,.12,.7,-1.5,2.05,3.85,'#8a5a38',{r:.03}).box(1.9,.12,.6,-1.5,0,3.9,'#b8a88e',{r:.03});
    [-7.4,-4.4,1.2,3.3].forEach((x,i) => { Motor.windowAt(b,x,.95,3.58,.85,.85); if (n<1+i/2) for (let k=0;k<2;k++) b.box(1.3,.18,.07,x,1.1+k*.4,3.7,'#8a6a4c',{r:.02,rz:k?.14:-.1}); else { for (const s of [-1,1]) b.box(.34,.95,.08,x+s*.68,.92,3.64,n>2?'#4f8f7a':'#7fa386',{r:.02}); b.box(1,.2,.26,x,.68,3.75,'#a56b3f',{r:.03}); for (let k=0;k<4;k++) b.ball(.11,x-.36+k*.24,.94,3.78,['#ff8fb4','#e2574c','#ffd24a'][(k+i)%3],{lod:1}); } });
    b.roof(14.9,10.9,2.3,-2.25,2.4,-1.25,tj,{wall:w}); if (S.finca.fach>.45) { b.como(0); for (let i=0;i<(S.finca.fach>.7?26:13);i++) { const x = x0+.5+((i*3.37)%13), y = .7+((i*1.73)%1.6); if (Math.abs(x+1.5)<.9) continue; b.ball(.16+.1*(i%3),x,y,3.63,i%3?'#8f8a5c':'#75703f',{lod:2,sz:.05,sy:.55+.3*(i%2)}); } b.como(null); } b.como(3).box(.8,1.5,.8,1.8,3.4,-3,'#d8c8ac',{r:.04}).como(null).box(.96,.14,.96,1.8,4.9,-3,tj,{r:.03}); if (n<2) for (const [x,z,y] of [[-6,1.9,3.25],[.8,2.6,2.95],[-3,.8,3.68]]) b.box(1.1,.08,.8,x,y,z,'#7f6a56',{r:.02,rx:.4,ry:.2});
    if (n>2) for (const x of [-9.1,-5.9,-2.7,-.3]) { for (let k=0;k<5;k++) b.ball(.2+.05*(k%2),x+(k%2?.1:-.1),.4+k*.42,3.7,'#5a9d4a',{lod:1,sz:.5}).ball(.07,x+(k%2?-.12:.14),.5+k*.42,3.82,'#ff8fb4'); } return b;
  }
  function fuera2(S) { const b = B(), l = S.casa.dorm+S.casa.taller, w = l>2 ? '#e4ecd8' : l ? '#efe0c2' : '#cbbca2', tj = l ? '#c4633f' : '#9a6250'; b.como(8).box(1.75,2.2,.24,6.72,0,2.5,w,{r:.02}).box(2.05,2.2,.24,9.82,0,2.5,w,{r:.02}).box(1.3,.4,.24,8.2,1.8,2.5,w,{r:.02}); for (const x of [5.95,10.75]) b.box(.24,2.2,8.7,x,0,-1.75,w,{r:.02}); b.como(3).box(1.7,.5,.3,6.72,0,2.5,'#d2c6ae',{r:.04}).box(2,.5,.3,9.82,0,2.5,'#d2c6ae',{r:.04}).como(null).box(1.15,1.8,.1,8.2,0,2.42,l?'#4f7fa5':'#7a5a44',{r:.03}).ball(.06,8.6,.9,2.52,'#f0c04a'); for (const x of [6.7,9.8]) Motor.windowAt(b,x,.9,2.58,.7,.7); b.roof(5.7,9.7,1.7,8.35,2.15,-1.75,tj,{z:1,wall:w}); if (l>2) for (const x of [6.1,10.6]) for (let k=0;k<4;k++) b.ball(.2,x,.3+k*.42,2.75,'#5a9d4a',{lod:1,sz:.5}); return b; }

  // ---- Montaje: cada trozo se rehace si cambia su llave ----
  const G = {}, LL = {}; let S = null, tapa = 1, tapa2 = 1;
  function trozo(k,key,f,parts) { if (LL[k]===key) return; LL[k] = key; if (G[k]) { Motor.scene.remove(G[k]); G[k].traverse(o => o.geometry&&o.geometry.dispose()); } const b = f(); G[k] = parts ? b.parts() : b.mesh(Motor.mat); Motor.scene.add(G[k]); G[k].userData.tapa = k.startsWith('fuera'); Motor.ocluye(); }
  function monta(s) { S = s; const n = R.listas(S);
    trozo('suelo','1',suelo,1); trozo('casa',''+n,() => casa(S)); S.rooms.forEach((r,i) => trozo('r'+i,JSON.stringify([r.fase,r.color,r.colchon,r.bano,!!r.sucia,Object.values(r.m).map(p => [p.t,p.fin,p.raro])]),() => cuarto(i,r)));
    trozo('tuya',JSON.stringify(S.casa),() => tuya(S)); trozo('fuera',n+'|'+(S.finca.fach>.7?2:S.finca.fach>.45?1:0),() => fuera(S)); trozo('fuera2',''+(S.casa.dorm+S.casa.taller),() => fuera2(S));
    trozo('trastos',JSON.stringify([S.trastos.map(p => p.id),S.banco.map(p => p.id),S.piezas.map(p => p.id)]),() => { const b = B(); S.trastos.slice(0,6).forEach((p,i) => pon(b,mueble(p.t,'#a5845e',0,1),-8.35+(i%3)*.75,.05+Math.floor(i/3)*.02,3-Math.floor(i/3)*.75,(p.semilla%9-4)*.12,.72)); if (S.banco[0]) pon(b,mueble(S.banco[0].t,'#a5845e',0,1),8.3,.88,-1.4,.2,.6); S.piezas.slice(0,4).forEach((p,i) => pon(b,mueble(p.t,R.FIN[p.fin][1],p.raro),6.75+(i%2)*2.9,.05,.3+Math.floor(i/2)*1.1,i%2?-.6:.6,.8)); if (!b.p.length) b.box(.01,.01,.01,0,-1,0,'#fff'); return b; });
  }
  // Dónde crece la hierba: ni caminos, ni casas, ni bancales
  const libre = (x,z) => !(z>12.2&&z<15||x>-9.6&&x<5.1&&z<4.05||x>5.6&&x<11.1&&z<2.95||Math.abs(x+1.5)<.92&&z>3&&z<12.8||x>-2.4&&x<9.2&&z>3.9&&z<5.5||x>7.3&&x<9.1&&z>2&&z<5||x>3.4&&x<9.8&&z>5.95&&z<10.3||Math.hypot(x+6.2,(z-7)/.8)<2.35||Math.hypot(x-10.9,z-7.3)<.7);
  function verde() { Motor.cesped(libre,-15,-8,17,12.2,17); Motor.cesped(libre,-20,15,20,20,9); }
  // Rincones con maleza y montones de hojas del camino
  const MALEZA = [[-9.2,6.4],[-8.2,10.2],[-3.9,9.4],[-3.7,5.9],[.7,6.3],[2.3,8.1],[2,10.5],[-9.7,8.7],[11.8,8.9],[10.2,10.5]], HOJAS = [[-1.5,6.6],[-1.4,9.2],[3.4,4.8],[7,4.8]];
  function finca(yb) { for (const i of S.finca.mal) { const [x,z] = MALEZA[i]; P.maleza.at(x,yb,z,1,'#fff',i*1.3); P.maleza.at(x+.62,yb,z+.3,.78,'#f2ffd9',i*2.1+1); P.maleza.at(x-.55,yb,z+.38,.85,'#e9f7c9',i+3); } for (const i of S.finca.hoj) { const [x,z] = HOJAS[i]; P.monton.at(x,yb,z,1,'#fff',i); } }
  function piezas() { verde();
    P.maleza = new Many((() => { const b = B(); for (let i=0;i<20;i++) { const a = i*2.4, d = .06+(i%6)*.065, h = .5+((i*7)%5)*.13; b.como(7).cyl(.045,.006,h,Math.cos(a)*d,0,Math.sin(a)*d,['#7f9a3a','#93a848','#6d8a34','#a8a552'][i%4],{n:4,rx:Math.sin(a)*.32,rz:-Math.cos(a)*.32}); } for (let i=0;i<4;i++) { const a = i*1.7+.4; b.como(0).cyl(.02,.02,.8,Math.cos(a)*.2,0,Math.sin(a)*.2,'#7f9a3a',{n:5}).ball(.075,Math.cos(a)*.2,.84,Math.sin(a)*.2,i%2?'#a77bc9':'#e8d9a0',{lod:1}); } return b; })(),34);
    P.monton = new Many((() => { const b = B().como(0); for (let i=0;i<46;i++) { const a = i*2.4, d = .08*Math.sqrt(i)*1.25; b.box(.17,.015,.12,Math.cos(a)*d,.02+Math.max(0,.2-d*.33)+(i%3)*.012,Math.sin(a)*d*.8,['#d9843a','#c9573f','#e0b04a','#a5683a'][i%4],{r:.007,ry:i*1.9,rx:(i%5-2)*.14}); } return b; })(),6);
    P.luciernaga = new Many(B().como(12).ball(.035,0,0,0,'#e8ff7a',{lod:3}),40,false); P.ala = new Many(B().como(0).box(.13,.008,.15,.07,0,0,'#ffffff',{r:.004}).box(.09,.008,.09,.055,0,.1,'#ffffff',{r:.004}),24,false);
    P.pan = new Many(B().ball(.13,0,.09,0,'#d99a4e',{lod:1,sx:1.35,sy:.75}).box(.02,.02,.12,-.05,.17,0,'#f3cf95',{r:.005}).box(.02,.02,.12,.05,.17,0,'#f3cf95',{r:.005}),40); P.cafe = new Many(B().cyl(.05,.07,.11,0,0,0,'#ffffff',{n:10}).cyl(.058,.058,.01,0,.105,0,'#5b3a29',{n:10}),40);
    P.tomate = new Many(B().ball(.11,0,.1,0,'#e2402f',{lod:1,sy:.88}).ball(.05,0,.2,0,'#4f9d3c',{sy:.3}),90); P.fresa = new Many(B().ball(.085,0,.09,0,'#e8304a',{lod:1,sy:1.2}).ball(.055,0,.18,0,'#4f9d3c',{sy:.35}),90);
    P.mata = new Many(B().cyl(.03,.02,.9,0,0,0,'#a56b3f',{n:5}).copa(.3,0,.4,0,'#4f9640').copa(.24,.06,.72,0,'#5aa63a'),60); P.matita = new Many(B().copa(.2,0,.12,0,'#5aa63a',{sy:.7}).ball(.04,.1,.24,.08,'#ffffff'),60);
    P.surco = new Many(B().como(6).box(2.4,.18,1.5,0,0,0,'#8a5a38',{r:.07}).box(2.1,.06,.3,0,.15,-.4,'#6f452b',{r:.03}).box(2.1,.06,.3,0,.15,.1,'#6f452b',{r:.03}).box(2.1,.06,.3,0,.15,.55,'#6f452b',{r:.03}),8); P.mojado = new Many(B().como(6).box(2.3,.02,1.4,0,.19,0,'#4d3120',{r:.01}),8,false); P.cesta = new Many(B().cyl(.2,.26,.26,0,0,0,'#c98b4b',{n:12}).ball(.12,-.06,.28,0,'#e2402f').ball(.12,.08,.28,.03,'#d99a4e'),4); P.toalla = new Many(B().como(4).box(.44,.1,.3,0,0,0,'#ffffff',{r:.04}).box(.42,.1,.28,0,.1,0,'#a9cfe0',{r:.04}),4); P.vela = new Many(B().como(12).ball(.05,0,.05,0,'#ffd24a',{sy:1.7}),4,false);
    for (const t in R.MUEBLE) P['v_'+t] = new Many(mueble(t,'#a5845e',0,1),4);
  }
  const PLOT = i => [5.2+(i%2)*2.8+(i>5?0:0),7.1+Math.floor(i/2)*1.95];
  // Mariposas de día y luciérnagas de noche, alrededor de donde miras
  function bichos() { const t = Motor.time, n = Motor.noche; if (n>.5) for (let i=0;i<26;i++) { const x = -10+((i*7.3)%22)+Math.sin(t*.3+i*2.1)*1.4, z = 4.6+((i*3.7)%7)+Math.cos(t*.25+i*1.3)*1.1, k = Math.sin(t*1.6+i*4.1); if (k>-.2) P.luciernaga.at(x,.5+Math.sin(t*.7+i)*.3+(i%3)*.25,z,.5+k*.7); }
    else if (n<.1) for (let i=0;i<8;i++) { const a = t*.35+i*2.3, x = -8+i*2.7+Math.sin(a)*1.6, z = 6.4+(i%4)*1.2+Math.sin(a*1.7)*1.1, y = .7+Math.sin(t*1.9+i)*.22, ry = -a*1.3, f = .25+Math.abs(Math.sin(t*11+i))*1.05, c = ['#ffb03a','#ffffff','#6fb7ff','#ff8fb4'][i%4]; P.ala.at(x,y,z,1,c,ry,0,f); P.ala.at(x,y,z,1,c,ry+Math.PI,0,f); } }
  function vivo(dt,p) { bichos(); // lo que cambia a menudo
    const dentro = p.x>-9.4&&p.x<4.9&&p.z<3.62, dentro2 = p.x>5.8&&p.x<11&&p.z<2.62, mv = (g,v,on) => { v += ((on?0:1)-v)*Math.min(1,dt*13); g.visible = v>.3; g.scale.y = Math.max(.01,v); return v; }; tapa = mv(G.fuera,tapa,dentro); tapa2 = mv(G.fuera2,tapa2,dentro2);
    finca(0);
    S.huerto.forEach((h,i) => { const [x,z] = PLOT(i); P.surco.at(x,0,z); if (h.agua>.05) P.mojado.at(x,0,z); if (h.k) for (let k=0;k<6;k++) { const px = x-.75+(k%3)*.75, pz = z+(k<3?-.35:.4), s = .25+.75*h.g; P[h.k==='tomate'?'mata':'matita'].at(px,.16,pz,h.k==='tomate'?s*.85:s*1.2); if (h.g>.65) for (let j=0;j<(h.k==='tomate'?2:3);j++) P[h.k].at(px+Math.sin(j*2.4+k)*.2,h.k==='tomate'?.3+j*.24:.16,pz+.16+Math.cos(j*2)*.08,(h.g-.4)*1.3,h.g<1?'#b8e08a':'#fff'); } });
    const F = [['pan',.7],['cafe',1.37],['tomate',2.04],['fresa',2.71]]; for (const [k,z] of F) for (let i=0;i<Math.min(9,S.buf[k]);i++) P[k].at(3.87+(i%3)*.18,.94+(i>8?.1:0),z-.16+Math.floor(i/3)*.17,k==='cafe'?1:.85);
  }
  const luces = () => { const L = [...LAMPS]; S.rooms.forEach((r,i) => { if (r.fase>=3) L.push([CX(i)+.6,1.7,-4.2,r.m.lampara?1.7:1.1]); }); L.push([-3,2,1.6,1.5],[2,2,1.4,1.3],[8.4,1.9,-.4,1.3],[8.4,1.9,-4,S.casa.dorm>1?1.5:.9]); Motor.luces(L); };
  return {MALEZA,HOJAS,fuera,cuarto,tablas,muro,tono,monta,vivo,piezas,luces,mueble,MUROS,FIJOS,CX,PLOT,pon,B};
})();
