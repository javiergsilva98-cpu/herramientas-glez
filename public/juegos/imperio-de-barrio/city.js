// La maqueta 3D: calles, edificios, interiores, gente y luz del día. Solo dibuja; las reglas están en sim.js.
const City = (() => {
const T3 = THREE, SPAN = 52;
const FX = {luz:0, tex:0, casas:0, verde:0, gente:0, vida:0, noche:0, granja:0, efectos:0, mini:0}, FXK = Object.keys(FX);
let ren, scene, cam, sun, hemi, S, W = 0, H = 0, ratio = 1, lots = {}, areas = {}, blocks = [], cart, office, crowd, heads, blobs, cars, wheels, walkers = [], traffic = [], guests = {}, rain, night = 0, smooth = null;
const mat = {}, view = {x:22, z:26, d:58, tx:22, tz:26, td:58, off:0, toff:0, side:0, tside:0}, focus = {id:null};
const col = new T3.Color(), M = new T3.Matrix4(), Q = new T3.Quaternion(), V = new T3.Vector3(), ONE = new T3.Vector3(1,1,1), UP = new T3.Vector3(0,1,0);
const rnd = seed => () => (seed = (seed*16807)%2147483647)/2147483647;
const DIR = new T3.Vector3(1,1.22,1).normalize();

// ---------- Constructor de piezas: todo se funde en una malla por edificio ----------
class Build {
  constructor() { this.p = {base:[[],[],[],[]], glassA:[[],[],[],[]], glassB:[[],[],[],[]], lamp:[[],[],[],[]]}; this.k = 0; this.y0 = 0; this.yh = 0; this.sk = []; }
  tri(k,a,b,c,n,cl) { if (this.mono) { k = 'base'; cl = this.mono; } const [P,N,C,K] = this.p[k], q = this.mono?0:this.tile?1:this.k, ao = FX.luz&&this.yh&&n[1]<.5; P.push(...a,...b,...c); for (let i=0;i<3;i++) { const f = ao ? .74+.3*Math.min(1,((i===0?a:i===1?b:c)[1]-this.y0)/this.yh) : 1; N.push(...n); C.push(cl.r*f,cl.g*f,cl.b*f); K.push(q); } }
  quad(k,a,b,c,d,n,cl) { this.tri(k,a,b,c,n,cl); this.tri(k,a,c,d,n,cl); }
  // Caja apoyada en y, centrada en x,z. Sin cara inferior
  box(x,y,z,w,h,d,c,k='base',ry=0) { if (k==='base') { this.y0 = y; this.yh = h; this.k = KIND[c]||(w>1.4&&d>1.4&&h>.9?2:0); if (FX.luz&&!this.mono&&w>2&&d>2&&h>1&&y>0&&y<.2) this.sk.push([x,z,w,d]); }
    const cl = new T3.Color(c), a = w/2, b = d/2, co = Math.cos(ry), si = Math.sin(ry), t = (px,py,pz) => [x+px*co+pz*si, y+py, z-px*si+pz*co], n = (nx,nz) => [nx*co+nz*si,0,-nx*si+nz*co];
    this.quad(k,t(-a,h,b),t(a,h,b),t(a,h,-b),t(-a,h,-b),[0,1,0],cl); this.quad(k,t(-a,0,b),t(a,0,b),t(a,h,b),t(-a,h,b),n(0,1),cl); this.quad(k,t(a,0,-b),t(-a,0,-b),t(-a,h,-b),t(a,h,-b),n(0,-1),cl);
    this.quad(k,t(a,0,b),t(a,0,-b),t(a,h,-b),t(a,h,b),n(1,0),cl); this.quad(k,t(-a,0,-b),t(-a,0,b),t(-a,h,b),t(-a,h,-b),n(-1,0),cl); this.k = this.yh = 0; return this;
  }
  cyl(x,y,z,r,h,c,s=8,r2=r,k='base') { if (FX.luz&&k==='base'&&h>.3) { this.y0 = y; this.yh = h; } const cl = new T3.Color(c); for (let i=0;i<s;i++) { const a = i/s*6.2832, b = (i+1)/s*6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), m = (a+b)/2, n = [Math.cos(m),(r-r2)/(h||1),Math.sin(m)]; this.quad(k,[x+cb*r,y,z+sb*r],[x+ca*r,y,z+sa*r],[x+ca*r2,y+h,z+sa*r2],[x+cb*r2,y+h,z+sb*r2],n,cl); if (r2>.01) this.tri(k,[x,y+h,z],[x+cb*r2,y+h,z+sb*r2],[x+ca*r2,y+h,z+sa*r2],[0,1,0],cl); } this.yh = 0; return this; }
  ball(x,y,z,r,c,sy=1,k='base') { const cl = new T3.Color(c), s = 7, R = 4, pt = (i,j) => { const t = j/R*Math.PI, f = i/s*6.2832; return [Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)]; }; for (let j=0;j<R;j++) for (let i=0;i<s;i++) { const a = pt(i,j), b = pt(i+1,j), d = pt(i,j+1), e = pt(i+1,j+1), w = v => [x+v[0]*r,y+v[1]*r*sy,z+v[2]*r], n = [(a[0]+e[0])/2,(a[1]+e[1])/2,(a[2]+e[2])/2]; if (j) this.tri(k,w(a),w(b),w(e),n,cl); if (j<R-1) this.tri(k,w(a),w(e),w(d),n,cl); } return this; }
  // Tejado a cuatro aguas
  roof(x,y,z,w,h,d,c,in_=.3) { const cl = new T3.Color(c), a = w/2, b = d/2, u = a*in_, v = b*in_, A = [x-a,y,z+b], B = [x+a,y,z+b], C = [x+a,y,z-b], D = [x-a,y,z-b], E = [x-u,y+h,z+v], F = [x+u,y+h,z+v], G = [x+u,y+h,z-v], I = [x-u,y+h,z-v], s = .62; this.quad('base',A,B,F,E,[0,s,.8],cl); this.quad('base',B,C,G,F,[.8,s,0],cl); this.quad('base',C,D,I,G,[0,s,-.8],cl); this.quad('base',D,A,E,I,[-.8,s,0],cl); this.quad('base',E,F,G,I,[0,1,0],cl); return this; }
  slope(x,y,z,w,d,h,c,c2,n=6) { for (let i=0;i<n;i++) { const cl = new T3.Color(i%2?c2:c), x0 = x-w/2+w*i/n, x1 = x0+w/n; this.quad('base',[x0,y,z+d],[x1,y,z+d],[x1,y+h,z],[x0,y+h,z],[0,.85,.5],cl); this.quad('base',[x0,y-.13,z+d],[x1,y-.13,z+d],[x1,y,z+d],[x0,y,z+d],[0,0,1],cl); } return this; }
  tree(x,z,s=1,c='#5f9a45') { this.cyl(x,.1,z,.09*s,.7*s,'#7a5636',5); this.ball(x,1.25*s+.1,z,.62*s,c,1.05); this.ball(x+.22*s,1.0*s+.1,z+.2*s,.4*s,new T3.Color(c).offsetHSL(0,0,.04).getStyle(),.9); return this; }
  // Parte una malla grande en cuadros, para no dibujar los que quedan fuera de la pantalla
  tiles(size=24) { const out = {}; for (const k in this.p) { const [P,N,C,K] = this.p[k]; for (let i=0;i<P.length;i+=9) { const id = Math.floor((P[i]+P[i+3]+P[i+6])/3/size)+','+Math.floor((P[i+2]+P[i+5]+P[i+8])/3/size), b = out[id] = out[id]||new Build(), q = b.p[k]; for (let j=0;j<9;j++) { q[0].push(P[i+j]); q[1].push(N[i+j]); q[2].push(C[i+j]); } for (let j=0;j<3;j++) q[3].push(K[i/3+j]); } } const g = new T3.Group(); for (const id in out) g.add(out[id].mesh()); if (this.sk.length) g.add(skirts(this.sk)); return g; }
  mesh(shadow=true) { const g = new T3.Group(); if (any()) for (const [k,q] of [['glassA',20],['glassB',21],['lamp',22]]) { const b = this.p.base, a = this.p[k]; for (let i=0;i<3;i++) for (const v of a[i]) b[i].push(v); for (let i=0;i<a[3].length;i++) b[3].push(q); this.p[k] = [[],[],[],[]]; } if (this.sk.length) g.add(skirts(this.sk)); for (const k in this.p) { const [P,N,C] = this.p[k]; if (!P.length) continue; const b = new T3.BufferGeometry(); b.setAttribute('position',new T3.Float32BufferAttribute(P,3)); b.setAttribute('normal',new T3.Float32BufferAttribute(N,3)); if (k==='base') { b.setAttribute('color',new T3.Float32BufferAttribute(C,3)); if (any()) b.setAttribute('kind',new T3.Float32BufferAttribute(this.p[k][3],1)); } const m = new T3.Mesh(b,mat[k]); m.castShadow = shadow && k!=='lamp'; m.receiveShadow = k==='base'; g.add(m); } return g; }
}
const drop = g => { if (!g) return; g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); g.parent && g.parent.remove(g); };

const WALLS0 = ['#f3e3c7','#f0c98f','#e9a487','#f6efe2','#d9b2a0','#e8d29a','#c9d3c0','#efb9a0'], ROOF = '#c9603f'; let WALLS = WALLS0;
const backs = (g,r) => (x,z,w,d,f,c,kind) => { if (FX.casas&&!g.mono) { const q = rnd(Math.floor(Math.abs(x*31+z*17)*100)+7); if (kind!=='of') { if (!WALLS2.includes(c)) c = WALLS2[Math.floor(q()*12)]; facade(g,x,.1,z,w,d,f,q,c); } else { const H = f*1.25; for (let i=0,n=Math.floor(w/1.15);i<=n;i++) g.box(x-w/2+i*w/n,.1,z+d/2+.05,.09,H,.16,'#fff'); for (let i=0,n=Math.floor(d/1.15);i<=n;i++) g.box(x+w/2+.05,.1,z-d/2+i*d/n,.16,H,.09,'#fff'); g.box(x,1.25,z+d/2+.35,1.7,.1,.8,'#e0702a'); rooftop(g,x,H+.32,z,w,d,q); for (let k=0;k<f;k+=2) for (let i=0;i<3;i++) if (FX.verde) g.blob(x+w/2+.12,.55+k*1.25,z-d/3+i*d/3,.2,'#5fa03c',.7,i,6,4); } } const h = f*1.25; g.box(x,.1,z,w,h,d,c); for (let k=0;k<f;k++) { const y = .55+k*1.25, nx = Math.floor(w/1.15), nz = Math.floor(d/1.15);
      for (let i=0;i<nx;i++) { const px = x-w/2+(i+.5)*w/nx, s = r()<.5?'glassA':'glassB'; if (kind==='of') g.box(px,y-.1,z+d/2,w/nx*.82,.95,.05,'#fff',s); else { g.box(px,y,z+d/2,.5,.72,.05,'#fff',s); g.box(px,y-.08,z+d/2+.06,.62,.07,.16,'#fbf6ec'); } }
      for (let i=0;i<nz;i++) { const pz = z-d/2+(i+.5)*d/nz, s = r()<.5?'glassA':'glassB'; if (kind==='of') g.box(x+w/2,y-.1,pz,.05,.95,d/nz*.82,'#fff',s); else { g.box(x+w/2,y,pz,.05,.72,.5,'#fff',s); if (r()<.3) { g.box(x+w/2+.2,y-.1,pz,.4,.06,.85,'#eee'); g.box(x+w/2+.38,y-.05,pz,.04,.32,.85,'#4c5560'); } } } }
    if (kind==='of') { g.box(x,h+.1,z,w+.1,.22,d+.1,'#eef0ee'); g.box(x-w*.2,h+.3,z,1,.6,1.2,'#aeb6bb'); g.box(x+w*.22,h+.3,z-.4,.7,.4,.7,'#c3cacd'); } else g.roof(x,h+.1,z,w+.5,1.15,d+.5,ROOF); };
function ground() {
  const g = new Build(), r = rnd(77); if (FX.casas) { const f = new Build(); props(f,rnd(991)); f.sk = []; minute(f); } if (FX.noche) garland(g); if (FX.verde) { const q = rnd(55); for (const [x,z,w,d] of [[17.6,25.4,.5,2.6],[20.6,27,1.4,.4],[24.4,27,1.4,.4],[27,25.6,.45,2.2],[20.2,23.8,1.3,.4]]) g.bed(x,z,w,d,q,.16); for (let i=0;i<150;i++) g.blade((q()<.5?17:23.2)+q()*4.2,23.6+q()*3.6,.16+q()*.12,'#8cc24a',q()*9,3,.08,.17); }
  // La maqueta descansa sobre un tablero
  g.box(22,-1.6,24,SPAN,1.15,56,'#b9824e'); g.box(22,-.45,21.9,SPAN-.5,.45,51.3,'#6d6f78');
  const road = '#5d616c', walk = '#d9cdb8';
  for (let c=0;c<3;c++) for (let q=0;q<3;q++) { const x = c*16+6, z = q*16+6; g.box(x,0,z,14,.1,14,walk); if (c===1&&q===1) continue; g.box(x,.1,z,12,.02,12,'#cbbd9f'); }
  // Líneas de la calzada y pasos de peatones
  for (const v of [14,30]) for (let i=-3;i<47;i+=1.6) { const near = [14,30].some(k => Math.abs(i-k)<2.4); if (near) continue; g.box(v,0,i,.1,.012,.8,'#e9e4d4'); g.box(i,0,v,.8,.012,.1,'#e9e4d4'); }
  for (const a of [14,30]) for (const b of [14,30]) for (const s of [-1,1]) for (let i=-2;i<=2;i++) { g.box(a+i*.38,0,b+s*1.75,.22,.014,.75,'#f4f0e4'); g.box(a+s*1.75,0,b+i*.38,.75,.014,.22,'#f4f0e4'); }
  // Playa y mar
  g.box(22,0,46.1,SPAN-.5,.1,2.1,'#e5d5bb'); for (let i=-3;i<47;i+=1.1) g.box(i,.1,46.1,.5,.012,.5,'#d2b58f');
  g.box(22,-.28,48.5,SPAN-.5,.3,2.9,'#efd9a2');
  for (let i=0;i<9;i++) { const x = 0+i*5.4+r()*1.4, c = ['#e0352b','#ffc52e','#2f7fd1','#fff'][i%4]; g.cyl(x,0,48.4,.04,1,'#eee',5); g.cyl(x,.95,48.4,.75,.3,c,8,.05); g.box(x+.9,.03,48.7,.38,.1,.95,'#fff'); }
  for (let i=0;i<9;i++) { const x = -1+i*5.8; g.cyl(x,.1,46.6,.09,1.7,'#8a6038',5,.06); for (let a=0;a<6;a++) g.box(x+Math.cos(a*1.05)*.42,1.75,46.6+Math.sin(a*1.05)*.42,.95,.07,.24,a%2?'#4f9a55':'#3f8748','base',-a*1.05); }
  // Edificios de fondo de cada manzana
  const back = backs(g,r);
  const B = (c,q,x,z,w,d,f,k,cl) => back(c*16+x,q*16+z,w,d,f,cl||WALLS[Math.floor(r()*WALLS.length)],k);
  B(0,0,3,2.6,5.4,4.4,3,'','#d9927a'); B(1,0,2.9,2.7,5.2,4.6,4); B(2,0,2.1,2.6,3.9,4.8,6,'of','#dfe4e4'); B(2,0,5.6,1.7,2.1,3,4,'of','#b9c6cb');
  B(0,1,2.6,2.6,4.6,4.4,3); B(2,1,2.7,2.6,4.9,4.4,5,'of','#cfd8d6'); B(0,2,2.6,2.6,4.8,4.2,3); B(1,2,2.9,2.7,5.2,4.4,4); B(2,2,2.6,2.6,4.8,4,5,'','#f6efe2');
  // Plaza Mayor: jardín, fuente y bancos
  g.box(22,.1,25.4,11.6,.03,5.2,'#e6d3ae'); g.box(19.2,.12,25.4,4.6,.05,3.9,'#86b45c'); g.box(25.2,.12,25.4,4.4,.05,3.9,'#86b45c');
  g.cyl(22.2,.12,25.4,1.05,.3,'#e9e2d2',14); g.cyl(22.2,.42,25.4,.9,.03,'#5cb6cf',14); g.cyl(22.2,.4,25.4,.14,.8,'#e9e2d2',8); g.cyl(22.2,1.15,25.4,.42,.1,'#e9e2d2',10,.5); g.ball(22.2,1.42,25.4,.16,'#8fd6e6');
  for (const [x,z] of [[17.6,24.2],[20.2,26.5],[18.4,26.2],[24.3,24.3],[26.6,26.4],[26.2,24.2]]) g.tree(x,z,.95+r()*.3,r()<.5?'#5f9a45':'#78a83f');
  for (const x of [19.4,25]) { g.box(x,.12,27.6,1.2,.28,.35,'#8a5a33'); g.box(x,.4,27.45,1.2,.25,.06,'#8a5a33'); }
  // Árboles de acera y farolas
  for (let c=0;c<3;c++) for (let q=0;q<3;q++) { const x = c*16, z = q*16; for (const k of [2.4,9.4]) { g.tree(x+k,z+12.62,.62,'#6da24b'); g.tree(x+12.62,z+k-1.6,.62,'#6da24b'); } }
  for (let c=0;c<3;c++) for (let q=0;q<3;q++) for (const [a,b] of [[5.9,12.75],[12.75,6.1]]) { const x = c*16+a, z = q*16+b; g.cyl(x,.1,z,.045,2,'#39424d',5); g.ball(x,2.2,z,.17,'#fff',1,'lamp'); }
  glowG.push(...(g.glow||[])); const m = any() ? g.tiles() : g.mesh(); scene.add(m); ensanche(); countryside(); if (FX.vida) lively();
  const sea = new T3.Mesh(new T3.PlaneGeometry(SPAN-.5,3.4), mat.sea); sea.rotation.x = -Math.PI/2; sea.position.set(22,-.12,50.05); scene.add(sea);
  // Charcos de luz de las farolas
  const L = []; for (let c=0;c<3;c++) for (let q=0;q<3;q++) L.push([c,q]); scene.add(pools(L));
}
// ---------- El Ensanche, al oeste, y el campo que rodea la ciudad ----------
function ensanche() {
  const g = new Build(), r = rnd(521), back = backs(g,r), X = -16;
  g.box(-12,-1.6,24,16,1.15,56,'#b9824e'); g.box(-11.4,-.45,21.9,15.3,.45,51.3,'#6d6f78');
  for (let q=0;q<3;q++) { const z = q*16+6; g.box(-10,0,z,14,.1,14,'#d9cdb8'); g.box(-10,.1,z,12,.02,12,'#cbbd9f');
    for (const k of [2.4,9.4]) { g.tree(X+k,q*16+12.62,.62,'#6da24b'); g.tree(X+12.62,q*16+k-1.6,.62,'#6da24b'); } for (const [a,b] of [[5.9,12.75],[12.75,6.1]]) { g.cyl(X+a,.1,q*16+b,.045,2,'#39424d',5); g.ball(X+a,2.2,q*16+b,.17,'#fff',1,'lamp'); } }
  for (let i=-3;i<47;i+=1.6) if (![14,30].some(k => Math.abs(i-k)<2.4)) for (const x of [-2,-18]) g.box(x,0,i,.1,.012,.8,'#e9e4d4'); for (const z of [14,30]) for (let i=-15;i<-4;i+=1.6) g.box(i,0,z,.8,.012,.1,'#e9e4d4');
  for (const b of [14,30]) for (const s of [-1,1]) for (let i=-2;i<=2;i++) { g.box(-2+i*.38,0,b+s*1.75,.22,.014,.75,'#f4f0e4'); g.box(-2+s*1.75,0,b+i*.38,.75,.014,.22,'#f4f0e4'); }
  g.box(-12,0,46.1,16,.1,2.1,'#e5d5bb'); for (let i=-19;i<-4;i+=1.1) g.box(i,.1,46.1,.5,.012,.5,'#d2b58f'); g.box(-12,-.28,48.5,16,.3,2.9,'#efd9a2');
  for (let i=0;i<3;i++) { const x = -17.5+i*5; g.cyl(x,0,48.4,.04,1,'#eee',5); g.cyl(x,.95,48.4,.75,.3,['#2f7fd1','#fff','#e0352b'][i],8,.05); g.box(x+.9,.03,48.7,.38,.1,.95,'#fff'); }
  back(X+2.6,2.5,4.8,4.4,5,'#e9d3b0'); back(X+2.6,16+2.6,4.6,4.4,4,'#d9b2a0'); back(X+2.6,32+2.6,4.8,4.2,3,'#c9d3c0'); back(X+6.4,16+1.6,2,2.6,6,'#cfd8d6','of');
  glowG.push(...(g.glow||[])); scene.add(any()?g.tiles():g.mesh(),pools([[-1,0],[-1,1],[-1,2]])); const s = new T3.Mesh(new T3.PlaneGeometry(16,3.4),mat.sea); s.rotation.x = -Math.PI/2; s.position.set(-12,-.12,50.05); scene.add(s);
}
const GRASS = '#93b562', DIRT = '#c9b184';
function countryside() {
  const g = new Build(), r = rnd(909), t = new Build();
  g.box(-41,-1.6,16,42,1.15,72,'#b9824e'); g.box(-40.4,-.45,14,42.7,.5,67.6,GRASS); g.box(-12,-1.6,-20.2,48,1.15,.4,'#b9824e');
  // Carretera que une el campo con la ciudad y con el Parque Norte, y caminos de tierra
  const road = (x,z,w,d) => g.box(x,.04,z,w,.03,d,'#6d6f78'); road(-39,14,40,2); road(-42,14,2,64); road(-39,-2,40,2); for (let i=-58;i<-20;i+=1.6) for (const z of [14,-2]) if (Math.abs(i+42)>1.6) g.box(i,.07,z,.8,.012,.1,'#e9e4d4'); for (let i=-17;i<46;i+=1.6) if (Math.abs(i-14)>1.6&&Math.abs(i+2)>1.6) g.box(-42,.07,i,.1,.012,.8,'#e9e4d4');
  g.box(-30,.05,30,22,.02,1.2,DIRT); g.box(-51,.05,30,16,.02,1.2,DIRT); g.box(-51,.05,4,16,.02,1.1,DIRT);
  // Campos de cultivo: surcos de colores
  // Las parcelas y la casa de la finca se dibujan aparte: cambian con la partida
  // Prado con vacas y ovejas, vallado
  const fence = (x0,z0,x1,z1) => { const n = Math.round(Math.hypot(x1-x0,z1-z0)/1.6); for (let i=0;i<=n;i++) g.box(x0+(x1-x0)*i/n,.05,z0+(z1-z0)*i/n,.09,.55,.09,'#8a6038'); for (const y of [.25,.45]) g.box((x0+x1)/2,y,(z0+z1)/2,Math.abs(x1-x0)||.05,.06,Math.abs(z1-z0)||.05,'#a27a4b'); };
  g.box(-51,.05,38,15,.03,12,'#84ad55'); for (const f of [[-58.5,32,-43.6,32],[-58.5,44,-43.6,44],[-58.5,32,-58.5,44],[-43.6,32,-43.6,44]]) fence(...f);
  const cow = (x,z,c,s=1) => { g.box(x,.32*s,z,.85*s,.42*s,.4*s,c); g.box(x+.5*s,.5*s,z,.26*s,.28*s,.26*s,c); g.box(x-.15*s,.5*s,z,.3*s,.25*s,.42*s,s<1?c:'#3a322c'); for (const a of [-.3,.3]) for (const b of [-.13,.13]) g.box(x+a*s,.05,z+b*s,.09*s,.3*s,.09*s,s<1?'#3a322c':c); };
  if (!FX.granja) for (let i=0;i<4;i++) cow(-54+i*2.4+r(),40+r()*3,'#faf6ec',.7);
  // Granja de un vecino: casa, granero, silo y balas de paja
  const barn = (x,z,c) => { g.box(x,.05,z,4.2,2,3.4,c); g.roof(x,2.05,z,4.7,1.5,3.9,'#6d4a3a',.28); g.box(x,.05,z+1.72,1.3,1.35,.06,'#f4ead8'); g.box(x,.1,z+1.76,1.1,1.2,.04,c); for (const s of [-1,1]) g.box(x+s*1.45,.9,z+1.72,.5,.5,.05,'#f4ead8'); };
  if (FX.granja) rural(g,r); else { barn(-53.5,8.2,'#b5432f'); g.box(-47.4,.05,8,3,1.7,2.6,'#f3e3c7'); g.roof(-47.4,1.75,8,3.5,1,3.1,ROOF); g.box(-47.4,.05,9.33,.6,1,.05,'#7a4a2c'); for (const s of [-1,1]) g.box(-47.4+s,.65,9.32,.5,.55,.05,'#fff',s>0?'glassA':'glassB'); g.cyl(-57,.05,8,.85,3.6,'#cfd6d8',12); g.cyl(-57,3.65,8,.9,.7,'#aeb7ba',12,.1); for (const [x,z] of [[-50.6,6.4],[-50,10.6],[-51.3,11]]) g.cyl(x,.05,z,.42,.6,'#e2be5a',10); }
  // Molino, estanque y colinas con pinos
  g.cyl(-30.5,.05,37,1.1,3.4,'#f4ead8',10,.75); g.cyl(-30.5,3.45,37,.95,1,'#8a4b2a',10,.05); g.box(-29.8,2.9,37.9,.16,.16,.5,'#5b4a3c'); if (!FX.granja) for (const a of [0,1]) { g.box(-29.8,a?1.7:2.9,38.15,a?.22:3.4,a?2.9:.22,.06,'#e8d8b8'); } g.cyl(-24.4,.05,35.6,2.7,.04,'#58bcd6',16); g.cyl(-24.4,.03,35.6,3.1,.04,'#d9cba0',16);
  for (const [x,z,s] of [[-57,-16,3.4],[-51.5,-18,2.6],[-45.5,-17,3],[-39,-17.6,2.4],[-58,-6,2.2]]) g.cyl(x,.03,z,s,s*.42,'#7fa354',10,s*.35);
  const pine = (x,z,s) => { t.cyl(x,.05,z,.1*s,.5*s,'#6b4a30',5); t.cyl(x,.4*s,z,.62*s,.95*s,'#3f7448',6,.18*s); t.cyl(x,1.05*s,z,.44*s,.95*s,'#4a8552',6,.02); };
  for (let i=0;i<34;i++) { const x = -59+r()*22, z = -19+r()*6; pine(x,z,.9+r()*.8); } for (let i=0;i<16;i++) pine(-59.2+r()*1.6,-3+r()*50,.8+r()*.6);
  for (const [x,z] of [[-20.4,2],[-20.4,6],[-20.4,10],[-20.4,34],[-20.4,38],[-20.4,42],[-31,2.4],[-40.4,3],[-41.2,15],[-41.2,28.6],[-41.2,31],[-27.6,41.5],[-23,42.5],[-33,43.4]]) t.tree(x,z,.8+r()*.5,r()<.5?'#5f9a45':'#78a83f');
  // Playa salvaje
  g.box(-41,-.28,48.7,42,.3,2.6,'#efd9a2'); for (let i=0;i<9;i++) g.ball(-59+i*4.6+r()*2,-.05,48.4+r(),.35+r()*.4,'#a9a294',.7);
  scene.add(any()?g.tiles():g.mesh(),any()?t.tiles():t.mesh()); const s = new T3.Mesh(new T3.PlaneGeometry(41.7,3.4),mat.sea); s.rotation.x = -Math.PI/2; s.position.set(-40.9,-.12,50.05); scene.add(s);
}
// Parcelas de la finca. Las que aún no son tuyas las cultiva un vecino
const NEIGH = {A:['#8d6b45','verdura'], B:['#94744a','vid'], C:['#b08d58','trigo'], D:['#94744a','girasol'], E:['#a88452','patata'], F:['#8d6b45','maiz']};
const plotSig = id => { const P = S.farm&&S.farm.plots[id]; return P ? [P.k?1:0,P.crop,P.g>=1?6:Math.floor(P.g*5.99),P.pest,P.w<.12?0:P.w<.45?1:2].join() : 'x'+(S.farm?1:0)+(forSale()?1:0); };
// Lo tuyo lleva valla blanca, con la entrada abierta hacia el camino; lo ajeno, ninguna: un cartel y colores más apagados
function fence(g,x0,z0,x1,z1,gate) { railing(g,x0,z0,x1,z0); railing(g,x0,z0,x0,z1); railing(g,x1,z0,x1,z1); const [a,b] = gate; if (a>x0) railing(g,x0,z1,a,z1); if (b<x1) railing(g,b,z1,x1,z1); }
const plotFence = (g,L) => fence(g,-L.w/2-.22,-L.d/2-.22,L.w/2+.22,L.d/2+.22,[-.9,.9]);
const faded = c => new T3.Color(c).lerp(new T3.Color('#b5ad97'),.42).getStyle(), forSale = () => !!S.farm&&S.lvl>=Sim.need(S,'gente');
function plotHit(m,id,L,P) {
  const p = new T3.Mesh(new T3.BoxGeometry(L.w+.4,.3,L.d+.4),mat.none); p.position.y = .15; p.userData.lot = P ? 'plot-'+id : S.farm ? 'f:tierra:'+id : 'farm'; m.add(p); m.userData.hit = p;
  if (!P&&S.farm) { const b = new Build(); for (const s of [-.95,.95]) b.box(s,.05,L.d/2+.1,.1,1.35,.1,'#8a6038'); m.add(b.mesh()); const t = sign(forSale()?'SE VENDE':'DEL VECINO',forSale()?'#c0392b':'#8b8371',2.3); t.position.set(0,1.15,L.d/2+.17); m.add(t); } return m;
}
// Cada cosa de la finca abre lo suyo: [a dónde lleva, x, y, z, ancho, alto, fondo], desde el centro del patio
function yardThings() {
  const F = S.farm; if (!F) return []; const u = F.up, L = [['inicio',-2.6,1.4,-2.5,3.7,2.8,3.2],['almacen',2.4,1.5,-2.6,3.1,3,2.8]];
  if (u.granero) L.push(['almacen',4.3,1.6,-3.2,1.1,3.2,3]); if (F.heir||u.gallinero) L.push(['gallinas',-2.9,.4,2.6,3.2,.8,2.9]); if (u.pocilga) L.push(['cerdos',1,.4,2.7,3.6,.8,2.9]); if (F.stand&&F.stand.on) L.push(['puesto',3.1,1.05,5,2.9,2.1,1.7]);
  if (u.conservera) L.push(['obras:conservera',-3.7,.8,.35,1.7,1.6,1.4]); if (u.obrador) L.push(['obras:obrador',3.85,.8,1,1.6,1.6,2]); if (u.tractor) L.push(['obras:tractor',.4,.6,.35,1.8,1.2,1]); if (u.riego) L.push(['obras:riego',-.5,1.3,-3.9,1,2.6,1]); if (F.work) L.push(['obras:'+F.work.k,0,.7,4.2,1.7,1.4,.5]); return L;
}
function yardHit(m,F) {
  const p = new T3.Mesh(new T3.BoxGeometry(9.8,.2,9.8),mat.none); p.position.y = .1; p.userData.lot = 'farm'; m.add(p); m.userData.hit = p;
  m.userData.more = yardThings().map(([k,x,y,z,w,h,d]) => { const b = new T3.Mesh(new T3.BoxGeometry(w,h,d),mat.none); b.position.set(x,y,z); b.userData.lot = 'f:'+k; m.add(b); return b; }); if (F) { const g = new Build(); fence(g,-4.85,-4.85,4.85,4.75,[.35,4.6]); m.add(g.mesh()); } return m;
}
function makePlot(id) {
  if (FX.granja) return plotPlus(id);
  const L = PLOTS[id], P = S.farm&&S.farm.plots[id], g = new Build(), r = rnd(id.charCodeAt(0)*97), sm = P&&P.k, w = L.w*(sm?.62:1), d = L.d*(sm?.62:1);
  // Un huerto pequeño, con el resto de la tierra sin trabajar
  if (sm) { g.box(0,.04,0,L.w,.04,L.d,'#9fb06a'); for (let i=0;i<26;i++) { const x = (r()-.5)*L.w, z = (r()-.5)*L.d; if (Math.abs(x)<w/2+.3&&Math.abs(z)<d/2+.3) continue; g.box(x,.08,z,.16+r()*.2,.2+r()*.3,.16,r()<.3?'#c9b25a':'#7d9a4a','base',r()*2); } }
  if (P) plotFence(g,L);
  if (!P) { const fd = S.farm?faded:v => v, s = fd(NEIGH[id][0]); g.box(0,.05,0,w,.05,d,s); cropRows(g,NEIGH[id][1],w,d,r,{big:.9,tint:fd,soil:s,k:1.7}); }
  else { const wet = P.w<.12?'#b8996b':P.w<.45?'#9a7a50':'#7a5a3a';
    g.box(0,.05,0,w,.05,d,wet); if (P.crop) grown(g,P,w,d,r,wet,1.45); else furrows(g,w,d,wet);
    for (const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) g.box(x*(w/2+.12),.05,z*(d/2+.12),.12,.6,.12,'#a27a4b'); if (Sim.farm.barn(S,'riego')) for (let i=.8;i<d-.2;i+=1.6) g.box(0,.17,-d/2+i,w-.4,.04,.05,'#33434d'); }
  const m = g.mesh(P&&P.g>.3); m.position.set(L.x,0,L.z); return plotHit(m,id,L,P);
}
const yardSig = () => { const F = S.farm; return F ? Object.values(F.up).join()+(F.work?F.work.k:'')+'|'+Math.ceil(F.hens/20)+'|'+Math.min(8,Math.ceil(Sim.farm.pigs(F)/3))+'|'+(Sim.farm.fat(F)?1:0)+F.label+Sim.farm.onShow(F).slice(0,5).join()+(F.heir||0) : 'x'; };
function makeYard() {
  if (FX.granja) return yardPlus();
  const F = S.farm, g = new Build(), r = rnd(41), u = F?F.up:{}, W1 = F?'#f6ecd6':'#d8ccb4', RF = F?ROOF:'#8f6a58'; g.box(0,.05,0,9.4,.04,9.4,F?'#cdb98c':'#a9b173');
  // Casa
  g.box(-2.5,.08,-2.3,3.6,2,2.8,W1); g.roof(-2.5,2.08,-2.3,4.1,1.2,3.3,RF); g.box(-3.4,2.3,-2.6,.4,1.3,.4,'#b58a72'); g.box(-2.5,.08,-.88,.7,1.25,.06,'#7a4a2c'); for (const x of [-3.65,-1.35]) g.box(x,.8,-.88,.6,.65,.05,'#fff',F?'glassA':'glassB'); g.box(-2.5,1.45,-.6,1.5,.08,.7,RF);
  if (!F) { for (let i=0;i<14;i++) g.box(-4+r()*8,.08,r()*4,.1,.35+r()*.3,.1,'#7d9a4a'); g.box(2.4,.05,3.9,.1,1.2,.1,'#8a6038'); g.box(4.2,.05,3.9,.1,1.2,.1,'#8a6038'); }
  else {
    // Granero y silos
    const n = u.granero; g.box(2.4,.08,-2.6,3,1.9+n*.25,2.7,'#b5432f'); g.roof(2.4,1.98+n*.25,-2.6,3.4,1.2,3.1,'#6d4a3a',.28); g.box(2.4,.08,-1.22,1.2,1.4,.06,'#f4ead8'); g.box(2.4,.12,-1.18,1,1.22,.04,'#9b3525'); for (let i=0;i<n;i++) { g.cyl(4.25,.08,-3.6+i*1.25,.52,2.5+i*.25,'#cfd6d8',10); g.cyl(4.25,2.58+i*.25,-3.6+i*1.25,.55,.45,'#aeb7ba',10,.08); }
    const pen = (x,z,w,d,c) => { g.box(x,.08,z,w,.03,d,c); for (const [a,b,l,q] of [[x,z-d/2,w,0],[x,z+d/2,w,0],[x-w/2,z,d,1],[x+w/2,z,d,1]]) { for (const y of [.25,.45]) g.box(a,y,b,q?.05:l,.05,q?l:.05,'#b98d5c'); } };
    if (F.heir&&!u.gallinero) { pen(-2.9,2.6,3.2,2.9,'#bfa56c'); g.box(-3.8,.08,1.9,1.1,.75,.9,'#a9794a'); g.roof(-3.8,.83,1.9,1.4,.4,1.2,'#6d4a3a'); }
    // Puesto de la entrada, con lo que haya a la vista
    if (F.stand&&F.stand.on) { const x = 3.1, z = 4.9, L = Sim.farm.onShow(F), C = {brote:'#7cc152',verdura:'#5fae45',patata:'#c9a26a',tomate:'#d8412f',fresa:'#e02f4b',huevos:'#f6ecd6',leche:'#ffffff',carne:'#c4562e',salchicha:'#b5432f',salsa:'#b5301f',mermelada:'#8a2b4a'}; g.box(x,.08,z,2.5,.75,.9,'#b98d5c'); g.box(x,.83,z,2.7,.07,1.05,'#e8cf9c'); for (const k of [-1.2,1.2]) g.box(x+k,.08,z-.4,.09,2,.09,'#8a6038'); for (let i=0;i<6;i++) g.box(x-1.17+i*.47,1.95,z+.1,.47,.08,1.5,i%2?'#fff':'#5d8a3c'); L.slice(0,5).forEach((k,i) => { const a = x-1+i*.5; g.box(a,.9,z+.1,.42,.13,.6,'#8a6038'); for (let j=0;j<4;j++) g.ball(a-.1+(j%2)*.2,1.07,z-.02+(j>>1)*.24,.1,C[k]); }); g.box(x+1.55,.08,z+.3,.12,.9,.12,'#8a6038'); g.box(x+1.55,.95,z+.3,.34,.3,.26,'#c0392b'); }
    if (u.conservera) { g.box(-3.7,.08,.35,1.5,1+u.conservera*.12,1.2,'#f1e3c8'); g.roof(-3.7,1.08+u.conservera*.12,.35,1.8,.5,1.5,'#c0392b'); for (let i=0;i<3;i++) { g.cyl(-4.1+i*.4,.08,1.12,.13,.3,['#b5301f','#8a2b4a','#e5a823'][i],8); g.cyl(-4.1+i*.4,.38,1.12,.14,.06,'#d9d9d9',8); } }
    if (u.gallinero||F.heir) { const k = 1+u.gallinero*.2; if (u.gallinero) pen(-2.9,2.6,3.2,2.9,'#bfa56c'); if (u.gallinero) { g.box(-3.6,.35,1.9,1.4*k,.8*k,1,'#e3b04b'); g.roof(-3.6,.35+.8*k,1.9,1.7*k,.5,1.3,'#7a4a2c'); g.box(-3.6,.08,1.9,1.2,.27,.8,'#8a6038'); } for (let i=0;i<Math.min(10,Math.ceil(F.hens/25));i++) { const x = -4.2+r()*2.7, z = 2.8+r()*1.1, c = r()<.5?'#fff':'#c4743a'; g.box(x,.12,z,.26,.2,.17,c); g.box(x+.14,.26,z,.11,.14,.11,c); g.box(x+.14,.39,z,.08,.05,.04,'#d8342a'); } }
    if (u.pocilga) { const k = Sim.farm.pigs(F), fat = Sim.farm.fat(F)?1.25:1; pen(1,2.7,3.6,2.9,'#8a6a4a'); g.box(2,.08,1.8,1.5+u.pocilga*.2,.9,1,'#c9b8a4'); g.box(2,.98,1.8,1.8+u.pocilga*.2,.1,1.3,'#7b8790'); for (let i=0;i<Math.min(8,Math.ceil(k/3));i++) { const x = -.4+i%4*.75+r()*.2, z = 2.8+Math.floor(i/4)*.65, s = fat; g.box(x,.18,z,.5*s,.27*s,.27*s,'#e9a5a0'); g.box(x+.3*s,.22,z,.17,.2,.2,'#e2928d'); for (const q of [-.15,.15]) g.box(x+q,.08,z,.07,.12,.2,'#c97f7a'); } }
    if (u.obrador) { g.box(3.85,.08,1,1.4,1.3+u.obrador*.15,1.9,'#eef0ee'); g.box(3.85,1.38+u.obrador*.15,1,1.6,.12,2.1,'#17606b'); g.cyl(4.2,1.4,.5,.13,.9,'#aeb7ba',7); g.box(3.85,.08,1.97,.5,1,.05,'#17606b'); }
    if (F.work) { g.box(0,.08,4.2,1.6,.5,.4,'#c58e4d'); for (const x of [-.7,.7]) g.box(x,.08,4.2,.09,1.4,.09,'#e5a823'); g.box(0,1.1,4.2,1.7,.3,.07,'#ffc52e'); }
    g.tree(-4.3,-4,.9); g.tree(-.2,-4,.8,'#78a83f'); }
  const m = g.mesh(); m.position.set(YARD.x,0,YARD.z); const t = sign(F?F.label.toUpperCase():'SE VENDE',F?'#5d8a3c':'#c0392b',F?3:2.3); t.position.set(F?-1.3:3.3,F?.95:1.1,F?4.6:4.02); m.add(t); if (F) t.scale.setScalar(.9);
  return yardHit(m,F);
}
const field = {}; let yard = null, prado = null;
// El prado: el establo y, en calidad baja, las vacas. Todo él lleva a la ficha de las vacas
const cowsIn = () => { const F = S.farm; return F ? Math.min(12,F.cows>6?6+Math.ceil((F.cows-6)/3):F.cows) : 0; }, pradoSig = () => { const F = S.farm; return F ? [F.up.establo,F.work&&F.work.k==='establo'?1:0,FX.granja?0:cowsIn(),S.lvl>=Sim.need(S,'vacas')?1:0].join() : 'x'; };
function makePrado() {
  const F = S.farm, g = new Build(), r = rnd(77), n = F?F.up.establo:0, X = 3.6, Z = -4, m0 = (x,z,c) => { g.box(x,.32,z,.85,.42,.4,c); g.box(x+.5,.5,z,.26,.28,.26,c); g.box(x-.15,.5,z,.3,.25,.42,'#3a322c'); for (const a of [-.3,.3]) for (const b of [-.13,.13]) g.box(x+a,.05,z+b,.09,.3,.09,c); };
  if (n) { const w = 3.6+n*.7, h = 1.25+n*.12; g.box(X,.06,Z,w+.5,.04,2.9,'#c9b184'); g.box(X,.08,Z-.35,w,h,1.7,'#f3e3c7'); g.roof(X,.08+h,Z-.35,w+.5,.95,2.3,'#a83224'); g.box(X,.08+h*.62,Z+.52,w,.06,.05,'#7a4a2c'); for (let i=0;i<n+2;i++) { const x = X-w/2+(i+.5)*w/(n+2); g.box(x,.08,Z+.51,w/(n+2)-.3,h*.6,.04,'#5b4330'); } g.box(X-w/2-.45,.08,Z-.2,.62,.62,.9,'#dfe6e8'); g.cyl(X-w/2-.45,.7,Z-.2,.12,.12,'#8d979c',8); g.box(X-.6,.08,Z+1.15,1.7,.3,.42,'#a9794a'); g.box(X-.6,.3,Z+1.15,1.5,.12,.3,'#e2be5a'); }
  if (F&&F.work&&F.work.k==='establo') { for (const x of [-.7,.7]) g.box(X+x-3.4,.08,Z+1.6,.09,1.4,.09,'#e5a823'); g.box(X-3.4,1.1,Z+1.6,1.7,.3,.07,'#ffc52e'); }
  if (!FX.granja) for (let i=0,k=F?cowsIn():5;i<k;i++) m0(-6+(i%6)*2.1+r()*.8,-1.4+Math.floor(i/6)*2.6+r()*1.6,i%2?'#f4efe4':'#b97b4f');
  const m = g.mesh(); m.position.set(-51,0,38); const p = new T3.Mesh(new T3.BoxGeometry(14.6,.4,11.6),mat.none), q = new T3.Mesh(new T3.BoxGeometry(6,2.4,3),mat.none); p.position.y = .2; q.position.set(X,1.2,Z); const id = F ? 'f:vacas' : 'farm'; p.userData.lot = q.userData.lot = id; m.add(p); m.userData.hits = [p]; if (n) { m.add(q); m.userData.hits.push(q); }
  if (F&&!n) { const t = sign(S.lvl>=Sim.need(S,'vacas')?'SITIO PARA VACAS':'PRADO','#5d8a3c',3); t.position.set(0,.95,6.15); const b = new Build(); for (const x of [-1.2,1.2]) b.box(x,.05,6.08,.1,1.1,.1,'#8a6038'); m.add(b.mesh()); m.add(t); } return m;
}
let nCow = -1;
function refreshFarm(all) { let ch = false; for (const id in PLOTS) { const s = plotSig(id); if (all||!field[id]||field[id].sig!==s) { if (field[id]) drop(field[id]); field[id] = makePlot(id); field[id].sig = s; scene.add(field[id]); ch = true; } } const y = yardSig(); if (all||!yard||yard.sig!==y) { if (yard) drop(yard); yard = makeYard(); yard.sig = y; scene.add(yard); ch = true; } const q = pradoSig(); if (all||!prado||prado.sig!==q) { if (prado) drop(prado); prado = makePrado(); prado.sig = q; scene.add(prado); ch = true; } if (S.farm&&nCow!==cowsIn()) { nCow = cowsIn(); ch = true; }
  const f = S.fleet ? 'f'+S.fleet.n : S.lvl>=Sim.need(S,'transporte') ? 'v' : ''; if (all||f!==sigF) { sigF = f; if (depot) drop(depot); depot = null; if (f) { depot = makeDepot(); scene.add(depot); } ch = true; } if (ch) syncFarm(); return ch; }
