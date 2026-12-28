// Todo lo que se ve en 3D. Lee el estado S de sim.js y no cambia ninguna regla.
// Lo fijo va en una sola malla con color por vértice; lo que se mueve, en InstancedMesh que se rellenan en cada imagen.
const World = (() => {
  const T = THREE, C = {}, col = c => C[c] || (C[c] = new T.Color(c)), M4 = () => new T.Matrix4();
  let pz, ren, cam, farm, rooms = {}, sun, actors, mat, S = null, cv, W = 1, H = 1, dpr = 2, q = 2, time = 0, stag = 0, circ = [], circS = null, circT = 0;
  const W3 = {mira:null}; // lo que se devuelve al final; mira: qué parte de la casa se enseña mientras se arrastra un mueble
  const _m = M4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _v = new T.Vector3();
  const xf = (x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) => _m.compose(_p.set(x,y,z), _q.setFromEuler(_e.set(rx,ry,rz,'YXZ')), _s.set(sx,sy,sz));

  // ---- Constructor de mallas ----
  const boxes = {};
  function rboxGeo(w,h,d,r,s=3) {
    const k = [w,h,d,r,s].join(); if (boxes[k]) return boxes[k]; const g = new T.BoxGeometry(1,1,1,s,s,s), p = g.attributes.position, n = g.attributes.normal, i0 = 1/(2*s), f = u => Math.sign(u)*Math.max(0,(Math.abs(u)-i0)/(.5-i0));
    r = Math.min(r,w/2,h/2,d/2);
    for (let i=0;i<p.count;i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); _v.set(f(x),f(y),f(z)).normalize(); p.setXYZ(i,Math.sign(x)*(w/2-r)+_v.x*r,Math.sign(y)*(h/2-r)+_v.y*r,Math.sign(z)*(d/2-r)+_v.z*r); n.setXYZ(i,_v.x,_v.y,_v.z); }
    g.userData.caja = 1; return boxes[k] = g;
  }
  class Build {
    // Desde aquí, todo lo que se añada va desplazado
    from(d) { this.o = d&&(d[0]||d[1]) ? [d[0],0,d[1]] : null; return this; }
    constructor() { this.p = []; this.n = []; this.c = []; this.h = []; this.i = []; }
    // hoja: se mece con el viento. Lo es todo lo verde que no sea una caja ni muy pequeño
    add(g,m,c,dark=0,hoja) {
      const p = g.attributes.position, n = g.attributes.normal, b = this.p.length/3, nm = new T.Matrix3().getNormalMatrix(m), k = col(c); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y-y0||1, H = hoja??(k.g>k.r*1.15&&k.g>k.b*1.7&&!g.userData.caja&&c!=='#58b947'&&(g.boundingBox.max.x-g.boundingBox.min.x)*Math.hypot(m.elements[0],m.elements[1],m.elements[2])>.3 ? 1 : 0);
      for (let i=0;i<p.count;i++) { _v.fromBufferAttribute(p,i); const f = 1-dark*(1-(_v.y-y0)/yh); _v.applyMatrix4(m); if (this.o) { _v.x += this.o[0]; _v.y += this.o[1]; _v.z += this.o[2]; } this.p.push(_v.x,_v.y,_v.z); _v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); this.n.push(_v.x,_v.y,_v.z); this.c.push(k.r*f,k.g*f,k.b*f); this.h.push(H); }
      if (g.index) for (let i=0;i<g.index.count;i++) this.i.push(b+g.index.getX(i)); else for (let i=0;i<p.count;i++) this.i.push(b+i);
      return this;
    }
    // y es la base de la pieza
    box(w,h,d,x,y,z,c,o={}) { return this.add(rboxGeo(w,h,d,o.r??.08,o.s||(w+h+d-Math.max(w,h,d)<.42 ? 2 : 3)), xf(x,y+h/2,z,o.rx,o.ry,o.rz), c, o.dark||0); }
    ball(r,x,y,z,c,o={}) { const l = r<=.1&&o.lod!==2 ? 3 : o.lod||0, g = Build.sph[l] ||= new T.SphereGeometry(1,...[[14,10],[9,7],[20,14],[6,4]][l]); return this.add(g, xf(x,y,z,o.rx,o.ry,o.rz,r*(o.sx||1),r*(o.sy||1),r*(o.sz||1)), c, o.dark||0); }
    cyl(r0,r1,h,x,y,z,c,o={}) { return this.add(new T.CylinderGeometry(r1,r0,h,o.n||12), xf(x,y+h/2,z,o.rx,o.ry,o.rz), c, o.dark||0); }
    flat(x,z,w,d,r,y,c) { const s = new T.Shape(), a = w/2, b = d/2; r = Math.min(r,a,b); s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r); s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b); s.lineTo(-a+r,b); s.quadraticCurveTo(-a,b,-a,b-r); s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b); return this.add(new T.ShapeGeometry(s,6), xf(x,y,z,-Math.PI/2), c); }
    disc(x,z,r,y,c,sz=1) { return this.add(new T.CircleGeometry(r,28), xf(x,y,z,-Math.PI/2,0,0,1,sz,1), c); }
    roof(w,d,h,x,y,z,c,o={}) { // dos aguas, con el caballete a lo largo de z si o.z
      if (Build.tejado&&c!=='#e0b95a'&&c!=='#ffc93c') c = Build.tejado; // el color elegido; la paja y lo dorado se quedan
      const L = o.z ? d : w, B = (o.z ? w : d)/2, a = Math.atan2(h,B), l = Math.hypot(h,B)+.12, t = .16;
      for (const s of [-1,1]) { if (o.z) this.box(l,t,L,x+s*B/2,y+h/2-t/2,z,c,{rz:-s*a,r:.06}); else this.box(L,t,l,x,y+h/2-t/2,z+s*B/2,c,{rx:s*a,r:.06}); }
      // Hiladas de tejas, cada una montada sobre la de abajo, y el caballete
      if (h>.5) { const n = Math.max(3,Math.round(l/.42)), k = col(c).clone(), tone = f => '#'+k.clone().multiplyScalar(f).getHexString();
        for (const s of [-1,1]) for (let i=0;i<n;i++) { const u = (i+.5)/n, out = s*(B*(1-u)+Math.sin(a)*.1), up = y+h*u+Math.cos(a)*.1, dz = l/n+.05, f = tone(i%2?.9:1.03); if (o.z) this.add(rboxGeo(dz,.07,L+.05,.025,2),xf(x+out,up,z,0,0,-s*(a-.07)),f); else this.add(rboxGeo(L+.05,.07,dz,.025,2),xf(x,up,z+out,s*(a-.07),0,0),f); }
        if (o.z) this.box(.26,.14,L+.12,x,y+h+.05,z,tone(.82),{r:.06}); else this.box(L+.12,.14,.26,x,y+h+.05,z,tone(.82),{r:.06}); }
      const g = new T.Shape(); g.moveTo(-B+.12,0); g.lineTo(B-.12,0); g.lineTo(0,h-.08); const e = new T.ExtrudeGeometry(g,{depth:L-(o.in||.5),bevelEnabled:false}); e.translate(0,0,-(L-(o.in||.5))/2); this.add(e, xf(x,y,z,0,o.z?0:Math.PI/2), o.wall||'#fff'); return this;
    }
    mesh(m=mat,cast=true) { const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.setAttribute('hoja',new T.Float32BufferAttribute(this.h,1)); g.setIndex(this.i); const o = new T.Mesh(g,m); o.castShadow = cast; o.receiveShadow = true; return o; }
  }
  Build.sph = [];
  // Lo fijo, partido en parcelas: así la gráfica solo dibuja las que se ven
  Build.prototype.parts = function(cast=true) {
    const G = new T.Group(), M = new Map(), p = this.p; for (let t=0;t<this.i.length;t+=3) { const [a,b,c] = [this.i[t],this.i[t+1],this.i[t+2]], k = Math.round((p[a*3]+p[b*3]+p[c*3])/30)*1000+Math.round((p[a*3+2]+p[b*3+2]+p[c*3+2])/24); let L = M.get(k); if (!L) M.set(k,L = []); L.push(a,b,c); }
    for (const L of M.values()) { const b = new Build(), at = new Map(); for (const v of L) { let n = at.get(v); if (n===undefined) { at.set(v,n = at.size); for (const s of ['p','n','c']) b[s].push(this[s][v*3],this[s][v*3+1],this[s][v*3+2]); b.h.push(this.h[v]); } b.i.push(n); } G.add(b.mesh(mat,cast)); } return G;
  };
  const drop = g => { farm.remove(g); g.children.forEach(o => o.geometry.dispose()); };
  // Lo que se mueve dentro de algo colocado (la comida del comedero, el telar) se escribe con las medidas de siempre: enMarco(cosa,dibujar) lo lleva a su sitio y a su giro
  let marco = null; const _f = M4(), _g = M4(), _y = new T.Vector3(0,1,0);
  const sitio = k => { const [dx,dz,r=0] = Place.off(S.map,k), [a,b] = UNIT[k].c, [u,v] = giro(r,a,b); return {x:a+dx-u,y:dx||dz||r?.03:0,z:b+dz-v,r:r*Math.PI/2}; };
  function enMarco(k,f) { const o = sitio(k); marco = _g.makeRotationAxis(_y,o.r).setPosition(o.x,o.y,o.z); try { f(); } finally { marco = null; } }
  class Many { constructor(b,n,cast=true) { n = Math.max(n,200); const m = b.mesh(); this.o = new T.InstancedMesh(m.geometry,mat,n); this.o.castShadow = cast; this.o.receiveShadow = true; this.o.frustumCulled = false; this.o.setColorAt(0,col('#fff')); this.n = 0; this.max = n; this.o.count = 0; actors.add(this.o); }
    put(m,c='#fff') { if (Many.caza) { Many.caza.push([this,m.clone(),typeof c==='string'?c:'#fff']); return; } if (this.n>=this.max) return; if (marco) m = _f.multiplyMatrices(marco,m); const e = m.elements, z = e[14]-view.z; if (z>view.s||z<-view.n||Math.abs(e[12]-view.x)>view.w) return; // fuera de la vista no se dibuja
      this.o.setMatrixAt(this.n,m); this.o.setColorAt(this.n++,col(c)); }
    at(x,y,z,s=1,c='#fff',ry=0,rx=0,rz=0) { this.put(xf(x,y,z,rx,ry,rz,s),c); }
    end() { this.o.count = this.n; this.o.visible = this.n>0; if (this.n) for (const [a,k] of [[this.o.instanceMatrix,16],[this.o.instanceColor,3]]) { a.clearUpdateRanges(); a.addUpdateRange(0,this.n*k); a.needsUpdate = true; } this.n = 0; } }
  const rnd = (n => () => { n = (n*16807)%2147483647; return n/2147483647; })(4217), pick = a => a[Math.floor(rnd()*a.length)];

  // ---- Piezas que se repiten ----
  const P = {};
  function parts() {
    const B = () => new Build();
    P.raya = new Many(B().box(1,.1,1,0,0,0,'#ffffff',{r:.01}),260,false);
    P.egg = new Many(B().ball(.15,0,.17,0,'#ffffff',{sy:1.25,dark:.12}),420);
    P.corn = new Many(B().ball(.12,0,.22,0,'#ffcf33',{lod:1,sy:1.8,dark:.15}).ball(.13,.03,.1,.02,'#6dbb3c',{lod:3,sy:1.1,sx:.9}).ball(.09,-.07,.12,-.02,'#8bd04c',{sy:1.5}),260);
    P.wool = new Many(B().ball(.17,0,.16,0,'#fff4e8',{lod:1}).ball(.12,.13,.13,.03,'#ffffff',{lod:1}).ball(.12,-.12,.15,-.02,'#ffffff',{lod:1}).ball(.11,.02,.25,.03,'#fff9f0',{lod:1}),260);
    P.milk = new Many(B().cyl(.1,.1,.24,0,0,0,'#ffffff',{n:10}).cyl(.1,.05,.09,0,.24,0,'#ffffff',{n:10}).cyl(.06,.06,.06,0,.32,0,'#3f9bbf',{n:9}).cyl(.104,.104,.09,0,.07,0,'#8fd6ee',{n:10}),200);
    P.gmilk = new Many(B().cyl(.1,.1,.24,0,0,0,'#fffaf0',{n:10}).cyl(.1,.05,.09,0,.24,0,'#fffaf0',{n:10}).cyl(.065,.065,.06,0,.32,0,'#ffc21f',{n:9}).cyl(.104,.104,.09,0,.07,0,'#7bd267',{n:10}),120); P.tail = new Many(B().ball(.13,0,.6,-.42,'#2f6f6a',{sy:1.7,sx:.6,rx:-.5}).ball(.11,0,.78,-.5,'#3f8f5a',{sy:1.5,sx:.5,rx:-.9}).ball(.09,0,.5,-.5,'#e2574c',{sx:.5,rx:-1.2}),1); P.plow = new Many(B().box(.08,.08,1.5,0,.62,-1.3,'#8a5a38',{r:.02}).box(.12,.62,.12,0,.05,-1.95,'#7c8696',{r:.03,rx:.5}).box(.07,.07,.8,-.16,.75,-2.2,'#a56b3f',{r:.02,rx:-.45}).box(.07,.07,.8,.16,.75,-2.2,'#a56b3f',{r:.02,rx:-.45}).box(1,.12,.14,0,1.25,.35,'#a56b3f',{r:.04}),1);
    P.cheese = new Many(B().cyl(.17,.17,.14,0,0,0,'#ffcf4a',{n:16}).cyl(.14,.14,.15,0,.001,0,'#ffe08a',{n:14}).ball(.03,.08,.15,.05,'#d9a02e',{lod:1,sy:.4}).ball(.035,-.06,.15,-.04,'#d9a02e',{lod:1,sy:.4}),200);
    P.meat = new Many(B().ball(.16,0,.09,0,'#e2574c',{sy:.5,sx:1.15}).ball(.1,.03,.13,.02,'#ff9a8c',{lod:1,sy:.45}).ball(.05,-.14,.12,0,'#fff8ec',{lod:1}),200);
    P.chorizo = new Many(B().ball(.075,0,.08,0,'#b8362c',{sx:2.3,lod:1}).ball(.03,-.18,.08,0,'#f2cf74',{lod:1}).ball(.03,.18,.08,0,'#f2cf74',{lod:1}),200);
    P.honey = new Many(B().cyl(.12,.13,.2,0,0,0,'#ffa51f',{n:12}).cyl(.1,.1,.05,0,.2,0,'#fff3d6',{n:12}).cyl(.135,.135,.07,0,.24,0,'#e2574c',{n:12}).box(.13,.1,.03,0,.05,.12,'#fff8ec',{r:.01}),200);
    // Frutales: tronco y copa se tiñen y crecen por separado
    Build.prototype.copa = function(...a) { return pz.copa(this,...a); };
    // Cada frutal tiene su silueta, su corteza y su hoja
    const fr = (k,b) => { P['arbol_'+k] = new Many(b,14); };
    fr('apple',B().cyl(.2,.13,1,0,0,0,'#8a5a38',{n:8,dark:.2}).cyl(.09,.06,.6,.2,.75,.05,'#8a5a38',{n:6,rz:-.7}).cyl(.09,.06,.6,-.2,.75,.05,'#8a5a38',{n:6,rz:.7}).copa(.74,0,1.72,0,'#62b03c',{lod:1,dark:.3}).copa(.58,-.6,1.5,.15,'#57a536',{lod:1,dark:.3}).copa(.58,.6,1.52,.12,'#57a536',{lod:1,dark:.3}).copa(.5,-.25,2.12,-.05,'#76c148',{lod:1,dark:.1}).copa(.44,.35,2.08,.05,'#80ca50',{lod:1,dark:.1}));
    fr('orange',B().cyl(.12,.1,1.15,0,0,0,'#a9764a',{n:8,dark:.2}).cyl(.2,.14,.12,0,0,0,'#8f6038',{n:8}).copa(.92,0,1.78,0,'#2f8a45',{dark:.35,sy:.98}).copa(.5,-.22,2.2,.3,'#3f9d50',{lod:1,dark:.05,sy:.7}).copa(.4,.36,1.95,.5,'#3a964c',{lod:1,dark:.05,sy:.75}));
    fr('lemon',B().cyl(.09,.06,1.2,-.05,0,0,'#b59a6a',{n:7,rz:.24}).cyl(.09,.06,1.2,.05,0,.04,'#b59a6a',{n:7,rz:-.24}).copa(.6,0,1.35,0,'#93c43a',{lod:1,dark:.3}).copa(.56,-.2,1.9,.05,'#a5d346',{lod:1,dark:.2}).copa(.5,.24,2.1,0,'#9bcc3e',{lod:1,dark:.2}).copa(.36,0,2.62,0,'#b5de58',{lod:1,dark:.1,sy:1.2}));
    fr('cherry',B().cyl(.15,.1,1.75,0,0,0,'#7a3a35',{n:8,dark:.2}).cyl(.165,.155,.05,0,.35,0,'#c98d7c',{n:8}).cyl(.15,.145,.05,0,.7,0,'#c98d7c',{n:8}).copa(1.05,0,1.42,0,'#4a8f3a',{sy:.32,dark:.35}).copa(.8,.1,1.95,0,'#5da043',{sy:.36,dark:.3}).copa(.5,-.05,2.42,0,'#77b84e',{sy:.45,dark:.15}));
    fr('olive',B().cyl(.32,.17,.6,-.04,0,0,'#9d907c',{n:7,rz:.12,dark:.25}).cyl(.17,.1,.8,-.18,.45,0,'#a99c88',{n:6,rz:.6}).cyl(.16,.09,.8,.2,.45,.04,'#a99c88',{n:6,rz:-.6}).ball(.1,.1,.35,.24,'#7d705e',{lod:1}).copa(.56,-.58,1.42,.05,'#8fa77a',{lod:1,sy:.78,dark:.3}).copa(.54,.6,1.48,.08,'#87a073',{lod:1,sy:.78,dark:.3}).copa(.56,.02,1.72,-.1,'#9db388',{lod:1,sy:.75,dark:.2}).copa(.32,-.2,1.42,.45,'#a9be95',{lod:1,sy:.7}));
    P.petalos = new Many((() => { const b = B(); for (let i=0;i<5;i++) b.ball(.055,Math.sin(i*1.257)*.07,Math.cos(i*1.257)*.07,0,'#ffffff',{lod:3,sz:.5}); b.ball(.035,0,0,.035,'#ffd24a',{lod:3}); return b; })(),190);
    P.nube = new Many(B().copa(1.1,0,1.5,0,'#ffb9d5',{sy:.36,dark:.2}).copa(.85,.1,2.02,0,'#ffcbe0',{sy:.4,dark:.15}).copa(.54,-.05,2.5,0,'#ffe0ec',{sy:.5}),14);
    P.apple = new Many(B().ball(.13,0,.13,0,'#e2402f',{lod:1,sy:.92}).cyl(.015,.015,.08,0,.22,0,'#6a4a2c',{n:4}).ball(.05,.05,.27,0,'#6dbb3c',{sx:1.4,sy:.4}),260);
    P.orange = new Many(B().ball(.135,0,.135,0,'#ff9a1f',{lod:1}).ball(.04,0,.27,0,'#4f9d3c',{sy:.5}),260);
    P.lemon = new Many(B().ball(.115,0,.13,0,'#ffe23d',{lod:1,sx:1.3}).ball(.04,.15,.13,0,'#f0c81e').ball(.04,0,.24,0,'#4f9d3c',{sy:.5}),260);
    P.cherry = new Many(B().ball(.085,-.07,.09,0,'#c21f3a',{lod:1}).ball(.085,.08,.08,.03,'#d92b45',{lod:1}).cyl(.012,.012,.2,-.03,.13,0,'#5a8a3a',{n:4,rz:-.35}).cyl(.012,.012,.2,.05,.13,.02,'#5a8a3a',{n:4,rz:.25}),260);
    P.olive = new Many(B().ball(.075,-.07,.08,0,'#6f7a2f',{lod:1,sy:1.3}).ball(.075,.06,.09,.04,'#4b3a52',{lod:1,sy:1.3}).ball(.07,.01,.17,-.03,'#8a9440',{lod:1,sy:1.2}),260);
    P.barrow = new Many(B().box(.74,.34,.8,0,.42,.95,'#58b947',{r:.08,dark:.25}).box(.6,.06,.66,0,.72,.95,'#3d8f35',{r:.03}).cyl(.2,.2,.1,.05,0,1.5,'#3a2a22',{n:14,rz:1.57}).box(.06,.06,.9,-.3,.56,.35,'#8a5a38',{r:.02}).box(.06,.06,.9,.3,.56,.35,'#8a5a38',{r:.02}).box(.07,.42,.07,-.26,0,.66,'#8a5a38',{r:.02}).box(.07,.42,.07,.26,0,.66,'#8a5a38',{r:.02}),1);
    // Furgoneta, mirando a la derecha, y sus ruedas aparte para que giren
    P.furgo = new Many(B().box(1.75,1.25,1.3,-.5,.42,0,'#fff6e6',{r:.12,dark:.12}).box(1.79,.2,1.34,-.5,.42,0,'#e2574c',{r:.06}).box(.95,.62,1.26,.82,.42,0,'#e2574c',{r:.12}).box(.62,.6,1.14,.66,.98,0,'#e2574c',{r:.14}).box(.5,.4,1.18,.7,1.02,0,'#bfe8f7',{r:.08}).box(.9,.62,.04,-.5,.86,.655,'#58b947',{r:.06}).ball(.17,-.5,1.17,.68,'#ffc93c',{lod:1,sz:.3}).box(.08,.16,1.2,1.3,.5,0,'#fffaf0',{r:.03}).ball(.1,1.29,.74,.42,'#fff0a8',{lod:1,sx:.5}).ball(.1,1.29,.74,-.42,'#fff0a8',{lod:1,sx:.5}).box(.1,.12,1.36,-1.38,.42,0,'#8f98a8',{r:.03}),1);
    P.rueda = new Many(B().cyl(.27,.27,.2,0,0,-.1,'#3a2a22',{n:14,rx:1.57}).cyl(.13,.13,.22,0,0,-.11,'#dfe6ee',{n:10,rx:1.57}).box(.06,.34,.23,0,-.17,0,'#8f98a8',{r:.01}),4);
    P.crate2 = new Many(B().box(.42,.3,.7,0,0,0,'#c98b4b',{r:.03}).box(.44,.06,.72,0,.08,0,'#a56b3f',{r:.01}).ball(.12,-.06,.32,.15,'#e2402f',{lod:1}).ball(.12,.07,.32,-.08,'#ff9a1f',{lod:1}).ball(.12,-.05,.32,-.24,'#6dbb3c',{lod:1}),3);
    // De los talleres
    P.jersey = new Many(B().box(.3,.1,.26,0,0,0,'#e2574c',{r:.04}).box(.1,.09,.2,-.18,0,.02,'#d1473d',{r:.04}).box(.1,.09,.2,.18,0,.02,'#d1473d',{r:.04}).box(.3,.02,.05,0,.095,.03,'#fff6e6',{r:.01}).box(.12,.03,.06,0,.09,-.1,'#fff6e6',{r:.01}),200);
    P.manta = new Many(B().box(.36,.1,.28,0,0,0,'#3f8fbf',{r:.04}).box(.365,.09,.285,0,.09,0,'#ffc93c',{r:.04}).box(.36,.08,.28,0,.17,0,'#3f8fbf',{r:.04}),120);
    P.hogaza = new Many(B().ball(.17,0,.09,0,'#d08a3c',{lod:1,sy:.62,sx:1.15}).box(.18,.03,.03,-.03,.17,-.03,'#f6dcae',{r:.01,ry:.6}).box(.18,.03,.03,.05,.17,.05,'#f6dcae',{r:.01,ry:.6}),200);
    P.bizcocho = new Many(B().box(.32,.13,.2,0,0,0,'#e0a04a',{r:.04}).box(.28,.05,.16,0,.12,0,'#8a5230',{r:.02}).ball(.03,-.07,.18,0,'#ffffff',{lod:1}).ball(.03,.07,.18,.03,'#ffffff',{lod:1}),160);
    P.tarta = new Many(B().cyl(.17,.2,.1,0,0,0,'#d99a4a',{n:14}).cyl(.17,.17,.03,0,.09,0,'#c21f3a',{n:14}).ball(.04,-.07,.13,.04,'#e2324b',{lod:1}).ball(.04,.07,.13,.04,'#e2324b',{lod:1}).ball(.04,0,.13,-.07,'#e2324b',{lod:1}).ball(.045,0,.13,0,'#fff8ec',{lod:1}),120);
    P.zumo = new Many(B().cyl(.1,.1,.22,0,0,0,'#ffa52e',{n:10}).cyl(.1,.04,.08,0,.22,0,'#ffd08a',{n:10}).cyl(.045,.045,.05,0,.3,0,'#58b947',{n:8}).box(.11,.08,.03,0,.07,.09,'#fff8ec',{r:.01}),200);
    P.mermelada = new Many(B().cyl(.12,.12,.17,0,0,0,'#e8622c',{n:12}).cyl(.135,.135,.06,0,.17,0,'#fff6e6',{n:12}).cyl(.14,.12,.02,0,.21,0,'#e2574c',{n:12}).box(.12,.08,.03,0,.04,.11,'#fff8ec',{r:.01}),200);
    P.aceite = new Many(B().cyl(.09,.09,.24,0,0,0,'#a9b23a',{n:10}).cyl(.09,.035,.09,0,.24,0,'#b9c24a',{n:10}).cyl(.04,.04,.05,0,.33,0,'#8a5a38',{n:8}).box(.1,.1,.03,0,.07,.08,'#ffe9a3',{r:.01}),140);
    P.yogur = new Many(B().cyl(.09,.12,.17,0,0,0,'#ffffff',{n:12}).cyl(.125,.125,.02,0,.17,0,'#8fd6ee',{n:12}).ball(.045,0,.12,.08,'#ff7fa5',{lod:1,sz:.5}),200);
    P.monte = new Many(B().cyl(.18,.18,.15,0,0,0,'#a98a5c',{n:16}).cyl(.15,.15,.16,0,.001,0,'#f6ecd0',{n:14}).ball(.05,0,.16,0,'#6dbb3c',{lod:1,sy:.4}),120);
    P.curado = new Many(B().ball(.075,0,.08,0,'#7d2018',{sx:2.4,lod:1}).ball(.06,.02,.11,.02,'#e8d8cc',{sx:1.8,sy:.5,lod:1}).ball(.03,-.19,.08,0,'#fff6e6',{lod:1}).ball(.03,.19,.08,0,'#fff6e6',{lod:1}),160);
    P.reserva = new Many(B().ball(.18,-.02,.13,0,'#5e2119',{sx:1.35,sy:.75}).ball(.13,-.1,.17,.04,'#d9a552',{lod:1,sx:1.2,sy:.6}).cyl(.045,.045,.24,.24,.07,0,'#d9a552',{n:7,rz:-1.5}).ball(.06,.42,.13,0,'#17110f',{lod:1}).box(.05,.2,.2,.1,.05,0,'#ffc93c',{r:.02}),100);
    P.escabeche = new Many(B().cyl(.12,.12,.2,0,0,0,'#e8a23a',{n:12}).ball(.05,.05,.07,.09,'#f7e4c4',{lod:1}).ball(.045,-.06,.12,.085,'#fff4dc',{lod:1}).box(.1,.02,.02,.01,.03,.12,'#5a8c40',{r:.005,rz:.5}).cyl(.135,.135,.05,0,.2,0,'#5b3f8c',{n:12}).cyl(.05,.05,.03,0,.25,0,'#ffd24a',{n:8}),160);
    // Lo que se mueve en los talleres: aspas del molino, tela en el telar, plato de la prensa o piedra de moler, y pala
    P.burro = new Many(B().ball(.26,0,.5,0,'#a39a8d',{lod:1,sx:.85,sy:.95,sz:1.35}).ball(.16,0,.78,.38,'#a39a8d',{lod:1,sz:1.25}).ball(.11,0,.72,.55,'#e8e0d2',{lod:1}).box(.05,.24,.05,-.08,.86,.3,'#8f877b',{r:.02,rz:.15}).box(.05,.24,.05,.08,.86,.3,'#8f877b',{r:.02,rz:-.15}).box(.06,.2,.24,0,.76,.18,'#5b4a3f',{r:.02}).box(.5,.08,.3,0,.68,0,'#e2574c',{r:.03}).box(.04,.26,.05,0,.32,-.36,'#5b4a3f',{r:.02,rx:.3}).box(.03,.05,.02,-.09,.8,.52,'#2b2320',{r:.005}).box(.03,.05,.02,.09,.8,.52,'#2b2320',{r:.005}),2);
    P.aspas = new Many((() => { const b = B(); for (let i=0;i<4;i++) { const a = i*Math.PI/2; b.box(.08,1.05,.06,-Math.sin(a)*.55,Math.cos(a)*.55-.52,0,'#8a5a38',{rz:a,r:.02}); b.box(.34,.74,.04,-Math.sin(a)*.66+Math.cos(a)*.17,Math.cos(a)*.66-.37+Math.sin(a)*.17,.02,'#ffffff',{rz:a,r:.02}); } b.ball(.11,0,0,.05,'#ffc93c',{lod:1}); return b; })(),2);
    P.tela = new Many(B().box(1,1,1,0,0,0,'#ffffff',{r:.02}),90); P.plato = new Many(B().cyl(.5,.5,.16,0,0,0,'#ffffff',{n:18}).box(.16,.03,.7,0,.15,0,'#dddddd',{r:.02}),6); P.pala = new Many(B().cyl(.035,.035,1.3,0,0,0,'#c98b4b',{n:6}).box(.26,.3,.05,0,-.1,0,'#c98b4b',{r:.03}),4);
    P.acorn = new Many(B().ball(.1,0,.12,0,'#b8772f',{lod:1,sy:1.4}).ball(.11,0,.2,0,'#6a4a2c',{lod:1,sy:.7}).cyl(.02,.02,.07,0,.26,0,'#6a4a2c',{n:5}),160);
    P.qegg = new Many(B().ball(.1,0,.12,0,'#efe3c4',{sy:1.25}).ball(.03,.06,.15,.06,'#6b5138',{lod:1}).ball(.025,-.05,.1,.075,'#6b5138',{lod:1}).ball(.03,-.03,.2,.05,'#6b5138',{lod:1}).ball(.025,.02,.06,.08,'#6b5138',{lod:1}),160);
    P.iberico = new Many(B().ball(.17,0,.12,0,'#c9584e',{sx:1.35,sy:.75}).cyl(.05,.045,.22,.24,.06,0,'#f3ddc4',{n:7,rz:-1.5}).ball(.06,.4,.12,0,'#3a2f2c',{lod:1}),60);
    P.jamon = new Many(B().ball(.18,-.02,.13,0,'#8e3527',{sx:1.35,sy:.75}).ball(.13,-.1,.17,.04,'#e9c07a',{lod:1,sx:1.2,sy:.6}).cyl(.045,.045,.24,.24,.07,0,'#e9c07a',{n:7,rz:-1.5}).ball(.06,.42,.13,0,'#2b2320',{lod:1}),60);
    P.perdiz = new Many(B().ball(.15,0,.12,0,'#d99a55',{sz:1.2,sy:.8}).ball(.07,-.11,.12,.13,'#c98440',{lod:1,sz:1.5}).ball(.07,.11,.12,.13,'#c98440',{lod:1,sz:1.5}).ball(.03,-.12,.13,.25,'#fff8ec',{lod:1}).ball(.03,.12,.13,.25,'#fff8ec',{lod:1}),60);
    P.pavo = new Many(B().ball(.2,0,.15,0,'#c67a35',{sz:1.15,sy:.8}).ball(.09,-.15,.14,.16,'#b56a2b',{lod:1,sz:1.6}).ball(.09,.15,.14,.16,'#b56a2b',{lod:1,sz:1.6}).ball(.035,-.16,.15,.32,'#fff8ec',{lod:1}).ball(.035,.16,.15,.32,'#fff8ec',{lod:1}),60);
    P.buey = new Many(B().box(.38,.14,.26,0,.02,0,'#a8322c',{r:.06}).box(.4,.05,.1,0,.13,-.09,'#ffe9d2',{r:.03}).ball(.05,.08,.15,.04,'#ff9a8c',{lod:1,sy:.4}).ball(.04,-.08,.15,.05,'#ff9a8c',{lod:1,sy:.4}),60);
    // Aves premium: la codorniz es redonda y pequeña, la perdiz lleva pico y antifaz rojos, el pavo abre la cola
    P.quail = new Many(B().ball(.2,0,.24,0,'#b98a55',{sz:1.25,dark:.15}).ball(.13,0,.42,.17,'#a87843').ball(.04,0,.42,.31,'#5b4a3a',{lod:1}).ball(.05,0,.5,.15,'#f3e2bd',{lod:1,sz:2,sx:.6}).ball(.025,-.09,.45,.24,'#1d1614',{lod:1}).ball(.025,.09,.45,.24,'#1d1614',{lod:1}).ball(.12,-.15,.26,-.03,'#8a6238',{lod:1,sx:.4,sz:1.4}).ball(.12,.15,.26,-.03,'#8a6238',{lod:1,sx:.4,sz:1.4}).cyl(.015,.02,.14,0,.52,.2,'#3a2a22',{n:4,rx:.5}),14);
    P.partridge = new Many(B().ball(.25,0,.32,0,'#9aa3ad',{sz:1.25,dark:.12}).ball(.15,0,.58,.2,'#a5744c').ball(.115,0,.53,.26,'#fff8ec',{sy:.9}).ball(.055,0,.57,.37,'#e2392f',{lod:1,sz:1.4}).ball(.05,-.1,.62,.26,'#e2392f',{lod:1}).ball(.05,.1,.62,.26,'#e2392f',{lod:1}).ball(.026,-.12,.63,.29,'#1d1614',{lod:1}).ball(.026,.12,.63,.29,'#1d1614',{lod:1}).box(.07,.2,.3,-.23,.24,.02,'#6a4a33',{r:.03}).box(.07,.2,.3,.23,.24,.02,'#6a4a33',{r:.03}).ball(.1,0,.36,-.32,'#a5744c',{lod:1,sz:1.5,sy:.6}),14);
    P.turkey = new Many((() => { const b = B(); for (let i=-4;i<=4;i++) { const a = i*.3; b.ball(.2,Math.sin(a)*.5,.62+Math.cos(a)*.5,-.34-Math.abs(i)*.01,i%2?'#6b3f28':'#8a5433',{lod:1,sx:.6,sy:1.7,sz:.25,rz:-a}); b.ball(.08,Math.sin(a)*.79,.62+Math.cos(a)*.79,-.32,'#f6e3bd',{lod:1,sz:.4}); } b.ball(.38,0,.55,0,'#4f2f22',{sz:1.1}).ball(.13,0,.92,.26,'#4f2f22',{sy:1.5}).ball(.14,0,1.13,.32,'#7fb8d6').ball(.06,0,1.1,.47,'#ffc93c',{lod:1,sz:1.4}).ball(.05,.03,.99,.47,'#e2392f',{lod:1,sy:2}).ball(.028,-.1,1.17,.42,'#1d1614',{lod:1}).ball(.028,.1,1.17,.42,'#1d1614',{lod:1}); return b; })(),12);
    P.turkeyW = new Many((() => { const b = B(); for (let i=-4;i<=4;i++) { const a = i*.3; b.ball(.2,Math.sin(a)*.5,.62+Math.cos(a)*.5,-.34-Math.abs(i)*.01,i%2?'#f4ede2':'#ffffff',{lod:1,sx:.6,sy:1.7,sz:.25,rz:-a}); b.ball(.08,Math.sin(a)*.79,.62+Math.cos(a)*.79,-.32,'#d8cfc2',{lod:1,sz:.4}); } b.ball(.38,0,.55,0,'#fffaf2',{sz:1.1}).ball(.13,0,.92,.26,'#fffaf2',{sy:1.5}).ball(.14,0,1.13,.32,'#7fb8d6').ball(.06,0,1.1,.47,'#ffc93c',{lod:1,sz:1.4}).ball(.05,.03,.99,.47,'#e2392f',{lod:1,sy:2}).ball(.028,-.1,1.17,.42,'#1d1614',{lod:1}).ball(.028,.1,1.17,.42,'#1d1614',{lod:1}); return b; })(),12);
    P.nival = new Many(B().ball(.25,0,.32,0,'#ffffff',{sz:1.25,dark:.12}).ball(.15,0,.58,.2,'#ffffff').ball(.115,0,.53,.26,'#fff8ec',{sy:.9}).ball(.055,0,.57,.37,'#e2392f',{lod:1,sz:1.4}).ball(.05,-.1,.62,.26,'#e2392f',{lod:1}).ball(.05,.1,.62,.26,'#e2392f',{lod:1}).ball(.026,-.12,.63,.29,'#1d1614',{lod:1}).ball(.026,.12,.63,.29,'#1d1614',{lod:1}).box(.07,.2,.3,-.23,.24,.02,'#dfe8f0',{r:.03}).box(.07,.2,.3,.23,.24,.02,'#dfe8f0',{r:.03}).ball(.1,0,.36,-.32,'#ffffff',{lod:1,sz:1.5,sy:.6}),14);
    P.bee = new Many(B().ball(.06,0,0,0,'#ffc21f',{lod:1,sz:1.4}).ball(.055,0,0,.05,'#3a2a22',{lod:1,sz:.5}).ball(.05,-.06,.06,0,'#ffffff',{lod:1,sy:.25}).ball(.05,.06,.06,0,'#ffffff',{lod:1,sy:.25}),40,false);
    P.coin = new Many(B().cyl(.17,.17,.07,0,0,0,'#ffc93c',{n:14}).cyl(.12,.12,.085,0,0,0,'#ffe07a',{n:12}),110);
    P.plant = new Many((() => { const b = B(); for (const [x,z,h,a] of [[-.27,-.2,1.25,0],[.26,-.08,1.4,1],[-.02,.28,1.15,2]]) { b.cyl(.05,.035,h,x,0,z,'#6fb83a',{n:6}); for (let k=0;k<4;k++) b.ball(.3,x+Math.cos(a+k*1.6)*.17,h*(.3+k*.19),z+Math.sin(a+k*1.6)*.17,k%2?'#7cc944':'#62ad35',{lod:3,sy:.2,sx:1,sz:.36,ry:-(a+k*1.6),rz:.6}); b.ball(.07,x,h+.05,z,'#e6c766',{lod:1,sy:1.8}); } return b; })(),40);
    P.cobs = new Many((() => { const b = B(); for (const [x,z,h] of [[-.27,-.2,1.25],[.26,-.08,1.4],[-.02,.28,1.15]]) b.ball(.12,x+.11,h*.62,z+.1,'#ffcf33',{lod:1,sy:1.9,rz:-.3}); return b; })(),40);
    // Personas: blanco donde cada una pone su color
    P.body = new Many(B().box(.56,.62,.4,0,.44,0,'#ffffff',{r:.18,s:5,dark:.12}),36);
    P.bib = new Many(B().box(.6,.36,.44,0,.4,0,'#ffffff',{r:.16,s:5}).box(.36,.3,.06,0,.72,.19,'#ffffff',{r:.05}).box(.07,.3,.06,-.16,.86,.15,'#ffffff',{r:.02}).box(.07,.3,.06,.16,.86,.15,'#ffffff',{r:.02}).ball(.035,-.13,.96,.23,'#ffd75e',{lod:1}).ball(.035,.13,.96,.23,'#ffd75e',{lod:1}),18);
    P.head = new Many(B().ball(.41,0,1.42,0,'#ffffff',{lod:2,sy:.96}).ball(.09,-.4,1.38,0,'#ffffff',{lod:1}).ball(.09,.4,1.38,0,'#ffffff',{lod:1}).ball(.065,0,1.36,.41,'#f6d9cf',{lod:1}),36);
    // Ojos con brillo y mofletes de los animales
    const ojo = (b,x,y,z,r,R='#1d1614') => { for (const s of [-1,1]) b.ball(r,s*x,y,z,R,{lod:1,sy:1.2}).ball(r*.36,s*x+r*.25,y+r*.5,z+r*.85,'#ffffff',{lod:3}); return b; }, rub = (b,x,y,z,r,c='#ff8f86') => { for (const s of [-1,1]) b.ball(r,s*x,y,z,c,{lod:1,sy:.65,sz:.5}); return b; };
    P.cejas = new Many(B().box(.13,.03,.035,-.155,1.565,.345,'#ffffff',{r:.012,rz:.12,rx:-.35}).box(.13,.03,.035,.155,1.565,.345,'#ffffff',{r:.012,rz:-.12,rx:-.35}),36,false);
    P.boca = new Many((() => { const b = B(); for (let i=-3;i<=3;i++) b.ball(.018,i*.021,1.258+i*i*.0042,.387-Math.abs(i)*.003,'#8a3a35',{lod:3}); return b; })(),36,false);
    P.cuello = new Many(B().cyl(.21,.17,.09,0,.99,.0,'#fff6e6',{n:14}).box(.05,.4,.02,0,.55,.2,'#fff6e6',{r:.008}).ball(.024,0,.86,.215,'#ffd75e',{lod:3}).ball(.024,0,.72,.215,'#ffd75e',{lod:3}).ball(.024,0,.58,.215,'#ffd75e',{lod:3}),36,false);
    P.panuelo = new Many(B().cyl(.24,.19,.1,0,.97,.01,'#ffc93c',{n:14}).ball(.075,0,.98,.235,'#ffc93c',{lod:1,sy:.8}).ball(.06,-.07,.9,.24,'#f0b429',{lod:1,sy:1.5,sz:.4,rz:-.3}).ball(.06,.07,.9,.24,'#f0b429',{lod:1,sy:1.5,sz:.4,rz:.3}),18,false);
    P.eyes = new Many((() => { const b = B(); for (const s of [-1,1]) b.ball(.078,s*.155,1.435,.352,'#2b1d18',{lod:1,sy:1.35,sz:.7}).ball(.05,s*.155,1.405,.392,'#7a4a2c',{lod:1,sy:1.1,sz:.5}).ball(.03,s*.155+.022,1.485,.408,'#ffffff',{lod:1}).ball(.014,s*.155-.026,1.4,.416,'#ffffff',{lod:3}).ball(.075,s*.265,1.3,.292,'#ff8f86',{lod:1,sz:.35,sy:.62}); return b; })(),36);
    P.lash = new Many(B().box(.05,.025,.03,-.215,1.5,.33,'#2b1d18',{r:.01,rz:.5}).box(.05,.025,.03,.215,1.5,.33,'#2b1d18',{r:.01,rz:-.5}),36);
    P.short = new Many(B().ball(.435,0,1.5,-.05,'#ffffff',{lod:2,sy:.86}).ball(.16,-.16,1.75,.2,'#ffffff',{sy:.7}).ball(.18,.08,1.78,.2,'#ffffff',{sy:.7}),36);
    P.long = new Many(B().ball(.445,0,1.5,-.06,'#ffffff',{lod:2,sy:.88}).ball(.2,.1,1.77,.17,'#ffffff',{sy:.55,sx:1.3}).ball(.15,-.36,1.2,-.04,'#ffffff',{sy:1.9}).ball(.15,.36,1.2,-.04,'#ffffff',{sy:1.9}).ball(.34,0,1.18,-.2,'#ffffff',{sy:1,sz:.6}),36);
    P.hat = new Many(B().cyl(.6,.55,.055,0,1.76,-.13,'#f2cf74',{n:22,rx:-.28}).cyl(.36,.3,.25,0,1.82,-.17,'#f7d984',{n:18,rx:-.28}).cyl(.37,.36,.08,0,1.84,-.13,'#e2574c',{n:18,rx:-.28}),18);
    // Herramientas: cuelgan del hombro, con la mano en y -.38
    P.sickle = new Many((() => { const b = B(); b.cyl(.035,.035,.3,0,-.46,.06,'#8a5a38',{n:6,rx:1.4}); for (let i=0;i<7;i++) { const a = -.4+i*.42; b.box(.05,.05,.17,Math.sin(a)*.27-.02,-.42,.62-Math.cos(a)*.27,'#dfe6ee',{ry:Math.PI/2-a,r:.01}); } return b; })(),18);
    P.hammer = new Many(B().cyl(.035,.035,.5,0,-.4,.2,'#c98b4b',{n:6,rx:1.57}).box(.16,.32,.17,0,-.56,.46,'#7c8696',{r:.04}),2);
    P.sack = new Many(B().ball(.27,0,.72,.52,'#e9d3a6',{sy:1.2,rx:.9}).cyl(.1,.16,.12,0,.6,.74,'#d8bd88',{n:10,rx:1.4}).box(.2,.2,.03,0,.86,.66,'#6dbb3c',{r:.05,rx:-.6}),18);
    P.fry = new Many(B().cyl(.03,.03,.34,0,-.4,.1,'#3b3f4a',{n:6,rx:1.57}).cyl(.24,.28,.08,0,-.42,.62,'#5a5f6e',{n:16}).cyl(.21,.21,.02,0,-.35,.62,'#ffd84a',{n:14}),2);
    P.leg = new Many(B().box(.21,.34,.22,0,-.32,0,'#ffffff',{r:.08}).box(.24,.15,.34,0,-.44,.05,'#5b3a29',{r:.07}),72);
    P.arm = new Many(B().box(.17,.34,.18,0,-.34,0,'#ffffff',{r:.08}),72);
    P.hand = new Many(B().ball(.105,0,-.38,0,'#ffffff',{lod:1}),72);
    P.pack = new Many(B().box(.56,.42,.34,0,.55,-.36,'#c98b4b',{r:.1,dark:.2}).box(.6,.09,.38,0,.92,-.36,'#e0a862',{r:.04}),18);
    // Gallinas
    P.hen = new Many(B().ball(.3,0,.42,0,'#ffffff',{sz:1.2,sy:.95,dark:.14}).ball(.15,0,.62,-.34,'#ffffff',{sy:1.5,rx:-.5}).ball(.17,-.26,.44,-.02,'#ececec',{sx:.4,sz:1.2}).ball(.17,.26,.44,-.02,'#ececec',{sx:.4,sz:1.2}),24);
    P.henHead = new Many(rub(ojo(B().ball(.19,0,.12,.06,'#ffffff',{sy:1.12}).ball(.06,0,.35,.12,'#e8463a',{lod:1,sx:.5,sy:1.2}).ball(.072,0,.36,.03,'#e8463a',{lod:1,sx:.5,sy:1.3}).ball(.055,0,.32,-.06,'#e8463a',{lod:1,sx:.5}).ball(.05,-.035,.0,.21,'#e8463a',{lod:1,sx:.6,sy:1.3}).ball(.05,.035,.0,.21,'#e8463a',{lod:1,sx:.6,sy:1.3}).ball(.07,0,.1,.27,'#ffb02e',{lod:1,sy:.6,sz:1.4}),.125,.18,.18,.045),.15,.08,.15,.045),24);
    P.henLeg = new Many(B().cyl(.025,.025,.2,0,-.2,0,'#f59d2a',{n:5}).box(.1,.03,.14,0,-.2,.03,'#f59d2a',{r:.01}),96,false);
    // Ovejas: la lana se infla sobre un cuerpo flaco
    P.fleece = new Many((() => { const b = B(); for (const [x,y,z,r] of [[0,.62,0,.44],[.24,.7,.2,.27],[-.24,.7,.2,.27],[.25,.68,-.22,.27],[-.25,.68,-.22,.27],[0,.92,.12,.26],[0,.9,-.2,.27],[.33,.5,0,.24],[-.33,.5,0,.24],[0,.6,-.42,.26],[0,.58,.36,.27]]) b.ball(r,x,y,z,'#ffffff',{lod:1,dark:.12}); return b; })(),12);
    P.sheepBody = new Many(B().ball(.3,0,.58,0,'#ffe9dc',{sz:1.45,dark:.1}).ball(.07,0,.66,-.44,'#ffe9dc',{lod:1}),12);
    P.sheepHead = new Many(rub(ojo(B().ball(.2,0,.06,.12,'#5b4a47',{sz:1.25}).ball(.13,0,.24,0,'#ffffff',{lod:1}).ball(.1,-.12,.2,-.02,'#ffffff',{lod:1}).ball(.1,.12,.2,-.02,'#ffffff',{lod:1}).ball(.08,.02,.28,.1,'#ffffff',{lod:1}).ball(.085,-.22,.1,.02,'#5b4a47',{lod:1,sx:1.6,sy:.6,rz:.3}).ball(.085,.22,.1,.02,'#5b4a47',{lod:1,sx:1.6,sy:.6,rz:-.3}).ball(.06,-.1,.11,.285,'#ffffff',{lod:1}).ball(.06,.1,.11,.285,'#ffffff',{lod:1}),.1,.115,.33,.04),.13,.02,.29,.035,'#c98a80'),12);
    P.sheepLeg = new Many(B().cyl(.05,.06,.36,0,-.34,0,'#5b4a47',{n:7}),48);
    // Cerdos, cabras y vacas
    P.pig = new Many(B().ball(.36,0,.5,0,'#ffb3b8',{sz:1.4,dark:.12}).ball(.05,.03,.62,-.5,'#ff98a2',{lod:1}).ball(.045,-.03,.68,-.53,'#ff98a2',{lod:1}),20);
    P.pigHead = new Many(rub(ojo(B().ball(.26,0,.05,.08,'#ffb3b8').cyl(.125,.125,.1,0,-.05,.33,'#ff8f9c',{n:16,rx:1.57}).ball(.03,-.05,0,.43,'#a84a58',{lod:1,sy:1.4}).ball(.03,.05,0,.43,'#a84a58',{lod:1,sy:1.4}).cyl(.1,.01,.22,-.17,.2,.04,'#ff98a2',{n:8,rz:.5,rx:.6}).cyl(.1,.01,.22,.17,.2,.04,'#ff98a2',{n:8,rz:-.5,rx:.6}),.125,.14,.27,.048),.19,.0,.24,.05,'#ff7f90'),20);
    P.pigLeg = new Many(B().cyl(.07,.08,.26,0,-.24,0,'#ff9ea8',{n:7}).cyl(.075,.075,.06,0,-.25,0,'#8a5a54',{n:7}),80);
    P.bow = new Many(B().ball(.09,-.1,0,0,'#3f9bbf',{lod:1,sy:.8}).ball(.09,.1,0,0,'#3f9bbf',{lod:1,sy:.8}).ball(.05,0,0,.03,'#ffd84a',{lod:1}),16);
    P.goat = new Many(B().ball(.29,0,.64,0,'#ffffff',{sz:1.5,dark:.12}).ball(.17,0,.82,.34,'#ffffff',{sy:1.5,rx:.5}).ball(.08,0,.82,-.44,'#ffffff',{lod:1,sy:1.4}).ball(.12,0,.42,-.16,'#ffc2c2',{lod:1}),12);
    P.goatHead = new Many(B().ball(.18,0,.05,.08,'#ffffff',{sz:1.35}).ball(.1,0,-.02,.28,'#f3ddcc',{lod:1}).cyl(.05,.012,.17,0,-.2,.22,'#fff8ec',{n:5,rx:3.14}).cyl(.045,.015,.28,-.08,.16,-.02,'#b7a48c',{n:6,rx:-.5}).cyl(.045,.015,.28,.08,.16,-.02,'#b7a48c',{n:6,rx:-.5}).ball(.07,-.21,.08,-.02,'#e8d2bd',{lod:1,sx:1.7,sy:.6}).ball(.07,.21,.08,-.02,'#e8d2bd',{lod:1,sx:1.7,sy:.6}).ball(.033,-.12,.11,.2,'#241a18',{lod:1}).ball(.033,.12,.11,.2,'#241a18',{lod:1}),12);
    P.goatLeg = new Many(B().cyl(.05,.055,.42,0,-.4,0,'#efe2d4',{n:7}).cyl(.058,.058,.07,0,-.42,0,'#5b4a47',{n:7}),48);
    P.cow = new Many(B().ball(.5,0,.92,0,'#fffaf4',{sz:1.5,dark:.1}).ball(.3,.26,1.08,-.25,'#3a322f',{sx:.75}).ball(.26,-.3,.98,.2,'#3a322f',{sx:.72}).ball(.22,-.12,1.27,-.4,'#3a322f',{sy:.6}).ball(.2,0,.5,-.3,'#ffb3b8').cyl(.03,.03,.55,0,.55,-.74,'#fffaf4',{n:5,rx:-.12}).ball(.08,0,.52,-.75,'#3a322f',{lod:1}),18);
    P.cowHead = new Many(rub(ojo(B().ball(.28,0,.06,.1,'#fffaf4',{sz:1.2}).ball(.18,-.13,.13,.08,'#3a322f').ball(.21,0,-.07,.33,'#ffb3b8',{sy:.75}).ball(.032,-.075,-.03,.52,'#a84a58',{lod:1}).ball(.032,.075,-.03,.52,'#a84a58',{lod:1}).cyl(.055,.018,.22,-.16,.26,.02,'#f2e3c0',{n:8,rz:.5}).cyl(.055,.018,.22,.16,.26,.02,'#f2e3c0',{n:8,rz:-.5}).ball(.1,0,.31,.12,'#fffaf4',{lod:1,sy:.9}).ball(.1,-.33,.12,.02,'#3a322f',{lod:1,sx:1.5,sy:.7}).ball(.1,.33,.12,.02,'#fffaf4',{lod:1,sx:1.5,sy:.7}).cyl(.065,.085,.12,0,-.36,.12,'#ffc93c',{n:12}),.155,.13,.33,.06),.21,-.02,.3,.05),18);
    P.cowLeg = new Many(B().cyl(.09,.1,.5,0,-.47,0,'#fffaf4',{n:8}).cyl(.105,.105,.1,0,-.5,0,'#5b4a47',{n:8}),72);
    P.pail = new Many(B().cyl(.15,.2,.28,0,0,.62,'#aeb8c4',{n:14}).cyl(.17,.17,.03,0,.25,.62,'#ffffff',{n:14}),18);
    P.pole = new Many(B().cyl(.035,.03,1.5,0,-.45,.55,'#b9793f',{n:6,rx:1.57}),18);
    P.smoker = new Many(B().cyl(.13,.15,.3,0,-.52,.2,'#aeb8c4',{n:12}).cyl(.15,.03,.14,0,-.22,.22,'#8f98a8',{n:12,rx:.4}).box(.16,.24,.12,0,-.5,.02,'#a5652f',{r:.04}),18);
    P.shears = new Many(B().box(.05,.05,.34,-.05,-.42,.24,'#dfe6ee',{ry:.25,r:.01}).box(.05,.05,.34,.05,-.42,.24,'#dfe6ee',{ry:-.25,r:.01}).ball(.07,-.06,-.4,.02,'#e2574c',{lod:1}).ball(.07,.06,-.4,.02,'#e2574c',{lod:1}),18);
    for (const k of ['sickle','hammer','fry','shears','smoker']) P[k].o.geometry.translate(0,.38,0).scale(1.5,1.5,1.5).translate(0,-.38,0); // más grandes, para que se vean en el móvil
    pz.piezas();
    // Señales
    const heart = new T.Shape(); heart.moveTo(0,-.28); heart.bezierCurveTo(-.5,.05,-.28,.4,0,.16); heart.bezierCurveTo(.28,.4,.5,.05,0,-.28); P.heart = new Many(B().add(new T.ExtrudeGeometry(heart,{depth:.1,bevelSize:.03,bevelThickness:.03,bevelSegments:1}),M4(),'#ff5c7a'),20,false);
    P.zzz = new Many(B().box(.3,.07,.05,0,.26,0,'#ffffff',{r:.02}).box(.3,.07,.05,0,0,0,'#ffffff',{r:.02}).box(.07,.34,.05,0,0,0,'#ffffff',{r:.02,rz:-.75}),8,false);
    P.bit = new Many(B().box(.12,.12,.03,0,0,0,'#ffffff',{r:.01}),90,false);
    P.arrow = new Many(B().cyl(0,.34,.42,0,0,0,'#ffb400',{n:16}).cyl(.13,.13,.36,0,.4,0,'#ffd24a',{n:12}),2,false);
    const ch = new T.Shape(); ch.moveTo(0,.34); ch.lineTo(.3,-.2); ch.lineTo(0,-.06); ch.lineTo(-.3,-.2); P.point = new Many(B().add(new T.ShapeGeometry(ch),xf(0,0,0,-Math.PI/2),'#ffb400'),40,false);
    P.ring = new Many(B().add(new T.RingGeometry(.86,1,36),xf(0,0,0,-Math.PI/2),'#ffffff'),20,false);
    P.disc = new Many(B().add(new T.CircleGeometry(1,32),xf(0,0,0,-Math.PI/2),'#ffffff'),20,false);
    P.wing = new Many(B().box(.15,.015,.17,0,0,0,'#ffffff',{r:.006}),8,false);
    P.puff = new Many(B().ball(.2,0,0,0,'#ffffff',{lod:1}),50,false);
  }

  // ---- La finca ----
  // Árboles de adorno: varias clases mezcladas, la que toque según su sitio, para que no parezcan copias
  function tree(b,x,z,s=1,k) { const g = k||pick(['#5fae3a','#6fbe44','#4f9d3c','#86c94a']), T = Math.floor(Math.abs(Math.sin(x*12.9+z*7.7)*1000))%10, u = (r,dx,y,dz,c,o={}) => pz.copa(b,r*s,x+dx*s,y*s,z+dz*s,c,{dark:.25,...o});
    if (T<3) { b.cyl(.2*s,.14*s,1.1*s,x,0,z,'#8a5a38',{n:7}); u(.95,0,1.75,0,g); u(.68,-.55,1.45,.25,g); u(.66,.55,1.5,.12,g); u(.6,.08,2.35,-.05,g,{dark:.1}); }
    else if (T<5) { b.cyl(.13*s,.1*s,1.3*s,x,0,z,'#f1ece0',{n:7}); for (let i=0;i<4;i++) b.box(.14*s,.045*s,.05*s,x+(i%2?.05:-.05)*s,(.2+i*.24)*s,z+.11*s,'#4a4440',{r:.01}); u(.62,0,1.65,0,'#a8cf4e'); u(.5,-.36,1.4,.18,'#9cc644'); u(.52,.3,2.1,0,'#b8db62',{dark:.15}); u(.36,-.08,2.6,0,'#c5e475',{dark:.05}); } // abedul
    else if (T<7) { b.cyl(.15*s,.11*s,.8*s,x,0,z,'#7c5a3c',{n:7}); u(.52,0,1.35,0,'#4c9a44',{sy:1.35}); u(.46,.03,2.15,0,'#58a84c',{sy:1.4}); u(.3,0,2.95,0,'#68b858',{sy:1.5,dark:.1}); } // chopo
    else if (T<9) { b.cyl(.2*s,.13*s,1*s,x,0,z,'#76503a',{n:7}); b.cyl(.09*s,.06*s,.6*s,x+.22*s,.75*s,z,'#76503a',{n:5,rz:-.75}); u(1.08,0,1.55,0,'#4f9640',{sy:.62,dark:.35}); u(.78,.1,2.08,.05,'#66ad48',{sy:.62}); u(.42,-.5,1.95,.25,'#7cc254',{sy:.7,dark:.1}); } // copa ancha
    else { b.cyl(.14*s,.09*s,1.1*s,x,0,z,'#5e4038',{n:7}); b.cyl(.07*s,.05*s,.6*s,x-.18*s,.7*s,z,'#5e4038',{n:5,rz:.7}); u(.72,0,1.7,0,'#ffc6dc',{dark:.2}); u(.52,-.5,1.45,.2,'#ffb5d0',{dark:.2}); u(.5,.5,1.55,.1,'#ffd3e4',{dark:.2}); u(.42,.05,2.2,0,'#ffe4ee',{dark:.05}); } // almendro
  }
  function pine(b,x,z,s=1) { if (Math.floor(Math.abs(Math.sin(x*5.3+z*9.1)*1000))%4===0) { b.cyl(.17*s,.12*s,1.9*s,x,0,z,'#a0623f',{n:7}); b.ball(1.05*s,x,2.15*s,z,'#3f8a4a',{lod:1,sy:.42,dark:.35}); b.ball(.72*s,x+.1*s,2.45*s,z,'#52a058',{lod:1,sy:.45,dark:.1}); return; } // pino piñonero
    b.cyl(.16*s,.13*s,.7*s,x,0,z,'#7c4f31',{n:6}); [['#3f8f4a',1,.5],['#4a9d52',.8,1.25],['#58ad5d',.56,1.95]].forEach(([c,r,y]) => b.cyl(r*s,.08*s,1.1*s,x,y*s,z,c,{n:9,dark:.2})); }
  function bush(b,x,z,s=1,f) { const g = pick(['#69b53f','#5aa63a']); pz.copa(b,.42*s,x,.28*s,z,g,{dark:.25}); pz.copa(b,.32*s,x+.36*s,.22*s,z+.08*s,g,{dark:.25}); if (f) for (let i=0;i<4;i++) b.ball(.07*s,x+(rnd()-.4)*.7*s,(.45+rnd()*.2)*s,z+.22*s,f,{lod:1}); }
  function flower(b,x,z,c) { b.cyl(.02,.02,.22,x,0,z,'#5fa83a',{n:4}); b.ball(.09,x,.26,z,c,{lod:1,sy:.6}); b.ball(.045,x,.3,z,'#ffd84a',{lod:1}); }
  function fence(b,x0,z0,x1,z1,c='#fffaf0') { if (Build.valla&&c!=='#d9a566') c = Build.valla; const l = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(l/1.15)), ry = -Math.atan2(z1-z0,x1-x0); for (let i=0;i<=n;i++) { const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n; b.box(.15,.82,.15,x,0,z,c,{r:.05,dark:.15}); } for (const y of [.28,.55]) b.box(l,.1,.07,(x0+x1)/2,y,(z0+z1)/2,c,{ry,r:.03}); }
  function rail(b,x,z,ry,w,c) { b.box(w,.06,.05,x,.4,z,c,{ry,r:.02}); }
  function windowAt(b,x,y,z,w=.7,h=.7) { b.box(w+.16,h+.16,.08,x,y-.08,z,'#ffffff',{r:.04}); b.box(w,h,.1,x,y,z,'#8fd6ee',{r:.03}); b.box(.06,h,.12,x,y,z,'#ffffff',{r:.02}); b.box(w,.06,.12,x,y+h/2,z,'#ffffff',{r:.02}); }

  function ground() {
    const b = new Build(), g = '#8fd050';
    b.add(new T.PlaneGeometry(150,120),xf(0,0,10,-Math.PI/2),g);
    for (let i=0;i<70;i++) b.disc((rnd()-.5)*70,(rnd()-.42)*60,1+rnd()*3.2,.006+i*.0002,pick(['#97d758','#88c94a','#9bdb5f']),.6+rnd()*.3);
    // Campos de alrededor
    [[-24,1,12,13,'#e8c65a','#dcb548'],[25,3,12,14,'#79bd43','#6cae3a'],[-24,18,13,12,'#a9d25a','#9bc64d'],[25,19,12,11,'#d9a864','#cc9a56']].forEach(([x,z,w,d,c,e]) => { b.flat(x,z,w,d,1.2,.03,c); for (let i=0;i<w-1.5;i+=1.3) b.flat(x-w/2+1.2+i,z,.5,d-1,.2,.04,e); });
    // Carretera y caminos
    b.flat(0,-12,150,3.5,.1,.03,'#f1dfb4'); b.flat(0,-12,150,2.9,.1,.04,'#8f98a8'); for (let x=-36;x<37;x+=2.4) b.flat(x,-12,1.1,.13,.05,.05,'#f7f3e6');
    const path = (x,z,w,d) => { b.flat(x,z,w+.35,d+.35,.9,.02,'#d9b06d'); }, top = (x,z,w,d) => b.flat(x,z,w,d,.8,.045,'#efd198');
    const L = [[.1,-.8,2.3,13],[1.2,-5.3,17,2.3],[-7.4,-4.7,8,1.7],[-.6,10,3.6,11],[-4.2,15,7.6,1.9],[8.3,-6,2.6,2.4]]; L.forEach(a => path(...a)); L.forEach(a => top(...a));
    b.flat(4.5,-8.6,7.4,3.4,.5,.05,'#e3c48c'); 
    for (let i=0;i<16;i++) b.disc(-1.2+rnd()*2.4,-6+rnd()*17,.08+rnd()*.1,.06,'#dcb674');
    // Matas de hierba y florecillas fuera de los caminos
    for (let i=0;i<150;i++) { const x = -14.4+rnd()*28.8, z = -9.4+rnd()*26; if (L.some(a => Math.abs(x-a[0])<a[2]/2+.4&&Math.abs(z-a[1])<a[3]/2+.4)||DATA.plots.some(o => x>o.x-1.4&&x<o.x+5.4&&z>o.z-1.4&&z<o.z+4.4)||(x>1.4&&z>-4.4&&z<16)||Math.hypot(x+11.8,z-8.5)<2.8||(x>.5&&z<-5)) continue; if (i%4) for (let k=0;k<3;k++) b.cyl(.04,0,.17+rnd()*.1,x+(k-1)*.08,0,z,pick(['#7fbf41','#74b53a']),{n:3,rz:(1-k)*.25}); else flower(b,x,z,pick(['#ffffff','#ffd84a','#ffb3c8'])); }
    // Estanque
    b.disc(-11.8,8.5,2.35,.03,'#e9d29a',.92); b.disc(-11.8,8.5,2,.05,'#58c1e0',.9); b.disc(-12.1,8.2,1.35,.055,'#74d0ea',.8); for (const [x,z] of [[-12.6,9],[-11,7.9],[-11.4,9.3]]) { b.cyl(.3,.3,.05,x,.06,z,'#5fb04a',{n:12}); } b.ball(.12,-11,.18,7.9,'#ff9ec0',{lod:1});
    for (let i=0;i<9;i++) { const a = i*.7; b.ball(.2+rnd()*.14,-11.8+Math.cos(a)*2.3,.08,8.5+Math.sin(a)*2.1,pick(['#c9c6c0','#b7b4b0']),{lod:1,sy:.7}); }
    farm.add(b.parts(false)); const d = new Build();
    // Cierre exterior
    // el cercado va en PART.valla, que cambia de color
    // Árboles
    const T1 = [[-17,-7],[-17.4,-1],[-16.8,7],[-17.4,13],[33.2,-7]]; T1.forEach(([x,z]) => tree(d,x,z,.85+rnd()*.5));
    for (let i=0;i<58;i++) { const x = (rnd()-.5)*68, z = -15.6-rnd()*20; rnd()<.5 ? pine(d,x,z,1+rnd()*.7) : tree(d,x,z,1+rnd()*.6); }
    for (let i=0;i<60;i++) { const x = (rnd()-.5)*28, z = -5+rnd()*21; if (free(x,z)) flower(d,x,z,pick(['#ff7fa5','#ffffff','#ffd84a','#b48cf2'])); }
    for (let i=0;i<150;i++) { const x = (rnd()-.5)*36, z = -9+rnd()*27; if (free(x,z)) for (let k=0;k<3;k++) d.cyl(.05,0,.2+rnd()*.12,x+(k-1)*.09,0,z,'#76b93c',{n:3,rz:(1-k)*.25}); }
    farm.add(d.parts());
  }
  const free = (x,z) => !(x>-2.6&&x<2&&z<17)&&!(z<-3.6)&&!(x>1.4&&x<13.6&&z>-4&&z<7.4)&&!(x>-14.2&&x<-3&&z>-3.4&&z<5.6)&&!(x>-9.4&&x<0&&z>6&&z<17)&&!(x<-9&&z>5.8&&z<11.4)&&!(x>2&&x<12&&z>9);

  // La casa por fuera, según su fase: ruina, remendada, reformada, con ala, con planta y señorial
  function casa(b) {
    const f = S.casa.f, C = k => Casa.P[k].c[S.casa.p[k]], x = -10.6, z = -7.7, w = f>1 ? C('pared') : f ? '#e8dcc6' : '#cfc3ae', r = f>1 ? C('techo') : '#a8604c', d = f>1 ? C('puerta') : '#8a6a4c', gold = '#ffc93c';
    const maceta = (X,Y,Z) => { b.box(1.15,.22,.3,X,Y,Z,'#a56b3f',{r:.05}); for (let i=0;i<4;i++) b.ball(.11,X-.42+i*.28,Y+.3,Z+.04,['#ff7fa5','#ffd84a','#ff7fa5','#ffffff'][i],{lod:1}); };
    const tablas = (X,Y,Z,n=3) => { for (let i=0;i<n;i++) b.box(1.15,.17,.07,X,Y+.02+i*.27,Z,['#a5794f','#8a6240','#b98a5a'][i%3],{r:.02,rz:[.12,-.16,.07][i%3]}); };
    const hiedra = (X,Z,n) => { for (let i=0;i<n;i++) b.ball(.17+rnd()*.12,X+(rnd()-.5)*.5,.3+i*.26,Z+rnd()*.1,['#5a8f3c','#6fa648','#4c7d34'][i%3],{lod:1,sz:.5}); };
    b.box(6.2,.3,2.9,x,0,z,f>3?'#b7ada0':'#c9b8a4',{r:.06}); const H = f>3 ? 4.5 : 2.5; b.box(5.8,H,2.5,x,.2,z,w,{r:.12,dark:.12});
    if (f>1) for (let i=0;i<9;i++) if (Math.abs(i-4)>0) b.ball(.27,x-2.6+i*.65,.3,z+1.24,PIEDRA[i%2],{lod:1,sy:.7,sz:.3});
    if (f) { b.roof(6.7,3.7,1.7,x,H+.05,z,r,{wall:w}); b.box(.6,1.3,.6,x+2,H+.7,z-.4,f>1?'#d98f6a':'#b98c74',{r:.05}); b.box(.75,.16,.75,x+2,H+1.95,z-.4,'#b9704f',{r:.04}); }
    else { // el tejado, hundido por el medio: dos trozos, las vigas al aire y el hueco oscuro
      b.box(5.2,.12,2.2,x,2.66,z,'#3a2f2b'); b.from([-2.05,0]); b.roof(2.5,3.7,1.7,x,2.55,z,r,{wall:w}); b.from([2.35,0]); b.roof(1.9,3.7,1.45,x,2.5,z,'#96543f',{wall:w}); b.from([0,0]);
      for (let i=0;i<3;i++) b.box(.13,.13,2.35,x-.5+i*.65,3.1-i*.12,z+.85,'#6b4a33',{r:.03,rx:.72,rz:i===1?.14:0}); b.box(2.9,.15,.15,x+.2,3.75,z,'#6b4a33',{r:.03,rz:-.13}); b.box(.6,.7,.6,x+2.2,3.2,z-.4,'#a47c68',{r:.05,rz:.12});
      for (let i=0;i<6;i++) b.box(.62,.1,.4,x-1.1+i*.42,2.78+(i%2)*.08,z+.3+rnd()*.7,'#96543f',{r:.03,ry:rnd()*2,rz:rnd()*.5});
    }
    if (f===1) [[-1.7,3.35,1.1,'#d9a566'],[-1.1,3.05,1.3,'#c98b4b'],[.1,3.3,1.12,'#e0b67c'],[.75,3.62,.75,'#c98b4b'],[1.35,3.1,1.25,'#d9a566']].forEach(([X,Y,Z,c],i) => b.box(.95,.12,.75,x+X,Y+.16,z+Z+.12,c,{r:.02,rx:.74,ry:i%2?.05:-.06}));
    // Puerta
    b.box(1.25,1.75,.14,x,.2,z+1.24,f>1?'#ffffff':'#8f7a62',{r:.05}); if (f) b.box(1,1.6,.16,x,.2,z+1.27,d,{r:.05}); else { b.box(1,1.6,.15,x,.2,z+1.25,'#3a2f2b',{r:.03}); b.box(.95,1.5,.09,x-.1,.2,z+1.42,'#7d5f45',{r:.03,rz:.09,ry:.35}); } b.ball(.07,x+.34,.95,z+(f?1.38:1.5),f?'#ffd84a':'#8f98a8',{lod:1}); b.box(1.7,.16,.8,x,0,z+1.6,'#d8c7b1',{r:.05});
    if (f>1&&f<5) b.box(1.9,.12,1,x,2.05,z+1.6,r,{rx:.25,r:.04});
    for (const s of [-1,1]) {
      const X = x+s*1.85; if (f>1) { windowAt(b,X,1,z+1.27,.85,.8); for (const q of [-1,1]) b.box(.22,.92,.08,X+q*.62,.94,z+1.29,d,{r:.03}); maceta(X,.68,z+1.4); }
      else { b.box(1,.95,.08,X,.93,z+1.24,'#8f7a62',{r:.03}); b.box(.84,.8,.1,X,1,z+1.24,f?'#8fd6ee':'#3a2f2b',{r:.02}); if (!f||s>0) tablas(X,1.02,z+1.33); }
    }
    if (!f) { // abandono: hiedra, grietas, hierbas y escombros
      hiedra(x-2.7,z+1.28,8); hiedra(x+2.55,z+1.28,5); hiedra(x-1,z+1.28,3); for (const [X,Y,q] of [[-1,1.75,.5],[-.86,1.5,-.6],[1.05,1.9,.7],[1.2,1.62,-.4],[2.75,2.1,.4]]) b.box(.05,.36,.06,x+X,Y,z+1.24,'#8f836f',{r:.01,rz:q});
      for (let i=0;i<13;i++) b.box(.2+rnd()*.25,.14+rnd()*.12,.2+rnd()*.2,x+(i%2?1:-1)*(1.15+rnd()*1.9),0,z+1.7+rnd()*.7,['#b9a48c','#96543f','#a39a8d'][i%3],{r:.04,ry:rnd()*3}); b.box(1.8,.12,.16,x+1.9,.12,z+2,'#6b4a33',{r:.03,ry:.4,rz:.08});
      for (let i=0;i<16;i++) b.box(.05,.3+rnd()*.3,.05,x-2.9+i*.39+(Math.abs(i-7.5)<1.6?3:0),0,z+1.5+rnd()*.5,['#7fae45','#97bf55'][i%2],{r:.01,rz:(rnd()-.5)*.6});
    }
    if (f===1) { b.box(.9,.5,.6,x+2.4,0,z+1.75,'#c98b4b',{r:.04}); for (let i=0;i<4;i++) b.box(1.7,.09,.2,x-2.1,.02+i*.1,z+1.8,['#e0b67c','#d9a566'][i%2],{r:.02,ry:i%2*.06}); for (const s of [-1,1]) b.box(.07,2.7,.07,x+.95+s*.2,0,z+1.62,'#c98b4b',{r:.02,rx:-.12}); for (let i=0;i<7;i++) b.box(.42,.05,.06,x+.95,.3+i*.34,z+1.78-i*.04,'#d9a566',{r:.01}); }
    if (f>2) { // ala del salón, a la izquierda, con su ventanal
      const X = x-4.1; b.box(2.7,.3,2.5,X,0,z,'#c9b8a4',{r:.06}); b.box(2.5,2,2.2,X,.2,z,w,{r:.1,dark:.12}); if (f<5) b.roof(3.1,3.1,1.25,X,2.05,z,r,{wall:w}); windowAt(b,X,.85,z+1.12,1.3,1.05); maceta(X,.52,z+1.26); }
    if (f>3) { // segunda planta con balcón
      for (const s of [-1,1]) { windowAt(b,x+s*1.95,2.95,z+1.27,.8,.85); for (const q of [-1,1]) b.box(.2,.95,.08,x+s*1.95+q*.58,2.9,z+1.29,d,{r:.03}); maceta(x+s*1.95,2.62,z+1.4); } b.box(5.9,.14,2.6,x,2.5,z,'#ffffff',{r:.04});
      b.box(1.1,1.5,.1,x,2.7,z+1.25,'#8fd6ee',{r:.04}); b.box(.06,1.5,.12,x,2.7,z+1.27,'#ffffff'); b.box(2,.14,.85,x,2.52,z+1.6,'#d8c7b1',{r:.04}); b.box(2,.08,.08,x,3.2,z+1.98,'#ffffff',{r:.02}); for (let i=0;i<9;i++) b.box(.05,.55,.05,x-.94+i*.235,2.64,z+1.98,'#ffffff',{r:.01}); }
    if (f>4) { // torre, porche con columnas, jardín y veleta
      const X = x-4.1; b.box(2.4,3.2,2.1,X,2,z,w,{r:.1,dark:.05}); windowAt(b,X,3.5,z+1.08,.9,1); maceta(X,3.16,z+1.2); b.box(2.7,.16,2.4,X,3,z,'#ffffff',{r:.04}); b.box(2.8,.2,2.5,X,5.15,z,'#ffffff',{r:.05}); b.cyl(1.75,.05,2.1,X,5.3,z,r,{n:4,ry:Math.PI/4}); b.cyl(.05,.05,.7,X,7.3,z,gold,{n:8}); b.ball(.14,X,7.45,z,gold,{lod:1}); b.box(.7,.4,.04,X+.38,7.55,z,'#e2574c',{r:.02});
      for (const s of [-1,1]) { b.cyl(.15,.13,2.15,x+s*1.15,.1,z+1.95,'#ffffff',{n:14}); b.box(.42,.14,.42,x+s*1.15,.05,z+1.95,'#ffffff',{r:.04}); b.box(.42,.14,.42,x+s*1.15,2.2,z+1.95,'#ffffff',{r:.04}); b.cyl(.28,.2,.4,x+s*1.9,0,z+2.05,'#e08a5a'); b.ball(.38,x+s*1.9,.75,z+2.05,'#5fae3a',{lod:1}); b.ball(.26,x+s*1.9,1.2,z+2.05,'#6dbb3c',{lod:1}); } b.box(2.75,.18,1.15,x,2.34,z+1.75,r,{r:.05});
      b.box(.05,.5,.05,x,H+1.7,z,gold); b.box(.6,.08,.08,x,H+2.1,z,gold,{r:.02}); b.ball(.12,x+.35,H+2.14,z,gold,{lod:1}); for (let i=0;i<8;i++) b.ball(.09,x-3+i*.86,H+.12,z+1.72,gold,{lod:1}); }
    if (f>1) for (let i=0;i<10+f*3;i++) { const X = x-2.9+((i*.77)%5.8); if (Math.abs(X-x)>1) flower(b,X,z+1.62+(i%3)*.16,['#ff7fa5','#ffd84a','#b48cf2','#ffffff'][i%4]); }
  }
  const gran = () => Decora.color(S,'w','granero')||'#d8493f';
  // El granero, con la pared y el tejado que se elijan
  function granero(g) {
    const X = -6.1, Z = 12.3, R = gran(); g.box(5,2.6,3.2,X,0,Z,R,{r:.06,dark:.18}); g.roof(5.8,3.9,1.9,X,2.5,Z,'#6e7887',{z:1,wall:R,in:.6});
    for (const s of [-1,1]) { g.box(.16,2.6,.1,X+s*2.44,0,Z+1.62,'#ffffff',{r:.03}); windowAt(g,X+s*1.75,1.05,Z+1.62,.6,.6); } g.box(5,.16,.1,X,2.45,Z+1.64,'#ffffff',{r:.03});
    g.box(2.1,2,.12,X,0,Z+1.63,'#ffffff',{r:.04}); g.box(1.8,1.84,.14,X,0,Z+1.66,'#7a2f2a',{r:.03}); for (const s of [-1,1]) { g.box(.9,1.84,.1,X+s*1.35,0,Z+1.78,'#e8645a',{r:.03,ry:s*.35}); } windowAt(g,X,2.95,Z+1.7,.55,.5);
  }
  function house() {
    const kn = new Build(); kn.box(1.05,.75,1,-6.5,0,-7.5,'#5db4d6',{r:.06,dark:.15}); kn.roof(1.4,1.35,.55,-6.5,.72,-7.5,'#e2574c',{z:1,wall:'#5db4d6',in:.35}); kn.cyl(.27,.27,.05,-6.5,.02,-6.98,'#3a2a22',{n:16,rx:0}); kn.box(.5,.5,.06,-6.5,.02,-6.99,'#3a2a22',{r:.2}); kn.cyl(.2,.24,.12,-5.75,0,-6.7,'#e2574c',{n:14}); kn.cyl(.16,.16,.02,-5.75,.11,-6.7,'#8a5a38',{n:12}); farm.add(kn.mesh());
    // Tablón de empleo, junto al granero
    const tb = new Build(), bx = POS.board.x, bz = POS.board.z-1; for (const s of [-1,1]) tb.box(.13,1.75,.13,bx+s*.62,0,bz,'#8a5a38'); tb.box(1.5,1,.1,bx,.75,bz,'#c98b4b',{r:.06}); tb.roof(1.8,.6,.3,bx,1.75,bz,'#3f9bbf',{wall:'#c98b4b'}); [[-.42,'#ffffff','#e2574c'],[.02,'#ffe27a','#58b947'],[.44,'#ffffff','#3f9bbf']].forEach(([x,c,k],i) => { tb.box(.36,.5,.03,bx+x,1-(i%2)*.05,bz+.07,c,{r:.01,rz:.06-i*.06}); tb.ball(.08,bx+x,1.32-(i%2)*.05,bz+.1,'#f7c9a3',{lod:1,sz:.4}); tb.box(.2,.12,.03,bx+x,1.1-(i%2)*.05,bz+.1,k,{r:.03}); }); farm.add(tb.mesh());
    // Molino, fuera de la finca
    const m = new Build(); m.cyl(1.1,.75,4.2,-18.6,0,3.4,'#fff6e6',{n:14,dark:.15}); m.cyl(1,0,1.1,-18.6,4.2,3.4,'#e2574c',{n:14}); m.box(.7,1.2,.2,-18.6,0,4.45,'#8a5a38',{r:.04}); farm.add(m.mesh());
    const v = new Build(); for (let i=0;i<4;i++) { const a = i*Math.PI/2; v.box(.12,2.3,.08,-Math.sin(a)*1.15,Math.cos(a)*1.15-1.15,0,'#8a5a38',{rz:a,r:.02}); v.box(.62,1.6,.05,-Math.sin(a)*1.45+Math.cos(a)*.3,Math.cos(a)*1.45-.8+Math.sin(a)*.3,.02,'#ffffff',{rz:a,r:.02}); } sails = v.mesh(); sails.position.set(-18.6,3.9,4.5); farm.add(sails);
    // Cajas de los pedidos y tablón
    const o = new Build(); o.box(.14,1.5,.14,-4.7,0,-8.5,'#8a5a38'); o.box(.14,1.5,.14,-1.3,0,-8.5,'#8a5a38'); o.box(4,1,.12,-3,1,-8.5,'#c98b4b',{r:.06}); o.box(3.7,.74,.13,-3,1.13,-8.47,'#f4dfb4',{r:.04}); [[-4.2,'#ffffff',.1],[-3.3,'#ffe27a',-.12],[-2.4,'#ffffff',.06],[-1.65,'#ffc2d2',-.08]].forEach(([x,c,r]) => { o.box(.55,.5,.03,x,1.25,-8.38,c,{r:.01,rz:r}); o.ball(.045,x,1.68,-8.35,'#e2574c',{lod:1}); });
    POS.crates.forEach(p => { const x = p.x, z = p.z-.95; o.box(1.3,.12,.95,x,.1,z,'#b9793f',{r:.03}); for (const s of [-1,1]) { o.box(1.3,.5,.1,x,.12,z+s*.45,'#d99a55',{r:.04}); o.box(.1,.5,.95,x+s*.62,.12,z,'#cf8f4c',{r:.04}); } }); farm.add(o.mesh());
  }
  // Árboles y arbustos de dentro de la finca: solo donde no estorban a lo que se ha colocado. Y el cierre del lado este, según el terreno comprado
  function decor(d) {
    if (Sim.got(S,'telar')||FABS.some(k => S.fab[k].on)) { const x = 10.4, z = -5.95; for (const t of [-1,1]) d.box(.1,1.15,.1,x+t*.5,0,z,'#8a5a38',{r:.03}); d.box(1.35,.62,.1,x,.72,z,'#c98b4b',{r:.06}); d.box(1.18,.46,.11,x,.8,z+.01,'#fff6e6',{r:.04}); d.cyl(.15,.15,.06,x-.25,1,z+.08,'#ffc93c',{n:9,rx:Math.PI/2}); d.cyl(.11,.11,.06,x+.05,1.08,z+.08,'#ff8f6b',{n:8,rx:Math.PI/2}); d.box(.3,.2,.05,x+.35,.92,z+.07,'#e2574c',{r:.03}); }
    const clear = (x,z,g) => !Place.list(S).some(k => { const r = Place.rect(S.map,k); return x>r.x0-g&&x<r.x1+g&&z>r.z0-g&&z<r.z1+g||Place.pts(S.map,k).some(p => Math.hypot(p.x-x,p.z-z)<.9); })&&!S.trees.some(t => Math.hypot(t.x-x,t.z-z)<1.7), F = '#f7efdc', X = 29.7;
    for (const [x,z,s] of [[13.2,9,1.1],[-13,14.5,1],[-11,12.6,1.2],[13.9,2.8,.95],...(S.sur?[[-13.4,18,.9],[13.4,18.5,.9],[13.5,25.7,.9],[-13.3,26.4,.9],[-13.2,33.8,.9],[13.3,34.3,.9]]:[])]) if (clear(x,z,.5)) tree(d,x,z,s,['#5fae3a','#6fbe44','#86c94a'][Math.abs(x*7|0)%3]);
    for (const [x,z,f] of [[13.6,7.8,'#ff7fa5'],[-3,6.6,'#ffd84a'],[-8.6,8.2,'#ff7fa5'],[2.6,8.3,'#ffffff'],[-3,-4]]) if (clear(x,z,.4)&&!Sim.enCamino(S,{x,z})) bush(d,x,z,1,f);
    if (S.dehesa) for (const [x,z] of [[-13.4,49.5],[-13.2,55],[12.2,47],[11.4,54.6],[13.6,50.6]]) if (clear(x,z,.8)) oak(d,x,z);
    // Aparcamiento de la furgoneta: la valla se abre y hay un camino de grava
    const van = S.este&&(S.dehesa||S.furgo&&S.furgo.n>0); fence(d,14.9,-9.8,14.9,van?-6.9:-4.9,F); if (van) { d.flat(17,-6.6,4.6,4.4,.4,.056,'#c9b79a'); d.flat(23.4,-8.3,13.4,2.3,.3,.054,'#c9b79a'); for (let i=0;i<14;i++) d.ball(.07+(i%3)*.025,15.2+(i*3.7)%14,.06,-7.4-(i%4)*.55,['#b7b4b0','#dccfb8'][i%2],{lod:1,sy:.5}); d.box(.1,1.2,.1,18.4,0,-5.3,'#8a5a38'); d.box(.9,.5,.08,18.4,.95,-5.26,'#fff6e6',{r:.08}); d.box(.5,.22,.05,18.32,1.1,-5.2,'#58b947',{r:.04}); d.box(.18,.15,.05,18.67,1.08,-5.2,'#e2574c',{r:.03}); }
    const L = [['este',-4.9,16.7,1],['este2',16.7,35.7,S.sur],['este3',35.7,57.4,S.dehesa]]; L.forEach(([k,z0,z1,on],i) => { if (!on) return; if (!S[k]) { fence(d,14.9,z0,14.9,z1,F); return; } d.flat(22.3,(z0+z1)/2,15.4,z1-z0+(i?.4:0),.3,.05+i*.0004,'#93d354'); fence(d,X,z0,X,z1,F); if (!i) fence(d,van?18.8:14.9,z0,X,z0,F); if (!L[i+1]||!L[i+1][3]||!S[L[i+1][0]]) fence(d,14.9,z1,X,z1,F); });
    if (!S.este) for (const [x,z,s] of [[17,0,1.1],[17.6,7,.95],[16.9,14,1.2]]) tree(d,x,z,s,'#6fbe44'); else for (const [x,z] of [[31.6,1],[32.4,8],[31.4,14]]) tree(d,x,z,1.1,'#6fbe44');
    // Vivero: un carrito con arbolitos junto a la casa
    if (S.trees.length||Sim.pads(S).some(p => /^tree/.test(p.id))) { const x = -8.2, z = -5.75; d.box(1.7,.12,.7,x,.42,z,'#c98b4b',{r:.03}); for (const s of [-1,1]) { d.box(1.7,.3,.08,x,.5,z+s*.33,'#d99a55',{r:.03}); d.cyl(.2,.2,.08,x+s*.55,.02,z+.42,'#8a5a38',{n:14,rx:1.57}); } for (let i=0;i<3;i++) { const a = x-.55+i*.55; d.cyl(.12,.16,.24,a,.54,z,'#e08a5a',{n:10}); d.cyl(.03,.02,.3,a,.76,z,'#8a5a38',{n:5}); d.ball(.22,a,1.12,z,['#6fbe44','#4f9d3c','#8ac94e'][i],{lod:1}); for (const s of [-1,1]) d.ball(.055,a+s*.12,1.08,z+.17,['#e2402f','#ff9a1f','#ffe23d'][i],{lod:1}); } }
    if (Sim.pads(S).some(p => /^este/.test(p.id))) { d.box(.14,1.3,.14,14.35,0,-4.75,'#8a5a38'); d.box(1.5,.8,.1,14.2,.9,-4.72,'#ffc93c',{r:.08}); d.box(.8,.12,.06,14.05,1.24,-4.64,'#43301f',{r:.03}); d.box(.12,.36,.06,14.5,1.1,-4.64,'#43301f',{r:.03,rz:.75}); d.box(.12,.36,.06,14.5,1.22,-4.64,'#43301f',{r:.03,rz:-.75}); }
  }
  const lampOk = (x,z) => !Place.list(S).some(k => { const r = Place.rect(S.map,k); return x>r.x0-.15&&x<r.x1+.15&&z>r.z0-.15&&z<r.z1+.15; });
  // Prado de las ovejas: con cartel antes de comprarlo, con comedero y cobertizo después
  function meadow(d) {
    d.flat(7,12.5,9.2,5.8,.6,.03,'#a5da66'); const F = PEN, c = S.pen ? '#fffaf0' : '#d9a566'; fence(d,F.x0,F.z0,F.x1,F.z0,c); fence(d,F.x0,F.z1,F.x1,F.z1,c); fence(d,F.x1,F.z0,F.x1,F.z1,c);
    if (!S.pen) { fence(d,F.x0,F.z0,F.x0,F.z1,c);
    d.box(.16,1.5,.16,6.1,0,11,'#a56b3f'); d.box(.16,1.5,.16,7.9,0,11,'#a56b3f'); d.box(2.5,.95,.12,7,.85,11.08,'#fff3d6',{r:.08}); // cartel con una oveja
    d.ball(.27,6.95,1.34,11.18,'#ffffff',{sz:.3}); d.ball(.2,6.7,1.38,11.18,'#ffffff',{sz:.3}); d.ball(.2,7.2,1.36,11.18,'#ffffff',{sz:.3}); d.ball(.14,7.42,1.42,11.22,'#5a4a44',{sz:.3}); d.box(.06,.16,.04,6.82,1,11.18,'#5a4a44',{r:.01}); d.box(.06,.16,.04,7.12,1,11.18,'#5a4a44',{r:.01});
    for (let i=0;i<4;i++) d.box(1.2,.9,.9,3.7+i%2*1.3,i>1?.9:0,14.2+(i>1?.0:0),'#edc85f',{r:.16});
      for (let i=0;i<34;i++) { const x = 3+rnd()*8, z = 10+rnd()*5; d.cyl(.09,0,.32,x,0,z,'#7fbf41',{n:4}); } return; }
    fence(d,F.x0,F.z0,F.x0,F.gz0,c); fence(d,F.x0,F.gz1,F.x0,F.z1,c); for (const z of [F.gz0,F.gz1]) { d.box(.22,1.15,.22,F.x0,0,z,'#ffffff',{r:.06}); d.ball(.15,F.x0,1.22,z,'#3f9bbf',{lod:1}); }
    d.box(.62,.16,2,3.3,.2,11,'#a56b3f',{r:.04}); for (const s of [-1,1]) { d.box(.1,.36,2,3.3+s*.31,.2,11,'#c98b4b',{r:.04}); d.box(.62,.36,.1,3.3,.2,11+s,'#c98b4b',{r:.04}); }
    comfort(d,'sheep',F.x0,F.x1,F.z0,F.z1); 
    for (let i=0;i<22;i++) { const x = 4.4+rnd()*6.8, z = 11.6+rnd()*3.5; for (let k=0;k<3;k++) d.cyl(.04,0,.2,x+(k-1)*.08,0,z,'#7fbf41',{n:3,rz:(1-k)*.25}); if (i%3===0) flower(d,x+.3,z,'#ffffff'); }
  }
  // Hábitat mejorado: balas de paja y flores en el nivel 1; banderines en el 2
