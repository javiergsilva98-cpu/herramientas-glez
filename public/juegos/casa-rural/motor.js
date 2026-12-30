// Motor: constructor de mallas, material con texturas, cámara, luz del día y gente. Viene de Mi corral, con sombreado nuevo.
const Motor = (() => {
  const T = THREE, C = {}, col = c => C[c] || (C[c] = new T.Color(c)), M4 = () => new T.Matrix4();
  const _m = M4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _v = new T.Vector3();
  const xf = (x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) => _m.compose(_p.set(x,y,z), _q.setFromEuler(_e.set(rx,ry,rz,'YXZ')), _s.set(sx,sy,sz));
  let ren, cam, scene, sun, hemi, mat, actors, W = 1, H = 1, dpr = 2, time = 0, noche = 0;
  const view = {x:0,z:0,snap:1,w:9,n:16,s:11};
  // 0 liso 1 madera 2 barro 3 piedra 4 tela 5 hierba 6 tierra 7 hojas 8 yeso 9 metal 10 vidrio 11 piel 12 luz 13 madera pintada 14 loza 15 agua 16 brizna 17 pelo
  const TIPOS = {'#7c8696':9,'#b9c2cc':9,'#4a4f5c':9,'#f0c04a':9,'#dfe6ee':9,'#f7d060':9,'#a9dcf0':10,'#8fd6ee':10,'#cfeaf2':10,'#bfe3f0':10,'#3d4a55':10,'#fff3c9':12,'#3f7fa5':15,'#d9764a':2,'#ffffff':13,'#fff':13,'#fff6e6':13,'#fffaf0':13,'#7fb6d6':14,'#eef4f8':14,'#ffd24a':0,'#ffc93c':0};
  const adivina = (c,k,g,l) => { const t = TIPOS[c]; if (t!==undefined) return t; if (g.type==='SphereGeometry') return 0; if (k.r>k.g*1.3&&k.g>k.b*1.25&&k.g>.045&&k.r<k.g*4) return 1; if (Math.abs(k.r-k.g)<.12&&k.r<.7) return 8; return l>.5 ? 13 : 0; };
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
    // Material de lo que se añada desde aquí: ver TIPOS. Sin nada, se adivina por el color
    como(t) { this.t = t; return this; }
    // hoja: se mece con el viento. Lo es todo lo verde que no sea una caja ni muy pequeño
    add(g,m,c,dark=0,tp) {
      const p = g.attributes.position, n = g.attributes.normal, b = this.p.length/3, nm = new T.Matrix3().getNormalMatrix(m), k = col(c); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y-y0||1, bb = g.boundingBox.max, ba = g.boundingBox.min, el = m.elements, verde = (k.g>k.r*1.15&&k.g>k.b*1.7&&!g.userData.caja&&c!=='#58b947'&&(g.boundingBox.max.x-g.boundingBox.min.x)*Math.hypot(m.elements[0],m.elements[1],m.elements[2])>.3 ? 1 : 0), e3 = [0,4,8].map(q => Math.hypot(el[q],el[q+1],el[q+2])), dm = [(bb.x-ba.x)*e3[0],(bb.y-ba.y)*e3[1],(bb.z-ba.z)*e3[2]], lg = dm[0]>=dm[1]&&dm[0]>=dm[2] ? 0 : dm[1]>=dm[2] ? 1 : 2, ev = [0,1,2].map(q => Math.abs(el[lg*4+q])), ej = ev[0]>=ev[1]&&ev[0]>=ev[2] ? 0 : ev[1]>=ev[2] ? 1 : 2;
      const H = (tp??this.t??(verde ? 7 : adivina(c,k,g,Math.max(...dm))))+ej*32+hz(b*.37,m.elements[12]+m.elements[14]*3.1)*.9;
      for (let i=0;i<p.count;i++) { _v.fromBufferAttribute(p,i); const f = 1-dark*(1-(_v.y-y0)/yh); _v.applyMatrix4(m); if (this.o) { _v.x += this.o[0]; _v.y += this.o[1]; _v.z += this.o[2]; } this.p.push(_v.x,_v.y,_v.z); _v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); this.n.push(_v.x,_v.y,_v.z); this.c.push(k.r*f,k.g*f,k.b*f); this.h.push(H); }
      if (g.index) for (let i=0;i<g.index.count;i++) this.i.push(b+g.index.getX(i)); else for (let i=0;i<p.count;i++) this.i.push(b+i);
      return this;
    }
    // y es la base de la pieza
    box(w,h,d,x,y,z,c,o={}) { return this.add(rboxGeo(w,h,d,o.r??.08,o.s||(w+h+d-Math.max(w,h,d)<.42 ? 2 : 3)), xf(x,y+h/2,z,o.rx,o.ry,o.rz), c, o.dark||0, o.tp); }
    ball(r,x,y,z,c,o={}) { const l = r<=.1&&o.lod!==2 ? 3 : o.lod||0, g = Build.sph[l] ||= new T.SphereGeometry(1,...[[14,10],[9,7],[20,14],[6,4]][l]); return this.add(g, xf(x,y,z,o.rx,o.ry,o.rz,r*(o.sx||1),r*(o.sy||1),r*(o.sz||1)), c, o.dark||0); }
    cyl(r0,r1,h,x,y,z,c,o={}) { return this.add(new T.CylinderGeometry(r1,r0,h,o.n||12), xf(x,y+h/2,z,o.rx,o.ry,o.rz), c, o.dark||0); }
    flat(x,z,w,d,r,y,c) { const s = new T.Shape(), a = w/2, b = d/2; r = Math.min(r,a,b); s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r); s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b); s.lineTo(-a+r,b); s.quadraticCurveTo(-a,b,-a,b-r); s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b); return this.add(new T.ShapeGeometry(s,6), xf(x,y,z,-Math.PI/2), c); }
    disc(x,z,r,y,c,sz=1) { return this.add(new T.CircleGeometry(r,28), xf(x,y,z,-Math.PI/2,0,0,1,sz,1), c); }
    roof(w,d,h,x,y,z,c,o={}) { // dos aguas, con el caballete a lo largo de z si o.z
      if (Build.tejado&&c!=='#e0b95a'&&c!=='#ffc93c') c = Build.tejado; // el color elegido; la paja y lo dorado se quedan
      const L = o.z ? d : w, B = (o.z ? w : d)/2, a = Math.atan2(h,B), l = Math.hypot(h,B)+.12, t = .16, sub = '#'+col(c).clone().multiplyScalar(.3).getHexString();
      for (const s of [-1,1]) { if (o.z) this.box(l,t,L,x+s*B/2,y+h/2-t/2-.03,z,sub,{rz:-s*a,r:.06,tp:2}); else this.box(L,t,l,x,y+h/2-t/2-.03,z+s*B/2,sub,{rx:s*a,r:.06,tp:2}); }
      // Tejas árabes de una en una, cada hilada montada sobre la de abajo, y el caballete
      if (h>=.5) { const k = col(c), an = .3, nF = Math.max(3,Math.round(l/.4)), nC = Math.round(L/an), pf = l/nF, pc = L/nC, tj = Build.teja ||= (() => { const g = new T.CylinderGeometry(.5,.42,1,6,1,true,Math.PI/2,Math.PI); g.rotateX(Math.PI/2); return g; })(), M = M4(), ca = Math.cos(a), sa = Math.sin(a), h0 = this.t;
        for (const s of [-1,1]) for (let i=0;i<nF;i++) for (let j=0;j<nC;j++) { const u = (i+.5)/nF, v = -L/2+(j+.5)*pc, z1 = hz(i*3+j*17,s*5+L), z2 = hz(j*7,i*11+s), f = (.74+.42*z1)*(z2>.93?.7:1), o2 = s*(B+.06)*(1-u), up = y+h*u+.015+z2*.012, inc = .07, dy = -(sa*Math.cos(inc)-ca*Math.sin(inc)), dh = ca*Math.cos(inc)+sa*Math.sin(inc);
          const D = o.z ? [s*dh,dy,0] : [0,dy,s*dh], Nn = o.z ? [s*-dy,dh,0] : [0,dh,s*-dy], Tt = [Nn[1]*D[2]-Nn[2]*D[1],Nn[2]*D[0]-Nn[0]*D[2],Nn[0]*D[1]-Nn[1]*D[0]], w1 = pc*1.12, l1 = pf*1.22; M.set(Tt[0]*w1,Nn[0]*w1*.62,D[0]*l1,x+(o.z?o2:v),Tt[1]*w1,Nn[1]*w1*.62,D[1]*l1,up,Tt[2]*w1,Nn[2]*w1*.62,D[2]*l1,z+(o.z?v:o2),0,0,0,1);
          this.add(tj,M,'#'+new T.Color(Math.min(1,k.r*f*(1+(z2-.5)*.2)),Math.min(1,k.g*f*(1+(z1-.5)*.28)),Math.min(1,k.b*f*(1+(z1-.5)*.4))).getHexString(),0,2); }
        for (let j=0;j<Math.round(L/.42);j++) { const v = -L/2+(j+.5)*L/Math.round(L/.42), f = .7+.35*hz(j,L), l1 = .5; if (o.z) M.set(.4,0,0,x,0,.26,0,y+h+.05,0,0,l1,z+v,0,0,0,1); else M.set(0,0,-l1,x+v,0,.26,0,y+h+.05,.4,0,0,z,0,0,0,1); this.add(tj,M,'#'+k.clone().multiplyScalar(f).getHexString(),0,2); } }
      const g = new T.Shape(); g.moveTo(-B+.12,0); g.lineTo(B-.12,0); g.lineTo(0,h-.08); const e = new T.ExtrudeGeometry(g,{depth:L-(o.in||.5),bevelEnabled:false}); e.translate(0,0,-(L-(o.in||.5))/2); this.add(e, xf(x,y,z,0,o.z?0:Math.PI/2), o.wall||'#fff',0,8); return this;
    }
    mesh(m=mat,cast=true) { const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.setAttribute('hoja',new T.Float32BufferAttribute(this.h,1)); g.setIndex(this.i); const o = new T.Mesh(g,m); o.castShadow = cast; o.receiveShadow = true; return o; }
  }
  Build.sph = [];
  Build.prototype.parts = function(cast=true) {
    const G = new T.Group(), M = new Map(), p = this.p; for (let t=0;t<this.i.length;t+=3) { const [a,b,c] = [this.i[t],this.i[t+1],this.i[t+2]], k = Math.round((p[a*3]+p[b*3]+p[c*3])/30)*1000+Math.round((p[a*3+2]+p[b*3+2]+p[c*3+2])/24); let L = M.get(k); if (!L) M.set(k,L = []); L.push(a,b,c); }
    for (const L of M.values()) { const b = new Build(), at = new Map(); for (const v of L) { let n = at.get(v); if (n===undefined) { at.set(v,n = at.size); for (const s of ['p','n','c']) b[s].push(this[s][v*3],this[s][v*3+1],this[s][v*3+2]); b.h.push(this.h[v]); } b.i.push(n); } G.add(b.mesh(mat,cast)); } return G;
  };
  class Many { constructor(b,n=60,cast=true) { const m = b.mesh(); this.o = new T.InstancedMesh(m.geometry,mat,n); this.o.castShadow = cast; this.o.receiveShadow = true; this.o.frustumCulled = false; this.o.setColorAt(0,col('#fff')); this.n = 0; this.max = n; this.o.count = 0; actors.add(this.o); Many.all.push(this); }
    put(m,c='#fff') { if (this.n>=this.max) return; const e = m.elements, z = e[14]-view.z; if (z>view.s||z<-view.n||Math.abs(e[12]-view.x)>view.w) return; this.o.setMatrixAt(this.n,m); this.o.setColorAt(this.n++,col(c)); }
    at(x,y,z,s=1,c='#fff',ry=0,rx=0,rz=0) { this.put(xf(x,y,z,rx,ry,rz,s),c); }
    end() { this.o.count = this.n; this.o.visible = this.n>0; if (this.n) { this.o.instanceMatrix.needsUpdate = true; this.o.instanceColor.needsUpdate = true; } this.n = 0; } }
  Many.all = [];
  const rnd = (n => () => { n = (n*16807)%2147483647; return n/2147483647; })(4217), pick = a => a[Math.floor(rnd()*a.length)];
  const hz = (a,b) => { const v = Math.sin(a*127.1+b*311.7)*43758.5453; return v-Math.floor(v); };
  function ruido() {
    const N = 256, d = new Uint8Array(N*N*4), h = (x,y,n,s) => hz((x%n+n)%n+s*17.3,(y%n+n)%n+s*5.1), f = t => t*t*(3-2*t);
    const v = (x,y,n,s) => { const i = Math.floor(x), j = Math.floor(y), a = f(x-i), b = f(y-j), m = h(i,j,n,s)*(1-a)+h(i+1,j,n,s)*a, k = h(i,j+1,n,s)*(1-a)+h(i+1,j+1,n,s)*a; return m*(1-b)+k*b; };
    for (let y=0;y<N;y++) for (let x=0;x<N;x++) { const o = (y*N+x)*4, u = x/N, w = y/N; d[o] = v(u*32,w*32,32,1)*255; d[o+1] = (v(u*16,w*16,16,2)*.55+v(u*32,w*32,32,3)*.3+v(u*64,w*64,64,4)*.15)*255; d[o+2] = hz(x,y)*255; d[o+3] = hz(y+3,x+7)*255; }
    const t = new T.DataTexture(d,N,N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  const OJO = 6, AOX = -15, AOZ = -14, AOL = 36, U = {uT:{value:0},uN:{value:0},uR:{value:null},uA:{value:null},uO:{value:null},uFoto:{value:0},uM:{value:0},uF:{value:0},uD:{value:30},uLl:{value:0},uOut:{value:0},uC:{value:new T.Vector3()},uL:{value:Array.from({length:OJO},() => new T.Vector4(0,-99,0,0))}};
  // Material físico: cada vértice dice de qué está hecho y de ahí salen color, relieve, aspereza y brillo. NIVEL 0: sin texturas, para móviles justos
  function pintura() {
    U.uR.value = ruido(); U.uA.value = Texturas.crea(T,Math.min(4,ren.capabilities.getMaxAnisotropy())); const m = new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide,shadowSide:T.FrontSide}); m.defines = {...m.defines,NIVEL:1};
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms,U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>',`#include <common>
        attribute float hoja; uniform float uT; varying vec3 vW,vG,vP,vN0; flat varying float vH;`).replace('#include <project_vertex>',`vH = hoja; vP = position; vN0 = normal; int mt = int(hoja)&31; vec3 oN = normal; vec4 w4 = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w4 = instanceMatrix*w4; oN = mat3(instanceMatrix)*oN;
        #endif
        w4 = modelMatrix*w4; vG = normalize(mat3(modelMatrix)*oN); vW = w4.xyz;
        if (mt==7) { float k = clamp(w4.y-.1,0.,2.4)*.03; transformed.x += (sin(uT*1.7+w4.x*.7+w4.z*.4)+.4*sin(uT*4.3+w4.x*3.+w4.y*2.))*k; transformed.z += cos(uT*1.3+w4.x*.5+w4.z*.8)*k*.6; }
        if (mt==16) { float k = position.y*position.y*4.; float r = sin(uT*1.4+w4.x*.55+w4.z*.35)+.5*sin(uT*3.1+w4.x*1.9); transformed.x += r*k*.45; transformed.z += r*k*.2; vG = vec3(0.,1.,0.); vNormal = normalize(mat3(viewMatrix)*normalize(vec3(oN.x*.25,1.,oN.z*.25))); }
        #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>',`#include <common>
        uniform float uT,uN,uFoto,uM,uF,uD,uOut; uniform vec4 uL[${OJO}]; uniform sampler2D uR,uO; uniform mediump sampler2DArray uA; varying vec3 vW,vG,vP,vN0; flat varying float vH;
        float vn(vec2 p){return texture2D(uR,p*.03125).r;} float fb(vec2 p){return texture2D(uR,p*.0625).g;}
        vec3 prado(vec2 q,vec3 c){ float g = fb(q*.35), h = fb(q*1.7+5.); c = mix(c*vec3(.60,.70,.52),c*vec3(1.02,.98,.80),smoothstep(.28,.72,g)); c = mix(c,vec3(.36,.33,.13),.34*smoothstep(.56,.78,h)); return c*vec3(.84,.74,.66)*(.8+.4*fb(q*4.+9.)); }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 c = diffuseColor.rgb; int hh = int(vH), mt = hh&31, ej = hh>>5; float az = fract(vH)*1.11, ro = .72, me = 0., nf = 0., em = 0., fz = 0.; vec4 tx = vec4(.5,.8,.5,.5); vec2 du = vec2(0.), dv = vec2(0.);
        #if NIVEL>0
          vec3 an = abs(vN0), dpx = dFdx(vP), dpy = dFdy(vP); int f = an.y>=max(an.x,an.z) ? 1 : an.x>an.z ? 0 : 2; ivec2 ix = f==1 ? ivec2(0,2) : f==0 ? ivec2(2,1) : ivec2(0,1); int capa = 0; vec2 es = vec2(.45);
          if (mt==1||mt==13||mt==17) { capa = 1; if (ej!=f) ix = ivec2(3-f-ej,ej); es = vec2(.85,.42); fz = 1.; nf = .75; if (mt==13) { fz = .4; nf = .45; } if (mt==17) { es = vec2(2.4,1.1); fz = .9; nf = 1.; } }
          else if (mt==2) { capa = 2; es = vec2(1.1); fz = 1.; nf = .7; } else if (mt==3) { capa = 3; es = vec2(.5); fz = 1.; nf = 1.2; } else if (mt==4) { capa = 4; es = vec2(1.3); fz = .9; nf = .8; }
          else if (mt==5) { capa = 5; es = vec2(.42); fz = 1.; nf = .9; } else if (mt==6) { capa = 6; es = vec2(.62); fz = 1.; nf = 1.; } else if (mt==7) { capa = 7; es = vec2(1.05); fz = .9; nf = .9; } else if (mt==8) { fz = 1.; nf = .8; } else if (mt==0) { fz = .3; nf = .2; }
          else if (mt==9||mt==14) { fz = .15; }
          if (fz>0.) { vec2 uv = vec2(vP[ix.x],vP[ix.y])*es, gx = vec2(dpx[ix.x],dpx[ix.y])*es, gy = vec2(dpy[ix.x],dpy[ix.y])*es; if (mt<3||mt==13) uv += vec2(az*7.3,az*3.1); tx = textureGrad(uA,vec3(uv,float(capa)),gx,gy); du = vec2(gx.x,gy.x); dv = vec2(gx.y,gy.y); c *= mix(1.,tx.r*2.,fz); if (mt==1) c *= (.9+.2*az)*vec3(.94,.86,.86); }
          if (mt==5||mt==6) { if (mt==5) c = prado(vW.xz,c); else c *= mix(vec3(.78,.74,.7),vec3(1.06,1.04,1.),smoothstep(.25,.72,fb(vW.xz*.8))); }
          if (mt==8) c *= mix(vec3(.93,.9,.86),vec3(1.03),fb(vP.xz*.5+vP.y*.7));
        #endif
        if (mt==16) c = prado(vW.xz,c)*mix(.45,1.55,smoothstep(0.,.3,vP.y))*(.85+.3*az);
        if (mt==1||mt==13) ro = mix(.45,.85,tx.g); else if (mt>=2&&mt<=8) ro = tx.g; if (mt==4||mt==5||mt==16) ro = .95; if (mt==9) { ro = .32; me = .85; } if (mt==10) { ro = .07; c *= .8; if (uFoto<.5&&vW.z>2.4&&vG.z>.5) em = uN*.95; } if (mt==11) ro = .5; if (mt==14) ro = .2; if (mt==15) { ro = .04; c *= .5; } if (mt==17) ro = .5;
        if (uFoto<.5) c *= mix(vec3(1.),vec3(.66,.73,.84),smoothstep(.52,.66,fb(vW.xz*.075+vec2(uT*.022,uT*.012)))*(1.-uN)*step(7.,abs(vW.x)+max(0.,vW.z-1.)*2.)); // nubes, solo fuera
        // Fuera: ni dentro de casa ni en la del jugador, salvo que sea tejado. Mojado y niebla solo ahí
        float fuera = uFoto>.5 ? 0. : uOut>.5||vW.y>2.35 ? 1. : 1.-max(step(-9.25,vW.x)*step(vW.x,4.75)*step(-6.25,vW.z)*step(vW.z,3.5),step(5.75,vW.x)*step(vW.x,19.1)*step(-6.25,vW.z)*step(vW.z,2.55));
        if (uM>0.&&fuera>.5&&mt!=11&&mt!=12&&mt!=17) { float ar = smoothstep(.2,.8,vG.y), ch = mt==6||mt==3 ? smoothstep(.5,.62,fb(vW.xz*.33+3.)) : 0.; c *= 1.-uM*(.16+.18*ar+.1*ch); ro = mix(ro,mix(.38,.05,ch),uM*(.35+.55*ar)*(mt==5||mt==16||mt==7 ? .45 : 1.)); }
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = ro;').replace('#include <metalnessmap_fragment>','float metalnessFactor = me;')
      .replace('#include <normal_fragment_maps>',`
        if (mt==16) normal = normalize(vNormal);
        #if NIVEL>0
        if (nf>0.) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a1 = cross(q1,normal), a0 = cross(normal,q0), TT = a1*du.x+a0*du.y, BB = a1*dv.x+a0*dv.y; float dt = max(dot(TT,TT),dot(BB,BB)); if (dt>0.) { vec2 ng = (tx.ba*2.-1.)*nf*inversesqrt(dt); normal = normalize(normal+(TT*ng.x+BB*ng.y)*faceDirection); } }
        #endif`)
      .replace('#include <aomap_fragment>',`
        float oc = 1.; if (uFoto<.5) { vec2 ou = (vW.xz+vG.xz*.2-vec2(${AOX}.,${AOZ}.))/${AOL}.; if (ou.x>0.&&ou.y>0.&&ou.x<1.&&ou.y<1.) { vec2 al = texture2D(uO,vec2(ou.x,1.-ou.y)).rg*2.5-max(0.,vW.y); vec2 bo = smoothstep(vec2(0.),vec2(.08),ou)*smoothstep(vec2(0.),vec2(.08),1.-ou); oc = 1.-(min(.62,max(0.,al.x)*.85)+min(.3,max(0.,al.y)*.5))*bo.x*bo.y; } }
        reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc*oc; reflectedLight.directDiffuse *= mix(1.,oc,.45);
        if (mt==7||mt==16) reflectedLight.directDiffuse *= vec3(1.12,1.08,.8);`)
      .replace('#include <opaque_fragment>',`
        outgoingLight *= mix(vec3(1.),vec3(.40,.58,1.05),uN);
        if (uN>.01) { vec3 lz = vec3(0.), nw = normalize((vec4(normal,0.)*viewMatrix).xyz); for (int i=0;i<${OJO};i++) { vec3 d = uL[i].xyz-vW; float l2 = dot(d,d); lz += (.25+.95*max(0.,dot(d,nw)*inversesqrt(l2)))*uL[i].w/(1.+l2*.28); } outgoingLight += diffuseColor.rgb*(1.-me*.6)*lz*vec3(1.35,.72,.28)*1.15*uN*mix(1.,oc,.6); }
        if (mt==12) outgoingLight = diffuseColor.rgb*vec3(1.,.82,.5)*mix(1.1,5.,uN); if (em>0.) outgoingLight += vec3(1.5,.82,.3)*em;
        float ri = 1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.); if (mt==11||mt==4||mt==17) outgoingLight += diffuseColor.rgb*ri*ri*ri*mix(vec3(.5,.4,.3),vec3(.1,.16,.4),uN);
        if (uF>0.&&fuera>.5) { float lej = smoothstep(uD-9.,uD+13.,vViewPosition.z), nb = fb(vW.xz*.05+vec2(uT*.012,uT*.007)); outgoingLight = mix(outgoingLight,vec3(.60,.65,.68)*mix(1.,.16,uN),clamp(uF*(.10+.55*lej+.5*(nb-.42)),0.,.85)); }
        #include <opaque_fragment>`);
    }; return m;
  }
  function luces(L) { const o = L.map(l => [l,Math.hypot(l[0]-view.x,l[2]-view.z)]).sort((a,b) => a[1]-b[1]); U.uL.value.forEach((v,i) => { const l = o[i]; l ? v.set(l[0][0],l[0][1],l[0][2],l[0][3]??1) : v.set(0,-99,0,0); }); }
  const bultos = {}; function bulto(v,det) {
    const id = v+'|'+det; if (bultos[id]) return bultos[id]; const g = new T.IcosahedronGeometry(1,det), p = g.attributes.position, M = det>3 ? 44 : 26, an = det>3 ? .36 : .47, D = Array.from({length:M},(_,i) => { const t = Math.acos(1-2*(i+.5)/M), a = i*2.4+v; return [Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)]; });
    const at = new Map(), P2 = [], K = [], ix = []; for (let i=0;i<p.count;i++) { _v.fromBufferAttribute(p,i).normalize(); const h = [_v.x,_v.y,_v.z].map(a => Math.round(a*999)).join(); if (!at.has(h)) { let m = -1; for (const d of D) m = Math.max(m,_v.x*d[0]+_v.y*d[1]+_v.z*d[2]); const k = Math.sqrt(Math.max(0,1-Math.pow(Math.acos(Math.min(1,m))/an,2))); at.set(h,K.length); K.push(k); const l = .8+.26*k; P2.push(_v.x*l,_v.y*l,_v.z*l); } ix.push(at.get(h)); }
    const o = new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(P2,3)); o.setIndex(ix); o.computeVertexNormals(); o.userData.k = K; return bultos[id] = o;
  }
  function copa(b,r,x,y,z,c,o={}) {
    const g = bulto(Math.floor(Math.abs(x*7+z*3+y*5))%3,r>=.8?5:r>=.5?4:r>=.3?3:2), i0 = b.c.length, k = g.userData.k, p = g.attributes.position; b.add(g,xf(x,y,z,o.rx||0,(o.sx||1)===(o.sz||1)?(x*3+z)%6:0,o.rz||0,r*1.02*(o.sx||1),r*1.02*(o.sy||1),r*1.02*(o.sz||1)),c,o.dark||0,7);
    for (let i=0;i<k.length;i++) { const f = .5+.62*k[i]+.12*Math.max(0,p.getY(i)); b.c[i0+i*3] *= f*(1+.12*k[i]); b.c[i0+i*3+1] *= f; b.c[i0+i*3+2] *= f; }
    const kc = col(c), n = Math.round(12+r*r*120), sx = r*(o.sx||1), sy = r*(o.sy||1), sz = r*(o.sz||1), h = .055+Math.min(.07,r*.07); for (let i=0;i<n;i++) { const y1 = 1-1.7*(i+.5)/n, a = i*2.39996+x*3, q = Math.sqrt(Math.max(0,1-y1*y1)), dx = Math.cos(a)*q, dz = Math.sin(a)*q, e = .95+.13*hz(i,x*9+z), px = x+dx*sx*e, py = y+y1*sy*e, pz2 = z+dz*sz*e, z1 = hz(i*3.3,z+2), z2 = hz(i*1.7,x+5), f = (.7+.55*z1)*(1-(o.dark||0)*(1-(y1+1)/2)), t = z2*6.28, ux = Math.cos(t)*h, uz = Math.sin(t)*h, uy = (z1-.6)*h*1.3, wx = -Math.sin(t)*h*.5, wz = Math.cos(t)*h*.5, wy = (z2-.5)*h*.8, b0 = b.p.length/3, ty = 7+hz(i,3)*.9;
      if (py<.03) continue; for (const [p1,p2] of [[-1,0],[0,-1],[1,0],[0,1]]) { b.p.push(px+ux*p1+wx*p2+(b.o?b.o[0]:0),py+uy*p1+wy*p2,pz2+uz*p1+wz*p2+(b.o?b.o[2]:0)); const nl = Math.hypot(dx,y1+.55,dz); b.n.push(dx/nl,(y1+.55)/nl,dz/nl); b.c.push(kc.r*f*(.95+z2*.35),kc.g*f*1.08,kc.b*f*.9); b.h.push(ty); } b.i.push(b0,b0+1,b0+2,b0,b0+2,b0+3); }
    return b;
  }
  Build.prototype.copa = function(...a) { return copa(this,...a); }; const pz = {copa};
  function tree(b,x,z,s=1,k) { const g = k||pick(['#5fae3a','#6fbe44','#4f9d3c','#86c94a']), T = Math.floor(Math.abs(Math.sin(x*12.9+z*7.7)*1000))%10, u = (r,dx,y,dz,c,o={}) => pz.copa(b,r*s,x+dx*s,y*s,z+dz*s,c,{dark:.25,...o});
    if (T<3) { b.cyl(.2*s,.14*s,1.1*s,x,0,z,'#8a5a38',{n:7}); u(.95,0,1.75,0,g); u(.68,-.55,1.45,.25,g); u(.66,.55,1.5,.12,g); u(.6,.08,2.35,-.05,g,{dark:.1}); }
    else if (T<5) { b.cyl(.13*s,.1*s,1.3*s,x,0,z,'#f1ece0',{n:7}); for (let i=0;i<4;i++) b.box(.14*s,.045*s,.05*s,x+(i%2?.05:-.05)*s,(.2+i*.24)*s,z+.11*s,'#4a4440',{r:.01}); u(.62,0,1.65,0,'#a8cf4e'); u(.5,-.36,1.4,.18,'#9cc644'); u(.52,.3,2.1,0,'#b8db62',{dark:.15}); u(.36,-.08,2.6,0,'#c5e475',{dark:.05}); } // abedul
    else if (T<7) { b.cyl(.15*s,.11*s,.8*s,x,0,z,'#7c5a3c',{n:7}); u(.52,0,1.35,0,'#4c9a44',{sy:1.35}); u(.46,.03,2.15,0,'#58a84c',{sy:1.4}); u(.3,0,2.95,0,'#68b858',{sy:1.5,dark:.1}); } // chopo
    else if (T<9) { b.cyl(.2*s,.13*s,1*s,x,0,z,'#76503a',{n:7}); b.cyl(.09*s,.06*s,.6*s,x+.22*s,.75*s,z,'#76503a',{n:5,rz:-.75}); u(1.08,0,1.55,0,'#4f9640',{sy:.62,dark:.35}); u(.78,.1,2.08,.05,'#66ad48',{sy:.62}); u(.42,-.5,1.95,.25,'#7cc254',{sy:.7,dark:.1}); } // copa ancha
    else { b.cyl(.14*s,.09*s,1.1*s,x,0,z,'#5e4038',{n:7}); b.cyl(.07*s,.05*s,.6*s,x-.18*s,.7*s,z,'#5e4038',{n:5,rz:.7}); u(.72,0,1.7,0,'#ffc6dc',{dark:.2}); u(.52,-.5,1.45,.2,'#ffb5d0',{dark:.2}); u(.5,.5,1.55,.1,'#ffd3e4',{dark:.2}); u(.42,.05,2.2,0,'#ffe4ee',{dark:.05}); } // almendro
  }
  function pine(b,x,z,s=1) { if (Math.floor(Math.abs(Math.sin(x*5.3+z*9.1)*1000))%4===0) { b.cyl(.17*s,.12*s,1.9*s,x,0,z,'#a0623f',{n:7}); b.ball(1.05*s,x,2.15*s,z,'#3f8a4a',{lod:1,sy:.42,dark:.35}); b.ball(.72*s,x+.1*s,2.45*s,z,'#52a058',{lod:1,sy:.45,dark:.1}); return; } // pino piñonero
    b.cyl(.16*s,.1*s,1.2*s,x,0,z,'#7c4f31',{n:7}); const N = 7; for (let i=0;i<N;i++) { const u = i/(N-1), r = (1.12-.86*u)*s, y = (.42+i*.38)*s, n = 11, g = new T.ConeGeometry(1,1,n*2,1,true), p = g.attributes.position; // pisos de ramas en punta
      for (let q=0;q<p.count;q++) { const j = q%(n*2+1)%(n*2); if (p.getY(q)<0) { const f = j%2 ? .62 : .92+.16*hz(j,i+x); p.setX(q,p.getX(q)*f); p.setZ(q,p.getZ(q)*f); p.setY(q,j%2?-.36:-.62-.1*hz(j,x)); } } g.computeVertexNormals();
      b.add(g,xf(x,y+.32*s,z,0,i*.7+x,0,r,.78*s,r),['#2f7340','#357c45','#3d874b'][i%3],.35,7); g.dispose();
      for (let q=0;q<26-i*2;q++) { const a = q*2.39996+i, e = .45+.5*hz(q,i+z), px = x+Math.cos(a)*r*e, pz2 = z+Math.sin(a)*r*e, py = y+(.71-.85*e)*s+.03, l = .16*s, w = .035*s, dx = Math.cos(a), dz = Math.sin(a), f = .75+.6*hz(q,x+i), k = b.p.length/3; for (const [h,v] of [[-.4,0],[0,-1],[1,0],[0,1]]) { b.p.push(px+dx*l*h-dz*w*v,py-(h>0?l*.55:0),pz2+dz*l*h+dx*w*v); b.n.push(dx*.5,.86,dz*.5); b.c.push(.045*f,.2*f,.07*f); b.h.push(7+hz(q,i)*.9); } b.i.push(k,k+1,k+2,k,k+2,k+3); } } }
  function bush(b,x,z,s=1,f) { const g = pick(['#69b53f','#5aa63a']); pz.copa(b,.42*s,x,.28*s,z,g,{dark:.25}); pz.copa(b,.32*s,x+.36*s,.22*s,z+.08*s,g,{dark:.25}); if (f) for (let i=0;i<4;i++) b.ball(.07*s,x+(rnd()-.4)*.7*s,(.45+rnd()*.2)*s,z+.22*s,f,{lod:1}); }
  function flower(b,x,z,c) { const s = .8+rnd()*.5, h = .2*s+rnd()*.06; b.cyl(.012,.012,h,x,0,z,'#5fa83a',{n:3}); for (let i=0;i<5;i++) { const a = i*1.257+x; b.ball(.05*s,x+Math.cos(a)*.055*s,h,z+Math.sin(a)*.055*s,c,{lod:3,sy:.45}); } b.ball(.035*s,x,h+.02,z,'#ffc62e',{lod:3}); }
  function fence(b,x0,z0,x1,z1,c='#fffaf0') { if (Build.valla&&c!=='#d9a566') c = Build.valla; const l = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(l/1.15)), ry = -Math.atan2(z1-z0,x1-x0); for (let i=0;i<=n;i++) { const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n; b.box(.15,.82,.15,x,0,z,c,{r:.05,dark:.15}); } for (const y of [.28,.55]) b.box(l,.1,.07,(x0+x1)/2,y,(z0+z1)/2,c,{ry,r:.03}); }
  function rail(b,x,z,ry,w,c) { b.box(w,.06,.05,x,.4,z,c,{ry,r:.02}); }
  function windowAt(b,x,y,z,w=.7,h=.7) { b.box(w+.16,h+.16,.08,x,y-.08,z,'#fffaf0',{r:.02}); b.box(w,h,.1,x,y,z,'#8fd6ee',{r:.01}); b.box(.05,h,.13,x,y,z,'#fffaf0',{r:.01}); for (const q of [.33,.67]) b.box(w,.04,.13,x,y+h*q-.02,z,'#fffaf0',{r:.01}); b.box(w+.3,.08,.2,x,y-.15,z+.05,'#cfc6b5',{r:.02}); }

  // ---- Gente ----
  const P = {}, SKIN = ['#ffe0c7','#f7c9a3','#e2a878','#c08154','#8d5636','#5f3a26'], HAIR = ['#2c2320','#5a3825','#a5652f','#e3b04e','#d3542f','#b9b4b0','#8a5bd0'], PANTS = ['#4a78b5','#6e7887','#8a5a38','#3f6b52'];
  function piezas() { const B = () => new Build();
    P.body = new Many(B().como(4).box(.56,.62,.4,0,.44,0,'#ffffff',{r:.18,s:5,dark:.12}),36);
    P.bib = new Many(B().como(4).box(.6,.36,.44,0,.4,0,'#ffffff',{r:.16,s:5}).box(.36,.3,.06,0,.72,.19,'#ffffff',{r:.05}).box(.07,.3,.06,-.16,.86,.15,'#ffffff',{r:.02}).box(.07,.3,.06,.16,.86,.15,'#ffffff',{r:.02}).ball(.035,-.13,.96,.23,'#ffd75e',{lod:1}).ball(.035,.13,.96,.23,'#ffd75e',{lod:1}),18);
    P.head = new Many(B().como(11).ball(.41,0,1.42,0,'#ffffff',{lod:2,sy:.96}).ball(.09,-.4,1.38,0,'#ffffff',{lod:1}).ball(.09,.4,1.38,0,'#ffffff',{lod:1}).ball(.065,0,1.36,.41,'#f6d9cf',{lod:1}),36);
    P.cejas = new Many(B().como(17).box(.13,.03,.035,-.155,1.565,.345,'#ffffff',{r:.012,rz:.12,rx:-.35}).box(.13,.03,.035,.155,1.565,.345,'#ffffff',{r:.012,rz:-.12,rx:-.35}),36,false);
    P.boca = new Many((() => { const b = B().como(0); for (let i=-3;i<=3;i++) b.ball(.018,i*.021,1.258+i*i*.0042,.387-Math.abs(i)*.003,'#8a3a35',{lod:3}); return b; })(),36,false);
    P.cuello = new Many(B().como(4).cyl(.21,.17,.09,0,.99,.0,'#fff6e6',{n:14}).box(.05,.4,.02,0,.55,.2,'#fff6e6',{r:.008}).ball(.024,0,.86,.215,'#ffd75e',{lod:3}).ball(.024,0,.72,.215,'#ffd75e',{lod:3}).ball(.024,0,.58,.215,'#ffd75e',{lod:3}),36,false);
    P.panuelo = new Many(B().como(4).cyl(.24,.19,.1,0,.97,.01,'#ffc93c',{n:14}).ball(.075,0,.98,.235,'#ffc93c',{lod:1,sy:.8}).ball(.06,-.07,.9,.24,'#f0b429',{lod:1,sy:1.5,sz:.4,rz:-.3}).ball(.06,.07,.9,.24,'#f0b429',{lod:1,sy:1.5,sz:.4,rz:.3}),18,false);
    P.eyes = new Many((() => { const b = B().como(14); for (const s of [-1,1]) b.ball(.078,s*.155,1.435,.352,'#2b1d18',{lod:1,sy:1.35,sz:.7}).ball(.05,s*.155,1.405,.392,'#7a4a2c',{lod:1,sy:1.1,sz:.5}).ball(.03,s*.155+.022,1.485,.408,'#ffffff',{lod:1}).ball(.014,s*.155-.026,1.4,.416,'#ffffff',{lod:3}).ball(.075,s*.265,1.3,.292,'#ff8f86',{lod:1,sz:.35,sy:.62}); return b; })(),36);
    P.lash = new Many(B().como(17).box(.05,.025,.03,-.215,1.5,.33,'#2b1d18',{r:.01,rz:.5}).box(.05,.025,.03,.215,1.5,.33,'#2b1d18',{r:.01,rz:-.5}),36);
    P.short = new Many(B().como(17).ball(.435,0,1.5,-.05,'#ffffff',{lod:2,sy:.86}).ball(.16,-.16,1.75,.2,'#ffffff',{sy:.7}).ball(.18,.08,1.78,.2,'#ffffff',{sy:.7}),36);
    P.long = new Many(B().como(17).ball(.445,0,1.5,-.06,'#ffffff',{lod:2,sy:.88}).ball(.2,.1,1.77,.17,'#ffffff',{sy:.55,sx:1.3}).ball(.15,-.36,1.2,-.04,'#ffffff',{sy:1.9}).ball(.15,.36,1.2,-.04,'#ffffff',{sy:1.9}).ball(.34,0,1.18,-.2,'#ffffff',{sy:1,sz:.6}),36);
    P.leg = new Many(B().como(4).box(.21,.34,.22,0,-.32,0,'#ffffff',{r:.08}).box(.24,.15,.34,0,-.44,.05,'#5b3a29',{r:.07}),72);
    P.arm = new Many(B().como(4).box(.17,.34,.18,0,-.34,0,'#ffffff',{r:.08}),72);
    P.hand = new Many(B().como(11).ball(.105,0,-.38,0,'#ffffff',{lod:1}),72);
    P.falda = new Many(B().como(4).cyl(.38,.24,.42,0,.3,0,'#ffffff',{n:14,dark:.15}),30);
    P.maleta = new Many(B().box(.42,.5,.2,0,.06,0,'#ffffff',{r:.06,dark:.2}).box(.44,.05,.22,0,.2,0,'#fff3d6',{r:.01}).box(.44,.05,.22,0,.4,0,'#fff3d6',{r:.01}).box(.18,.05,.05,0,.6,0,'#5b3a29',{r:.02}),30);
    P.brocha = new Many(B().cyl(.03,.03,.4,0,-.7,.1,'#a56b3f',{n:6}).box(.2,.14,.07,0,-.82,.1,'#ffc93c',{r:.02}),2);
    P.martillo = new Many(B().cyl(.03,.03,.5,0,-.8,.08,'#a56b3f',{n:6}).box(.12,.12,.28,0,-.84,.08,'#7c8696',{r:.03}),2);
    P.zz = new Many(B().ball(.09,0,0,0,'#ffffff',{lod:1}),30,false); P.hoja = new Many(B().box(.12,.02,.12,0,0,0,'#ffffff',{r:.01}),120,false);
    P.flecha = new Many(B().como(12).add(new T.ConeGeometry(.24,.42,14),xf(0,0,0,Math.PI),'#ffc93c').cyl(.09,.09,.3,0,.2,0,'#ffc93c',{n:10}),2,false);
    P.guia = new Many(B().como(12).box(.12,.03,.34,-.09,0,0,'#fff3c0',{r:.01,ry:.6}).box(.12,.03,.34,.09,0,0,'#fff3c0',{r:.01,ry:-.6}),30,false);
    P.estrella = new Many(B().ball(.12,0,0,0,'#ffc93c',{lod:3}),30,false);
    P.gato = new Many(B().como(17).ball(.24,0,.26,0,'#ffffff',{lod:1,sz:1.35}).ball(.19,0,.52,.28,'#ffffff',{lod:1}).add(new T.ConeGeometry(.07,.15,6),xf(-.1,.71,.28),'#ffffff').add(new T.ConeGeometry(.07,.15,6),xf(.1,.71,.28),'#ffffff').ball(.03,-.07,.55,.46,'#2b1d18').ball(.03,.07,.55,.46,'#2b1d18').cyl(.045,.035,.5,0,.3,-.36,'#ffffff',{n:7,rx:-.5}).box(.07,.2,.07,-.1,0,.18,'#ffffff',{r:.02}).box(.07,.2,.07,.1,0,.18,'#ffffff',{r:.02}).box(.07,.2,.07,-.1,0,-.18,'#ffffff',{r:.02}).box(.07,.2,.07,.1,0,-.18,'#ffffff',{r:.02}),2);
  }
  const base = M4(), loc = M4(), out = M4();
  const part = (p,c,x=0,y=0,z=0,rx=0,rz=0) => { loc.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,0,rz)),_s.set(1,1,1)); p.put(out.multiplyMatrices(base,loc),c); };
  // o: colores, `sleep` tumbado (con la y de la cama), `sit` sentado, `cheer` brazos arriba, `hold` manos delante, `wave` saluda
  function persona(x,y,z,a,ph,go,o) {
    if (o.sleep) base.compose(_p.set(x,y+Math.sin(time*2)*.015,z),_q.setFromEuler(_e.set(-Math.PI/2,a,0,'YXZ')),_s.setScalar(o.s||1));
    else base.compose(_p.set(x,y+Math.abs(Math.sin(ph))*.07*go+Math.sin(time*2.4+x)*.012+(o.sit?.02:0),z),_q.setFromEuler(_e.set(go*.08+(o.lean||0),a,Math.sin(ph)*.04*go,'YXZ')),_s.setScalar(o.s||1));
    const sw = Math.sin(ph)*.85*go; part(P.body,o.shirt); part(P.head,o.skin); if (!o.sleep&&(time*.9+x*.37)%3.4>.13) part(P.eyes,'#fff'); if (o.w) part(P.lash,'#fff'); part(o.w?P.long:P.short,o.hair); part(P.cejas,o.hair); part(P.boca,'#fff'); part(o.hero?P.panuelo:P.cuello,'#fff'); if (o.w&&!o.hero) part(P.falda,o.pants);
    for (const s of [-1,1]) part(P.leg,o.pants,s*.15,.46,0,o.sit?-1.45:s<0?sw:-sw);
    for (const s of [-1,1]) { let rx = o.hold||o.sit ? -1.05 : s*sw*.8, rz = s*(o.cheer?2.6:.18); if (o.wave&&s>0) { rx = -.2; rz = 2.5+Math.sin(time*9)*.3; } if (o.work) { rx = -1.3+Math.sin(time*11+s)*.4; rz = s*.1; } part(P.arm,o.shirt,s*.35,.98,0,rx,rz); part(P.hand,o.skin,s*.35,.98,0,rx,rz); if (o.work&&s>0&&o.tool) part(P[o.tool],'#fff',.35,.98,0,rx,rz); }
    if (o.hero) part(P.bib,PANTS[0]);
  }
  const crowd = {}, gente = n => crowd[n] ||= {skin:SKIN[(n*5+(n>>2))%6], hair:HAIR[(n*7+(n>>3))%6], shirt:['#e2574c','#ffc93c','#58b947','#3f9bbf','#ff8fb4','#b48cf2','#ff9a4d'][n%7], pants:PANTS[(n>>2)%4], w:(n>>1)%2, s:.9+(n%5)*.03};

  // ---- Luz, cámara y dibujo ----
  const mix = (o,a,b,k) => o.copy(col(a)).lerp(col(b),k), lerp = (a,b,k) => a+(b-a)*k;
  // ---- Cielo que se refleja, oclusión vista desde arriba y acabado de la imagen (HDR, resplandor, curva de cine) ----
  let rtE, rtF = [], rtO = [], quad, qs, qc, pide = 1, flor = 1, env; const tela = {};
  const paso = (fs,u) => new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy,0.,1.); }',fragmentShader:'varying vec2 v; '+fs,depthTest:false,depthWrite:false,toneMapped:false});
  const pasa = (m,rt) => { quad.material = m; ren.setRenderTarget(rt); ren.render(qs,qc); };
  function cielos() {
    const s = new T.Scene(), m = new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 d; void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = mix(vec3(1.25,1.12,.95),vec3(.30,.52,.98),smoothstep(0.,.75,y)); c = mix(c,vec3(1.7),smoothstep(.55,.9,sin(n.x*5.+n.z*3.)*sin(n.z*6.-n.x*2.)*.5+.5)*smoothstep(.1,.5,y)*.55); c = mix(vec3(.20,.21,.10),c,smoothstep(-.12,.06,y)); c += vec3(9.,7.6,5.4)*pow(max(0.,dot(n,normalize(vec3(-9.,19.,8.)))),90.); gl_FragColor = vec4(c,1.); }`}), g = new T.PMREMGenerator(ren);
    s.add(new T.Mesh(new T.SphereGeometry(10,32,20),m)); env = g.fromScene(s,.02).texture; scene.environment = env;
  }
  function acabado() {
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1,1,1,-1,0,1); quad = new T.Mesh(new T.PlaneGeometry(2,2)); quad.frustumCulled = false; qs.add(quad); const u = () => ({t:{value:null},d:{value:new T.Vector2()}});
    tela.brillo = paso('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = vec3(0.); for (int i=0;i<4;i++) c += min(vec3(8.),texture2D(t,v+d*(vec2(i&1,i>>1)*2.-1.)).rgb)*.25; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(.95,2.1,l),1.); }',u());
    tela.borra = paso('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t,v).rgb*.227; c += (texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316+(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703; gl_FragColor = vec4(c,1.); }',u());
    tela.fin = paso(`uniform sampler2D t,b1,b2; uniform float n,s,f,g; uniform vec2 d;
      vec3 aces(vec3 x){ x = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a = x*(x+.0245786)-.000090537, b = x*(.983729*x+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      void main(){ vec3 c = texture2D(t,v).rgb; vec3 bl = f>.5 ? texture2D(b1,v).rgb*.5+texture2D(b2,v).rgb*.6 : vec3(0.); c += bl; vec2 q = v-.5; c *= mix(vec3(1.),vec3(1.15,.92,.84),s)*mix(vec3(1.),vec3(.95,1.,1.08),n)*(1.-dot(q,q)*.42); c = aces(c*mix(1.28,1.5,n)); float y = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(y),c,1.08); c = mix(c*vec3(.95,.99,1.06),c*vec3(1.025,1.,.965),smoothstep(.05,.6,y));
        c = mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(.41667))-.055,step(.0031308,c)); c += (fract(sin(dot(gl_FragCoord.xy+g,vec2(12.9898,78.233)))*43758.5453)-.5)*.016; gl_FragColor = vec4(c,1.); }`,{t:{value:null},b1:{value:null},b2:{value:null},n:U.uN,s:{value:0},f:{value:1},g:{value:0},d:{value:new T.Vector2()}});
    const o = {type:T.UnsignedByteType,depthBuffer:true}; rtO = [new T.WebGLRenderTarget(1024,1024,o),new T.WebGLRenderTarget(512,512,{depthBuffer:false}),new T.WebGLRenderTarget(512,512,{depthBuffer:false})]; U.uO.value = rtO[2].texture;
    tela.alto = new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying float y; void main(){ vec4 p = modelMatrix*vec4(position,1.); y = p.y; gl_Position = projectionMatrix*viewMatrix*p; }',fragmentShader:'varying float y; void main(){ gl_FragColor = vec4(vec3(clamp(min(y,1.25)/2.5,0.,1.)),1.); }'});
    tela.suave = paso('uniform sampler2D t; uniform vec2 d; uniform float k; void main(){ vec2 s = vec2(0.); float w = 0.; for (int i=-7;i<=7;i++) { float x = float(i)/7., g = exp(-x*x*2.6); vec4 a = texture2D(t,v+d*x*.32), b = texture2D(t,v+d*x*1.05); s += g*vec2(a.r,k>.5?b.g:b.r); w += g; } gl_FragColor = vec4(s/w,0.,1.); }',{t:{value:null},d:{value:new T.Vector2()},k:{value:0}});
    tela.cam = new T.OrthographicCamera(-AOL/2,AOL/2,AOL/2,-AOL/2,1,60); tela.cam.position.set(AOX+AOL/2,40,AOZ+AOL/2); tela.cam.up.set(0,0,-1); tela.cam.lookAt(AOX+AOL/2,0,AOZ+AOL/2);
  }
  const ocluye = () => { pide = 1; };
  function hornea() { // alturas de lo que no se mueve, vistas desde arriba y emborronadas: sombra de contacto
    pide = 0; const v = scene.children.map(o => o.visible), fo = scene.background, en = scene.environment; for (const o of scene.children) if (o===actors||o.userData.tapa) o.visible = false; scene.background = null; scene.environment = null; scene.overrideMaterial = tela.alto; const au = ren.shadowMap.autoUpdate, nu = ren.shadowMap.needsUpdate; ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = false; const sc = scene.children.map(o => o.scale.y); 
    ren.setRenderTarget(rtO[0]); ren.setClearColor(0,1); ren.clear(); ren.render(scene,tela.cam); scene.overrideMaterial = null; scene.background = fo; scene.environment = en; scene.children.forEach((o,i) => { o.visible = v[i]; }); const s = tela.suave.uniforms; s.t.value = rtO[0].texture; s.d.value.set(1/AOL,0); s.k.value = 0; pasa(tela.suave,rtO[1]); s.t.value = rtO[1].texture; s.d.value.set(0,1/AOL); s.k.value = 1; pasa(tela.suave,rtO[2]); ren.setRenderTarget(null); ren.shadowMap.autoUpdate = au; ren.shadowMap.needsUpdate = nu;
  }
  // Hierba con volumen: matas repartidas donde `libre` lo permite, en cuadros que solo se dibujan si se ven
  const prados = []; function cesped(libre,x0,z0,x1,z1,den) {
    const b = new Build().como(16), n = 6; for (let i=0;i<n;i++) { const a = i*2.4, l = .13+hz(i,4)*.13, r = .03+hz(i,7)*.07, x = Math.cos(a)*r, z = Math.sin(a)*r, w = .013, cx = Math.cos(a+1.4)*w, cz = Math.sin(a+1.4)*w, bx = Math.cos(a)*l*.42, bz = Math.sin(a)*l*.42, k = b.p.length/3; for (const [px,py,pz] of [[x-cx,0,z-cz],[x+cx,0,z+cz],[x+bx*.4-cx*.8,l*.6,z+bz*.4-cz*.8],[x+bx*.4+cx*.8,l*.6,z+bz*.4+cz*.8],[x+bx,l,z+bz]]) { b.p.push(px,py,pz); b.n.push(Math.cos(a),.5,Math.sin(a)); b.c.push(1,1,1); b.h.push(16+hz(i,2)*.9); } b.i.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4); }
    const geo = b.mesh(mat,false).geometry, L = 5, base2 = ['#83bf4c','#8cc455','#79b545','#98c65a'];
    for (let X=x0;X<x1;X+=L) for (let Z=z0;Z<z1;Z+=L) { const at = [], q = Math.round(L*L*den); for (let i=0;i<q;i++) { const x = X+rnd()*L, z = Z+rnd()*L; if (x<x1&&z<z1&&libre(x,z)) at.push([x,z]); } if (!at.length) continue; const o = new T.InstancedMesh(geo,mat,at.length); at.forEach(([x,z],i) => { const s = .75+rnd()*.7; o.setMatrixAt(i,xf(x,0,z,0,rnd()*6.28,0,s,s*(.8+rnd()*.5),s)); o.setColorAt(i,col(base2[i%4])); }); o.receiveShadow = true; o.castShadow = false; o.userData.tapa = 1; o.computeBoundingSphere(); o.userData.n = at.length; scene.add(o); prados.push(o); }
  }
  function init(canvas) {
    ren = new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; cam = new T.PerspectiveCamera(28,1,4,110); scene = new T.Scene(); scene.background = new T.Color('#8fd050'); actors = new T.Group(); scene.add(actors); mat = pintura(); cielos(); acabado();
    hemi = new T.HemisphereLight('#dcebff','#b3a27a',.5); sun = new T.DirectionalLight('#fff1d2',3.1); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera,{left:-11,right:11,top:19,bottom:-13,near:1,far:60}); sun.shadow.normalBias = .035; sun.shadow.bias = -.0005; scene.add(hemi,sun,sun.target); piezas(); guardaSombras();
  }
  // ---- Tiempo: lluvia, niebla y atardecer. Lo pone el juego; aquí se dibuja ----
  const tiempo = {ll:0,ni:0,mo:0,ro:1}; let agua3 = null;
  function llovizna() { const N = 620, M = 240, mk = (n,quad,vs) => { const g = new T.InstancedBufferGeometry(), a = new Float32Array(n*3); for (let i=0;i<a.length;i++) a[i] = Math.random(); g.setAttribute('position',new T.Float32BufferAttribute(quad,3)); g.setIndex([0,1,2,2,1,3]); g.setAttribute('o',new T.InstancedBufferAttribute(a,3)); g.instanceCount = n; const m = new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,vertexShader:'attribute vec3 o; uniform float uT,uLl,uOut; uniform vec3 uC; varying vec2 v; varying float k; float casa(vec2 p){ return max(step(-9.3,p.x)*step(p.x,4.8)*step(-6.3,p.y)*step(p.y,3.6),step(5.7,p.x)*step(p.x,19.2)*step(-6.3,p.y)*step(p.y,2.6)); }'+vs,fragmentShader:'uniform float uLl,uN; varying vec2 v; varying float k; void main(){ float a = TRAZO; gl_FragColor = vec4(mix(vec3(.86,.93,1.),vec3(.34,.42,.6),uN),a*uLl*k); }'.replace('TRAZO',n===N?'.42*(1.-abs(v.x)*1.6)*smoothstep(0.,.5,v.y)':'.5*smoothstep(.55,.8,length(v))*(1.-smoothstep(.85,1.,length(v)))')})); m.frustumCulled = false; m.castShadow = false; m.renderOrder = 5; return m; };
    const G = new T.Group(); G.add(mk(N,[-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],'void main(){ v = position.xy; float al = mix(2.6,12.,uOut), y = fract(o.y-uT*(1.5+.5*o.x)*mix(2.,1.,uOut)); vec2 p = uC.xz+mod(vec2(o.x*26.,o.z*30.)-uC.xz,vec2(26.,30.))-vec2(13.,17.); k = step(fract(o.x*37.+o.z*11.),uLl)*(uOut>.5 ? 1. : 1.-casa(p)); gl_Position = projectionMatrix*viewMatrix*vec4(p.x+position.x*.03+(y*al+position.y*.75)*.09,uC.y+y*al+position.y*.75,p.y,1.); }'),
      mk(M,[-1,0,-1,1,0,-1,-1,0,1,1,0,1],'void main(){ v = position.xz; float t = uT*1.9+o.y*9., f = fract(t), c = floor(t); vec2 h = fract(vec2(o.x+c*.37,o.z+c*.71)), p = uC.xz+mod(h*vec2(24.,26.)-uC.xz,vec2(24.,26.))-vec2(12.,14.); k = (1.-f)*(1.-casa(p)); float r = .04+.2*f; gl_Position = projectionMatrix*viewMatrix*vec4(p.x+position.x*r,uC.y+.1,p.y+position.z*r,1.); }')); scene.add(G); G.userData.tapa = 1; return G; }
  // h: hora del día, de 0 a 24
  function cielo(h) {
    const s = t => t*t*(3-2*t), cl = v => Math.max(0,Math.min(1,v)); noche = s(h<12 ? 1-cl((h-5.8)/1.6) : cl((h-19.6)/2)); const d = h<12 ? cl(1-Math.abs(h-7.4)/1.8) : cl(1-Math.abs(h-19.4)/2); U.uN.value = noche;
    mix(hemi.color,'#dcebff','#7f97ff',noche); mix(hemi.groundColor,'#b8a888','#4d5a86',noche); hemi.intensity = lerp(.45,.4,noche); mat.envMapIntensity = lerp(.62,.2,noche); mix(sun.color,'#fff0d0','#9dbdff',noche); sun.color.lerp(col('#ff8a3c'),d*.6*(1-noche)); sun.intensity = lerp(3.9,1.1,noche); mix(scene.background,'#7dbb48','#17344f',noche);
    const nu = Math.max(tiempo.ll,tiempo.ni*.75), at = h>12 ? d*(1-noche*.6)*tiempo.ro*(1-nu*.85) : 0; hemi.color.lerp(col('#ff9c86'),Math.min(.55,at*.42)); hemi.color.lerp(col(noche>.5?'#5f6f9a':'#c3cdd8'),nu*.6); sun.color.lerp(col('#ff6f45'),Math.min(.5,at*.38)); sun.color.lerp(col('#c9d4e0'),nu*.6*(1-noche)); sun.intensity *= 1-.7*nu; hemi.intensity *= 1+.5*nu*(1-noche); mat.envMapIntensity *= 1-.3*nu; tela.fin.uniforms.s.value = Math.min(1,at*.75); U.uM.value = tiempo.mo; U.uF.value = tiempo.ni; U.uLl.value = tiempo.ll; if (tiempo.ll>.01) agua3 ||= llovizna(); if (agua3) agua3.visible = tiempo.ll>.01;
    alba = h<13 ? -1 : 1; bajo = cl(Math.max(d*.9,Math.abs(h-13)/9)); 
  }
  let alba = -1, bajo = 0;
  function resize(w,h) {
    W = w; H = h; ren.setPixelRatio(Math.min(devicePixelRatio||1,dpr)); ren.setSize(w,h,false); cam.aspect = w/h; view.snap = 1; const r = ren.getPixelRatio(), a = Math.max(1,Math.floor(w*r)), b = Math.max(1,Math.floor(h*r)); rtE?.dispose(); rtF.forEach(x => x.dispose());
    const ok = ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float'), o = {type:ok?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false}; rtE = new T.WebGLRenderTarget(a,b,{type:o.type,samples:4}); rtF = [4,4,16,16].map(k => new T.WebGLRenderTarget(Math.max(1,a/k|0),Math.max(1,b/k|0),o));
  }
  // La sombra de lo que no se mueve se guarda y solo se rehace si cambia algo; encima se dibuja, a cada imagen, la de la gente. Se ve igual y cuesta mucho menos
  let quieta = null, llaveS = NaN, hechaS = 0; function guardaSombras() {
    const sm = ren.shadowMap, f0 = sm.render, gl = ren.getContext(), fb = t => ren.properties.get(t).__webglFramebuffer, copia = (de,a) => { gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb(de)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb(a)); gl.blitFramebuffer(0,0,2048,2048,0,0,2048,2048,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST); };
    sm.render = (L,s,c) => {
      if (!sm.enabled||!sm.needsUpdate||L[0]!==sun) return f0.call(sm,L,s,c);
      let k = sun.position.x*7+sun.position.y*131+sun.position.z*1777; for (const o of s.children) if (o!==actors&&o.isObject3D) k = (k*1.0000931+o.id*(o.visible?3:1)*.137+o.scale.y*2.71+o.position.y*.93)%1e7;
      if (k!==llaveS||!quieta) { hechaS++; actors.visible = false; f0.call(sm,L,s,c); actors.visible = true; const map = sun.shadow.map; if (!quieta) { quieta = new T.WebGLRenderTarget(2048,2048,{minFilter:map.texture.minFilter,magFilter:map.texture.magFilter}); quieta.texture.generateMipmaps = false; } const rt = ren.getRenderTarget(); ren.setRenderTarget(quieta); ren.setRenderTarget(map); copia(map,quieta); gl.bindFramebuffer(gl.FRAMEBUFFER,fb(map)); ren.setRenderTarget(rt); llaveS = k; sm.needsUpdate = true; }
      const v = s.children.map(o => o.visible); for (const o of s.children) if (o!==actors&&!o.isLight) o.visible = false; ren.clear = () => { const map = sun.shadow.map; copia(quieta,map); gl.bindFramebuffer(gl.FRAMEBUFFER,fb(map)); }; try { f0.call(sm,L,s,c); } finally { delete ren.clear; if (ren.clear!==limpia) ren.clear = limpia; } s.children.forEach((o,i) => { o.visible = v[i]; });
    }; const limpia = ren.clear;
  }
  let tick = 0, media = 0;
  function dibuja(dt,fx,fz,zoom=1) {
    time += dt; U.uT.value = time; const k = view.snap ? 1 : 1-Math.exp(-dt*6); view.snap = 0; view.x += (fx-view.x)*k; view.z += (fz-view.z)*k;
    const t = Math.tan(14*Math.PI/180), D = Math.max(23,Math.min(44,9.2/2/(t*cam.aspect)))*zoom; view.o = (view.o||0)+((view.out?1:0)-(view.o||0))*(view.snap2 ? 1 : 1-Math.exp(-dt*4)); view.snap2 = 0; const o = view.o, a = .9-.37*o; view.D ||= D; view.D += (D-view.D)*k; const d = view.D;
    view.w = d*t*cam.aspect+3.5; view.n = d*(.42+.75*o)+4; view.s = d*.36+4; cam.position.set(view.x,Math.sin(a)*d,view.z+Math.cos(a)*d); cam.lookAt(view.x,.4,view.z); U.uD.value = d; U.uOut.value = o>.5?1:0; U.uC.value.set(view.x,view.suelo||0,view.z); cam.updateProjectionMatrix();
    const sx = Math.round(view.x*2)/2, sz = Math.round(view.z*2)/2; const bj = Math.round(bajo*160)/160; sun.position.set(sx-9-bj*3,19-bj*5,sz+8); sun.target.position.set(sx,0,sz); for (const m of Many.all) m.end();
    if (pide) hornea(); ren.shadowMap.autoUpdate = false; if (media===0||++tick%2===0) ren.shadowMap.needsUpdate = true; ren.setRenderTarget(rtE); ren.render(scene,cam);
    const F = tela.fin.uniforms; if (flor) { const B = tela.brillo.uniforms, G = tela.borra.uniforms, bl = (a,b,x,y) => { G.t.value = a.texture; G.d.value.set(x/b.width,y/b.height); pasa(tela.borra,b); }; B.t.value = rtE.texture; B.d.value.set(1/rtE.width,1/rtE.height); pasa(tela.brillo,rtF[0]); bl(rtF[0],rtF[1],1,0); bl(rtF[1],rtF[0],0,1); bl(rtF[0],rtF[2],1,0); bl(rtF[2],rtF[3],0,1); bl(rtF[3],rtF[2],1,0); bl(rtF[2],rtF[3],0,1); F.b1.value = rtF[0].texture; F.b2.value = rtF[3].texture; }
    F.t.value = rtE.texture; F.f.value = flor; F.g.value = time%7; pasa(tela.fin,null);
  }
  // ---- Fotos para los minijuegos: la misma luz, sombras y revelado que el juego, en un lienzo. Sin `fondo`, transparente ----
  let est = null, revela = null; function foto(cosas,c,w,h,o={}) {
    if (!est) { const s = new T.Scene(), l = new T.DirectionalLight('#fff0d4',3.3), hm = new T.HemisphereLight('#eaf2ff','#c9ab86',.75); l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.normalBias = .03; l.shadow.bias = -.0006; l.shadow.radius = 3; s.add(l,l.target,hm); est = {s,l,cam:new T.PerspectiveCamera(30,1,.1,80)}; s.environment = env;
      revela = paso('uniform sampler2D t; uniform float e; vec3 aces(vec3 x){ x = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a = x*(x+.0245786)-.000090537, b = x*(.983729*x+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); } void main(){ vec4 k = texture2D(t,v); float a = clamp(k.a,0.,1.); vec3 c = aces(k.rgb/max(a,.004)*e); float y = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(y),c,1.1); c = mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(.41667))-.055,step(.0031308,c)); gl_FragColor = vec4(c,a); }',{t:{value:null},e:{value:1.35}}); revela.transparent = false; revela.blending = T.NoBlending; }
    const {s,l,cam:k} = est, R2 = c.r||4; k.fov = c.f||30; k.aspect = w/h; k.position.set(...c.p); k.up.set(...(c.u||[0,1,0])); k.lookAt(...c.m); k.updateProjectionMatrix(); k.updateMatrixWorld(); const L = o.luz||[-3,6,4]; l.target.position.set(...c.m); l.position.set(c.m[0]+L[0]*R2/3,c.m[1]+L[1]*R2/3,c.m[2]+L[2]*R2/3); Object.assign(l.shadow.camera,{left:-R2,right:R2,top:R2,bottom:-R2,near:.1,far:R2*8}); l.shadow.camera.updateProjectionMatrix(); s.background = o.fondo ? new T.Color(o.fondo) : null; s.add(...cosas);
    const v0 = [U.uFoto.value,U.uN.value,mat.envMapIntensity,ren.getClearAlpha(),ren.shadowMap.autoUpdate,ren.shadowMap.needsUpdate], hf = ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float'), a = new T.WebGLRenderTarget(w,h,{type:hf?T.HalfFloatType:T.UnsignedByteType,samples:4}), b = new T.WebGLRenderTarget(w,h,{depthBuffer:false}), px = new Uint8Array(w*h*4);
    U.uFoto.value = 1; U.uN.value = 0; mat.envMapIntensity = .7; ren.shadowMap.autoUpdate = false; ren.shadowMap.needsUpdate = true; ren.setClearColor(0,0); ren.setRenderTarget(a); ren.clear(); ren.render(s,k); revela.uniforms.t.value = a.texture; pasa(revela,b); ren.readRenderTargetPixels(b,0,0,w,h,px); ren.setRenderTarget(null); a.dispose(); b.dispose(); s.remove(...cosas); U.uFoto.value = v0[0]; U.uN.value = v0[1]; mat.envMapIntensity = v0[2]; ren.setClearAlpha(v0[3]); ren.shadowMap.autoUpdate = v0[4]; ren.shadowMap.needsUpdate = true;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w,h); for (let y=0;y<h;y++) im.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4); x.putImageData(im,0,0); const kk = k.clone(); cv.en = (X,Y,Z) => { const q = new T.Vector3(X,Y,Z).project(kk); return [(q.x+1)/2,(1-q.y)/2]; }; return cv;
  }
  // Una o varias personas, de frente. L: [aspecto,x,giro,escala]
  function posan(L,c,w,h,o) { for (const m of Many.all) m.n = 0; const v = {...view}, t0 = time; Object.assign(view,{x:0,z:0,w:50,n:50,s:50}); time = 1; for (const [k,x,a,s,q] of L) persona(x,0,0,a||0,0,0,{...k,s:s||k.s,...q}); for (const m of Many.all) m.end(); scene.remove(actors); const r = foto([actors],c,w,h,o); scene.add(actors); Object.assign(view,v); time = t0; return r; }
  let escalon = 0; function aligera() { const E = [() => { dpr = 1.6; },() => { media = 1; },() => { for (const o of prados) o.count = o.userData.n>>1; },() => { dpr = 1.3; },() => { flor = 0; },() => { for (const o of prados) o.visible = false; dpr = 1.1; },() => { mat.defines.NIVEL = 0; mat.needsUpdate = true; },() => { ren.shadowMap.enabled = false; mat.needsUpdate = true; }]; if (escalon>=E.length) return; E[escalon++](); resize(W,H); }
  const pantalla = (x,y,z) => { _v.set(x,y,z).project(cam); return {x:(_v.x+1)/2*W,y:(1-_v.y)/2*H,v:_v.z<1}; };
  return {tiempo,prados,foto,posan,T,Build,Many,P,xf,col,rnd,pick,view,init,resize,dibuja,cielo,luces,persona,gente,pantalla,aligera,ocluye,cesped,U,tree,pine,bush,flower,fence,windowAt,rboxGeo,SKIN,HAIR,PANTS,get scene() { return scene; },get mat() { return mat; },get time() { return time; },get noche() { return noche; },get hechaS() { return hechaS; },get ren() { return ren; }};
})();