let depot = null, sigF = ''; const DEPOT = {x:-35.6,z:-7.6};
// Quien trabaja en el campo va de una parcela a otra
function farmers(time) { const F = S.farm; if (!F) { idleFarm(); return; } const h = Sim.hour(S); const seller = Sim.farm.at(F,'puesto'), wait = Sim.farm.waiting(F);
  // Sin nadie en la venta, quienes esperan se quedan delante del puesto; con alguien, van y vienen
  if (seller&&h>8.5&&h<20) person(YARD.x+3.1,.1,YARD.z+4.05,1,'#d9a27a','#5d8a3c',0);
  if (!seller) for (let i=0;i<Math.min(5,wait);i++) person(YARD.x+2.2+i*.55,.1+Math.max(0,Math.sin(time*2.2+i*1.9)-.75)*.12,YARD.z+5.95+(i%2)*.35,1,['#d9a27a','#f2c9a5','#8a5a3c'][i%3],['#e0567a','#2f7fd1','#f6d04d','#7a4fb0','#fff'][i],3.14);
  if (seller&&F.stand&&F.stand.on&&h>9&&h<20&&Sim.farm.onShow(F).length) { const n = Math.min(6,1+Math.round(Sim.farm.standFlow(S,3)*.7)); for (let i=0;i<n;i++) { const c = (time*(.05+i*.006)+i*.41)%1, a = c<.35?c/.35:c<.65?1:1-(c-.65)/.35, x = YARD.x+3.1+(i%3-1)*.7+(1-a)*(9+i), z = YARD.z+5.9+(1-a)*.35; person(x,.1+(a<1?Math.abs(Math.sin(time*7+i))*.05:0),z,1,['#d9a27a','#f2c9a5','#8a5a3c'][i%3],['#e0567a','#2f7fd1','#f6d04d','#7a4fb0','#fff','#c4562e'][i],c<.35?-1.57:c<.65?3.14:1.57); } } 
  faena(time,h);
}
// El ciudadano morado: el primero, delante de la finca (o de tu puesto); los demás dan vueltas a una manzana del centro o pasan junto a la finca
let vio = null, vioP = 0;
function purple(dt,time) {
  const o = S.vio&&S.vio.on; if (!o) { vio = null; return; } if (speed_) vioP += dt; let x, z, a; const n = Math.floor(o.s*10), sway = Math.sin(vioP*.22+o.s*40);
  if (o.first&&!S.farm&&S.biz.length) { const b = S.biz[0], p = b.lot?LOT[b.lot]:SPOT[b.spot]; const q = ring(Math.floor(p.x/16),Math.floor(p.z/16),vioP*.8,12.7); [x,z] = q; a = q[2]; }
  else if (o.first||n===9) { x = YARD.x-1.2+sway*3.6; z = YARD.z+7.1; a = Math.cos(vioP*.22+o.s*40)>0?1.57:-1.57; }
  else { const q = ring(n%3,Math.floor(n/3),o.s*520+vioP*.8,12.7); x = q[0]; z = q[1]; a = q[2]; }
  vio = {x,z}; person(x,.1+Math.abs(Math.sin(time*5))*.07*(speed_?1:0),z,1.6,'#b48af0','#7b2fd6',a,['#a273ea','#4b1590','#5a1cab']);
}
// ¿Se ha tocado al ciudadano morado? El margen da para un dedo
const vioAt = (x,y) => { if (!vio) return false; const [a,b] = project(vio.x,.8,vio.z), [,t] = project(vio.x,1.7,vio.z); return Math.hypot(x-a,y-b)<Math.max(26,(b-t)*1.3); };
function pools(L) {
  const p = [], uv = []; for (const [c,q] of L) for (const [a,b] of [[5.9,12.75],[12.75,6.1]]) { const x = c*16+a, z = q*16+b, s = 2.7; p.push(x-s,.15,z+s,x+s,.15,z+s,x+s,.15,z-s,x-s,.15,z+s,x+s,.15,z-s,x-s,.15,z-s); uv.push(0,0,1,0,1,1,0,0,1,1,0,1); }
  const b = new T3.BufferGeometry(); b.setAttribute('position',new T3.Float32BufferAttribute(p,3)); b.setAttribute('uv',new T3.Float32BufferAttribute(uv,2)); const pool = new T3.Mesh(b,mat.pool); pool.renderOrder = 2; return pool;
}
// ---------- Barrios que se abren después: hasta entonces, maqueta sin pintar ----------
const AREA_B = {norte:[[-1,-1],[-2,-1]], fragua:[[0,-1],[1,-1]], altos:[[2,-1],[3,-1],[3,0]], muelle:[[3,1],[3,2]]};
function makeArea(k,st) {
  const g = new Build(), r = rnd({norte:421, fragua:311,altos:733,muelle:977}[k]), on = st==='on', B = AREA_B[k], grp = new T3.Group(), back = backs(g,r); if (!on) g.mono = new T3.Color('#ece6d8');
  // Tablero: rectángulos [x0,z0,x1,z1]
  const R = {norte:[[-36,-20,-4,-4]], fragua:[[-4,-20,30,-4]], altos:[[30,-20,64,-4],[48,-4,64,14]], muelle:[[48,14,64,52]]}[k];
  for (const [a,b,c,d] of R) { g.box((a+c)/2,-1.6,(b+d)/2,c-a,1.15,d-b,'#b9824e'); const e = k==='muelle' ? 47.4 : d+(d<0?.25:0), x0 = a<0 ? a+.25 : a-(k==='altos'&&a===30?0:.25), x1 = c>60 ? c-.25 : c, z0 = b<-10 ? b+.25 : b; g.box((x0+x1)/2,-.45,(z0+e)/2,x1-x0,.45,e-z0,'#6d6f78'); }
  for (const [c,q] of B) { const x = c*16+6, z = q*16+6, X = c*16, Z = q*16; g.box(x,0,z,14,.1,14,'#d9cdb8'); g.box(x,.1,z,12,.02,12,k==='altos'?'#a9bf7c':k==='fragua'||k==='norte'?'#b5aa97':'#c2b08f');
    for (const t of k==='altos' ? [1,4.2,7.4,10.4] : [2.4,9.4]) { g.tree(X+t,Z+12.62,k==='altos'?.8:.6,k==='altos'?'#4f8f4a':'#6da24b'); g.tree(X+12.62,Z+t-1.2,k==='altos'?.8:.6,k==='altos'?'#7aa83e':'#6da24b'); }
    for (const [a,b] of [[5.9,12.75],[12.75,6.1]]) { g.cyl(X+a,.1,Z+b,.045,2,'#39424d',5); g.ball(X+a,2.2,Z+b,.17,'#fff',1,'lamp'); }
    if (!on) for (const l of LOTS) if (l.area===k && Math.floor(l.x/16)===c && Math.floor(l.z/16)===q) { const h = l.home?2.6:3.5+(l.size==='L'?.8:0), [w,d] = l.f==='S'?[l.w,l.d]:[l.d,l.w]; g.box(l.x,.1,l.z,w,h,d,'#fff'); g.roof(l.x,h+.1,l.z,w+.3,.8,d+.3,'#fff'); } }
  const lane = (x0,x1,z0,z1) => { if (x0===x1) for (let i=z0;i<z1;i+=1.6) g.box(x0,0,i,.1,.012,.8,'#e9e4d4'); else for (let i=x0;i<x1;i+=1.6) g.box(i,0,z0,.8,.012,.1,'#e9e4d4'); };
  if (k==='norte') { lane(-34,-4,-2,-2); lane(-18,-18,-18,-4); lane(-2,-2,-18,-4);
    // Nave comercial, depósito, aparcamiento y cartel de carretera
    for (const [x,c,c2] of [[-13,'#dfe4e4','#2e7d4f'],[-29,'#e9dcc6','#d98a1f']]) { g.box(x,.1,-13.3,5.6,2.4,4.6,c); g.box(x,2.5,-13.3,5.8,.35,4.8,c2); g.box(x,.5,-10.98,4.6,1.3,.05,'#fff','glassA'); for (let i=0;i<3;i++) g.box(x-1.6+i*1.6,2.85,-13.6,.8,.4,.8,'#aeb6bb'); }
    for (const X of [-16,-32]) for (let i=0;i<4;i++) { g.box(X+6.3+i*.55,.125,-9.6,.05,.01,1.6,'#fff'); if (r()<.6) g.box(X+6.57+i*.55,.13,-9.6,.4,.3,1.1,['#d94a3a','#3f7fb5','#f3f1ea','#5a6470'][i]); }
    g.cyl(-20.6,.1,-5.4,.1,4.2,'#7b7f86',6); g.box(-20.6,4.2,-5.4,2.2,1.2,.16,'#17606b'); g.box(-20.6,4.5,-5.3,1.7,.18,.05,'#fff'); g.box(-20.6,4.85,-5.3,1.2,.18,.05,'#ffc52e'); }
  if (k==='fragua') { lane(-3,29,-2,-2); lane(14,14,-18,-4);
    // Naves con cubierta de sierra, chimeneas y contenedores
    for (const [x,z,w,c] of [[2.7,-13.3,5.4,'#b0593f'],[18.8,-13.3,5.4,'#8f979c']]) { g.box(x,.1,z,w,2.6,4.6,c); for (let i=0;i<3;i++) { const X = x-w/2+(i+.5)*w/3; g.box(X-w/12,2.7,z,w/6,.95,4.6,'#d8dcdc'); g.box(X+w/12-.02,2.7,z,w/6,.45,4.6,'#7d858a'); g.box(X-w/6+.03,2.85,z,.05,.65,4.2,'#fff','glassA'); } for (let i=0;i<3;i++) g.box(x-w/2+1+i*1.7,.8,z+2.32,1,1,.05,'#fff',i%2?'glassA':'glassB'); }
    g.cyl(5.6,.1,-15.1,.38,6.2,'#a34a32',9,.28); g.cyl(5.6,5.2,-15.1,.33,.5,'#efe6d6',9,.31); g.cyl(21.8,.1,-15,.8,3.2,'#cfd6d8',10); g.cyl(21.8,3.3,-15,.8,.4,'#aeb7ba',10,.1);
    for (const [x,z,c] of [[6.4,-13.1,'#d98a1f'],[6.4,-12.2,'#2f7fd1'],[22.6,-12.9,'#c9452f']]) g.box(x,.12,z,1.6,.75,.72,c); g.box(6.4,.88,-12.6,1.6,.75,.72,'#4f9a55'); }
  if (k==='altos') { lane(31,61,-2,-2); lane(30,30,-18,-4); lane(46,46,-18,12); lane(49,61,14,14);
    const villa = (x,z,c) => { g.box(x,.1,z,3.6,2.1,3,c); g.box(x+.9,2.2,z-.2,1.9,1.2,2.4,'#fff'); g.roof(x+.9,3.4,z-.2,2.3,.6,2.8,'#4a5560'); g.box(x-.9,2.2,z,1.75,.12,2.9,'#d9c39a'); for (const a of [-1.1,0,1.1]) g.box(x+a,.5,z+1.52,.7,1.1,.05,'#fff',r()<.5?'glassA':'glassB'); g.box(x+1.82,.5,z,.05,1.1,1.6,'#fff','glassB'); };
    for (const [c,q] of B) { const X = c*16, Z = q*16; villa(X+2.4,Z+1.9,['#f6efe2','#e9d8c2','#dfe4e4'][c%3]); g.box(X+2.2,.12,Z+4.9,2.6,.05,1.3,'#eee7d6'); g.box(X+2.2,.15,Z+4.9,2.2,.04,.95,'#58bcd6'); g.tree(X+5.2,Z+1,1.05,'#3f8748'); g.tree(X+5.4,Z+3.4,.85,'#4f9a55'); for (let i=0;i<5;i++) g.box(X+.25,.12,Z+.6+i*1.2,.4,.5,1,'#4f8a44'); } }
  if (k==='altos') { // Parque con estanque y pista de tenis
    g.box(56.9,.12,4.3,3.4,.04,5.6,'#c9694a'); g.box(56.9,.15,4.3,2.6,.03,4.8,'#3f8a6a'); g.box(56.9,.16,4.3,2.7,.45,.05,'#f4f0e6'); g.cyl(59.3,.12,8.6,1.3,.05,'#58bcd6',14); for (const [x,z] of [[59.4,1.2],[59.6,4],[59.2,6.2],[57.2,9.6],[56.6,8.2],[60,10.6]]) g.tree(x,z,.8+r()*.4,r()<.5?'#4f8f4a':'#7aa83e'); }
  if (k==='muelle') { lane(46,46,16,45); lane(49,61,30,30); lane(49,61,14,14);
    for (const [c,q] of B) { const X = c*16, Z = q*16; for (let i=0;i<2;i++) { const x = X+1.5+i*2.7; g.box(x,.1,Z+2.4,2.5,3.1,4.2,['#a8553c','#b9775a','#8f4a38','#c49a78'][(i+q*2)%4]); g.roof(x,3.2,Z+2.4,2.7,1.2,4.4,'#5b636b',.05); for (let f=0;f<2;f++) g.box(x,.7+f*1.2,Z+4.52,.8,.75,.05,'#fff',r()<.5?'glassA':'glassB'); } }
    // Muelle de piedra, grúa, barcos y faro
    g.box(55.9,-.45,47.7,15.7,.55,2.4,'#b9b2a2'); for (let i=0;i<7;i++) g.cyl(49.5+i*2.2,.1,48.5,.13,.3,'#39424d',6); g.box(61.2,.1,47.6,.9,.12,.9,'#7a3b2a'); g.box(61.2,.2,47.6,.28,4.6,.28,'#e0a020'); g.box(60.1,4.7,47.9,4,.26,.26,'#e0a020'); g.box(58.4,2.6,48.4,.04,2.1,.04,'#333'); g.box(58.4,2.1,48.4,.8,.5,.6,'#2f7fd1');
    for (const [x,c,l] of [[51.4,'#d63d2e',2.6],[55.2,'#17606b',2.1]]) { g.box(x,-.2,50.1,l,.45,1,c); g.box(x,.25,50.1,l+.1,.08,1.1,'#fff'); g.box(x-l*.2,.33,50.1,l*.35,.55,.7,'#fff8ea'); g.cyl(x+l*.15,.3,50.1,.04,1.7,'#7a5636',5); }
    g.cyl(62.4,-.4,50.6,.9,.5,'#8d8778',9); g.cyl(62.4,.1,50.6,.5,3.4,'#f4f0e6',10,.36); g.cyl(62.4,1.2,50.6,.47,.6,'#d63d2e',10,.44); g.cyl(62.4,3.5,50.6,.3,.45,'#fff',8,.3,'lamp'); g.cyl(62.4,3.95,50.6,.42,.4,'#d63d2e',8,.02); }
  if (st==='work') { g.mono = null; const a = AREAS[k]; for (const [dx,h] of [[-3,7.5],[4,5.5]]) { g.box(a.x+dx,.1,a.z,.3,h,.3,'#e5a823'); g.box(a.x+dx+1.4,h,a.z,5,.28,.28,'#e5a823'); g.box(a.x+dx-1.2,h-.4,a.z,.7,.5,.5,'#7b7f86'); g.box(a.x+dx+3.2,h-2,a.z,.04,2,.04,'#333'); g.box(a.x+dx+3.2,h-2.5,a.z,.8,.5,.6,'#c9603f'); } }
  if (on) glowG.push(...(g.glow||[])); grp.add(g.mesh(on)); if (on) grp.add(pools(B));
  if (k==='muelle') { const s = new T3.Mesh(new T3.PlaneGeometry(15.7,2.9),mat.sea); s.rotation.x = -Math.PI/2; s.position.set(55.9,-.12,50.3); grp.add(s); }
  grp.userData.hits = R.map(([a,b,c,d]) => { const h = new T3.Mesh(new T3.BoxGeometry(c-a-1,4,d-b-1),mat.none); h.position.set((a+c)/2,2,(b+d)/2); h.userData.lot = 'z:'+k; grp.add(h); return h; });
  return grp;
}


// ---------- MEJORAS GRÁFICAS: cada una se enciende por separado ----------

const any = () => FXK.some(k => FX[k]);
const U = {uT:{value:0}, uTex:{value:0}, uCloud:{value:0}, uWind:{value:0}, uWet:{value:0}, uGA:{value:new T3.Color()}, uGB:{value:new T3.Color()}, uLamp:{value:new T3.Color()}, uNight:{value:0}, uSky:{value:new T3.Color()}};
const KIND = {'#c9603f':1, '#6d6f78':4, '#5d616c':4, '#d9cdb8':5, '#cbbd9f':5, '#e6d3ae':5, '#c2b08f':5, '#b5aa97':5, '#d8c9a8':5, '#e5d5bb':5, '#93b562':6, '#84ad55':6, '#86b45c':6, '#a9bf7c':6, '#7fa354':6, '#b9824e':7, '#8a5a33':7, '#a27a4b':7, '#8a6038':7, '#c9b184':8, '#a88452':8, '#8d6b45':8, '#94744a':8, '#b08d58':8, '#efd9a2':8, '#b5432f':10, '#a8553c':3, '#b9775a':3, '#8f4a38':3, '#c49a78':3, '#b0593f':3, '#a34a32':3};
const NOISE = `float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
function dress(m,inst) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms,U);
    s.vertexShader = s.vertexShader.replace('#include <common>',`#include <common>
attribute float kind; ${inst?'attribute vec3 aSkin; attribute vec3 aHair; attribute vec3 aPants;':''} uniform float uT,uWind; varying float vK; varying vec3 vP,vNo; varying vec2 vW;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
vK=kind; vP=position; vNo=normal; ${inst?`
if(kind>29.5&&kind<34.5){ vec3 ip=instanceMatrix[3].xyz; float ph=sin((ip.x+ip.z)*6.5); float sd=sign(position.x); if(position.y<.36) transformed.z+=ph*sd*.5*(.36-position.y); else if(abs(position.x)>.13&&position.y<.64) transformed.z-=ph*sd*.55*(.64-position.y); }`:`
if(kind>8.5&&kind<9.5){ vec3 q=(modelMatrix*vec4(position,1.)).xyz; float w=sin(uT*1.7+q.x*.55+q.z*.4)+.5*sin(uT*3.1+q.x*1.7); transformed.x+=w*.055*uWind*max(0.,position.y-.1); transformed.z+=w*.03*uWind*max(0.,position.y-.1); }`}
vec4 w4=vec4(transformed,1.);
#ifdef USE_INSTANCING
w4=instanceMatrix*w4;
#endif
vW=(modelMatrix*w4).xz;`);
    if (inst) s.vertexShader = s.vertexShader.replace('#include <color_vertex>',`vColor=color; if(kind>30.5&&kind<31.5) vColor*=instanceColor; else if(kind>29.5&&kind<30.5) vColor*=aSkin; else if(kind>31.5&&kind<32.5) vColor*=aPants; else if(kind>32.5&&kind<33.5) vColor*=aHair;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uT,uTex,uCloud,uWet,uNight; uniform vec3 uGA,uGB,uLamp,uSky; varying float vK; varying vec3 vP,vNo; varying vec2 vW; ${NOISE}
vec3 deco(vec3 c){ vec3 n=abs(vNo); vec2 u=n.y>.75?vP.xz:(n.z>n.x?vP.xy:vP.zy); float px=max(fwidth(u.x),fwidth(u.y)); float k=vK;
 if(k<.5){ return c; }
 if(k<1.5){ vec2 r=n.z>n.x?vP.xy:vP.zy; float hh=r.y*7.; float f=1.-smoothstep(.06,.2,px*1.4); float row=fract(hh),id=floor(hh); float wv=.5+.5*sin(r.x*27.+id*0.); float t=h2(vec2(floor(r.x*4.3),id)); c*=mix(1.,(.74+.3*wv)*(.8+.28*row)*(.9+.2*t),f); return c*(.94+.12*vn(vP.xz*1.3)); }
 if(k<2.5){ float f=1.-smoothstep(.08,.3,px); c*=1.+f*.07*(vn(u*9.)-.5); c*=.93+.13*vn(u*1.1+vP.y); return c; }
 if(k<3.5){ float f=1.-smoothstep(.03,.12,px); vec2 b=u*vec2(3.,7.); b.x+=mod(floor(b.y),2.)*.5; vec2 g=fract(b); float j=step(.07,g.x)*step(.13,g.y); vec3 br=c*(.82+.36*h2(floor(b))); return mix(c,mix(c*1.35+.05,br,j),f); }
 if(k<4.5){ float f=1.-smoothstep(.06,.3,px); c*=.88+.2*vn(vP.xz*.7)+f*.16*(vn(vP.xz*19.)-.5); float pu=smoothstep(.45,.62,vn(vP.xz*.45+7.))*uWet; c=mix(c*(1.-.35*uWet),uSky*.8,pu*.55); return c; }
 if(k<5.5){ if(n.y<.75) return c*.9; float f=1.-smoothstep(.04,.16,px); vec2 b=vP.xz*1.9; vec2 g=fract(b); float j=min(step(.05,g.x),step(.05,g.y)); float t=h2(floor(b)); c*=mix(1.,(.9+.17*t)*(.8+.2*j),f); c*=.95+.1*vn(vP.xz*.5); return mix(c,c*.72,uWet*.8); }
 if(k<6.5){ float a=vn(vP.xz*.35),b=vn(vP.xz*1.7),f=1.-smoothstep(.05,.25,px); c*=mix(vec3(.82,.9,.7),vec3(1.12,1.08,.95),a*.6+b*.4); return c*(1.+f*.2*(vn(vP.xz*11.)-.5)); }
 if(k<7.5){ float f=1.-smoothstep(.05,.3,px); vec2 q=n.y>.75?vP.xz:vec2(vP.x+vP.z,vP.y); return c*(.9+.2*vn(vec2(q.x*.6,q.y*9.)))*(1.-f*.12*step(.93,fract(q.y*2.4))); }
 if(k<8.5){ float f=1.-smoothstep(.05,.25,px); return c*(.88+.24*vn(vP.xz*1.4)+f*.14*(vn(vP.xz*13.)-.5)); }
 if(k>9.5&&k<10.5){ float f=1.-smoothstep(.04,.16,px); vec2 q=n.z>n.x?vP.xy:vP.zy; return c*(1.-f*.22*step(.88,fract(q.x*3.6)))*(.93+.14*h2(vec2(floor(q.x*3.6),3.))); }
 return c; }`)
    .replace('#include <color_fragment>','#include <color_fragment>\nif(uTex>.5) diffuseColor.rgb=deco(diffuseColor.rgb);')
    .replace('#include <opaque_fragment>',`
if(uCloud>.01){ float cl=vn(vW*.055+vec2(uT*.05,uT*.022))*.65+vn(vW*.13+vec2(uT*.07,0.))*.35; outgoingLight*=1.-uCloud*smoothstep(.5,.66,cl); }
if(vK>19.5&&vK<20.5||vK>20.5&&vK<21.5){ bool a=vK<20.5; vec3 g=a?uGA:uGB; vec2 u=abs(vNo.z)>abs(vNo.x)?vP.xy:vP.zy; if(uTex>.5){ float s=fract((u.x+u.y*.8)*.62); g*=1.+.24*(1.-uNight)*(smoothstep(.0,.04,s)-smoothstep(.2,.24,s)); float id=h2(floor(vP.xz*.9)+floor(vP.y*.8)); g*=mix(1.,.55+.45*id,uNight); } outgoingLight=g; }
else if(vK>21.5&&vK<22.5) outgoingLight=vColor*uLamp*(1.+uNight*.35); else if(vK>22.5&&vK<23.5) outgoingLight=vec3(.75,.05,.04)*(.5+uNight*.7);
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'ib'+(inst?1:0); return m;
}
T3.ShaderChunk.tonemapping_pars_fragment = T3.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{[^}]*\}/,`vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; float l=dot(color,vec3(.3,.59,.11)); color=max(vec3(0.),mix(vec3(l),color,1.1)); color=mix(color,.72+.28*(1.-exp(-(color-.72)/.28)),step(.72,color)); vec3 g=sqrt(color); g=mix(g,g*g*(3.-2.*g),.24); return g*g; }`);

// Sombra suave donde una pieza toca el suelo
function skirts(L,y=.137,e=.75,a=.42) { const p = [], c = [], q = (A,B,C,D,ca,cb,cc,cd) => { p.push(...A,...B,...C,...A,...C,...D); for (const v of [ca,cb,cc,ca,cc,cd]) c.push(.13,.09,.12,v); };
  for (const [x,z,w,d] of L) { const x0 = x-w/2, x1 = x+w/2, z0 = z-d/2, z1 = z+d/2, X0 = x0-e, X1 = x1+e, Z0 = z0-e, Z1 = z1+e; q([X0,y,Z1],[X1,y,Z1],[x1,y,z1],[x0,y,z1],0,0,a,a); q([X1,y,Z1],[X1,y,Z0],[x1,y,z0],[x1,y,z1],0,0,a,a); q([X1,y,Z0],[X0,y,Z0],[x0,y,z0],[x1,y,z0],0,0,a,a); q([X0,y,Z0],[X0,y,Z1],[x0,y,z1],[x0,y,z0],0,0,a,a); }
  const b = new T3.BufferGeometry(); b.setAttribute('position',new T3.Float32BufferAttribute(p,3)); b.setAttribute('color',new T3.Float32BufferAttribute(c,4)); const m = new T3.Mesh(b,mat.ao); m.renderOrder = 1; return m; }

// ---------- Piezas nuevas para el constructor ----------
const lum = (c,k,w=0) => new T3.Color(c).multiplyScalar(k).lerp(new T3.Color('#ffe08a'),w);
Object.assign(Build.prototype,{
  // Masa de hojas: redondeada, oscura por abajo y clara por arriba
  blob(x,y,z,r,c,sy=1,seed=0,s=8,R=5) { const lo = lum(c,.5), hi = lum(c,1.18,.1), pt = (i,j) => { const t = j/R*Math.PI, f = i/s*6.2832; return [Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)]; }, k = v => 1+.09*Math.sin(v[0]*5+seed)*Math.cos(v[2]*6+seed*2), w = v => { const q = k(v); return [x+v[0]*r*q,y+v[1]*r*sy*q,z+v[2]*r*q]; };
    const put = v => { const [P,N,C,K] = this.p.base, cl = this.mono||lo.clone().lerp(hi,Math.pow(v[1]*.5+.5,1.1)); P.push(...w(v)); N.push(...v); C.push(cl.r,cl.g,cl.b); K.push(this.mono?0:9); };
    for (let j=0;j<R;j++) for (let i=0;i<s;i++) { const a = pt(i,j), b = pt(i+1,j), d = pt(i,j+1), e = pt(i+1,j+1); if (j) { put(a); put(b); put(e); } if (j<R-1) { put(a); put(e); put(d); } } return this; },
  // Perfil lateral (x,y) con grosor en z: coches, graneros, cascos
  extr(x,y,z,pts,d,c,k='base',ry=0) { const cl = new T3.Color(c), n = pts.length, co = Math.cos(ry), si = Math.sin(ry), t = (a,b,e) => [x+a*co+e*si,y+b,z-a*si+e*co], nn = (a,b,e) => [a*co+e*si,b,-a*si+e*co]; let cx = 0, cy = 0; for (const p of pts) { cx += p[0]/n; cy += p[1]/n; }
    for (let i=0;i<n;i++) { const a = pts[i], b = pts[(i+1)%n], L = Math.hypot(b[0]-a[0],b[1]-a[1])||1, N = nn((b[1]-a[1])/L,-(b[0]-a[0])/L,0); this.quad(k,t(a[0],a[1],d/2),t(a[0],a[1],-d/2),t(b[0],b[1],-d/2),t(b[0],b[1],d/2),N,cl); this.tri(k,t(cx,cy,d/2),t(a[0],a[1],d/2),t(b[0],b[1],d/2),nn(0,0,1),cl); this.tri(k,t(cx,cy,-d/2),t(b[0],b[1],-d/2),t(a[0],a[1],-d/2),nn(0,0,-1),cl); } return this; },
  wheel(x,y,z,r,w,c='#1f2227',hub='#c9d0d4') { const f = (R,W,cc,s=10) => { const p = []; for (let i=0;i<s;i++) p.push([Math.cos(i/s*6.2832)*R,Math.sin(i/s*6.2832)*R]); this.extr(x,y,z,p,W,cc); }; f(r,w,c); f(r*.5,w+.03,hub,6); return this; },
  blade(x,z,h,c,seed,n=3,sp=.09,y0=.08) { const lo = lum(c,.6), hi = lum(c,1.15,.12), [P,N,C,K] = this.p.base; for (let i=0;i<n;i++) { const a = seed*3.1+i*6.2832/n, dx = Math.cos(a)*sp, dz = Math.sin(a)*sp, ex = Math.cos(a+1.2)*sp*1.3, ez = Math.sin(a+1.2)*sp*1.3; for (const [q,cl] of [[[x+dx,y0,z+dz],lo],[[x-dx*.2-ez*.5,y0,z-dz*.2+ex*.5],lo],[[x+ex,y0+h*(.8+.2*Math.sin(seed*7+i)),z+ez],hi]]) { P.push(...q); N.push(.25,.9,.35); C.push(cl.r,cl.g,cl.b); K.push(9); } } return this; },
  flower(x,z,c,h=.22,y0=.12) { const cl = new T3.Color(c), g = new T3.Color('#4f8a3a'), y = y0+h, r = .075, [P,N,C,K] = this.p.base; const T = (a,b,d,cc) => { P.push(...a,...b,...d); for (let i=0;i<3;i++) { N.push(0,1,.2); C.push(cc.r,cc.g,cc.b); K.push(9); } }; T([x-.02,y0,z],[x+.02,y0,z],[x,y,z],g); for (let i=0;i<4;i++) { const a = i*1.5708, b = a+1.5708; T([x,y+.05,z],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],cl); } return this; },
  bed(x,z,w,d,r,y=.12) { this.box(x,y,z,w,.12,d,'#8a6a4a'); const C = ['#e8506e','#ffc52e','#fff','#c86bd6','#f07f1b'], n = Math.round(w*d*20), k = Math.floor(r()*5); for (let i=0;i<n;i++) this.flower(x-w/2+.07+r()*(w-.14),z-d/2+.07+r()*(d-.14),C[(k+(r()<.3?1:0))%5],.16+r()*.12,y+.1); return this; },
});
const baseTree = Build.prototype.tree, baseRoof = Build.prototype.roof, baseBall = Build.prototype.ball;
Build.prototype.ball = function(x,y,z,r,c,sy=1,k='base') { if (k==='lamp') (this.glow = this.glow||[]).push([x,y,z,r]); if (FX.verde&&k==='base'&&(c==='#5f9a45'||c==='#4f9a55')) return this.blob(x,y,z,r*1.05,c,sy,x+z); return baseBall.call(this,x,y,z,r,c,sy,k); };
const LEAF = ['#5fa03c','#74b03a','#4c9148','#8fb83a'];
Build.prototype.tree = function(x,z,s=1,c='#5f9a45') { if (!FX.verde||this.mono) return baseTree.call(this,x,z,s,c); const h = Math.abs(Math.sin(x*12.9+z*78.2)*43758)%1, y = .1; if (s<.05) return this;
  if (h>.9&&s<.8) { for (let i=0;i<4;i++) this.blob(x,y+(.5+i*.42)*s,z,(.34-i*.06)*s,'#3f8748',1.15,h*9+i,7,4); return this; }              // ciprés
  const col = h>.8 ? '#e58fb4' : h>.7 ? '#f0a53a' : LEAF[Math.floor(h*4/.7)%4]; this.cyl(x,y,z,.1*s,.8*s,'#7a5636',6,.06*s); this.box(x+.1*s,y+.55*s,z,.05*s,.3*s,.05*s,'#7a5636','base',.5);
  this.blob(x,y+1.28*s,z,.56*s,col,.95,h*9); for (let i=0;i<4;i++) { const a = i*1.57+h*6; this.blob(x+Math.cos(a)*.38*s,y+(1.02+.13*(i%2))*s,z+Math.sin(a)*.38*s,(.36+.05*(i%3))*s,col,.9,h*9+i,7,4); } return this; };
