// El acabado: texturas, viento, agua, luz de tarde, farolas, hierba y detalles vivos. No cambia ninguna regla.
// Todo lo pinta el mismo material de la granja (pintura), y por eso no añade casi nada que dibujar.
// Niveles, de más a menos: 2 todo; 1 sin vetas, nubes ni brillo de borde; 0 sin texturas ni hierba. world.js los baja solo si el aparato no llega.
const Pincel = ({T,Build,Many,P,farm,fx,view,cam,ren,xf,enLuz}) => {
  const hz = (a,b) => { const v = Math.sin(a*127.1+b*311.7)*43758.5453; return v-Math.floor(v); }, OJO = 6; // cuántas luces cercanas alumbran a la vez
  const _p = new T.Vector3(), _s = new T.Vector3(), _m = new T.Matrix4(), _v = new T.Vector3(), _c = new T.Color();
  // El ruido va calculado de antemano en una imagen que se repite: r, manchas de 32 por vuelta; g, nubes de 16 por vuelta; b y a, azar puro
  function ruido() {
    const N = 256, d = new Uint8Array(N*N*4), h = (x,y,n,s) => hz((x%n+n)%n+s*17.3,(y%n+n)%n+s*5.1), f = t => t*t*(3-2*t);
    const v = (x,y,n,s) => { const i = Math.floor(x), j = Math.floor(y), a = f(x-i), b = f(y-j), m = h(i,j,n,s)*(1-a)+h(i+1,j,n,s)*a, k = h(i,j+1,n,s)*(1-a)+h(i+1,j+1,n,s)*a; return m*(1-b)+k*b; };
    for (let y=0;y<N;y++) for (let x=0;x<N;x++) { const o = (y*N+x)*4, u = x/N, w = y/N; d[o] = v(u*32,w*32,32,1)*255; d[o+1] = (v(u*16,w*16,16,2)*.55+v(u*32,w*32,32,3)*.3+v(u*64,w*64,64,4)*.15)*255; d[o+2] = hz(x,y)*255; d[o+3] = hz(y+3,x+7)*255; }
    const t = new T.DataTexture(d,N,N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  const U = {uT:{value:0},uNoche:{value:0},uCuarto:{value:0},uRes:{value:new T.Vector2(1,1)},uR:{value:ruido()},uL:{value:Array.from({length:OJO},() => new T.Vector4(0,-99,0,0))}};
  let mat = null;
  function pintura(m) {
    mat = m; m.defines = {NIVEL:2}; m.onBeforeCompile = sh => { Object.assign(sh.uniforms,U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>',`#include <common>
        attribute float hoja; uniform float uT,uCuarto; varying vec3 vW,vG,vR; varying float vH;`).replace('#include <project_vertex>',`vR = color; vH = hoja; vec3 oN = normal; vec4 w4 = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w4 = instanceMatrix*w4; oN = mat3(instanceMatrix)*oN;
        #endif
        w4 = modelMatrix*w4; vG = normalize(mat3(modelMatrix)*oN); vW = w4.xyz;
        if (hoja>.5&&uCuarto<.5) { float k = clamp(w4.y-.1,0.,2.4)*.035*hoja; transformed.x += sin(uT*1.7+w4.x*.7+w4.z*.4)*k; transformed.z += cos(uT*1.3+w4.x*.5+w4.z*.8)*k*.6; }
        #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>',`#include <common>
        uniform float uT,uNoche,uCuarto; uniform vec4 uL[${OJO}]; uniform vec2 uRes; uniform sampler2D uR; varying vec3 vW,vG,vR; varying float vH;
        float vn(vec2 p){return texture2D(uR,p*.03125).r;} float fb(vec2 p){return texture2D(uR,p*.0625).g;} bool es(vec3 c,vec3 q){vec3 d=abs(c-q);return max(d.r,max(d.g,d.b))<.012;}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 c = diffuseColor.rgb; bool plano = false, verde = vH>.5;
        #ifndef USE_INSTANCING
          plano = vG.y>.9&&vW.y<.078&&uCuarto<.5; vec2 q = vW.xz;
          if (plano) { verde = vR.g>vR.r*1.12&&vR.g>vR.b*1.7;
            float ch = length((q-vec2(-11.8,8.5))/vec2(1.,.9));
            if (ch<2.3&&(es(vR,vec3(.0976,.5333,.7454))||es(vR,vec3(.1746,.6308,.8228)))) { // estanque
              vec2 w = q+vec2(fb(q*1.3+uT*.12),fb(q*1.3-uT*.1))*.7; float a = abs(vn(w*2.6+uT*.25)-.5), b = abs(vn(w*2.9-uT*.2+9.)-.5);
              c = mix(vec3(.012,.2,.36),vec3(.1,.52,.6),smoothstep(.5,2.,ch))+smoothstep(.055,.0,a+b*.5)*vec3(.28,.36,.34)+smoothstep(1.78,1.9,ch+fb(q*3.+uT*.3)*.16)*vec3(.5,.42,.36)+smoothstep(.62,.8,fb(vec2(q.x*.8-uT*.08,q.y*2.2)))*vec3(.12,.17,.2); }
            #if NIVEL>0
            else if (verde) { float g = fb(q*.35);
              #if NIVEL>1
                float f = vn(vec2(q.x*13.+vn(q*3.)*3.,q.y*4.5)); c *= 1.-.16*smoothstep(.5,.72,fb(q*1.7+5.));
              #else
                float f = vn(vec2(q.x*13.,q.y*4.5));
              #endif
              c = mix(c,vec3(dot(c,vec3(.33))),.12)*mix(vec3(.62,.76,.62),vec3(1.05,1.02,.9),smoothstep(.28,.7,g))*(.86+.26*f); }
            else if (vR.r>vR.g&&vR.g>vR.b) { // tierra y caminos, con piedrecitas
              c *= mix(vec3(.80,.76,.72),vec3(1.04,1.03,1.),smoothstep(.25,.72,fb(q*.8)))*(.93+.12*vn(q*9.));
              #if NIVEL>1
              if (vR.r>.5) { vec2 id = floor(q*3.2), o = fract(q*3.2)-.5, z = textureLod(uR,(id+.5)/256.,0.).ba; if (z.x>.80) { float pr = length((o-(vec2(z.y,fract(z.y*7.3))-.5)*.5)*vec2(1.,1.35)); c = mix(c,c*vec3(.66,.62,.6),smoothstep(.23,.13,pr)*.7); c = mix(c,mix(vec3(.62,.55,.47),vec3(.5,.38,.26),fract(z.y*3.7)),smoothstep(.17,.13,pr)); } }
              #endif
            } else c *= .9+.16*vn(q*11.);
            #endif
          }
        #endif
        #if NIVEL>1
          if (verde&&!plano) { vec2 a = vW.xz*4.6+vec2(vW.y*3.1,-vW.y*2.3); c = mix(c,vec3(dot(c,vec3(.33))),.08)*(.93+.14*vn(a*2.3+4.))*mix(vec3(.88,.95,.98),vec3(1.12,1.06,.86),clamp(vG.y*.5+.5,0.,1.)); }
          #ifndef USE_INSTANCING
          else if (!plano) { vec3 an = abs(vG); vec2 u = an.y>.6 ? vW.xz : an.x>an.z ? vW.zy : vW.xy; // veta de la madera, tejas, piedra y pared
            if (vR.r>vR.g*1.3&&vR.g>vR.b*1.25&&vR.r<.75&&vR.g>.06) c *= .74+.34*vn(vec2(u.x*1.6,u.y*17.)+vn(u*2.)*2.5)+.12*vn(vec2(u.x*3.,u.y*46.));
            else if (vR.r>vR.g*2.) c *= .8+.3*fb(u*vec2(2.6,5.));
            else if (abs(vR.r-vR.g)<.1&&vR.r<.6) c *= .7+.5*fb(u*5.);
            else if (vR.r>vR.b*1.08) c *= (.93+.1*fb(u*vec2(3.,7.)))*(1.-.12*smoothstep(.9,.0,vW.y)*fb(u*2.)); }
          #endif
          if (uCuarto<.5) c *= mix(vec3(1.),vec3(.66,.72,.84),smoothstep(.52,.64,fb(vW.xz*.075+vec2(uT*.022,uT*.012)))*(1.-uNoche)); // sombra de las nubes
        #endif
        diffuseColor.rgb = c;`)
      .replace('#include <opaque_fragment>',`
        if (uNoche>.01&&uCuarto<.5) { vec3 lz = vec3(0.); for (int i=0;i<${OJO};i++) { vec3 d = uL[i].xyz-vW; float l2 = dot(d,d); lz += (.35+.65*max(0.,dot(d,vG)*inversesqrt(l2)))*uL[i].w/(1.+l2*.32); } outgoingLight = outgoingLight*mix(vec3(1.),vec3(.46,.68,1.12),uNoche)+diffuseColor.rgb*lz*vec3(1.2,.72,.3)*.55*uNoche; }
        #include <opaque_fragment>
        vec3 k = gl_FragColor.rgb; if (!plano&&uCuarto<.5) k *= mix(vec3(.66,.66,.78),vec3(1.),smoothstep(-.02,.55,vW.y+clamp(vG.y,0.,1.)*.45));
        #if NIVEL>1
          if (!plano) { float ri = 1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.); ri *= ri*sqrt(ri); k += ri*(.25+.75*clamp(vG.y+.3,0.,1.))*mix(vec3(.26,.2,.1),vec3(.1,.13,.24),uNoche)*(k+.25); }
        #endif
        vec2 uv = gl_FragCoord.xy/uRes-.5; k *= mix(vec3(1.1,1.03,.9),vec3(1.),max(uNoche,uCuarto)); if (verde) k *= vec3(.86,.95,.98); k *= 1.-dot(uv,uv)*.42;
        float y = dot(k,vec3(.2126,.7152,.0722)); k = mix(vec3(y),k,1.1); k = mix(k*vec3(.74,.88,1.22),k*vec3(1.05,1.,.94),smoothstep(.03,.42,y)); gl_FragColor.rgb = k*(1.+k*.16)/(1.+k*.30);`);
    }; return m;
  }
  function nivel(n) { if (n!==undefined&&mat.defines.NIVEL!==n) { mat.defines.NIVEL = n; mat.needsUpdate = true; hecho = ''; } return mat.defines.NIVEL; }

  // ---- Copas con bultos en vez de bolas lisas ----
  const bultos = {}; function bulto(v,det) {
    const id = v+'|'+det; if (bultos[id]) return bultos[id]; const g = new T.IcosahedronGeometry(1,det), p = g.attributes.position, M = det>3 ? 44 : 26, an = det>3 ? .36 : .47, D = Array.from({length:M},(_,i) => { const t = Math.acos(1-2*(i+.5)/M), a = i*2.4+v; return [Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)]; });
    const at = new Map(), P2 = [], K = [], ix = []; for (let i=0;i<p.count;i++) { _v.fromBufferAttribute(p,i).normalize(); const h = [_v.x,_v.y,_v.z].map(a => Math.round(a*999)).join(); if (!at.has(h)) { let m = -1; for (const d of D) m = Math.max(m,_v.x*d[0]+_v.y*d[1]+_v.z*d[2]); const k = Math.sqrt(Math.max(0,1-Math.pow(Math.acos(Math.min(1,m))/an,2))); at.set(h,K.length); K.push(k); const l = .8+.26*k; P2.push(_v.x*l,_v.y*l,_v.z*l); } ix.push(at.get(h)); }
    const o = new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(P2,3)); o.setIndex(ix); o.computeVertexNormals(); o.userData.k = K; return bultos[id] = o;
  }
  function copa(b,r,x,y,z,c,o={}) {
    const g = bulto(Math.floor(Math.abs(x*7+z*3+y*5))%3,r>=.8?5:r>=.5?4:r>=.3?3:2), i0 = b.c.length, k = g.userData.k, p = g.attributes.position; b.add(g,xf(x,y,z,o.rx||0,(o.sx||1)===(o.sz||1)?(x*3+z)%6:0,o.rz||0,r*1.02*(o.sx||1),r*1.02*(o.sy||1),r*1.02*(o.sz||1)),c,o.dark||0,1);
    for (let i=0;i<k.length;i++) { const f = .5+.62*k[i]+.12*Math.max(0,p.getY(i)); b.c[i0+i*3] *= f*(1+.12*k[i]); b.c[i0+i*3+1] *= f; b.c[i0+i*3+2] *= f; } return b;
  }

  // ---- Piezas propias ----
  let prado = null, flores = null;
  function piezas() {
    const B = () => new Build(), quieta = (b,n) => { const o = new T.InstancedMesh(b.mesh().geometry,mat,n); o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3); o.receiveShadow = true; o.frustumCulled = false; o.count = 0; farm.add(o); return o; };
    // La cámara nunca gira: cada brizna y cada pétalo es un triángulo que mira hacia ella
    const hoja3 = (b,L,c,dark=0) => { const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(L.flat(),3)); g.setAttribute('normal',new T.Float32BufferAttribute(L.flatMap(() => [0,.93,.37]),3)); return b.add(g,xf(0,0,0),c,dark,4); }, petalo = (b,x,y,z,r,c) => { const n = 6, L = []; for (let i=0;i<n;i++) { const p = a => [x+Math.cos(a)*r,y+Math.sin(a)*r*.55,z-Math.sin(a)*r*.83]; L.push([x,y,z],p(i/n*6.2832),p((i+1)/n*6.2832)); } hoja3(b,L,c); };
    { const b = B(); for (let i=0;i<9;i++) { const x = (i-4)*.04+(i%2-.5)*.03, z = (i*5%9-4)*.035, h = .2+(i*4%5)*.05, t = x*1.5+(i%3-1)*.05; hoja3(b,[[x-.03,0,z],[x+.03,0,z],[x+t*.6,h,z-.02]],['#6fb63c','#86cc4a','#5da332'][i%3],.35); } prado = quieta(b,1100); }
    { const b = B(); for (let i=0;i<3;i++) { const x = [-.12,.13,.02][i], z = [.05,-.04,.16][i], h = [.2,.26,.16][i]; hoja3(b,[[x-.014,0,z],[x+.014,0,z],[x,h,z]],'#5da332'); for (let k=0;k<5;k++) petalo(b,x+Math.cos(k*1.257)*.05,h+Math.sin(k*1.257)*.028,z-Math.sin(k*1.257)*.042,.042,'#ffffff'); petalo(b,x,h+.02,z+.02,.034,'#ffd24a'); } flores = quieta(b,160); }
    P.pato = new Many(B().ball(.24,0,.14,0,'#ffffff',{sz:1.45,sy:.75,dark:.1}).ball(.1,0,.2,-.33,'#ffffff',{lod:1,sy:.8,rx:.5}).ball(.13,-.17,.2,-.02,'#eef2f4',{lod:1,sx:.45,sz:1.5}).ball(.13,.17,.2,-.02,'#eef2f4',{lod:1,sx:.45,sz:1.5}).cyl(.08,.07,.22,0,.2,.24,'#ffffff',{n:10}).ball(.13,0,.46,.27,'#ffffff').ball(.07,0,.43,.41,'#ff9a1f',{lod:1,sy:.45,sz:1.3}).ball(.022,-.075,.5,.36,'#1d1614',{lod:1}).ball(.022,.075,.5,.36,'#1d1614',{lod:1}),4);
    P.junco = new Many(B().cyl(.025,.015,.85,0,0,0,'#5f9a3a',{n:4,rz:.08}).cyl(.025,.015,.7,.1,0,.05,'#6fae45',{n:4,rz:-.14}).cyl(.025,.01,.6,-.1,0,.03,'#6fae45',{n:4,rz:.25}).cyl(.05,.05,.22,-.06,.72,0,'#8a5230',{n:7}),12);
    P.pajaro = new Many(B().ball(.1,0,0,0,'#ffffff',{lod:1,sz:1.9,sy:.8}).ball(.05,0,.02,.2,'#ffb02e',{lod:1,sy:.5,sz:1.3}),6); P.alas = new Many(B().box(.42,.02,.2,.21,0,0,'#e6edf2',{r:.01}),12);
  }

  // ---- Lo que se mueve en cada imagen ----
  const libre = new Map(), PRADOS = ['sheep','cow','goat','ox']; let uso = '', hecho = '', humo = 0, circulos = null, tiempo = 0;
  // Los caminos de siempre y lo que nunca se mueve: ahí no crece hierba. [centro x, centro z, ancho, largo]
  const PISO = [[.1,-.8,2.3,13],[1.2,-5.3,17,2.3],[-7.4,-4.7,8,1.7],[-.6,10,3.6,11],[-4.2,15,7.6,1.9],[8.3,-6,2.6,2.4],[-.6,24.7,4.4,19.4],[-4.6,32.9,8.4,2],[-.6,45.2,4.75,23.2],[4.5,-8.6,8,3.4],[-6.1,12.3,5.8,4],[-10.6,-7.7,9,4],[0,-12,200,4.9]];
  const crece = (S,x,z) => !(x<-17||z<-4.3&&(x>14.6||S.gourmet&&x>9)||x>14.6&&!LANDS.some(L => S[L.k]&&z>L.z0&&z<L.z1)||Math.hypot(x+11.8,z-8.5)<2.6||PISO.some(a => Math.abs(x-a[0])<a[2]/2+.14&&Math.abs(z-a[1])<a[3]/2+.14)||Sim.enCamino(S,{x,z})||Place.list(S).some(k => { if (PRADOS.includes(k)||!Place.built(S,k)) return false; const r = Place.rect(S.map,k); return x>r.x0-.1&&x<r.x1+.1&&z>r.z0-.1&&z<r.z1+.1; }));
  function hierba(S,circ,plan) {
    const ver = nivel()>0&&!plan; prado.visible = flores.visible = ver; if (!ver) return;
    const u = [Place.key,S.sur,S.dehesa,S.este,S.este2,S.este3,S.tiles.length,S.pen,S.caminos&&S.caminos.v,S.visita?1:0,S.gourmet].join(); if (u!==uso) { uso = u; libre.clear(); hecho = ''; }
    const st = .62, i0 = Math.floor((view.x-view.w-1.5)/st/2)*2, i1 = Math.ceil((view.x+view.w+1.5)/st), j0 = Math.floor((view.z-view.n-1.5)/st/2)*2, j1 = Math.ceil((view.z+view.s+1.5)/st), h = i0+'|'+j0; if (h===hecho&&circ===circulos) return;
    if (h===hecho&&circulos&&circ.length===circulos.length&&circ.every((c,i) => c.x===circulos[i].x&&c.z===circulos[i].z)) { circulos = circ; return; } hecho = h; circulos = circ; if (libre.size>9000) libre.clear(); let n = 0, m = 0;
    for (let i=i0;i<i1;i++) for (let j=j0;j<j1;j++) { const a = hz(i,j); if (a>.5) continue; const id = i*5000+j; let o = libre.get(id);
      if (o===undefined) { const x = (i+hz(j,i))*st, z = (j+hz(i+9,j))*st; libre.set(id,o = crece(S,x,z) ? {x,z,s:.7+hz(j+3,i)*.75,a:(a-.25)*3,f:hz(i+1,j+5)<.1,c:((id%3)+3)%3} : null); }
      if (!o||circ.some(c => Math.abs(c.x-o.x)<.85&&Math.abs(c.z-o.z)<.85)) continue; const M = xf(o.x,.02,o.z,0,o.a,0,o.s); if (o.f) { if (m<160) { flores.setMatrixAt(m,M); flores.setColorAt(m++,_c.set(['#ffffff','#ffe3ec','#fff3b0'][o.c])); } } else if (n<1100) prado.setMatrixAt(n++,M); }
    prado.count = n; flores.count = m; prado.instanceMatrix.needsUpdate = flores.instanceMatrix.needsUpdate = flores.instanceColor.needsUpdate = true;
  }
  const vuelo = {n:-1,x:0,z:0};
  function vivo(S,dt,time,room,circ,plan) {
    tiempo = time; U.uT.value = time%6283; ren.getDrawingBufferSize(U.uRes.value); U.uCuarto.value = room ? 1 : 0; const dia = !Sim.night(S); if (room) { for (const k in cuartos) cuartos[k].sol.visible = dia; if (room==='house') ventanas(S); return; }
    hierba(S,circ,plan); if (plan) return; const N = U.uNoche.value;
    if (Math.abs(view.x+11.8)<view.w+3) { for (let i=0;i<3;i++) { const a = time*.22+i*2.1, r = 1.05+Math.sin(time*.3+i)*.25, x = -11.8+Math.cos(a)*r, z = 8.5+Math.sin(a)*r*.85; P.pato.at(x,.03+Math.sin(time*2+i)*.012,z,i===2?.62:1,i===2?'#ffe07a':'#ffffff',-a); P.ring.at(x,.066,z,.34+(time*.35+i*.3)%1*.42,'#a8e2ea'); } for (let i=0;i<9;i++) { const a = 2.6+i*.23; P.junco.at(-11.8+Math.cos(a)*2.15,0,8.5+Math.sin(a)*1.95,.8+hz(i,2)*.45,'#ffffff',i); } }
    if (N>.5||nivel()<1) return;
    if (S.casa.f&&(humo -= dt)<=0) { humo = .38; if (Math.abs(view.x+8.6)<view.w&&view.z<12) fx.pop.push({k:'puff',s:.9,x:-8.6,y:S.casa.f>3?6.8:4.8,z:-8.1,vx:.5,vy:1.7,vz:.1,t:0,l:2.6}); }
    if (Extra.lluvia(S)>.3) return; // con lluvia ni pájaros ni pétalos
    // Cada vuelo sale de donde se mira en ese momento y sigue su camino por la finca, sin acompañar a quien anda
    const vu = time*.055+.35, u = vu%1; if (Math.floor(vu)!==vuelo.n) Object.assign(vuelo,{n:Math.floor(vu),x:view.x,z:view.z});
    for (let i=0;i<5;i++) { const x = vuelo.x-16+u*34+[0,-1.3,-1.4,-2.7,-2.6][i], z = vuelo.z+3-u*9+[0,1,-1.1,1.9,-2.2][i], w = Math.sin(time*9+i)*.4; P.pajaro.at(x,4.6,z,.85,'#ffffff',1.85); P.alas.at(x,4.6,z,.85,'#fff',1.85,0,w); P.alas.at(x,4.6,z,.85,'#fff',1.85+Math.PI,0,w); }
    for (let i=0;i<9;i++) { const v = time*.09+hz(i,1), u = v%1, s = Math.floor(v), px = hz(i,4+s)*22, pz = hz(i,7+s)*26, x = px+22*Math.round((view.x-px)/22)+u*3+Math.sin(time+i)*.4, z = pz+26*Math.round((view.z-pz)/26); P.bit.at(x,3.4*(1-u)+.08,z,.85*Math.min(1,u*8,(1-u)*8),['#ffb5d0','#ffd3e4','#f2cf74'][i%3],time+i,time*1.4+i); }
  }

  // ---- Noche: las luces más cercanas alumbran de verdad lo que tienen alrededor ----
  let halos = null; function noche(S,k,faros,hemi,sun) {
    U.uNoche.value = k; if (k<.01) return; const L = enLuz(S,faros); const d = a => (a[0]-view.x)**2+(a[2]-view.z)**2; L.sort((a,b) => d(a)-d(b)); L.length = Math.min(L.length,OJO-1); L.push([S.p.x+Math.sin(S.p.a)*.5,1.1,S.p.z+Math.cos(S.p.a)*.5+.2,.75]);
    U.uL.value.forEach((v,i) => L[i] ? v.set(...L[i]) : v.set(0,-99,0,0));
  }
  function brillos(room,textura) {
    if (!halos) { halos = new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:textura,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),40); halos.frustumCulled = false; farm.add(halos); }
    const k = room ? 0 : U.uNoche.value; halos.visible = k>.03; if (!halos.visible) return; halos.material.opacity = k*.5; let n = 0; const put = (x,y,z,r) => { if (n<40) halos.setMatrixAt(n++,_m.compose(_p.set(x,y,z),cam.quaternion,_s.setScalar(r))); };
    for (const v of U.uL.value) if (v.w>1.45&&v.y>1.7&&v.y<2) put(v.x,1.86,v.z,1); if (nivel()) for (let i=0;i<30;i++) { const t = tiempo*(.2+hz(i,3)*.2)+i*1.9, bx = hz(i,5)*18, bz = hz(i,6)*18, cx = bx+18*Math.round((view.x-bx)/18), cz = bz+18*Math.round((view.z-bz)/18); put(cx+Math.sin(t)*1.8+hz(i,8),.6+Math.sin(t*2.3)*.4,cz+Math.cos(t*1.2)*1.8,.24*Math.max(0,Math.sin(tiempo*1.3+i*2.1))+.001); }
    halos.count = n; halos.instanceMatrix.needsUpdate = true;
  }

  // ---- Interiores: fondo cálido, sol que entra por las ventanas, motas de polvo y, en granero y obrador, borde, alfombra y lámparas ----
  const cuartos = {}, FONDO = {house:['#6b5168','#3a2a3d'],barn:['#6d4a3a','#33211d'],obrador:['#3d6d68','#1e3a3a']}, haz = new T.MeshBasicMaterial({color:'#ffd58a',transparent:true,opacity:.24,depthWrite:false,blending:T.AdditiveBlending});
  function rayos(g,L,z0) { for (const m of [...g.children]) { g.remove(m); m.geometry.dispose(); } for (const c of L) for (const q of [0,1]) for (const w of [0,1]) { const s = new T.Shape(), a = c-.6+q*.62+w*.36, z = z0+w*.78; s.moveTo(a,-z); s.lineTo(a+.54,-z); s.lineTo(a+.86,-(z+.7)); s.lineTo(a+.32,-(z+.7)); const m = new T.Mesh(new T.ShapeGeometry(s),haz); m.rotation.x = -Math.PI/2; m.position.y = .055; g.add(m); } }
  let fase = -1; function ventanas(S) { if (S.casa.f===fase) return; fase = S.casa.f; rayos(cuartos.house.sol,fase<1 ? [] : Casa.wins(fase),-Casa.F[fase].z+.9); }
  function cuarto(id,sc,r) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(64,120,10,64,128,150); gr.addColorStop(0,FONDO[id][0]); gr.addColorStop(1,FONDO[id][1]); x.fillStyle = gr; x.fillRect(0,0,128,256); const f = new T.CanvasTexture(c); f.colorSpace = T.SRGBColorSpace; sc.background = f;
    const sol = new T.Group(), X = r.x; sc.add(sol); cuartos[id] = {sol}; if (id!=='house') { rayos(sol,[-2.5,1.8],-1.7); const b = new Build();
      b.box(X*2+.7,.75,.22,0,-.85,r.z+.12,'#8a5a38',{r:.05}); b.box(X*2+.8,.12,.34,0,-.16,r.z+.12,'#c98b4b',{r:.04}); for (let i=0;i<X*2/1.1;i++) b.box(.09,.7,.26,-X+.5+i*1.1,-.85,r.z+.13,'#6a4430',{r:.02});
      const A = id==='barn' ? ['#c94f43','#f3dcae'] : ['#3f8f8a','#fff0cf']; b.flat(0,.75,3.9,2.3,.35,.015,A[0]); b.flat(0,.75,3.55,1.95,.28,.028,A[1]); b.flat(0,.75,3.2,1.6,.22,.041,A[0]); for (let i=0;i<5;i++) b.box(.3,.016,.3,-1.2+i*.6,.04,.75,A[1],{r:.004,ry:.785});
      for (const s of [-1,1]) { b.cyl(.012,.012,.5,s*2.2,2.6,-2.1,'#3a2a22',{n:4}); b.cyl(.3,.07,.22,s*2.2,2.42,-2.1,'#ffc93c',{n:16}); b.ball(.1,s*2.2,2.4,-2.1,'#fff6cf',{lod:1}); }
      if (id==='obrador') for (const s of [-1,1]) { b.cyl(.2,.27,.36,s*(X-.5),0,r.z-.75,'#d9764a',{n:12}); for (let i=0;i<6;i++) copa(b,.17,s*(X-.5)+Math.cos(i)*.15,.5+(i%3)*.13,r.z-.75+Math.sin(i)*.15,'#5fae3a',{dark:.2}); }
      sc.add(b.mesh()); }
    const po = []; for (let i=0;i<60;i++) po.push((hz(i,1)-.5)*7,.2+hz(i,2)*2.4,(hz(i,3)-.5)*5); const pg = new T.BufferGeometry(); pg.setAttribute('position',new T.Float32BufferAttribute(po,3)); sol.parent.add(new T.Points(pg,new T.PointsMaterial({color:'#ffe9b8',size:.045,transparent:true,opacity:.7})));
  }
  // Las fotos de la tienda de muebles se hacen con la luz de dentro
  const foto = n => { U.uCuarto.value = 1; U.uRes.value.set(n,n); };
  // En otra escena al aire libre (el pueblo) siempre es de día
  const aire = time => { U.uT.value = time%6283; U.uNoche.value = 0; U.uCuarto.value = 0; ren.getDrawingBufferSize(U.uRes.value); };
  return {aire, pintura, copa, piezas, vivo, noche, brillos, cuarto, foto, nivel};
};