// Lo que se nota de las mejoras propias. ritmo: una flor más por nivel, paja, banderines y farolillos
  function comfort(d,h,x0,x1,z0,z1) {
    const n = S.own[h].ritmo, w = x1-x0, C = ['#e2574c','#ffc93c','#3f9bbf','#58b947']; for (let i=0;i<n*2;i++) flower(d,x0+1+i*(w-2)/15,z0+.35,['#ff7fa5','#ffd84a','#b48cf2'][i%3]); if (n>1) for (let i=0;i<Math.min(4,n);i++) d.box(.8,.5,.6,x1-1-i*.9,0,z1-.55,'#edc85f',{r:.12});
    if (n>3) { d.box(w-.6,.03,.03,(x0+x1)/2,1.14,z0,'#fffaf0',{r:.01}); for (let i=0;i<14;i++) d.box(.24,.26,.03,x0+.5+i*(w-1)/13,.9+Math.sin(i/13*Math.PI*3)*.06,z0,C[i%4],{r:.02}); } if (n>6) for (let i=0;i<8;i++) d.ball(.13,x0+.6+i*(w-1.2)/7,1.34,z0,'#ffe9a3',{lod:1,sy:1.2});
  }
  // Tablón del recinto: una chapa dorada y otra azul por cada nivel de las otras dos mejoras
  function plaque(d,h,x,z) {
    // Medallas de maestría junto al cartel: una a nivel 3 y otra a nivel 7
    { const l = Sim.mast(S,h); for (let i=0;i<2;i++) if (l>=DATA.donAt[i]) { const px = x+(i?.98:-.98); d.cyl(.05,.05,.95,px,0,z,'#8a5a38',{n:6}); d.cyl(.24,.24,.07,px,1.02,z,i?'#ffc21f':'#d9dfe6',{n:16,rx:1.57}); d.cyl(.13,.13,.09,px,1.02,z,i?'#fff0a8':'#ffffff',{n:12,rx:1.57}); for (const s of [-1,1]) d.box(.1,.26,.04,px+s*.08,.68,z,i?'#e2574c':'#3f7fc4',{rz:s*.25,r:.01}); } } const [a,b] = DATA.own[h].up, L = [[S.own[h][a.id],'#ffc21f'],[S.own[h][b.id],'#3f9bbf']]; if (!L[0][0]&&!L[1][0]) return; for (const s of [-1,1]) d.box(.1,1.5,.1,x+s*.5,0,z,'#8a5a38',{r:.02}); d.box(1.3,.86,.1,x,.78,z,'#fff3dd',{r:.06}); d.box(1.44,.1,.24,x,1.64,z,'#a56b3f',{r:.03}); L.forEach(([n,c],r) => { for (let i=0;i<n;i++) d.ball(.075,x-.48+(i%4)*.32,1.5-r*.36-(i>>2)*.17,z+.07,c,{lod:1,sz:.5}); }); }
  // Tierras del sur: bosque hasta que se compran
  let backTrees = null;
  function back(d) { backTrees ||= Array.from({length:46},() => [(rnd()-.5)*60,rnd()*10,1+rnd()*.5,rnd()<.4]); for (const [x,z,s,p] of backTrees) p ? pine(d,x,z+(S.dehesa?60:38),s) : tree(d,x,z+(S.dehesa?60:38),s,'#5fae3a'); }
  // Encina: copa ancha y baja, más oscura que el resto de árboles
  function oak(d,x,z) { d.cyl(.26,.16,.95,x,0,z,'#7a5a40',{n:7}); d.ball(.95,x,1.65,z,'#4f7f3a',{lod:1,sy:.68,dark:.3}); for (const [a,b,r] of [[-.7,.1,.62],[.68,.2,.6],[.1,-.5,.66],[-.05,.55,.55]]) d.ball(r,x+a,1.5,z+b,'#5a8c40',{lod:1,sy:.72,dark:.3}); }
  // Mostrador gourmet, al lado de la tiendita
  function gourmet(s) {
    if (!S.gourmet) { fence(s,8.6,-9.8,14.9,-9.8,'#f7efdc'); tree(s,13,-8,1.05,'#6fbe44'); bush(s,11,-8.8,1,'#ff7fa5'); return; } const x = 12.3, w = 4.3, z = POS.counter.z, G = '#5b3f8c', Y = '#ffd24a';
    s.flat(12,-6.3,5,2.2,.8,.046,'#efd198'); floor(s,x,w+1); counter(s,x,w,G,'#7657ad',Y); awning(s,x,w+.5,G,'#fff3d6',9); if (shelf(S,'buey').two) { s.box(w+.05,.5,.4,x,.88,z-.24,'#5b3f8c',{r:.04}); s.box(w+.16,.06,.5,x,1.35,z-.24,'#f0c98c',{r:.03}); }
    for (const g of Sim.KINDS.filter(g => DATA.goods[g].gour&&(!DATA.goods[g].fab||Sim.sells(S,g)))) { const h = shelf(S,g); tray(s,g,h.x,h.up?1.405:.9,z+(h.two?h.up?-.24:.24:0),h.w-.06,h.two?h.up?.44:.46:.86); }
    // Ampliaciones: alfombra, farolillos y vitrina; y a lo grande, columnas doradas, banderas y corona
    if (S.gourmet>1) { s.flat(x,-6.3,4.2,1.5,.12,.05,'#7657ad'); s.flat(x,-6.3,3.8,1.15,.1,.054,'#8e6cc9'); for (let i=0;i<7;i++) { const u = i/6*2-1, lx = x+u*(w/2+.1), ly = 2.38-.2*(1-u*u); s.cyl(.008,.008,.12,lx,ly,-9.12,'#5b4a3f',{n:4}); s.ball(.085,lx,ly-.05,-9.12,i%2?Y:'#ffffff',{lod:1}); } for (const t of [-1,1]) { s.cyl(.05,.07,1.5,x+t*(w/2+.32),0,-7.35,'#5b4a3f',{n:8}); s.ball(.15,x+t*(w/2+.32),1.6,-7.35,'#fff0a8',{lod:1}); s.cyl(.17,.05,.1,x+t*(w/2+.32),1.72,-7.35,Y,{n:10}); } }
    if (S.gourmet>2) { for (const t of [-1,1]) { const px = x+t*(w/2-.12); s.cyl(.13,.15,2.5,px,.84,-9.3,'#fff6e6',{n:12}); s.cyl(.2,.16,.14,px,3.3,-9.3,Y,{n:12}); s.cyl(.17,.2,.14,px,.84,-9.3,Y,{n:12}); s.cyl(.03,.03,1.5,px,3.36,-10.42,Y,{n:6}); s.box(.62,.36,.04,px+.33,4.42,-10.42,'#5b3f8c',{r:.02}); s.ball(.07,px,4.9,-10.42,Y,{lod:1}); } s.box(1.1,.16,.2,x,3.5,-9.12,Y,{r:.03}); for (let i=0;i<5;i++) { s.cyl(.02,.1,.3,x-.44+i*.22,3.64,-9.12,Y,{n:6}); s.ball(.06,x-.44+i*.22,3.96+(i===2?.04:0),-9.12,i%2?'#e2574c':'#8fd6ee',{lod:1}); } }
    s.box(2,.94,.16,x,2.62,-9.12,Y,{r:.2}); s.box(1.76,.7,.18,x,2.74,-9.1,'#fff6e6',{r:.16}); s.ball(.17,x,3.09,-8.98,Y,{sz:.4}); for (let j=0;j<5;j++) { const a = j*1.257; s.ball(.09,x+Math.sin(a)*.18,3.09+Math.cos(a)*.18,-8.98,Y,{lod:1,sz:.4}); } for (const t of [-1,1]) pot(s,x+t*(w/2+.45),-7.75,'#fff6e6',2);
  }
  // Piezas de las dos tiendas: suelo de tablas, mostrador con mantel, toldo de rayas, bandejas y macetas
  function floor(s,x,w) { for (let i=0;i<6;i++) s.box(w,.05,.44,x,.012,-9.72+i*.46,['#d9a566','#cf9858'][i%2],{r:.02}); }
  function counter(s,x,w,c,wood,trim) { const z = POS.counter.z, n = Math.round(w/.42); s.box(w,.8,.7,x,0,z,'#a56b3f',{r:.05,dark:.2}); for (let i=0;i<n;i++) s.box(w/n-.03,.62,.06,x-w/2+w/n*(i+.5),.06,z+.355,wood,{r:.02,dark:.12}); s.box(w+.24,.1,1,x,.79,z,'#f0c98c',{r:.04}); s.box(w+.1,.05,.97,x,.845,z+.02,'#fff8ea',{r:.02}); const m = Math.round(w/.46), q = w/m; for (let i=0;i<m;i++) { const k = i%2?'#fff8ea':c, bx = x-w/2+q*(i+.5); s.box(q-.005,.2,.05,bx,.68,z+.5,k,{r:.01}); s.ball(q/2-.01,bx,.69,z+.5,k,{lod:1,sy:.62,sz:.1}); } if (trim) s.box(w+.26,.045,.05,x,.85,z+.52,trim,{r:.02}); }
  function awning(s,x,w,c,c2,n) { const q = w/n, z = -9.85, a = .55; for (const t of [-1,1]) { const px = x+t*(w/2-.12); s.cyl(.09,.09,3.3,px,0,-10.35,'#fff6e6',{n:8}); s.cyl(.17,.12,.3,px,0,-10.35,'#a56b3f',{n:8}); s.box(.09,.09,.95,px,2.52,-9.95,'#fff6e6',{rx:-.7,r:.02}); } for (let i=0;i<n;i++) { const k = i%2?c2:c, bx = x-w/2+q*(i+.5); s.box(q+.004,.09,1.35,bx,3.02,z,k,{rx:a,r:.02}); s.box(q+.004,.2,.05,bx,2.56,z+.6,k,{r:.01}); s.ball(q/2,bx,2.57,z+.6,k,{lod:1,sy:.6,sz:.12}); } s.box(w+.1,.14,.16,x,3.36,-10.42,'#a56b3f',{r:.05}); }
  function tray(s,g,x,y,z,w,d) { const f = DATA.goods[g].fruit ? '#6dbb3c' : ['egg','qegg','honey'].includes(g) ? '#f3d98b' : ['milk','gmilk','perdiz','pavo','buey','meat'].includes(g) ? '#d7effa' : g==='wool' ? '#ffd9e4' : '#e9bd80', c = DATA.goods[g].gour ? '#ffd24a' : '#b9773f'; s.box(w,.022,d,x,y-.01,z,f,{r:.01}); for (const t of [-1,1]) { s.box(.045,.13,d,x+t*(w/2-.02),y-.01,z,c,{r:.015}); s.box(w,t>0?.09:.15,.045,x,y-.01,z+t*(d/2-.02),c,{r:.015}); } }
  function pot(s,x,z,c,n) { s.cyl(.24,.31,.42,x,0,z,'#d9764a',{n:12,dark:.2}); s.cyl(.34,.34,.08,x,.38,z,'#e98a5c',{n:12}); s.ball(.34,x,.66,z,'#5fae3a',{lod:1,sy:.8}); for (let i=0;i<5+n;i++) { const a = i*2.4, r = .1+i*.025; s.ball(.085,x+Math.sin(a)*r,.8+(i%3)*.06,z+Math.cos(a)*r+.08,i%3?c:'#ffffff',{lod:1}); } }
  // ---- Reformas: cada edificio pasa de paja a madera, de madera a piedra y, al final, a lo grande ----
  const PAJA = '#e0b95a', PIEDRA = ['#b9afa2','#a79c8f'];
  function techo(d,w,dp,h,x,y,z,t,c,wall='#fff6e6',o={}) {
    d.roof(w,dp,h,x,y,z,t?c:PAJA,{wall:t?wall:'#c98b4b'}); const f = z+dp/2;
    if (!t) { const n = Math.round(w/.2); for (let i=0;i<n;i++) d.box(.15,.2+(i%3)*.04,.05,x-w/2+w/n*(i+.5),y-.2-(i%2)*.04,f+.03,i%2?'#cfa646':'#edcb74',{r:.02,rz:(i%3-1)*.12}); for (const u of [.3,.7]) for (const q of [-1,1]) d.box(w+.06,.06,.06,x,y+h*u+.08,z+q*dp/2*(1-u),'#a56b3f',{r:.02}); return; }
    if (t>1) { const cx = x+(o.cu||0); d.box(.52,.36,.52,cx,y+h-.12,z,'#fffaf0',{r:.03}); for (const s of [-1,1]) d.box(.14,.2,.03,cx+s*.11,y+h-.04,z+.26,'#5b3a29',{r:.01}); d.roof(.8,.8,.32,cx,y+h+.22,z,c,{wall:'#fffaf0',in:.2});
      if (t>2) { d.cyl(.025,.025,.5,cx,y+h+.5,z,'#ffc93c',{n:6}); d.ball(.08,cx,y+h+.72,z,'#ffd24a',{lod:1}); d.box(.46,.06,.04,cx,y+h+.86,z,'#ffc93c',{r:.01}); d.box(.16,.18,.04,cx+.2,y+h+.8,z,'#ffc93c',{r:.02}); } }
    if (t>2) for (let i=0,n=Math.round(w/.34);i<n;i++) d.box(.2,.2,.03,x-w/2+w/n*(i+.5),y-.3-Math.sin((i+.5)/n*Math.PI*2)**2*.08,f+.06,['#e2574c','#ffc93c','#3f9bbf','#58b947'][i%4],{r:.02,rz:.78});
  }
  const piedras = (d,x0,x1,z,y=0,n=2) => { const w = .46, k = Math.max(2,Math.round((x1-x0)/w)); for (let r=0;r<n;r++) for (let i=0;i<k;i++) d.ball(.27,x0+(x1-x0)/k*(i+.5+(r%2?.18:-.1)),y+.13+r*.24,z,PIEDRA[(i+r)%2],{lod:1,sy:.56,sz:.5,sx:1.02}); };
  const EMB = {sheep:['#ffffff','#5b4a44'],pig:['#ffb3b8','#ff8f9c'],goat:['#ffffff','#e8d2bd'],cow:['#fffaf4','#3a322f'],quail:['#b98a55','#ffc93c'],iber:['#6b5150','#57403f'],perdiz:['#9aa3ad','#e2392f'],pavo:['#7fb8d6','#8a5433'],ox:['#b3743f','#f2e3c0']};
  // Establo abierto por delante: los animales entran y salen, y crece con las mejoras del recinto
  function establo(d,h,x,z,t,c) {
    const w = [2.7,3.1,3.3,3.5][t], y = [1.35,1.42,1.5,1.55][t], b = z-.68, f = z+.72, P = ['#8a5a38','#a56b3f','#fffaf0','#fffaf0'][t], r = t>1;
    d.flat(x,z+.1,w+.1,1.9,.25,.037,'#e6c873'); for (let i=0;i<9;i++) d.box(.3,.025,.04,x-w/2+.3+(i*.83)%(w-.5),.04,z-.4+(i*.37)%1.1,'#f4dc94',{ry:i,r:.005});
    if (!t) for (let i=0;i<7;i++) d.box(w/7-.05,1+(i%3)*.07,.08,x-w/2+w/7*(i+.5),0,b,['#b9773f','#a86a36'][i%2],{r:.03}); else { d.box(w,y,.12,x,0,b,r?'#fff3dd':'#c98b4b',{r:.03,dark:.12}); d.box(w+.02,.14,.14,x,y-.3,b,c,{r:.02}); if (r) { piedras(d,x-w/2,x+w/2,b+.08); for (const s of [-1,1]) windowAt(d,x+s*w*.27,.78,b+.07,.42,.36); } else for (let i=0;i<6;i++) d.box(.04,y-.35,.13,x-w/2+w/6*(i+.5),.02,b+.005,'#b0713a',{r:.01}); }
    for (const s of [-1,1]) { d.box(.16,y,.16,x+s*w/2,0,f,P,{r:.03}); d.box(.16,y,.16,x+s*w/2,0,b,P,{r:.03}); if (t) d.box(.1,r?.72:.5,1.3,x+s*w/2,0,z,r?'#fff3dd':'#c98b4b',{r:.03,dark:.1}); if (r) { d.box(.34,.46,.34,x+s*w/2,0,f,PIEDRA[0],{r:.08}); d.box(.22,.28,1.3,x+s*w/2,0,z,PIEDRA[1],{r:.08}); d.cyl(.09,.11,.2,x+s*(w/2-.3),y-.42,f+.02,'#ffe07a',{n:8}); d.cyl(.13,.05,.08,x+s*(w/2-.3),y-.22,f+.02,'#5b3a29',{n:8}); } if (t>2) d.ball(.1,x+s*w/2,y-.03,f+.1,'#ffd24a',{lod:1}); }
    techo(d,w+.55,1.95,[.5,.55,.62,.7][t],x,y,z,t,c,r?'#fff3dd':'#d9a566',{cu:t>2?-w*.3:0});
    if (t>2) { d.box(.95,.7,.7,x+.35,y+.12,z+.5,'#fff3dd',{r:.04}); d.roof(1.2,1,.4,x+.35,y+.8,z+.45,c,{z:1,wall:'#fff3dd',in:.25}); d.box(.44,.46,.05,x+.35,y+.24,z+.86,'#5b3a29',{r:.04}); d.box(.36,.2,.06,x+.35,y+.24,z+.87,'#edc85f',{r:.05}); }
    if (t) { const [k,k2] = EMB[h], ex = x-(t>2?w*.27:0), ey = y+.02; d.box(.74,.6,.08,ex,ey-.18,f+.36,r?c:'#a56b3f',{r:.12}); d.box(.62,.48,.09,ex,ey-.12,f+.37,'#fff6e6',{r:.1}); d.ball(.16,ex,ey+.11,f+.42,k,{sz:.4}); for (const s of [-1,1]) { d.ball(.065,ex+s*.15,ey+.23,f+.42,k2,{lod:1,sz:.5}); d.ball(.02,ex+s*.06,ey+.15,f+.49,'#241a18'); } }
    if (r) { d.box(.7,.42,.5,x+w/2-.6,.02,b+.42,'#edc85f',{r:.1}); if (t>2) d.box(.6,.38,.46,x+w/2-.6,.44,b+.4,'#e2ba50',{r:.1}); }
  }
  // Pilares de piedra en las esquinas del cercado y, al máximo, con bola dorada y seto
  function pilares(d,x0,x1,z0,z1,t) { if (t<2) return; for (const x of [x0,x1]) for (const z of [z0,z1]) { d.box(.46,1.12,.46,x,0,z,PIEDRA[0],{r:.08,dark:.2}); d.box(.58,.14,.58,x,1.08,z,'#fff6e6',{r:.05}); d.ball(.17,x,1.36,z,t>2?'#ffd24a':'#fff6e6',{lod:1}); } if (t>2) for (let i=0,n=Math.round((x1-x0)/.62);i<n;i++) { const x = x0+.5+(x1-x0-1)/(n-1)*i; d.ball(.3,x,.22,z1+.1,i%2?'#5fae3a':'#6fbe44',{lod:1,sy:.95}); if (i%3===1) d.ball(.07,x,.5,z1+.22,['#ff7fa5','#ffffff','#ffc93c'][i%9/3|0],{lod:1}); } }
  // Lo que se nota de las mejoras de un recinto. esp: caseta, y con dos pisos. com: tolvas junto al comedero
  function perks(d,h,x,z0,t,c) {
    const {esp,com} = S.up[h]; if (esp) { d.box(1.3,.85,.85,x,0,z0+.6,'#fff3dd',{r:.05,dark:.15}); d.box(.5,.55,.08,x,.02,z0+1.02,'#5b3a29',{r:.04}); if (esp>1) { d.box(1.15,.7,.75,x,.85,z0+.6,c,{r:.05}); d.box(.36,.36,.08,x,1.02,z0+.98,'#5b3a29',{r:.04}); } d.roof(1.7,1.25,.55,x,esp>1?1.55:.85,z0+.6,esp>1?'#3f9bbf':c,{wall:'#fff3dd'}); }
    for (let i=0;i<Math.min(2,com);i++) { const z = t.z+(i?1.36:-1.22), alta = com>i+2, k = i?'#ffc93c':'#58b947'; d.box(.56,.6,.46,t.x,0,z,'#8a5a38',{r:.04}); d.cyl(.22,.38,.6,t.x,.55,z,k,{n:12}); if (alta) { d.cyl(.38,.38,.55,t.x,1.13,z,k,{n:12}); d.cyl(.4,.4,.07,t.x,1.36,z,'#fff6e6',{n:12}); d.cyl(.42,.05,.34,t.x,1.66,z,'#e2574c',{n:12}); } else d.cyl(.4,.3,.14,t.x,1.13,z,'#fff6e6',{n:12}); }
  }
  // Huerto abonado: compostera y, al máximo, espantapájaros. Granero ampliado: cajas a la puerta
  // Lo que tiene cada tierra: sacos de abono en una esquina y, con buena semilla, un espantapájaros cada vez más arreglado
  function land(p,o,L) {
    for (let i=0;i<L.abono;i++) { const x = o.x+4.05, z = o.z-.35+(i%3)*.44, y = i>2?.34:0; p.box(.36,.36,.4,x,y,z+(i>2?.22:0),'#e8d6ae',{r:.12,dark:.15}); p.box(.38,.1,.2,x,y+.13,z+(i>2?.22:0),'#5fa83e',{r:.03}); }
    if (!L.semilla) return; const x = o.x-.6, z = o.z-.55, n = L.semilla; p.cyl(.05,.05,1.5,x,0,z,'#8a5a38',{n:6}); p.box(1,.09,.09,x,1.02,z,'#8a5a38',{r:.02}); p.cyl(.24,.17,.55,x,.68,z,n>2?'#3f7fc4':'#c98b4b',{n:8}); for (const s of [-1,1]) p.box(.34,.2,.2,x+s*.3,.97,z,n>2?'#3f7fc4':'#c98b4b',{r:.06}); p.ball(.21,x,1.48,z,'#f3dc9c',{lod:1}); for (const s of [-1,1]) p.ball(.03,x+s*.08,1.52,z+.19,'#3a2a22'); if (n>1) { p.cyl(.38,.38,.05,x,1.6,z,'#e2b04a',{n:12}); p.cyl(.22,.16,.22,x,1.63,z,'#e2b04a',{n:10}); } if (n>3) p.box(.36,.12,.36,x,1.24,z,'#e2574c',{r:.05}); if (n>4) for (const s of [-1,1]) p.ball(.09,x+s*.52,1.14,z,'#ffd84a',{lod:1});
  }
  function compost(d) {
    const n = Math.max(...S.tierra.map(t => t.abono)); if (n) { d.box(.95,.6,.75,-2.75,0,-1.1,'#8a5a38',{r:.04}); d.box(.8,.12,.6,-2.75,.55,-1.1,'#4a2c1a',{r:.05}); for (const s of [-1,1]) d.ball(.09,-2.75+s*.2,.7,-1.1,'#7fbf41',{lod:1}); }
    if (n>1) { const x = -5.8, z = 1.05; d.box(.1,1.6,.1,x,0,z,'#8a5a38',{r:.02}); d.box(1.3,.1,.1,x,1.05,z,'#8a5a38',{r:.02}); d.box(.55,.65,.3,x,.7,z,'#e2574c',{r:.08}); for (const s of [-1,1]) { d.box(.4,.2,.22,x+s*.42,1,z,'#e2574c',{r:.06}); d.ball(.09,x+s*.68,1.1,z,'#edc85f',{lod:1}); } d.ball(.25,x,1.55,z,'#f3dca0'); for (const s of [-1,1]) d.ball(.035,x+s*.09,1.6,z+.23,'#2b1d18',{lod:1}); d.cyl(.42,.4,.05,x,1.7,z,'#d9a04f',{n:14}); d.cyl(.22,.16,.26,x,1.74,z,'#d9a04f',{n:12}); }
  }
  function extras(d) {
    const e = S.tool.estante; if (e) { d.box(1.3,1.35,1.9,-9.2,0,12.8,Decora.color(S,'w','granero')||'#e8645a',{r:.05,dark:.18}); d.box(1.65,.12,2.2,-9.25,1.52,12.8,Decora.color(S,'t','granero')||'#6e7887',{rz:.32,r:.04}); d.box(.95,.95,.08,-9.2,.02,13.76,'#7a2f2a',{r:.03}); for (const [x,y,z] of [[-9.42,.02,13.82],[-8.98,.02,13.82],[-9.2,.4,13.82]]) d.box(.4,.36,.2,x,y,z,'#d99a55',{r:.04}); for (const q of [-1,1]) d.box(.1,1.3,.1,-9.2+q*.6,0,13.76,'#ffffff',{r:.03}); }
    if (e>1) { const x = -9.45, z = 11.35, H = e>2 ? 4.7 : 3, u = e>3 ? 1.55 : 0; d.cyl(.72,.72,H,x,0,z,'#dfe6ee',{n:20,dark:.18}); for (let y=.5;y<H-.3;y+=.65) d.cyl(.745,.745,.07,x,y,z,'#aeb8c4',{n:20}); d.ball(.72,x,H,z,'#e2574c',{sy:.7}); d.ball(.1,x,H+.52,z,'#ffd24a',{lod:1}); if (e>2) { for (const s of [-1,1]) d.box(.05,H-.3,.05,x+.5+s*.14,.1,z+.62,'#8a5a38',{r:.01}); for (let y=.4;y<H-.4;y+=.42) d.box(.3,.05,.05,x+.5,y,z+.63,'#c98b4b',{r:.01}); d.box(1.9,.2,.26,x+1,H-.35,z+.2,'#aeb8c4',{r:.05,rz:-.28}); }
      // Segunda planta: otro cuerpo sobre el tejado, con su fila de ventanas. Al máximo, piedra, banderines y dorados
      if (u) { d.box(2.6,1.35,3.3,-6.1,3.45,12.3,gran(),{r:.05,dark:.12}); for (const s of [-1,1]) d.box(.14,1.35,.1,-6.1+s*1.24,3.45,13.96,'#ffffff',{r:.02}); d.roof(3.3,3.9,1.05,-6.1,4.75,12.3,'#6e7887',{z:1,wall:gran(),in:.6}); for (const s of [-1,1]) windowAt(d,-6.1+s*.62,3.95,13.97,.55,.5); }
      if (e>4) { piedras(d,-8.5,-7.25,13.96,.02,3); piedras(d,-4.95,-3.7,13.96,.02,3); d.box(2.1,.5,.12,-6.1,2.35,14.06,'#fff3dd',{r:.1}); for (const s of [-1,0,1]) d.ball(.15,-6.1+s*.55,2.6,14.13,['#ffcf33','#ffffff','#e2574c'][s+1],{lod:1,sy:1.3,sz:.5}); for (let i=0;i<13;i++) d.box(.22,.24,.03,-8.7+i*.433,2.28-Math.sin(i/12*Math.PI)*.12,14.02,['#e2574c','#ffc93c','#3f9bbf','#58b947'][i%4],{r:.02,rz:.78}); for (const s of [-1,1]) { d.cyl(.03,.03,1,-6.1+s*2.6,2.6,13.8,'#fffaf0',{n:6}); d.ball(.1,-6.1+s*2.6,3.65,13.8,'#ffd24a',{lod:1}); } } d.box(.5,.42,.06,x,1.35,z+.72,'#fff6e6',{r:.06}); d.ball(.12,x,1.56,z+.77,'#ffcf33',{lod:1,sy:1.5,sz:.4}); d.box(.6,.5,.6,-6.1,4.1+u,12.9,'#ffffff',{r:.04}); d.roof(.95,.95,.4,-6.1,4.58+u,12.9,e>4?'#ffc93c':'#6e7887',{wall:'#ffffff',in:.2}); d.cyl(.03,.03,.5,-6.1,4.95+u,12.9,'#ffc93c',{n:6}); d.box(.5,.07,.05,-6.1,5.3+u,12.9,'#ffc93c',{r:.01}); }
  }
  function south(d,part) {
    if (part==='sur') { back(d); const F = '#f7efdc'; if (!S.sur) { fence(d,-14.9,16.7,14.9,16.7,F); southTrees ||= Array.from({length:44},() => [(rnd()-.5)*46,18.9+rnd()*18,1+rnd()*.5,rnd()<.4]); for (const [x,z,s,p] of southTrees) p ? pine(d,x,z,s) : tree(d,x,z,s,'#5fae3a'); d.box(.14,1.3,.14,.9,0,17.2,'#8a5a38'); d.box(1.9,.8,.1,.9,.9,17.2,'#ffc93c',{r:.08}); d.box(1.1,.12,.06,.75,1.24,17.28,'#43301f',{r:.03}); d.box(.12,.4,.06,1.35,1.1,17.28,'#43301f',{r:.03,rz:.75}); d.box(.12,.4,.06,1.35,1.23,17.28,'#43301f',{r:.03,rz:-.75}); return; }
    fence(d,-14.9,16.7,-14.9,35.7,F); if (!S.dehesa) { fence(d,-14.9,35.7,14.9,35.7,F); if (Sim.got(S,'dehesa')) { d.box(.14,1.3,.14,1.4,0,36.2,'#8a5a38'); d.box(1.9,.8,.1,1.4,.9,36.2,'#ffc93c',{r:.08}); d.ball(.17,1.4,1.32,36.3,'#b8772f',{sz:.4,sy:1.3}); d.ball(.19,1.4,1.45,36.31,'#6a4a2c',{sz:.4,sy:.7}); } }
    else { fence(d,-14.9,35.7,-14.9,57.4,F); fence(d,-14.9,57.4,14.9,57.4,F); d.flat(-.6,45.2,4.75,23.2,.9,.0215,'#d9b06d'); d.flat(-.6,45.2,4.4,22.85,.8,.0465,'#efd198'); for (let i=0;i<12;i++) d.ball(.2+rnd()*.25,(rnd()<.5?-1:1)*(10+rnd()*4),.1,46.6+rnd()*10,'#b7b4b0',{lod:1,sy:.7}); }
    for (const [x,z] of LAMPS2) if (lampOk(x,z)) post(d,x,z); if (S.dehesa) for (const [x,z] of LAMPS3) if (lampOk(x,z)) post(d,x,z);
    const P1 = [[-.6,24.7,4.4,19.4],[-4.6,32.9,8.4,2]]; for (const [x,z,w,e] of P1) d.flat(x,z,w+.35,e+.35,.9,.021,'#d9b06d'); for (const [x,z,w,e] of P1) d.flat(x,z,w,e,.8,.046,'#efd198'); }
    for (const h of HERDS) { if (h!==part) continue; const H = DATA.herd[h]; if (!S[H.land]) continue; const p = H.pen, on = S.herd[h].on, c = on ? '#fffaf0' : '#d9a566', cx = (p.x0+p.x1)/2, cz = (p.z0+p.z1)/2, W = p.x1-p.x0, D = p.z1-p.z0, o = p.gx===p.x0?p.x1:p.x0, l = p.gx===p.x0?1:-1;
      d.flat(cx,cz,W,D,.4,.03,on&&h==='pig'?'#c4935f':h==='iber'?'#c9c766':H.mode!=='raise'&&H.land==='dehesa'&&on?'#e8d08e':'#a5da66'); fence(d,p.x0,p.z0,p.x1,p.z0,c); fence(d,p.x0,p.z1,p.x1,p.z1,c); fence(d,o,p.z0,o,p.z1,c);
      if (!on) { fence(d,p.gx,p.z0,p.gx,p.z1,c); d.box(.14,1.2,.14,cx,0,cz,'#a56b3f'); d.box(1.7,.95,.12,cx,.9,cz,'#fff3d6',{r:.08}); if (H.land==='dehesa') { sign(d,h,cx,cz); continue; } const a = {pig:'#ffb3b8',goat:'#ffffff',cow:'#fffaf4'}[h]; d.ball(.27,cx,1.36,cz+.1,a,{sz:.3}); d.ball(h==='goat'?.1:.14,cx,1.28,cz+.17,{pig:'#ff8f9c',goat:'#f3ddcc',cow:'#ffb3b8'}[h],{sz:.4,sy:.75}); for (const s of [-1,1]) { d.ball(.09,cx+s*.25,1.55,cz+.1,h==='cow'?'#3a322f':a,{sz:.4,lod:1}); d.ball(.03,cx+s*.1,1.45,cz+.19,'#241a18',{lod:1}); } continue; }
      fence(d,p.gx,p.z0,p.gx,p.gz0,c); fence(d,p.gx,p.gz1,p.gx,p.z1,c); for (const z of [p.gz0,p.gz1]) { d.box(.22,1.15,.22,p.gx,0,z,'#ffffff',{r:.06}); d.ball(.15,p.gx,1.22,z,{pig:'#ff8f9c',goat:'#ffc93c',cow:'#3a322f',quail:'#b98a55',iber:'#5a4743',perdiz:'#e2392f',pavo:'#7fb8d6',ox:'#a5652f'}[h],{lod:1}); }
      perks(d,h,cx+l*(Math.min(3,W/2-1.75)-2.5),p.z0,H.trough,{pig:'#ff8f9c',goat:'#ffc93c',cow:'#8f98a8',quail:'#ffc93c',iber:'#a56b3f',perdiz:'#58b947',pavo:'#9a7fd0',ox:'#e2574c'}[h]);
      const t = H.trough; d.box(.62,.16,2,t.x,.2,t.z,'#a56b3f',{r:.04}); for (const s of [-1,1]) { d.box(.1,.36,2,t.x+s*.31,.2,t.z,'#c98b4b',{r:.04}); d.box(.62,.36,.1,t.x,.2,t.z+s,'#c98b4b',{r:.04}); }
      const sx = cx+l*Math.min(3,W/2-1.75), sz = p.z0+.9; const lk = Sim.look(S,h).t; establo(d,h,sx,sz,lk,{pig:'#e2574c',goat:'#ffc93c',cow:'#6e7887',quail:'#ffc93c',iber:'#8a5a38',perdiz:'#58b947',pavo:'#5b3f8c',ox:'#e2574c'}[h]); pilares(d,p.x0,p.x1,p.z0,p.z1,lk);
      if (h==='pig') { d.disc(cx+.6,cz+1,1.35,.04,'#8f5f3a',.7); d.disc(cx+.5,cz+.95,.95,.045,'#7a4f2f',.65); d.disc(cx-1.6,cz-1,.7,.04,'#a87546',.7); } else for (let i=0;i<20;i++) { const x = p.x0+1+rnd()*(W-2), z = p.z0+1.6+rnd()*(D-2.2); for (let k=0;k<3;k++) d.cyl(.04,0,.2,x+(k-1)*.08,0,z,'#7fbf41',{n:3,rz:(1-k)*.25}); if (i%4===0) flower(d,x+.3,z,h==='goat'?'#ffd84a':'#ffffff'); }
      comfort(d,h,p.x0,p.x1,p.z0,p.z1); plaque(d,h,cx-l*(W/2-1.1),p.z0+.45); if (h==='goat') for (const [x,z,r] of [[cx-2.6,cz+1.4,.55],[cx-1.9,cz+1.7,.4]]) d.ball(r,x,r*.4,z,'#b7b4b0',{lod:1,sy:.8}); }
    if (part==='obrador'&&S.obrador) { const X = -7.6, Z = 29.55; if (S.up.obrador) { d.cyl(.55,.55,1.5,X+3.35,.2,Z+.6,'#dfe6ee',{n:16,dark:.15}); d.ball(.55,X+3.35,1.7,Z+.6,'#dfe6ee',{sy:.5}); for (const y of [.5,1.2]) d.cyl(.58,.58,.08,X+3.35,y,Z+.6,'#8f98a8',{n:16}); } if (S.up.obrador>1) { d.cyl(.3,.24,2,X+1.6,2.7,Z-.3,'#dfe6ee',{n:12}); d.cyl(.34,.34,.16,X+1.6,4.6,Z-.3,'#e2574c',{n:12}); } if (S.up.obrador>2) for (const s of [0,1]) { d.box(.9,.08,.7,X-1+s*1.1,3.05,Z+.9,'#2f5f8a',{rx:.55,r:.02}); d.box(.8,.09,.03,X-1+s*1.1,3.06,Z+.9,'#8fd6ee',{rx:.55,r:.01}); } if (S.up.obrador>4) { d.cyl(.42,.42,1.9,X-3.25,.2,Z+.5,'#e8b25a',{n:16,dark:.12}); d.ball(.42,X-3.25,2.1,Z+.5,'#d9973f',{sy:.6}); for (const y of [.55,1.2,1.75]) d.cyl(.45,.45,.07,X-3.25,y,Z+.5,'#8a5a38',{n:16}); d.box(.5,.09,.09,X-2.75,1.5,Z+.5,'#8f98a8',{r:.03}); } if (S.up.obrador>5) { for (const s of [-1,1]) { d.cyl(.1,.12,1.2,X+s*.62,4.3,Z-.2,'#dfe6ee',{n:10}); d.cyl(.15,.15,.12,X+s*.62,5.4,Z-.2,'#ffc21f',{n:10}); } d.cyl(.5,.5,.1,X-3.25,2.45,Z+.5,'#ffc21f',{n:16}); d.cyl(.5,.5,.12,X+3.35,2.1,Z+.6,'#ffc21f',{n:16}); } if (S.up.obrador>3) { d.box(2.2,.5,.12,X,3.35,Z+1.6,'#5b3f8c',{r:.08}); for (let i=0;i<4;i++) d.ball(.13,X-.75+i*.5,3.6,Z+1.68,'#ffd24a',{lod:1,sz:.5}); } d.box(5.6,.25,3.7,X,0,Z,'#c9b8a4',{r:.06}); d.box(5.2,2.3,3.2,X,.15,Z,'#fff6e6',{r:.1,dark:.12}); { const lk = Sim.look(S,'obrador').t; techo(d,6,4.2,1.35,X,2.35,Z,Math.max(1,lk),['#3f8f8a','#2f7fa0','#7657ad','#c8452f'][lk],'#fff6e6',{cu:-.3}); if (lk) { piedras(d,X-2.6,X-.75,Z+1.62,.18,2); piedras(d,X+.75,X+2.6,Z+1.62,.18,2); for (const s of [-1,1]) d.box(.2,2.2,.12,X+s*2.52,.15,Z+1.6,PIEDRA[0],{r:.04}); } if (lk>1) for (const s of [-1,1]) { d.box(.9,.75,.8,X+s*1.75,2.62,Z+1.3,'#fff6e6',{r:.04}); d.roof(1.2,1.2,.42,X+s*1.75,3.35,Z+1.25,['','','#7657ad','#c8452f'][lk],{z:1,wall:'#fff6e6',in:.25}); windowAt(d,X+s*1.75,2.74,Z+1.72,.44,.4); } } d.cyl(.24,.24,1.4,X-1.7,3,Z-.4,'#b9704f',{n:10}); d.box(1.2,1.7,.12,X,.1,Z+1.6,'#ffffff',{r:.05}); d.box(.96,1.56,.14,X,.1,Z+1.63,'#c98b4b',{r:.05}); d.ball(.06,X+.33,.85,Z+1.73,'#ffd84a',{lod:1}); d.box(1.8,.12,.9,X,1.95,Z+1.95,'#ffc93c',{rx:.25,r:.04}); for (const s of [-1,1]) windowAt(d,X+s*1.75,.9,Z+1.62,.85,.8);
      for (const [x,c] of [[-1.1,'#aeb8c4'],[-1.55,'#aeb8c4']]) { d.cyl(.19,.17,.5,X+x,0,Z+2.05,c,{n:12}); d.cyl(.1,.1,.12,X+x,.5,Z+2.05,'#8f98a8',{n:10}); } d.cyl(.36,.36,.24,X+1.35,.0,Z+2.05,'#ffcf4a',{n:18}); d.cyl(.32,.32,.22,X+1.4,.24,Z+2.05,'#ffe08a',{n:18}); }
  }
  // Cartel de un recinto premium sin comprar: la cara del animal con cuatro formas
  function sign(d,h,x,z) { const b = (r,a,y,c,o={}) => d.ball(r,x+a,y,z+(o.f||.1),c,{sz:.35,...o}); if (h==='iber') { b(.26,0,1.36,'#6b5150'); b(.12,0,1.3,'#8a6865',{f:.18}); for (const s of [-1,1]) { b(.09,s*.2,1.56,'#57403f'); b(.03,s*.1,1.44,'#241a18',{f:.19}); } } else if (h==='ox') { b(.27,0,1.36,'#b3743f'); b(.15,0,1.25,'#ffd9c2',{f:.17}); for (const s of [-1,1]) { b(.1,s*.33,1.56,'#f2e3c0',{sy:.6}); b(.03,s*.1,1.46,'#241a18',{f:.19}); } } else { const c = {quail:'#b98a55',perdiz:'#9aa3ad',pavo:'#7fb8d6'}[h]; if (h==='pavo') for (let i=-3;i<=3;i++) b(.13,Math.sin(i*.42)*.33,1.36+Math.cos(i*.42)*.28,i%2?'#6b3f28':'#8a5433',{f:.07}); b(.2,0,1.36,c); b(.06,0,1.32,h==='perdiz'?'#e2392f':'#ffc93c',{f:.19}); for (const s of [-1,1]) b(.03,s*.09,1.43,'#241a18',{f:.17}); } }
  let sails, southTrees = null, sig = '';
  // Lo que cambia al ampliar
  // Cada parte se rehace por separado y solo cuando cambia algo suyo
  // u: la cosa que se puede mover. Se dibuja con las medidas de siempre y el grupo entero va a su sitio, así que moverla no obliga a rehacerla
  const J = JSON.stringify;
  const medals = h => DATA.donAt.filter(l => Sim.mast(S,h)>=l).length;
  // Caminos: cada baldosa mira a sus vecinas para redondear las esquinas de fuera y no dejar juntas por dentro
  let lento = 0; const BARRA = new T.BoxGeometry(1,1,1);
  const SUELO = [null,['#c08f55','#dcb577'],['#a39c90','#cfc9bd'],['#7c5230','#9a6b40'],['#8f8a80','#a8a297'],['#a5553c','#c97a5a']];
  function senderos(b) {
    const c = S.caminos.c, az = n => { const v = Math.sin(n*127.1)*43758.5453; return v-Math.floor(v); };
    const huerta = (k,t,x,z) => { const n = t===8||t===11?1:t===6||t===7?2:3; b.box(.86,.09,.86,x,.03,z,'#7a4b2e',{r:.05}); for (let i=0;i<n;i++) for (let j=0;j<n;j++) { const X = x+(n>1?(i/(n-1)-.5)*.56:0)+(az(k+i)-.5)*.08, Z = z+(n>1?(j/(n-1)-.5)*.56:0)+(az(k*3+j)-.5)*.08; if (t>8) { if (n<3||(i+j)%2===0) deco.mata(b,t-7,X,Z,i+j*2+k); continue; } if (t===6) { b.ball(.17,X,.16,Z,'#7fc24a',{lod:3,sy:.7}); b.ball(.09,X,.24,Z,'#b6e07a',{lod:3,sy:.7}); } else if (t===7) { b.cyl(.025,.025,.62,X,.08,Z,'#a56b3f',{n:4}); b.ball(.15,X,.42,Z,'#4f9a35',{lod:3,sy:1.5}); for (const q of [0,1,2]) b.ball(.055,X+Math.sin(q*2.1+k)*.12,.28+q*.13,Z+.1,'#e2402f',{lod:3}); } else { b.ball(.25,X,.24,Z,'#f0862a',{lod:1,sy:.74}); b.cyl(.04,.03,.12,X,.4,Z,'#5c7f2f',{n:5}); for (const q of [-1,1]) b.ball(.17,X+q*.27,.13,Z+q*.18,'#5fa03a',{lod:3,sy:.35}); } } };
    const forma = (x,z,g,r,L,y,col) => { const [n,s,o,e] = L, a = .5+g, w = o?.5:a, W = e?.5:a, d = s?.5:a, D = n?.5:a, h = new T.Shape(), q = (u,v) => u||v ? 0 : r; /* n: fondo */ const no = q(n,o), ne = q(n,e), so = q(s,o), se = q(s,e);
      h.moveTo(-w+so,-d); h.lineTo(W-se,-d); if (se) h.quadraticCurveTo(W,-d,W,-d+se); h.lineTo(W,D-ne); if (ne) h.quadraticCurveTo(W,D,W-ne,D); h.lineTo(-w+no,D); if (no) h.quadraticCurveTo(-w,D,-w,D-no); h.lineTo(-w,-d+so); if (so) h.quadraticCurveTo(-w,-d,-w+so,-d); b.add(new T.ShapeGeometry(h,3),xf(x,y,z,-Math.PI/2),col); };
    for (const k of Object.keys(c).map(Number)) { if (!Place.cabeBaldosa(S,k)) continue; const t = c[k], {x,z} = Place.sitioBaldosa(k), H = DATA.camino[t].h; if (H) { huerta(k,t,x,z); continue; } const L = [k-50,k+50,k-1,k+1].map((q,i) => c[q]>0&&!DATA.camino[c[q]].h&&!(i===2&&k%50===0)&&!(i===3&&k%50===49)&&Place.cabeBaldosa(S,q)), [c1,c2] = SUELO[t], y = .056;
      forma(x,z,.07,.42,L,y,c1); forma(x,z,-.05,.36,L,y+.005,c2); const bar = (X,Z,w,d,h,ry,k2) => b.add(BARRA,xf(x+X,y+h/2,z+Z,0,ry,0,w,h,d),k2);
      if (t===1) for (let i=0;i<3;i++) b.add(BARRA,xf(x+az(k+i*7)*.8-.4,y+.012,z+az(k*3+i)*.8-.4,0,az(k+i)*3,0,.1+az(i+k)*.08,.02,.08),i%2?'#c59b60':'#eccb93');
      else if (t===2) for (let i=0;i<9;i++) b.add(BARRA,xf(x+az(k+i*7)*.86-.43,y+.012,z+az(k*3+i*5)*.86-.43,0,az(k+i)*3,0,.1,.025,.08),['#8f887c','#e8e3d8','#b9b2a5'][i%3]);
      else if (t===3) { const v = (L[0]||L[1])&&!(L[2]||L[3]); for (let i=0;i<3;i++) { const u = (i-1)*.32, q = ['#c98b4b','#b9773f','#d59a58'][(i+k)%3]; v ? bar(0,u,.92,.27,.03,0,q) : bar(u,0,.27,.92,.03,0,q); } }
      else if (t===4) { const m = az(k)>.5, u = .42+az(k*2)*.16; for (const [X,Z,w,d] of m ? [[-.5+u/2,0,u,.94],[u/2,-.24,1-u,.46],[u/2,.24,1-u,.46]] : [[0,-.5+u/2,.94,u],[-.24,u/2,.46,1-u],[.24,u/2,.46,1-u]]) bar(X,Z,w-.07,d-.07,.03,0,['#d8d3c8','#c9c3b6','#e4dfd4'][Math.floor(az(k+X*9+Z*5)*3)]); }
      else if (t===5) for (let r=0;r<4;r++) for (let i=0;i<2;i++) { const X = (i-.5)*.5+(r%2?.125:-.125); bar(X,(r-1.5)*.25,.44,.2,.03,0,['#d98a68','#c4694a','#e09b78'][Math.floor(az(k*5+r*3+i)*3)]); }
    }
  }
  const PART = {
  granero:{c:'granero', key:() => [], make() { const b = new Build(); granero(b); return b; }},
  valla:{c:'finca', key:() => [], make() { const b = new Build(), F = '#f7efdc'; fence(b,-14.9,-9.8,-6.6,-9.8,F); fence(b,-14.9,-9.8,-14.9,16.7,F); return b; }},
  casa:{key:() => [J(S.casa.p),S.casa.f], make() { const b = new Build(); casa(b); return b; }},
  coop:{u:'coop', key:() => [S.coop,J(S.own.hen),S.tool.comedero,medals('hen')], make() {
    const c = DATA.coop[S.coop], g = POS.gate, h = POS.henHouse, b = new Build();
    b.flat((c.x0+c.x1)/2,(c.z0+c.z1)/2,c.x1-c.x0,c.z1-c.z0,.3,.035,'#e8d08e'); for (let i=0;i<(c.x1-c.x0)*(c.z1-c.z0)*.6;i++) { const x = c.x0+.5+rnd()*(c.x1-c.x0-1), z = c.z0+.5+rnd()*(c.z1-c.z0-1); b.box(.28,.02,.04,x,.04,z,pick(['#f6e3a3','#d6b566','#fff0b8']),{ry:rnd()*3,r:.005}); }
    fence(b,c.x0,c.z0,c.x1,c.z0); fence(b,c.x0,c.z1,c.x1,c.z1); fence(b,c.x1,c.z0,c.x1,c.z1); fence(b,c.x0,c.z0,c.x0,g.z0); fence(b,c.x0,g.z1,c.x0,c.z1);
    for (const z of [g.z0,g.z1]) { b.box(.22,1.15,.22,c.x0,0,z,'#ffffff',{r:.06}); b.ball(.15,c.x0,1.22,z,'#e2574c',{lod:1}); }
    const lk = Sim.look(S,'coop').t, W = ['#c98b4b','#ffc64d','#fff3dd','#fff3dd'][lk], R = ['#e0b95a','#3f9bbf','#e2574c','#7657ad'][lk]; pilares(b,c.x0,c.x1,c.z0,c.z1,lk);
    b.box(h.w,.2,h.d,h.x,.35,h.z,'#a56b3f'); for (const s of [-1,1]) for (const t of [-1,1]) b.box(.16,.4,.16,h.x+s*1.1,0,h.z+t*.65,'#8a5a38'); b.box(h.w-.1,1.25,h.d-.1,h.x,.5,h.z,W,{r:.08,dark:.15}); if (!lk) for (let i=0;i<9;i++) b.box(.05,1.15,.03,h.x-h.w/2+.2+i*(h.w-.4)/8,.52,h.z+h.d/2-.05,'#a86a36',{r:.01});
    techo(b,h.w+.7,h.d+.8,.95,h.x,1.7,h.z,lk,R,W,{cu:.75});
    if (lk>1) { piedras(b,h.x-h.w/2,h.x+h.w/2,h.z+h.d/2-.02,.02,2); for (const s of [-1,1]) { b.box(.12,1.2,.06,h.x+s*(h.w/2-.1),.52,h.z+h.d/2-.03,'#a56b3f',{r:.02}); b.box(.12,.62,.05,h.x+.55+s*.42,.82,h.z+h.d/2,R,{r:.02}); } b.box(.7,.16,.22,h.x+.55,.62,h.z+h.d/2+.1,'#a56b3f',{r:.03}); for (let i=0;i<4;i++) b.ball(.09,h.x+.3+i*.17,.84,h.z+h.d/2+.13,['#ff7fa5','#ffc93c','#ffffff'][i%3],{lod:1}); }
    if (lk>2) for (const s of [-1,1]) { const tx = h.x+s*(h.w/2-.02), tz = h.z+h.d/2-.2; b.cyl(.44,.42,1.9,tx,0,tz,'#fff3dd',{n:14,dark:.15}); b.cyl(.47,.47,.4,tx,0,tz,PIEDRA[0],{n:14}); b.cyl(.62,.02,.8,tx,1.88,tz,R,{n:14}); b.ball(.1,tx,2.7,tz,'#ffd24a',{lod:1}); b.box(.2,.34,.06,tx,1.15,tz+.42,'#5b3a29',{r:.08}); }
    b.box(.6,.72,.1,h.x-.6,.55,h.z+.8,'#5b3b29',{r:.05}); b.box(.55,.07,1.1,h.x-.6,.22,h.z+1.25,'#c98b4b',{rx:.55,r:.02}); windowAt(b,h.x+.55,.85,h.z+.8,.5,.45); for (let i=0;i<S.own.hen.ritmo;i++) b.ball(.11,h.x-1.2+i*.34,1.78,h.z+1.24,'#ff5c7a',{lod:1});
    const tl = [1.6,2.1,2.7,3.1][S.tool.comedero]; b.box(.62,.16,tl,2.9,.2,-2,'#a56b3f',{r:.04}); for (const s of [-1,1]) { b.box(.1,.36,tl,2.9+s*.31,.2,-2,'#c98b4b',{r:.04}); b.box(.62,.36,.1,2.9,.2,-2+s*tl/2,'#c98b4b',{r:.04}); }
    plaque(b,'hen',c.x0+1.2,c.z0+.45); for (let i=0;i<Math.min(3,Math.ceil(S.own.hen.ritmo/3));i++) { b.box(.5,.42,.55,h.x-h.w/2-.22,.55,h.z-.35+i*.7,'#e2574c',{r:.05}); b.box(.56,.08,.62,h.x-h.w/2-.22,.97,h.z-.35+i*.7,'#fff6e6',{r:.03}); } const n = POS.basket; b.cyl(.38,.5,.3,n.x,0,n.z,'#d9a04f',{n:14,dark:.25}); b.add(new T.TorusGeometry(.49,.05,6,16),xf(n.x,.31,n.z,Math.PI/2),'#b97f35'); b.ball(.46,n.x,.31,n.z,'#f6e3a3',{sy:.12});
    // Nidos: una camita de madera con su cabecero y un rosco de paja dentro
    for (let i=0;i<NEST.n[S.coop];i++) { const q = NEST.at(S,i), x = q.x, z = q.z; b.box(.86,.12,.84,x,0,z,'#b9773f',{r:.04}); b.box(.1,.46,.84,x+.42,0,z,'#c98b4b',{r:.05}); for (const s of [-1,1]) b.box(.8,.2,.08,x,.04,z+s*.4,'#c98b4b',{r:.03}); b.add(new T.TorusGeometry(.28,.105,7,14),xf(x-.03,.17,z,Math.PI/2),'#edc862'); b.ball(.27,x-.03,.13,z,'#d2a040',{lod:1,sy:.16}); for (let j=0;j<9;j++) { const a = j*.7+i; b.box(.24,.025,.035,x-.03+Math.sin(a)*.3,.24+(j%3)*.015,z+Math.cos(a)*.3,j%2?'#fff0b8':'#d6a94a',{ry:a+.5,r:.005}); } }
    return b; }},
  sheep:{u:'sheep', key:() => [S.pen,J(S.up.sheep),J(S.own.sheep),medals('sheep')], make() { const b = new Build(); meadow(b); if (S.pen) { const lk = Sim.look(S,'sheep').t; establo(b,'sheep',9.6,PEN.z0+.9,lk,'#3f9bbf'); pilares(b,PEN.x0,PEN.x1,PEN.z0,PEN.z1,lk); perks(b,'sheep',6.1,PEN.z0,POS.trough2,'#8fd6ee'); plaque(b,'sheep',3.6,PEN.z0+.45); } return b; }},
  resto:{key:() => [S.furgo&&S.furgo.n>0,S.caminos.v,Sim.got(S,'telar')||FABS.some(k => S.fab[k].on),Place.key,S.sur,S.dehesa,S.este,S.este2,S.este3,S.tool.estante,S.trees.map(t => [t.x,t.z]),Sim.pads(S).some(p => /^tree/.test(p.id))||S.trees.length>0,S.pen], make() { const b = new Build(); extras(b); decor(b); for (const [x,z] of LAMPS) if (lampOk(x,z)) post(b,x,z); return b; }},
  sur:{key:() => [Place.key,S.sur,S.dehesa,Sim.got(S,'dehesa')], make() { const d = new Build(); south(d,'sur'); return d; }},
  obrador:{u:'obrador', key:() => [S.obrador,S.up.obrador], make() { const d = new Build(); south(d,'obrador'); return d; }},
  tienda:{key:() => [Sim.has(S,'farol'),S.stall,S.gourmet,Sim.KINDS.filter(g => Sim.sells(S,g)).length], make() {
    // Tiendita: el mostrador queda delante y los clientes detrás, de cara
    const s = new Build(), k0 = POS.counter, w = k0.x1-k0.x0, x = (k0.x0+k0.x1)/2, up = S.stall, C = ['#58b947','#3f9bbf','#e2574c','#8a5fc9','#e0a021'][up];
    floor(s,x,w+1.5); counter(s,x,w,C,up>3?'#fff3dc':'#d99a55'); awning(s,x,w+.9,C,'#fff8ea',up>1?13:11);
    // Bandejas: cada cosa en la suya, con su fondo de paja, hojas o hielo
    if (shelf(S,'egg').two) { s.box(w+.05,.5,.4,x,.88,k0.z-.24,'#c98b4b',{r:.04}); s.box(w+.16,.06,.5,x,1.35,k0.z-.24,'#f0c98c',{r:.03}); }
    for (const g of Sim.KINDS.filter(g => Sim.sells(S,g)&&!DATA.goods[g].gour)) { const h = shelf(S,g); tray(s,g,h.x,h.up?1.405:.9,k0.z+(h.two?h.up?-.24:.24:0),h.w-.05,h.two?h.up?.44:.46:.86); }
    if (Sim.has(S,'farol')) for (let i=0;i<7;i++) { const u = i/6, lx = k0.x0+w*u, y = 2.28-Math.sin(u*Math.PI)*.25; s.cyl(.02,.02,.18,lx,y+.16,k0.z+.46,'#3a2a22',{n:4}); s.ball(.13,lx,y+.06,k0.z+.46,['#ffd75e','#ff8f6b','#8fd6ee'][i%3],{lod:1,sy:1.15}); }
    // Rótulo: un cartel de madera con lo de la casa
    { const y = 2.62, z = -9.12; s.box(2.7,.98,.16,x,y,z,'#a56b3f',{r:.2}); s.box(2.42,.72,.18,x,y+.13,z+.02,'#fff6e6',{r:.16}); s.ball(.23,x,y+.47,z+.13,'#ffc93c',{sy:1.25,sz:.5}); for (const t of [-1,1]) { s.ball(.12,x+t*.62,y+.52,z+.13,'#ffcf33',{sy:1.7,sz:.6}); s.ball(.11,x+t*.62,y+.35,z+.15,'#6dbb3c',{sz:.6}); s.ball(.1,x+t*1.03,y+.47,z+.12,'#ff7fa5',{lod:1,sz:.5}); s.ball(.05,x+t*1.03,y+.47,z+.17,'#ffe07a',{lod:1}); } }
    // Lo que gana al agrandarla: macetas, luego barriles, luego luces y flores colgantes, y al final banderas y dorados
    for (const t of [-1,1]) pot(s,x+t*(w/2+.62),-7.75,['#ff7fa5','#ffc93c'][t>0?1:0],up);
    if (up) for (const t of [-1,1]) { const bx = x+t*(w/2+.75); s.cyl(.34,.34,.72,bx,0,-8.75,'#a56b3f',{n:12,dark:.2}); for (const y of [.12,.5]) s.cyl(.365,.365,.07,bx,y,-8.75,'#6b7280',{n:12}); for (let i=0;i<7;i++) s.ball(.12,bx+Math.sin(i*1.05)*(i?.19:0),.78+(i?0:.09),-8.75+Math.cos(i*1.05)*(i?.19:0),t<0?'#e2402f':'#ff9a1f',{lod:1}); }
    if (up>1) for (let i=0;i<13;i++) s.ball(.075,k0.x0-.2+i*(w+.4)/12,2.5-Math.abs(Math.sin(i/12*Math.PI*3))*.2,-9.2,['#ffe9a3','#ffd24a'][i%2],{lod:1});
    if (up>2) for (const t of [-1,-.33,.33,1]) { const fx0 = x+t*(w/2+.1); s.cyl(.015,.015,.3,fx0,2.35,-9.25,'#6a4a2c',{n:4}); s.ball(.2,fx0,2.27,-9.25,'#5fae3a',{lod:1,sy:.7}); for (let i=0;i<4;i++) s.ball(.075,fx0+Math.sin(i*1.6)*.15,2.3,-9.25+Math.cos(i*1.6)*.15,['#ff7fa5','#ffffff','#ffc93c','#b48cf2'][i],{lod:1}); }
    if (up>3) for (const t of [-1,1]) { const px = x+t*(w/2+.42); s.cyl(.04,.04,1.1,px,3.4,-10.35,'#fffaf0',{n:6}); s.ball(.11,px,4.55,-10.35,'#ffd24a',{lod:1}); s.box(.7,.42,.04,px+.36,4.05,-10.35,t<0?'#ffd24a':'#ff8f6b',{r:.02}); }
    s.cyl(.55,.55,.1,POS.coins.x,.55,POS.coins.z-.55,'#c98b4b',{n:16}); s.cyl(.12,.2,.55,POS.coins.x,0,POS.coins.z-.55,'#8a5a38',{n:8}); gourmet(s); return s; }},
  // Las encinas van con la dehesa de los ibéricos
  caminos:{key:() => [S.caminos.v,Place.key,S.sur,S.dehesa,FABS.map(k => S.fab[k].on).join(''),S.obrador,S.pen,S.bees.length>0,HERDS.map(h => S.herd[h].on).join('')], make() { const b = new Build(); senderos(b); return b; }},
  encinas:{u:'iber', key:() => [S.dehesa], make() { const d = new Build(); if (S.dehesa) OAKS.forEach((_,i) => { const o = Place.hm(OAKS[i]); oak(d,o.x,o.z); }); return d; }},
  bee:{u:'bee', key:() => [S.bees.length,J(S.own.bee),Sim.look(S,'bee').t,medals('bee')], make() { const p = new Build(); const lk = Sim.look(S,'bee').t; S.bees.forEach((_,i) => { const o = BEES[i], c = ['#ffd75e','#8fd6ee','#ffb3c8','#b9e58a'][i]; for (const s of [-1,1]) p.box(.1,.3,.5,o.x+s*.28,0,o.z,'#8a5a38',{r:.02}); p.box(.82,.42,.66,o.x,.28,o.z,c,{r:.05,dark:.15}); p.box(.78,.34,.62,o.x,.7,o.z,'#fff6e6',{r:.05}); const m = S.own.bee.mas; for (let j=0;j<m;j++) p.box(.8,.16,.64,o.x,1.04+j*.17,o.z,j%2?'#fff6e6':c,{r:.04}); p.box(.96,.1,.8,o.x,1.03+m*.17,o.z,'#8f98a8',{r:.04}); for (let j=0;j<S.own.bee.ritmo;j++) flower(p,o.x-.7+(j%4)*.45,o.z-.55-(j>>2)*.25,['#ffd84a','#ff7fa5','#b48cf2'][j%3]); if (lk) { p.box(1.15,.1,.95,o.x,.17,o.z,'#a56b3f',{r:.03}); p.ball(.09,o.x,1.2+m*.17,o.z,lk>2?'#ffd24a':'#fff6e6',{lod:1}); } if (lk>1) { const y = 1.75+m*.17; for (const s of [-1,1]) p.box(.12,y+.1,.12,o.x+s*.72,0,o.z-.52,'#fffaf0',{r:.02}); p.roof(1.8,.75,.32,o.x,y+.05,o.z-.55,c,{wall:'#fff6e6',in:.2}); /* tejadillo por detrás: la colmena no se tapa */  for (let j=0;j<5;j++) p.ball(.1,o.x-.72+j*.36,y+.06,o.z-.17,lk>2?['#ff7fa5','#ffffff','#ffc93c'][j%3]:'#6dbb3c',{lod:1}); } if (lk>2) for (const s of [-1,1]) { for (let j=0;j<5;j++) p.ball(.12,o.x+s*.74,.2+j*.36,o.z-.42,j%2?'#6dbb3c':'#5fae3a',{lod:1}); for (let j=0;j<3;j++) p.ball(.08,o.x+s*.74,.4+j*.5,o.z-.31,['#ff7fa5','#ffc93c','#b48cf2'][j],{lod:1}); } p.box(.4,.07,.05,o.x,.36,o.z+.34,'#3a2a22',{r:.02}); p.box(.5,.04,.16,o.x,.3,o.z+.4,'#8a5a38',{r:.01}); for (let j=0;j<3;j++) flower(p,o.x-.6+j*.6,o.z+.75+(j%2)*.12,['#b48cf2','#ff7fa5','#ffffff'][j]); }); if (S.bees.length) plaque(p,'bee',-13.4,3.2); return p; }},
  };
  DATA.plots.forEach((o,i) => { PART['maiz'+i] = {u:'maiz'+i, key:() => [S.tiles.length>i*12,J(S.tierra[i]),i?0:Math.max(...S.tierra.map(t => t.abono))], make() { const p = new Build(); if (!i) compost(p); const cx = o.x+TILE*1.5, cz = o.z+TILE, L = S.tierra[i]; if (i*12<S.tiles.length) { land(p,o,L); p.flat(cx,cz,TILE*4+.5,TILE*3+.5,.4,.03,['#8f5a36','#7a4728','#64371d','#583019','#4c2915','#402211'][L.abono]); for (let r=0;r<3;r++) p.box(TILE*4+.1,.16,.72,cx,-.02,o.z+r*TILE,['#a86c42','#8f5631','#784423','#6b3c1f','#5e341b','#512c17'][L.abono],{r:.08}); if (L.abono) for (let r=0;r<4+L.abono*3;r++) p.ball(.06,cx-2.2+(r*.49)%4.5,.15,o.z+(r%3)*TILE+.28,'#e3c98a',{lod:1,sy:.6}); } else if (Math.abs(cx)<14) { p.flat(cx,cz,TILE*4+.3,TILE*3+.3,.4,.028,'#a4d765'); for (const s of [-1,1]) for (const t of [-1,1]) p.box(.12,.5,.12,cx+s*2.4,0,cz+t*1.8,'#c98b4b',{r:.03}); } return p; }}; });
  for (const h of HERDS) PART[h] = {u:h, key:() => [S[DATA.herd[h].land],S.herd[h].on,J(S.up[h]),J(S.own[h]),medals(h)], make() { const d = new Build(); if (S.sur) south(d,h); return d; }};

  // Talleres: cada uno es un edificio distinto, no una caseta con otra máquina. t es la fase (0 a 3) y vel y esp, sus dos mejoras: las tres se ven.
  // Lo que entra se deja en IN y lo hecho en OUT; las dos quedan siempre delante y despejadas
  const IN = {telar:[16.75,.5,2.1], horno:[17,.46,2.2], conservas:[17.5,.86,1.3], queseria:[18.72,.46,2.2]}, OUT = {telar:[19.65,.8,2.1], horno:[19.75,.8,2.2], conservas:[19.85,.8,2.12], queseria:[19.95,.8,2.2]};
  const TINTE = Object.fromEntries(Object.entries(DATA.tinte).map(([k,o]) => [k,o.c])), RISCO = ['#c9c2b6','#aca395','#ddd6ca'];
  const mesa = (b,k,w,c='#a56b3f',c2='#f0c98c') => { const [x,,z] = OUT[k]; for (const s of [-1,1]) for (const q of [-1,1]) b.box(.09,.62,.09,x+s*(w/2-.1),.1,z+q*.25,c,{r:.02}); b.box(w,.08,.74,x,.71,z,c2,{r:.03}); b.box(w-.12,.14,.05,x,.58,z+.31,c,{r:.02}); }, cajon = (b,k,w=1.1) => { const [x,,z] = IN[k]; b.box(w,.34,.66,x,.1,z,'#c98b4b',{r:.04}); b.box(w-.14,.04,.52,x,.41,z,'#8a5a38',{r:.02}); for (const s of [-1,1]) b.box(w+.02,.06,.03,x,.27,z+s*.33,'#a56b3f',{r:.01}); };
  const cono = (b,x,z,r,y,h,L,n=12) => L.forEach((c,i) => { const m = L.length, a = r*(1-i/m), e = r*(1-(i+1)/m); b.cyl(a,Math.max(.02,e),h/m+.02,x,y+h/m*i,z,c,{n}); });
  const flores = (b,x0,x1,z,n=6) => { for (let i=0;i<n;i++) { const x = x0+(x1-x0)*i/(n-1); b.ball(.12,x,.14,z,'#5cae3e',{lod:1}); b.ball(.07,x+.03,.26,z+.04,['#ff7fa5','#ffc93c','#ffffff'][i%3],{lod:1}); } };
  const FABD = {
    // Telar: casita con tejado de carpa y un ovillo gigante, tendedero de telas teñidas al lado
    telar(b,f,t) {
      const w = t ? '#fff0ff' : '#d3a062', c1 = t ? '#b48cf2' : '#c98b4b', c2 = t ? '#fff6e6' : '#dda868'; b.flat(18.3,1.45,4.9,2.9,.8,.034,'#efd198'); b.cyl(1.32,1.32,.12,17.4,0,1.25,t>1?'#c9c2b6':'#d9a566',{n:22}); b.box(2.5,.08,2.5,19.3,0,1.25,'#cf9858',{r:.05});
      b.cyl(.98,.98,1.75,17.35,.1,.95,w,{n:18,dark:.12}); b.cyl(1,1,.4,17.35,.1,.95,t>1?'#b7ada0':c1,{n:18}); b.box(1.25,1.3,.5,17.4,.12,1.75,'#5d4a63',{r:.12}); for (const s of [-1,1]) { b.box(.12,1.5,.12,17.4+s*.68,.1,1.98,'#8a5a38',{r:.03}); b.box(.34,1.05,.06,17.4+s*.52,.45,2.02,c1,{r:.06,rz:s*.1}); }
      cono(b,17.35,.98,1.36,1.8,1.25,[c1,c2,c1,c2,c1]); for (let i=0;i<12;i++) { const a = i/12*Math.PI*2; b.ball(.16,17.35+Math.cos(a)*1.3,1.8,.98+Math.sin(a)*1.3,i%2?c2:c1,{lod:1,sy:.9}); }
      if (t) { const y = 3.2+(t>2?.12:0), r = [0,.34,.4,.52][t]; b.ball(r,17.35,y,.98,'#ff7fa5',{lod:2}); for (let i=0;i<4;i++) b.cyl(r*1.02,r*1.02,.05,17.35,y-.025,.98,'#ff9ec0',{n:16,rx:i*.8,rz:.6-i*.5}); for (const s of [-1,1]) { b.cyl(.035,.035,r*3.1,17.35,y-r*1.4,.98,'#c98b4b',{n:6,rz:s*.75}); b.ball(.08,17.35-s*r*1.08,y+r*1.18,.98,'#ffc93c',{lod:1}); } }
      for (const x of [18.75,20.45]) { b.box(.1,1.9+t*.1,.1,x,.05,.5,'#8a5a38',{r:.03}); b.ball(.1,x,1.98+t*.1,.5,t>2?'#ffc93c':'#c98b4b',{lod:1}); } b.box(1.8,.04,.04,19.6,1.82,.5,'#fff6e6',{r:.01}); if (f.esp>1) { for (const x of [18.75,20.45]) b.box(.1,1.4,.1,x,.05,1.1,'#8a5a38',{r:.03}); b.box(1.8,.04,.04,19.6,1.32,1.1,'#fff6e6',{r:.01}); }
      for (let i=0;i<=f.vel;i++) { b.cyl(.13,.13,.3,18.72,.16+i*.31,1.62,Object.values(TINTE)[i],{n:12}); b.cyl(.17,.17,.04,18.72,.13+i*.31,1.62,'#8a5a38',{n:12}); } b.cyl(.17,.17,.04,18.72,.44+f.vel*.31,1.62,'#8a5a38',{n:12});
      if (t>1) piedras(b,18.75,20.4,2.62,.02,1); if (t>2) flores(b,18.9,20.3,.12,7); cajon(b,'telar',1.05); mesa(b,'telar',1.4,'#a56b3f',t?'#e7d6ff':'#f0c98c');
    },
    // Molino y horno: torre de piedra con aspas y, al lado, el horno de cúpula en el patio
    horno(b,f,t) {
      const c = ['#d3a062','#fff3dd','#fff3dd','#fff6e6'][t], c2 = t ? '#d9662f' : '#a86a36'; b.flat(18.3,1.45,4.9,2.9,.4,.034,'#e6cfa4'); for (let i=0;i<5;i++) for (let j=0;j<3;j++) b.box(.86,.09,.82,16.5+i*.9,0,.45+j*.86,['#d9a98a','#cf9b7b','#e0b699'][(i*2+j)%3],{r:.03});
      const H = 2.3+t*.16; b.cyl(.86,.62,H,17,.08,.88,c,{n:18,dark:.12}); if (t!==0) { b.cyl(.9,.86,t>1?.75:.4,17,.08,.88,RISCO[0],{n:18}); for (let i=0;i<9;i++) { const a = i/9*Math.PI; b.box(.3,.2,.08,17+Math.cos(a)*.87,.18+(i%2)*.24,.88+Math.sin(a)*.87,RISCO[i%3],{r:.04,ry:Math.PI/2-a}); } } b.box(.46,.8,.12,16.95,.1,1.68,'#8a5a38',{r:.08}); b.box(.3,.34,.1,17.35,1.35,1.55,'#5d4a63',{r:.06}); cono(b,17,.88,.8,H+.06,.85,t?[c2,'#e98a5c',c2]:['#c98b4b','#dda868'],14); if (t>2) b.ball(.13,17,H+1,.88,'#ffc93c',{lod:1});
      b.cyl(.09,.09,.75,17,H-.42,1.35,'#5b3a29',{n:8,rx:Math.PI/2}); const o = t>1?'#c9654a':'#d98a62'; b.cyl(1,1.02,.42,19,.08,.92,t>1?RISCO[0]:'#b9704f',{n:22}); b.ball(.94,19,.48,.9,o,{lod:2,sy:1.02}); for (let i=0;i<7;i++) { const a = .15+i/6*(Math.PI-.3); b.box(.22,.17,.14,19+Math.cos(a)*.42,.42+Math.sin(a)*.42,1.72,['#ffe0c2','#f0c39c'][i%2],{r:.03,rz:a}); } b.ball(.38,19,.5,1.62,'#3a1c16',{lod:1,sz:.35}); b.box(1,.1,.4,19,.4,1.8,'#d8c7b1',{r:.03});
      const N = 1+(f.vel>1)+(f.vel>3); for (let i=0;i<N;i++) { const x = 19+[0,-.4,.4][i]; b.cyl(.15,.13,.75+(i?0:.25),x,1.2,.45,'#b9704f',{n:10}); b.cyl(.2,.2,.1,x,1.95+(i?0:.25),.45,'#8f5238',{n:10}); } if (t>2) for (let i=0;i<8;i++) { const a = i/8*Math.PI*2; b.ball(.09,19+Math.cos(a)*.86,.95,.9+Math.sin(a)*.86,'#ffc93c',{lod:1}); }
      for (const s of [-1,1]) for (const z of [.35,.85]) b.box(.05,.55+f.esp*.27,.05,20.32+s*.22,.08,z,'#6b7280',{r:.01}); for (let i=0;i<=f.esp;i++) { b.box(.5,.04,.6,20.32,.35+i*.27,.6,'#8f98a8',{r:.01}); for (let q=0;q<4;q++) b.ball(.1,20.2+(q%2)*.24,.44+i*.27,.46+(q>>1)*.28,'#e2a04a',{lod:1,sy:.7}); }
      cajon(b,'horno',1.2); mesa(b,'horno',1.45,'#a56b3f',t?'#ffe0c2':'#f0c98c');
    },
    // Conservas: una prensa al aire libre que mueve un burro dando vueltas y, de almacén, un tonel tumbado
    conservas(b,f,t) {
      const c = ['#c98b4b','#ffb3a0','#ffb3a0','#ff9f8a'][t], ar = t>2 ? '#ffc93c' : '#6b7280'; b.flat(18.3,1.4,4.9,3,.9,.034,'#efd198'); b.cyl(1.36,1.36,.05,17.5,.02,1.3,'#dcb877',{n:28}); b.cyl(.8,.8,.07,17.5,.02,1.3,t>1?RISCO[0]:'#c79a63',{n:22});
      b.cyl(.5,.56,.72,17.5,.08,1.3,'#a56b3f',{n:18,dark:.15}); for (let i=0;i<=Math.min(4,1+f.vel);i++) b.cyl(.545+i*.01,.55+i*.01,.055,17.5,.14+i*.13,1.3,f.vel>i&&t>1?'#ffc93c':'#6b7280',{n:18}); b.cyl(.09,.09,1.5+f.esp*.13,17.5,.7,1.3,'#8f98a8',{n:10}); for (let i=0;i<8+f.esp;i++) b.cyl(.12,.12,.04,17.5,1.35+i*.11,1.3,'#c3cad4',{n:10}); b.ball(.15,17.5,2.25+f.esp*.13,1.3,['#e8622c','#ff8a2e','#c21f3a','#a77be0','#ffc93c'][f.esp],{lod:1}); b.box(.05,.14,.05,17.5,2.36+f.esp*.13,1.3,'#5cae3e',{r:.01});
      for (const s of [-1,1]) b.box(.2,.34,1.1,19.75+s*.55,.05,.72,t>1?RISCO[1]:'#8a5a38',{r:.05}); for (let i=0;i<5;i++) { const r = [.8,.88,.92,.88,.8][i]; b.cyl(r,r,.3,19.75,.86,.12+i*.29,[c,t?'#ffc4b4':'#d99a55'][i%2],{n:20,rx:Math.PI/2}); } for (const z of [.2,.7,1.2]) b.cyl(.945,.945,.06,19.75,.98,z,ar,{n:22,rx:Math.PI/2}); b.cyl(.7,.7,.06,19.75,.98,1.43,'#5b3a29',{n:20,rx:Math.PI/2});
      for (let r=0;r<2+(t>0);r++) { const y = .56+r*.36, w = [.95,1.15,.85][r]; b.box(w,.04,.18,19.75,y,1.46,'#f0c98c',{r:.01}); for (let i=0;i<4;i++) { b.cyl(.08,.08,.17,19.75+(i-1.5)*w*.24,y+.04,1.47,['#e8622c','#c21f3a','#ffd24a','#a9b23a'][(i+r)%4],{n:9}); b.cyl(.09,.09,.04,19.75+(i-1.5)*w*.24,y+.21,1.47,'#fff6e6',{n:9}); } }
      if (t) { b.box(1.3,.36,.1,19.75,1.86,1.38,'#4f9d3c',{r:.06}); for (const [x,q] of [[-.4,'#ff8a2e'],[0,'#e2574c'],[.4,'#ffd24a']]) b.ball(.13,19.75+x,2.04,1.45,q,{lod:1}); } if (t>1) for (let i=0;i<10;i++) { const a = i/10*Math.PI*2; b.ball(.11,17.5+Math.cos(a)*1.42,.05,1.3+Math.sin(a)*1.36,RISCO[i%3],{lod:1,sy:.7}); } if (t>2) flores(b,18.95,20.5,.02,6);
      mesa(b,'conservas',1.35,'#a56b3f',t?'#ffe3d9':'#f0c98c');
    },
    // Quesería: una cueva de queso bajo un montículo de hierba y la caldera de cobre al fuego
    queseria(b,f,t) {
      const w = ['#d3a062','#ffffff','#eef6f8','#ffffff'][t]; b.flat(18.3,1.45,4.9,2.9,.9,.034,'#efd198'); b.ball(1.3,19.4,.05,.72,'#6fbf4a',{lod:2,sx:.98,sy:1.42,sz:.74}); b.ball(.5,18.45,.05,.5,'#63b03f',{lod:1,sy:1.1}); b.ball(.42,20.3,.05,.62,'#7cca55',{lod:1,sy:1.2,sx:.7}); for (const [x,y,z] of [[18.9,1.62,.95],[20,1.5,.9],[19.3,1.85,.55]]) b.ball(.08,x,y,z,'#fff6e6',{lod:1});
      b.cyl(.98,.98,.16,19.4,.72,1.5,w,{n:22,rx:Math.PI/2}); b.box(1.96,.8,.16,19.4,.05,1.5,w,{r:.02}); b.cyl(.76,.76,.1,19.4,.75,1.57,'#4a3a32',{n:20,rx:Math.PI/2}); b.box(1.52,.75,.1,19.4,.08,1.57,'#4a3a32',{r:.02}); if (t>1) for (let i=0;i<9;i++) { const a = i/8*Math.PI; b.box(.32,.24,.2,19.4+Math.cos(a)*.95,.68+Math.sin(a)*.95,1.54,RISCO[i%3],{r:.05,rz:a+Math.PI/2}); }
      for (let r=0;r<4;r++) { const ww = [1.45,1.45,1.35,.95][r], y = .3+r*.32, n = [4,4,4,2][r]; b.box(ww,.045,.24,19.4,y,1.66,'#f0c98c',{r:.01}); for (let i=0;i<n;i++) if ([1,1,2,0][r]*4+i<5+f.esp*2+(r<2?4*0:0)||r===0) b.cyl(.14,.14,.17,19.4+(i-(n-1)/2)*.33,y+.045,1.68,['#ffcf4a','#f6ecd0','#e8a83a'][(i+r)%3],{n:12}); }
      for (let i=0;i<=f.vel;i++) { const x = 16.2+(i%3)*.36, z = .35+Math.floor(i/3)*.4; b.cyl(.15,.15,.42,x,.05,z,i===4?'#ffc93c':'#aeb8c4',{n:12}); b.cyl(.09,.13,.1,x,.47,z,'#8f98a8',{n:10}); b.cyl(.11,.11,.05,x,.57,z,t?'#3f8fbf':'#6b7280',{n:10}); }
      for (let i=0;i<9;i++) { const a = i/9*Math.PI*2; b.ball(.16,17.3+Math.cos(a)*.68,.12,1.35+Math.sin(a)*.62,t>1?RISCO[i%3]:['#a39a8d','#8f877b'][i%2],{lod:1,sy:.8}); } const cu = t>2 ? '#f0b429' : '#c9713a'; b.cyl(.4,.62,.62,17.3,.3,1.35,cu,{n:20,dark:.15}); b.cyl(.66,.66,.08,17.3,.88,1.35,t>2?'#ffd766':'#e98f55',{n:20}); b.cyl(.56,.56,.02,17.3,.95,1.35,'#fffdf4',{n:20}); for (const s of [-1,1]) b.box(.09,1.75,.09,17.3+s*.85,.05,1.2,'#8a5a38',{r:.03}); b.box(1.95,.1,.1,17.3,1.76,1.2,'#8a5a38',{r:.03});
      if (t) { const y = 2+(t>2?.1:0); b.cyl(.42,.42,.26,19.4,1.62+y-1.62,1.2,'#ffcf4a',{n:18,rx:Math.PI/2-.25}); for (const [x,q] of [[-.15,.1],[.16,-.05],[0,-.2]]) b.ball(.08,19.4+x,y+.13+q,1.36,'#e8a83a',{lod:1,sz:.5}); } if (t>2) flores(b,18.6,20.4,.02,7); if (t>1) { b.cyl(.13,.13,.6,20,1.5,.5,RISCO[1],{n:10}); b.cyl(.18,.18,.08,20,2.1,.5,RISCO[0],{n:10}); }
      { const [x,,z] = IN.queseria; b.box(.9,.34,.66,x,.1,z,'#8fc7dd',{r:.05}); b.box(.78,.04,.54,x,.41,z,'#5b97b0',{r:.02}); } mesa(b,'queseria',1.3,'#a56b3f',t?'#dff2fa':'#f0c98c');
    },
    // Secadero: una torre de madera abierta al viento. Cada fila de ganchos es un piso más
    sierra(b,f,t) {
      const F = Math.ceil(DATA.fab.sierra.up.v[f.esp]/8), P1 = .82, H = .55+F*P1, w = t ? '#b98a5e' : '#d3a062', os = t ? '#5b4636' : '#a56b3f'; b.flat(18.3,1.45,4.9,2.9,.4,.034,'#d9cfb8'); b.box(4.5,.42,2.1,18.3,0,1.1,RISCO[0],{r:.08}); for (let i=0;i<10;i++) b.ball(.24,16.2+i*.47,.2,2.1,RISCO[i%3],{lod:1,sz:.4,sx:1.15,sy:.8}); if (t>1) for (let i=0;i<8;i++) b.ball(.24,16.4+i*.54,.5,.12,RISCO[i%3],{lod:1,sz:.6});
      for (let i=0;i<14;i++) b.box(.2,H-.1,.07,16.25+i*.315,.4,.3,i%2?w:(t?'#a97c52':'#c79a63'),{r:.02}); for (const x of [16.2,20.4]) for (const z of [.3,1.75]) b.box(.16,H+.05,.16,x,.4,z,os,{r:.03}); for (const s of [-1,1]) for (let r=0;r<F*3;r++) b.box(.06,.12,1.35,18.3+s*2.1,.62+r*.33,1.02,w,{r:.02,rz:s*.35});
      for (let r=0;r<F;r++) { const y = .42+(r+1)*P1; b.box(4.4,.1,.14,18.3,y+.02,1.75,os,{r:.02}); b.cyl(.035,.035,4.1,18.3,y-.17-2.05,1.66,'#8f98a8',{n:8,rz:Math.PI/2}); if (r<F-1) b.box(4.3,.07,.7,18.3,y+.08,.62,'#c98b4b',{r:.02}); }
      const y = .45+H, c = t ? '#6e7887' : '#c98b4b', c2 = t ? '#8a95a5' : '#b87a3f'; for (const s of [-1,1]) for (let i=0;i<3;i++) b.box(4.95,.12,.62,18.3,y+.1+i*.28,.86+s*(.8-i*.3),[c,c2][i%2],{r:.04,rx:s*.75}); b.box(4.95,.14,.2,18.3,y+.94,.86,t>2?'#ffc93c':c,{r:.05}); if (t>2) for (let i=0;i<9;i++) b.ball(.14,16.2+i*.52,y+1.06,.86,'#ffffff',{lod:1,sy:.5}); for (const s of [-1,1]) b.box(.1,.5,1.1,18.3+s*2.2,y+.05,1.02,w,{r:.03});
      for (let i=0;i<f.vel;i++) { const x = 16.9+i*.93; b.cyl(.3,.3,.08,x,y+.36,1.6,os,{n:14,rx:Math.PI/2-.75}); } b.cyl(.28,.22,.3,16.65,.42,1.75,'#fff6e6',{n:14}); b.ball(.2,16.65,.72,1.75,'#ffffff',{lod:1,sy:.5}); b.box(.5,.06,.5,16,.02,2.5,'#c98b4b',{r:.02});
    },
  };
  for (const k of FABS) PART['fab_'+k] = {u:k, key:() => [S.fab[k].on,S.fab[k].vel,S.fab[k].esp], make() { const b = new Build(); if (S.fab[k].on) FABD[k](b,S.fab[k],Sim.look(S,k).t); return b; }};

  // Al empezar se hace todo; después, una parte por imagen y mirando qué ha cambiado unas pocas veces por segundo
  let made = {}, turn = 0, puestas = '';
  function colocar() { if (puestas===Place.key+'|') return; puestas = Place.key+'|'; for (const k in PART) if (PART[k].u&&made[k]) { const o = sitio(PART[k].u), g = made[k].g; g.position.set(o.x,o.y,o.z); g.rotation.y = o.r; } }
  // Los colores elegidos para cada parte. La ampliación del granero y las vallas de fuera están repartidas en varias
  const DE = {resto:['granero','finca'], sur:['','finca'], tienda:['','finca']}, tinta = k => { const c = DE[k]||[PART[k].c||PART[k].u,PART[k].c||PART[k].u]; return [Decora.color(S,'t',c[0]),Decora.color(S,'f',c[1]),k==='granero'||k==='resto' ? gran() : 0]; };
  function rebuild() {
    const all = !sig; if (!all&&++turn%6) return; sig = 'x'; for (const k in PART) { if (plan&&(plan.k?!PART[k].u:plan.cam&&(k!=='caminos'||++lento%(Object.keys(S.caminos.c).length>500?5:1)))) continue; // con muchos caminos, al pintar se rehacen menos a menudo
      const D = tinta(k), n = J([PART[k].key(),D]), o = made[k]; if (!all&&o&&o.n===n) continue; if (o) drop(o.g); Place.home(); Build.tejado = D[0]; Build.valla = D[1]; const g = PART[k].make().parts(); Build.tejado = Build.valla = null; Place.use(S); farm.add(g); made[k] = {n,g}; puestas = ''; if (!all) { turn = 5; return; } }
  }

  // ---- Interiores ----
  function interiors() {
    for (const id in ROOMS) {
      const r = ROOMS[id], sc = new T.Scene(), b = new Build(), h = id==='house', w = r.x*2, d = r.z*2; sc.background = new T.Color(h?'#5d4a63':id==='obrador'?'#2f5b58':'#4b3b3a');
      const ob = id==='obrador'; if (!h) {
      const f = ['#c79a63','#bb8d57']; for (let i=0;i<d/.6;i++) b.box(w+.3,.2,.58,0,-.2,-r.z+.3+i*.6,f[i%2],{r:.02});
      const wc = ob ? '#ffe3a8' : '#c65a4c', wt = ob ? '#3f8f8a' : '#8e3f36'; b.box(w+.6,3,.3,0,0,-r.z-.15,wc,{r:.05}); for (const s of [-1,1]) b.box(.3,3,d+.3,s*(r.x+.15),0,0,wc,{r:.05,dark:.1}); b.box(w,.35,.1,0,0,-r.z+.05,wt,{r:.03}); b.box(w+.62,.18,.36,0,2.95,-r.z-.15,wt,{r:.04}); }
      if (h) {
      } else if (id==='obrador') {
        b.box(12.2,.9,.12,0,0,-3.12,'#ffffff',{r:.02}); for (let i=0;i<17;i++) b.box(.04,.9,.14,-5.76+i*.72,0,-3.11,'#cfe6e8',{r:.01});
        // Quesera: cuba con su mesa. Embutidora: tolva, manivela y mesa
        b.cyl(.72,.8,1.05,-2.7,0,-2.55,'#c98b4b',{n:18,dark:.2}); for (const y of [.18,.75]) b.cyl(.82,.82,.09,-2.7,y,-2.55,'#8f98a8',{n:18}); b.cyl(.68,.68,.04,-2.7,1.03,-2.55,'#ffffff',{n:18}); b.box(1.25,.85,.85,-1.15,0,-2.65,'#fff6e6',{r:.05}); b.box(1.35,.1,.95,-1.15,.85,-2.63,'#d99a55',{r:.04});
        b.box(1.2,.85,.85,1.55,0,-2.65,'#8f98a8',{r:.05}); b.box(.75,.55,.6,1.55,.85,-2.65,'#e2574c',{r:.12}); b.cyl(.14,.38,.35,1.55,1.4,-2.65,'#dfe6ee',{n:14}); b.cyl(.1,.1,.3,1.95,1.05,-2.55,'#dfe6ee',{n:10,rz:-1.57}); b.box(1.25,.85,.85,3.2,0,-2.65,'#fff6e6',{r:.05}); b.box(1.35,.1,.95,3.2,.85,-2.63,'#d99a55',{r:.04});
        b.box(2.6,.1,.42,-2,2,-3.0,'#a56b3f',{r:.03}); for (let i=0;i<5;i++) b.cyl(.19,.19,.16,-3+i*.5,2.1,-3,['#ffcf4a','#ffe08a'][i%2],{n:14}); b.box(2.6,.08,.08,2.3,2.5,-2.95,'#8a5a38',{r:.03}); for (let i=0;i<6;i++) { b.ball(.07,1.3+i*.4,2.28,-2.95,'#b8362c',{lod:1,sy:2.2}); b.ball(.07,1.3+i*.4,1.98,-2.95,'#c9443a',{lod:1,sy:2.2}); }
        // Secadero: armario abierto con barras
        for (const x of [4.15,5.75]) b.box(.14,2.5,.9,x,0,-2.7,'#8a5a38',{r:.03}); b.box(1.8,.14,1,4.95,2.45,-2.7,'#a56b3f',{r:.04}); b.box(1.5,2.3,.08,4.95,.1,-3.1,'#6a4a33',{r:.02}); b.box(1.6,.5,.9,4.95,0,-2.7,'#c98b4b',{r:.05}); b.box(1.5,.07,.07,4.95,2.1,-2.65,'#dfe6ee',{r:.02});
        for (const [x,z] of [[-3.8,1.6],[-3.3,2.1]]) { b.cyl(.24,.22,.6,x,0,z,'#aeb8c4',{n:12}); b.cyl(.13,.13,.14,x,.6,z,'#8f98a8',{n:10}); } b.box(1,.7,.8,3.6,0,1.8,'#c98b4b',{r:.05});
      } else {
        // Estanterías, balas de paja y banco de trabajo
        b.box(1.05,.12,4.2,-4.4,.5,-.5,'#d99a55'); b.box(1.05,.12,4.2,-4.4,1.3,-.5,'#d99a55'); for (const z of [-2.5,-.5,1.5]) b.box(1.1,1.9,.12,-4.4,0,z,'#a56b3f',{r:.03});
for (const y of [.42,1.12,1.82]) { b.box(6.3,.1,.8,.2,y,-3.1,'#d99a55',{r:.03}); b.box(6.3,.14,.06,.2,y+.06,-2.72,'#c98b4b',{r:.02}); } for (const x of [-2.95,-.85,1.25,3.35]) b.box(.12,2.3,.84,x,0,-3.1,'#a56b3f',{r:.03}); // un mueble con todo lo guardado
        b.box(1.1,.9,2.4,4.45,0,.2,'#8f98a8',{r:.05}); b.box(1.25,.14,2.6,4.42,.88,.2,'#d99a55',{r:.04}); b.box(.5,.14,.2,4.3,1.03,-.4,'#e2574c',{r:.04}); b.box(.12,.1,.7,4.4,1.03,.4,'#a56b3f',{r:.03}); b.box(.34,.2,.2,4.4,1.03,.75,'#5a5f6e',{r:.04}); b.box(.08,1.2,2.2,4.92,1.5,.2,'#a56b3f',{r:.03}); [['#5a5f6e',-.5],['#e2574c',0],['#ffc64d',.5],['#5a5f6e',.95]].forEach(([c,z]) => { b.box(.07,.6,.09,4.84,1.75,z,'#c98b4b',{r:.02}); b.box(.1,.2,.3,4.84,2.25,z,c,{r:.03}); });
        [[-3.9,2.7],[-2.6,2.9],[-3.3,2.8,.85],[3.6,2.6],[4.3,2.4,.85]].forEach(([x,z,y=0]) => { b.box(1.2,.85,.85,x,y,z,'#edc85f',{r:.14,ry:rnd()*.3}); b.box(.08,.87,.88,x-.25,y,z,'#d3a840',{r:.03}); b.box(.08,.87,.88,x+.25,y,z,'#d3a840',{r:.03}); });
        for (let i=0;i<50;i++) b.box(.3,.015,.04,(rnd()-.5)*8,.004,(rnd()-.5)*6,'#f0d684',{ry:rnd()*3,r:.005}); for (const x of [-3.4,0,3.4]) b.box(.2,3,.12,x,0,-3.55,'#8e3f36',{r:.03});
      }
      if (!h) { b.box(1.9,.05,.8,0,0,r.z-.25,'#58b947',{r:.02}); b.box(1.6,.055,.55,0,0,r.z-.25,'#7bd267',{r:.02}); sc.add(b.mesh()); }
      sc.add(new T.HemisphereLight('#fff4e2','#a98a72',1.45)); const l = new T.DirectionalLight('#ffdca6',2.7); l.position.set(4,11,7); l.castShadow = true; l.shadow.mapSize.setScalar(1024); Object.assign(l.shadow.camera,h?{left:-10,right:10,top:9,bottom:-9,near:1,far:30}:{left:-7,right:7,top:7,bottom:-7,near:1,far:26}); l.shadow.normalBias = .03; sc.add(l); rooms[id] = sc; pz.cuarto(id,sc,r);
    }
  }

  // Dibujos de la pared y del suelo. Formas planas y de pocas caras: van pegadas y no se nota
  const _t1 = new T.Color(), tono = (c,f) => { _t1.set(c); const h = {}; _t1.getHSL(h); _t1.setHSL(h.h,h.s,Math.max(0,Math.min(1,h.l*f))); return '#'+_t1.getHexString(); }, CAJA = new T.BoxGeometry(1,1,1); CAJA.userData.caja = 1;
  function baldosas(b,t,X,Z,c) {
    const caja = (x,z,w,d,ry,k) => b.add(CAJA,xf(x,-.1,z,0,ry,0,w,.2,d),k), c2 = t===2 ? '#fff6e6' : tono(c,.9); b.add(CAJA,xf(0,-.13,0,0,0,0,X*2+.3,.2,Z*2+.3),tono(c,.68));
    if (t<3) { const n = Math.round(X*2/.8), m = Math.round(Z*2/.8), a = X*2/n, e = Z*2/m, j = t===2?0:.04; for (let i=0;i<n;i++) for (let k=0;k<m;k++) caja(-X+a*(i+.5),-Z+e*(k+.5),a-j,e-j,0,(i+k)%2?c2:c); return; }
    const l = .96, h = .32, T3 = [c,tono(c,.92),tono(c,1.05)]; for (let i=0;i*l<X*2;i++) for (let k=0;k*h<Z*2+.3;k++) { const s = i%2?1:-1, x = -X+l*(i+.5), z = -Z+h*(k+.5); caja(Math.min(X-l/2,x),Math.min(Z-h*.6,Math.max(-Z+h*.6,z)),l*.98,h*.92,s*.18,T3[(i*2+k)%3]); }
  }
  function papel(b,t,X,Z,c,wt) {
    const g = new T.CircleGeometry(1,9), k = tono(c,.86), k2 = tono(c,1.12), z = -Z+.012, pon = (x,y,r,q,o=0) => b.add(g,xf(x,y,z+o,0,0,0,r,r,1),q), lado = (s,Q,y,r,q) => b.add(g,xf(s*(X-.012),y,Q,0,-s*Math.PI/2,0,r,r,1),q);
    if (t===5) { const n = Math.round(X*2/.42), a = X*2/n; for (let i=0;i<n;i++) b.box(a-.03,1.5,.03,-X+a*(i+.5),.32,-Z+.005,i%2?'#c98b4b':'#bd7f42',{r:.01}); b.box(X*2,.1,.07,0,1.8,-Z+.02,'#a56b3f',{r:.02}); for (const s of [-1,1]) b.box(.03,1.5,Z*2,s*(X-.005),.32,0,'#b97b40',{r:.01}); return; }
    const forma = (P,s) => { if (t===2) P(0,0,.085,k2); else if (t===3) { for (let i=0;i<5;i++) P(Math.sin(i*1.257)*.075,Math.cos(i*1.257)*.075,.05,s?'#ff9fbf':'#ffffff'); P(0,0,.045,'#ffc93c',.002); } };
    if (t===4) { for (let i=0;i<X*2/.55;i++) for (let j=0;j<5;j++) b.add(CAJA,xf(-X+.3+i*.55,.62+j*.52,-Z+.004,0,0,.785,.2,.2,.012),(i+j)%2?k:k2); return; }
    for (let i=0;i<X*2/.5;i++) for (let j=0;j<6;j++) { const x = -X+.28+i*.5+(j%2)*.25, y = .58+j*.42; if (x<X-.1) forma((u,v,r,q,o) => pon(x+u,y+v,r,q,o),(i+j)%2); }
    for (const s of [-1,1]) for (let i=0;i<Z*2/.5;i++) for (let j=0;j<6;j++) { const q0 = -Z+.28+i*.5+(j%2)*.25, y = .58+j*.42; if (q0<Z-.1) lado(s,q0,y,t===2?.085:.08,t===2?k2:(i+j)%2?'#ff9fbf':'#ffffff'); }
  }

  // La casa por dentro. Las paredes se rehacen al cambiar de fase o de color; cada mueble es una pieza aparte para poder arrastrarlo
  function sala(b) {
    const f = S.casa.f, {x:X,z:Z} = Casa.F[f], w = X*2, d = Z*2, C = k => Casa.P[k].c[S.casa.p[k]], ruin = f<1, wc = ruin ? '#b9ad98' : C('papel'), wt = ruin ? '#8f7a62' : f>4 ? '#ffe9b0' : '#fff6e6', fl = ruin ? '#a98a68' : C('suelo'), dib = ruin ? 0 : S.casa.p.dibujo||0, losa = ruin ? 0 : S.casa.p.losa||0;
    if (losa) baldosas(b,losa,X,Z,fl); else for (let i=0;i<d/.6;i++) { const D = Math.min(.58,d-i*.6); if (ruin&&i%3===1) { b.box(w*.42,.2,D,-X+w*.21,-.2,-Z+.3+i*.6,fl,{r:.02}); b.box(w*.5,.2,D,X-w*.25,-.2,-Z+.3+i*.6,fl,{r:.02,dark:.1}); b.box(w*.1,.1,D,-X+w*.46,-.24,-Z+.3+i*.6,'#3a2f2b',{r:.01}); } else b.box(w+.3,.2,D,0,-.2,-Z+D/2+i*.6,fl,{r:.02,dark:i%2?.12:0}); }
    b.box(w+.6,3,.3,0,0,-Z-.15,wc,{r:.05}); for (const s of [-1,1]) b.box(.3,3,d+.3,s*(X+.15),0,0,wc,{r:.05,dark:.1}); b.box(w,.35,.08,0,0,-Z+.02,wt,{r:.03}); b.box(w+.62,.18,.36,0,2.95,-Z-.15,wt,{r:.04}); for (const s of [-1,1]) b.box(.06,.35,d,s*(X-.02),0,0,wt,{r:.02});
    if (!ruin&&!dib) for (let i=0;i<w/.8;i++) b.box(.07,2.6,.02,-X+.4+i*.8,.35,-Z+.005,wt,{r:.01}); if (dib>1) papel(b,dib,X,Z,wc,wt); if (f>3) { b.box(w,.1,.05,0,1.1,-Z+.02,wt,{r:.02}); for (const s of [-1,1]) { b.cyl(.2,.17,2.75,s*(X-.22),.1,-Z+.22,wt,{n:14}); b.box(.5,.18,.5,s*(X-.22),0,-Z+.22,f>4?'#ffc93c':wt,{r:.04}); b.box(.5,.18,.5,s*(X-.22),2.8,-Z+.22,f>4?'#ffc93c':wt,{r:.04}); } }
    for (const x of Casa.wins(f)) { if (ruin) { b.box(1.26,1.06,.08,x,1.47,-Z+.02,'#8f7a62',{r:.03}); b.box(1.1,.9,.1,x,1.55,-Z+.02,'#4a5a63',{r:.02}); for (let i=0;i<3;i++) b.box(1.4,.18,.06,x,1.6+i*.3,-Z+.1,['#a5794f','#8a6240'][i%2],{r:.02,rz:[.13,-.15,.08][i]}); } else { windowAt(b,x,1.55,-Z+.04,1.1,.9); b.box(1.6,.07,.07,x,2.62,-Z+.12,'#a56b3f',{r:.02}); for (const s of [-1,1]) b.box(.3,1.25,.09,x+s*.62,1.36,-Z+.1,f>4?'#e2574c':'#ffffff',{r:.04}); } }
    if (ruin) { for (const [x,y,r] of [[-.9,2.2,.5],[-.72,1.85,-.6],[-.9,1.5,.5],[1.5,2.4,-.5],[1.7,2.05,.6]]) b.box(.06,.45,.03,x,y,-Z+.01,'#7d725f',{r:.01,rz:r}); for (let i=0;i<9;i++) b.ball(.15+rnd()*.13,-X+.1,2.8-i*.24,-.9+rnd()*.4,['#5a8f3c','#6fa648'][i%2],{lod:1,sx:.4}); b.disc(.9,.9,.75,.012,'#8fb9cc'); b.disc(.75,.8,.45,.016,'#a9d2e2'); for (let i=0;i<16;i++) b.box(.12+rnd()*.16,.08,.12+rnd()*.14,(rnd()-.5)*w*.85,0,(rnd()-.5)*d*.8,['#96543f','#a39a8d','#7fae45'][i%3],{r:.03,ry:rnd()*3}); b.box(1.7,.13,.17,1.9,.1,1.9,'#6b4a33',{r:.03,ry:.5,rz:.09}); b.cyl(.2,.27,.42,.95,.0,.85,'#8f98a8',{n:14}); b.cyl(.23,.23,.02,.95,.36,.85,'#8fd6ee',{n:14}); }
    b.box(1.9,.05,.8,0,0,Z-.25,ruin?'#8a7a58':'#58b947',{r:.02}); if (!ruin) b.box(1.6,.055,.55,0,0,Z-.25,'#7bd267',{r:.02});
  }
  let shell = null, shellK = '', pieces = [], sueltos = null; const geos = {};
  const forma = (k,c) => { const id = k+'|'+c; if (!geos[id]) { const b = new Build(); if (k==='retrato') deco.retrato(b,c); else Casa.DIB[k](b,Casa.TONO[c]||Casa.TONO[0]); geos[id] = b.mesh(); } const o = geos[id].clone(); o.userData.k = id; return o; };
  const pon = (o,q,n=0) => { o.position.set(q.x,Casa.M[q.k].suelo?.004+n*.0015:0,q.z); o.rotation.y = (q.r||0)*Math.PI/2; };
  // prueba: el mueble que se está colocando, {o, ok, n: el que se levanta de su sitio}
  // libre: por dónde lo lleva el dedo; el mueble va con él, un poco levantado, y el suelo marca dónde quedaría
  let prueba = null, enMano = null; const mano = {x:0,y:0,z:0}; function amueblar(p) { if (p&&(!prueba||prueba.n!==p.n||prueba.o.k!==p.o.k)) { mano.x = p.o.x; mano.y = 0; mano.z = p.o.z; } prueba = p; if (!p) W3.mira = null; }
  function hogar() {
    const sc = rooms.house, c = S.casa, k = J([c.f,c.p.papel,c.p.suelo,c.p.dibujo,c.p.losa]); if (k!==shellK) { if (shell) { sc.remove(shell); shell.geometry.dispose(); } const b = new Build(); sala(b); shell = b.mesh(); sc.add(shell); shellK = k; view.snap = 1; }
    if (prueba&&enMano) { const l = prueba.libre, f = l ? .6 : .3; mano.x += ((l||prueba.o).x-mano.x)*f; mano.z += ((l||prueba.o).z-mano.z)*f; mano.y += ((l ? .14 : 0)-mano.y)*f; enMano.position.set(mano.x,mano.y+(Casa.M[prueba.o.k].suelo?.05:0),mano.z); }
    const v = J([c.m,prueba&&[prueba.o,prueba.ok,prueba.n]]); if (v===sueltos) return; enMano = null; sueltos = v; for (const o of pieces) sc.remove(o); pieces = []; let n = 0;
    c.m.forEach((q,i) => { if (prueba&&prueba.n===i) return; const o = forma(q.k,q.c||0); pon(o,q,Casa.M[q.k].suelo?n++:0); o.userData.n = i; sc.add(o); pieces.push(o); });
    if (prueba) { const o = forma(prueba.o.k,prueba.o.c||0); pon(o,prueba.o,30); o.position.set(mano.x,mano.y,mano.z); enMano = o; sc.add(o); pieces.push(o);
      const marca = (r,c,op) => { const g = new T.Mesh(new T.PlaneGeometry(r.x1-r.x0+.1,Math.max(.3,r.z1-r.z0+.1)),new T.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false})); g.rotation.x = -Math.PI/2; g.position.set((r.x0+r.x1)/2,.07,Math.max((r.z0+r.z1)/2,r.z0+.2)); sc.add(g); pieces.push(g); };
      marca(Casa.rect(prueba.o),prueba.ok?'#5bd24a':'#ff5a4a',.55); const e = !prueba.ok&&Casa.estorbo(S,prueba.o,prueba.n); if (e) marca(((r,m) => ({x0:r.x0-m,x1:r.x1+m,z0:r.z0-m,z1:r.z1+m}))(Casa.rect(e),.12),'#ff9a1f',.75); }
  }
  // Qué mueble hay bajo el dedo
  // El cerdo, ibérico o buey que hay bajo el dedo, con margen para no tener que afinar
  function animal(x,y) { let best = null, m = Math.max(34,W*.1); if (S.room) return null; for (const h of HERDS) if (S.herd[h].on&&DATA.herd[h].mode==='raise') for (const o of S.herd[h].a) if (!o.old) { const s = toScreen(o.x,.5,o.z), d = Math.hypot(s.x-x,s.y-y); if (s.ok&&d<m) { m = d; best = {o,h}; } } return best; }
  const ray = new T.Raycaster(); function tocar(x,y) { if (S.room!=='house') return -1; ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},cam); const h = ray.intersectObjects(pieces.filter(o => o.userData.n!==undefined),false)[0]; if (h) return h.object.userData.n; let best = -1, m = 26; S.casa.m.forEach((o,i) => { if (Casa.M[o.k].suelo||prueba&&prueba.n===i) return; const s = toScreen(o.x,Casa.M[o.k].pared?1.7:.5,o.z), d = Math.hypot(s.x-x,s.y-y); if (s.ok&&d<m) { m = d; best = i; } }); return best; } // los pequeños, con margen
  // Punto de la pared del fondo bajo el dedo
  function enPared(x,y,z) { _v.set(x/W*2-1,1-y/H*2,.5).unproject(cam).sub(cam.position); return cam.position.x+_v.x*(z-cam.position.z)/_v.z; }
  // Foto pequeña de un mueble para la tienda
  const fotos = {}; let estudio = null; const fotoAdorno = k => foto('#'+k), modelo = k => { const id = '#'+k; if (!geos[id]) geos[id] = deco.pieza(k).mesh(); return geos[id].clone(); }; function foto(k,c=0) {
    const id = k+'|'+c; if (fotos[id]) return fotos[id]; const N = 128; if (!estudio) { const s = new T.Scene(); s.add(new T.HemisphereLight('#fff8ee','#b9a08c',2.4)); const l = new T.DirectionalLight('#ffffff',2); l.position.set(3,6,5); s.add(l); const cv = document.createElement('canvas'); cv.width = cv.height = N; estudio = {s,cv,cam:new T.PerspectiveCamera(24,1,.1,50),rt:new T.WebGLRenderTarget(N,N,{samples:4})}; }
    const {s,cv,cam:q,rt} = estudio, o = k[0]==='#' ? modelo(k.slice(1)) : forma(k,c); s.add(o); o.geometry.computeBoundingSphere(); const B = o.geometry.boundingSphere, l = B.radius/Math.sin(12*Math.PI/180)*1.02; q.position.set(B.center.x+l*.35,B.center.y+l*.45,B.center.z+l*.82); q.lookAt(B.center); const bg = ren.getClearAlpha(), sh = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.setClearAlpha(0); ren.setRenderTarget(rt); ren.clear(); pz.foto(N); ren.render(s,q); const px = new Uint8Array(N*N*4); ren.readRenderTargetPixels(rt,0,0,N,N,px); ren.setRenderTarget(null); ren.setClearAlpha(bg); ren.shadowMap.autoUpdate = sh; s.remove(o);
    const g = cv.getContext('2d'), im = g.createImageData(N,N); for (let y=0;y<N;y++) for (let x=0;x<N;x++) { const a = ((N-1-y)*N+x)*4, t = (y*N+x)*4, al = px[a+3]; for (let i=0;i<3;i++) im.data[t+i] = al ? 255*Math.pow(Math.min(1,px[a+i]/al),1/2.2) : 0; im.data[t+3] = al; } g.putImageData(im,0,0); return fotos[id] = cv.toDataURL();
  }

  // ---- Lo que se mueve ----
  const SKIN = ['#ffe0c7','#f7c9a3','#e2a878','#c08154','#8d5636','#5f3a26'], HAIR = ['#2c2320','#5a3825','#a5652f','#e3b04e','#d3542f','#b9b4b0','#8a5bd0'], SHIRT = ['#e2574c','#ffc93c','#58b947','#3f9bbf','#ff8fb4','#fff6e6'], PANTS = ['#4a78b5','#6e7887','#8a5a38','#3f6b52'];
  const base = M4(), loc = M4(), out = M4();
  const part = (p,c,x=0,y=0,z=0,rx=0,rz=0) => { loc.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,0,rz)),_s.set(1,1,1)); p.put(out.multiplyMatrices(base,loc),c); };
  function person(x,z,a,ph,go,o,y=0) {
    const g = o.pose, sleep = o.sleep, bob = sleep ? 0 : Math.abs(Math.sin(ph))*.07*go+Math.sin(time*2.4+x)*.012;
    if (sleep) { const c = Casa.at(S,'cama'), y = (c.r||0)*Math.PI/2; base.compose(_p.set(c.x+Math.sin(y)*.95,.78+Math.sin(time*2)*.02,c.z+Math.cos(y)*.95),_q.setFromEuler(_e.set(-Math.PI/2,y,0,'YXZ')),_s.setScalar(1)); } else base.compose(_p.set(x,y+bob+(g&&g.y||0),z),_q.setFromEuler(_e.set(go*.08+(g&&g.lean||0),(g&&g.a!==undefined?g.a:a)+(g&&g.tw||0),Math.sin(ph)*.04*go,'YXZ')),_s.setScalar(o.s||1)); const sw = Math.sin(ph)*.85*go;
    part(P.body,o.shirt); part(P.head,o.skin); if (!sleep&&!o.sleepy&&(time*.9+x*.37+(o.hero?0:z))%3.4>.13) part(P.eyes,'#fff'); if (o.w) part(P.lash,'#fff'); part(o.w?P.long:P.short,o.hair); part(P.leg,o.pants,-.15,.46,0,sw-(g&&g.lean||0)*.8); part(P.leg,o.pants,.15,.46,0,-sw-(g&&g.lean||0)*.8); part(P.cejas,o.hair); part(P.boca,'#fff'); part(o.hero?P.panuelo:P.cuello,'#fff');
    const up = o.hold ? -1.15 : 0; for (const s of [-1,1]) { let rx = up+(o.hold?0:s*sw*.8), rz = s*(o.cheer?2.6:.18); if (g) [rx,rz] = s>0 ? g.r : g.l; part(P.arm,o.shirt,s*.35,.98,0,rx,rz); part(P.hand,o.skin,s*.35,.98,0,rx,rz); if (g&&s>0&&g.tool) part(P[g.tool],'#fff',.35,.98,0,rx,rz); } if (g&&g.tool2) part(P[g.tool2],'#fff'); if (g&&g.pail) P.pail.at(x+Math.sin(g.a)*.05,0,z+Math.cos(g.a)*.05,1,'#fff',g.a);
    if (o.hero) { part(P.bib,PANTS[0]); if (!o.bare&&!sleep) part(P.hat,'#fff'); if (o.pack&&!sleep) { const c = 1+.1*S.tool.cesta; loc.compose(_p.set(0,.75*(1-c),-.2*(1-c)),_q.identity(),_s.set(c,c,c)); P.pack.put(out.multiplyMatrices(base,loc),'#fff'); } }
  }
  // Gesto del personaje según lo que esté haciendo: giro, inclinación, brazos y herramienta
  function pose(c) { if (!c) return null; const u = Math.min(1,c.t/c.l), s = Math.sin(u*Math.PI); switch (c.k) {
    case 'cut': return {a:c.a, tw:.9-1.8*u, lean:.2, r:[-1.25,.5-u*.7], l:[-.5,-.4], tool:'sickle'};
    case 'sow': return {a:c.a, lean:.16, r:[-.7-.8*s,.9-1.1*u], l:[-.9,-.1], y:-.03};
    case 'feed': return {a:c.a, lean:.22+.06*s, r:[-1.25,.12], l:[-1.25,-.12], tool2:'sack'};
    case 'grab': return {lean:.42*s, y:-.12*s, r:[-1.1*s-.2,.1], l:[-1.1*s-.2,-.1]};
    case 'shear': return {a:c.a, lean:.4, y:-.1, r:[-1.05+Math.sin(c.t*26)*.16,-.1+Math.sin(c.t*9)*.35], l:[-1,-.3], tool:'shears'};
    case 'milk': { const h = Math.sin(c.t*13); return {a:c.a, lean:.5, y:-.2, r:[-1.05+h*.16,-.1], l:[-1.05-h*.16,.1], pail:1}; }
    case 'shake': return {a:c.a, lean:.1, r:[-2.3+Math.sin(c.t*17)*.35,.15], l:[-2.3+Math.sin(c.t*17+.6)*.35,-.15], tool:'pole'};
    case 'pick': return {a:c.a, lean:-.06, y:.04*s, r:[-2.7+Math.sin(c.t*11)*.3,.12], l:[-2.7-Math.sin(c.t*11)*.3,-.12]};
    case 'smoke': return {a:c.a, lean:.22, r:[-1.35+Math.sin(c.t*9)*.12,.05], l:[-1.1,-.25], tool:'smoker'};
    case 'stir': return {a:c.a, lean:.16, r:[-1.25+Math.sin(c.t*10.5)*.15,Math.cos(c.t*10.5)*.3], l:[-1.2+Math.sin(c.t*10.5)*.15,Math.cos(c.t*10.5)*.3]};
    case 'put': return {a:c.a, lean:.14*s, r:[-1.1-.3*s,.05], l:[-1.1-.3*s,-.05]};
    case 'pet': return {a:c.a, lean:.45, y:-.16, r:[-1+Math.sin(c.t*24)*.18,.1], l:[.3,-.3]};
    case 'build': { const h = Math.abs(Math.sin(c.t*9.8)); return {a:c.a, lean:.12+.2*(1-h), r:[-.75-1.6*h,.05], l:[-.6,-.1], tool:'hammer'}; }
    case 'cook': return {a:c.a, lean:.05, r:[-1.35-.25*Math.max(0,Math.sin(c.t*7)),.05], l:[-.5,-.35], tool:'fry'}; } return null; }
  const heroLook = l => ({hero:1, skin:SKIN[l.skin], hair:HAIR[l.hair], shirt:SHIRT[l.ropa], pants:PANTS[0], w:l.sex==='m'});
  const crowd = {}; const guest = n => crowd[n] ||= {skin:SKIN[n%6], hair:HAIR[(n*7+(n>>3))%6], shirt:['#e2574c','#ffc93c','#58b947','#3f9bbf','#ff8fb4','#b48cf2','#ff9a4d'][n%7], pants:PANTS[(n>>2)%4], w:(n>>1)%2, s:.9+(n%5)*.04};

  const fx = {fly:[], pop:[], ph:0, go:0, stack:0};
  const headTop = () => ({x:S.p.x-Math.sin(S.p.a)*.36, y:1+Math.min(23,Sim.load(S))/3*.17, z:S.p.z-Math.cos(S.p.a)*.36});
  const spot = o => o==='me' ? headTop() : {x:o.x,y:o.y||.1,z:o.z};
  function burst(x,z,n=24,y=1) { for (let i=0;i<n;i++) fx.pop.push({k:'bit',x,y,z,vx:(Math.random()-.5)*6,vy:3+Math.random()*4,vz:(Math.random()-.5)*6,t:0,l:1.1+Math.random()*.4,c:SHIRT[i%5],r:Math.random()*6}); }
  function dust(x,z,n=14) { for (let i=0;i<n;i++) { const a = i/n*6.3; fx.pop.push({k:'puff',x:x+Math.cos(a)*.5,y:.2,z:z+Math.sin(a)*.5,vx:Math.cos(a)*3,vy:1+Math.random(),vz:Math.sin(a)*3,t:0,l:.6}); } }
  function event(e) {
    if (e.k==='cut') for (let i=0;i<7;i++) fx.pop.push({k:'bit',x:e.x+(Math.random()-.5)*.6,y:.4+Math.random()*.8,z:e.z,vx:(Math.random()-.5)*4,vy:1.5+Math.random()*2.5,vz:(Math.random()-.5)*4,t:0,l:.6,c:i%2?'#7cc944':'#62ad35',r:i}); else if (e.k==='sow') for (let i=0;i<6;i++) fx.pop.push({k:'bit',s:.6,x:((e.from||S.p).x+e.x)/2,y:.9,z:((e.from||S.p).z+e.z)/2,vx:(e.x-(e.from||S.p).x)*1.6+(Math.random()-.5),vy:1.2+Math.random(),vz:(e.z-(e.from||S.p).z)*1.6+(Math.random()-.5),t:0,l:.45,c:'#ffcf33',r:i}); else if (e.k==='riega') for (let i=0;i<3;i++) fx.pop.push({k:'bit',s:.55,x:e.x+(Math.random()-.5)*.5,y:1.3+Math.random()*.4,z:e.z+(Math.random()-.5)*.3,vx:0,vy:.4,vz:0,t:-i*.05,l:.5,c:'#5cb8ec',r:i}); else if (e.k==='regateo'||e.k==='propina') for (let i=0;i<4;i++) fx.fly.push({g:'coin',a:{x:e.x,y:1,z:e.z},to:'me',t:-i*.06,l:.4}); else if (e.k==='buff') burst(S.p.x,S.p.z,30,1.6);
    if (e.k==='fly') fx.fly.push({g:e.g,a:spot(e.from),to:e.to,t:0,l:.3}); else if (e.k==='coin') { for (let i=0;i<Math.min(3,Math.ceil((e.n||1)/6));i++) fx.fly.push({g:'coin',a:{...spot(e.from),y:e.from==='me'?1:.7},to:e.to,t:-i*.05,l:.32}); }
    else if (e.k==='heart') fx.pop.push({k:'heart',x:e.x,y:.9,z:e.z,vx:0,vy:1.1,vz:0,t:0,l:1.1}); else if (e.k==='gold') { burst(e.x,e.z,14,.4); for (let i=0;i<5;i++) fx.fly.push({g:'coin',a:{x:e.x,y:.2,z:e.z},to:'me',t:-i*.05,l:.4}); }
    else if (e.k==='built'||e.k==='puesto') { dust(e.x,e.z,20); burst(e.x,e.z,26); stag = 1; } else if (e.k==='order') burst(e.x,e.z-.9,22); else if (e.k==='level'||e.k==='goal') burst(S.p.x,S.p.z,e.k==='level'?46:26,1.8); else if (e.k==='shorn') dust(e.x,e.z,10); else if (e.k==='born') { dust(e.x,e.z,12); for (let i=0;i<3;i++) fx.pop.push({k:'heart',x:e.x+(i-1)*.5,y:1,z:e.z,vx:0,vy:1.1,vz:0,t:-i*.1,l:1.3}); } else if (e.k==='raza') burst(e.x,e.z,50,1.4); else if (e.k==='friend') { for (let i=0;i<6;i++) fx.pop.push({k:'heart',x:S.p.x+(Math.random()-.5)*2,y:1+Math.random(),z:S.p.z+(Math.random()-.5),vx:0,vy:1.2,vz:0,t:-i*.08,l:1.2}); } else if (e.k==='grown') dust(e.x,e.z,8);
  }
  // De noche, algún «z» de vez en cuando sobre el que duerme
  function snore(x,y,z) { if (Math.abs(x-view.x)<6&&Math.abs(z-view.z)<9&&Math.random()<.0022) fx.pop.push({k:'zzz',x:x+.2,y,z,vx:.2,vy:.6,vz:0,t:0,l:1.6}); }
  // Gallo: en el tejado del gallinero. Al amanecer canta estirándose
  function cock() {
    if (!S.own.hen.gallo) return; const h = POS.henHouse, on = S.cock>S.t, zz = Sim.night(S), k = on ? Math.max(0,Math.sin(time*2.6)) : 0; { const q = rel(h,-.55,0); base.compose(_p.set(q.x,2.56-(zz?.2:0)+k*.12,q.z),_q.setFromEuler(_e.set(-k*.35,.7+Math.sin(time*.5)*.4,0,'YXZ')),_s.setScalar(1.25)); } part(P.hen,'#c4552d'); part(P.henHead,'#e8a13c',0,zz?.56:.74+k*.08,.24,-k*.5); part(P.tail,'#fff');
    if (on&&Math.random()<.03) fx.pop.push({k:'bit',s:.8,x:h.x-.3,y:3.6,z:h.z+.3,vx:1.2,vy:1.2,vz:.6,t:0,l:.9,c:'#ffd24a',r:0});
  }
  // Buey al arado, con el apero detrás
  function plow(w) { const ph = time*7, go = w.go||0, c = RZ.color('ox',w.ox.r||0,RAZA.ox[w.ox.r||0]||'#ffffff'), zz = w.zz&&!w.act, s = 1.42; base.compose(_p.set(w.x,zz?-.45:Math.abs(Math.sin(ph))*.05*go,w.z),_q.setFromEuler(_e.set(0,w.a,0,'YXZ')),_s.setScalar(s)); part(P.cow,c); part(P.cowHead,c,0,zz?.95:w.act?.85:1.12,.82,w.act?.25:0); for (const [x,z,k] of LEGS) part(P.cowLeg,c,x*.26,.52,z*.48,Math.sin(ph)*.5*go*k); if (!zz) part(P.plow,'#fff'); else snore(w.x,1.9,w.z); if (go>.3&&Math.random()<.25) fx.pop.push({k:'bit',s:.6,x:w.x-Math.sin(w.a)*2.6,y:.1,z:w.z-Math.cos(w.a)*2.6,vx:(Math.random()-.5)*2,vy:1.6,vz:(Math.random()-.5)*2,t:0,l:.5,c:'#7a4728',r:1}); }
  function hens(dt) {
    const tint = ['#ffffff','#d98d4a','#8a5a48','#9fb6cc','#55505e'], hr = h => h.k>4&&h.age>=1 ? h.k-2 : 0;
    for (const h of S.hens) { const mv = h.w<=0&&h.tx!==null, ph = time*(h.age<1?22:15)+h.prog, s = h.age<1 ? .42+h.age*.38 : 1, c = h.age<1 ? '#ffe066' : RZ.color('hen',hr(h),tint[h.k]), zz = !mv&&Sim.night(S), eat = !mv&&!zz&&(h.at||Math.sin(time*1.3+h.k*2+h.x*3)>.1), y = mv ? Math.abs(Math.sin(ph))*.05 : zz ? -.17 : 0; if (zz) snore(h.x,.8,h.z);
      base.compose(_p.set(h.x,y,h.z),_q.setFromEuler(_e.set(0,h.a,mv?Math.sin(ph)*.06:0,'YXZ')),_s.setScalar(s*1.08)); part(P.hen,c,0,0,0,eat?.18:0); const hy = zz?.56:eat?.46-Math.abs(Math.sin(time*7+h.k))*.12:.68; part(P.henHead,RZ.cara('hen',hr(h),c),0,hy,eat?.36:.26,eat?.9:0); RZ.lomo('hen',hr(h),eat?.18:0); RZ.cabeza('hen',hr(h),hy,eat?.36:.26,eat?.9:0); const sw = mv ? Math.sin(ph)*.6 : 0; part(P.henLeg,'#fff',-.11,.21,0,sw); part(P.henLeg,'#fff',.11,.21,0,-sw); }
  }
  // Color de cada raza (normal, mejor y rara) y brillo de las raras
  const RAZA = {pig:['#ffffff','#d98a6e','#8d8488'], goat:['#ffffff','#8a5238','#e8a94f'], cow:['#ffffff','#efc08a','#d0703c'], iber:['#6f5552','#a85c48','#d8b4a8'], ox:['#c98a52','#f3d6a6','#57504f'], quail:['#ffffff','#ffe27a','#9cc3ff'], perdiz:['#ffffff','#e8c08f','#ffffff'], pavo:['#ffffff','#ffffff','#8fd0ff']};
  let RZ = null; // razas.js
  function shine(o) { if (Sim.tier(o.r)>1&&Math.random()<.05) fx.pop.push({k:'bit',s:.9,x:o.x+(Math.random()-.5)*1.1,y:.6+Math.random()*.9,z:o.z+(Math.random()-.5)*.6,vx:0,vy:1.8,vz:0,t:0,l:.7,c:'#ffd24a',r:Math.random()*6}); }
  // La lana solo se ve cuando está lista: mientras crece van esquiladas, y de golpe se ponen pomposas. Al esquilar baja con cada tijeretazo
  const puffs = new WeakMap();
  function fluff(o) { if (o.wool<.998) { puffs.delete(o); return 0; } if (!puffs.has(o)) puffs.set(o,time); const t = time-puffs.get(o); return 1.24+(t<.7 ? Math.sin(t/.7*Math.PI*3)*.2*(1-t/.7)-.5*Math.max(0,1-t/.18) : Math.sin(time*3+o.pet)*.025); }
  function flock() {
    for (const o of S.sheep) { const mv = o.w<=0&&o.tx!==null, ph = time*11+o.pet, y = (mv?Math.abs(Math.sin(ph))*.05:0)+(o.jump>0?Math.sin(o.jump*Math.PI*2)*.35:0), full = o.wool>=1, k = fluff(o), c = RZ.color('sheep',o.r||0,[o.k ? '#c9a184' : '#fffaf2','#ffeeb0','#4d4644'][o.r||0]), zz = !mv&&!(o.jump>0)&&Sim.night(S), eat = zz||!mv&&(o.at||Math.sin(time*.9+o.pet*3)>.2); if (zz) snore(o.x,1.2,o.z);
      base.compose(_p.set(o.x,zz?-.24:Math.max(0,y),o.z),_q.setFromEuler(_e.set(0,o.a,mv?Math.sin(ph)*.05:0,'YXZ')),_s.setScalar(.6+(o.g??1)*.52)); shine(o); part(P.sheepBody,'#'+_c2.copy(col('#f3b7a0')).lerp(col(c),k?1:o.wool*.65).getHexString()); if (full&&!zz) P.wool.at(o.x,1.95+Math.sin(time*3+o.pet)*.07,o.z,1.05,'#fff',time*1.5); if (k) { loc.compose(_p.set(0,.6*(1-k),0),_q.identity(),_s.setScalar(k)); P.fleece.put(out.multiplyMatrices(base,loc),c); }
      { const y = eat?.42+Math.abs(Math.sin(time*5))*.04:.74; part(P.sheepHead,RZ.cara('sheep',o.r||0,c),0,y,.5,eat?.7:0); RZ.cabeza('sheep',o.r||0,y,.5,eat?.7:0); } const sw = mv?Math.sin(ph)*.5:0; for (const [x,z,s] of [[-.17,.26,1],[.17,.26,-1],[-.17,-.26,-1],[.17,-.26,1]]) part(P.sheepLeg,'#fff',x,.35,z,sw*s); }
  }
  function comida(k,t,g,n) { if (n<=0) return; const q = Place.hm(t); enMarco(k,() => { for (let i=0;i<Math.min(24,Math.ceil(n));i++) P[g].at(q.x-.12+(i%2)*.24,.3+Math.floor(i/16)*.12,q.z-.85+((i%16)>>1)*.24,.75,'#fff',i,1.4); }); }
  const LEGS = [[-1,1,1],[1,1,-1],[-1,-1,-1],[1,-1,1]];
  function herd() {
    const D = {iber:{b:P.pig,h:P.pigHead,l:P.pigLeg,s:1.2,hy:.6,hz:.46,lx:.18,lz:.3,ly:.27}, ox:{b:P.cow,h:P.cowHead,l:P.cowLeg,s:1.42,hy:1.12,hz:.82,lx:.26,lz:.48,ly:.52}, pig:{b:P.pig,h:P.pigHead,l:P.pigLeg,s:1.15,hy:.6,hz:.46,lx:.18,lz:.3,ly:.27}, goat:{b:P.goat,h:P.goatHead,l:P.goatLeg,s:1.12,hy:1.02,hz:.44,lx:.15,lz:.29,ly:.42}, cow:{b:P.cow,h:P.cowHead,l:P.cowLeg,s:1.18,hy:1.12,hz:.82,lx:.26,lz:.48,ly:.52}};
    for (const h of HERDS) { const G = D[h], raise = DATA.herd[h].mode==='raise'; if (!G) for (const o of S.herd[h].a) { // aves
      const mv = o.w<=0&&o.tx!==null, ph = time*15+o.pet, ok = Sim.ready(h,o), zz = !mv&&!ok&&Sim.night(S), s = {quail:1.25,perdiz:1.45,pavo:1.15}[h]*(.45+o.g*.55), hop = zz?-.1*s:mv?Math.abs(Math.sin(ph))*.06:ok?Math.abs(Math.sin(time*4+o.pet))*.08:0, peck = !mv&&!ok&&!zz&&(o.at||Math.sin(time*1.4+o.pet*3)>.3) ? .35+Math.sin(time*9)*.12 : 0, sw = mv?Math.sin(ph)*.6:0;
      base.compose(_p.set(o.x,hop,o.z),_q.setFromEuler(_e.set(peck,o.a,mv?Math.sin(ph)*.06:0,'YXZ')),_s.setScalar(s)); shine(o); part(P[{quail:'quail',perdiz:o.r===2?'nival':'partridge',pavo:o.r===1||RZ.blanco(h,o.r)?'turkeyW':'turkey'}[h]],RZ.color(h,o.r||0,RAZA[h][o.r||0]||'#ffffff')); RZ.lomo(h,o.r||0); const lk = h==='pavo'?.13:.07; part(P.henLeg,'#fff',-lk,h==='pavo'?.24:.16,0,sw); part(P.henLeg,'#fff',lk,h==='pavo'?.24:.16,0,-sw); if (ok) P[DATA.herd[h].g].at(o.x,(h==='pavo'?2:1.15)+Math.sin(time*3+o.pet)*.06,o.z,1.2,'#fff',time*1.5); }
      else for (const o of S.herd[h].a) { const mv = o.free ? !!o.go : o.w<=0&&o.tx!==null, ph = time*(h==='cow'?7:11)+o.pet, zz = !mv&&Sim.night(S), eat = !mv&&!zz&&(o.at||Math.sin(time*.8+o.pet*3)>.1), s = G.s*(raise?(h==='ox'?.45+o.g*.55:.5+o.g*.62+(o.gi||0)*.5):.5+o.g*.5), c = h==='goat'&&!o.r?['#ffffff','#d9c3ad'][o.k]:RZ.color(h,o.r||0,RAZA[h][o.r||0]||'#ffffff'), sw = mv?Math.sin(ph)*.5:0, full = o.m>=1&&!raise;
      base.compose(_p.set(o.x,zz?-G.ly*s*.62:mv?Math.abs(Math.sin(ph))*.05:full?Math.abs(Math.sin(time*3+o.pet))*.05:0,o.z),_q.setFromEuler(_e.set(0,o.a,mv?Math.sin(ph)*.05:0,'YXZ')),_s.setScalar(s)); shine(o); if (zz) snore(o.x,G.hy*s+.3,o.z); part(G.b,c); { const y = zz?G.hy*.86:eat?G.hy*.55:G.hy, rx = eat?.6+Math.sin(time*6)*.08:0; part(G.h,RZ.cara(h,o.r||0,c),0,y,G.hz,rx); RZ.lomo(h,o.r||0); RZ.cabeza(h,o.r||0,y,G.hz,rx); } if (o.old) part(P.bow,'#fff',0,G.hy+.33,G.hz); for (const [x,z,k] of LEGS) part(G.l,c,x*G.lx,G.ly,z*G.lz,sw*k);
      if (full||(raise&&!o.old&&(h==='ox' ? o.g>=1 : o.gi>=1))) P[full?'milk':DATA.herd[h].g].at(o.x,(h==='cow'?2.3:h==='ox'?2.8:1.75+(o.gi||0)*.7)+Math.sin(time*3+o.pet)*.07,o.z,1.1,'#fff',time*1.5); }
      comida(h,DATA.herd[h].trough,DATA.herd[h].feed||'corn',S.herd[h].food); }
  }
  // Perro: cada raza se monta una vez, en cinco mallas (cuerpo, cabeza, dos pares de patas y cola)
  const BREED = [
    {b:'#fffaf2', p:'#e58a35', ear:'#d9772a', face:'#e58a35', blaze:1, tail:.45, s:1}, {b:'#fffaf2', p:'#2c2827', ear:'#2c2827', face:'#2c2827', blaze:1, tail:.45, s:1}, {b:'#fffaf2', p:'#2c2827', ear:'#2c2827', face:'#2c2827', blaze:1, tan:'#c9782f', tail:.45, s:1},
    {b:'#2c2827', p:'#2c2827', chest:'#fffaf2', ear:'#2c2827', face:'#2c2827', blaze:1, tail:1.1, tip:'#fffaf2', up:.5, s:1.02}, {b:'#b97a3d', p:'#33291f', ear:'#33291f', face:'#b97a3d', muzzle:'#33291f', stand:1, tail:1.1, s:1.12}, {b:'#d9b27a', p:'#d9b27a', ear:'#6a4a33', face:'#d9b27a', muzzle:'#5a4030', tail:1.1, big:1, s:1.28}];
  let dogG = null, dogK = -1; const dogO = {};
  function dogMesh(n) {
    if (dogG) { actors.remove(dogG); dogG.traverse(o => o.geometry&&o.geometry.dispose()); } dogK = n; dogG = new T.Group(); const r = BREED[n], w = r.big ? 1.15 : 1, add = (k,b,x,y,z) => { const m = b.mesh(); m.position.set(x,y,z); dogG.add(m); dogO[k] = m; };
    const b = new Build(); b.ball(.25*w,0,.5,.02,r.b,{sz:1.75,dark:.08}); b.ball(.23*w,0,.55,.28,r.chest||r.b,{sy:1.1}); if (r.p!==r.b) { b.ball(.2,.09,.6,-.22,r.p,{sz:1.3,sx:.95}); b.ball(.17,-.12,.58,.1,r.p,{sz:1.2,sx:.8}); } if (r.b===r.p&&r.chest) b.ball(.2,0,.46,.36,r.chest,{sy:1.2}); if (r.stand) b.ball(.23,0,.58,-.02,r.p,{sz:1.6,sy:.85}); b.cyl(.2*w,.19*w,.07,0,.66,.33,'#e2574c',{n:14,rx:.7}); add('body',b,0,0,0);
    const h = new Build(); h.ball(.215*w,0,.08,.05,r.face); if (r.blaze) h.ball(.08,0,.13,.17,'#fffaf2',{sy:2,sz:1.1}); h.ball(.13*w,0,.01,.24,r.muzzle||'#fffaf2',{sz:1.25,sy:.8}); h.ball(.05,0,.05,.4,'#1d1614',{lod:1}); if (r.tan) { for (const s of [-1,1]) { h.ball(.035,s*.09,.215,.2,r.tan,{lod:1}); h.ball(.06,s*.12,-.01,.2,r.tan,{lod:1}); } }
    for (const s of [-1,1]) { h.ball(.034,s*.1,.13,.235,'#1d1614',{lod:1}); if (r.stand) h.cyl(.085,.01,.24,s*.13,.2,0,r.ear,{n:6,rz:-s*.15}); else if (r.up) h.ball(.1,s*.17,.22,-.02,r.ear,{lod:1,sy:1.1,sz:.6}); else h.ball(.11,s*.22,.02,.02,r.ear,{sy:1.6,sx:.45,sz:.95}); } h.ball(.045,0,-.09,.3,'#ff8fa3',{lod:1,sz:1.4,sy:.5}); add('head',h,0,.78,.42);
    for (const [k,z] of [['front',.27],['back',-.3]]) for (const s of [-1,1]) { const l = new Build(); l.cyl(.055*w,.07*w,.36,0,-.34,0,r.tan||r.b,{n:8}); l.ball(.075*w,0,-.31,.03,r.chest||r.tan||r.b,{lod:1,sy:.7,sz:1.3}); add(k+s,l,s*.13*w,.36,z); }
    const t = new Build(); t.ball(.06,0,r.tail*.16,0,r.p,{lod:1,sy:1+r.tail*2.6}); if (r.tip) t.ball(.055,0,r.tail*.32,0,r.tip,{lod:1,sy:1.5}); add('tail',t,0,.62,-.42); dogG.scale.setScalar(r.s*1.02); actors.add(dogG);
  }
  function dog(d) { if (!d) { if (dogG) dogG.visible = false; return; } if (dogK!==d.raza) dogMesh(d.raza); dogG.visible = true; const run = d.v>.3, ph = time*(9+d.v*1.6), sit = !run&&d.still>2.2&&d.still<=(Sim.night(S)?2.2:11), lie = !run&&d.still>(Sim.night(S)?2.2:11);
    let hop = 0; if (run&&!S.room) for (const w of S.walls||[]) { const x = Math.max(w.x0,Math.min(w.x1,d.x)), z = Math.max(w.z0,Math.min(w.z1,d.z)), l = Math.hypot(d.x-x,d.z-z); if (l<.9&&(w.x0===w.x1||w.z0===w.z1)) hop = Math.max(hop,Math.cos(l/.9*Math.PI/2)); }
    dogG.position.set(d.x,(lie?-.27:0)+(run?Math.abs(Math.sin(ph))*.08:0)+hop*1.05,d.z); dogG.rotation.set(sit?-.3:0,d.a,0,'YXZ'); const sw = run?Math.sin(ph)*.8:0; dogO['front-1'].rotation.x = sw+(sit?.3:0); dogO.front1.rotation.x = -sw+(sit?.3:0); dogO['back-1'].rotation.x = -sw+(sit?-1.1:0); dogO.back1.rotation.x = sw+(sit?-1.1:0); if (lie) for (const s of [-1,1]) { dogO['front'+s].rotation.x = -1.45; dogO['back'+s].rotation.x = -1.35; } dogO.tail.rotation.set(-.9,0,Math.sin(time*(run?9:lie?2.5:13))*.5); dogO.head.rotation.set(lie?.28+Math.sin(time*1.6)*.04:sit?.3:Math.sin(time*1.3)*.06,run?0:Math.sin(time*.8)*.25,0); if (d.has) P.egg.at(d.x+Math.sin(d.a)*.85,.68,d.z+Math.cos(d.a)*.85,.8); }
  // Lo que se lleva a la espalda, apilado de tres en tres
  function carry(p,pack,go) { const all = []; for (const g of [...Sim.KINDS].reverse()) for (let i=0;i<pack[g];i++) all.push(g); const n = Math.min(24,all.length), sn = Math.sin(p.a), cs = Math.cos(p.a); for (let i=0;i<n;i++) { const r = Math.floor(i/3), k = i%3-1, lean = r*r*.0035*(1+go), y = .86+r*.17+Math.sin(time*9-r*.4)*.012*go*r, ox = k*.17, oz = -.36-lean; P[all[i]].at(p.x+cs*ox+sn*oz,y,p.z-sn*ox+cs*oz,.92,'#fff',p.a+i); } }
  // Empleados: cada uno con su ropa, su gesto y lo que carga
  const CREW = {tienda:{skin:SKIN[1],hair:HAIR[1],shirt:'#fff6e6',pants:PANTS[1],bib:'#58b947',w:0}, repone:{skin:SKIN[3],hair:HAIR[3],shirt:'#8fd6ee',pants:PANTS[0],bib:'#58b947',hat:'#58b947',w:1}, repone2:{skin:SKIN[1],hair:HAIR[2],shirt:'#ffb3a0',pants:PANTS[2],bib:'#58b947',hat:'#ffc93c',w:0}, repone3:{skin:SKIN[4],hair:HAIR[0],shirt:'#d9c4ff',pants:PANTS[1],bib:'#58b947',hat:'#ff8fb4',w:1}, campo:{skin:SKIN[3],hair:HAIR[0],shirt:'#ffc93c',pants:PANTS[2],bib:'#8a5a38',hat:'#a9d98a',w:0}, obrador:{skin:SKIN[2],hair:HAIR[2],shirt:'#ffffff',pants:PANTS[3],bib:'#fff6e6',w:1}, comida:{skin:SKIN[4],hair:HAIR[2],shirt:'#ff9a4d',pants:PANTS[1],bib:'#58b947',hat:'#ffe0a8',w:1}};
  // Cuidadores: mismo peto, y cada uno con los colores de su animal
  [['hen','#8fd6ee','#e2574c','#ffe0ea',0,4,1],['sheep','#fff6e6','#4a78b5','#ffffff',2,0,0],['bee','#ffd84a','#3a2f28','#fff3b0',1,1,0],['pig','#ff9ec0','#8a5a38','#ffc4d6',3,2,1],['goat','#c7d98a','#6b5a48','#e6dcc4',4,0,0],['cow','#ffffff','#2c2827','#d8d8d8',1,3,1],['quail','#ffe27a','#a56b3f','#f3dfb0',0,2,1],['iber','#7fae5a','#57403f','#a98a72',2,0,0],['perdiz','#ff8f6b','#5a6672','#ffd2c2',5,0,1],['pavo','#9fd8ff','#6b3f28','#bfe6ff',3,1,0],['ox','#e2574c','#6e4a2e','#e8b98a',1,4,1],['tree','#ffb347','#4f8a3c','#d6f0a8',2,3,1]].forEach(([h,shirt,bib,hat,s,p,w]) => { CREW['a_'+h] = {skin:SKIN[s],hair:HAIR[p],shirt,pants:PANTS[(s+p)%4],bib,hat,w}; });
  [['telar','#ffe0f4','#7657ad','#fff6e6',1,3,1],['horno','#ffffff','#d9662f','#ffffff',4,1,1],['conservas','#fff0b8','#4f9d3c','#ff9a8c',0,2,1],['queseria','#ffffff','#3f8fbf','#ffffff',2,1,0],['sierra','#c9d0dc','#6e4a2e','#8f98a8',3,4,0]].forEach(([k,shirt,bib,hat,s,p,w]) => { CREW['f_'+k] = {skin:SKIN[s],hair:HAIR[p],shirt,pants:PANTS[(s+p)%4],bib,hat,w}; });
  function staff() { for (const e of S.staff) { const ax = e.x-S.p.x||.01, az = e.z-S.p.z, ad = Math.hypot(ax,az), aside = ad<.7 ? (.7-ad)/ad : 0, w = aside ? {...e,x:e.x+ax*aside,z:e.z+az*aside} : e; if (Math.abs(w.x-view.x)>10||w.z-view.z>11||view.z-w.z>17) continue; if (w.k==='buey') { plow(w); continue; } const o = {...CREW[w.k],sleepy:w.zz&&!w.act}, g = o.sleepy ? {a:w.a, lean:.16+Math.sin(time*1.6+w.x)*.03, r:[-.1,.06], l:[-.1,-.06]} : pose(w.act); if (o.sleepy) snore(w.x,1.9,w.z); person(w.x,w.z,w.a,time*13+w.x,w.go,{...o,pose:g,s:.96}); part(P.bib,o.bib); if (o.hat) part(P.hat,o.hat); part(P.pack,'#fff'); carry(w,w.pack,w.go); if (w.act&&w.act.k==='smoke'&&Math.random()<.12) fx.pop.push({k:'puff',x:w.x+Math.sin(w.act.a)*.7,y:1,z:w.z+Math.cos(w.act.a)*.7,vx:Math.sin(w.act.a),vy:.8,vz:Math.cos(w.act.a),t:0,l:.8}); } }
  function bees() { S.bees.forEach((b,i) => { const o = BEES[i]; for (let j=0;j<6;j++) { const t = time*(.7+j*.09)+j*2.1+i, r = j<4 ? .75+Math.sin(t*1.7)*.3 : 2.4+Math.sin(t*.6)*1.6; P.bee.at(o.x+Math.cos(t)*r,.8+Math.sin(t*2.3+j)*.35,o.z+Math.sin(t*1.1)*r*.8,1.25,'#fff',-t); } if (b.h>=1) P.honey.at(o.x,1.55+S.own.bee.mas*.17+Math.sin(time*3+i)*.07,o.z,1.3,'#fff',time*1.5); }); }
  function acorns() { if (S.dehesa) OAKS.forEach((o,i) => { if (S.oaks[i]>=1) for (let j=0;j<5;j++) { const a = j*1.26+i; P.acorn.at(o.x+Math.cos(a)*.75,1.45+Math.sin(j*2)*.25,o.z+.35+Math.sin(a)*.55,1.3,'#fff',a); } }); }
  // Frutales: la copa se hincha al crecer; la fruta sale verde y pequeña y, madura, se mueve y lleva su cartel encima
  // Dónde cuelga la fruta en cada silueta, siempre a la vista
  const CUELGA = {apple:[[-.75,1.5,.62],[-.2,1.62,.78],[.4,1.4,.72],[.85,1.65,.5],[.1,2.15,.5]], orange:[[-.55,1.5,.76],[.05,1.38,.88],[.6,1.65,.72],[-.2,1.95,.92],[.35,2.2,.78]], lemon:[[-.35,1.3,.5],[.3,1.45,.52],[-.35,1.95,.52],[.35,2.15,.48],[0,2.6,.36]], cherry:[[-.8,1.2,.55],[-.25,1.12,.92],[.4,1.14,.88],[.85,1.22,.5],[.05,1.78,.76]], olive:[[-.8,1.25,.45],[-.4,1.2,.58],[.4,1.25,.56],[.85,1.35,.42],[.05,1.65,.48]]}, FLOR = {apple:'#ffe3ee',orange:'#ffffff',lemon:'#fff3fb',cherry:'#ffc4dc',olive:'#fff6cf'};
  function orchard() { const p = plan&&plan.tree&&{k:plan.tree,x:(plan.r.x0+plan.r.x1)/2,z:(plan.r.z0+plan.r.z1)/2,g:1,f:0}; (p ? [...S.trees.filter((_,i) => i!==plan.n),p] : S.trees).forEach((t,i) => { const s = (.3+.75*t.g)*(1+((t.x*7+t.z*3)%5+5)%5*.03-.05), sw = Math.sin(time*1.3+t.x)*.018+(S.act&&S.act.k!=='sow'&&S.act.lock&&Math.hypot(S.p.x-t.x,S.p.z-t.z)<1.5&&['pick','shake'].includes(S.act.k)?Math.sin(time*30)*.05:0), L = CUELGA[t.k];
      xf(t.x,0,t.z,0,Math.sin(t.x*2.1+t.z)*.3,sw,s,s,s); P['arbol_'+t.k].put(_m); if (t.g<1) return; if (t.k==='cherry'&&t.f<.4) { P.nube.put(_m); return; }
      if (t.f<.3) { for (const [x,y,z] of L) for (const q of [-.17,.15]) P.petalos.at(t.x+(x+q)*s,(y+q*.8)*s,t.z+(z+.04)*s,1.25,FLOR[t.k],0,-.5); return; }
      const ok = t.f>=1, k = ok ? 1.25+Math.sin(time*4+i)*.05 : .35+t.f*.6, c = ok ? '#fff' : '#a9d98a'; for (const [x,y,z] of L) P[t.k].at(t.x+x*s,(y-.12)*s,t.z+z*s,k,c,x*3); if (ok) P[t.k].at(t.x,(t.k==='lemon'?3.25:2.95)+Math.sin(time*3+i)*.07,t.z,1.9,'#fff',time*1.5); }); }
  // La carretilla solo sale cuando llevas más de lo que te cabe sin ella, y va por delante con parte de la carga
  // La furgoneta: aparcada, saliendo o llegando por el camino de grava. Crece con cada mejora y lleva cajas cuando sale
  function furgo() {
    const f = S.furgo; if (!f||!f.n||S.room) return; const v = f.v, K = DATA.furgo.km, u = v ? Math.min(1,Math.min(K-v.t,v.t)/4) : 0; if (u>=1) return; const s = [1,1,1.12,1.24,1.36][f.n], ida = v&&v.t>K/2, x = 16.9+u*u*17, z = -8.1, a = v&&!ida ? Math.PI : 0, y = v ? Math.abs(Math.sin(time*18))*.03 : 0, r = -(x-16.9)/(.27*s), c = Math.cos(a);
    P.furgo.at(x,y,z,s,'#fff',a); for (const [i,j] of [[-.95,.6],[.8,.6],[-.95,-.6],[.8,-.6]]) P.rueda.at(x+i*s*c,.27*s,z+j*s,s,'#fff',a,0,r);
    if (f.n>2) for (let i=0;i<(f.n>3?3:2);i++) P.crate2.at(x+(-1.05+i*.5)*s*c,y+1.66*s,z,s,'#fff',a); if (v&&Math.random()<.25) fx.pop.push({k:'puff',s:.6,x:x-1.5*s*c,y:.4,z,vx:-c*.6,vy:.6,vz:0,t:0,l:.8});
  }
  let carro = 0; function barrow() { const con = Sim.has(S,'carretilla')&&Sim.load(S)>Sim.cap(S)-DATA.carro; carro = Math.max(0,Math.min(1,carro+(con?.12:-.12))); if (!carro||S.room||S.act&&S.act.lock) return; const p = S.p, s = Math.sin(p.a), c = Math.cos(p.a), run = S.moving>.05; xf(p.x,run?Math.abs(Math.sin(time*11))*.03:0,p.z,run?-.05:0,p.a,0,carro,carro,carro); if (carro<1) { P.barrow.put(_m,'#fff'); return; } P.barrow.put(_m,'#fff'); let n = 0; for (const g of Sim.KINDS) for (let i=0;i<Math.min(3,S.pack[g])&&n<9;i++,n++) { const u = (n%3-1)*.2, v = .78+(n/3|0)*.18; P[g].at(p.x+c*u+s*v,.76,p.z-s*u+c*v,.8,'#fff',n); } }
  // Mariposas: revolotean cerca de donde estás, dos alas cada una
  const FLY = ['#ffffff','#ffd84a','#ff9ec0','#9fd8ff'];
  function butterflies() { for (let i=0;i<4;i++) { const t = time*(.35+i*.05)+i*2.3, cx = Math.round((view.x+(i%2?4:-4))/6)*6, cz = Math.round((view.z+(i>1?4:-3))/6)*6, x = cx+Math.sin(t)*2.2+Math.sin(t*2.7)*.6, z = cz+Math.cos(t*1.3)*2, y = .9+Math.sin(t*3.1)*.35, a = t*1.5, f = Math.abs(Math.sin(time*11+i))*1.2; for (const s of [-1,1]) P.wing.at(x+Math.cos(a)*s*.1*Math.cos(f),y+Math.sin(f)*.1,z-Math.sin(a)*s*.1*Math.cos(f),1.35,FLY[i],a,0,s*f); } }
  const GOLD = '#ffc21f', hole = {x:0,y:0,z:0};
  // Talleres en marcha: lo que entra, lo que sale y la máquina moviéndose mientras trabaja
  const HI = g => ['zumo','aceite'].includes(g) ? .36 : ['wool','manta','monte','mermelada','yogur','escabeche'].includes(g) ? .26 : .18, turnF = {}, BURRO = {x:17.5,z:1.3,r:1.04};
  function works(dt) {
    for (const k of FABS) { const f = S.fab[k]; if (!f.on||Math.abs(FAB[k].x-view.x)>view.w+5) continue; enMarco(k,() => { const n = Sim.fabLots(S,k), on = n>0, r = Sim.recIng(S,k), u = on ? f.t/r.t : 0, v = Sim.fabSpeed(S,k), w = turnF[k] = (turnF[k]||0)+(on ? dt*Math.min(4,v) : 0), puff = (x,y,z,s=1) => fx.pop.push({k:'puff',s,...Place.at(k,x,z),y,vx:.15,vy:1.3,vz:0,t:0,l:1.2});
      if (IN[k]) { const [x,y,z] = IN[k], L = Object.keys(f.in).filter(g => f.in[g]>0); if (k==='conservas') L.forEach((g,i) => pile(g,Math.min(f.in[g],L.length>1?4:8),x+(L.length>1?(i-(L.length-1)/2)*.4:0),y-.06,z,2,2,.36,.36,HI(g),8)); else L.forEach((g,i) => pile(g,Math.min(f.in[g],L.length>1?8:18),x+(L.length>1?(i-(L.length-1)/2)*.36:0),y,z,L.length>1?1:3,2,k==='queseria'?.27:.32,.3,HI(g),18)); const [a,b,c] = OUT[k], O = Object.keys(f.out).filter(g => f.out[g]>0); O.forEach((g,i) => pile(g,Math.min(f.out[g],12),a+(O.length>1?(i-(O.length-1)/2)*.62:0),b,c,O.length>1?2:4,2,.31,.34,HI(g),12)); }
      if (k==='telar') { // el paño crece en el bastidor, la lanzadera va y viene y las telas teñidas se mueven con el aire
        const c = TINTE[f.tinte]||TINTE.rojo, T = Object.values(TINTE); P.tela.put(xf(17.4,1.32,2.06,0,0,0,1.1,.06,.06),'#8a5a38'); P.tela.put(xf(17.4,.52,2.06,0,0,0,1.1,.06,.06),'#8a5a38'); for (let i=0;i<7;i++) P.tela.put(xf(17+i*.133,.55,2.03,0,0,0,.02,.78,.02),'#fff6e6'); if (u>0) P.tela.put(xf(17.4,.56,2.06,0,0,0,.9,.74*u,.04),c); if (on) P.tela.put(xf(17.4+Math.sin(w*6)*.42,.6+u*.72,2.12,0,0,0,.2,.07,.09),'#ffffff');
        const N = 2+f.esp*2; for (let i=0;i<N;i++) { const b = i>=5, x = 18.98+(i%5)*.31, y = b?1.32:1.82, h = b?.62:.95, q = Math.sin(time*1.7+i*.8)*.13; xf(x,y,b?1.1:.5,Math.PI+q,0,0,.28,h,.035); P.tela.put(_m,i%3===1?T[(i*2+1)%5]:c); }
      } else if (k==='horno') { const y = 1.96+Sim.look(S,k).t*.16; P.aspas.at(17,y,1.78,1+f.vel*.05,'#fff',0,0,-w*1.2-time*.12); const g = .5+.5*Math.sin(time*9); if (on) { if (Math.random()<dt*(3+n)) puff(19,2.3,.45,1.2); P.tela.put(xf(19,.48,1.74,0,0,0,.5,.2+g*.05,.04),Math.sin(time*13)>0?'#ffb02e':'#ff8a2e'); for (let i=0;i<Math.min(3,n);i++) P[r.out].at(18.8+i*.2,.52,1.8,.55+u*.35); } if (f.hot>0&&Math.random()<dt*6) puff(OUT.horno[0]+(Math.random()-.5),1.2,2.1,.7); }
      else if (k==='conservas') { // el burro da vueltas empujando la viga; si te quedas, empujas tú por el otro lado
        const a = w*.8, x = BURRO.x, z = BURRO.z, d = on ? .5+.5*Math.sin(w*1.6) : 1; P.tela.put(xf(x,1.02,z,0,-a,0,2.1,.1,.1),'#8a5a38'); P.plato.at(x,.9-(1-d)*.12,z,.95,'#c98b4b',-a); xf(x+Math.cos(a)*BURRO.r,on?Math.abs(Math.sin(w*7))*.04:0,z+Math.sin(a)*BURRO.r,0,-a,0,1,1,1); P.burro.put(_m,'#fff'); for (const [q,l] of [[-1,-1],[1,-1],[-1,1],[1,1]]) { const s = on ? Math.sin(w*7+(q*l>0?0:Math.PI))*.45 : 0; xf(x+Math.cos(a)*(BURRO.r+q*.1)-Math.sin(a)*l*.2,.3,z+Math.sin(a)*(BURRO.r+q*.1)+Math.cos(a)*l*.2,Math.PI+s,-a,0,.09,.3,.09); P.tela.put(_m,'#7d7468'); } if (on&&Math.random()<dt*(Sim.helping(S,k)?9:3)) fx.pop.push({k:'bit',s:.9,...Place.at(k,x+(Math.random()-.5)*.8,z+.55),y:.4,vx:Math.random()-.5,vy:1.2,vz:.8,t:0,l:.6,c:r.out==='aceite'?'#c9c23a':r.in.apple?'#e2574c':'#ff9a1f',r:0}); }
      else if (k==='queseria') { const L = on ? 1+Math.min(4,Math.floor(f.run*10/Math.max(20,Sim.fabEsp(S,k))*4)) : f.run ? 1 : 0; P.pala.put(xf(17.3+Math.cos(w*2.4)*.28,.86,1.35+Math.sin(w*2.4)*.24,.16*Math.sin(w*2.4),0,-.2*Math.cos(w*2.4),1)); for (let i=0;i<L*2;i++) { const x = 17.3+(i-(L*2-1)/2)*.13, h = (.16+L*.05)*(1+.3*Math.sin(time*11+i*2)); P.tela.put(xf(x,.12,1.98,0,0,Math.sin(time*7+i)*.12,.11,h,.07),['#ffb02e','#ff7a2e','#ffd766'][i%3]); } if (on&&Math.random()<dt*(1+L)) puff(17.3,1.15,1.3,.6+L*.12); }
      else { const t = Sim.look(S,k).t; f.hang.forEach((o,i) => { const c = i%8, l = i>>3, T = Sim.hangT(k,o), q = Math.min(1,o.d/T), done = Sim.hung(S,k,o), sw = Math.sin(time*1.4+i*.7)*.09, x = 16.55+c*.5, y = .96+l*.82, z = 1.72; if (o.g==='chorizo') P[q>=1?'curado':'chorizo'].at(x,y,z,1.2,'#fff',0,0,1.57+sw); else P[q>=1?'reserva':'iberico'].at(x,y,z,1.02,'#fff',0,0,1.57+sw); if (done&&Math.random()<dt*.5) fx.pop.push({k:'bit',s:.5,...Place.at(k,x,z+.2),y:y+.2,vx:0,vy:.5,vz:.1,t:0,l:.8,c:'#ffe07a',r:0}); }); const F = Math.ceil(Sim.fabEsp(S,k)/8), y = 1+F*.82+.4; for (let i=0;i<f.vel;i++) for (const a of [0,Math.PI/2]) P.tela.put(xf(16.9+i*.93,y+.08,1.68,-.75,0,time*2.5+a,.44,.08,.04),'#e8edf3'); }
    }); }
  }
  function pile(g,n,x,y,z,cols,rows,dx,dz,dy=.2,max=40) { n = Math.min(n,max); for (let i=0;i<n;i++) { const l = Math.floor(i/(cols*rows)), k = i%(cols*rows); P[g].at(x+(k%cols-(cols-1)/2)*dx,y+l*dy,z+(Math.floor(k/cols)-(rows-1)/2)*dz,.9); } }
  // Mientras se coloca algo, se dibuja la granja como quedaría, con sus animales dentro, y al acabar la imagen se deja todo como estaba
  function draw(...a) {
    if (!plan||!plan.map||S.room) return pinta(...a); const m = S.map, L = Place.folk(S,plan.k).map(o => [o,o.x,o.z,o.a]), back = plan.nuevo ? hecho(plan.k) : null;
    try { Place.carry(L.map(o => o[0]),plan.k,m,plan.map); S.map = plan.map; pinta(...a); } finally { S.map = m; for (const [o,x,z,g] of L) { o.x = x; o.z = z; if (g!==undefined) o.a = g; } if (back) back(); Place.use(S); }
  }
  // Lo que aún no se ha comprado se enseña ya construido
  function hecho(k) { const q = k==='sheep' ? [S,'pen',1] : k==='obrador' ? [S,'obrador',1] : k==='bee' ? [S,'bees',[{h:0}]] : FAB[k] ? [S.fab[k],'on',1] : DATA.herd[k] ? [S.herd[k],'on',1] : k==='maiz1'||k==='maiz2' ? [S,'tiles',[...S.tiles,...Array(12).fill(-1)]] : null; if (!q) return null; const v = q[0][q[1]]; q[0][q[1]] = q[2]; return () => { q[0][q[1]] = v; }; }
  function pinta(dt,aim,creator,path) {
    time += dt; Place.use(S); if (creator?.spin) S.p.a = Math.sin(time*.7)*.5; const p = S.p, room = S.room, sc = room ? rooms[room] : farm; if (actors.parent!==sc) sc.add(actors);
    fx.go += ((S.moving>.05?1:0)-fx.go)*Math.min(1,dt*12); fx.ph += dt*(11+S.moving*3)*Math.max(.2,S.moving);
    const L = heroLook(S.look); L.pack = !creator; L.bare = !!creator; L.pose = pose(S.act); L.sleep = S.act&&S.act.k==='sleep'; if (S.act&&S.act.lock) { fx.tk = (fx.tk||0)-dt; if (fx.tk<=0) { fx.tk = .55; if (L.sleep) fx.pop.push({k:'zzz',x:Casa.at(S,'cama').x+.4,y:1.5,z:Casa.at(S,'cama').z-.6,vx:.3,vy:.8,vz:0,t:0,l:1.5}); else if (S.act.k==='cook') fx.fly.push({g:'egg',a:{x:Casa.at(S,'cocina').x-.6,y:1.6,z:Casa.at(S,'cocina').z+.4},to:{x:Casa.at(S,'cocina').x-.3,z:Casa.at(S,'cocina').z+.3,y:1.6},t:0,l:.5}); else dust(S.p.x+Math.sin(S.act.a)*.9,S.p.z+Math.cos(S.act.a)*.9,5); } } L.cheer = fx.cheer>0; fx.cheer = Math.max(0,(fx.cheer||0)-dt); const emp = !room&&!creator&&S.moving<.05&&Sim.helping(S,'conservas'); fx.emp = Math.max(0,Math.min(1,(fx.emp||0)+(emp?dt*3:-dt*4))); let q = p; // al empujar la prensa das vueltas con el burro
    if (fx.emp>0&&S.fab.conservas.on&&!room) { const a = (turnF.conservas||0)*.8+Math.PI, o = Place.at('conservas',BURRO.x+Math.cos(a)*BURRO.r,BURRO.z+Math.sin(a)*BURRO.r), e = fx.emp*fx.emp*(3-2*fx.emp); q = {...p, x:p.x+(o.x-p.x)*e, z:p.z+(o.z-p.z)*e, a:e>.5 ? -a+Place.turnOf(S.map,'conservas')*Math.PI/2 : p.a}; if (emp) L.pose = null; }
    if (!prueba) person(q.x,q.z,q.a,q!==p?time*9:fx.ph,q!==p?1:fx.go,L); /* al colocar un mueble no se estorba */
    if (!creator&&!L.sleep&&!prueba) carry(q,S.pack,fx.go);
    if (!room&&S.moving>.5&&(fx.step = (fx.step||0)-dt)<=0) { fx.step = .2; fx.pop.push({k:'puff',s:.55,x:p.x-Math.sin(p.a)*.2,y:.08,z:p.z-Math.cos(p.a)*.2,vx:-Math.sin(p.a)*.6,vy:.5,vz:-Math.cos(p.a)*.6,t:0,l:.45}); }
    if (!room&&!creator&&dark<.3) butterflies();
    if (!room) {
      dark = sky(); rebuild(); colocar(); if (extra) extra.draw(S,time,plan); staff(); bees(); acorns(); orchard(); barrow(); furgo(); hens(dt); cock(); flock(); herd(); for (const f of S.folk) person(f.x,f.z,f.a+(f.s==='wait'?Math.sin(time*.8+f.look)*.22:0),time*11+f.look,f.s==='wait'?0:1,{...guest(f.look),pose:f.s==='wait'&&f.w>8 ? {tw:Math.sin(time*2.2+f.look)*.12, y:Math.abs(Math.sin(time*6+f.look))*.05, r:[-1.9+Math.sin(time*9)*.25,.25], l:[-.2,-.15]} : f.s==='out'&&f.mood<0 ? {lean:.22, r:[.1,.08], l:[.1,-.08]} : null,cheer:f.mood>0&&f.z>-10.5,hold:f.got>0&&f.s!=='wait'&&f.z<=-10.5});
      S.tiles.forEach((g,i) => { if (g<0) return; const L = S.tierra[i/12|0], fat = 1+.04*L.abono+.05*L.semilla; const t = Sim.tileAt(i), near = Math.max(0,1-Math.hypot(t.x-p.x,t.z-p.z)/1.1), s = .12+.88*g; const w = Math.sin(time*1.6+t.x+t.z*.7)*.04, a = Math.atan2(t.x-p.x,t.z-p.z); P.plant.put(xf(t.x,.1,t.z,w+Math.cos(a)*near*.5,(i*1.7)%6,-Math.sin(a)*near*.5,Math.min(1,.4+s*.7)*fat,s*fat,Math.min(1,.4+s*.7)*fat)); if (g>=1) P.cobs.put(_m); });
      for (const e of S.eggs) { const k = Math.min(1,(S.t-e.t)*4), b = e.gold ? 1.3+Math.sin(time*5)*.08 : 1; P.egg.at(e.x,(e.up?.27:.15)+(e.gold?Math.abs(Math.sin(time*3))*.12:0),e.z,k*b,e.gold?GOLD:'#fff',0,0,.12); }
      pile('egg',S.basket,POS.basket.x,.34,POS.basket.z,4,3,.21,.22,.18,30); const tl = [1.5,2,2.6,3][S.tool.comedero], tc = Math.ceil(S.trough), tq = Place.hm(POS.trough); enMarco('coop',() => { for (let i=0;i<Math.min(tc,24);i++) P.corn.at(tq.x-.12+(i%2)*.24,.3+Math.floor(i/16)*.12,tq.z+.3-tl/2+.16+((i%16)/2|0)*(tl-.3)/7,.75,'#fff',i,1.4); });
      for (const g of Sim.KINDS) if (S.shop[g]&&Sim.sells(S,g)) { const h = shelf(S,g), wo = g==='wool'||['jamon','buey','pavo','iberico','reserva','manta','jersey'].includes(g), st = wo?.42:.35, c = Math.max(2,Math.floor((h.w-.15)/st)); if (h.two) pile(g,Math.min(S.shop[g],c*(wo?2:4)),h.x,h.up?1.43:.9,POS.counter.z+(h.up?-.24:.22),c,wo?1:2,Math.min(st,(h.w-.1)/c),.2,g==='milk'||g==='zumo'||g==='aceite'?.36:wo?.3:g==='egg'||g==='corn'||DATA.goods[g].fruit?.22:.15,20); else pile(g,Math.min(S.shop[g],c*(wo?4:g==='milk'?6:12)),h.x,.9,POS.counter.z,c,wo?2:3,Math.min(st,(h.w-.1)/c),wo?.4:.26,g==='milk'||g==='zumo'||g==='aceite'?.36:wo?.3:g==='egg'||g==='corn'||DATA.goods[g].fruit?.22:.15,44); }
      const nc = Math.min(40,Math.ceil(S.coins/3)); for (let i=0;i<nc;i++) { const a = i%7; P.coin.at(POS.coins.x+(a?Math.cos(a)*.32:0),.65+Math.floor(i/7)*.075,POS.coins.z-.55+(a?Math.sin(a)*.32:0),1); }
      S.orders.forEach((o,i) => { if (!o) return; const c = POS.crates[i]; let n = 0; for (const g in o.have) for (let j=0;j<Math.min(o.have[g],12);j++,n++) P[g].at(c.x-.42+(n%4)*.28,.2+Math.floor(n/12)*.18,c.z-1.2+(Math.floor(n/4)%3)*.26,.9); });
      { const q = World.marca; if (q&&S.herd[q.h].a.includes(q.o)) { const r = (q.h==='ox'?1.35:.95)+(q.o.gi||0)*.3+Math.sin(time*5)*.05; P.disc.at(q.o.x,.1,q.o.z,r,'#ffe07a'); P.ring.at(q.o.x,.115,q.o.z,r*1.08,'#ff9a1f'); } }
      works(dt); const aro = (o,x,z) => { const q = rel(o,x,z); ring(q.x,q.z,.6,'#fff'); }, ring = (x,z,r,c,y=.105) => P.ring.at(x,y,z,r,c); for (const k of FABS) if (S.fab[k].on) ring(FAB[k].x,FAB[k].z,.66,'#fff');
      if (plan||S!==circS||time-circT>.12||time<circT) { circ = Sim.sites(S); circS = S; circT = time; }
      for (const d of circ) { const on = Math.hypot(d.x-p.x,d.z-p.z)<.75, r = .72*(on?1.1:1+Math.sin(time*3)*.03); P.disc.at(d.x,.095,d.z,r,d.can?'#a8ea7c':d.max?'#fff0b8':'#f3ecdc'); ring(d.x,d.z,r,d.can?'#58b947':d.max?'#f0b429':'#b8a88c',.11); }
      if (S.goal>=1) aro(POS.trough,-1.55,.3); if (S.goal>=3) ring(POS.stall.x+.5,POS.stall.z+.35,.75,'#fff'); S.orders.forEach((o,i) => { if (!o) return; const c = POS.crates[i]; ring(c.x,c.z+.25,o.big?.72:.62,o.big?'#a274ec':'#ffc93c'); if (o.big) { P.bow.at(c.x,.62,c.z-.42,2.6); if (Math.random()<.12) fx.pop.push({k:'bit',s:.9,x:c.x+(Math.random()-.5)*1.3,y:.5+Math.random()*.6,z:c.z-.8+(Math.random()-.5)*.8,vx:0,vy:1.9,vz:0,t:0,l:.8,c:['#ffd24a','#c9a5ff'][Math.random()*2|0],r:Math.random()*6}); } }); if (Sim.open.perro(S)) ring(POS.kennel.x,POS.kennel.z,.6,'#58c1e0'); if (Sim.open.equipo(S)) ring(POS.board.x,POS.board.z,.6,'#58c1e0'); if (S.pen) { comida('sheep',POS.trough2,'corn',S.trough2); aro(POS.trough2,-1.55,0); } if (S.gourmet) ring(POS.gourmet.x,POS.gourmet.z+.25,.75,'#ffd24a'); for (const h of HERDS) if (S.sur&&S.herd[h].on) { const H = DATA.herd[h]; aro(H.trough,H.pen.gx===Place.hm(H.pen).x0?-1.55:1.55,0); } for (const k in DOOR) if (Sim.open[k](S)) ring(DOOR[k].x,DOOR[k].z,.62,'#58c1e0');
    } else {
      if (room==='barn') { const b = S.barn, all = []; for (const g of Sim.KINDS) for (let i=0;i<b[g];i++) all.push(g); const st = Math.max(1,all.length/60); for (let i=0;i<Math.min(all.length,60);i++) P[all[Math.floor(i*st)]].at(-4.65+(i%3)*.26,i<30?.62:1.42,-2.3+(Math.floor(i/3)%10)*.38,.95); { const L = Sim.KINDS.filter(g => b[g]), C = Math.max(6,Math.ceil(L.length/3)); L.forEach((g,i) => { const w = 6/C, m = w>.75?3:2; pile(g,Math.min(b[g],m*4),-2.8+w*(i%C+.5),.53+(i/C|0)*.7,-3.05,m,2,Math.min(.3,(w-.1)/m),.3,.22,12); }); } }
      if (room==='obrador') { const A = S.ob.quesera, B = S.ob.embutidora; pile('milk',A.a,-2.7,1.06,-2.55,4,3,.28,.28,.34,24); pile('cheese',A.b,-1.15,.96,-2.62,3,2,.38,.38,.15,30); pile('meat',B.a,1.55,1.72,-2.65,2,2,.2,.2,.12,12); for (let i=0;i<Math.min(8,S.ob.secadero.a);i++) P.iberico.at(4.4+(i%4)*.36,1.62-Math.floor(i/4)*.5,-2.6,.95,'#fff',0,0,1.57); pile('jamon',S.ob.secadero.b,4.95,.52,-2.6,2,2,.7,.35,.2,12); pile('chorizo',B.b,3.2,.96,-2.62,2,4,.5,.18,.14,30); for (const [v,x] of [[A,-2.7],[B,1.55],[S.ob.secadero,4.95]]) if (v.t>0&&Math.random()<dt*5) fx.pop.push({k:'puff',x:x+(Math.random()-.5)*.5,y:1.7,z:-2.5,vx:0,vy:2.2,vz:0,t:0,l:.8}); }
      if (room==='house') hogar(); if (!prueba) for (const k in ROOMS[room].st) { const o = ROOMS[room].st[k]; P.ring.at(o.x,.03,o.z,.66,room==='barn'?{resto:'#ffc93c',banco:'#58b947'}[k]||'#ffffff':'#ffffff'); }
    }
    dog(creator?null:S.dog); if (focus&&((focus.t -= dt)<=0||S.moving>.05&&focus.t<1.4)) focus = null;
    if (aim) { const d = Math.hypot(aim.x-p.x,aim.z-p.z), y = 1.5+Math.abs(Math.sin(time*4))*.35; P.arrow.at(aim.x,y,aim.z,1,'#fff',time*2); if (path) trail(p,path); else if (d>3.2) { const a = Math.atan2(aim.x-p.x,aim.z-p.z); P.point.put(xf(p.x+Math.sin(a)*1.15,.11,p.z+Math.cos(a)*1.15,0,a+Math.PI,0,1+Math.sin(time*6)*.08)); } }
    for (const f of fx.fly) { f.t += dt; if (f.t<0) continue; const k = Math.min(1,f.t/f.l), b = spot(f.to); P[f.g].at(f.a.x+(b.x-f.a.x)*k,f.a.y+(b.y-f.a.y)*k+Math.sin(k*Math.PI)*1.1,f.a.z+(b.z-f.a.z)*k,1,'#fff',k*5); } fx.fly = fx.fly.filter(f => f.t<f.l);
    for (const o of fx.pop) { o.t += dt; const k = o.t/o.l; if (o.k!=='heart'&&o.k!=='zzz') { o.vy -= dt*(o.k==='bit'?11:1); o.x += o.vx*dt; o.z += o.vz*dt; if (o.k==='puff') { o.vx *= .92; o.vz *= .92; } } o.y = Math.max(.05,o.y+o.vy*dt); if (o.k==='bit') P.bit.at(o.x,o.y,o.z,(o.s||1)*1.2*(1-k*k),o.c,o.r+o.t*5,o.t*8); else if (o.k==='puff') P.puff.at(o.x,o.y,o.z,1.4*(o.s||1)*(1-k)); else if (o.k==='zzz') P.zzz.at(o.x+Math.sin(o.t*4)*.1,o.y,o.z,(.5+k)*(k>.75?(1-k)*4:1),'#fff',0,-.5); else P.heart.at(o.x,o.y,o.z,.8*Math.min(1,k*6)*(k>.7?(1-k)/.3:1),'#fff',0,-.5); } fx.pop = fx.pop.filter(o => o.t<o.l);
    if (huecos) { huecos.count = 0; if (plan&&!plan.cam) marcas(); huecos.visible = huecos.count>0; }
    pz.vivo(S,dt,time,room,circ,plan); for (const k in P) P[k].end(); if (sails) sails.rotation.z = -time*.5;
    // Cámara
    const por = W<H, wide = creator ? 3.5 : room ? 7.6 : plan ? 17 : 9, high = creator ? 4.6 : room ? 8.5 : plan ? 21 : 11.5, tan = Math.tan(cam.fov*Math.PI/360), dist = Math.max(wide/2/(tan*W/H), por ? 0 : high/2/tan), k = view.snap||plan&&pan.vivo ? 1 : 1-Math.exp(-dt*(creator||focus?4:7));
    let tx = p.x+(S.moving>.05&&!room?Math.sin(p.a)*.7:0), tz = p.z+(S.moving>.05&&!room?Math.cos(p.a)*.7:0); if (room) { const r = ROOMS[room], p = prueba ? W3.mira||prueba.o : S.p; const hw = W/H*dist*tan; tx = hw>r.x+.4 ? 0 : Math.max(hw-r.x-.5,Math.min(r.x+.5-hw,tx)); tz = prueba ? p.z*.5+(por?1.3:.6) : -.5+p.z*.3; } if (creator) { tx = p.x; tz = p.z+(por?3.1:0); } if (focus&&!room) { tx = focus.x; tz = focus.z+.6; } if (plan) { const L = Place.depth(S); pan.x = Math.max(-14,Math.min(S.este||S.este2||S.este3?29:14,pan.x)); pan.z = Math.max(-7,Math.min(L,pan.z)); tx = pan.x; tz = pan.z+(por?1.6:.8); }
    view.x += (tx-view.x)*k; view.z += (tz-view.z)*k; view.d += (dist-view.d)*(view.snap?1:Math.min(k,.2)); view.p += ((creator?.3:room?.86:.76)-view.p)*k; view.snap = 0; view.w = Math.max(6,tan*W/H*view.d*1.4+2.5); { const y = Math.sin(view.p)*view.d, c = Math.cos(view.p)*view.d, h = cam.fov*Math.PI/360; view.s = c-y/Math.tan(Math.min(1.5,view.p+h))+2.2; view.n = Math.min(45,y/Math.tan(Math.max(.12,view.p-h))-c+2.5); } cam.position.set(view.x,(creator?.9:.6)+Math.sin(view.p)*view.d,view.z+Math.cos(view.p)*view.d); cam.lookAt(view.x,creator?.9:.6,view.z); cam.near = Math.max(.5,view.d-26); cam.far = view.d+45+(plan?30:0); cam.updateProjectionMatrix();
    if (!room) { const g = .5, sx = Math.round(view.x/g)*g, sz = Math.round((view.z-1)/g)*g; sun.position.set(sx+12,19,sz+8); sun.target.position.set(sx,0,sz); sun.target.updateMatrixWorld(); }
    ren.shadowMap.autoUpdate = !half; if (half) ren.shadowMap.needsUpdate = ++tick%2===0||sc!==farm; pz.brillos(room,pools.material.map); ren.render(sc,cam);
  }
  // ---- Día y noche ----
  let deco = null; // piezas de decorar, en decoradib.js
  let extra = null; // sorpresas, vecinos y adornos, en extradib.js
  let hemi, pools, panes, fire; const LAMPS = [[1.75,5.3],[-9.2,-3.6],[-3.4,16.2],[9.4,-4.7]], LAMPS2 = [[1.75,17.4],[-3.1,26],[1.8,34.6]], LAMPS3 = [[-3,46.8],[1.8,44.7],[-3,55.4]];
  const lerp = (a,b,k) => a+(b-a)*k, mix = (o,a,b,k) => o.copy(col(a)).lerp(_c2.copy(col(b)),k), _c2 = new T.Color();
  function lights() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,214,130,1)'); g.addColorStop(.45,'rgba(255,190,90,.42)'); g.addColorStop(1,'rgba(255,170,70,0)'); x.fillStyle = g; x.fillRect(0,0,64,64);
    const M = (geo,m,n) => { const o = new T.InstancedMesh(geo,m,n); o.frustumCulled = false; o.visible = false; farm.add(o); return o; }, q = new T.PlaneGeometry(2,2); q.rotateX(-Math.PI/2);
    pools = M(q,new T.MeshBasicMaterial({color:'#6a3d12',map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),32); panes = M(new T.BoxGeometry(1,1,.02),new T.MeshBasicMaterial({color:'#ffc04d',transparent:true}),40); fire = M(new T.SphereGeometry(.05,6,5),new T.MeshBasicMaterial({color:'#f6ff9a'}),12);
  }
  // Las luces de la noche: farolas, puertas, tiendita y los farolillos que se pongan de adorno. [x, alto, z, fuerza]
  const enLuz = (S,lit) => [...lit.map(([x,z]) => [x,1.85,z+.25,1.5]),[-10.6,1.4,-5.2,1.4],[-6.1,1.6,14.9,1.3],[4.4,2.2,-7.6,1.5],...S.v2.puestos.filter(o => o.k==='farola'||o.k==='doble'||o.k==='luces').map(o => [o.x,1.75,o.z+.2,1.3]),...(S.obrador?[(q => [q.x,1.4,q.z,1.3])(rel(DOOR.obrador,0,.3))]:[]),...(extra?extra.luz(S).map(o => [o.x+.28,1.5,o.z+.2,1.3]):[])];
  // k: cuánto de noche es, de 0 a 1. d: lo dorado del amanecer y del atardecer
  function sky() {
    const L = DATA.day.len, c = S.clock, on = Sim.got(S,'siesta'); let k = !on ? 0 : c<14 ? 1-c/14 : c>L-16 ? Math.min(1,(c-L+16)/22) : 0; k = k*k*(3-2*k); const d = !on ? 0 : c<40 ? Math.max(0,1-Math.abs(c-12)/28) : Math.max(0,1-Math.abs(c-L+22)/34);
    mix(hemi.color,'#dcebff','#7f97ff',k); mix(hemi.groundColor,'#a6b27a','#4d5a86',k); hemi.intensity = lerp(1.3,1.12,k); mix(sun.color,'#fff1d2','#9dbdff',k); sun.color.lerp(_c2.copy(col('#ff9d52')),d*.6*(1-k)); sun.intensity = lerp(3.15,1.05,k); mix(farm.background,'#8fd050','#17344f',k); const lit = [...LAMPS,...(S.sur?LAMPS2:[]),...(S.dehesa?LAMPS3:[])].filter(([x,z]) => lampOk(x,z)); pz.noche(S,k>.04?k:0,lit); if (extra) extra.nubes(Extra.lluvia(S));
    const vis = k>.04; pools.visible = panes.visible = fire.visible = vis; if (!vis) return k; pools.material.opacity = k*.85; panes.material.opacity = k;
    let n = 0; const glow = (x,z,r) => { if (n<32) pools.setMatrixAt(n++,xf(x,.1,z,0,0,0,r)); }; for (const [x,z] of lit) glow(x,z,3.6); glow(-10.6,-5.5,2.2); glow(-6.1,14.6,2.2); if (S.obrador) { const q = rel(DOOR.obrador,0,-.1); glow(q.x,q.z,2.2); } glow(4.4,-7.2,2.6); if (extra) for (const o of extra.luz(S)) glow(o.x+.28,o.z,2.4); pools.count = n; pools.instanceMatrix.needsUpdate = true;
    n = 0; const w = (x,y,z,a,b,ry=0) => panes.setMatrixAt(n++,xf(x,y,z,0,ry,0,a,b,1)), wq = (o,dx,y,dz,a,b) => { const q = rel(o,dx,dz); w(q.x,y,q.z,a,b,(o.rt||0)*Math.PI/2); }; for (const s of [-1,1]) { w(-10.6+s*1.85,1.4,-6.36,.8,.74); w(-6.1+s*1.75,1.35,14,.55,.55); if (S.obrador) wq(DOOR.obrador,s*1.75,1.3,-.65,.8,.74); } w(-6.1,3.2,14.07,.5,.45); wq(POS.henHouse,.55,1.07,.87,.45,.4);
    if (Sim.has(S,'farol')&&!Sim.shut(S)) for (let i=0;i<7;i++) w(1.5+5.9*i/6,2.34-Math.sin(i/6*Math.PI)*.25,-7.1,.24,.26);
    for (const [x,z] of lit) w(x,1.86,z+.13,.24,.26); panes.count = n; panes.instanceMatrix.needsUpdate = true;
    for (let i=0;i<12;i++) { const t = time*(.25+i*.02)+i*1.9, cx = Math.round((view.x+(i%4-1.5)*3.4)/3)*3, cz = Math.round((view.z+(Math.floor(i/4)-1)*5)/3)*3; fire.setMatrixAt(i,xf(cx+Math.sin(t)*1.6,.7+Math.sin(t*2.3)*.4,cz+Math.cos(t*1.2)*1.6,0,0,0,k*Math.max(0,Math.sin(time*1.4+i*2.1))*1.2+.001)); } fire.instanceMatrix.needsUpdate = true; return k;
  }
  const post = (d,x,z) => { d.cyl(.09,.06,1.7,x,0,z,'#5a5f6e',{n:8}); d.box(.34,.08,.34,x,1.66,z,'#4a4f5c',{r:.03}); d.box(.26,.28,.26,x,1.72,z,'#fff3c9',{r:.04}); d.cyl(.28,.04,.2,x,2,z,'#4a4f5c',{n:8}); };
  // Guía: la cámara enseña el sitio un momento y las flechas del suelo marcan el camino hasta él
  let focus = null; function trail(p,path) { let x = p.x, z = p.z, left = 1.1-(time*1.6%1.1)+.5, n = 0; for (const q of path) { let d = Math.hypot(q.x-x,q.z-z); const a = Math.atan2(q.x-x,q.z-z); while (d>left&&n<36) { x += Math.sin(a)*left; z += Math.cos(a)*left; d -= left; left = 1.1; n++; P.point.put(xf(x,.11,z,0,a+Math.PI,0,.75)); } left -= d; x = q.x; z = q.z; } }
  let dark = 0; const view = {x:0,z:0,d:30,p:.76,snap:1,w:11,s:11,n:18};
  function init(canvas) {
    cv = canvas; ren = new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; cam = new T.PerspectiveCamera(28,1,1,90); farm = new T.Scene(); farm.background = new T.Color('#8fd050'); actors = new T.Group();
    pz = Pincel({T,Build,Many,P,farm,fx,view,cam,ren,xf,enLuz}); mat = pz.pintura(new T.MeshLambertMaterial({vertexColors:true}));
    hemi = new T.HemisphereLight('#f4fbff','#a6b27a',1.75); farm.add(hemi); lights(); sun = new T.DirectionalLight('#fff1d2',2.35); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera,{left:-13,right:13,top:19,bottom:-15,near:1,far:60}); sun.shadow.normalBias = .04; sun.shadow.bias = -.0005; farm.add(sun,sun.target);
    parts(); RZ = RazasDib({Build, Many, P, part, base:(x,y,z,a,rz,s,rx=0) => base.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,a,rz,'YXZ')),_s.setScalar(s))}); deco = DecoraDib({T,Build,Many,P,xf,tree,pine,bush,raza:RZ.bicho}); ground(); house(); interiors(); if (typeof ExtraDib!=='undefined') extra = ExtraDib({deco, T, P, Build, Many, farm, person, part, xf, view, fx, col, hemi, sun, guest, heroLook, SKIN, HAIR, PANTS, pon:(x,y,z,a,s) => base.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(0,a,0,'YXZ')),_s.setScalar(s))});
  }
  function resize(w,h) { W = w; H = h; ren.setPixelRatio(Math.min(devicePixelRatio||1,dpr)); ren.setSize(w,h,false); cam.aspect = w/h; view.snap = 1; }
  // Si el móvil no llega, baja primero la nitidez y después las sombras
  // Colocar: el hueco que ocuparía, en verde o en rojo, y cuánto terreno es un punto de la pantalla
  // Dónde mira la cámara mientras se coloca algo. vivo: el dedo la está arrastrando
  let plan = null, huecos = null; const pan = {x:0,z:0,vivo:0};
  // Lo que ocupa cada cosa y por dónde se llega a ella: lo tuyo en verde o rojo; lo demás, en blanco; el sitio guardado para lo que aún no has comprado, apagado
  function marcas() {
    const y = .13, hueco = (r,c,a) => { const i = huecos.count++; huecos.setMatrixAt(i,xf((r.x0+r.x1)/2,y+i*.0006,(r.z0+r.z1)/2,0,0,0,r.x1-r.x0,1,r.z1-r.z0)); huecos.setColorAt(i,_c2.copy(col(c)).multiplyScalar(a)); }, raya = (o,c,g) => { const r = {x0:o.x0+g/2,x1:o.x1-g/2,z0:o.z0+g/2,z1:o.z1-g/2}; for (const z of [r.z0,r.z1]) P.raya.put(xf((r.x0+r.x1)/2,y,z,0,0,0,r.x1-r.x0+g,1,g),c); for (const x of [r.x0,r.x1]) P.raya.put(xf(x,y,(r.z0+r.z1)/2,0,0,0,g,1,r.z1-r.z0+g),c); };
    const r = plan.r, C = plan.ok?'#5bd24a':'#ff5a4a', m = S.map; for (const k of Place.list(S)) { if (k===plan.k) continue; const q = Place.full(m,k), hit = plan.q===k, b = Place.built(S,k); if (hit) hueco(q,'#ff5a4a',1); raya(q,hit?'#ff5a4a':b?'#ffffff':'#d9eeb4',hit?.2:b?.1:.07); if (plan.k&&b) for (const p of Place.pts(m,k)) P.ring.at(p.x,.1,p.z,.38,'#ffffff'); }
    hueco(r,C,1); raya(r,C,.2+Math.sin(time*5)*.03); if (plan.k) for (const p of Place.pts(m,plan.k)) { P.disc.at(p.x,.12,p.z,.45,plan.ok?'#a8ea7c':'#ffb0a4'); P.ring.at(p.x,.14,p.z,.5,C); }
    huecos.instanceMatrix.needsUpdate = true; huecos.instanceColor.needsUpdate = true;
  }
  // El punto del suelo que hay bajo el dedo
  function bajoDedo(x,y) { _v.set(x/W*2-1,1-y/H*2,.5).unproject(cam).sub(cam.position); const t = -cam.position.y/_v.y; return {x:cam.position.x+_v.x*t,z:cam.position.z+_v.z*t}; }
  function setPlan(p) {
    if (p&&!plan) { pan.x = (p.r.x0+p.r.x1)/2; pan.z = (p.r.z0+p.r.z1)/2; pan.vivo = 0; } if (!plan||!p||p.k!==plan.k) turn = 5; plan = p; if (!p||huecos) return;
    const g = new T.PlaneGeometry(1,1); g.rotateX(-Math.PI/2); huecos = new T.InstancedMesh(g,new T.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false}),8); huecos.frustumCulled = false; huecos.setColorAt(0,col('#fff')); huecos.count = 0; farm.add(huecos);
  }
  const unit = () => 2*view.d*Math.tan(cam.fov*Math.PI/360)/H;
  let half = 0, tick = 0; // con half, las sombras se rehacen una imagen sí y otra no
  let simple = 0; // gráficos sencillos, elegidos en Ajustes
  function sombras(on) { ren.shadowMap.enabled = on; for (const c of [farm,...Object.values(rooms)]) c.traverse(o => { if (o.isLight&&o.shadow) o.castShadow = on; }); mat.needsUpdate = true; }
  // Un paso menos de calidad, primero lo que menos se nota
  function lighter() { const n = pz.nivel(); if (dpr>1.5) dpr = 1.5; else if (n>1) pz.nivel(1); else if (dpr>1.1) dpr = 1.1; else if (!half) half = 1; else if (n) pz.nivel(0); else if (ren.shadowMap.enabled) sombras(false); else return false; resize(W,H); return true; }
  const level = () => ({dpr,half,n:pz.nivel()}), restore = l => { if (!l) return; dpr = l.dpr; half = l.half; pz.nivel(simple?0:l.n); resize(W,H); };
  function sencillo(v) { if (v===undefined||!!v===!!simple) return simple; simple = v?1:0; pz.nivel(v?0:2); dpr = v?1.5:2; half = simple; resize(W,H); return simple; }
  const toScreen = (x,y,z) => { _v.set(x,y,z).project(cam); return {x:(_v.x+1)/2*W, y:(1-_v.y)/2*H, ok:Math.abs(_v.x)<1.15&&Math.abs(_v.y)<1.1}; };
  // Piezas para dibujar el pueblo (pueblodib.js)
  W3.kit = () => ({T, P, Build, Many, xf, view, fx, col, person, part, heroLook, tree, pine, bush, flower, fence, windowAt, SKIN, HAIR, PANTS, farm, actors, ren, cam, GENTE:extra.GENTE, vecino:extra.vecino, deco, bicho:RZ.bicho, aire:pz.aire});
  return Object.assign(W3,{enPared, marca:null, prueba:() => prueba&&prueba.o, animal, amueblar, tocar, foto, fotoAdorno, level, restore, sencillo, plan:setPlan, pan, ground:bajoDedo, unit, tilt:() => Math.sin(view.p), look:o => { focus = {x:o.x,z:o.z,t:2.1}; }, dogReset:() => { dogK = -1; }, init, resize, draw, event, toScreen, lighter, burst, cheer:() => { fx.cheer = 1.1; }, poof:id => { const r = id==='granero' ? {x0:-10.2,x1:-3.6,z0:11.5,z1:14} : id==='casa' ? {x0:-15,x1:-7.5,z0:-7,z1:-5} : UNIT[id] ? Place.rect(S.map,id) : null; if (!r) return; for (let i=0;i<26;i++) { const a = Math.random(), b = Math.random(); fx.pop.push({k:'puff',s:1.6+Math.random(),x:r.x0+(r.x1-r.x0)*a,y:.2+Math.random()*1.6,z:r.z0+Math.min(3.5,r.z1-r.z0)*b,vx:(a-.5)*2,vy:1.4,vz:.6,t:-Math.random()*.3,l:1}); } }, snap:() => { view.snap = 1; fx.fly = []; fx.pop = []; }, use:s => { S = s; sig = ''; Place.use(s); }, SKIN, HAIR, SHIRT, info:() => ren.info.render});
})();