const ROOFS = ['#cf6a48','#bd5f48','#d98a5c','#b5604f','#9a6a58','#647684'], WALLS2 = ['#f9e8c4','#f5bd84','#ee9a8a','#f6f2e8','#ecbda8','#f5d47c','#9fcdbd','#f6bcb8','#a9cbe2','#d8e6c4','#e8aebf','#f8e2cf'];
Build.prototype.roof = function(x,y,z,w,h,d,c,in_=.3) { if (!FX.casas||this.mono) { this.tile = 1; baseRoof.call(this,x,y,z,w,h,d,c,in_); this.tile = 0; return this; } const k = Math.abs(Math.sin(x*3.7+z*9.1+w)*999)%1; if (c===ROOF) c = ROOFS[Math.floor(k*6)]; this.box(x,y-.09,z,w-.06,.1,d-.06,'#fbf3e4'); this.tile = 1; baseRoof.call(this,x,y+.04,z,w,h*1.12,d,c,in_); this.tile = 0;
  if (w>2.5&&w<9&&h>.7) { const s = k<.5?1:-1; this.box(x+s*w*.24,y+h*.25,z-d*.12,.36,h*.95,.36,'#c98868'); this.box(x+s*w*.24,y+h*1.2,z-d*.12,.46,.1,.46,'#7d6a5e'); this.cyl(x+s*w*.24,y+h*1.3,z-d*.12,.09,.2,'#a8583c',6);
    const q = z+d*.3; this.box(x-s*w*.14,y+.18,q,.72,.62,.6,'#fbf3e4'); this.box(x-s*w*.14,y+.27,q+.31,.42,.4,.03,'#fff','glassA'); this.extr(x-s*w*.14,y+.8,q,[[-.46,0],[.46,0],[0,.34]],.7,c);
    if (k>.6) { this.cyl(x-s*w*.05,y+h,z-.1,.02,.85,'#5b6168',4); for (const e of [.55,.7,.82]) this.box(x-s*w*.05,y+h+e,z-.1,.5-e*.3,.02,.02,'#5b6168'); } } return this; };
// Fachada con cornisas, zócalo, balcones y azotea con cosas
function facade(g,x,y,z,w,d,f,r,wall,o={}) { const H = 1.25, trim = '#fff6e6', h = f*H; if (o.base!==0) g.box(x,y,z,w+.1,.34,d+.1,'#a89884'); for (let k=1;k<=f;k++) g.box(x,y+k*H-.06,z,w+.09+(k===f?.1:0),k===f?.14:.07,d+.09+(k===f?.1:0),trim); for (const s of [-1,1]) g.box(x+s*(w/2-.04),y,z+d/2-.04,.16,h,.16,trim); g.box(x+w/2-.04,y,z-d/2+.04,.16,h,.16,trim);
  const nx = Math.floor(w/1.15), nz = Math.floor(d/1.15), IR = '#3b434c'; for (let k=1;k<f;k++) for (let i=0;i<nx;i++) if (r()<.36) { const X = x-w/2+(i+.5)*w/nx, Y = y+k*H+.05; g.box(X,Y,z+d/2+.24,.86,.06,.46,'#efe4d0'); g.box(X,Y+.36,z+d/2+.46,.86,.03,.03,IR); for (let j=0;j<6;j++) g.box(X-.4+j*.16,Y+.05,z+d/2+.46,.02,.32,.02,IR); for (const s of [-.42,.42]) g.box(X+s,Y+.36,z+d/2+.24,.03,.03,.44,IR); if (r()<.7) { g.box(X-.05,Y+.06,z+d/2+.38,.5,.12,.12,'#b8573a'); for (let j=0;j<5;j++) g.flower(X-.26+j*.1,z+d/2+.38,['#e8506e','#ffc52e','#fff','#c86bd6'][Math.floor(r()*4)],.12,Y+.16); } else if (r()<.5) for (let j=0;j<4;j++) g.box(X-.3+j*.2,Y+.06,z+d/2+.485,.15,.3,.015,['#fff','#e8506e','#5fa8d8','#ffc52e'][j]); }
    else if (r()<.4) { const X = x-w/2+(i+.5)*w/nx, c = ['#d9572f','#2f8f86','#e0a62e','#c2496b'][Math.floor(x+z+20)%4]; g.slope(X,y+k*H+1.02,z+d/2+.02,.66,.34,.18,c,'#fff8ea',4); }
  for (let k=1;k<f;k++) for (let i=0;i<nz;i++) if (r()<.18) { const Z = z-d/2+(i+.5)*d/nz; g.box(x+w/2+.16,y+k*H+.02,Z+.42,.3,.28,.34,'#dfe4e4'); g.box(x+w/2+.32,y+k*H+.06,Z+.42,.01,.2,.22,'#7d858a'); } }
function rooftop(g,x,y,z,w,d,r,bare) { const t = '#fff6e6'; for (const s of [-1,1]) { g.box(x+s*(w/2-.05),y,z,.12,.3,d,t); g.box(x,y,z+s*(d/2-.05),w,.3,.12,t); } if (bare) return; const k = Math.floor(r()*3);
  if (k===0) { g.box(x-w*.18,y+.01,z,w*.45,.03,d*.6,'#a9783f'); g.cyl(x-w*.18,y,z,.03,1.1,'#eee',5); g.cyl(x-w*.18,y+1,z,.75,.28,['#e8506e','#2f8f86','#ffc52e'][Math.floor(r()*3)],8,.04); for (const s of [-1,1]) g.box(x-w*.18+s*.5,y+.03,z+.3,.24,.22,.5,'#fff'); for (let i=0;i<4;i++) { g.box(x+w*.12,y,z-d*.3+i*d*.2,.3,.22,.3,'#b8573a'); if (FX.verde) g.blob(x+w*.12,y+.36,z-d*.3+i*d*.2,.22,'#5fa03c',1,i,6,4); else g.ball(x+w*.12,y+.36,z-d*.3+i*d*.2,.22,'#5f9a45'); } }
  if (k===1) for (let i=0;i<Math.floor(w/1.3);i++) for (const s of [-.24,.2]) g.extr(x-w/2+.8+i*1.2,y+.05,z+s*d,[[-.45,0],[.45,0],[.45,.03],[-.45,.42]],d*.3,'#2f4f86'); 
  if (k===2) { for (const a of [-1,1]) for (const b of [-1,1]) g.box(x+w*.2+a*.32,y,z-d*.1+b*.32,.07,.6,.07,'#6b4a30'); g.cyl(x+w*.2,y+.6,z-d*.1,.52,.85,'#a9673e',10); g.cyl(x+w*.2,y+1.45,z-d*.1,.58,.32,'#6b5a4e',10,.05); g.box(x-w*.24,y,z+d*.12,.9,.5,.6,'#c3cacd'); g.cyl(x-w*.24,y+.5,z+d*.12,.2,.05,'#4c5560',8); } }
// Mobiliario de calle, solo donde no hay un local delante ni un sitio para el puesto: así no tapa sus mejoras
function props(g,r) { const bench = (x,z,e) => { const w = e?.34:1, d = e?1:.34; g.box(x,.24,z,w,.06,d,'#b9743a'); g.box(x-(e?.15:0),.32,z-(e?0:.15),e?.05:w,.24,e?d:.05,'#b9743a'); for (const s of [-.38,.38]) g.box(x+(e?0:s),.1,z+(e?s:0),.06,.16,.06,'#39424d'); };
  const bikes = (x,z,e) => { for (let i=0;i<3;i++) { const q = (i-1)*.32, cl = ['#e0352b','#2f7fd1','#2f8f86'][i], P = (a,y,b,w,h,d,c) => e ? g.box(x+b,y,z+a,d,h,w,c) : g.box(x+a,y,z+b,w,h,d,c); for (const s of [-.2,.2]) for (let a=0;a<8;a++) { const t = a*.785; P(q+.02,.26+Math.sin(t)*.13,s+Math.cos(t)*.13,.025,.05,.1,'#22262c'); } P(q,.4,0,.03,.03,.36,cl); P(q,.28,-.1,.03,.2,.03,cl); P(q,.5,.14,.22,.02,.02,'#22262c'); } };
  for (let c=-1;c<3;c++) for (let q=0;q<3;q++) { const X = c*16, Z = q*16; g.box(X+6,-.02,Z+6,14.22,.09,14.22,'#f1e8d6'); g.cyl(X+12.72,.1,Z+12.2,.1,.34,'#d63d2e',7); g.ball(X+12.72,.48,Z+12.2,.11,'#d63d2e');
    for (const e of [0,1]) { const free = p => { const x = e?X+12.5:X+p, z = e?Z+p:Z+12.5; return !SPOTS.some(s => Math.hypot(s.x-x,s.z-z)<3.6) && !LOTS.some(l => !l.home&&l.f===(e?'E':'S')&&Math.abs((e?l.z-z:l.x-x))<l.w/2+.55&&Math.abs(e?l.x+l.d/2-X-12:l.z+l.d/2-Z-12)<.6); }; let k = 0, last = -9; for (let p=.6;p<11.6;p+=.5) { if (p-last<1.5||!free(p)||[2.4,9.4,5.9].some(t => Math.abs(p-(e?t-1.6:t))<.8)) continue; last = p; const x = e?X+12.72:X+p, z = e?Z+p:Z+12.72, n = (k+++c+q*2+e+9)%4; if (n===0) bench(e?X+12.3:x,e?z:Z+12.3,e); else if (n===1) g.bed(x,z,e?.36:1,e?1:.36,r); else if (n===2) bikes(x,z,e); else { g.cyl(x,.1,z,.12,.4,'#2f6f5a',7,.14); g.cyl(x,.5,z,.15,.05,'#39424d',7); } } } } }

// ---------- Gente y vehículos ----------
const pk = (g,k,f) => { const K = g.p.base[3], n = K.length; f(); for (let i=n;i<K.length;i++) K[i] = k; };
function personGeo() { const g = new Build(), W = '#fff'; pk(g,32,() => { for (const s of [-1,1]) g.box(s*.065,.05,0,.1,.33,.12,W); }); for (const s of [-1,1]) g.box(s*.065,0,.03,.11,.07,.19,'#2b2523'); pk(g,31,() => { g.cyl(0,.34,0,.15,.32,W,8,.12); g.cyl(0,.66,0,.12,.05,W,8,.05); for (const s of [-1,1]) g.box(s*.175,.44,0,.07,.24,.09,W,'base'); }); pk(g,30,() => { for (const s of [-1,1]) g.box(s*.175,.36,0,.065,.08,.08,W); g.ball(0,.83,0,.135,W,1.05); }); pk(g,33,() => { g.cyl(0,.84,-.025,.145,.09,W,8,.13); g.cyl(0,.93,-.025,.13,.06,W,8,.05); g.box(0,.72,-.1,.24,.2,.09,W); }); return g.mesh(false).children[0].geometry; }
const CARS = { coche(g,C='#fff') { pk(g,31,() => { g.extr(0,0,0,[[-.92,.2],[.95,.2],[.97,.4],[.9,.52],[.42,.58],[-.8,.6],[-.94,.5]],.82,C); g.extr(-.12,.56,0,[[-.36,.34],[-.58,.0],[.54,0],[.24,.34]].reverse(),.5,C); }); g.extr(-.12,.57,0,[[-.56,0],[.5,0],[.22,.3],[-.34,.3]],.7,'#27343d'); pk(g,31,() => g.box(-.18,.87,0,.6,.05,.7,C)); ends(g,.95,.36,.28); rims(g,.56,.41); },
  furgo(g) { pk(g,31,() => { g.extr(0,0,0,[[-1.05,.2],[.98,.2],[1,.55],[.78,.68],[.55,1.14],[-1.05,1.14]],.92,'#fff'); }); g.extr(0,0,0,[[.5,.68],[.76,.68],[.56,1.06],[.5,1.06]],.945,'#27343d'); g.extr(.03,0,0,[[.77,.7],[.79,.7],[.6,1.08],[.58,1.08]],.8,'#27343d'); g.box(-.35,.52,0,1.1,.34,.94,'#fff8ea'); g.box(-.35,.62,0,.7,.13,.955,'#e0702a'); ends(g,1,.4,.32); rims(g,.62,.46); },
  bus(g) { pk(g,31,() => { g.box(0,.22,0,2.7,.5,.92,'#fff'); g.box(0,1.12,0,2.7,.16,.92,'#fff'); }); g.box(0,.72,0,2.66,.4,.88,'#27343d'); for (let i=0;i<5;i++) g.box(-1.2+i*.6,.72,0,.07,.4,.93,'#f4f0e6'); g.box(-.3,1.28,0,1.1,.1,.6,'#dfe4e4'); g.box(1.36,.98,0,.02,.13,.6,'#ffb52e','lamp'); ends(g,1.35,.36,.33); rims(g,.85,.45,.17); },
  ranchera(g) { pk(g,31,() => { g.extr(0,0,0,[[-.98,.24],[.98,.24],[.98,.56],[.45,.62],[-.98,.62]],.84,'#fff'); g.box(.08,.94,0,.5,.05,.72,'#fff'); }); g.extr(0,.6,0,[[-.24,0],[.44,0],[.3,.35],[-.2,.35]],.72,'#27343d'); g.box(-.6,.6,0,.6,.16,.66,'#b98146'); g.ball(-.7,.8,.1,.15,'#e8b02c'); g.ball(-.45,.8,-.12,.15,'#5fa03c'); ends(g,.98,.42,.3); rims(g,.6,.42,.17); },
  moto(g) { for (const s of [-.3,.3]) g.wheel(s,.15,0,.15,.08); pk(g,31,() => { g.box(0,.22,0,.5,.14,.18,'#fff'); g.box(.27,.24,0,.07,.42,.16,'#fff'); g.box(-.34,.5,0,.32,.3,.32,'#fff'); }); g.box(-.06,.36,0,.32,.08,.18,'#22262c'); g.box(-.06,.42,0,.18,.36,.26,'#2f7fd1'); g.ball(-.04,.92,0,.13,'#f4f0e6'); g.box(.24,.64,0,.05,.05,.4,'#22262c'); g.box(.32,.5,0,.03,.09,.1,'#fff','lamp'); } };
function ends(g,x,y,z) { for (const s of [-1,1]) { g.box(x,y,s*z,.035,.11,.17,'#fff','lamp'); pk(g,23,() => g.box(-x+.02,y+.04,s*z,.035,.1,.14,'#f00')); } }
function rims(g,x,z,r=.155) { for (const a of [-x,x]) for (const b of [-z,z]) g.wheel(a,r,b*.96,r,.1); }
const FLEET = i => i>=11&&i<14 ? 'furgo' : ['coche','furgo','coche','bus','moto','coche','ranchera','coche','moto','coche','coche','','','','coche','bus','ranchera','moto','coche','furgo'][i];
function fleet() { const by = {}, slot = []; for (let i=0;i<20;i++) { const t = FLEET(i); (by[t] = by[t]||[]).push(i); slot[i] = [t,by[t].length-1]; } const ms = {}, cc = ['#e0442f','#f7f4ec','#2f86c9','#f0b429','#4b5563','#5fb08a']; for (const t in by) { const g = new Build(); CARS[t](g); const m = ms[t] = new T3.InstancedMesh(g.mesh(false).children[0].geometry,mat.inst,by[t].length); m.frustumCulled = false; m.castShadow = false; by[t].forEach((i,n) => m.setColorAt(n,new T3.Color(t==='bus'?'#e0442f':i>=11&&i<14?'#ffc52e':cc[i%6]))); scene.add(m); }
  return {setMatrixAt(i,M) { const [t,n] = slot[i]; ms[t].setMatrixAt(n,M); if (beams) beams.setMatrixAt(i,M); }, instanceMatrix:{set needsUpdate(v) { for (const t in ms) ms[t].instanceMatrix.needsUpdate = v; if (beams) beams.instanceMatrix.needsUpdate = v; }}}; }
let beams = null, attrs = null;
const HAIR = ['#2b1d16','#5b3a22','#c98f3e','#1d1b1e','#a8a29a','#8a3f22'], PANTS = ['#2f3e57','#4b4038','#6d7480','#2a2d33','#7d5a3c','#48608a'];

// ---------- Mar ancho, humo, pájaros, nubes, globo ----------
let fine = [];                                       // detalle menudo: de lejos no se ve, así que no se dibuja
const minute = g => { const m = g.mesh(false); m.children.forEach(c => { c.castShadow = false; }); fine.push(m); scene.add(m); };
let puffs = null, PF = [], birds = null, boats = [], balloon = null, bits = null, BT = [], glowPts = null, herd = [], tractor = null, mill = null, sky = null, spills = null, lastSun = '';
function seaMat() { const m = new T3.MeshLambertMaterial({color:'#3aa5bd'}); m.onBeforeCompile = s => { Object.assign(s.uniforms,U); s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>',`#include <common>\nuniform float uT,uNight; varying vec2 vW; ${NOISE}`).replace('#include <opaque_fragment>',`float dz=vW.y-48.35; vec3 base=outgoingLight; float w=vn(vW*vec2(.8,1.9)+vec2(uT*.5,-uT*.6)), w2=vn(vW*vec2(1.7,3.4)-vec2(uT*.4,uT*.3)); outgoingLight=mix(base*vec3(1.35,1.3,1.12),base*vec3(.6,.82,1.02),smoothstep(0.,7.,dz+w)); outgoingLight*=.9+.22*w; outgoingLight+=vec3(.75)*(1.-uNight*.8)*smoothstep(.8,.86,vn(vW*vec2(2.6,6.)+vec2(uT*.7,-uT*.5))*.6+w*.4); float sh=.55+.32*sin(uT*.8+vW.x*.35)+.35*vn(vec2(vW.x*1.4,uT*.3)); float foam=smoothstep(.22,.0,abs(dz-sh))+.6*smoothstep(.12,.0,abs(dz-sh-.9-w*.6)); outgoingLight=mix(outgoingLight,vec3(1.)*(1.-uNight*.65),clamp(foam,0.,.92));\n#include <opaque_fragment>`); }; return m; }
function lively() {
  const g = new Build(); g.box(2,-1.6,57.4,125.6,1.15,11,'#b9824e'); g.box(2,-.45,57.4,125.2,.2,10.7,'#c9b184'); for (const [x,z,s] of [[-8,60,1.3],[-6.6,60.6,.9],[41,59.4,1.1]]) { g.blob(x,-.2,z,s,'#a9a294',.6,x); } scene.add(g.mesh()); const m = new T3.Mesh(new T3.PlaneGeometry(125.2,14.3),mat.sea); m.rotation.x = -Math.PI/2; m.position.set(2,-.1,55.55); scene.add(m);
  const sail = (c,s) => { const g = new Build(); g.extr(0,0,0,[[-.9,.1],[-.7,-.15],[.8,-.15],[1.25,.25],[-.9,.25]],.62,c); g.box(-.05,.25,0,1.6,.04,.5,'#e8c79a'); g.cyl(.1,.25,0,.035,2.5,'#7a5636',5); g.extr(-.02,.5,0,[[-.95,0],[.05,0],[.05,2.1]],.03,s); g.extr(.22,.5,0,[[0,0],[.9,0],[0,1.7]],.03,'#fff'); return g.mesh(); };
  boats = [['#d63d2e','#fff',-30,56],['#17606b','#ffc52e',12,58],['#fff','#e8506e',34,55.4],['#2f7fd1','#fff',52,59]].map(([c,s,x,z],i) => { const m = sail(c,s); m.scale.setScalar(1.35); m.position.set(x,-.05,z); scene.add(m); return {m,x,z,i}; });
  const b = new Build(), C = ['#e0442f','#ffc52e','#f7f4ec']; for (let i=0;i<12;i++) { const a = i/12*6.2832, e = (i+1)/12*6.2832; for (let j=0;j<8;j++) { const t0 = j/8*2.75, t1 = (j+1)/8*2.75, p = (t,f) => [Math.sin(t)*Math.cos(f)*1.9,Math.cos(t)*2.1+3.4,Math.sin(t)*Math.sin(f)*1.9], m = (t0+t1)/2, n = [Math.sin(m)*Math.cos((a+e)/2),Math.cos(m),Math.sin(m)*Math.sin((a+e)/2)]; b.quad('base',p(t1,a),p(t0,a),p(t0,e),p(t1,e),n,new T3.Color(C[i%3])); } } b.box(0,.1,0,.8,.6,.8,'#a9673e'); b.box(0,.7,0,.9,.08,.9,'#7a4a2c'); for (const s of [-1,1]) for (const q of [-1,1]) b.box(s*.36,.7,q*.36,.03,1.1,.03,'#5b4a3c'); balloon = b.mesh(false); scene.add(balloon);
  const w = new T3.BufferGeometry(); w.setAttribute('position',new T3.Float32BufferAttribute([0,0,-.12,0,0,.14,.55,.3,-.04,0,0,.14,0,0,-.12,-.55,.3,-.04],3)); birds = new T3.InstancedMesh(w,new T3.MeshBasicMaterial({color:'#fdfcf6',side:T3.DoubleSide}),16); birds.frustumCulled = false; scene.add(birds);
}
function smoke(x,y,z,s=.3,c='#fbfaf5',up=.7,life=3.2) { if (PF.length<90) PF.push({x,y,z,s,c,up,t:0,life,k:Math.random()*6}); }
function puffMesh() { const g = new T3.IcosahedronGeometry(1,1); puffs = new T3.InstancedMesh(g,new T3.MeshLambertMaterial({color:'#fff',transparent:true,opacity:.62,depthWrite:false}),90); puffs.frustumCulled = false; puffs.setColorAt(0,new T3.Color('#fff')); scene.add(puffs); PF = [];
  bits = new T3.InstancedMesh(new T3.CylinderGeometry(1,1,.25,12),new T3.MeshLambertMaterial({color:'#fff',emissive:'#5a4210'}),160); bits.frustumCulled = false; bits.setColorAt(0,new T3.Color('#fff')); bits.count = 0; scene.add(bits); BT = []; }
let fxT = 0, airT = 0, smokeT = 0;
const chim = () => { const L = [[5.6,6.4,-15.1,.5,'#d8d4cc']]; if (FX.granja) { L.push([YARD.x-1.65,3.7,YARD.z-3.2,.2]); if (S.farm&&S.farm.up.obrador) L.push([YARD.x+4.2,2.7,YARD.z+.5,.18]); } for (const id in lots) { const e = lots[id], b = Sim.at(S,id); if (b&&(b.type==='panaderia'||b.type==='restaurante'||b.type==='cafeteria')) L.push([LOT[id].x-.6,e.top||5,LOT[id].z,.26]); } return L; };
function burst(x,y,z,n=46) { const C = ['#e8506e','#ffc52e','#2f86c9','#5fb08a','#fff','#c86bd6']; for (let i=0;i<n&&BT.length<150;i++) { const a = Math.random()*6.28, v = 1+Math.random()*2.6; BT.push({x,y,z,vx:Math.cos(a)*v,vy:4+Math.random()*3.4,vz:Math.sin(a)*v,c:C[i%6],s:.085,t:0,life:2.4,g:6,r:Math.random()*6}); } for (let i=0;i<7;i++) smoke(x+(Math.random()-.5)*3,.4,z+(Math.random()-.5)*3+1,.3,'#e8d9bd',.5,1.4); }
// Una venta: moneda que salta del negocio
function sale(id) { if (!FX.efectos) return; if (id==='cart') return coin(cart.position.x,3.1,cart.position.z); const l = LOT[id]; if (l&&focus.id!==id) coin(l.x+(l.f==='E'?1.6:0),lodge(id),l.z+(l.f==='S'?1.6:0)); }
const cheer = (id,n) => { if (!FX.efectos) return; const l = LOT[id]; if (l) burst(l.x+(l.f==='E'?l.d/2:0),4.4,l.z+(l.f==='S'?l.d/2:0),n); };
function coin(x,y,z) { if (BT.length<150) BT.push({x,y,z,vx:0,vy:1.5,vz:0,c:'#ffc52e',s:.24,t:0,life:1.7,g:.25,coin:1,r:0}); }
const lodge = id => { const e = lots[id]; return e ? e.top||4.5 : 4; };

// ---------- Noche: halos, charcos de color y guirnaldas ----------
function nightGlow() { const p = [], c = []; const add = (g,ox,oz,ry) => { for (const [x,y,z,r] of g||[]) { const co = Math.cos(ry), si = Math.sin(ry); p.push(ox+x*co+z*si,y,oz-x*si+z*co); const q = r>.12 ? 1 : .5; c.push(q,q*.78,q*.42); } }; add(glowG,0,0,0); if (yard&&yard.userData.glow) add(yard.userData.glow,YARD.x,YARD.z,0); for (const id in lots) { const e = lots[id]; add(e.glow,LOT[id].x,LOT[id].z,LOT[id].f==='E'?Math.PI/2:0); } if (glowPts) { scene.remove(glowPts); glowPts.geometry.dispose(); }
  const b = new T3.BufferGeometry(); b.setAttribute('position',new T3.Float32BufferAttribute(p,3)); b.setAttribute('color',new T3.Float32BufferAttribute(c,3)); glowPts = new T3.Points(b,mat.halo); glowPts.renderOrder = 4; glowPts.frustumCulled = false; scene.add(glowPts);
  if (spills) { scene.remove(spills); spills.geometry.dispose(); } const P = [], UV = [], CO = []; for (const id in lots) { const l = LOT[id], o = S.lots[id], b = Sim.at(S,id), t = b ? b.type : o.npc&&o.npc.type; if (l.home||!t) continue; const k = new T3.Color(TYPES[t].col).lerp(new T3.Color('#ffc878'),.55), ry = l.f==='E'?Math.PI/2:0, co = Math.cos(ry), si = Math.sin(ry), W = l.w*.72, q = [[-W,-.6],[W,-.6],[W,3],[-W,3]].map(([a,e]) => { const z = l.d/2+e; return [l.x+a*co+z*si,.16,l.z-a*si+z*co]; }), v = [[0,.5],[1,.5],[1,0],[0,0]]; for (const i of [0,2,1,0,3,2]) { P.push(...q[i]); UV.push(...v[i]); CO.push(k.r,k.g,k.b); } }
  const s = new T3.BufferGeometry(); s.setAttribute('position',new T3.Float32BufferAttribute(P,3)); s.setAttribute('uv',new T3.Float32BufferAttribute(UV,2)); s.setAttribute('color',new T3.Float32BufferAttribute(CO,3)); spills = new T3.Mesh(s,mat.spill); spills.renderOrder = 3; scene.add(spills); }
let glowG = [];
function garland(g) { const P = [[16.6,23],[27.8,23],[27.8,27.9],[16.6,27.9]]; for (const [x,z] of P) { g.cyl(x,.1,z,.05,3,'#39424d',5); } g.cyl(22.2,1.4,25.4,.03,2.2,'#39424d',5); for (let i=0;i<4;i++) { const seg = (a,b,h0,h1,n) => { for (let j=0;j<=n;j++) { const f = j/n, y = h0+(h1-h0)*f-Math.sin(f*Math.PI)*.55; g.ball(a[0]+(b[0]-a[0])*f,y,a[1]+(b[1]-a[1])*f,.065,['#fff','#ffd27a','#ffb3a0'][j%3],1,'lamp'); } }; seg(P[i],P[(i+1)%4],3.05,3.05,i%2?9:18); seg(P[i],[22.2,25.4],3.05,3.6,11); } }
const beamMesh = () => { const g = new T3.PlaneGeometry(3.6,1.9); g.rotateX(-Math.PI/2); g.translate(2.5,.17,0); beams = new T3.InstancedMesh(g,mat.beam,20); beams.frustumCulled = false; beams.renderOrder = 3; scene.add(beams); };

// ---------- Cielo ----------
function skyDome() { sky = new T3.Mesh(new T3.PlaneGeometry(2,2),new T3.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:new T3.Color()},b:{value:new T3.Color()},...U},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:`uniform vec3 a,b; uniform float uT,uNight; varying vec2 v; ${NOISE} void main(){ float y=v.y*.5+.5; vec3 c=mix(b,a,smoothstep(0.,1.,y)); float n=vn(v*vec2(2.2,3.6)+vec2(uT*.03,0.))*.6+vn(v*vec2(5.,8.)+vec2(uT*.05,3.))*.4; c=mix(c,vec3(1.),smoothstep(.5,.8,n)*.35*(1.-uNight)); float s=step(.9975,h2(floor(v*vec2(190.,260.)))); c+=s*uNight*.7; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})); sky.renderOrder = -20; sky.frustumCulled = false; scene.add(sky); }
const KEYS2 = [[6,'#ffc08a','#ffcf9a',1.25,.34],[8,'#7fd0ea','#ffe2b0',1.45,.05],[13,'#5cc0ea','#fff3dc',1.72,0],[17.5,'#7cc4e0','#ffe6bc',1.5,.04],[19.6,'#ffb795','#ffc79a',1.2,.32],[21.2,'#3a3f86','#9a96f0',.66,1],[24,'#1a2558','#7f96ee',.6,1],[28.6,'#1a2558','#7f96ee',.6,1],[30,'#ffc08a','#ffcf9a',1.25,.34]];

// ---------- Modo maqueta: desenfoque de borde, brillo y viñeta ----------
let RT = null, rA, rB, qs, qc, qm, mBlur, mBright, mFin;
function post() { const pr = ren.getPixelRatio(), w = Math.round(W*pr), h = Math.round(H*pr); if (!qs) { qs = new T3.Scene(); qc = new T3.OrthographicCamera(-1,1,1,-1,0,1); qm = new T3.Mesh(new T3.PlaneGeometry(2,2)); qm.frustumCulled = false; qs.add(qm); const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M_ = (f,u) => new T3.ShaderMaterial({vertexShader:vs,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    mBright = M_('uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=texture2D(t,v);}',{t:{value:null}});
    mBlur = M_('uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec4 c=texture2D(t,v)*.227;c+=(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.316;c+=(texture2D(t,v+d*3.231)+texture2D(t,v-d*3.231))*.07;gl_FragColor=c;}',{t:{value:null},d:{value:new T3.Vector2()}});
    mFin = M_(`uniform sampler2D t,b;uniform float uNight,am;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb,g=texture2D(b,v).rgb;float y=abs(v.y-.5)*2.;float f=smoothstep(.62,1.25,y)*am;c=mix(c,g,f);vec3 br=max(vec3(0.),g-mix(.72,.3,uNight));c+=br*mix(.4,.95,uNight);vec2 q=v-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,{t:{value:null},b:{value:null},am:{value:1},uNight:U.uNight}); }
  if (!RT||RT.width!==w||RT.height!==h) { for (const r of [RT,rA,rB]) r&&r.dispose(); RT = new T3.WebGLRenderTarget(w,h,{samples:4,type:T3.HalfFloatType}); rA = new T3.WebGLRenderTarget(w>>2,h>>2,{type:T3.HalfFloatType,depthBuffer:false}); rB = rA.clone(); }
  const pass = (m,to) => { qm.material = m; ren.setRenderTarget(to); ren.render(qs,qc); }; ren.setRenderTarget(RT); ren.render(scene,cam); mBright.uniforms.t.value = RT.texture; pass(mBright,rA); for (let i=0;i<2;i++) { mBlur.uniforms.t.value = rA.texture; mBlur.uniforms.d.value.set((1+i)/rA.width,0); pass(mBlur,rB); mBlur.uniforms.t.value = rB.texture; mBlur.uniforms.d.value.set(0,(1+i)/rA.height); pass(mBlur,rA); } mFin.uniforms.t.value = RT.texture; mFin.uniforms.b.value = rA.texture; mFin.uniforms.am.value = Math.max(0,Math.min(1,(150-view.d)/60))*(W<H?.4:1); pass(mFin,null); }

// ---------- Cada fotograma ----------
function fxFrame(dt,run,h,w) {
  fxT += run; airT += Math.min(run,dt*1.6); U.uT.value = airT; U.uTex.value = FX.tex; U.uWind.value = FX.verde||FX.granja?1:0; U.uCloud.value = FX.vida&&w!=='lluvia' ? .3*(1-night) : 0; U.uNight.value = night; U.uWet.value += ((w==='lluvia'&&FX.tex?1:0)-U.uWet.value)*Math.min(1,dt*2);
  U.uGA.value.copy(mat.glassA.color); U.uGB.value.copy(mat.glassB.color); U.uLamp.value.copy(mat.lamp.color); U.uSky.value.copy(scene.background||U.uSky.value);
  if (FX.luz) { sky.material.uniforms.a.value.copy(bgA); sky.material.uniforms.b.value.copy(bgA).lerp(cb.set('#fff1d6'),.35*(1-night)); scene.fog.color.copy(bgA).lerp(cb.set('#ffffff'),.12*(1-night)); scene.fog.near = view.d*1.1; scene.fog.far = view.d*5; const k = h>=21||h%24<6 ? 'n' : Math.round(h*3)/3+''; if (k!==lastSun) { lastSun = k; shade(true); } }
  if (FX.vida) { boats.forEach(b => { const x = ((b.x+62+fxT*(.35+b.i*.12))%122)-60; b.m.position.set(x,-.05+Math.sin(fxT*1.3+b.i)*.05,b.z); b.m.rotation.z = Math.sin(fxT*1.1+b.i*2)*.05; }); balloon.position.set(-4+Math.sin(fxT*.05)*22,13+Math.sin(fxT*.3)*.6,2+Math.cos(fxT*.04)*16); for (let i=0;i<16;i++) { const f = i<9?0:1, n = f?i-9:i, a = fxT*(.13+f*.05)+f*2.4, R = 17+f*9, cx = 22-f*20, cz = 30+f*2, s = n%2?1:-1, k = Math.ceil(n/2)*.9; const x = cx+Math.cos(a)*(R+s*k*.7)+Math.sin(a)*k, z = cz+Math.sin(a)*(R+s*k*.7)-Math.cos(a)*k; Q.setFromAxisAngle(UP,-a); M.compose(V.set(x,10+f*2+Math.sin(fxT+i)*.3,z),Q,ONE); M.scale(V.set(.62,Math.sin(airT*7+i)*.8,.62)); birds.setMatrixAt(i,M); } birds.instanceMatrix.needsUpdate = true;
    smokeT -= run; if (smokeT<0) { smokeT = .42; for (const [x,y,z,s,c] of chim()) smoke(x,y,z,s,c); } }
  for (const m of fine) m.visible = view.d<92; if (FX.granja) farmFrame(run);
  if (puffs) { PF = PF.filter(p => (p.t += run)<p.life); puffs.count = PF.length; PF.forEach((p,i) => { const f = p.t/p.life, s = p.s*(.6+f*1.7)*(f>.65?(1-f)/.35:1); M.makeScale(s,s,s); M.setPosition(p.x+p.t*.32+Math.sin(p.t*2+p.k)*.08,p.y+p.t*p.up,p.z-p.t*.12); puffs.setMatrixAt(i,M); puffs.setColorAt(i,col.set(p.c)); }); puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true;
    BT = BT.filter(p => (p.t += dt)<p.life); bits.count = BT.length; BT.forEach((p,i) => { p.vy -= p.g*dt; p.x += p.vx*dt; p.y = Math.max(.15,p.y+p.vy*dt); p.z += p.vz*dt; const f = p.t/p.life, s = p.s*(f<.12?f/.12:f>.8?(1-f)/.2:1); if (p.coin) { Q.setFromEuler(new T3.Euler(Math.PI/2,0,p.t*5,'YXZ')); Q.premultiply(new T3.Quaternion().setFromAxisAngle(UP,p.t*5)); } else Q.setFromEuler(new T3.Euler(p.r+p.t*6,p.t*4,p.r)); M.compose(V.set(p.x,p.y,p.z),Q,new T3.Vector3(s,s,s)); bits.setMatrixAt(i,M); bits.setColorAt(i,col.set(p.c)); }); bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; }
  if (FX.noche) { mat.halo.opacity = night*.85; mat.spill.opacity = night*.95; mat.beam.opacity = night*.7; mat.pool.opacity = night*.72; }
}
// Cambiar de calidad rehace la escena entera
function setFX(o) { Object.assign(FX,o); const v = {...view}, old = [...new Set(Object.values(mat))], sun0 = sun; scene.traverse(x => { if (x.userData.own&&x.material.map) { x.material.map.dispose(); x.material.dispose(); } if (x.geometry) x.geometry.dispose(); if (x.isInstancedMesh) x.dispose(); }); reset(); build(); Object.assign(view,v); setTimeout(() => { for (const m of old) { if (m.map) m.map.dispose(); m.dispose(); } sun0.dispose(); },1500); if (!FX.mini&&RT) { for (const r of [RT,rA,rB]) r.dispose(); RT = null; } }
function reset() { resetFarm(); lots = {}; areas = {}; blocks = []; cart = office = null; yard = depot = null; for (const k in field) delete field[k]; walkers = []; traffic = []; guests = {}; vans = []; PF = []; BT = []; beams = puffs = birds = balloon = bits = glowPts = spills = tractor = mill = sky = null; boats = []; herd = []; fine = []; glowG = []; lastSun = ''; sigO = sigC = sigF = ''; lit.r = 0; }

