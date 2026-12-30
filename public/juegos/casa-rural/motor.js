// Motor: constructor de mallas, material con texturas, cámara, luz del día y gente. Viene de Mi corral, con sombreado nuevo.
const Motor = (() => {
  const T = THREE, C = {}, col = c => C[c] || (C[c] = new T.Color(c)), M4 = () => new T.Matrix4();
  const _m = M4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _v = new T.Vector3();
  const xf = (x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx) => _m.compose(_p.set(x,y,z), _q.setFromEuler(_e.set(rx,ry,rz,'YXZ')), _s.set(sx,sy,sz));
  let ren, cam, scene, sun, hemi, mat, actors, W = 1, H = 1, dpr = 2, time = 0, noche = 0;
  const view = {x:0,z:0,snap:1,w:9,n:16,s:11};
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
  const OJO = 6, U = {uT:{value:0},uN:{value:0},uRes:{value:new T.Vector2(1,1)},uR:{value:null},uL:{value:Array.from({length:OJO},() => new T.Vector4(0,-99,0,0))}};
  // Suelo de hierba, vetas, brillo de borde, faroles de noche y color final. NIVEL 0: sin texturas, para móviles justos
  function pintura() {
    U.uR.value = ruido(); const m = new T.MeshLambertMaterial({vertexColors:true}); m.defines = {NIVEL:1};
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms,U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>',`#include <common>
        attribute float hoja; uniform float uT; varying vec3 vW,vG,vR; varying float vH;`).replace('#include <project_vertex>',`vR = color; vH = hoja; vec3 oN = normal; vec4 w4 = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w4 = instanceMatrix*w4; oN = mat3(instanceMatrix)*oN;
        #endif
        w4 = modelMatrix*w4; vG = normalize(mat3(modelMatrix)*oN); vW = w4.xyz;
        if (hoja>.5) { float k = clamp(w4.y-.1,0.,2.4)*.03; transformed.x += sin(uT*1.7+w4.x*.7+w4.z*.4)*k; transformed.z += cos(uT*1.3+w4.x*.5+w4.z*.8)*k*.6; }
        #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>',`#include <common>
        uniform float uT,uN; uniform vec4 uL[${OJO}]; uniform vec2 uRes; uniform sampler2D uR; varying vec3 vW,vG,vR; varying float vH;
        float vn(vec2 p){return texture2D(uR,p*.03125).r;} float fb(vec2 p){return texture2D(uR,p*.0625).g;}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 c = diffuseColor.rgb; bool plano = false, verde = vH>.5;
        #if NIVEL>0
        #ifndef USE_INSTANCING
          plano = vG.y>.9&&vW.y<.075; vec2 q = vW.xz;
          if (plano) { bool g0 = vR.g>vR.r*1.12&&vR.g>vR.b*1.7; verde = g0;
            if (g0) { float g = fb(q*.35), f = vn(vec2(q.x*13.+vn(q*3.)*3.,q.y*4.5)); c *= 1.-.16*smoothstep(.5,.72,fb(q*1.7+5.)); c = mix(c,vec3(dot(c,vec3(.33))),.12)*mix(vec3(.62,.76,.62),vec3(1.05,1.02,.9),smoothstep(.28,.7,g))*(.86+.26*f); }
            else c *= mix(vec3(.80,.76,.72),vec3(1.04,1.03,1.),smoothstep(.25,.72,fb(q*.8)))*(.93+.12*vn(q*9.)); }
          else if (!verde) { vec3 an = abs(vG); vec2 u = an.y>.6 ? vW.xz : an.x>an.z ? vW.zy : vW.xy; if (an.y>.6) u = u.yx;
            if (vR.r>vR.g*1.3&&vR.g>vR.b*1.25&&vR.g>.05) c *= .78+.28*vn(vec2(u.x*1.6,u.y*17.)+vn(u*2.)*2.5)+.12*vn(vec2(u.x*3.,u.y*46.)); // madera
            else if (vR.r>vR.g*2.) c *= .8+.3*fb(u*vec2(2.6,5.)); // teja
            else if (abs(vR.r-vR.g)<.1&&vR.r<.6) c *= .74+.42*fb(u*5.);
            else c *= .94+.09*fb(u*vec2(3.,7.)); }
        #endif
        if (verde&&!plano) { vec2 a = vW.xz*4.6+vec2(vW.y*3.1,-vW.y*2.3); c = c*(.93+.14*vn(a*2.3+4.))*mix(vec3(.88,.95,.98),vec3(1.12,1.06,.86),clamp(vG.y*.5+.5,0.,1.)); }
        c *= mix(vec3(1.),vec3(.72,.78,.88),smoothstep(.52,.64,fb(vW.xz*.075+vec2(uT*.022,uT*.012)))*(1.-uN)*step(7.,abs(vW.x+vW.z*.0)+max(0.,vW.z-1.)*2.)); // nubes, solo fuera
        #endif
        diffuseColor.rgb = c;`)
      .replace('#include <opaque_fragment>',`
        if (uN>.01) { vec3 lz = vec3(0.); for (int i=0;i<${OJO};i++) { vec3 d = uL[i].xyz-vW; float l2 = dot(d,d); lz += (.4+.6*max(0.,dot(d,vG)*inversesqrt(l2)))*uL[i].w/(1.+l2*.2); } outgoingLight = outgoingLight*mix(vec3(1.),vec3(.52,.68,1.08),uN)+diffuseColor.rgb*lz*vec3(1.2,.78,.38)*.62*uN; }
        #include <opaque_fragment>
        vec3 k = gl_FragColor.rgb; if (!plano) k *= mix(vec3(.72,.7,.78),vec3(1.),smoothstep(-.02,.5,vW.y+clamp(vG.y,0.,1.)*.45));
        #if NIVEL>0
          if (!plano) { float ri = 1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.); ri *= ri*sqrt(ri); k += ri*(.25+.75*clamp(vG.y+.3,0.,1.))*mix(vec3(.28,.2,.1),vec3(.1,.13,.24),uN)*(k+.25); }
        #endif
        vec2 uv = gl_FragCoord.xy/uRes-.5; k *= mix(vec3(1.1,1.03,.92),vec3(1.),uN); if (verde) k *= vec3(.86,.95,.98); k *= 1.-dot(uv,uv)*.3;
        float y = dot(k,vec3(.2126,.7152,.0722)); k = mix(vec3(y),k,1.12); k = mix(k*vec3(.78,.9,1.18),k*vec3(1.05,1.,.94),smoothstep(.03,.42,y)); gl_FragColor.rgb = k*(1.+k*.16)/(1.+k*.30);`);
    }; return m;
  }
  function luces(L) { const o = L.map(l => [l,Math.hypot(l[0]-view.x,l[2]-view.z)]).sort((a,b) => a[1]-b[1]); U.uL.value.forEach((v,i) => { const l = o[i]; l ? v.set(l[0][0],l[0][1],l[0][2],l[0][3]??1) : v.set(0,-99,0,0); }); }
  const bultos = {}; function bulto(v,det) {
    const id = v+'|'+det; if (bultos[id]) return bultos[id]; const g = new T.IcosahedronGeometry(1,det), p = g.attributes.position, M = det>3 ? 44 : 26, an = det>3 ? .36 : .47, D = Array.from({length:M},(_,i) => { const t = Math.acos(1-2*(i+.5)/M), a = i*2.4+v; return [Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)]; });
    const at = new Map(), P2 = [], K = [], ix = []; for (let i=0;i<p.count;i++) { _v.fromBufferAttribute(p,i).normalize(); const h = [_v.x,_v.y,_v.z].map(a => Math.round(a*999)).join(); if (!at.has(h)) { let m = -1; for (const d of D) m = Math.max(m,_v.x*d[0]+_v.y*d[1]+_v.z*d[2]); const k = Math.sqrt(Math.max(0,1-Math.pow(Math.acos(Math.min(1,m))/an,2))); at.set(h,K.length); K.push(k); const l = .8+.26*k; P2.push(_v.x*l,_v.y*l,_v.z*l); } ix.push(at.get(h)); }
    const o = new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(P2,3)); o.setIndex(ix); o.computeVertexNormals(); o.userData.k = K; return bultos[id] = o;
  }
  function copa(b,r,x,y,z,c,o={}) {
    const g = bulto(Math.floor(Math.abs(x*7+z*3+y*5))%3,r>=.8?5:r>=.5?4:r>=.3?3:2), i0 = b.c.length, k = g.userData.k, p = g.attributes.position; b.add(g,xf(x,y,z,o.rx||0,(o.sx||1)===(o.sz||1)?(x*3+z)%6:0,o.rz||0,r*1.02*(o.sx||1),r*1.02*(o.sy||1),r*1.02*(o.sz||1)),c,o.dark||0,1);
    for (let i=0;i<k.length;i++) { const f = .5+.62*k[i]+.12*Math.max(0,p.getY(i)); b.c[i0+i*3] *= f*(1+.12*k[i]); b.c[i0+i*3+1] *= f; b.c[i0+i*3+2] *= f; } return b;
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
    b.cyl(.16*s,.13*s,.7*s,x,0,z,'#7c4f31',{n:6}); [['#3f8f4a',1,.5],['#4a9d52',.8,1.25],['#58ad5d',.56,1.95]].forEach(([c,r,y]) => b.cyl(r*s,.08*s,1.1*s,x,y*s,z,c,{n:9,dark:.2})); }
  function bush(b,x,z,s=1,f) { const g = pick(['#69b53f','#5aa63a']); pz.copa(b,.42*s,x,.28*s,z,g,{dark:.25}); pz.copa(b,.32*s,x+.36*s,.22*s,z+.08*s,g,{dark:.25}); if (f) for (let i=0;i<4;i++) b.ball(.07*s,x+(rnd()-.4)*.7*s,(.45+rnd()*.2)*s,z+.22*s,f,{lod:1}); }
  function flower(b,x,z,c) { b.cyl(.02,.02,.22,x,0,z,'#5fa83a',{n:4}); b.ball(.09,x,.26,z,c,{lod:1,sy:.6}); b.ball(.045,x,.3,z,'#ffd84a',{lod:1}); }
  function fence(b,x0,z0,x1,z1,c='#fffaf0') { if (Build.valla&&c!=='#d9a566') c = Build.valla; const l = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(l/1.15)), ry = -Math.atan2(z1-z0,x1-x0); for (let i=0;i<=n;i++) { const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n; b.box(.15,.82,.15,x,0,z,c,{r:.05,dark:.15}); } for (const y of [.28,.55]) b.box(l,.1,.07,(x0+x1)/2,y,(z0+z1)/2,c,{ry,r:.03}); }
  function rail(b,x,z,ry,w,c) { b.box(w,.06,.05,x,.4,z,c,{ry,r:.02}); }
  function windowAt(b,x,y,z,w=.7,h=.7) { b.box(w+.16,h+.16,.08,x,y-.08,z,'#ffffff',{r:.04}); b.box(w,h,.1,x,y,z,'#8fd6ee',{r:.03}); b.box(.06,h,.12,x,y,z,'#ffffff',{r:.02}); b.box(w,.06,.12,x,y+h/2,z,'#ffffff',{r:.02}); }

  // ---- Gente ----
  const P = {}, SKIN = ['#ffe0c7','#f7c9a3','#e2a878','#c08154','#8d5636','#5f3a26'], HAIR = ['#2c2320','#5a3825','#a5652f','#e3b04e','#d3542f','#b9b4b0','#8a5bd0'], PANTS = ['#4a78b5','#6e7887','#8a5a38','#3f6b52'];
  function piezas() { const B = () => new Build();
    P.body = new Many(B().box(.56,.62,.4,0,.44,0,'#ffffff',{r:.18,s:5,dark:.12}),36);
    P.bib = new Many(B().box(.6,.36,.44,0,.4,0,'#ffffff',{r:.16,s:5}).box(.36,.3,.06,0,.72,.19,'#ffffff',{r:.05}).box(.07,.3,.06,-.16,.86,.15,'#ffffff',{r:.02}).box(.07,.3,.06,.16,.86,.15,'#ffffff',{r:.02}).ball(.035,-.13,.96,.23,'#ffd75e',{lod:1}).ball(.035,.13,.96,.23,'#ffd75e',{lod:1}),18);
    P.head = new Many(B().ball(.41,0,1.42,0,'#ffffff',{lod:2,sy:.96}).ball(.09,-.4,1.38,0,'#ffffff',{lod:1}).ball(.09,.4,1.38,0,'#ffffff',{lod:1}).ball(.065,0,1.36,.41,'#f6d9cf',{lod:1}),36);
    P.cejas = new Many(B().box(.13,.03,.035,-.155,1.565,.345,'#ffffff',{r:.012,rz:.12,rx:-.35}).box(.13,.03,.035,.155,1.565,.345,'#ffffff',{r:.012,rz:-.12,rx:-.35}),36,false);
    P.boca = new Many((() => { const b = B(); for (let i=-3;i<=3;i++) b.ball(.018,i*.021,1.258+i*i*.0042,.387-Math.abs(i)*.003,'#8a3a35',{lod:3}); return b; })(),36,false);
    P.cuello = new Many(B().cyl(.21,.17,.09,0,.99,.0,'#fff6e6',{n:14}).box(.05,.4,.02,0,.55,.2,'#fff6e6',{r:.008}).ball(.024,0,.86,.215,'#ffd75e',{lod:3}).ball(.024,0,.72,.215,'#ffd75e',{lod:3}).ball(.024,0,.58,.215,'#ffd75e',{lod:3}),36,false);
    P.panuelo = new Many(B().cyl(.24,.19,.1,0,.97,.01,'#ffc93c',{n:14}).ball(.075,0,.98,.235,'#ffc93c',{lod:1,sy:.8}).ball(.06,-.07,.9,.24,'#f0b429',{lod:1,sy:1.5,sz:.4,rz:-.3}).ball(.06,.07,.9,.24,'#f0b429',{lod:1,sy:1.5,sz:.4,rz:.3}),18,false);
    P.eyes = new Many((() => { const b = B(); for (const s of [-1,1]) b.ball(.078,s*.155,1.435,.352,'#2b1d18',{lod:1,sy:1.35,sz:.7}).ball(.05,s*.155,1.405,.392,'#7a4a2c',{lod:1,sy:1.1,sz:.5}).ball(.03,s*.155+.022,1.485,.408,'#ffffff',{lod:1}).ball(.014,s*.155-.026,1.4,.416,'#ffffff',{lod:3}).ball(.075,s*.265,1.3,.292,'#ff8f86',{lod:1,sz:.35,sy:.62}); return b; })(),36);
    P.lash = new Many(B().box(.05,.025,.03,-.215,1.5,.33,'#2b1d18',{r:.01,rz:.5}).box(.05,.025,.03,.215,1.5,.33,'#2b1d18',{r:.01,rz:-.5}),36);
    P.short = new Many(B().ball(.435,0,1.5,-.05,'#ffffff',{lod:2,sy:.86}).ball(.16,-.16,1.75,.2,'#ffffff',{sy:.7}).ball(.18,.08,1.78,.2,'#ffffff',{sy:.7}),36);
    P.long = new Many(B().ball(.445,0,1.5,-.06,'#ffffff',{lod:2,sy:.88}).ball(.2,.1,1.77,.17,'#ffffff',{sy:.55,sx:1.3}).ball(.15,-.36,1.2,-.04,'#ffffff',{sy:1.9}).ball(.15,.36,1.2,-.04,'#ffffff',{sy:1.9}).ball(.34,0,1.18,-.2,'#ffffff',{sy:1,sz:.6}),36);
    P.leg = new Many(B().box(.21,.34,.22,0,-.32,0,'#ffffff',{r:.08}).box(.24,.15,.34,0,-.44,.05,'#5b3a29',{r:.07}),72);
    P.arm = new Many(B().box(.17,.34,.18,0,-.34,0,'#ffffff',{r:.08}),72);
    P.hand = new Many(B().ball(.105,0,-.38,0,'#ffffff',{lod:1}),72);
    P.falda = new Many(B().cyl(.38,.24,.42,0,.3,0,'#ffffff',{n:14,dark:.15}),30);
    P.maleta = new Many(B().box(.42,.5,.2,0,.06,0,'#ffffff',{r:.06,dark:.2}).box(.44,.05,.22,0,.2,0,'#fff3d6',{r:.01}).box(.44,.05,.22,0,.4,0,'#fff3d6',{r:.01}).box(.18,.05,.05,0,.6,0,'#5b3a29',{r:.02}),30);
    P.brocha = new Many(B().cyl(.03,.03,.4,0,-.7,.1,'#a56b3f',{n:6}).box(.2,.14,.07,0,-.82,.1,'#ffc93c',{r:.02}),2);
    P.martillo = new Many(B().cyl(.03,.03,.5,0,-.8,.08,'#a56b3f',{n:6}).box(.12,.12,.28,0,-.84,.08,'#7c8696',{r:.03}),2);
    P.zz = new Many(B().ball(.09,0,0,0,'#ffffff',{lod:1}),30,false); P.hoja = new Many(B().box(.12,.02,.12,0,0,0,'#ffffff',{r:.01}),120,false);
    P.flecha = new Many(B().add(new T.ConeGeometry(.24,.42,14),xf(0,0,0,Math.PI),'#ffc93c').cyl(.09,.09,.3,0,.2,0,'#ffc93c',{n:10}),2,false);
    P.guia = new Many(B().box(.12,.03,.34,-.09,0,0,'#fff3c0',{r:.01,ry:.6}).box(.12,.03,.34,.09,0,0,'#fff3c0',{r:.01,ry:-.6}),30,false);
    P.estrella = new Many(B().ball(.12,0,0,0,'#ffc93c',{lod:3}),30,false);
    P.gato = new Many(B().ball(.24,0,.26,0,'#ffffff',{lod:1,sz:1.35}).ball(.19,0,.52,.28,'#ffffff',{lod:1}).add(new T.ConeGeometry(.07,.15,6),xf(-.1,.71,.28),'#ffffff').add(new T.ConeGeometry(.07,.15,6),xf(.1,.71,.28),'#ffffff').ball(.03,-.07,.55,.46,'#2b1d18').ball(.03,.07,.55,.46,'#2b1d18').cyl(.045,.035,.5,0,.3,-.36,'#ffffff',{n:7,rx:-.5}).box(.07,.2,.07,-.1,0,.18,'#ffffff',{r:.02}).box(.07,.2,.07,.1,0,.18,'#ffffff',{r:.02}).box(.07,.2,.07,-.1,0,-.18,'#ffffff',{r:.02}).box(.07,.2,.07,.1,0,-.18,'#ffffff',{r:.02}),2);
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
  function init(canvas) {
    ren = new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; cam = new T.PerspectiveCamera(28,1,4,110); scene = new T.Scene(); scene.background = new T.Color('#8fd050'); actors = new T.Group(); scene.add(actors); mat = pintura();
    hemi = new T.HemisphereLight('#dcebff','#b3a27a',1.45); sun = new T.DirectionalLight('#fff1d2',3.1); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera,{left:-12,right:12,top:17,bottom:-14,near:1,far:60}); sun.shadow.normalBias = .04; sun.shadow.bias = -.0005; scene.add(hemi,sun,sun.target); piezas();
  }
  // h: hora del día, de 0 a 24
  function cielo(h) {
    const s = t => t*t*(3-2*t), cl = v => Math.max(0,Math.min(1,v)); noche = s(h<12 ? 1-cl((h-5.8)/1.6) : cl((h-19.6)/2)); const d = h<12 ? cl(1-Math.abs(h-7.4)/1.8) : cl(1-Math.abs(h-19.4)/2); U.uN.value = noche;
    mix(hemi.color,'#dcebff','#7f97ff',noche); mix(hemi.groundColor,'#b8a888','#4d5a86',noche); hemi.intensity = lerp(1.5,1.1,noche); mix(sun.color,'#fff1d2','#9dbdff',noche); sun.color.lerp(col('#ff9d52'),d*.55*(1-noche)); sun.intensity = lerp(3,.9,noche); mix(scene.background,'#7dbb48','#17344f',noche);
  }
  function resize(w,h) { W = w; H = h; ren.setPixelRatio(Math.min(devicePixelRatio||1,dpr)); ren.setSize(w,h,false); cam.aspect = w/h; view.snap = 1; U.uRes.value.set(w,h).multiplyScalar(ren.getPixelRatio()); }
  let tick = 0, media = 0;
  function dibuja(dt,fx,fz,zoom=1) {
    time += dt; U.uT.value = time; const k = view.snap ? 1 : 1-Math.exp(-dt*6); view.snap = 0; view.x += (fx-view.x)*k; view.z += (fz-view.z)*k;
    const t = Math.tan(14*Math.PI/180), D = Math.max(23,Math.min(44,9.2/2/(t*cam.aspect)))*zoom, a = .9; view.D ||= D; view.D += (D-view.D)*k; const d = view.D;
    view.w = d*t*cam.aspect+3.5; view.n = d*.42+4; view.s = d*.36+4; cam.position.set(view.x,Math.sin(a)*d,view.z+Math.cos(a)*d); cam.lookAt(view.x,.4,view.z); cam.updateProjectionMatrix();
    const sx = Math.round(view.x*2)/2, sz = Math.round(view.z*2)/2; sun.position.set(sx-9,19,sz+8); sun.target.position.set(sx,0,sz); for (const m of Many.all) m.end();
    ren.shadowMap.autoUpdate = false; if (media===0||++tick%2===0) ren.shadowMap.needsUpdate = true; ren.render(scene,cam);
  }
  function aligera() { if (dpr>1.5) dpr = 1.5; else if (!media) media = 1; else if (dpr>1.1) dpr = 1.1; else if (mat.defines.NIVEL) { mat.defines.NIVEL = 0; mat.needsUpdate = true; } else if (ren.shadowMap.enabled) { ren.shadowMap.enabled = false; mat.needsUpdate = true; } else return; resize(W,H); }
  const pantalla = (x,y,z) => { _v.set(x,y,z).project(cam); return {x:(_v.x+1)/2*W,y:(1-_v.y)/2*H,v:_v.z<1}; };
  return {T,Build,Many,P,xf,col,rnd,pick,view,init,resize,dibuja,cielo,luces,persona,gente,pantalla,aligera,tree,pine,bush,flower,fence,windowAt,rboxGeo,SKIN,HAIR,PANTS,get scene() { return scene; },get mat() { return mat; },get time() { return time; },get noche() { return noche; },get ren() { return ren; }};
})();