// ---------- Calidad gráfica. Es de cada aparato, no de la partida ----------
// 3 todo, 2 sin el efecto miniatura, 1 menos plantas y menos nitidez, 0 la maqueta sencilla
const GKEY = 'imperio-barrio-graficos', G = {auto:1, q:3, at:0}; let calm = 4, slow = 0, tn = 0, ts = 0, onLower = null;
try { Object.assign(G,JSON.parse(localStorage.getItem(GKEY))||{}); G.q = Math.max(0,Math.min(3,Math.round(G.q)||0)); if (G.auto&&G.q<3&&Date.now()-G.at>2592e5) { G.q++; G.at = Date.now(); } } catch {}
const keepG = () => { try { localStorage.setItem(GKEY,JSON.stringify(G)); } catch {} };
const setup = () => { for (const k of FXK) FX[k] = G.q>0&&(k!=='mini'||G.q>2) ? 1 : 0; DENS = G.q>1 ? 1 : .4; ratio = G.q===1 ? .75 : 1; };
function quality(q) { if (q===undefined) return {...G}; G.auto = q==='auto' ? 1 : 0; const n = q==='auto' ? 3 : q; G.at = Date.now(); if (n!==G.q) { G.q = n; relay(); } keepG(); calm = 4; slow = tn = ts = 0; }
function relay() { setup(); setFX({}); resize(); }
// Cuánto tarda de verdad una imagen. Con el ahorro de batería el iPhone limita a 30 por segundo sin ir ahogado: eso no cuenta como lento
function probe() { const gl = ren.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); paint(); sync(); const t = performance.now(); for (let i=0;i<4;i++) { paint(); sync(); } return (performance.now()-t)/4; }
let tuneAt = 0;
function tune(dt) { const nw = performance.now(), real = (nw-tuneAt)/1000; tuneAt = nw; if (!G.auto||!full) return; if (calm>0) { calm -= dt; return; } if (real>=1) return; tn++; ts += real; if (ts<2.5) return; const avg = ts/tn; tn = ts = 0; if (avg<.024) { slow = 0; return; } if (++slow<2) return; slow = 0; const ms = probe(); if (ms<17) { calm = 40; return; } calm = 3;
  if (G.q>0) { G.q = Math.max(0,G.q-(ms>55?2:1)); G.at = Date.now(); keepG(); relay(); if (onLower) onLower(G.q); } else if (ratio>.55) { ratio -= .15; resize(); } }
// ---------- Batería: se dibuja solo lo que hace falta ----------
// A tope al mover el mapa; a 30 por segundo con una ficha abierta o si llevas un rato sin tocar; en pausa, casi nada
let owed = 0, stirT = 0; const stir = () => { stirT = performance.now(); };
function due(dt) { owed += dt; const n = performance.now(); if (['x','z','d','off','side'].some(a => Math.abs(view[a]-view['t'+a])>(a==='off'||a==='side'?.6:.01))||BT.length||cartPop) stir(); for (const id in lots) if (lots[id].pop||lots[id].peek>0||lots[id].lift>.002&&lots[id].lift<.998) { stir(); break; } const idle = n-stirT, gap = idle<700 ? 0 : speed_<=0&&Math.abs(go)<.02 ? .25 : view.toff>4||view.tside>4||idle>25000 ? .031 : 0; full = !gap; return owed>=gap-.004; }
let full = true;
function paint() { ren.info.reset(); if (FX.mini) post(); else { ren.setRenderTarget(null); ren.render(scene,cam); } }
// ---------- La finca, con detalle. Las mismas piezas y condiciones que makePlot y makeYard ----------
let DENS = 1;
function gambrel(g,x,y,z,w,h,d,c,rf='#6b4438') { const a = w/2, P = [[-a,0],[a,0],[a,h*.52],[a*.72,h*.82],[0,h],[-a*.72,h*.82],[-a,h*.52]]; pk(g,10,() => g.extr(x,y,z,P,d,c)); const R = (p,q) => { const dx = q[0]-p[0], dy = q[1]-p[1], L = Math.hypot(dx,dy), n = [dy/L,-dx/L]; g.extr(x,y,z,[p,q,[q[0]+n[0]*.1,q[1]+n[1]*.1],[p[0]+n[0]*.1,p[1]+n[1]*.1]].reverse(),d+.3,rf); }; R([a*1.08,h*.48],[a*.73,h*.825]); R([a*.74,h*.82],[0,h*1.005]); R([0,h*1.005],[-a*.74,h*.82]); R([-a*.73,h*.825],[-a*1.08,h*.48]);
  const W = '#fbf3e4', F = z+d/2, dw = w*.5, dh = h*.46; g.box(x,y,F,dw,dh,.05,W); g.box(x,y+.05,F+.03,dw-.16,dh-.12,.05,'#a83224'); g.box(x,y,F+.05,.06,dh,.05,W); for (const s of [-1,1]) { const e = dw/4-.05; g.extr(x+s*dw/4,y+.06,F+.08,s>0?[[-e,.04],[-e+.07,0],[e,dh-.16],[e-.07,dh-.12]]:[[e-.07,0],[e,.04],[-e+.07,dh-.12],[-e,dh-.16]],.03,W); g.box(x+s*(a-.03),y,F-.01,.09,h*.52,.09,W); } g.box(x,y+h*.6,F,w*.2,h*.19,.05,W); g.box(x,y+h*.62,F+.03,w*.15,h*.15,.05,'#3a2a22'); g.ball(x,y+h*.65,F+.04,w*.05,'#e2be5a'); for (const s of [-.28,.28]) { g.box(x+a+.01,y+h*.18,z+s*d,.04,.5,.5,W); g.box(x+a+.03,y+h*.2,z+s*d,.04,.4,.4,'#fff','glassA'); } }
function silo(g,x,z,q,h) { g.cyl(x,.05,z,q,h,'#d5dde0',12); for (let i=1;i<h*2;i++) g.cyl(x,.05+i*.5,z,q+.025,.05,'#a9b5ba',12); for (let i=0;i<4;i++) g.cyl(x,h+.05+i*q*.2,z,q*Math.cos(i*.38),q*.2,'#e0442f',12,q*Math.cos((i+1)*.38)); g.box(x+q+.05,.2,z,.05,h-.2,.2,'#7d858a'); }
const bale = (g,x,y,z,s=1) => g.wheel(x,y+.42*s,z,.42*s,.66*s,'#e2be5a','#c99c3a');
function railing(g,x0,z0,x1,z1,c='#fbf3e4',y=.06) { const L = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(L/1.1)); for (let i=0;i<=n;i++) g.box(x0+(x1-x0)*i/n,y,z0+(z1-z0)*i/n,.09,.56,.09,c); for (const h of [.22,.42]) g.box((x0+x1)/2,y+h,(z0+z1)/2,Math.abs(x1-x0)||.05,.06,Math.abs(z1-z0)||.05,c); }
// Cada cultivo tiene su planta y también su forma de plantarse (caballones, tutores, plástico, bancales), para que se
// reconozca de lejos y desde el primer día. big: tamaño de 0,12 a 1; g01: lo crecido que está; ripe: a punto de cosechar.
// Lo usan las dos versiones de la parcela; sin FX.verde, con piezas más simples y menos plantas
const ROWS = {brote:1.45, verdura:.98, patata:1.12, trigo:.46, maiz:.82, tomate:1.3, fresa:1.3, vid:1.7, girasol:.95};
function ridge(g,x,z,len,wd,h,c) { const a = len/2, b = wd/2, t = b*.45, q = new T3.Color(c), y = .06; g.k = KIND[c]||0; g.quad('base',[x-a,y,z+b],[x+a,y,z+b],[x+a,y+h,z+t],[x-a,y+h,z+t],[0,.7,.7],q); g.quad('base',[x+a,y,z-b],[x-a,y,z-b],[x-a,y+h,z-t],[x+a,y+h,z-t],[0,.7,-.7],q); g.quad('base',[x-a,y+h,z+t],[x+a,y+h,z+t],[x+a,y+h,z-t],[x-a,y+h,z-t],[0,1,0],q); g.k = 0; }
function cropRows(g,c,w,d,r,o) {
  const {big=1, g01=1, ripe=0, soil='#7a5a3a', tint=v => v, k=1} = o, rich = FX.verde, L = w-.5, x0 = -L/2, dark = lum(soil,.8).getStyle(), n = Math.max(1,Math.round((d-.3)/(ROWS[c]||.9))), step = (d-.3)/n;
  const leafy = (x,y,z,q,sy,cl) => rich ? g.blob(x,y,z,q,cl,sy,x*7+z*3,6,4) : g.box(x,Math.max(.06,y-q*sy),z,q*1.6,q*sy*1.9,q*1.6,cl,'base',x*3), fruit = (x,y,z,q,cl) => rich ? g.ball(x,y,z,q,cl) : g.box(x,y-q*.8,z,q*1.7,q*1.7,q*1.7,cl);
  const row = (a,f) => { for (let x=x0+a*k*.5,i=0;x<L/2-.05;x+=a*k,i++) f(x+(r()-.5)*a*.22,r(),i); }, blades = (x,z,h,cl,n,sp,y0) => rich ? g.blade(x,z,h,cl,x*5+z*9,n,sp,y0) : g.box(x,y0||.08,z,sp*2.4,h*.85,sp*2.4,cl);
  const post = (x,z,h,cl='#a27a4b') => g.box(x,.05,z,.075,h,.075,cl);
  for (let i=0;i<n;i++) { const z = -d/2+.15+(i+.5)*step;
    if (c==='trigo') {                                                       // Mar de espigas, con las dos rodadas del tractor
      if (n>9&&(i%9===4)) { g.box(0,.09,z,L,.03,.16,dark); continue; } const cl = tint(g01<.55?'#7fb04a':i%4<2?'#e9b93c':'#dca82f'); row(.33,(x,q) => { const h = (.62+q*.18)*big; blades(x,z+(q-.5)*.12,h,cl,3,.11); if (rich&&g01>.7&&q<.45) g.box(x,.05+h*.86,z,.06,.17,.06,tint('#f7d877'),'base',q*6); });
    } else if (c==='maiz') {                                                 // Lo más alto: caña, hojas, mazorca y penacho
      const cl = tint(i%2?'#4f8f35':'#5c9f3c'); row(.5,(x,q) => { const h = (1.75+q*.3)*big; blades(x,z,h,cl,rich?5:1,.06+.13*big); if (big>.62) { g.box(x,.05+h*.84,z,.05,.34,.05,tint('#e8c46a')); if (q>.4) g.box(x+.13,.05+h*.45,z+.08,.1,.3,.1,tint(ripe?'#ffd23e':'#b9cf5a'),'base',q); } });
    } else if (c==='tomate') {                                               // Espaldera: postes, alambres y matas altas cargadas de rojo
      ridge(g,0,z,L,.62,.1,dark); const m = Math.max(2,Math.round(L/2)); for (let j=0;j<=m;j++) post(x0+L*j/m,z,1.65,'#d9b27a'); for (const y of [.85,1.6]) g.box(0,y,z,L,.035,.035,'#e9dcc0');
      row(.56,(x,q) => { const h = 1.5*big; for (let j=0;j<(rich?big>.55?3:big>.3?2:1:1);j++) leafy(x+(j%2?.08:-.06),.16+h*(rich?.17+j*.3:.45),z,(.25-j*.03)*Math.min(1,big+.25),rich?1.05:2.2*big+.3,tint(j%2?'#3f8a3a':'#347a35')); if (g01>.55) for (let j=0;j<(rich&&k<1.2?4:2);j++) fruit(x+(j%2?.17:-.15),.28+h*(.08+j*.2),z+.22+(j%2)*.03,.115,tint(ripe?'#e23a26':j%2?'#e9902f':'#a9c24a')); });
    } else if (c==='patata') {                                               // Caballones altos, mata oscura con flor blanca y patatas al aire
      ridge(g,0,z,L,.86,.27,soil); const cl = tint(ripe?'#a39a3f':'#3f7a40'); row(.72,(x,q) => { leafy(x,.3+.13*big,z,.3*big+.04,.72,cl); if (rich&&big>.45&&!ripe) for (let j=0;j<2;j++) g.flower(x+(j?.12:-.1),z+(q-.5)*.3,j?'#fff':'#d9c2f0',.22*big+.1,.34); if (ripe) for (let j=0;j<(rich?3:1);j++) fruit(x+(j-1)*.17+q*.1,.14+(j%2)*.03,z+.42,.115,'#ecca8c'); }); if (ripe&&rich&&i%3===1) for (const e of [-1,1]) g.blob(e*(L/2+.02),.3,z+.3,.24,'#c9a56a',1.15,i,6,4);
    } else if (c==='fresa') {                                                // Lomos con plástico blanco y paja entre medias
      g.box(0,.07,z+step/2,L,.04,.36,tint('#dcc27a')); ridge(g,0,z,L,.92,.2,'#eef0ea'); row(.44,(x,q,j) => { const s = j%2?.17:-.17; leafy(x,.27+.07*big,z+s,.2*big+.05,.6,tint('#3d9440')); if (rich&&g01>.35&&!ripe&&q<.6) g.flower(x+.08,z+s*1.4,'#fff',.14,.26); if (ripe) for (let e=0;e<2;e++) fruit(x+(e?.13:-.1),.25,z+(s>0?.38:e?.02:-.02),.105,'#ec2340'); });
    } else if (c==='verdura') {                                              // Huerta a rayas: lechuga, lombarda, lechuga y puerros
      const t = i%4; g.box(0,.09,z,L,.05,.5,dark); if (t===3) row(.27,(x,q) => { g.box(x,.1,z,.07,.18*big,.07,'#f3f5e2'); blades(x,z,(.62+q*.15)*big,tint('#3f8f7c'),rich?4:1,.07,.12); });
      else { const [a,b] = t===1?['#6b3a78','#a565ad']:['#6fb53a','#c9ec7c']; row(.62,(x,q) => { const e = (.31+q*.05)*big+.03; leafy(x,.13+e*.2,z,e,.38,tint(a)); leafy(x,.15+e*.42,z,e*.62,.62,tint(b)); }); }
    } else if (c==='brote') {                                                // Bancales bajos con alfombra de hoja tierna, cada uno de un color
      g.box(0,.05,z,w-.4,.17,1.06,'#b98d5c'); g.box(0,.2,z,w-.52,.04,.94,dark); const cl = tint(['#a6dc4e','#9c3350','#5fb858'][i%3]); for (let e=-2;e<=2;e++) row(rich?.2:.5,(x,q) => blades(x,z+e*.19,(.17+q*.09)*(big*.8+.2),cl,3,.075,.22));
    } else if (c==='vid') { const m = Math.max(2,Math.round(L/2.2)); for (let j=0;j<=m;j++) post(x0+L*j/m,z,1.05,'#8a6038'); row(.7,(x,q) => { g.box(x,.05,z,.07,.5,.07,'#6b4a30'); leafy(x,.75,z,.3,.8,tint('#6f9a3c')); if (rich) fruit(x+.1,.5,z+.2,.1,tint('#6d3a86')); }); }
    else if (c==='girasol') row(.62,(x,q) => { const h = 1.1+q*.25; g.box(x,.05,z,.05,h,.05,tint('#5f8f3c')); leafy(x,.5,z,.17,.6,tint('#5f9a3f')); g.box(x+.06,h-.12,z+.06,.36,.36,.05,tint('#ffc52e'),'base',.78); g.box(x+.09,h-.05,z+.09,.16,.18,.05,'#5b3a20','base',.78); });
    else row(.62,(x,q) => { leafy(x,.16+.12*big,z,.27*big,.72,tint('#5f9a45')); });
  }
}
const furrows = (g,w,d,wet) => { for (let z=-d/2+.4;z<d/2-.25;z+=.8) g.box(0,.1,z,w-.4,.045,.4,lum(wet,.88).getStyle()); };
function grown(g,P,w,d,r,wet,k) { const dead = P.pest?.5:0; cropRows(g,P.crop,w,d,r,{big:Math.min(1,.16+P.g*.92), g01:P.g, ripe:P.g>=.8, soil:wet, k, tint:v => dead?new T3.Color(v).lerp(new T3.Color('#a08a4a'),dead).getStyle():v}); }
function plotPlus(id) {
  const L = PLOTS[id], P = S.farm&&S.farm.plots[id], g = new Build(), r = rnd(id.charCodeAt(0)*97), sm = P&&P.k, w = L.w*(sm?.62:1), d = L.d*(sm?.62:1), k = 1/Math.sqrt(DENS);
  if (sm) { g.box(0,.04,0,L.w,.04,L.d,'#9fb06a'); for (let i=0;i<150*DENS;i++) { const x = (r()-.5)*L.w, z = (r()-.5)*L.d; if (Math.abs(x)<w/2+.3&&Math.abs(z)<d/2+.3) continue; if (r()<.85) g.blade(x,z,.25+r()*.4,r()<.4?'#c9b25a':'#7d9a4a',r()*9,4,.12); else g.flower(x,z,r()<.5?'#fff':'#ffc52e',.3,.06); } }
  if (P) plotFence(g,L);
  if (!P) { const fd = S.farm?faded:v => v, s = fd(NEIGH[id][0]); g.box(0,.05,0,w,.05,d,s); cropRows(g,NEIGH[id][1],w,d,r,{big:.9,tint:fd,soil:s,k:k*1.15}); }
  else { const wet = P.w<.12?'#b8996b':P.w<.45?'#9a7a50':'#7a5a3a';
    g.box(0,.05,0,w,.05,d,wet); if (P.crop) grown(g,P,w,d,r,wet,k); else furrows(g,w,d,wet);
    if (P.pest) for (let i=0;i<14;i++) g.ball((r()-.5)*w*.9,.35+r()*.4,(r()-.5)*d*.9,.06,'#3a322c');
    for (const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) g.box(x*(w/2+.12),.05,z*(d/2+.12),.12,.6,.12,'#a27a4b');
    if (Sim.farm.barn(S,'riego')) { for (let i=.8;i<d-.2;i+=1.6) { g.box(0,.17,-d/2+i,w-.4,.04,.05,'#33434d'); } for (let x=-w/2+1.2;x<w/2;x+=2.6) { g.cyl(x,.1,0,.035,.75,'#33434d',5); g.cyl(x,.85,0,.1,.06,'#5fb3d6',7); } } }
  const m = g.mesh(P&&P.g>.3); m.position.set(L.x,0,L.z); return plotHit(m,id,L,P);
}
function yardPlus() {
  const F = S.farm, g = new Build(), r = rnd(41), u = F?F.up:{}, W = '#fbf3e4', W1 = F?'#ffe9b0':'#d8ccb4', RF = F?'#3f7f86':'#8f6a58'; g.box(0,.05,0,9.4,.04,9.4,F?'#c9b184':'#a9b173'); KIND['#a9b173'] = 6;
  // Casa con porche
  const hx = -2.6, hz = -2.7; g.box(hx,.08,hz,3.4,1.85,2.4,W1); g.box(hx,.08,hz,3.5,.24,2.5,'#b9a58c'); for (const s of [-1,1]) g.extr(hx,1.88,hz,s>0?[[0,1.42],[1.85,-.05],[1.85,.09],[0,1.58]]:[[0,1.58],[-1.85,.09],[-1.85,-.05],[0,1.42]],2.9,RF); g.extr(hx,1.9,hz,[[-1.66,0],[1.66,0],[0,1.42]],2.36,W1); g.box(hx+.95,2.2,hz-.5,.36,1.3,.36,'#b8735a'); g.box(hx+.95,3.5,hz-.5,.46,.1,.46,'#7d6a5e');
  const pf = hz+1.2; g.box(hx,2.2,pf+.01,.52,.52,.05,W); g.box(hx,2.25,pf+.04,.4,.4,.04,'#fff','glassA'); g.box(hx,.08,pf+.45,3.4,.16,.9,F?'#c98c4a':'#a39684'); g.extr(hx,1.5,pf+.45,[[-1.8,0],[1.8,0],[1.66,.13],[-1.66,.13]],1.05,RF); for (const s of [-1.55,-.55,.55,1.55]) g.box(hx+s,.24,pf+.84,.09,1.3,.09,W); g.box(hx,.24,pf+.02,.6,1.12,.06,'#d9572f'); for (const s of [-1.05,1.05]) { g.box(hx+s,.75,pf+.02,.56,.62,.05,W); g.box(hx+s,.8,pf+.04,.44,.52,.05,'#fff',F?'glassA':'glassB'); if (F) { g.box(hx+s,.56,pf+.84,.9,.05,.05,W); for (let i=0;i<4;i++) g.flower(hx+s-.2+i*.13,pf+.96,['#e8506e','#ffc52e','#fff','#c86bd6'][i],.2,.24); } } for (const z of [-.6,.5]) { g.box(hx+1.71,.75,hz+z,.05,.6,.54,W); g.box(hx+1.73,.8,hz+z,.05,.5,.42,'#fff','glassB'); }
  if (!F) { for (let i=0;i<90*DENS;i++) g.blade(-4.4+r()*8.8,-.4+r()*4.8,.3+r()*.45,'#7d9a4a',r()*9,4,.12); g.box(2.4,.05,3.9,.1,1.2,.1,'#8a6038'); g.box(4.2,.05,3.9,.1,1.2,.1,'#8a6038'); }
  else {
    const n = u.granero; gambrel(g,2.35,.08,-2.6,2.9,2.9+n*.32,2.7,'#c23b2a'); for (let i=0;i<n;i++) silo(g,4.3,-3.9+i*1.05,.46,2.5+i*.3); bale(g,.35,.08,-1.3,.8); bale(g,.35,.08,-2.1,.8);
    const pen = (x,z,w,d,c) => { g.box(x,.08,z,w,.03,d,c); railing(g,x-w/2,z-d/2,x+w/2,z-d/2,W,.08); railing(g,x-w/2,z+d/2,x+w/2,z+d/2,W,.08); railing(g,x-w/2,z-d/2,x-w/2,z+d/2,W,.08); railing(g,x+w/2,z-d/2,x+w/2,z+d/2,W,.08); };
    KIND['#bfa56c'] = 8; KIND['#8a6a4a'] = 8; if (F.heir&&!u.gallinero) { pen(-2.9,2.6,3.2,2.9,'#bfa56c'); g.box(-3.8,.08,1.9,1.1,.75,.9,'#a9794a'); g.roof(-3.8,.83,1.9,1.4,.4,1.2,'#6d4a3a'); }
    if (F.stand&&F.stand.on) { const x = 3.1, z = 4.9, L = Sim.farm.onShow(F), C = {brote:'#7cc152',verdura:'#5fae45',patata:'#c9a26a',tomate:'#d8412f',fresa:'#e02f4b',huevos:'#f6ecd6',leche:'#ffffff',carne:'#c4562e',salchicha:'#b5432f',salsa:'#b5301f',mermelada:'#8a2b4a'}; g.box(x,.08,z,2.5,.75,.9,'#b98d5c'); for (let i=0;i<8;i++) g.box(x-1.1+i*.315,.1,z+.46,.27,.7,.02,i%2?'#a97c4c':'#c49a68'); g.box(x,.83,z,2.7,.07,1.05,'#e8cf9c'); for (const k of [-1.2,1.2]) { g.box(x+k,.08,z-.4,.09,2.05,.09,'#8a6038'); g.box(x+k,.9,z+.42,.06,1,.06,'#8a6038'); } g.slope(x,1.86,z-.55,2.9,1.45,.4,'#5d8a3c','#fff8ea',8); for (let i=0;i<9;i++) g.ball(x-1.36+i*.34,1.8-.03*Math.sin(i*2),z+.94,.05,'#ffd27a',1,'lamp');
      L.slice(0,5).forEach((k,i) => { const a = x-1+i*.5; g.box(a,.9,z+.1,.42,.13,.6,'#8a6038'); for (let j=0;j<6;j++) g.ball(a-.11+(j%2)*.22,1.07+(j>3?.1:0),z-.08+(j>>1)*.18,.1,C[k]); }); g.box(x+1.55,.08,z+.3,.12,.9,.12,'#8a6038'); g.box(x+1.55,.95,z+.3,.34,.3,.26,'#c0392b'); }
    if (u.conservera) { const h = 1+u.conservera*.12; g.box(-3.7,.08,.35,1.5,h,1.2,'#f1e3c8'); g.roof(-3.7,.08+h,.35,1.8,.5,1.5,'#c0392b'); g.box(-3.7,.4,.96,.8,.5,.04,'#fff','glassA'); g.cyl(-3.2,h,.2,.1,.8,STEEL,7); for (let i=0;i<3;i++) { g.cyl(-4.1+i*.4,.08,1.12,.13,.3,['#b5301f','#8a2b4a','#e5a823'][i],8); g.cyl(-4.1+i*.4,.38,1.12,.14,.06,'#d9d9d9',8); } }
    if (u.gallinero) { const k = 1+u.gallinero*.2; pen(-2.9,2.6,3.2,2.9,'#bfa56c'); g.box(-3.6,.35,1.9,1.4*k,.8*k,1,'#f4a63a'); g.extr(-3.6,.35+.8*k,1.9,[[-.86*k,0],[.86*k,0],[0,.55]],1.3,'#a83224'); for (const a of [-.5,.5]) for (const b of [-.35,.35]) g.box(-3.6+a*k,.08,1.9+b,.08,.3,.08,'#7a5636'); g.box(-3.6,.45,2.41,.36,.45,.03,'#3a2a22'); }
    if (u.pocilga) { pen(1,2.7,3.6,2.9,'#8a6a4a'); g.cyl(.1,.1,3.4,.6,.025,'#5b4330',10); g.box(2,.08,1.8,1.5+u.pocilga*.2,.9,1,'#d9a58f'); g.extr(2,.98,1.8,[[-.95-u.pocilga*.1,0],[.95+u.pocilga*.1,0],[0,.5]],1.25,'#7b8790'); g.box(2,.1,2.31,.5,.55,.03,'#3a2a22'); g.box(-.3,.1,1.6,1,.18,.3,'#a27a4b'); }
    if (u.obrador) { const h = 1.3+u.obrador*.15; g.box(3.85,.08,1,1.4,h,1.9,'#eef0ee'); g.box(3.85,.08+h,1,1.6,.12,2.1,'#17606b'); for (let i=0;i<2;i++) g.box(4.56,.65,.55+i*.85,.03,.5,.55,'#fff','glassA'); g.cyl(4.2,.2+h,.5,.13,.9,'#aeb7ba',7); g.box(3.6,.2+h,1.4,.6,.35,.5,'#c3cacd'); g.box(3.85,.08,1.97,.5,1,.05,'#17606b'); }
    if (u.riego) { for (const a of [-.3,.3]) for (const b of [-.3,.3]) g.box(-.5+a,.08,-3.9+b,.07,1.5,.07,'#7a5636'); g.cyl(-.5,1.58,-3.9,.5,.85,'#a9673e',10); g.cyl(-.5,2.43,-3.9,.56,.3,'#6b5a4e',10,.05); }
    if (F.work) { g.box(0,.08,4.2,1.6,.5,.4,'#c58e4d'); for (const x of [-.7,.7]) g.box(x,.08,4.2,.09,1.4,.09,'#e5a823'); g.box(0,1.1,4.2,1.7,.3,.07,'#ffc52e'); }
    g.tree(-4.35,-4.3,.8); if (!u.riego) g.tree(-.2,-4.1,.8,'#78a83f'); for (const [x,z] of [[-4.2,4.45],[-1,4.45]]) g.bed(x,z,.9,.32,r,.08); }
  const m = g.mesh(); m.position.set(YARD.x,0,YARD.z); m.userData.glow = g.glow; const t = sign(F?F.label.toUpperCase():'SE VENDE',F?'#5d8a3c':'#c0392b',F?3:2.3); t.position.set(F?-1.3:3.3,F?.95:1.1,F?4.6:4.02); m.add(t); if (F) t.scale.setScalar(.9);
  return yardHit(m,F);
}
// La granja del vecino, prado y hierba silvestre. No cambian con la partida
function rural(g,r) { gambrel(g,-54.4,.05,7.6,3.4,3.3,3.8,'#a8402f'); silo(g,-57.4,6.6,.7,3.4); silo(g,-57.4,8.4,.6,2.7); g.box(-47.4,.05,8,3,1.7,2.6,'#f3e3c7'); g.roof(-47.4,1.75,8,3.5,1,3.1,'#b5604f'); g.box(-47.4,.05,9.33,.6,1,.05,'#7a4a2c'); for (const s of [-1,1]) g.box(-47.4+s,.65,9.32,.5,.55,.05,'#fff',s>0?'glassA':'glassB'); for (const [x,z] of [[-50.8,7.2],[-50.8,8.2],[-51.6,10.8]]) bale(g,x,.05,z);
  for (let i=0;i<3;i++) for (let j=0;j<2;j++) { const x = -56.6+i*2.3, z = 17.9-3.6+j*0-20.2+j*2.2; g.cyl(x,.05,z,.09,.6,'#7a5636',5); g.blob(x,1.05,z,.6,'#5fa03c',.9,i+j); for (let k=0;k<6;k++) g.ball(x+Math.cos(k)*.53,.85+.12*(k%4),z+Math.sin(k)*.53,.085,'#e0352b'); }
  const no = [[-43.2,-20,-40.8,46],[-59,12.8,-19,15.2],[-59,-3.2,-19,-.8],[-41,29.2,-19,30.8],[-59,29.2,-43,30.8],[-59,3.3,-43,4.7],[YARD.x-4.9,YARD.z-4.9,YARD.x+4.9,YARD.z+6],[DEPOT.x-4.8,DEPOT.z-3.8,DEPOT.x+4.8,DEPOT.z+3.8],[-59,31.8,-43.4,44.2],[-59,5,-45.6,11.4],[-27.6,32.4,-21.2,38.8],...Object.values(PLOTS).map(p => [p.x-p.w/2-.3,p.z-p.d/2-.3,p.x+p.w/2+.3,p.z+p.d/2+.3])];
  const f = new Build(); for (let i=0;i<1100*DENS;i++) { const x = -60+r()*41, z = -19+r()*64; if (no.some(q => x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])) continue; if (r()<.74) f.blade(x,z,.22+r()*.2,r()<.5?'#a8cc5a':'#7fa844',r()*9,4,.1,.05); else f.flower(x,z,['#fff','#ffc52e','#e8506e','#c86bd6'][Math.floor(r()*4)],.22,.05); } minute(f); }
const BEASTS = { vaca(g) { const c = '#faf5ea', n = '#33302e'; g.box(0,.34,0,.9,.44,.42,c); g.box(.52,.58,0,.3,.28,.26,c); g.box(.68,.56,0,.1,.18,.22,'#f0a8a0'); for (const s of [-1,1]) { g.box(.5,.78,s*.18,.08,.07,.12,n); g.box(.55,.86,s*.09,.04,.1,.04,'#e8d9bd'); g.box(.12,.42,s*.212,.3,.24,.01,n); g.box(-.28,.52,s*.212,.22,.2,.01,n); } g.box(-.12,.785,.05,.36,.005,.24,n); for (const a of [-.32,.32]) for (const b of [-.13,.13]) { g.box(a,.05,b,.11,.3,.11,c); g.box(a,0,b,.12,.07,.12,n); } g.box(-.47,.4,0,.04,.34,.04,c); g.box(-.47,.33,0,.07,.1,.07,n); g.box(-.18,.27,0,.2,.09,.18,'#f0a8a0'); },
  oveja(g) { for (const [x,y,z,r] of [[0,.42,0,.3],[-.2,.42,.08,.24],[.2,.44,-.05,.24],[0,.52,.05,.22],[-.12,.4,-.12,.22]]) { const n = g.p.base[3].length; g.blob(x,y,z,r,'#e9e2d2',.9,x*9,7,4); g.p.base[3].fill(0,n); } g.box(.42,.42,0,.2,.2,.17,'#33302e'); for (const s of [-1,1]) g.box(.38,.52,s*.12,.07,.05,.1,'#33302e'); for (const a of [-.17,.17]) for (const b of [-.1,.1]) g.box(a,0,b,.07,.25,.07,'#33302e'); },
  gallina(g) { g.ball(0,.2,0,.14,'#fff',.9); g.box(.12,.24,0,.09,.16,.09,'#fff'); g.box(.12,.4,0,.08,.05,.03,'#e0352b'); g.box(.18,.32,0,.06,.03,.04,'#f0a02e'); g.box(-.15,.24,0,.1,.13,.06,'#e9d9b8'); for (const s of [-.05,.05]) g.box(0,0,s,.02,.1,.02,'#f0a02e'); },
  cerdo(g) { g.box(0,.16,0,.6,.32,.34,'#f3a9a4'); g.box(.35,.24,0,.18,.24,.24,'#f3a9a4'); g.box(.46,.28,0,.05,.1,.13,'#e07f7c'); for (const s of [-1,1]) g.box(.34,.46,s*.09,.05,.08,.07,'#e07f7c'); for (const a of [-.2,.2]) for (const b of [-.1,.1]) g.box(a,0,b,.09,.18,.09,'#e07f7c'); g.box(-.32,.36,0,.05,.06,.03,'#e07f7c'); } };
function herdOf(t,n,x,z,w,d,s=1) { let h = herd.find(h => h.t===t); if (!h) { const g = new Build(); BEASTS[t](g); const m = new T3.InstancedMesh(g.mesh(false).children[0].geometry,mat.base,24); m.frustumCulled = false; scene.add(m); h = {t,m,L:[]}; herd.push(h); } Object.assign(h,{x,z,w,d,s}); while (h.L.length>n) h.L.pop(); while (h.L.length<n) h.L.push({x:x+(Math.random()-.5)*2*w*.85,z:z+(Math.random()-.5)*2*d*.85,a:Math.random()*6.28,t:Math.random()*5,go:0,k:Math.random()*9}); h.m.count = n; }
function syncFarm() { if (!FX.granja) return; const F = S.farm; const pz = F&&F.up.establo ? 39.6 : 38, pd = F&&F.up.establo ? 3.5 : 5; herdOf('vaca',F?cowsIn():6,-51,pz,6.6,pd,1.15); herdOf('oveja',7,-51,pz,6.6,pd); const hen = F ? Math.min(12,Math.ceil(F.hens/20)) : 0, pig = F&&F.up.pocilga ? Math.min(9,Math.ceil(Sim.farm.pigs(F)/3)) : 0; herdOf('gallina',hen,YARD.x-2.75,YARD.z+3.2,1.2,.75); herdOf('cerdo',pig,YARD.x+.8,YARD.z+3.2,1.4,.75,F&&Sim.farm.fat(F)?1.25:1);
  if (!mill) { const a = new Build(); for (let i=0;i<4;i++) { const c = Math.cos(i*1.5708), s = Math.sin(i*1.5708), L = 2.3; a.extr(0,0,0,[[c*.1-s*.05,s*.1+c*.05],[c*.1+s*.05,s*.1-c*.05],[c*L+s*.05,s*L-c*.05],[c*L-s*.05,s*L+c*.05]].reverse(),.07,'#7a5636'); a.extr(0,0,.03,[[c*.5+s*.05,s*.5-c*.05],[c*.5+s*.55,s*.5-c*.55],[c*L+s*.55,s*L-c*.55],[c*L+s*.05,s*L-c*.05]].reverse(),.03,'#fbf3e4'); } mill = a.mesh(false); mill.position.set(-30.5,3.9,38.3); scene.add(mill); } }
function farmFrame(run) { if (mill) mill.rotation.z += run*.7; for (const h of herd) { h.L.forEach((a,i) => { a.t -= run; if (a.t<0) { a.go = a.go?0:1; a.t = a.go?1.5+Math.random()*3:2+Math.random()*5; if (a.go) a.a = Math.atan2(-(h.z+(Math.random()-.5)*2*h.d*.85-a.z),h.x+(Math.random()-.5)*2*h.w*.85-a.x); } const v = h.t==='gallina'?.6:h.t==='vaca'?.35:.45; if (a.go) { a.x += Math.cos(a.a)*v*run; a.z -= Math.sin(a.a)*v*run; a.x = Math.max(h.x-h.w,Math.min(h.x+h.w,a.x)); a.z = Math.max(h.z-h.d,Math.min(h.z+h.d,a.z)); } const y = h.t==='gallina' ? Math.abs(Math.sin(fxT*(a.go?11:3)+a.k))*.05 : a.go ? Math.abs(Math.sin(fxT*5+a.k))*.035 : 0; Q.setFromAxisAngle(UP,a.a); M.compose(V.set(a.x,.08+y,a.z),Q,ONE); const s = h.s; M.scale(V.set(s,s,s)); h.m.setMatrixAt(i,M); }); h.m.instanceMatrix.needsUpdate = true; } }

// ---------- Faena: el tractor y la gente, haciendo de verdad la tarea que tienen entre manos ----------
// Todo sale de S.farm.jobs: por dónde van es lo que llevan hecho (j.d/j.h). Aquí no se cambia ninguna regla
const HUE = {tomate:'#e0352b', fresa:'#e0304a', maiz:'#f2c62e', trigo:'#e2be5a', patata:'#b98a55', verdura:'#6fae3f', brote:'#9ccf55'};
const FIELD = {siembra:1, cosecha:2, riego:3, cura:4};
let runF = 0, trac = null, movers = {}, tools = null, stacks = null, works = [], sprayT = 0, lastS = null;
// Salida de cada sitio hasta el cruce de caminos, para ir por el camino y no a través de las casas
const WAY = {casa:[[-26.7,9],[-26.7,14],[-42,14]], A:[[-35.6,12.4],[-35.6,14],[-42,14]], B:[[-25.2,27.8],[-25.2,30],[-42,30]], C:[[-35.8,27.2],[-35.8,30],[-42,30]], D:[[-35.8,43],[-35.8,44],[-41.6,43.6],[-42,30]], E:[[-50.6,27.6],[-50.6,30],[-42,30]], F:[[-51,-5.4],[-51,-2],[-42,-2]], prado:[[-45.4,36.6],[-42.6,36.6],[-42,30]]};
function wayTo(a,b) { const A = WAY[a].slice(), B = WAY[b].slice().reverse(), p = A[A.length-1], q = B[0]; if (p[0]===q[0]&&p[1]===q[1]) { A.pop(); B.shift(); } return [...A,...B]; }
const turn = (a,b,k) => { let d = (b-a)%6.2832; if (d>3.1416) d -= 6.2832; if (d<-3.1416) d += 6.2832; return a+d*k; };
// Pasadas de ida y vuelta por la parcela, con su media vuelta en la cabecera. Empieza por delante, donde está la entrada
function lane(id,p,lw,mg,ahead) {
  const L = PLOTS[id], P = S.farm.plots[id], k = P&&P.k?.62:1, hw = L.w*k/2, hd = L.d*k/2, n = Math.max(2,Math.round(hd*2/lw)); lw = hd*2/n; mg = Math.min(mg,hw*.62);
  const str = 2*(hw-mg), R = lw/2, arc = Math.PI*R, tot = n*str+(n-1)*arc, s = Math.max(0,Math.min(.9999,p))*tot, i = Math.min(n-1,Math.floor(s/(str+arc))), u = s-i*(str+arc), dir = i%2?-1:1, z = L.z+hd-lw*(i+.5), o = {n,hw,hd,x0:L.x,z0:L.z,lane:i,dir,mv:1};
  if (u<=str) return Object.assign(o,{x:L.x+dir*(mg-hw+u), z, a:dir>0?0:Math.PI, b:L.x+dir*(mg-hw+u+ahead)});
  const f = (u-str)/R, h = f/Math.PI; Object.assign(o,{x:L.x+dir*(hw-mg+R*Math.sin(f)), z:z-R+R*Math.cos(f), a:Math.atan2(Math.sin(f),dir*Math.cos(f)), turn:1});
  if (h<.5) o.b = L.x+dir*(hw-mg+ahead+(mg-ahead)*h*2); else { o.lane++; o.dir = -dir; o.b = L.x+dir*(hw-(mg+ahead)*(h*2-1)); } return o;
}
// Lleva a alguien (o al tractor) hasta un sitio; devuelve si ya ha llegado
function move(m,loc,x,z,v) {
  if (!m.loc) { Object.assign(m,{loc,x,z,way:null}); return true; }
  if (m.loc!==loc) { m.way = wayTo(m.loc,loc); m.loc = loc; let l = 0, a = m.x, b = m.z; for (const [p,q] of [...m.way,[x,z]]) { l += Math.hypot(p-a,q-b); a = p; b = q; } m.v = Math.max(v,l/4); }
  let left = runF*(m.way?m.v:v); for (let i=0;i<12;i++) { const t = m.way&&m.way.length?m.way[0]:[x,z], dx = t[0]-m.x, dz = t[1]-m.z, d = Math.hypot(dx,dz); if (d>.02) m.a = turn(m.a||0,Math.atan2(-dz,dx),Math.min(1,runF*9)); if (d>left) { m.x += dx/d*left; m.z += dz/d*left; return false; } m.x = t[0]; m.z = t[1]; left -= d; if (m.way&&m.way.length) m.way.shift(); else { m.way = null; return true; } } return false;
}
// Sigue la tarea de una parcela. m.p es lo que se ve hecho: va detrás de lo hecho de verdad mientras llega
function follow(m,j,lw,mg,ahead,v) {
  const real = j.d/j.h; if (m.job!==j.id) { m.job = j.id; m.p = m.loc?Math.min(real,.02):real; m.on = 0; }
  let o = lane(j.p,m.p,lw,mg,ahead); if (!m.on) { m.on = move(m,j.p,o.x,o.z,v); if (!m.on) { o.mv = 1; o.off = m.p<.03; return o; } }
  const p = m.p; m.p += Math.max(0,real-m.p)*(1-Math.exp(-runF*1.6)); o = lane(j.p,m.p,lw,mg,ahead); o.mv = m.p-p>1e-6; o.work = 1; m.x = o.x; m.z = o.z; m.a = turn(m.a||0,o.a,runF?Math.min(1,runF*12):0); return o;
}

// ---------- La tierra cambia por donde pasan: segado, mojado, sembrado ----------
// Un material aparte solo para la parcela en la que se trabaja; así no hay que rehacer la malla en cada paso
function workMat() {
  const u = {wR:{value:new T3.Vector4()}, wP:{value:new T3.Vector4()}, wK:{value:0}, wT:{value:0}, wC:{value:new T3.Color()}}, m = new T3.MeshLambertMaterial({vertexColors:true}), base = mat.base.onBeforeCompile;
  m.onBeforeCompile = (s,r) => { base.call(mat.base,s,r); Object.assign(s.uniforms,u); s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWk;').replace('#include <project_vertex>','#include <project_vertex>\nvWk=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWk; uniform vec4 wR,wP; uniform float wK,wT; uniform vec3 wC; float wh(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }').replace('#include <color_fragment>',`#include <color_fragment>
{ vec2 q=vWk.xz-wR.xy; if(abs(q.x)<wR.z&&abs(q.y)<wR.w){ float f=(wR.w-q.y)/(2.*wR.w)*wP.x, l=floor(f), t=fract(f);
 if(l<wP.y||(l==wP.y&&(vWk.x-wP.z)*wP.w<0.)){ float low=1.-smoothstep(.2,.5,vWk.y), n=wh(floor(vWk.xz*vec2(9.,11.)));
  if(wK<1.5){ float r=.5+.5*cos(t*6.2832*5.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.115,.055)*(.72+.5*r)*(.88+.24*n),low); if(r<.12&&n>.55) diffuseColor.rgb=wC; }
  else if(wK<2.5){ if(vWk.y>.17+.07*n) discard; diffuseColor.rgb=mix(diffuseColor.rgb,wC,.16+.2*n); }
  else if(wK<3.5) diffuseColor.rgb*=mix(vec3(.9,1.04,.92),vec3(.5,.53,.6),low);
  else diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.82,1.1,.92)+vec3(.0,.03,.03),.8);
  if(wT>.5&&vWk.y<.3){ float e=min(abs(t-.26),abs(t-.74)); diffuseColor.rgb*=1.-.34*(1.-smoothstep(.05,.09,e))*(.7+.3*step(.4,fract(vWk.x*3.2))); } } } }`); };
  m.customProgramCacheKey = () => 'faena'+(mat.base.customProgramCacheKey?mat.base.customProgramCacheKey():''); m.u = u; return m;
}
const paintW = (g,m,sh) => { for (const c of g.children) if (c.isMesh&&(c.material===mat.base||works.some(w => w.m===c.material))) { c.material = m; if (sh!==undefined&&c.castShadow!==sh) { c.castShadow = sh; ren.shadowMap.needsUpdate = true; } } };
function soil(j,o,tr) { let w = works.find(w => w.id===j.p); if (!w) { w = works.find(w => !w.id); if (!w) { w = {m:workMat()}; works.push(w); } w.id = j.p; } w.seen = 1; const g = field[j.p], u = w.m.u; if (!g) return; if (w.g!==g||w.k!==j.k) { w.g = g; w.k = j.k; paintW(g,w.m,j.k!=='cosecha'); }
  const c = S.farm.plots[j.p]; u.wK.value = FIELD[j.k]; u.wT.value = tr?1:0; u.wC.value.set(j.k==='siembra'?'#e8c98a':(c&&c.crop==='trigo')||(c&&c.crop==='maiz')?'#d9b765':'#8a9a4a'); u.wR.value.set(o.x0,o.z0,o.hw,o.hd); u.wP.value.set(o.n,o.off?-1:o.lane,o.b,o.dir); }

// ---------- El tractor y sus aperos. Mira hacia +x; el enganche es el origen de cada apero ----------
const shadowless = g => { const m = g.mesh(false); m.traverse(c => { c.castShadow = false; }); return m; };
function tyre(g,z,r,w) { g.wheel(0,0,z,r,w,'#23262b','#ffc52e'); const n = r>.4?14:10; for (let i=0;i<n;i++) { const a = i/n*6.2832, c = Math.cos(a), s = Math.sin(a), t = r*.09, q = r*1.07; g.extr(0,0,z+(i%2?w*.22:-w*.22),[[c*r*.94-s*t,s*r*.94+c*t],[c*r*.94+s*t,s*r*.94-c*t],[c*q+s*t,s*q-c*t],[c*q-s*t,s*q+c*t]],w*.52,'#15171a'); } g.extr(0,0,z,[[r*.2,0],[.0,r*.2],[-r*.2,0],[0,-r*.2]],w+.07,'#8f6a12'); }
function tractorParts() {
  const G = '#2f8f4e', D = '#1f6637', K = '#2b2f34', g = new Build();
  g.extr(.62,.46,0,[[-.62,0],[.52,0],[.56,.12],[.54,.42],[.42,.5],[-.62,.56]],.5,G); g.box(.55,.5,0,1.06,.13,.54,D); g.box(1.17,.52,0,.04,.36,.4,K); for (let i=0;i<3;i++) g.box(1.195,.57+i*.1,0,.02,.03,.34,'#8d979c'); for (let i=0;i<4;i++) for (const z of [-.26,.26]) g.box(.35+i*.17,.7,z,.1,.18,.02,K);
  g.box(.55,.965,0,1,.02,.12,'#ffd23e'); for (const z of [-.15,.15]) g.box(1.2,.84,z,.05,.1,.11,'#fff','lamp'); g.cyl(.72,.94,-.16,.04,.62,'#4c5560',7); g.cyl(.72,1.5,-.16,.055,.12,K,7);
  g.box(.05,.3,0,1.7,.2,.3,K); g.box(-.42,.46,0,.8,.16,.62,K); g.box(.86,.2,0,.12,.16,.72,K); g.box(-.5,.62,0,.34,.08,.36,'#6b4438'); g.box(-.68,.66,0,.07,.34,.36,'#6b4438'); g.box(-.03,.78,0,.05,.3,.05,K); g.extr(-.1,1.08,0,[[-.05,-.03],[.0,.05],[.04,.04],[-.01,-.05]],.3,K);
  for (const s of [-1,1]) { g.extr(-.5,.5,s*.46,[[.58,-.02],[.5,.34],[.24,.52],[-.24,.52],[-.5,.34],[-.56,.26],[-.5,.24],[-.22,.44],[.22,.44],[.44,.3],[.52,-.02]].reverse(),.3,G); g.box(-.04,.32,s*.42,.3,.05,.22,'#8d979c'); g.box(-1.02,.74,s*.46,.04,.09,.12,'#ff5a3c','lamp'); }
  for (const x of [-.86,-.02]) for (const z of [-.33,.33]) g.box(x,.9,z,.05,.98,.05,K); g.box(-.44,1.88,0,1.12,.07,.86,G); g.box(-.44,1.95,0,.94,.04,.68,'#fbf3e4'); g.box(-.86,1.2,0,.02,.62,.6,'#fff','glassA'); g.ball(-.8,2.03,.24,.055,'#ffb52e',1,'lamp'); g.box(-1.02,.34,0,.2,.08,.12,'#8d979c');
  const root = new T3.Group(), b = shadowless(g), rear = new Build(), front = new Build(); for (const s of [-1,1]) { tyre(rear,s*.47,.5,.28); tyre(front,s*.42,.31,.2); } const r = shadowless(rear), f = shadowless(front); r.position.set(-.5,.5,0); f.position.set(.86,.31,0);
  const sh = new T3.Mesh(new T3.CircleGeometry(1,16).rotateX(-Math.PI/2),mat.blob); sh.position.y = .13; sh.scale.set(1.5,1,.85); root.add(b,r,f,sh); if (mat.beam) { const q = new T3.Mesh(new T3.PlaneGeometry(4.2,2.4).rotateX(-Math.PI/2).translate(3.2,.24,0),mat.beam); q.renderOrder = 3; root.add(q); root.userData.beam = q; } root.userData.w = [[r,.5],[f,.31]]; scene.add(root); return root;
}
const wheels2 = (g,x,z,r,w) => { for (const s of [-1,1]) g.wheel(x,r+.02,s*z,r,w,'#23262b','#d9dee0'); };
const APERO = {
  siembra(g) { const R = '#d2432f'; g.box(-.4,.36,0,.9,.08,.08,'#5b6168'); g.box(-.85,.34,0,.1,.1,2,R); g.extr(-.95,.62,0,[[-.2,0],[.2,0],[.32,.42],[-.32,.42]],1.86,R); g.box(-.95,1.04,0,.68,.05,1.9,'#fbf3e4'); g.box(-.95,.76,.0,.5,.1,1.88,'#ffd23e'); for (let i=0;i<9;i++) { const z = -.84+i*.21; g.box(-.95,.24,z,.05,.4,.05,'#8d979c'); g.wheel(-1.12,.22,z,.17,.03,'#aeb6bb','#5b6168'); g.box(-1.42,.1,z,.04,.34,.04,'#3b3f46'); } g.box(-1.42,.42,0,.07,.07,1.9,R); wheels2(g,-.95,1.04,.27,.14); },
  cosecha(g) { const B = '#c8432f', T = '#a9713c'; g.box(-.45,.4,0,.9,.08,.1,'#5b6168'); g.box(-1.75,.46,0,1.9,.1,1.24,'#5b4a3c'); for (const s of [-1,1]) { g.box(-1.75,.56,s*.6,1.9,.4,.06,B); for (let i=0;i<4;i++) g.box(-2.6+i*.57,.54,s*.64,.06,.46,.04,'#fbf3e4'); } for (const x of [-.82,-2.68]) g.box(x,.56,0,.06,.4,1.24,B); g.box(-1.75,.54,0,1.8,.04,1.12,T); wheels2(g,-1.8,.62,.32,.18); },
  riego(g) { const B = '#2f7fd1'; g.box(-.5,.38,0,1,.08,.1,'#5b6168'); g.box(-1.5,.4,0,1.5,.1,.8,'#5b6168'); const c = []; for (let i=0;i<14;i++) c.push([Math.cos(i/14*6.2832)*.75,Math.sin(i/14*6.2832)*.42]); g.extr(-1.5,.93,0,[[-.8,-.3],[-.72,-.42],[.72,-.42],[.8,-.3],[.8,.3],[.72,.42],[-.72,.42],[-.8,.3]],.78,B); g.box(-1.5,.9,0,1.62,.1,.8,'#fff'); g.cyl(-1.5,1.34,0,.16,.1,'#d9dee0',8); wheels2(g,-1.5,.52,.34,.18); g.box(-2.4,.62,0,.06,.06,2.5,'#d9dee0'); g.box(-2.36,.4,0,.06,.4,.06,'#5b6168'); for (let i=0;i<9;i++) g.box(-2.4,.52,-1.2+i*.3,.05,.1,.05,'#ffc52e'); },
  cura(g) { g.box(-.35,.38,0,.7,.08,.1,'#5b6168'); g.box(-.85,.42,0,.7,.08,.9,'#5b6168'); g.extr(-.85,.8,0,[[-.3,-.3],[.3,-.3],[.38,-.1],[.38,.24],[.26,.36],[-.26,.36],[-.38,.24],[-.38,-.1]],.9,'#f2f4ee'); g.box(-.85,.78,0,.79,.12,.92,'#7fb23c'); g.cyl(-.85,1.16,0,.13,.08,'#3b3f46',8); g.box(-1.34,.4,0,.06,.6,.06,'#5b6168'); g.box(-1.36,.78,0,.05,.05,3.1,'#7fb23c'); g.box(-1.36,.98,0,.04,.04,1.7,'#7fb23c'); for (let i=0;i<11;i++) g.box(-1.36,.68,-1.5+i*.3,.04,.1,.04,'#3b3f46'); wheels2(g,-.85,.52,.24,.12); },
};
// Delante, al cosechar: el molinete que va tumbando las plantas
function header() { const o = new T3.Group(), g = new Build(), q = new Build(); g.box(1.5,.16,0,.5,.07,2,'#d2432f'); g.box(1.28,.16,0,.08,.4,2,'#d2432f'); for (const s of [-1,1]) g.extr(1.55,.14,s*1.02,[[-.34,0],[.42,0],[.3,.16],[.1,.5],[-.34,.5]],.05,'#d2432f'); g.box(1.2,.32,0,.2,.12,.4,'#5b6168'); for (let i=0;i<10;i++) g.box(1.8,.17,-.9+i*.2,.16,.03,.05,'#d9dee0');
  for (let i=0;i<5;i++) { const a = i/5*6.2832, c = Math.cos(a)*.27, s = Math.sin(a)*.27; g; q.box(c,s-.025,0,.05,.05,1.92,'#ffd23e'); for (const z of [-.92,0,.92]) q.extr(0,0,z,[[-s*.1,c*.1],[s*.1,-c*.1],[c+s*.1,s-c*.1],[c-s*.1,s+c*.1]],.04,'#e0a52a'); } const h = shadowless(g), r = shadowless(q); r.position.set(1.62,.52,0); o.add(h,r); o.userData.reel = r; return o; }
function heap(c) { const g = new Build(), r = rnd(c.charCodeAt(0)*31), grain = c==='trigo'||c==='maiz', h = HUE[c]||'#6fae3f'; for (let i=0;i<(grain?1:0);i++) g.extr(0,0,0,[[-.88,0],[.88,0],[.6,.3],[.1,.46],[-.5,.32]],1.1,h); for (let i=0;i<(grain?26:44);i++) { const x = (r()-.5)*1.62, z = (r()-.5)*1, y = .06+.34*(1-Math.abs(x)/.95)*(1-Math.abs(z)*.9)+r()*.05; if (grain) g.box(x,y,z,.16,.07,.05,i%3?h:'#f2dc8a','base',r()*3); else baseBall.call(g,x,y,z,c==='patata'||c==='verdura'?.13:.1,i%7||c==='patata'?h:'#5fa03c',.9); } return shadowless(g); }
function tractorAt(j,time) {
  if (!trac) { trac = {root:tractorParts(),imp:{},m:{a:0},w:0}; } const T = trac, m = T.m, r = T.root, park = [YARD.x+.75,YARD.z+.35]; r.visible = true; let o = null, k = '', x0 = m.x, z0 = m.z;
  if (j) { k = j.k; const wide = k==='riego'||k==='cura'; o = follow(m,j,wide?2.6:1.95,2.3,k==='cosecha'?1.25:k==='siembra'?-2.2:k==='riego'?-3.3:-2.3,6); T.who = j.w; }
  else { m.job = null; if (move(m,'casa',...park,6)) { m.a = runF?turn(m.a,0,Math.min(1,runF*3)):m.a; T.who = null; } else k = T.k; }
  if (k!==T.k) { T.k = k; T.fresh = 1; } const step = x0===undefined?0:Math.hypot(m.x-x0,m.z-z0), going = step>1e-5; T.w -= Math.min(step,3); for (const [w,R] of r.userData.w) w.rotation.z = T.w/R;
  const s = 1.06; r.scale.setScalar(s); r.position.set(m.x,.06+(going?Math.abs(Math.sin(fxT*17))*.014:0),m.z); r.rotation.y = m.a; r.rotation.z = going?Math.sin(fxT*11)*.006:0; if (r.userData.beam) r.userData.beam.visible = night>.15&&!!(j||going);
  const cx = Math.cos(m.a), sz = -Math.sin(m.a); if (T.who!==null&&T.who!==undefined&&(j||going)) { const e = T.who, F = S.farm; person(m.x-cx*.5,.42,m.z-sz*.5,.98,'#d9a27a',e?(F.boss&&F.boss.id===e?'#2f7fd1':'#d9b13f'):'#e0352b',m.a+1.5708); sit(m.a+1.5708); }
  // El apero va enganchado y gira por detrás, como un remolque
  for (const q in T.imp) T.imp[q].visible = q===k; if (T.head) T.head.visible = k==='cosecha';
  if (k) { let q = T.imp[k]; if (!q) { const g = new Build(); APERO[k](g); q = T.imp[k] = shadowless(g); const sh = new T3.Mesh(new T3.CircleGeometry(1,14).rotateX(-Math.PI/2),mat.blob); sh.position.set(-1.2,.12,0); sh.scale.set(k==='cosecha'||k==='riego'?1.4:.8,1,1); q.add(sh); q.scale.setScalar(s); scene.add(q); } q.visible = true;
    const hx = m.x-cx*1.05, hz = m.z-sz*1.05, Lh = k==='siembra'||k==='cura'?.95:1.7; if (T.fresh||T.tx===undefined||Math.hypot(T.tx-hx,T.tz-hz)>4) { T.tx = hx-cx*Lh; T.tz = hz-sz*Lh; T.fresh = 0; } let dx = hx-T.tx, dz = hz-T.tz; const d = Math.hypot(dx,dz)||1; dx /= d; dz /= d; T.tx = hx-dx*Lh; T.tz = hz-dz*Lh; q.position.set(hx,.06,hz); q.rotation.y = Math.atan2(-dz,dx);
    if (k==='cosecha') { if (!T.head) { T.head = header(); r.add(T.head); } T.head.visible = true; if (j&&o.mv&&o.work) T.head.userData.reel.rotation.z -= runF*7; const c = j&&(j.c||(S.farm.plots[j.p]||{}).crop); if (c&&T.crop!==c) { if (T.load) { T.load.removeFromParent(); drop(T.load); } T.load = heap(c); T.crop = c; q.add(T.load); } if (T.load) { const f = j?m.p:1; T.load.visible = f>.02; T.load.position.set(-1.75,.36+.3*Math.min(1,f*1.3),0); T.load.scale.set(.96,.35+.9*f,.94); } }
    if (o) { soil(j,o,1); if (o.work&&o.mv&&puffs&&(sprayT -= runF)<0) { sprayT = .07; const bx = hx-dx*(k==='siembra'?1.5:k==='riego'?2.5:1.45), bz = hz-dz*(k==='siembra'?1.5:k==='riego'?2.5:1.45), y = Math.random()-.5, W = k==='riego'?2.4:k==='cura'?3:1.9;
      if (k==='riego') for (let i=0;i<3;i++) { const e = Math.random()-.5; smoke(bx-dz*e*W,.5,bz+dx*e*W,.07,'#a9dcf0',-.55,.6); } else if (k==='cura') for (let i=0;i<2;i++) { const e = Math.random()-.5; smoke(bx-dz*e*W,.62,bz+dx*e*W,.11,'#eef6e4',-.22,.9); } else if (k==='siembra') smoke(bx-dz*y*W,.2,bz+dx*y*W,.17,'#b08f63',.3,1.2); else { smoke(m.x+cx*1.7-sz*y*1.9,.35,m.z+sz*1.7+cx*y*1.9,.13,'#d9c98a',.45,1); } if (Math.random()<.25) smoke(m.x+cx*.75+sz*.16,1.85,m.z+sz*.75-cx*.16,.07,'#7f8387',.9,1); } } }
}
// La persona recién dibujada: sentada al volante, o agachada en la faena
function pose(ry,tilt,y) { Q.setFromAxisAngle(UP,ry); Q.multiply(Q3.setFromAxisAngle(XA,tilt)); crowd.getMatrixAt(count-1,M); M.decompose(V,Q4,V3); M.compose(V.setY(y),Q,V3); crowd.setMatrixAt(count-1,M); heads.setMatrixAt(count-1,M); }
const Q3 = new T3.Quaternion(), Q4 = new T3.Quaternion(), V3 = new T3.Vector3(), XA = new T3.Vector3(1,0,0), sit = () => { M.makeScale(0,0,0); blobs.setMatrixAt(count-1,M); };

// ---------- Herramientas de mano ----------
const TOOL = {
  siembra(g) { g.ball(.2,.42,.12,.13,'#e9dcc0',1.1); g.box(.2,.52,.12,.16,.05,.16,'#c9a877'); g.box(-.24,.1,.34,.03,.95,.03,'#a27a4b','base'); g.box(-.24,.08,.44,.2,.04,.2,'#8d979c'); },
  riego(g) { g.cyl(.02,.3,.42,.12,.24,'#2f9fb8',10); g.box(.02,.56,.42,.03,.05,.24,'#1f7f95'); g.extr(.02,.4,.6,[[-.02,-.08],[.02,-.08],[.02,.16],[-.02,.16]],.18,'#2f9fb8'); g.cyl(.02,.5,.74,.075,.04,'#d9dee0',8); },
  cosecha(g,c) { crate(g,0,.36,.38,c); },
  cura(g) { g.box(0,.42,-.2,.28,.36,.16,'#f2f4ee'); g.box(0,.5,-.2,.29,.08,.17,'#7fb23c'); g.box(.2,.45,.3,.03,.03,.6,'#3b3f46'); g.box(.2,.43,.6,.07,.07,.07,'#ffc52e'); },
  huevos(g) { g.cyl(.12,.28,.34,.15,.13,'#b98a4a',10,.19); for (let i=0;i<6;i++) baseBall.call(g,.12+Math.cos(i)*.08,.43,.34+Math.sin(i)*.08,.045,i%2?'#fff':'#f0d6b4',1.2); g.box(.12,.41,.34,.02,.2,.02,'#8a6038'); },
  leche(g) { g.cyl(.0,.1,.46,.12,.24,'#cfd6d8',10,.15); g.cyl(0,.33,.46,.13,.02,'#fff',10); g.cyl(0,.1,-.06,.13,.2,'#a27a4b',8); for (const x of [.55,.85]) { g.cyl(x,.1,.1,.14,.42,'#aeb7ba',10); g.cyl(x,.52,.1,.08,.1,'#aeb7ba',10); g.cyl(x,.62,.1,.11,.05,'#8d979c',10); } },
  cerdos(g) { g.box(.24,.12,.3,.03,.9,.03,'#a27a4b'); g.box(.55,.1,.1,.42,.2,.26,'#8a6038'); g.box(.55,.26,.1,.36,.05,.2,'#d9b56a'); },
};
function crate(g,x,y,z,c) { const h = HUE[c]||'#6fae3f'; g.box(x,y,z,.46,.04,.32,'#a27a4b'); for (const s of [-1,1]) { g.box(x,y+.04,z+s*.15,.46,.15,.02,'#c08d52'); g.box(x+s*.22,y+.04,z,.02,.15,.3,'#c08d52'); } for (let i=0;i<8;i++) baseBall.call(g,x-.15+(i%4)*.1,y+.17,z-.07+(i>>2)*.14,.075,h); }
function tool(i,k,c,x,y,z,ry) { tools = tools||{}; const key = k+(k==='cosecha'?c:''); let t = tools[i]; if (!t||t.key!==key) { if (t) drop(t.g); const g = new Build(); TOOL[k](g,c); t = tools[i] = {key,g:shadowless(g)}; scene.add(t.g); } t.g.visible = true; t.g.position.set(x,y,z); t.g.rotation.y = ry; t.used = 1; return t.g; }
// Las cajas llenas se van apilando junto a la entrada
function pile(j,p,n) { stacks = stacks||{}; let q = stacks[j.p]; if (!q||q.c!==j.crop) { if (q) drop(q.g); q = stacks[j.p] = {c:j.crop,g:new T3.Group()}; for (let i=0;i<8;i++) { const g = new Build(); crate(g,(i%4)*.52,.12+(i>3?.22:0),0,j.crop); const m = shadowless(g); q.g.add(m); } const L = PLOTS[j.p], P = S.farm.plots[j.p], k = P&&P.k?.62:1; q.g.position.set(L.x+1.1,0,L.z+L.d/2-.35); scene.add(q.g); } q.used = 1; q.g.visible = true; q.g.children.forEach((m,i) => { m.visible = i<Math.floor(p*n); }); }

const SHIRT = (F,w) => !w ? '#e0352b' : F.boss&&F.boss.id===w ? '#2f7fd1' : '#d9b13f';
function faena(time,h) {
  if (!works.length) warm(); if (S!==lastS) { lastS = S; movers = {}; parkOff(); }
  const F = S.farm, Fm = Sim.farm, up = h>=6&&h<24; for (const w of works) w.seen = 0; if (tools) for (const i in tools) tools[i].used = 0; if (stacks) for (const i in stacks) stacks[i].used = 0;
  const crew = [0,...(F.boss?[F.boss.id]:[]),...F.staff.filter(e => e.role!=='puesto').map(e => e.id)], jobOf = w => { if (!up||(!w&&S.task)) return null; const j = Fm.nowOf(F,w); return j&&j.k!=='aviso'&&(!FIELD[j.k]||F.plots[j.p]) ? j : null; };
  // El tractor es uno: va con quien siembra o cosecha y, si no, con quien riega o cura
  let tj = null; if (F.up.tractor) { const L = crew.map(jobOf).filter(j => j&&FIELD[j.k]); tj = trac&&L.find(j => j.id===trac.m.job)||L.find(j => FIELD[j.k]<3)||L[0]||null; tractorAt(tj,time); } else parkOff();
  crew.forEach((w,i) => {
    const j = jobOf(w), key = 'w'+w, seated = trac&&F.up.tractor&&trac.who===w&&(tj?tj.w===w:trac.m.way), id = [2,4,0,1,3][i%5]; if (seated) { movers[key] = Object.assign(movers[key]||{},{loc:trac.m.loc,x:trac.m.x,z:trac.m.z,a:trac.m.a,way:trac.m.way&&trac.m.way.slice(),v:trac.m.v,job:null}); return; }
    if (!up||(!j&&(w?h<7.5||h>16.5:S.me!=='farm'||h>21))) { delete movers[key]; return; }
    const m = movers[key] = movers[key]||{a:0}, x0 = m.x, z0 = m.z; let tilt = 0, k = '', y = .12, crop = '';
    if (j&&FIELD[j.k]) { const P = F.plots[j.p], wide = j.k==='riego'||j.k==='cura'; crop = j.c||P.crop; const o = follow(m,j,wide?2.2:1.35,.55,wide?.7:.1,3.4); soil(j,o,0); k = j.k; if (o.work) { const s = Math.sin(time*(k==='cosecha'?4.2:3)+i); tilt = k==='cosecha'?.34+.3*s:k==='siembra'?.12+.1*s:.06; if (k==='cosecha') pile({p:j.p,crop},m.p,8.9);
        if (o.mv&&puffs&&(m.sp = (m.sp||0)-runF)<0) { m.sp = .09; const f = [Math.cos(m.a),-Math.sin(m.a)], e = (Math.random()-.5)*(wide?1.5:.7), X = m.x+f[0]*.85-f[1]*e, Z = m.z+f[1]*.85+f[0]*e; if (k==='riego') { smoke(X,.5,Z,.055,'#a9dcf0',-.6,.55); smoke(X-f[1]*.2,.5,Z+f[0]*.2,.05,'#d4eef8',-.6,.55); } else if (k==='cura') smoke(X,.55,Z,.1,'#eef6e4',-.2,.9); else if (k==='siembra') smoke(X,.42,Z,.035,'#e8c98a',-.55,.5); else if (Math.random()<.3) smoke(X,.3,Z,.07,'#8fb35a',.3,.6); } } }
    else if (j) { k = j.k; const c = Math.floor(time*.22+i), r1 = (Math.sin(c*12.9)*43758)%1, r2 = (Math.sin(c*78.2)*24634)%1, home = k!=='leche', X = k==='huevos'?YARD.x-2.9+r1*1.1:k==='cerdos'?YARD.x+1+r1*1.2:-49.6, Z = k==='leche'?37.2:YARD.z+3+r2*.7; if (move(m,home?'casa':'prado',X,Z,1.1)) { if (k==='leche') { m.a = turn(m.a||0,1.5708,Math.min(1,runF*5)); tilt = .3+.05*Math.sin(time*6); y = .06; const cow = herd.find(q => q.t==='vaca'); if (cow&&cow.L[0]) Object.assign(cow.L[0],{x:-49.6,z:36.5,a:0,go:0,t:2}); if (puffs&&runF&&(m.sp = (m.sp||0)-runF)<0) { m.sp = .16; smoke(-49.6,.45,36.75,.035,'#fff',-.5,.3); } } else tilt = k==='huevos'?.3+.28*Math.sin(time*3.4):.14*Math.sin(time*2.6); } }
    else { if (move(m,'casa',YARD.x-2.4+(id%5)*.8,YARD.z+4.6+(id%2)*.5,2.2)) m.a = turn(m.a||0,-1.5708,runF?Math.min(1,runF*4):0); }
    const ry = m.a+1.5708, mv = x0!==undefined&&Math.hypot(m.x-x0,m.z-z0)>1e-4; const zz = m.z+(j&&j.k==='cosecha'&&m.on?.62:0); person(m.x,y+(mv?Math.abs(Math.sin(time*7+i))*.035:0),zz,1,'#d9a27a',SHIRT(F,w),ry); if (tilt) pose(ry,tilt,y); if (k) tool(key,k,crop,m.x,y-.1,zz,ry);
  });
  if (tools) for (const i in tools) if (!tools[i].used) tools[i].g.visible = false; if (stacks) for (const i in stacks) if (!stacks[i].used) stacks[i].g.visible = false;
  for (const w of works) if (w.id&&!w.seen) { if (field[w.id]===w.g&&w.g) paintW(w.g,mat.base,true); w.id = w.g = w.k = null; }
}
const parkOff = () => { if (!trac||!trac.root.visible) return; trac.root.visible = false; for (const k in trac.imp) trac.imp[k].visible = false; trac.m = {a:0}; trac.k = ''; trac.who = null; };
function idleFarm() { parkOff(); movers = {}; if (tools) for (const i in tools) tools[i].g.visible = false; if (stacks) for (const i in stacks) stacks[i].g.visible = false; }
function resetFarm() { trac = null; movers = {}; tools = stacks = null; for (const w of works) w.m.dispose(); works = []; }
// El programa de la tierra trabajada se prepara al cargar, para que no dé un tirón al empezar la primera tarea
function warm() { const w = {m:workMat()}, g = Object.values(field)[0]; works.push(w); if (!g) return; paintW(g,w.m); ren.compile(scene,cam); paintW(g,mat.base); }

// ---------- Rótulos ----------
function sign(text,color,w) { const c = document.createElement('canvas'); c.width = 512; c.height = 72; const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0,0,512,72); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 50; x.font = `${s}px "Lilita One", "Arial Black", sans-serif`; while (x.measureText(text).width>480) x.font = `${--s}px "Lilita One", "Arial Black", sans-serif`; x.fillText(text,256,39); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; const m = new T3.Mesh(new T3.PlaneGeometry(w,w*72/512),new T3.MeshBasicMaterial({map:t})); m.userData.own = 1; return m; }

// ---------- Interior: mobiliario por tipo. La fachada mira a +z ----------
const spots = {};                                    // puntos de paso de clientes y personal, por negocio
function furnish(g,type,w,d,b) {
  const a = w/2-.3, z0 = -d/2+.35, up = b ? b.up : {cap:1,cal:1,alm:0,amb:1}, st = [], seat = [], own = !!b, ov = 1+(up.cap>2)+(up.cap>4);
  if (type==='lavanderia') { const m = Math.min(Math.floor((w-.5)/.62), b?Sim.machines(S,b):6), rest = b ? Sim.machines(S,b)-m : 0; for (let i=0;i<m;i++) { const x = -a+.3+i*.62; g.box(x,.12,z0+.1,.54,.72,.56,b&&i<b.broken?'#c98b84':'#f7f9fa'); g.cyl(x,.36,z0+.39,.17,.03,'#7fc4e0',10); g.box(x,.74,z0+.39,.4,.06,.02,'#2f7fd1'); } for (let i=0;i<Math.min(rest,Math.floor((d-1.8)/.62));i++) g.box(-a+.1,.12,z0+1+i*.62,.56,.72,.54,'#eef2f4'); if (up.amb>1) { g.box(-a+1.5,.12,d/2-.55,1.5,.3,.5,'#e9774c'); g.box(-a+1.5,.42,d/2-.35,1.5,.26,.12,'#d9602f'); } else g.box(.2,.12,.5,1.8,.3,.45,'#e9b44c'); g.box(a-.35,.12,-.1,.5,.62,1.3,'#2f7fd1'); st.push([a-.85,-.1]); for (let i=0;i<m;i++) seat.push([-a+.3+i*.62,z0+.85]); }
  if (type==='cafeteria') { g.box(-a+w*.25,.12,z0+.75,w*.5,.68,.45,'#8a4b2a'); g.box(-a+w*.25,.8,z0+.75,w*.52,.06,.52,'#f3e7d3'); g.box(-a+.6,.86,z0+.72,own&&up.cap?.8:.5,own&&up.cap?.46:.32,.34,'#c0c7cc'); if (own&&up.cap) g.box(-a+.6,1.32,z0+.72,.86,.05,.4,'#d9572f'); g.box(-a+w*.25,.12,z0-.08,w*.5,1.25,.25,'#a9673e'); if (!own||up.cal<2) g.box(-a+w*.5-.3,.86,z0+.75,.45,.2,.3,'#f6d58a'); st.push([-a+.7,z0+.34],[-a+w*.38,z0+.34]); tables(g,w,d,b?Math.round(Sim.seats(S,b)/3):4,'#e8c79a','#d9572f',seat,.9); }
  if (type==='panaderia') { g.box(0,.12,z0+1.25,w*.72,.6,.5,'#e8c48c'); g.box(0,.72,z0+1.25,w*.7,.26,.44,'#fff','glassA'); for (let i=0;i<Math.floor(w*1.6);i++) g.box(-w*.32+i*.4,.75,z0+1.3,.3,.12,.18,'#d98a1f'); for (let k=0;k<ov;k++) { g.box(-a+.6+k*1.05,.12,z0,.95,1.15,.6,'#8f989e'); g.box(-a+.6+k*1.05,.5,z0+.31,.7,.3,.03,'#ff9b3d'); } if (ov<3||w>5) { g.box(a-.35,.12,z0+.1,.6,1.2,.35,'#b9773a'); for (let k=0;k<3;k++) g.box(a-.35,.4+k*.33,z0+.3,.5,.13,.14,'#efc27a'); } st.push([-.6,z0+.8],[.7,z0+.8]); seat.push([-.8,z0+2],[.2,z0+2],[1,z0+2]); }
  if (type==='peluqueria') { const m = Math.min(Math.floor((w-.6)/1),3+up.cap); for (let i=0;i<m;i++) { const x = -a+.5+i*.95; g.box(x,.12,z0-.05,.7,.55,.22,'#f2ece6'); g.box(x,.75,z0-.12,.55,.75,.05,'#cfe6ee'); g.cyl(x,.12,z0+.72,.05,.25,'#888',6); g.box(x,.36,z0+.72,.42,.14,.42,'#c23a86'); g.box(x,.5,z0+.92,.42,.34,.08,'#c23a86'); seat.push([x,z0+.72,1]); st.push([x+.35,z0+1.05]); } g.box(a-.3,.12,d/2-1.4,.5,.62,1,'#fff'); }
  if (type==='ropa') { const n = Math.floor((w-1)/1.15)+(up.cap>0?1:0), q = w-2.4, C = ['#d63d2e','#2f7fd1','#f3e3c7','#5f9a45','#c23a86','#39424d','#e8b02c'];
    const rack = (x,z,k) => { g.box(x,.78,z,.95,.04,.05,'#8f989e'); for (const s of [-.44,.44]) g.box(x+s,.12,z,.04,.68,.3,'#8f989e'); for (let i=0;i<6;i++) g.box(x-.36+i*.145,.36,z,.1,.4,.26,C[(i+k)%7]); };
    for (let i=0;i<n;i++) rack(-a+.55+(i%4)*1.2,z0+.55+(i>3?1.15:0),i); g.box(a-.45,.12,d/2-1.15,.55,.62,1.2,'#fff'); g.box(a-.45,.74,d/2-1.15,.6,.05,1.25,'#7a4fb0'); st.push([a-.95,d/2-1.15],[a-.95,d/2-1.6],[0,.2]);
    const m = 1+(up.cap>2)+(up.cap>4)*(w>5?2:1); for (let i=0;i<m;i++) { g.box(a-.35-i*.72,.12,z0+.02,.66,1.35,.6,'#f3e7f2'); g.box(a-.35-i*.72,.14,z0+.33,.5,1.2,.03,'#7a4fb0'); } for (let i=0;i<3;i++) seat.push([-a+.6+i*1.2,z0+1.15]); }
  if (type==='supermercado') { const rows = Math.max(2,Math.floor((w-1.2)/1.15)), C = ['#d63d2e','#ffc52e','#2f7fd1','#5f9a45','#f07f1b','#fff']; for (let i=0;i<rows;i++) { const x = -a+.55+i*1.15, L = d-2.7; g.box(x,.12,z0+L/2-.1,.34,.95,L,'#eef0ee'); for (let k=0;k<3;k++) for (let j=0;j<Math.floor(L/.34);j++) for (const s of [-1,1]) g.box(x+s*.2,.2+k*.29,z0+.05+j*.34,.1,.2,.26,C[(i+j+k)%6]); seat.push([x+.55,z0+1],[x+.55,z0+L*.7]); }
    const m = 1+(up.cap>0)+(up.cap>2)+(up.cap>4); for (let i=0;i<Math.min(m,Math.floor((w-1.6)/1.05));i++) { const x = -a+.5+i*1.05+(i*1.05>w/2-1.6?.9:0); g.box(x,.12,d/2-1.05,.4,.55,1,'#4d8f2f'); g.box(x,.67,d/2-1.05,.34,.04,.9,'#333'); g.box(x,.71,d/2-1.4,.2,.24,.1,'#39424d'); st.push([x+.42,d/2-1.1]); } }
  if (type==='gimnasio') { const n = Math.min(Math.floor((w-.8)/.85),4+up.cap); for (let i=0;i<n;i++) { const x = -a+.4+i*.85; g.box(x,.12,z0+.5,.5,.14,1.1,'#22262c'); g.box(x,.26,z0+.5,.36,.02,1,'#4c5560'); for (const s of [-.23,.23]) g.box(x+s,.26,z0+.05,.05,.75,.05,'#aeb6bb'); g.box(x,.95,z0+.02,.5,.22,.06,'#c9542b'); seat.push([x,z0+.55]); }
    for (let i=0;i<Math.floor(w/2.4);i++) { const x = -a+.8+i*2.1; g.box(x,.12,.35,.34,.3,1,'#22262c'); g.cyl(x-.55,.62,.1,.17,.08,'#22262c',10); g.cyl(x+.55,.62,.1,.17,.08,'#22262c',10); g.box(x,.64,.1,1.2,.04,.04,'#d9dee0'); seat.push([x,.6]); } g.box(a-.4,.12,d/2-1,.5,.7,1,'#c9542b'); st.push([a-.9,d/2-1],[0,1]); }
  if (type==='bar') { const n = 2+up.cap; g.box(-a+w*.32,.12,z0+.95,w*.64,.72,.4,'#5a2f22'); g.box(-a+w*.32,.84,z0+.95,w*.66,.06,.48,'#c98a4a'); g.box(-a+w*.32,.12,z0-.08,w*.64,1.3,.22,'#7b3f2a'); for (let k=0;k<2;k++) { g.box(-a+w*.32,.62+k*.36,z0+.08,w*.6,.03,.16,'#e7c48e'); for (let i=0;i<Math.floor(w*2.2);i++) g.cyl(-a+.2+i*.27,.65+k*.36,z0+.08,.045,.2,['#3f8f5a','#c98a1f','#a3324f','#dfe7ea'][(i+k)%4],6); }
    for (let i=0;i<Math.min(n,4);i++) { const x = -a+.45+i*.34; g.cyl(x,.9,z0+.95,.03,.24,'#f2b51d',6); g.box(x,1.1,z0+1.03,.05,.05,.14,'#f2b51d'); } for (let i=0,m=Math.floor(w*.6/.55);i<m;i++) { const x = -a+.3+i*.55; g.cyl(x,.12,z0+1.45,.04,.34,'#555',5); g.cyl(x,.46,z0+1.45,.15,.07,'#a3324f',9); seat.push([x,z0+1.5,1]); } st.push([-a+.7,z0+.5],[-a+w*.45,z0+.5]);
    const m = 2+(up.cap>2?1:0); for (let i=0;i<m;i++) { const x = -a+.7+i*(w-1.6)/Math.max(1,m-1), z = d/2-.85; if (Math.abs(x)<.3) continue; g.cyl(x,.12,z,.05,.72,'#333',5); g.cyl(x,.82,z,.3,.05,'#c98a4a',10); g.cyl(x+.08,.87,z,.05,.14,'#e8b02c',7); seat.push([x+.45,z],[x-.45,z]); } }
  if (type==='mecanico') { const n = Math.min(Math.max(1,Math.floor((w-.6)/1.75)),b?Sim.lifts(S,b):2), C = ['#d63d2e','#2f7fd1','#e8b02c','#dfe7ea']; for (let i=0;i<n;i++) { const x = -a+.95+i*1.75, z = z0+.95, h = i%2?.12:.62; for (const s of [-.62,.62]) g.box(x+s,.12,z,.12,1.25,.16,'#c46a1b'); g.box(x,h+.02,z,1.2,.06,1.1,'#39424d'); g.box(x,h+.16,z,.82,.3,1.6,C[i%4]); g.box(x,h+.46,z-.08,.7,.24,.85,'#bfe0ec'); g.box(x,h+.7,z-.08,.66,.05,.8,C[i%4]); for (const p of [-.4,.4]) for (const q of [-.5,.5]) g.box(x+p,h+.06,z+q,.12,.24,.26,'#22262c'); st.push([x+.75,z+.75]); }
    g.box(a-.35,.12,d/2-.95,.55,.66,.9,'#c46a1b'); g.box(a-.35,.78,d/2-.95,.6,.05,.95,'#39424d'); for (let k=0;k<3;k++) g.cyl(-a+.15,.12+k*.17,d/2-.6,.24,.15,'#22262c',10); st.push([a-.9,d/2-.95]); seat.push([0,.7],[.7,.9]); }
  if (type==='electronica') { const n = Math.min(4,2+(up.cap>0?1:0)+(up.cap>2?1:0)), per = Math.max(1,Math.floor((w-1)/1.6)); for (let i=0;i<n;i++) { const x = -a+.75+(i%per)*1.6, z = z0+1.05+Math.floor(i/per)*1.05; g.box(x,.12,z,1.15,.5,.55,'#fff'); g.box(x,.62,z,1.2,.05,.6,'#dfe6ea'); for (let k=0;k<4;k++) { g.box(x-.42+k*.28,.67,z,.15,.03,.24,'#22262c'); g.box(x-.42+k*.28,.7,z,.12,.01,.2,k%2?'#7fd4f0':'#9fe3a8','lamp'); } seat.push([x,z+.5],[x-.4,z+.5]); }
    for (let i=0;i<Math.floor(w/1.05);i++) { g.box(-a+.5+i*1.02,.7,z0-.1,.86,.55,.06,'#22262c'); g.box(-a+.5+i*1.02,.75,z0-.06,.76,.45,.02,['#3aa0c9','#e08a3a','#7a5cc0'][i%3],'lamp'); } g.box(a-.4,.12,d/2-1.15,.5,.66,1.1,'#1f6f8f'); g.box(a-.4,.78,d/2-1.15,.55,.05,1.15,'#fff'); st.push([a-.95,d/2-1.15],[a-.95,d/2-1.6],[0,.35]); if (up.cap>4) g.box(a-1.35,.12,d/2-1.55,1.1,.66,.4,'#1f6f8f'); }
  if (type==='logistica') { const n = Math.max(2,Math.floor((w-1)/1.1)), rows = d>5?2:1, C = ['#c99559','#b98146','#d9b27c']; for (let r=0;r<rows;r++) for (let i=0;i<n;i++) { const x = -a+.5+i*1.08, z = z0+.05+r*1.55; for (const s of [-.48,.48]) g.box(x+s,.12,z,.06,1.35,.5,'#2f5fa8'); for (let k=0;k<3;k++) { g.box(x,.16+k*.44,z,1,.05,.5,'#e0672b'); for (let j=0;j<2;j++) if ((i+j+k+r)%5) g.box(x-.23+j*.46,.21+k*.44,z,.38,.24+((i+j)%2)*.07,.4,C[(i+j+k)%3]); } seat.push([x,z+.7]); }
    for (let i=0;i<1+Math.min(3,up.cap);i++) { const x = -a+.45+i*.75, z = d/2-.7; if (Math.abs(x)<.45) continue; g.box(x,.12,z,.6,.08,.6,'#a9673e'); g.box(x,.2,z,.52,.45,.52,C[i%3]); } g.box(a-.4,.12,d/2-1,.55,.66,.8,'#50627a'); g.box(a-.4,.8,d/2-1,.3,.24,.05,'#22262c'); st.push([a-.95,d/2-1],[0,.6]); }
  if (type==='hotel') { const n = Math.max(2,Math.floor((w-.4)/1.15)), rows = (up.cap>2?2:1)+(d>5?1:0), C = ['#2c4f8c','#a3324f','#3f8f86']; for (let r=0;r<Math.min(rows,Math.floor((d-1.7)/1.5));r++) for (let i=0;i<n;i++) { const x = -a+.5+i*1.15, z = z0+.5+r*1.5; if (r&&i>=n-1) continue; g.box(x,.12,z,.72,.24,1.15,'#8a5a33'); g.box(x,.36,z,.7,.1,1.12,'#fff'); g.box(x,.44,z+.2,.72,.05,.72,C[r%3]); g.box(x,.46,z-.4,.5,.09,.22,'#fff'); g.box(x,.12,z-.6,.78,.68,.06,up.cal>2?'#f2b51d':'#6b4428'); if (up.cal>1) { g.box(x+.5,.12,z-.42,.24,.3,.26,'#8a5a33'); g.cyl(x+.5,.42,z-.42,.09,.16,'#ffe9b0',8,.06,'lamp'); } seat.push([x+.52,z+.3]); }
    g.box(a-.75,.12,d/2-.95,1.35,.72,.42,'#6b4428'); g.box(a-.75,.84,d/2-.95,1.42,.06,.5,'#f3e7d3'); g.ball(a-.4,.94,d/2-.9,.07,'#f2b51d'); st.push([a-.75,d/2-1.4],[-a+.7,.4]); g.box(-a+.35,.12,d/2-.55,.4,.35,.26,'#b98146'); g.box(-a+.35,.47,d/2-.55,.32,.2,.22,'#2c4f8c'); }
  if (type==='discoteca') { const C = ['#e0352b','#2f7fd1','#f2b51d','#c23a86','#3fbf8a','#7a5cc0'], q = Math.max(3,Math.floor((w-1.8)/.55)), m = Math.max(3,Math.floor((d-2.6)/.55)); for (let i=0;i<q;i++) for (let j=0;j<m;j++) { const x = -(q-1)*.275+i*.55, z = .25-(m-1)*.275+j*.55; g.box(x,.12,z,.5,.03,.5,C[(i*2+j*3)%6]); if ((i+j)%3===0) seat.push([x,z]); }
    g.box(0,.12,z0+.1,1.7,.7,.5,'#39304f'); g.cyl(-.42,.82,z0+.1,.2,.05,'#22262c',12); g.cyl(.42,.82,z0+.1,.2,.05,'#22262c',12); g.box(0,.82,z0+.1,.24,.08,.3,'#aeb6bb'); for (const s of [-1,1]) for (let k=0;k<(up.cap>0?2:1);k++) { g.box(s*(1.25+k*.5),.12,z0,.44,1.05,.4,'#17141f'); g.cyl(s*(1.25+k*.5),.42,z0+.2,.14,.04,'#5b5470',10); g.box(s*(1.25+k*.5),.85,z0+.21,.22,.16,.02,'#5b5470'); }
    for (let k=0;k<(up.cap>4?2:1);k++) { const s = k?-1:1; g.box(s*(a-.2),.12,d/2-1.5,.4,.72,1.6,'#5a2a8a'); g.box(s*(a-.2),.84,d/2-1.5,.46,.05,1.66,'#b57be8'); st.push([s*(a-.65),d/2-1.5]); } st.push([0,z0+.55]); }
  if (type==='restaurante') { g.box(0,.12,z0,w-.8,.68,.5,'#aab3b8'); for (let i=0;i<Math.floor(w/1.3);i++) { g.box(-a+.7+i*1.25,.8,z0,.5,.08,.36,'#333'); g.cyl(-a+.7+i*1.25,.88,z0,.12,.12,'#d9dee0',8); } g.box(0,.12,z0+1.05,w-1.6,.62,.24,'#2e7d4f'); st.push([-a+1,z0+.45],[a-1,z0+.45],[0,z0+1.5],[-a+.8,.8]); tables(g,w,d,b?Math.round(Sim.seats(S,b)/3):5,'#fff','#2e7d4f',seat,1.7); }
  if (up.amb>1) { g.cyl(-w/2+.35,.12,d/2-.45,.14,.2,'#c9603f',7); g.ball(-w/2+.35,.55,d/2-.45,.24,'#5f9a45',1.3); }
  if (own) upgradesIn(g,type,w,d,b,a,z0);
  return {st,seat};
}
function tables(g,w,d,n,top,chair,seat,back) { const cols = Math.max(2,Math.floor((w-.5)/1.35)), rows = Math.max(1,Math.floor((d-back-.6)/1.2)); let i = 0; for (let r=0;r<rows&&i<n;r++) for (let c=0;c<cols&&i<n;c++,i++) { const x = -w/2+.75+c*(w-1.5)/(cols-1||1), z = d/2-.75-r*1.15; if (Math.abs(x)<.35&&r===0) continue; g.cyl(x,.12,z,.05,.38,'#5b4a3c',5); g.cyl(x,.5,z,.3,.05,top,9); for (const s of [-1,1]) { g.box(x+s*.43,.12,z,.2,.26,.22,chair); seat.push([x+s*.43,z,1]); } } }

// ---------- Lo que cambia con cada mejora. Los textos que lo cuentan están en LOOK (data.js) ----------
const GOLD = '#f2b51d', STEEL = '#c3ccd1', CAKE = ['#f3a6b8','#fff4e0','#8a4b2a','#f6d04d'];
const pot = (g,x,z,s=1,y=.1) => { g.cyl(x,y,z,.13*s,.24*s,'#c9603f',7,.17*s); g.ball(x,y+.42*s,z,.23*s,'#5f9a45',1.15); g.ball(x+.1*s,y+.5*s,z+.09*s,.07*s,'#e0567a'); };
const board = (g,x,z) => { g.box(x,.1,z,.46,.68,.1,'#7a4a2c'); g.box(x,.18,z+.06,.36,.52,.02,'#2b3a33'); for (let i=0;i<3;i++) g.box(x-.03*i,.54-i*.13,z+.08,.24-.05*i,.04,.01,'#f7f3e4'); };
const puff = (g,x,y,z) => { g.ball(x,y,z,.16,'#fbfaf5'); g.ball(x+.16,y+.26,z-.05,.22,'#fbfaf5'); g.ball(x+.4,y+.54,z-.1,.28,'#fbfaf5'); };
function crates(g,x,z) { g.box(x,.1,z,.42,.3,.36,'#b98146'); g.box(x-.02,.4,z,.38,.28,.34,'#c99559','base',.2); for (const k of [0,1]) g.box(x,.18+k*.29,z+.185,.36,.05,.02,'#8f5f30'); g.box(x,.68,z,.3,.12,.26,'#e7d3a5'); }
function scooter(g,x,z) { for (const k of [-.36,.36]) g.cyl(x+k,.1,z,.15,.13,'#24272b',9); g.box(x,.26,z,.75,.12,.22,'#e0352b'); g.box(x-.2,.38,z,.34,.18,.24,'#24272b'); g.box(x+.38,.26,z,.08,.55,.22,'#e0352b'); g.box(x+.36,.78,z,.06,.05,.46,'#24272b'); g.box(x-.38,.56,z,.42,.36,.4,'#ffc52e'); }
const AIR = ['supermercado','gimnasio','bar','electronica','logistica','hotel','discoteca'];
// Por fuera. g: siempre a la vista; up: lo que se levanta con el tejado
function upgradesOut(g,up,l,b,H1,top,flat,nx) {
  const u = b.up, {w,d} = l, F = d/2, t = b.type, s = S.lots[l.id], terr = s.exp&&l.exp==='terraza', near = l.f==='E'?-1:1;   // near: que lo del tejado no se tape entre sí
  if (u.amb>0) for (const k of [-1,1]) pot(g,k*.76,F+.26,1.1);
  if (u.amb>2) for (let i=0,n=Math.round(w/.42);i<n;i++) up.ball(-w/2+.3+i*(w-.6)/(n-1),1.03+(i%2)*.05,F+.8,.075,'#fff',1,'lamp');
  if (u.amb>4) { const W = Math.min(w-.4,4.4), h = W*72/512, y = H1+.4; for (const k of [-1,1]) { up.box(0,y+k*(h/2+.04)-.04,F+.07,W+.18,.08,.12,GOLD); up.box(k*(W/2+.05),y-h/2,F+.07,.08,h,.12,GOLD); } for (let i=0,n=Math.round(W/.4);i<=n;i++) for (const k of [-1,1]) up.ball(-W/2+i*W/n,y+k*(h/2+.05),F+.16,.06,'#fff',1,'lamp'); }
  if (u.cal>0) board(g,-w/2+.42,F+.42);
  if (u.cal>3) { const x = -w/2+Math.floor(nx/2)*w/nx, y = H1+1.02; up.box(x,y,F+.0,.36,.56,.1,GOLD); up.box(x,y+.06,F+.03,.26,.44,.08,'#17606b'); up.box(x,y+.2,F+.05,.15,.15,.08,GOLD,'base'); }
  if (u.alm>2) crates(g,w/2-.36,F+.3);
  if (u.alm>4) { if (t==='panaderia') { const x = near*w*.27, y = top-.05, z = d*.12; up.cyl(x,y,z,.48,1.35,'#e6ebed',11); up.cyl(x,y+1.35,z,.52,.4,STEEL,11,.06); for (const k of [.35,.95]) up.cyl(x,y+k,z,.5,.07,'#d98a1f',11); } else scooter(g,w/2-1.15,F+(terr?1.25:.72)); }
  if (t==='peluqueria') { for (let k=0;k<2;k++) if (u.cap>1+k*2) { const x = (k?-1:1)*(w/2-.1); for (let i=0;i<6;i++) g.cyl(x,.5+i*.13,F+.14,.1,.13,['#fff','#e0352b','#fff','#2f7fd1','#fff','#e0352b'][i],8); g.cyl(x,.42,F+.14,.13,.08,GOLD,8); g.ball(x,1.33,F+.14,.12,GOLD); } }
  else if (t==='ropa') { for (let k=0;k<2;k++) if (u.cap>1+k*2) { const x = (k?-1:1)*(w/2-.5); up.box(x,H1+.95,F+.25,.08,.08,.5,'#39424d'); up.cyl(x,H1+.75,F+.5,.16,.24,'#39424d',8,.08); up.ball(x,H1+.74,F+.5,.12,'#fff',.6,'lamp'); } }
  else if (AIR.includes(t)) { for (let k=0;k<2;k++) if (u.cap>1+k*2) { const x = near*(-w*.3+k*1.25), z = d*.16; up.box(x,top+(flat?.2:.55),z,1,.62,.8,'#cfd6d8'); up.cyl(x,top+(flat?.82:1.17),z,.3,.05,'#39424d',10); } }
  else for (let k=0;k<2;k++) if (u.cap>1+k*2) { const x = near*(-w*.34+k*.66), z = d*.24-k*.1, h = 1.5-k*.2; up.box(x,top-.05,z,.42,h,.42,t==='restaurante'?STEEL:'#b8573a'); up.box(x,top+h-.05,z,.52,.1,.52,'#5b5148'); puff(up,x,top+h+.2,z); }
  if (u.cal>4) { const y = top+(flat?.2:.93), z = flat?.35:0; up.cyl(0,y,z,.5,.1,GOLD,12); emblem(up,t,y+.1,z); }
}
// El producto estrella, en grande y sobre el tejado
function emblem(g,t,y,z) {
  if (t==='cafeteria') { g.cyl(0,y,z,.78,.07,'#fff',14); g.cyl(0,y+.07,z,.32,.66,'#fff',14,.55); g.cyl(0,y+.71,z,.47,.03,'#6b3a1f',14); g.box(.68,y+.24,z,.3,.09,.12,'#fff'); g.box(.68,y+.52,z,.3,.09,.12,'#fff'); g.box(.8,y+.24,z,.09,.37,.12,'#fff'); }
  if (t==='panaderia') for (let i=-3;i<=3;i++) { const f = i/3; g.ball(f*.72,y+.36-Math.abs(f)*.06,z+f*f*.42,.34-Math.abs(f)*.17,i%2?'#e39a35':'#c97a1c',1.05); }
  if (t==='peluqueria') { g.box(0,y+.62,z,1.5,.26,.16,'#c23a86'); for (let i=0;i<9;i++) g.box(-.68+i*.17,y,z,.08,.64,.12,'#e25ca6'); }
  if (t==='restaurante') { g.cyl(0,y,z,.82,.08,'#eef2f4',16); for (let i=0;i<5;i++) { const a = i/5*1.5, b = (i+1)/5*1.5; g.cyl(0,y+.08+Math.sin(a)*.58,z,Math.cos(a)*.64,(Math.sin(b)-Math.sin(a))*.58,'#d3dbdf',14,Math.cos(b)*.64); } g.ball(0,y+.74,z,.1,GOLD); }
  if (t==='ropa') { g.box(0,y+.42,z,1.6,.1,.1,GOLD); for (const s of [-1,1]) for (let i=0;i<6;i++) g.box(s*(.1+i*.13),y+.46+(.42-i*.075),z,.15,.1,.1,GOLD); for (let i=0;i<7;i++) { const f = i/6*4.2; g.box(Math.sin(f)*.15,y+1.18-Math.cos(f)*.15,z,.09,.09,.09,'#8f989e'); } g.box(0,y+.9,z,.08,.14,.08,'#8f989e'); }
  if (t==='supermercado') { g.box(0,y+.42,z,1.25,.08,.75,'#c3ccd1'); for (const s of [-1,1]) { g.box(0,y+.5,z+s*.38,1.3,.42,.05,'#4d8f2f'); g.box(s*.62,y+.5,z,.05,.42,.75,'#4d8f2f'); for (const k of [-.45,.45]) g.ball(k,y+.12,z+s*.3,.12,'#22262c'); } g.box(-.85,y+.9,z,.4,.07,.75,'#d63d2e'); for (const [a,c] of [[-.35,'#e8b02c'],[0,'#d63d2e'],[.35,'#5f9a45']]) g.ball(a,y+.92,z,.24,c); }
  if (t==='gimnasio') { g.box(0,y+.42,z,1.7,.13,.13,'#d9dee0'); for (const s of [-1,1]) { g.box(s*.62,y+.08,z,.16,.82,.82,'#22262c'); g.box(s*.82,y+.2,z,.14,.58,.58,'#c9542b'); } }
  if (t==='bar') { g.cyl(0,y,z,.42,.06,'#eef6f8',14); g.cyl(0,y+.06,z,.05,.5,'#dfeef2',7); g.cyl(0,y+.56,z,.07,.52,'#a3324f',14,.62); g.cyl(0,y+1.08,z,.64,.04,'#f7d5de',14); g.ball(.34,y+1.2,z,.13,'#5f9a45'); g.box(.2,y+1.2,z,.5,.03,.03,'#c98a4a'); }
  if (t==='mecanico') for (let i=0;i<14;i++) { const f = i/14*Math.PI*2; g.box(Math.cos(f)*.56,y+.62+Math.sin(f)*.56,z,.28,.28,.36,'#22262c'); if (i%3===0) g.box(Math.cos(f)*.26,y+.6+Math.sin(f)*.26,z+.02,.14,.14,.2,'#d9dee0'); if (i===0) g.box(0,y+.5,z+.04,.26,.26,.24,GOLD); }
  if (t==='electronica') { g.box(0,y,z,.82,1.5,.14,'#22262c'); g.box(0,y+.12,z+.08,.7,1.2,.03,'#3aa0c9','lamp'); for (let i=0;i<6;i++) g.box(-.2+(i%3)*.2,y+.75-Math.floor(i/3)*.24,z+.11,.14,.14,.02,['#fff','#f2b51d','#e0352b','#9fe3a8','#c23a86','#fff'][i]); }
  if (t==='logistica') { g.box(0,y,z,1.05,.85,.9,'#c99559'); g.box(0,y+.01,z,.2,.86,.92,'#f0dcb0'); g.box(-.25,y+.5,z+.46,.34,.2,.02,'#fff'); g.box(.42,y+.85,z,.3,.05,.9,'#b98146'); g.box(-.42,y+.85,z,.3,.05,.9,'#b98146'); }
  if (t==='hotel') { g.cyl(0,y,z,.74,.1,'#6b4428',16); for (let i=0;i<4;i++) { const p = i/4*1.45, q = (i+1)/4*1.45; g.cyl(0,y+.12+Math.sin(p)*.6,z,Math.cos(p)*.6,(Math.sin(q)-Math.sin(p))*.6,GOLD,14,Math.cos(q)*.6); } g.cyl(0,y+.7,z,.07,.14,'#d9dee0',8); g.ball(0,y+.9,z,.1,'#d9dee0'); }
  if (t==='discoteca') { g.cyl(0,y,z,.4,.08,'#39304f',12); for (let i=0;i<12;i++) for (let j=0;j<2;j++) { const f = i/12*Math.PI*2, R = .66-j*.2; g.box(Math.cos(f)*R,y+.78+Math.sin(f)*R,z,j?.18:.32,j?.18:.32,.1,j?'#3d3552':'#17141f'); } g.box(0,y+.6,z,.36,.36,.12,'#e25ca6'); g.box(0,y+.73,z+.05,.1,.1,.06,'#fff'); }
  if (t==='lavanderia') for (const [x,h,r] of [[-.4,.3,.34],[.3,.42,.46],[-.12,.92,.3],[.42,1.08,.2],[-.45,.82,.15]]) g.ball(x,y+h,z,r,r>.32?'#a9dcf2':'#d6f0fb');
}
// Por dentro. a y z0: bordes útiles de la planta, como en furnish
function upgradesIn(g,t,w,d,b,a,z0) {
  const u = b.up, L = t==='lavanderia', P = t==='peluqueria', B = t==='panaderia', C = t==='cafeteria', R = t==='restaurante', M = t==='ropa', U = t==='supermercado', Y = ['gimnasio','mecanico','electronica','hotel'].includes(t), G = t==='gimnasio', N = ['bar','logistica','discoteca'].includes(t);
  // Almacén
  const [sx,sz,fx,fz] = L ? [a-.2,d/2-.5,a-.2,d/2-1.02] : C ? [a-.25,z0+.1,a-.8,z0+.1] : B ? [a-.2,z0+2.15,a-.2,z0+2.7] : P ? [a-.2,z0+1.45,-a+.1,-.1] : N||t==='mecanico' ? [a-.15,z0+.05,a-.15,z0+.6] : t==='hotel' ? [a-.12,.2,a-.12,-.35] : M||U||Y ? [a-.15,U?z0+.1:.15,a-.15,U?z0+.65:-.42] : [a-.1,z0+1.85,a-.1,z0+2.4], item = L?'#2f7fd1':P?'#c23a86':B?'#efe6d2':'#d98a1f';
  if (u.alm>0) { for (const k of [-.23,.23]) g.box(sx+k,.12,sz,.04,1.2,.44,'#7a5636'); for (let i=0;i<4;i++) { g.box(sx,.16+i*.37,sz,.48,.04,.44,'#a9673e'); if (i<3) for (let j=0;j<(u.alm>1?3:1);j++) g.box(sx-.14+j*.14,.2+i*.37,sz+.04,.11,.22,.26,j%2?'#fff':item); } }
  if (u.alm>3) { if (B) for (let i=0;i<5;i++) g.ball(fx+(i%2?.12:-.1),.28+Math.floor(i/2)*.24,fz+(i%2?.02:-.04),.2,'#efe6d2',.75); else if (L||P||M||Y) { g.box(fx,.12,fz,.46,1.25,.44,P?'#f7e3ee':'#dbe9f5'); g.box(fx,.12,fz+.225,.03,1.2,.02,'#7b7f86'); } else { g.box(fx,.12,fz,.5,1.35,.46,STEEL); g.box(fx,.3,fz+.235,.38,1.05,.02,'#8fd3ea'); g.box(fx+.255,.3,fz,.02,1.05,.34,'#8fd3ea'); } }
  // Ambiente
  if (u.amb>1) { if (P) { g.box(-a+.12,.12,d/2-1.05,.5,.3,1.1,'#8f6bd0'); g.box(-a-.1,.42,d/2-1.05,.12,.3,1.1,'#7a55bd'); } else if (!L&&!U) g.box(0,.125,B?d/2-.62:d/2-1.15,B?1.9:w-1,.02,B?.8:1.7,B?'#c9483a':C?'#3f8f86':'#8f2f3a'); }
  if (u.amb>3) { const n = Math.floor(w/1.5); for (let i=0;i<n;i++) { const x = -w/2+(i+.5)*w/n; g.box(x,1.12,-d/2+.16,.5,.42,.04,GOLD); g.box(x,1.16,-d/2+.18,.42,.34,.03,['#3f7fb5','#e8926a','#5f9a45','#c23a86'][i%4]); } for (const [x,z] of [[a+.02,d/2-.42],[-a-.02,.15]]) { if (L&&x>0) continue; g.cyl(x,.12,z,.13,.04,'#39424d',8); g.cyl(x,.12,z,.025,1.05,'#39424d',5); g.cyl(x,1.1,z,.2,.24,'#fff',9,.11,'lamp'); } }
  // Capacidad y calidad, cosa de cada negocio
  if (L) { const m = Math.min(Math.floor((w-.5)/.62),Sim.machines(S,b)), k = u.cap>4?m:u.cap>2?Math.ceil(m/2):0; for (let i=0;i<k;i++) { const x = -a+.3+i*.62; g.box(x,.86,z0+.06,.54,.62,.48,'#dfe7ea'); g.cyl(x,1.08,z0+.31,.16,.03,'#f0a85a',10); g.box(x,1.36,z0+.31,.4,.05,.02,'#e9774c'); }
    if (u.cal>1) for (let i=0;i<m;i++) g.box(-a+.3+i*.62,.7,z0+.4,.3,.1,.03,'#7dffb0','lamp'); if (u.cal>2) { g.box(.25,.55,-.15,.95,.05,.3,'#f3e7d3'); for (const k of [-.3,.3]) g.box(.25+k,.12,-.15,.05,.43,.22,'#888'); g.box(.5,.6,-.15,.2,.13,.14,'#e0352b'); g.box(.0,.6,-.15,.36,.05,.26,'#8fc3e8'); } }
  if (C) { const e = -a+w*.5; if (u.cap>2) { g.box(-a+1.28,.86,z0+.72,.42,.42,.34,'#c0c7cc'); g.box(-a+1.28,1.28,z0+.72,.46,.05,.4,'#d9572f'); } if (u.cap>4) for (let i=0,n=Math.floor(w*.5/.5);i<n;i++) { g.cyl(-a+.3+i*.5,.12,z0+1.2,.04,.36,'#666',5); g.cyl(-a+.3+i*.5,.48,z0+1.2,.15,.07,'#d9572f',9); }
    if (u.cal>1) { const x = e-.27; for (let k=0;k<2;k++) for (let i=0;i<3;i++) g.cyl(x-.15+i*.15,.88+k*.22,z0+.82,.065,.1,CAKE[(i+k)%4],8); g.box(x,1.06,z0+.75,.52,.03,.34,'#fff'); g.box(x,1.28,z0+.75,.52,.03,.34,'#fff'); g.box(x,.86,z0+.6,.52,.44,.03,'#a9673e'); } if (u.cal>2) for (const [x,z] of [[e+.22,z0+.72],[e+.2,z0+1.12]]) { g.ball(x,.33,z,.21,'#b08a5b',1.15); g.cyl(x,.52,z,.12,.06,'#4a2a17',7); } }
  if (B) { if (u.cap>0) { const x = -a+.12, z = z0+1.95; for (const k of [-.2,.2]) g.box(x+k,.12,z,.04,1.15,.4,STEEL); for (let i=0;i<4;i++) { g.box(x,.28+i*.29,z,.44,.03,.4,STEEL); g.box(x,.31+i*.29,z,.36,.1,.3,i%2?'#e39a35':'#c97a1c'); } }
    if (u.cal>1) for (let i=0,n=Math.floor(w*1.6);i<n;i++) g.ball(-w*.32+i*.4+.18,.82,z0+1.42,.08,['#c97a1c','#f3a6b8','#6b3a1f'][i%3],.8); if (u.cal>2) for (let i=0,n=w>5?4:3;i<n;i++) { const x = -w*.25+i*w*.5/(n-1); g.cyl(x,.98,z0+1.2,.19,.03,'#fff',10); g.cyl(x,1.01,z0+1.2,.15,.17,CAKE[i%4],10); g.ball(x,1.21,z0+1.2,.045,'#d63d2e'); } }
  if (P) { const m = Math.min(Math.floor((w-.6)/1),3+u.cap); for (let i=0;i<m;i++) { const x = -a+.5+i*.95; if (u.cap>0&&i%2===0) { g.cyl(x-.34,.12,z0+.95,.03,1.2,'#888',5); g.box(x-.2,1.26,z0+.95,.3,.04,.05,'#888'); g.cyl(x-.05,1.12,z0+.95,.2,.24,'#8fd8cf',10,.1); } if (u.cap>2) for (const k of [-.33,.33]) for (let j=0;j<3;j++) g.ball(x+k,.85+j*.25,z0-.08,.05,'#fff',1,'lamp'); }
    if (u.cap>4) for (const x of w>5?[-1,0]:[-.35]) { g.box(x,.12,.25,.46,.5,.36,'#fff'); g.cyl(x,.62,.25,.19,.05,'#8fd3ea',10); g.box(x,.12,.68,.4,.34,.4,'#8f6bd0'); }
    if (u.cal>1) for (let i=0;i<6;i++) g.cyl(a-.42+(i%2)*.2,.74,d/2-1.75+Math.floor(i/2)*.32,.055,.2,['#e0352b','#52a7a0','#ffc52e','#7a5cc0'][i%4],7); if (u.cal>2) { const x = a-.95, z = -.15; for (const k of [-.15,.15]) g.box(x+k,.12,z,.03,.6,.3,'#666'); for (let i=0;i<3;i++) { g.box(x,.24+i*.22,z,.32,.03,.3,'#444'); for (let j=0;j<2;j++) g.box(x-.07+j*.14,.27+i*.22,z,.1,.09,.2,['#e0352b','#7a5cc0','#ea8c4a','#2f7fd1','#e25ca6','#ffc52e'][i*2+j]); } } }
  if (M) { if (u.cal>1) for (const x of [-w/2+.55,w/2-.55]) { g.cyl(x,.12,d/2-.42,.13,.05,'#39424d',8); g.cyl(x,.17,d/2-.42,.05,.3,'#d9c6a8',6); g.cyl(x,.45,d/2-.42,.19,.42,x<0?'#d63d2e':'#2f7fd1',8,.14); g.ball(x,1.02,d/2-.42,.11,'#e8d5b7'); } if (u.cal>2) { g.box(-.6,.12,.75,.95,.42,.6,'#fff'); for (let i=0;i<4;i++) g.box(-.95+i*.24,.54,.75,.17,.16,.24,['#8a4b2a','#c23a86','#e8b02c','#17606b'][i]); } }
  if (U) { if (u.cal>1) { g.box(-a+.2,.12,d/2-2.1,.6,.4,.9,'#8a5a33'); for (let i=0;i<9;i++) g.ball(-a+.05+(i%3)*.16,.58,d/2-2.4+Math.floor(i/3)*.28,.1,['#d63d2e','#f07f1b','#5f9a45'][Math.floor(i/3)]); } if (u.cal>2) { g.box(0,.12,-.1,1.4,.5,.6,'#fff'); g.box(0,.62,-.1,1.3,.04,.5,'#bfe6f2'); } }
  if (G) { if (u.cap>2) for (let i=0;i<2;i++) { const x = -a+.5+i*.8; g.box(x,.12,d/2-1.15,.12,.45,.7,'#c9542b'); g.box(x,.57,d/2-.98,.2,.06,.24,'#22262c'); g.cyl(x,.2,d/2-1.45,.02,.02,'#333'); g.box(x,.75,d/2-1.42,.36,.05,.05,'#22262c'); } if (u.cap>4) { for (const p of [-.5,.5]) for (const q of [-.35,.35]) g.box(p,.12,-.2+q,.06,1.3,.06,'#d63d2e'); g.box(0,1.38,-.2,1.06,.06,.76,'#d63d2e'); g.box(0,.85,-.2,1.4,.05,.05,'#d9dee0'); }
    if (u.cal>1) for (let i=0;i<3;i++) g.box(a-1.7+i*.05,.125,.4+i*.42,.95,.03,.34,['#52a7a0','#e8b02c','#c23a86'][i]); if (u.cal>2) { g.cyl(a-.35,1.15,-.9,.02,.3,'#333',5); g.cyl(a-.35,.45,-.9,.17,.72,'#b9261b',9); } }
  if (t==='bar') { if (u.cap>4) { g.box(a-.45,.12,-.35,.4,.72,1.1,'#5a2f22'); g.box(a-.45,.84,-.35,.48,.06,1.2,'#c98a4a'); } if (u.cal>1) for (let i=0;i<Math.floor(w*.64/.5);i++) g.box(-a+.35+i*.5,1.36,z0+.02,.4,.04,.1,'#ffd27a','lamp'); if (u.cal>2) { g.box(.35,.42,-.05,1.15,.12,.62,'#5a2f22'); g.box(.35,.54,-.05,1.02,.02,.5,'#2f8f5a'); for (const p of [-.48,.48]) for (const q of [-.22,.22]) g.box(.35+p,.12,-.05+q,.08,.3,.08,'#5a2f22'); for (let i=0;i<4;i++) g.ball(.1+i*.15,.59,-.05+(i%2)*.12,.04,CAKE[i]); } }
  if (t==='mecanico') { if (u.cap>2) { g.box(-a+.15,.12,.35,.4,.6,1,'#b9261b'); for (let i=0;i<3;i++) g.box(-a+.36,.22+i*.18,.35,.02,.04,.8,'#eee'); } if (u.cal>1) { g.box(.35,.12,.45,.3,.72,.3,'#39424d'); g.box(.35,.84,.45,.38,.26,.05,'#7dffb0','lamp'); } if (u.cal>2) { for (const k of [-.18,.18]) g.box(-.45+k,.12,.6,.06,.4,.4,'#e0672b'); g.box(-.45,.46,.6,.46,.34,.36,'#8f989e'); g.cyl(-.45,.8,.6,.1,.12,'#39424d',8); } }
  if (t==='electronica') { if (u.cal>1) { g.box(-a+.2,.12,d/2-1.2,.45,.6,1,'#b9773a'); g.box(-a+.2,.74,d/2-1.2,.24,.04,.3,'#22262c'); g.cyl(-a+.1,.72,d/2-.85,.03,.4,'#e8b02c',5); g.ball(-a+.2,1.1,d/2-.95,.08,'#ffe9b0',1,'lamp'); } if (u.cal>2) for (let i=0;i<3;i++) g.box(-a-.06,.5,z0+.5+i*.62,.04,.44,.54,['#e08a3a','#7a5cc0','#3aa0c9'][i],'lamp'); }
  if (t==='logistica') { if (u.cap>2) { const x = -.2, z = .55; g.box(x,.2,z,.5,.34,.72,'#f2b51d'); g.box(x,.54,z+.12,.42,.42,.05,'#39424d'); g.box(x,.94,z,.46,.05,.6,'#39424d'); for (const p of [-.12,.12]) g.box(x+p,.16,z-.62,.07,.04,.55,'#8f989e'); g.box(x,.16,z-.38,.4,1,.05,'#39424d'); for (const p of [-.24,.24]) for (const q of [-.24,.24]) g.ball(x+p,.2,z+q,.1,'#22262c'); } if (u.cap>4) { g.box(-a+.9,.5,.2,1.6,.08,.42,'#39424d'); for (let i=0;i<3;i++) g.box(-a+.4+i*.5,.58,.2,.26,.2,.26,'#c99559'); for (const p of [-.7,.7]) g.box(-a+.9+p,.12,.2,.07,.38,.36,'#8f989e'); }
    if (u.cal>1) for (let i=0;i<2;i++) g.box(a-.5+i*.3,1.08,d/2-1.02,.26,.2,.04,'#7dffb0','lamp'); if (u.cal>2) { g.box(a-.35,.12,-.2,.6,1.2,.8,'#dff1f6'); g.box(a-.66,.2,-.2,.02,1,.5,'#8fd3ea'); } }
  if (t==='discoteca') { if (u.cap>2) { g.box(-a+.55,.12,d/2-1.1,.8,.3,.8,'#39304f'); g.cyl(-a+.55,.42,d/2-1.1,.03,1.05,'#d9dee0',6); } if (u.cal>1) for (let i=0;i<Math.floor(w/.9);i++) { const x = -w/2+.6+i*.9; g.box(x,1.34,-d/2+.25,.16,.16,.16,'#17141f'); g.ball(x,1.3,-d/2+.36,.08,['#e0352b','#3fbf8a','#f2b51d','#7fd4f0'][i%4],1,'lamp'); } if (u.cal>2) { g.cyl(.0,1.42,.2,.02,.2,'#888',5); g.ball(0,1.25,.2,.24,'#dfe7ea'); for (let i=0;i<6;i++) g.ball(Math.cos(i)*.22,1.25+Math.sin(i*2)*.12,.2+Math.sin(i)*.22,.04,'#fff',1,'lamp'); } }
  if (R) { const n = Math.floor(w/1.3); if (u.cap>0) for (let i=0;i<n;i++) { g.box(-a+.7+i*1.25,.79,z0+.27,.44,.05,.04,'#ff7a2e','lamp'); g.cyl(-a+1.12+i*1.25,.8,z0,.15,.16,'#d9572f',9); } if (u.cap>2) { g.box(0,1.28,z0,w-1.1,.24,.56,STEEL); g.box(0,1.24,z0+.02,w-1.5,.04,.4,'#fff','lamp'); }
    if (u.cap>4) { const x = -a+.12, z = z0+1.95; g.box(x,.12,z,.72,.5,.76,'#a9502f'); g.cyl(x,.62,z,.38,.42,'#c96a42',10,.2); g.box(x+.365,.3,z,.02,.26,.36,'#ff9b3d','lamp'); }
    if (u.cal>1) for (let i=0;i<6;i++) { const x = -w/2+1.05+i*.16; g.cyl(x,.74,z0+1.05,.05,.2,i%3===2?'#d8c56a':'#6b1f33',6); g.cyl(x,.94,z0+1.05,.022,.1,i%3===2?'#d8c56a':'#6b1f33',5); } if (u.cal>2) { const x = w/2-1.45; g.box(x,.74,z0+1.05,.9,.14,.36,'#8fc3d3'); g.box(x,.88,z0+1.05,.84,.04,.3,'#f4fbff'); for (let i=0;i<4;i++) { g.ball(x-.3+i*.2,.95,z0+1.05,.075,i%2?'#ea8c6a':'#9fb3bd',.6); g.box(x-.3+i*.2,.92,z0+.94,.05,.04,.09,i%2?'#ea8c6a':'#9fb3bd'); } } }
}

// ---------- Un local ----------
function makeLot(l) {
  const o = S.lots[l.id], b = Sim.at(S,l.id), r = rnd(l.id.charCodeAt(0)*131+l.id.charCodeAt(1)*977), grp = new T3.Group(), {w,d} = l;
  grp.position.set(l.x,0,l.z); if (l.f==='E') grp.rotation.y = Math.PI/2;
  const g = new Build(), up = new Build(), w0 = WALLS0[Math.floor(r()*WALLS0.length)], wall = o.ruin ? '#9f968a' : FX.casas ? WALLS2[(l.id.charCodeAt(0)*5+l.id.charCodeAt(1)*7)%12] : w0, H1 = 1.55, building = b&&b.work&&b.work.kind==='reforma', type = b ? b.type : o.npc ? o.npc.type : null, T = type&&TYPES[type];
  if (l.home) {
    const fl = l.zone==='paseo' ? 3 : 2; g.box(0,.1,0,w,fl*1.25,d,wall); for (let k=0;k<fl;k++) { for (const x of [-.85,.85]) { if (k===0&&x>0) { g.box(x,.1,d/2,.62,.95,.06,'#7a4a2c'); continue; } g.box(x,.55+k*1.25,d/2,.6,.65,.05,'#fff',r()<.6?'glassA':'glassB'); g.box(x,.45+k*1.25,d/2+.06,.75,.1,.2,'#fff'); g.box(x-.26,.55+k*1.25,d/2+.12,.14,.14,.12,'#e0567a'); g.box(x+.2,.55+k*1.25,d/2+.12,.14,.14,.12,'#5f9a45'); } g.box(w/2,.6+k*1.25,-.2,.05,.62,.6,'#fff',r()<.5?'glassA':'glassB'); }
    g.roof(0,fl*1.25+.1,0,w+.45,1.1,d+.45,o.own==='buy'?'#2f6f78':ROOF); g.cyl(w*.28,fl*1.25+.5,-.3,.14,.9,'#e8dcc8',6); grp.add(g.mesh()); const e = {id:l.id, grp, up:null, st:[], seat:[], lift:0}; return finish(l,e);
  }
  const floor = T ? {lavanderia:'#cfe3ee',cafeteria:'#d8a873',panaderia:'#eed7ae',peluqueria:'#f1dde6',restaurante:'#b9764a',ropa:'#e3d3bd',supermercado:'#e9ece6',gimnasio:'#59616b',bar:'#7a4a35',mecanico:'#8d9297',electronica:'#dfe6ea',logistica:'#a9aeb0',hotel:'#c8a27c',discoteca:'#2c2440'}[type] : '#b8ada0';
  g.box(0,.1,0,w,.03,d,floor); g.box(0,.1,-d/2+.07,w,H1,.14,wall); g.box(-w/2+.07,.1,0,.14,l.f==='E'?.45:H1,d,wall); g.box(w/2-.07,.1,0,.14,l.f==='S'?.45:H1,d,wall);
  // Fachada: escaparate bajo, hueco de puerta en el centro
  const pier = .22, ww = w/2-.55-pier; for (const s of [-1,1]) { g.box(s*(w/2-pier/2),.1,d/2-.07,pier,H1,.14,wall); g.box(s*.5,.1,d/2-.07,.1,H1,.12,'#fff'); g.box(s*(.55+ww/2),.1,d/2-.07,ww,.3,.12,T?T.col:'#8b8378'); if (!o.ruin) g.box(s*(.55+ww/2),.4,d/2-.07,ww,.08,.14,'#fff'); }
  let st = [], seat = [];
  if (building || o.ruin) { for (let i=0;i<5;i++) g.box(-w/2+.7+r()*(w-1.4),.12,-d/2+.6+r()*(d-1.6),.5+r()*.4,.2+r()*.35,.4,['#b98d5a','#9a9a92','#c9603f'][i%3],'base',r()*2); }
  else if (T) ({st,seat} = furnish(g,type,w,d,b));
  // Lo de arriba se levanta para ver el interior
  const floors = {S:1,M:1,L:1}[l.size] + (r()<.45&&l.zone!=='barrio'?1:0) + (o.exp&&l.exp==='planta'?1:0);
  up.box(0,H1+.1,0,w,.56,d,wall); up.box(0,H1+.66,0,w+.06,.12,d+.06,'#f4ead8'); up.box(l.f==='S'?w/2-.07:-w/2+.07,.55,0,.14,H1-.45,d,wall);
  g.sk.push([0,0,w,d]); if (!FX.luz) g.sk = []; if (T&&!building) up.slope(0,H1-.32,d/2+.02,w-.3,.75,.36,o.npc&&o.npc.riv?RIVALS[o.npc.riv].col:b&&b.brand&&S.brand?S.brand.col:T.col,'#fff8ea',Math.round(w*1.6));
  for (let k=0;k<floors;k++) { const y = H1+.76+k*1.2; up.box(0,y,0,w-.1,1.2,d-.1,wall); const nx = Math.max(2,Math.floor(w/1.25)); for (let i=0;i<nx;i++) { const x = -w/2+(i+.5)*w/nx; if (o.ruin) up.box(x,y+.28,d/2-.04,.55,.7,.04,'#5c5650'); else { up.box(x,y+.28,d/2-.05,.52,.7,.05,'#fff',r()<.5?'glassA':'glassB'); up.box(x-.36,y+.28,d/2-.03,.16,.7,.05,'#4d7f73'); up.box(x+.36,y+.28,d/2-.03,.16,.7,.05,'#4d7f73'); up.box(x,y+.17,d/2+.03,.8,.09,.22,'#fbf6ec'); } }
    for (const z of [-d*.22,d*.22]) if (!o.ruin) up.box(w/2-.05,y+.28,z,.05,.7,.5,'#fff',r()<.5?'glassA':'glassB'); }
  const top = H1+.76+floors*1.2, flat = l.size==='L'||r()<.3; if (flat) { up.box(0,top,0,w,.2,d,'#efe4cf'); if (!b||b.up.cap<2) up.box(-w*.2,top+.2,-.3,.9,.5,.9,'#b7bec0'); if (l.size==='L') up.box(w*.22,top+.2,0,1.6,.35,1.2,'#7fa9b8'); } else up.roof(0,top,0,w+.35,.95,d+.35,o.ruin?'#8a6a5c':FX.casas?ROOFS[(l.id.charCodeAt(1)*3+l.id.charCodeAt(0))%6]:ROOF); if (FX.casas&&!o.ruin) { const q = rnd(l.id.charCodeAt(0)*77+l.id.charCodeAt(1)); if (floors) facade(up,0,H1+.76,0,w-.1,d-.1,floors,q,wall,{base:0}); if (flat) rooftop(up,0,top+.2,0,w,d,q,b&&(b.up.cap>1||b.up.cal>4)); for (const s of [-1,1]) { up.box(s*(w/2-.28),H1+.2,d/2+.12,.05,.05,.26,'#39424d'); up.ball(s*(w/2-.28),H1+.1,d/2+.26,.1,'#fff',1,'lamp'); } }
  if (o.exp&&l.exp==='terraza') for (let i=0;i<Math.floor(w/1.7);i++) { const x = -w/2+.8+i*1.7; if (Math.abs(x)<.4) continue; g.cyl(x,.1,d/2+.75,.24,.42,'#fff',8); g.cyl(x,.5,d/2+.75,.03,.9,'#666',5); g.cyl(x,1.3,d/2+.75,.62,.25,T?T.col:'#ffc52e',8,.05); }
  if (o.exp&&l.exp==='anexo') { up.box(w*.25,top,-d*.1,w*.4,.8,d*.4,'#d8e2e2'); }
  if (b&&!building) upgradesOut(g,up,l,b,H1,top,flat,Math.max(2,Math.floor(w/1.25)));
  const am = up.mesh(), gl = [...(g.glow||[]),...(up.glow||[])]; grp.add(g.mesh(),am);
  if (building || o.work || (b&&b.work)) { const s = new Build(), hh = building ? top : H1+.4; for (const x of [-w/2-.05,0,w/2+.05]) s.box(x,.1,d/2+.42,.07,hh,.07,'#e5a823'); for (let y=.9;y<hh;y+=1) { s.box(0,y,d/2+.42,w+.2,.06,.34,'#c58e4d'); } s.box(w/2+.2,.1,d/2+.3,.35,.55,.35,'#f07f1b'); grp.add(s.mesh()); }
  const rv = !b&&o.npc&&o.npc.riv ? RIVALS[o.npc.riv] : null, br = b&&b.brand ? S.brand : null, t = building ? 'EN OBRAS' : br ? br.n.toUpperCase() : b&&b.label ? b.label.toUpperCase() : rv ? rv.n.toUpperCase() : T ? T.s.toUpperCase() : o.ruin ? null : o.tenant ? o.tenant.n.toUpperCase() : o.own ? 'TU LOCAL' : 'DISPONIBLE';
  if (t) { const m = sign(t, building?'#e08a1c':rv?rv.col:br?br.col:T?T.col:o.own?'#17606b':'#7b7f86', Math.min(w-.4,4.4)); m.position.set(0,H1+.4,d/2+.05); am.add(m); }
  return finish(l,{id:l.id, grp, up:am, st, seat, lift:0, glow:gl, top:top+1.2});
}
function finish(l,e) { const p = new T3.Mesh(new T3.BoxGeometry(l.w,l.home?4:3.4,l.d+.6),mat.none); p.position.y = 1.7; p.userData.lot = l.id; e.grp.add(p); e.hit = p; scene.add(e.grp); return e; }
const upKey = b => [b.up.cap,b.up.cal,b.up.alm,b.up.amb].join('')+(b.ext?'v':'');
const signature = l => { const o = S.lots[l.id], b = Sim.at(S,l.id); return [o.own,o.ruin,o.exp,!!o.work,o.tenant&&o.tenant.n,o.npc&&o.npc.type+(o.npc.riv||''),b&&[b.type,b.label||'',b.brand&&S.brand?S.brand.n+S.brand.col:'',b.work&&b.work.kind,upKey(b),b.broken].join()].join('|'); };

// El foodtruck de quien empieza en la finca. Cada mejora se ve, como dice LOOK
function makeTruck() {
  const g = new Build(), b = S.biz.find(b => b.type==='perritos'), u = b ? b.up : {cap:0,cal:0,alm:0,amb:0}, C1 = '#e0672b', C2 = u.amb>4?'#5d8a3c':'#fff3d6', aw = u.amb>4 ? 1.25 : .85, Z = .62;
  g.box(-.25,.42,0,2.9,1.75,1.3,C2); g.box(-.25,.42,0,2.94,.55,1.34,C1); if (u.amb>4) g.box(-.25,1.6,0,2.94,.16,1.34,'#ffc52e'); g.box(-.25,2.17,0,2.8,.1,1.2,'#d8d2c4');
  g.box(1.5,.42,0,.75,.75,1.24,C1); g.box(1.4,1.17,0,.55,.72,1.18,C2); g.box(1.69,1.22,0,.05,.58,1,'#8fd3ea','glassA'); g.box(1.4,1.25,.6,.4,.5,.03,'#8fd3ea','glassA'); for (const k of [-.42,.42]) g.box(1.89,.66,k,.04,.16,.2,'#ffe9a8','lamp'); g.box(1.9,.42,0,.06,.16,1.2,'#aab0b5');
  for (const x of [-1.15,1.25]) for (const z of [-.6,.6]) if (FX.gente) g.wheel(x,.41,z,.31,.17); else { g.box(x,.1,z,.62,.62,.16,'#24272b'); g.box(x,.28,z+(z>0?.09:-.09),.26,.26,.03,'#cfd6d8'); }
  // Ventana, mostrador y toldo
  g.box(-.45,1.12,Z+.05,1.7,.78,.05,'#3b2f2a'); g.box(-.45,1.05,Z+.24,1.85,.07,.42,'#b9773a'); g.box(-.75,1.25,Z+.02,.55,.35,.1,'#ffe9a8','lamp');
  if (FX.gente) g.slope(-.45,1.94,Z,2.04,aw,.2,C1,'#fff',8); else for (let i=0;i<6;i++) g.box(-1.3+i*.34,1.98,Z+aw/2,.34,.06,aw,i%2?'#fff':C1); for (const x of [-1.42,.5]) g.box(x,1.96,Z+aw,.05,.05,.05,'#888');
  // Cocina
  if (u.cap>0) { g.box(.15,1.12,Z+.2,.3,.22,.28,STEEL); g.box(.15,1.33,Z+.2,.24,.05,.22,'#f6d04d'); } if (u.cap>1) { g.box(-.65,1.12,Z+.2,.72,.1,.34,'#6b6f76'); for (let i=0;i<3;i++) g.box(-.88+i*.23,1.22,Z+.2,.16,.05,.22,'#f2c14b'); }
  if (u.cap>2) { g.box(-1.74,1.12,0,.05,.7,.8,'#3b2f2a'); g.box(-1.88,1.05,0,.34,.07,.95,'#b9773a'); } if (u.cap>3) { g.cyl(-1.2,2.27,-.3,.12,.62,STEEL,8); g.cyl(-1.2,2.89,-.3,.17,.08,'#888',8); puff(g,-1.2,3.1,-.3); }
  if (u.cap>4) { g.box(-3.3,.42,0,1.7,1.35,1.2,C2); g.box(-3.3,.42,0,1.74,.45,1.24,C1); g.box(-3.3,1.77,0,1.8,.08,1.3,C1); g.box(-3.3,1.05,Z,1,.6,.05,'#3b2f2a'); g.box(-2.2,.5,0,.7,.08,.1,'#666'); for (const z of [-.55,.55]) FX.gente ? g.wheel(-3.3,.35,z,.25,.15) : g.box(-3.3,.1,z,.5,.5,.14,'#24272b'); }
  // Segunda ventanilla, en el remolque: mostrador, toldo y luz propios
  if (b&&b.ext) { g.box(-3.3,1.02,Z+.03,1.4,.72,.05,'#3b2f2a'); g.box(-3.3,.97,Z+.22,1.5,.07,.42,'#b9773a'); g.box(-3.55,1.2,Z+.02,.5,.32,.1,'#ffe9a8','lamp'); if (FX.gente) g.slope(-3.3,1.74,Z,1.7,aw*.9,.18,C1,'#fff',7); else for (let i=0;i<5;i++) g.box(-3.98+i*.34,1.78,Z+aw*.45,.34,.06,aw*.9,i%2?'#fff':C1); for (const x of [-4.08,-2.52]) g.box(x,1.76,Z+aw*.9,.05,.05,.05,'#888'); g.box(-2.95,1.04,Z+.22,.26,.2,.24,STEEL); for (let i=0;i<3;i++) g.box(-3.75+i*.2,1.04,Z+.28,.14,.07,.2,'#f2c14b'); }
  // Recetas
  if (u.cal>0) for (let i=0;i<3;i++) { g.cyl(-1.22+i*.12,1.12,Z+.36,.045,.17,['#d63d2e','#ffc52e','#f4f1ea'][i],7); g.cyl(-1.22+i*.12,1.29,Z+.36,.03,.06,'#fff',6,.01); } if (u.cal>1) board(g,.95,1.5);
  if (u.cal>2) for (let k=0;k<2;k++) { g.cyl(-1.75+k*.5,.1,1.3,.24,.26,'#b9773a',9,.28); for (let i=0;i<4;i++) g.ball(-1.83+k*.5+(i%2)*.17,.42,1.22+(i>>1)*.17,.1,k?['#5fae45','#d8412f'][i%2]:'#f6ecd6'); }
  if (u.cal>3) { g.box(.75,1.4,Z+.05,.36,.36,.04,GOLD); g.box(.75,1.45,Z+.07,.24,.26,.03,'#17606b'); g.box(.75,1.52,Z+.09,.1,.12,.03,GOLD); }
  if (u.cal>4) { g.cyl(-.5,2.32,0,.78,.1,'#fff',14); g.cyl(-.9,2.32,.25,.42,.1,'#fff',10); g.ball(-.45,2.46,0,.34,'#ffc52e',.75); }
  // Neveras y depósito
  if (u.alm>0) { g.box(.55,.1,1.1,.5,.4,.4,'#2f7fd1'); g.box(.55,.5,1.1,.54,.08,.44,'#fff'); } if (u.alm>1) { g.box(.55,.58,1.1,.46,.34,.38,'#52a7a0'); g.box(.55,.92,1.1,.5,.07,.42,'#fff'); }
  if (u.alm>2) for (let k=0;k<2;k++) { g.box(1.25,.1+k*.28,1.2,.5,.24,.38,'#b98d5c'); for (let i=0;i<3;i++) g.ball(1.1+i*.15,.36+k*.28,1.2,.09,k?'#5fae45':'#d8412f'); }
  if (u.alm>3) { g.box(1.95,.1,1.15,.55,1.3,.5,'#eef2f4'); g.box(1.95,.25,1.41,.43,1,.02,'#8fd3ea'); for (let i=0;i<3;i++) g.box(1.95,.36+i*.31,1.43,.35,.14,.02,['#d63d2e','#ffc52e','#2e7d4f'][i]); } if (u.alm>4) { g.box(.55,2.27,0,.9,.4,.8,'#cfd6d8'); g.cyl(.55,2.67,0,.12,.08,'#2f7fd1',8); }
  if (u.amb>0) { pot(g,-1.6,1.75,1.1); pot(g,.35,1.85,1.1); } if (u.amb>1) for (let i=0;i<9;i++) g.box(-1.4+i*.24,1.84,Z+aw+.02,.15,.18,.03,['#ffc52e','#2f7fd1','#5f9a45','#e0567a'][i%4]);
  if (u.amb>2) { g.cyl(-.9,.1,2.1,.2,.04,'#39424d',8); g.cyl(-.9,.1,2.1,.04,.75,'#39424d',5); g.cyl(-.9,.85,2.1,.32,.05,'#fff3d6',11); g.box(-.95,.9,2.1,.2,.07,.12,'#e8b366'); g.cyl(-.77,.9,2.02,.04,.14,'#2f7fd1',7); } if (u.amb>3) for (let i=0;i<10;i++) g.ball(-1.42+i*.22,1.93,Z+aw+.06,.06,'#fff',1,'lamp');
  const m = g.mesh(), p = new T3.Mesh(new T3.BoxGeometry(4,2.8,2),mat.none), br = b&&b.brand&&S.brand, t = sign((br?br.n:b&&b.label||'FOODTRUCK').toUpperCase(),br?br.col:'#17606b',2.1); t.position.set(-.3,2.42,.72); m.add(t); p.position.y = 1.4; p.userData.lot = 'cart'; m.add(p); m.userData.hit = p; scene.add(m); return m;
}
// Garaje de las furgonetas
function makeDepot() {
  const g = new Build(), f = S.fleet, n = f?f.n:0; g.box(0,.05,0,9,.05,7,'#b3aea2'); g.box(-1.6,.1,-1.6,5,2.2,3,'#dfe5e8'); g.box(-1.6,2.3,-1.6,5.3,.18,3.3,'#3b6ea5'); for (const x of [-3,-1.2]) { g.box(x,.1,-.08,1.4,1.6,.05,'#8b98a3'); for (let i=0;i<4;i++) g.box(x,.35+i*.36,-.05,1.4,.05,.03,'#6f7b85'); } g.box(.35,.1,-.08,.6,1.2,.05,'#17606b'); g.box(.35,1.5,-.08,.6,.5,.04,'#fff','glassA');
  for (let i=0;i<n;i++) { const x = -3.8+(i%5)*1.65, z = i<5?2:-1.4, X = i<5?x:2.4+(i-5)*1.1; g.box(X,.22,z-.1,.85,.85,1.35,'#f6f1e4'); g.box(X,.22,z-.1,.88,.26,1.38,'#3b6ea5'); g.box(X,.22,z+.78,.82,.5,.45,'#f6f1e4'); g.box(X,.62,z+.62,.76,.36,.3,'#8fd3ea','glassA'); for (const q of [-.4,.4]) for (const k of [-.55,.65]) g.box(X+q,.08,z+k,.12,.32,.32,'#24272b'); }
  if (!f) { g.box(3,.1,2.6,.08,1.2,.08,'#8a6038'); g.box(4,.1,2.6,.08,1.2,.08,'#8a6038'); }
  const m = g.mesh(), t = sign(f?'TRANSPORTES':'SE VENDE',f?'#3b6ea5':'#c0392b',f?3:2); t.position.set(f?-1.6:3.5,f?2.75:1.3,f?.1:2.7); m.add(t); m.position.set(DEPOT.x,0,DEPOT.z); const p = new T3.Mesh(new T3.BoxGeometry(9,2.6,7),mat.none); p.position.y = 1.3; p.userData.lot = 'fleet'; m.add(p); m.userData.hit = p; return m;
}
function makeCart() {
  if (S.start==='granja') return makeTruck();
  const g = new Build(), b = S.biz.find(b => b.type==='perritos'), u = b ? b.up : {cap:0,cal:0,alm:0,amb:0}, wide = u.cap>4 ? .28 : 0, R = u.amb>4 ? 1.85 : 1.35, hat = u.amb>4 ? .2 : 0;
  g.box(0,.32,0,1.7,.7,.85,'#e0352b'); g.box(0,.32,.44,1.7,.2,.02,'#ffc52e'); g.box(0,1.02,wide/2,1.85+wide,.07,1+wide,'#fff3d6'); if (wide) g.box(0,.9,.56,1.9,.12,.16,'#ffc52e');
  g.cyl(-.5,1.09,0,.2,.12,'#aab0b5',8); g.box(.35,1.09,0,u.cap?.9:.7,.1,.45,'#6b6f76'); for (let i=0,n=u.cap?6:4;i<n;i++) g.box((u.cap?0:.12)+i*(u.cap?.14:.16),1.18,0,.09,.09,.38,'#c4562e');
  for (const x of [-.55,.55]) { g.cyl(x,.1,.5,.26,.02,'#333',10); g.box(x,.12,.45,.5,.5,.07,'#3b3f46'); }
  // Sombrilla
  g.cyl(0,1.05,0,.045,1.35+hat,'#ddd',6); for (let i=0;i<8;i++) { const a = i/8*6.283, b = (i+1)/8*6.283, c = new T3.Color(i%2?'#fff':'#e0352b'); g.tri('base',[0,2.72+hat*1.6,0],[Math.cos(b)*R,2.25+hat,Math.sin(b)*R],[Math.cos(a)*R,2.25+hat,Math.sin(a)*R],[Math.cos((a+b)/2)*.4,.9,Math.sin((a+b)/2)*.4],c); }
  if (u.amb>1) for (let i=0;i<16;i++) { const a = i/16*6.283; g.box(Math.cos(a)*R*.95,2.05+hat,Math.sin(a)*R*.95,.17,.2,.03,['#ffc52e','#2f7fd1','#5f9a45','#e0567a'][i%4],'base',-a+1.57); }
  if (u.amb>3) for (let i=0;i<16;i++) { const a = (i+.5)/16*6.283; g.ball(Math.cos(a)*R*.97,2.18+hat,Math.sin(a)*R*.97,.07,'#fff',1,'lamp'); }
  if (u.amb>0) { pot(g,-1.12,.62,1.1); pot(g,1.12,.72,1.1); }
  if (u.amb>2) { g.cyl(2.05,.1,.95,.2,.04,'#39424d',8); g.cyl(2.05,.1,.95,.04,.75,'#39424d',5); g.cyl(2.05,.85,.95,.32,.05,'#fff3d6',11); g.box(2.0,.9,.95,.2,.07,.08,'#c4562e'); g.cyl(2.18,.9,.86,.04,.14,'#2f7fd1',7); }
  // Plancha
  if (u.cap>1) { g.box(-.12,1.09,-.24,.34,.2,.34,STEEL); g.box(-.12,1.27,-.24,.26,.05,.26,'#f6d04d'); }
  if (u.cap>2) { g.box(-1.3,.1,-.1,.62,.88,.62,'#e0352b'); g.box(-1.3,.98,-.1,.7,.08,.7,'#6b6f76'); for (let i=0;i<4;i++) g.box(-1.5+i*.14,1.06,-.1,.08,.08,.42,'#c4562e'); }
  if (u.cap>3) { g.box(-1.3,1.66,-.1,.7,.22,.6,STEEL); for (const k of [-.3,.3]) g.box(-1.3+k,1.06,-.36,.04,.62,.04,'#888'); g.cyl(-1.3,1.88,-.1,.11,.62,STEEL,8); puff(g,-1.3,2.62,-.1); }
  // Recetas
  if (u.cal>0) for (let i=0;i<3;i++) { g.cyl(-.82+i*.12,1.09,.38,.045,.17,['#d63d2e','#ffc52e','#f4f1ea'][i],7); g.cyl(-.82+i*.12,1.26,.38,.03,.06,'#fff',6,.01); }
  if (u.cal>1) board(g,-1.75,.85); if (u.cal>2) { g.cyl(.74,1.09,.3,.15,.13,'#b9773a',9,.19); for (const [x,z] of [[.68,.26],[.8,.32],[.72,.38]]) g.ball(x,1.25,z,.08,'#e8b366',.8); }
  if (u.cal>3) { g.box(0,.55,.46,.5,.32,.03,GOLD); g.box(0,.6,.475,.38,.22,.03,'#17606b'); g.box(0,.65,.49,.13,.12,.03,GOLD); }
  if (u.cal>4) { const y = 2.86+hat*1.6; for (const k of [-.15,.15]) for (let i=-2;i<=2;i++) g.ball(i*.24,y,k,.2-Math.abs(i)*.02,'#e8b366',.85); for (let i=-3;i<=3;i++) g.ball(i*.21,y+.13,0,.14,'#c4562e'); for (let i=-3;i<=3;i++) g.box(i*.2,y+.26,i%2?.05:-.05,.2,.05,.06,'#ffc52e','base',i%2?.5:-.5); }
  // Nevera
  g.box(1.15,.1,.2,.4,.45,.4,'#ffc52e'); if (u.alm>0) { g.box(1.2,.1,-.36,.56,.42,.42,'#2f7fd1'); g.box(1.2,.52,-.36,.6,.09,.46,'#fff'); } if (u.alm>1) { g.box(1.2,.61,-.36,.5,.36,.4,'#52a7a0'); g.box(1.2,.97,-.36,.54,.08,.44,'#fff'); }
  if (u.alm>2) for (let k=0;k<2;k++) { g.box(1.72,.1+k*.26,.12,.42,.22,.36,k?'#2e7d4f':'#d63d2e'); for (let i=0;i<6;i++) g.cyl(1.6+(i%3)*.12,.3+k*.26,.04+Math.floor(i/3)*.16,.035,.07,'#f4f1ea',5); }
  if (u.alm>3) { g.box(1.86,.1,-.45,.56,1.35,.5,'#eef2f4'); g.box(1.86,.25,-.19,.44,1.05,.02,'#8fd3ea'); g.box(2.15,.25,-.45,.02,1.05,.38,'#8fd3ea'); for (let i=0;i<3;i++) g.box(1.86,.36+i*.33,-.17,.36,.14,.02,['#d63d2e','#ffc52e','#2e7d4f'][i]); }
  if (u.alm>4) { g.box(0,.34,-1.75,1.7,.85,.85,'#fff3d6'); g.box(0,1.19,-1.75,1.8,.08,.95,'#e0352b'); g.box(0,.6,-1.31,1.7,.16,.02,'#ffc52e'); for (const x of [-.5,.5]) g.box(x,.1,-1.35,.4,.4,.08,'#333'); g.box(-1.05,.4,-1.75,.5,.07,.08,'#666'); }
  const m = g.mesh(), p = new T3.Mesh(new T3.BoxGeometry(2.6,2.8,2),mat.none); const br = b&&b.brand&&S.brand; if (br||(b&&b.label)) { const t = sign((br?br.n:b.label).toUpperCase(),br?br.col:'#17606b',1.7); t.position.set(0,1.98,.98); m.add(t); } p.position.y = 1.4; p.userData.lot = 'cart'; m.add(p); m.userData.hit = p; scene.add(m); return m;
}

// La oficina crece con el despacho, y el coche de la puerta con ella
function makeOffice() {
  const g = new Build(), O = S.office, lv = Sim.room(S,'despacho'), x = 0, busy = O&&O.work;
  if (!O) { g.box(0,.1,0,7,.04,4.6,'#c4b48f'); for (let i=0;i<8;i++) { g.box(-3.5+i,.1,2.3,.08,.5,.08,'#a27a4b'); } g.box(0,.42,2.3,7,.07,.05,'#a27a4b'); g.tree(-2.6,-1,.8); g.tree(2.4,.2,.7,'#78a83f'); }
  else { const f = Math.max(1,Math.min(6,Math.ceil(lv*.62))), wd = lv<2 ? 4 : lv<5 ? 5.6 : 6.8, c = lv<3 ? '#f3e3c7' : '#e9eeee'; g.box(0,.1,0,7,.05,4.6,'#d8c9a8'); g.box(0,.12,-.3,wd,f*1.35,3.5,c); for (let k=0;k<f;k++) { const n = Math.floor(wd/1.05); for (let i=0;i<n;i++) if (k||Math.abs(-wd/2+(i+.5)*wd/n)>.5) g.box(-wd/2+(i+.5)*wd/n,.45+k*1.35,1.46,wd/n*.8,.85,.05,'#fff',(i+k)%3?'glassA':'glassB'); for (const z of [-1.3,-.3,.7]) g.box(wd/2,.45+k*1.35,z,.05,.85,.75,'#fff',z>0?'glassA':'glassB'); }
    g.box(0,.12,1.5,.9,1.05,.08,'#17606b'); g.box(0,1.3,1.75,1.7,.1,.7,'#ffc52e'); g.box(0,f*1.35+.12,-.3,wd+.25,.2,3.75,'#17606b'); if (lv>=4) { g.box(-1,f*1.35+.3,-.6,1.4,.5,1,'#bcd'); g.tree(1.4,0,.01); g.ball(1.6,f*1.35+.6,.3,.35,'#5f9a45'); } if (busy) { for (const px of [-wd/2-.2,wd/2+.2]) g.box(px,.1,1.8,.09,f*1.35+1,.09,'#e5a823'); for (let y=1;y<f*1.35+1;y+=1.1) g.box(0,y,1.8,wd+.4,.07,.35,'#c58e4d'); } }
  if (O&&FX.casas) { const f = Math.max(1,Math.min(6,Math.ceil(lv*.62))), wd = lv<2 ? 4 : lv<5 ? 5.6 : 6.8, n = Math.floor(wd/1.05), y = f*1.35+.32, q = rnd(5); for (let i=0;i<=n;i++) g.box(-wd/2+i*wd/n,.12,1.5,.09,f*1.35,.18,'#fff'); for (let k=1;k<f;k++) g.box(0,.1+k*1.35,-.3,wd+.12,.1,3.62,'#fff6e6'); for (const s of [-1,1]) { g.box(s*wd/2,y,-.3,.1,.3,3.7,'#fff6e6'); g.box(0,y,-.3+s*1.8,wd,.3,.1,'#fff6e6'); } g.box(-.2,y,.6,wd*.8,.06,1.6,'#6fae48'); for (let i=0;i<5;i++) g.tree(-wd*.36+i*wd*.17,1+.2*(i%2)-.4,.001); for (let i=0;i<6;i++) FX.verde ? g.blob(-wd*.38+i*wd*.15,y+.3,.9,.3,LEAF[i%4],.9,i,7,4) : g.ball(-wd*.38+i*wd*.15,y+.3,.9,.3,'#5f9a45'); g.cyl(1.9,y,-1.2,.03,1.9,'#ccc',5); g.box(2.35,y+1.4,-1.2,.85,.45,.03,'#e0442f'); for (const s of [-1,1]) g.bed(s*2.2,1.95,2,.4,q); } const m = g.mesh(); m.position.set(22,0,18.9); if (O&&lv) { const t = sign('TU OFICINA','#17606b',2.6); t.position.set(0,1.62,1.8); m.add(t); }
  const p = new T3.Mesh(new T3.BoxGeometry(7,O?3+lv*.6:1.5,4.6),mat.none); p.position.y = 1.5; p.userData.lot = 'office'; m.add(p); m.userData.hit = p;
  // El vehículo del dueño
  const k = new Build(), q = S.lvl; if (q<4) { k.cyl(-.35,.1,0,.2,.03,'#333',9); k.box(0,.3,0,.8,.08,.06,'#e0352b'); k.box(-.4,.1,0,.07,.4,.05,'#333'); k.box(.4,.1,0,.07,.4,.05,'#333'); k.box(.35,.4,0,.05,.35,.4,'#444'); } else { const c = q<7 ? '#e8b02c' : q<11 ? '#e0352b' : '#22262c', len = q<7 ? 1.35 : q<11 ? 1.7 : 2.1; FX.gente ? CARS.coche(k,c) : car(k,c,len); } const v = k.mesh(); v.position.set(4.4,0,3.1); m.add(v);
  scene.add(m); return m;
}
function car(g,c,len=1.7) { g.box(0,.2,0,len,.32,.8,c); g.box(-.05,.5,0,len*.55,.28,.7,'#33434d'); g.box(-.05,.76,0,len*.5,.05,.68,c); for (const x of [-len*.31,len*.31]) for (const z of [-.38,.38]) g.box(x,.08,z,.26,.26,.1,'#1f2227'); g.box(len/2,.3,.25,.03,.1,.16,'#fff6cf'); g.box(len/2,.3,-.25,.03,.1,.16,'#fff6cf'); }

// ---------- Gente y tráfico ----------
const SKIN = ['#f2c9a5','#d9a27a','#a9714b','#7c4f33','#f7d9bd'], CLOTH = ['#e0352b','#2f7fd1','#ffc52e','#2e7d4f','#f4f4f0','#c23a86','#39424d','#ea8c4a','#7a5cc0','#52a7a0'];
const MAXP = 340;
function people() {
  let body = new T3.CylinderGeometry(.13,.19,.52,6); body.translate(0,.38,0); if (FX.gente) { body = personGeo(); attrs = ['aSkin','aHair','aPants'].map(n => { const a = new T3.InstancedBufferAttribute(new Float32Array(MAXP*3),3); body.setAttribute(n,a); return a; }); } else attrs = null; const head = new T3.SphereGeometry(.14,7,5); head.translate(0,.78,0);
  crowd = new T3.InstancedMesh(body,FX.gente?mat.inst:mat.flat,MAXP); heads = new T3.InstancedMesh(head,mat.flat,MAXP); const b = new T3.CircleGeometry(.24,8); b.rotateX(-Math.PI/2); blobs = new T3.InstancedMesh(b,mat.blob,MAXP); for (const m of [crowd,heads,blobs]) { m.frustumCulled = false; if (!(FX.gente&&m===heads)) scene.add(m); }
  for (let i=0;i<190;i++) { const c = Math.floor(Math.random()*3), q = Math.floor(Math.random()*3); walkers.push({c,q,far:i>=120,p:Math.random()*52,v:(.55+Math.random()*.5)*(Math.random()<.5?-1:1),o:12.45+Math.random()*.42,k:Math.random(),s:.92+Math.random()*.18,skin:SKIN[i%5],cloth:CLOTH[Math.floor(Math.random()*10)]}); }
  if (FX.noche) beamMesh(); const cg = new Build(); car(cg,'#ffffff'); const m = cg.mesh(); const geo = m.children[0].geometry; cars = new T3.InstancedMesh(geo,mat.base,20); cars.frustumCulled = false; if (FX.gente) { cars = Object.assign(fleet(),{setColorAt(){}}); } else { scene.add(cars); if (beams) { const f = cars.setMatrixAt.bind(cars); cars.setMatrixAt = (i,M) => { f(i,M); beams.setMatrixAt(i,M); beams.instanceMatrix.needsUpdate = true; }; } }
  const cc = ['#d94a3a','#f3f1ea','#3f7fb5','#e8b02c','#5a6470','#7fae8a']; for (let i=0;i<11;i++) { const h = i%2, lane = i%4<2?14:30, s = i%3?1:-1; traffic.push({h,lane,s,p:Math.random()*52-4,v:2.6+Math.random()*1.4}); cars.setColorAt(i,new T3.Color(cc[i%6])); }
  for (let i=0;i<6;i++) { traffic.push({h:i%2, lane:i%2?-2:46, s:i%4<2?1:-1, far:1, p:Math.random()*60-10, v:2.4+Math.random()*1.4}); cars.setColorAt(14+i,new T3.Color(cc[(i+2)%6])); }
  for (let i=11;i<14;i++) cars.setColorAt(i,new T3.Color('#ffc52e'));
}
// Recorrido alrededor de una manzana
function ring(c,q,p,o) { const e = o+.55, L = e*4; p = ((p%L)+L)%L; const x0 = c*16+6-e/2, z0 = q*16+6-e/2; if (p<e) return [x0+p,z0+e,1.57]; if (p<2*e) return [x0+e,z0+e-(p-e),3.14]; if (p<3*e) return [x0+e-(p-2*e),z0,-1.57]; return [x0,z0+(p-3*e),0]; }
let count = 0;
// all: todo del mismo color, de la cabeza a los pies
function person(x,y,z,s,skin,cloth,ry,all) { if (count>=MAXP) return; if (attrs) { const q = Math.floor(s*977+skin.charCodeAt(2)+cloth.charCodeAt(3)); (all||[skin,HAIR[q%6],PANTS[(q>>1)%6]]).forEach((c,i) => { col.set(c); attrs[i].setXYZ(count,col.r,col.g,col.b); }); s *= 1.12; } if (ry!==undefined&&attrs) Q.setFromAxisAngle(UP,ry); else Q.identity(); M.compose(V.set(x,y,z),Q,ONE); M.scale(V.set(s,s,s)); crowd.setMatrixAt(count,M); heads.setMatrixAt(count,M); crowd.setColorAt(count,col.set(cloth)); heads.setColorAt(count,col.set(skin)); M.setPosition(x,.135,z); blobs.setMatrixAt(count,M); count++; }

// Clientes de tus negocios: llegan al ritmo real de cada uno
function runGuests(dt,run,time) {
  for (const b of S.biz) {
    const G = guests[b.id] = guests[b.id]||{l:[],a:0}, home = b.lot ? lots[b.lot] : null, closed = Sim.stopped(S,b) || b.move>S.t || !Sim.openAt(b,Sim.hour(S));
    const local = b.lot ? LOT[b.lot] : null, tr = (x,z) => !local ? (SPOT[b.spot].a ? [SPOT[b.spot].x+z,SPOT[b.spot].z-x] : [SPOT[b.spot].x+x,SPOT[b.spot].z+z]) : local.f==='S' ? [local.x+x,local.z+z] : [local.x+z,local.z-x];
    // Personal
    const vis = !b.lot || focus.id===b.lot, staff = [...b.staff.filter(e => !e.away && e.role!=='limpiar'), ...Array.from({length:Sim.temps(S,b)},(_,i) => ({look:7+i}))], pts = home ? home.st : [[-.45,-.75],[.4,-.75]]; let k = 0;
    if (!closed && vis) { const place = (e,i,c) => { const s = pts.length ? pts[i%pts.length] : [0,0], q = tr(s[0]+Math.sin(time*.7+i*2)*.12+(i>=pts.length?.3:0),s[1]); person(q[0],Math.abs(Math.sin(time*3+i))*.03,q[1],1,SKIN[e%5],c); }; for (const e of staff) place(e.look,k++,'#fff'); if (S.me===b.id && S.task===null && !Sim.farm.mine(S)) place(2,k++,'#17606b');
      for (const e of b.staff.filter(e => e.role==='limpiar'&&!e.away)) { const q = tr(Math.sin(time*.4)*(local?local.w*.3:.9),Math.cos(time*.31)*(local?local.d*.2:.4)+(local?.4:1)); person(q[0],0,q[1],1,SKIN[e.look%5],'#7fd0c0'); }
      if (S.task && S.task.biz===b.id) { const q = tr(Math.sin(time*2)*.9,local?.9:1.15); person(q[0],0,q[1],1,SKIN[2],'#17606b'); } }
    if (!closed && speed_) G.a += Math.min(b.now.want,40)/HOUR*dt*speed_; if (G.a>=1) { G.a = Math.min(G.a-1,1); if (G.l.length<12) G.l.push({t:0,ok:b.now.served>0&&Math.random()<b.now.served/Math.max(.1,b.now.want),side:Math.random()<.5?-1:1,seat:Math.floor(Math.random()*99),skin:SKIN[Math.floor(Math.random()*5)],cloth:CLOTH[Math.floor(Math.random()*10)],s:.92+Math.random()*.15}); }
    const D = local ? local.d/2 : 0; let queue = 0;
    G.l = G.l.filter(p => { p.t += run; const stay = p.ok ? (local?7:4) : 2.4, t = p.t; let x,z,y = 0;
      const door = local ? [0,D+.1] : [0,.8], from = local ? [p.side*3,D+.62] : [p.side*3.2,.85];
      const seat = home&&home.seat.length ? home.seat[p.seat%home.seat.length] : [((queue++)%4-1.5)*.42,local?D-1:.8];
      const L = (a,c,f) => a+(c-a)*Math.max(0,Math.min(1,f));
      if (t<2) { x = L(from[0],door[0],t/2); z = L(from[1],door[1],t/2); } else if (t<2+stay) { const f = (t-2)/1.2; if (p.ok) { x = L(door[0],seat[0],f); z = L(door[1],seat[1],f); if (f>1&&seat[2]) y = .16; } else { x = door[0]+p.side*.3; z = door[1]+.45; } } else { const f = (t-2-stay)/2.6; if (f>1) return false; const a = p.ok&&local ? seat : door; if (f<.4) { x = L(a[0],door[0],f/.4); z = L(a[1],door[1],f/.4); } else { x = L(door[0],-from[0],(f-.4)/.6); z = L(door[1],from[1],(f-.4)/.6); } }
      if (!local || focus.id===b.lot || z>D-.1) { const q = tr(x,z); { if (p.lx!==undefined&&Math.abs(q[0]-p.lx)+Math.abs(q[1]-p.lz)>.002) p.ry = Math.atan2(q[0]-p.lx,q[1]-p.lz); p.lx = q[0]; p.lz = q[1]; person(q[0],y+(FX.gente?.1:y?0:Math.abs(Math.sin(t*7))*.04),q[1],p.s,p.skin,p.cloth,p.ry||0); } } return true; });
  }
}
// La calle va al ritmo del juego: en pausa se para. A x5 no llega a cinco veces, para que se siga con la vista
const PACE = s => s<=0 ? 0 : s<2 ? 1 : s<5 ? 2 : s<=5 ? 4 : 7;
let speed_ = 1, go = 1, street_ = 0, vans = [];
function sendVan(id,far) { if (vans.length<12) vans.push({id,t:far?-1.7*Math.min(2,vans.filter(v => v.far).length):0,far}); }

// ---------- Luz según la hora ----------
const KEYS1 = [[6,'#f7b787','#ffd3a1',.75,.55],[8,'#8fd0d8','#fff0d2',1.25,.08],[13,'#7fc8d8','#fffaf0',1.45,0],[18,'#93c6cc','#ffe3b0',1.25,.05],[20.3,'#e8926a','#ff9d5c',.8,.55],[21.6,'#33446e','#7f92d6',.42,1],[24,'#1d2a4d','#6f84cc',.36,1],[28.6,'#1d2a4d','#6f84cc',.36,1],[30,'#f7b787','#ffd3a1',.75,.55]];
const ca = new T3.Color(), cb = new T3.Color();
const bgA = new T3.Color();
function light(h,weather) {
  const KEYS = FX.luz ? KEYS2 : KEYS1; let i = 0; while (i<KEYS.length-2 && h>=KEYS[i+1][0]) i++; const a = KEYS[i], b = KEYS[i+1], f = Math.max(0,Math.min(1,(h-a[0])/(b[0]-a[0]))), dull = weather==='lluvia' ? .55 : weather==='nubes' ? .78 : 1;
  scene.background.copy(ca.set(a[1])).lerp(cb.set(b[1]),f); if (dull<1) scene.background.lerp(cb.set(h>21||h<6.5?'#26304a':'#8b9aa3'),(1-dull)*1.2);
  sun.color.copy(ca.set(a[2])).lerp(cb.set(b[2]),f); sun.intensity = (a[3]+(b[3]-a[3])*f)*dull*1.9; night = a[4]+(b[4]-a[4])*f; hemi.intensity = 1.35-.5*night+(dull<1?.2:0); hemi.color.set(night>.6?'#8fa2e0':'#e6f3ff'); hemi.groundColor.set(night>.6?'#3a3550':'#b89a78');
  mat.glassA.color.set('#8fc3d3').lerp(cb.set('#ffd27a'),night); mat.glassB.color.set('#7eb3c6').lerp(cb.set(night>.8?'#2c3a5c':'#ffd9a0'),night); mat.lamp.color.set('#f6f0dc').lerp(cb.set('#ffe39a'),night); mat.pool.opacity = night*.5; mat.sea.color.set('#3aa5bd').lerp(cb.set('#1c3f6b'),night); if (FX.luz) { bgA.copy(scene.background); sun.intensity *= 1.06; hemi.intensity *= night>.6?1.3:.74+.45*night; hemi.color.set(night>.6?'#7f8cf0':'#bfe0ff'); hemi.groundColor.set(night>.6?'#4a3a66':'#c98f62'); }
}

// ---------- Arranque ----------
function init(canvas,game) {
  S = game; ren = new T3.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  scene = new T3.Scene(); scene.background = new T3.Color('#8fd0d8'); cam = new T3.PerspectiveCamera(24,1,5,260); ren.info.autoReset = false; setup(); build(); resize();
}
function build() {
  scene = new T3.Scene(); scene.background = new T3.Color('#8fd0d8'); WALLS = FX.casas ? WALLS2 : WALLS0; ren.toneMapping = FX.luz ? T3.CustomToneMapping : T3.NoToneMapping; ren.toneMappingExposure = 1.02;
  Object.assign(mat,{base:new T3.MeshLambertMaterial({vertexColors:true}), flat:new T3.MeshLambertMaterial({color:'#fff'}), glassA:new T3.MeshBasicMaterial({color:'#8fc3d3'}), glassB:new T3.MeshBasicMaterial({color:'#7eb3c6'}), lamp:new T3.MeshBasicMaterial({color:'#fff'}), sea:new T3.MeshLambertMaterial({color:'#3aa5bd'}), none:new T3.MeshBasicMaterial({visible:false}), blob:new T3.MeshBasicMaterial({color:'#2a2018',transparent:true,opacity:.22,depthWrite:false})});
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32,32,2,32,32,32); gr.addColorStop(0,'rgba(255,214,130,1)'); gr.addColorStop(1,'rgba(255,190,90,0)'); x.fillStyle = gr; x.fillRect(0,0,64,64); if (any()) dress(mat.base); mat.inst = dress(new T3.MeshLambertMaterial({vertexColors:true}),1); if (FX.vida) mat.sea = seaMat(); mat.ao = new T3.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}); const tx = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32,32,1,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.42)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64); return new T3.CanvasTexture(c); }, gt = tx(), AD = {map:gt,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,opacity:0,fog:false}; mat.halo = new T3.PointsMaterial({...AD,size:2.1,vertexColors:true}); mat.spill = new T3.MeshBasicMaterial({...AD,vertexColors:true}); mat.beam = new T3.MeshBasicMaterial({...AD,color:'#ffe2a0'}); mat.pool = new T3.MeshBasicMaterial({map:new T3.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,blending:T3.AdditiveBlending});
  hemi = new T3.HemisphereLight('#e6f3ff','#b89a78',1.3); sun = new T3.DirectionalLight('#fff',2.4); sun.position.set(22+26,46,24+9); sun.target.position.set(22,0,24); sun.castShadow = true; sun.shadow.mapSize.setScalar(G.q===1?1024:2048);  sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(hemi,sun,sun.target);
  if (FX.luz) { scene.fog = new T3.Fog('#fff',50,200); skyDome(); } if (any()) puffMesh(); ground(); shade(true); people(); cart = makeCart(); const n = 260, p = new Float32Array(n*6); for (let i=0;i<n;i++) { const X = Math.random()*56-6, Y = Math.random()*16, Z = Math.random()*58-6; p.set([X,Y,Z,X+.05,Y-.55,Z],i*6); } const rg = new T3.BufferGeometry(); rg.setAttribute('position',new T3.BufferAttribute(p,3)); rain = new T3.LineSegments(rg,new T3.LineBasicMaterial({color:'#dbe9f2',transparent:true,opacity:.5})); rain.visible = false; rain.frustumCulled = false; scene.add(rain);
  refresh(true);
}
let sigO = '', sigC = '', cartPop = 0;
// La sombra sigue a lo que se ve: la ciudad entera no cabría con nitidez. Solo se rehace al alejarse bastante de donde se hizo
const lit = {x:0, z:0, r:0};
function shade(force) { const want = Math.max(24,Math.min(62,view.d*.62)), far = Math.hypot(view.x-lit.x,view.z-lit.z), ok = lit.r&&far+want*.72<lit.r&&want>lit.r*.4; if (ok&&!force) return; const r = want*1.25, x = view.x, z = view.z, s = sun.shadow.camera; Object.assign(lit,{x,z,r}); ren.shadowMap.needsUpdate = true; if (FX.luz) { const h = Math.max(6.5,Math.min(20,Sim.hour(S)%24<5?13:Sim.hour(S)%24)), f = (h-6.5)/13.5, a = .1+f*1.1, e = .5+1.05*Math.sin(f*Math.PI); sun.position.set(x+Math.cos(a)*42,42*e+6,z+Math.sin(a)*42); } else sun.position.set(x+36,64,z+12.5); sun.target.position.set(x,0,z); s.left = s.bottom = -r; s.right = s.top = r; s.near = 1; s.far = 160; s.updateProjectionMatrix(); sun.target.updateMatrixWorld(); }
// Al terminar una mejora, el local da un saltito. Si lo nuevo está en lo alto, el tejado baja un momento para enseñarlo
function show(e,b,k0,k1) { e.pop = 1; cheer(e.id,24); const i = [...k1].findIndex((v,i) => v>k0[i]); if (i<0) return; const t = LOOK[b.type][['cap','cal','alm','amb'][i]][+k1[i]-1]; if (t&&t[0]==='^') e.peek = 3; }
const popK = p => 1+.07*Math.sin(p*Math.PI*3)*p;
function refresh(all) { let ch = false; for (const k in AREAS) { const a = S.areas[k], sg = a ? a.open?'on':'work' : 'off'; if (all||!areas[k]||areas[k].sig!==sg) { if (areas[k]) drop(areas[k]); areas[k] = makeArea(k,sg); areas[k].sig = sg; scene.add(areas[k]); blocks = [[-1,0],[-1,1],[-1,2],...Object.keys(AREAS).filter(x => Sim.areaOn(S,x)).flatMap(x => AREA_B[x])]; ch = true; } }
  for (const l of LOTS) { if (!Sim.lotOn(S,l)) { if (lots[l.id]) { drop(lots[l.id].grp); delete lots[l.id]; } continue; } const s = signature(l), e = lots[l.id]; if (all||!e||e.sig!==s) { const lift = e ? e.lift : 0, b = Sim.at(S,l.id), k = b ? upKey(b) : ''; if (e) drop(e.grp); lots[l.id] = makeLot(l); lots[l.id].sig = s; lots[l.id].lift = lift; lots[l.id].key = k; lots[l.id].busy = !!(b&&b.work&&b.work.kind==='reforma'); if (!all&&e&&e.busy&&!lots[l.id].busy&&b) cheer(l.id,60); if (!all&&k&&e&&e.key&&e.key!==k) show(lots[l.id],b,e.key,k); ch = true; } } const c = S.biz.find(b => b.type==='perritos'), ck = c ? upKey(c)+(c.label||'')+(c.brand&&S.brand?S.brand.n+S.brand.col:'') : ''; if (all||(c&&ck!==sigC)) { const o = cart; drop(cart); cart = makeCart(); if (o) { cart.position.copy(o.position); cart.rotation.copy(o.rotation); if (!all) { cartPop = 1; if (FX.efectos) burst(o.position.x,3,o.position.z,24); } } sigC = ck; ch = true; }
  const q = [!!S.office,Sim.room(S,'despacho'),S.office&&!!S.office.work,S.lvl<4?0:S.lvl<7?1:S.lvl<11?2:3].join(); if (all||q!==sigO) { sigO = q; drop(office); office = makeOffice(); ch = true; } if (refreshFarm(all)) ch = true; if (ch) { stir(); ren.shadowMap.needsUpdate = true; if (FX.noche) nightGlow(); } }
function setGame(g) { S = g; guests = {}; vans = []; refresh(true); }

function resize() { if (!ren) return; stir(); const r = ren.domElement.parentElement.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; ren.setPixelRatio(Math.min(ratio*2,devicePixelRatio||1)); ren.setSize(W,H,false); cam.aspect = W/H; cam.updateProjectionMatrix(); }
const maxD = () => W<H ? 132 : 138;
function clampView() { view.td = Math.max(17,Math.min(maxD(),view.td)); view.tx = Math.max(-54,Math.min(60,view.tx)); view.tz = Math.max(-16,Math.min(48,view.tz)); }
// off y side: píxeles que tapa la ficha, abajo o a la derecha
function aim() { cam.position.set(view.x,0,view.z).addScaledVector(DIR,view.d); cam.lookAt(view.x,0,view.z); cam.setViewOffset(W,H,view.side/2,view.off/2,W,H); cam.updateMatrixWorld(); }
function frame(dt,time,speed,reduced,dry) {
  if (!dry) { speed_ = speed; if (!due(dt)) return; dt = Math.min(.3,owed); owed = 0; }
  speed_ = speed; go += (PACE(speed)-go)*(1-Math.exp(-dt*9)); if (Math.abs(PACE(speed)-go)<.02) go = PACE(speed); const run = dt*go; street_ += run; const k = reduced ? 1 : 1-Math.exp(-dt*7); for (const [a,b] of [['x','tx'],['z','tz'],['d','td'],['off','toff'],['side','tside']]) view[a] += (view[b]-view[a])*k; aim(); shade();
  const h = Sim.hour(S), w = S.weather[0]; light(h,w); count = 0;
  // Peatones: tantos como marca la hora
  const wet = w==='lluvia' ? .5 : 1; for (const p of walkers) { if (p.far) { if (!blocks.length) continue; const B = blocks[Math.floor(p.k*997)%blocks.length]; p.c = B[0]; p.q = B[1]; } p.p += p.v*run; const zone = zoneOf(p.c,p.q), m = ZONES[zone].mix; let dens = 0; for (const t in m) dens += m[t]*CURVE[t][Math.floor(Math.min(17,h-H0))]; if (Sim.isNight(S)) dens *= .12; if (S.city&&S.city.zone===zone) dens *= S.city.k; if (p.k>dens*.72*wet) continue; const q = ring(p.c,p.q,p.p,p.o); person(q[0],FX.gente?.1+Math.abs(Math.sin(p.p*6))*.02:Math.abs(Math.sin(p.p*6))*.05,q[1],p.s,p.skin,p.cloth,q[2]+(p.v<0?Math.PI:0)); }
  purple(dt,time); runF = run; farmers(street_); runGuests(dt,run,street_); crowd.count = heads.count = blobs.count = count; for (const m of [crowd,heads]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } blobs.instanceMatrix.needsUpdate = true; if (attrs) for (const a of attrs) a.needsUpdate = true;
  traffic.forEach((c,i) => { let lo = c.h?-18:-2.5, hi = 46; if (c.h&&i%4===1&&c.lane===14) lo = -58; if (c.far) { i += 3; const on = c.h ? Sim.areaOn(S,'fragua')||Sim.areaOn(S,'altos') : Sim.areaOn(S,'altos')||Sim.areaOn(S,'muelle'); if (!on) { M.makeScale(0,0,0); cars.setMatrixAt(i,M); return; } [lo,hi] = c.h ? [Sim.areaOn(S,'fragua')?-2.5:31,Sim.areaOn(S,'altos')?62:29] : [Sim.areaOn(S,'altos')?-18:15,Sim.areaOn(S,'muelle')?44:13]; } c.p += c.v*c.s*run; if (c.p>hi) c.p = lo; if (c.p<lo) c.p = hi; const o = c.lane+c.s*(c.h?.62:-.62)*-1; Q.setFromAxisAngle(UP,c.h ? (c.s>0?0:Math.PI) : (c.s>0?-Math.PI/2:Math.PI/2)); M.compose(c.h ? V.set(c.p,0,c.lane+.68*c.s) : V.set(c.lane-.68*c.s,0,c.p),Q,ONE); cars.setMatrixAt(i,M); });
  // Furgonetas de reparto
  vans = vans.filter((v,i) => { if (i<3) v.t += run; return v.t<9; }); for (let i=0;i<3;i++) { const v = vans[i]; if (v&&v.far) { const f = v.t/5; Q.setFromAxisAngle(UP,0); M.compose(V.set(-24+f*40,0,14.68),Q,ONE); M.scale(v.t<0?V.set(0,0,0):V.set(1.05,FX.gente?1.05:1.35,1.05)); if (v.t>=5) { v.far = 0; v.t = 0; } } else if (v) { const b = Sim.biz(S,v.id), p = b&&(b.lot ? LOT[b.lot] : SPOT[b.spot]); if (p) { const east = p.f==='E'||p.a===1, line = east ? Math.floor(p.x/16)*16+13.55 : Math.floor(p.z/16)*16+13.55, f = v.t<4 ? 1-Math.pow(1-v.t/4,2) : v.t<6 ? 1 : 1+Math.pow((v.t-6)/3,2), to = east ? p.z : p.x, s = -14*(1-f)+to; Q.setFromAxisAngle(UP,east?-Math.PI/2:0); M.compose(east ? V.set(line,0,s) : V.set(s,0,line),Q,ONE); M.scale(V.set(1.05,FX.gente?1.05:1.35,1.05)); } } else M.makeScale(0,0,0); cars.setMatrixAt(11+i,M); } cars.instanceMatrix.needsUpdate = true;
  if (cartPop) { cartPop = reduced ? 0 : Math.max(0,cartPop-dt*1.6); cart.scale.setScalar(popK(cartPop)); } const b = S.biz.find(b => b.type==='perritos'); if (b) { const p = SPOT[b.spot]; cart.position.x += (p.x-cart.position.x)*k*.4; cart.position.z += (p.z-cart.position.z)*k*.4; if (Math.abs(p.x-cart.position.x)+Math.abs(p.z-cart.position.z)>.02) ren.shadowMap.needsUpdate = true; cart.rotation.y = p.a?Math.PI/2:0; } else cart.position.set(-19,0,14.4); cart.visible = !!b;
  for (const id in lots) { const e = lots[id]; if (!e.up) continue; if (e.pop) { e.pop = reduced ? 0 : Math.max(0,e.pop-dt*1.6); e.grp.scale.setScalar(popK(e.pop)); } if (e.peek>0) e.peek -= dt; const goal = focus.id===id&&!(e.peek>0) ? 1 : 0; if (Math.abs(goal-e.lift)>.002) { e.lift += (goal-e.lift)*(reduced?1:1-Math.exp(-dt*8)); if (Math.abs(goal-e.lift)<=.002) e.lift = goal; e.up.visible = e.lift<.96; e.up.position.y = e.lift*3.2; e.up.scale.setScalar(1-e.lift*.35); ren.shadowMap.needsUpdate = true; } else if (e.lift!==goal || e.up.visible===(goal===1)) { e.lift = goal; e.up.visible = !goal; e.up.position.y = 0; e.up.scale.setScalar(1); ren.shadowMap.needsUpdate = true; } }
  rain.visible = w==='lluvia'; if (rain.visible) rain.position.set(view.x-22,-((street_*9)%8)+2,view.z-24);
  fxFrame(dt,run,h,w); if (dry) return; paint(); tune(dt);
}
const zoneOf = (c,q) => c<0 ? (q<0?'norte':'ensanche') : c<3&&q>=0 ? ZKEY[q][c] : q<0 ? (c<2?'fragua':'altos') : q===0 ? 'altos' : 'muelle';
const ZKEY = [['uni','centro','ofi'],['barrio','centro','centro'],['barrio','paseo','paseo']];
const pointY = {lot:3.3, home:4.4};
function project(x,y,z) { V.set(x,y,z).project(cam); return [(V.x+1)/2*W,(1-V.y)/2*H]; }
function pinOf(id) { if (id==='fleet') return project(DEPOT.x,3.6,DEPOT.z); if (id==='farm') return project(YARD.x,3.6,YARD.z-1); if (id==='stand') return project(YARD.x+3.1,2.3,YARD.z+4.9); if (id.startsWith('plot-')) { const k = id.slice(5), p = PLOTS[k]; return p ? project(p.x,1.3,p.z) : k==='cows' ? project(-47.4,2.4,34) : project(YARD.x+(k==='nest'?-3:1),1.6,YARD.z+2.9); } if (id[1]===':') { const a = AREAS[id.slice(2)]; return project(a.x,6,a.z); } if (id==='office') return project(22,2.2+Math.min(6,Math.ceil(Sim.room(S,'despacho')*.62))*1.35,18.9); if (id==='cart') return project(cart.position.x,3.1,cart.position.z); const l = LOT[id]; return project(l.x,focus.id===id?1.9:l.home?4.6:4,l.z); }
const ray = new T3.Raycaster(), P2 = new T3.Vector2();
function pickAt(x,y) { P2.set(x/W*2-1,1-y/H*2); ray.setFromCamera(P2,cam); const h = ray.intersectObjects([...(cart.visible?[cart.userData.hit]:[]),...(depot?[depot.userData.hit]:[]),office.userData.hit,yard.userData.hit,...yard.userData.more,...prado.userData.hits,...Object.values(field).map(f => f.userData.hit),...Object.values(lots).map(e => e.hit),...Object.values(areas).filter(a => a.sig!=='on').flatMap(a => a.userData.hits)],false)[0], id = h ? h.object.userData.lot : null;
  // Con el dedo no se afina: en el patio, o justo al lado, cuenta lo que haya más cerca
  if (S.farm&&(!id||id==='farm')) { let best = null, bd = id ? 1e9 : 22; for (const [k,a,b,c] of yardThings()) { const [u,v] = project(YARD.x+a,b,YARD.z+c), q = Math.hypot(u-x,v-y); if (q<bd) { bd = q; best = k; } } if (best&&bd<60) return 'f:'+best; } return id; }
function plane(x,y) { P2.set(x/W*2-1,1-y/H*2); ray.setFromCamera(P2,cam); const o = ray.ray.origin, d = ray.ray.direction, t = -o.y/d.y; return [o.x+d.x*t,o.z+d.z*t]; }
function pan(x0,y0,x1,y1) { stir(); const a = plane(x0,y0), b = plane(x1,y1); view.tx = view.x += a[0]-b[0]; view.tz = view.z += a[1]-b[1]; const x = view.tx, z = view.tz; clampView(); if (view.tx!==x) view.x = view.tx; if (view.tz!==z) view.z = view.tz; aim(); }
// Al soltar, el mapa sigue un poco con el impulso del dedo y frena solo; al volver a tocar, se para
function fling(vx,vy,x,y) { if (Math.hypot(vx,vy)<140) return; stir(); const m = Math.min(1,1800/Math.hypot(vx,vy))*.16, a = plane(x,y), b = plane(x+vx*m,y+vy*m); view.tx = view.x+a[0]-b[0]; view.tz = view.z+a[1]-b[1]; clampView(); }
const hold = () => { view.tx = view.x; view.tz = view.z; view.td = view.d; };
function zoom(f,x,y) { stir(); const a = plane(x,y); view.td *= f; clampView(); view.d = view.td; aim(); const b = plane(x,y); view.tx = view.x += a[0]-b[0]; view.tz = view.z += a[1]-b[1]; clampView(); }
function look(id,close=true) { focus.id = id; let p; if (id==='cart') p = SPOT[(S.biz.find(b => b.type==='perritos')||{}).spot]; else if (id==='office') p = {x:22,z:19.4}; else if (id==='farm') p = {x:-30,z:15}; else if (id==='fleet') p = DEPOT; else if (id&&id[1]===':') p = AREAS[id.slice(2)]; else if (id) p = LOT[id]; if (!p) return; view.tx = p.x; view.tz = p.z; if (close) view.td = id[1]===':' ? 70 : id==='office' ? 34 : id==='farm' ? (W<H?64:56) : LOT[id]&&LOT[id].size==='L' ? 31 : W<H ? 29 : 27; clampView(); }
const cover = (bottom,right) => { view.toff = bottom; view.tside = right; };
return {project,vioAt,get vio() { return vio; },FX,setFX,sale,quality,set lower(f) { onLower = f; },get actors() { return {walkers,traffic}; },burst,coin,init,refresh,setGame,resize,frame,pinOf,pickAt,pan,fling,hold,zoom,look,cover,sendVan,view,get size() { return [W,H]; },get info() { return ren.info.render; },blur:() => { focus.id = null; }};
})();
