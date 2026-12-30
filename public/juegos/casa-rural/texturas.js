// Texturas hechas por código: ocho capas de 512 px en una sola textura. R tono (128 = igual), G aspereza, B y A la inclinación (relieve)
const Texturas = (() => {
  const N = 512, tab = new Float32Array(65536); { let n = 7717; for (let i=0;i<65536;i++) { n = (n*16807)%2147483647; tab[i] = n/2147483647; } }
  const az = (i,j,s) => tab[(i*7919+j*104729+s*1301)&65535], sv = t => t*t*(3-2*t), cl = v => v<0?0:v>1?1:v, md = (a,n) => (a%n+n)%n;
  // ruido que se repite: nu y nv son cuántas celdas hay en cada sentido
  const vn = (u,v,nu,nv,s) => { const x = u*nu, y = v*nv, i = Math.floor(x), j = Math.floor(y), a = sv(x-i), b = sv(y-j), i0 = md(i,nu), i1 = md(i+1,nu), j0 = md(j,nv), j1 = md(j+1,nv); return (az(i0,j0,s)*(1-a)+az(i1,j0,s)*a)*(1-b)+(az(i0,j1,s)*(1-a)+az(i1,j1,s)*a)*b; };
  const fb = (u,v,n,s) => vn(u,v,n,n,s)*.5+vn(u,v,n*2,n*2,s+1)*.27+vn(u,v,n*4,n*4,s+2)*.15+vn(u,v,n*8,n*8,s+3)*.08;
  const O = {d1:0,d2:0,id:0,dx:0,dy:0};
  const celdas = (u,v,nu,nv,s,k=.8) => { const x = u*nu, y = v*nv, i = Math.floor(x), j = Math.floor(y); O.d1 = O.d2 = 9; for (let b=-1;b<2;b++) for (let a=-1;a<2;a++) { const p = md(i+a,nu), q = md(j+b,nv), dx = i+a+.5+(az(p,q,s)-.5)*k-x, dy = j+b+.5+(az(p,q,s+9)-.5)*k-y, d = Math.sqrt(dx*dx+dy*dy); if (d<O.d1) { O.d2 = O.d1; O.d1 = d; O.id = az(p,q,s+21); O.dx = dx; O.dy = dy; } else if (d<O.d2) O.d2 = d; } return O; };
  // cada capa deja en r: altura, tono, aspereza
  const r = [0,0,0], CAPAS = [
    (u,v) => { const a = fb(u,v,4,1), f = fb(u+a*.03,v,24,9), l = vn(u+a*.1,v+a*.2,5,17,30), g = cl((vn(u,v,9,9,40)-.78)*6); r[0] = f*.55+l*.35-g*.15; r[1] = .5+(a-.5)*.2+(f-.5)*.16+(l-.5)*.07-g*.05; r[2] = .85+f*.12; }, // yeso
    (u,v) => { const o = celdas(u,v,3,2,50,.7), nudo = Math.exp(-(o.dx*o.dx*30+o.dy*o.dy*8))*(o.id>.45?1:0), w = vn(u,v,3,2,51)*2.2+vn(u,v,6,3,52)*.8, an = .5+.5*Math.sin((u*11+w+nudo*2.6)*6.2832), an2 = Math.pow(an,2.4), f = vn(u,v,90,5,53)*.6+vn(u,v,170,9,54)*.4, p = cl((vn(u,v,120,7,55)-.7)*5); r[0] = f*.4-an2*.45-p*.5-nudo*.3; r[1] = .56-an2*.17+(f-.5)*.24-p*.13-nudo*.2+(vn(u,v,2,3,56)-.5)*.1; r[2] = .5+f*.22+p*.2; }, // madera
    (u,v) => { const a = fb(u,v,5,60), f = fb(u,v,32,64), h = cl((fb(u,v,7,70)-.6)*7); r[0] = f*.7+h*.2; r[1] = .5+(a-.5)*.45+(f-.5)*.3+h*.13; r[2] = .8+h*.15; }, // barro cocido
    (u,v) => { const wu = u+(fb(u,v,6,80)-.5)*.05, wv = v+(fb(u,v,6,84)-.5)*.05, o = celdas(wu,wv,5,8,88,.75), e = cl((o.d2-o.d1)*4.5), f = fb(u,v,16,92), id = o.id; r[0] = sv(e)*1.7+f*.8*e+f*.2; r[1] = e<.35 ? .55+(f-.5)*.2 : .36+id*.3+(f-.5)*.35; r[2] = .82+f*.15; }, // piedra
    (u,v) => { const n = 40, x = u*n, y = v*n, i = Math.floor(x), j = Math.floor(y), a = Math.sin((x-i)*3.1416), b = Math.sin((y-j)*3.1416), s = (i+j)&1, k = s ? a*(.5+.5*b) : b*(.5+.5*a), f = fb(u,v,6,100); r[0] = k*1.1+f*.4; r[1] = .4+k*.14+(f-.5)*.2+(az(s?i:j,s,7)-.5)*.06; r[2] = .93; }, // tela
    (u,v) => { let m = 0, c = 0; for (const [k,nu,nv,s] of [[1,70,9,110],[-2,64,10,120],[3,58,8,130],[0,76,11,140]]) { const q = vn(u+v*k*.11*0+vn(u,v,6,6,s+3)*.05,v,nu,nv,s)*(.55+.45*vn(u,v,12,12,s+5)); if (q>m) { m = q; c = az(k+4,3,s); } } const t = cl((vn(u,v,20,20,150)-.7)*4); r[0] = m*1.5; r[1] = .2+m*.52+(c-.5)*.08+t*.05; r[2] = .95; }, // hierba
    (u,v) => { const a = fb(u,v,4,160), o = celdas(u,v,26,26,165,.9), g = o.id>.62 ? cl(1-o.d1*2.6) : 0, f = fb(u,v,32,170); r[0] = Math.sqrt(g)*.9+f*.7+a*.4; r[1] = .47+(a-.5)*.3+(f-.5)*.3+(g>0?(o.id-.75)*.5:0); r[2] = .95-g*.2; }, // tierra
    (u,v) => { const o = celdas(u,v,15,15,180,.9), id = o.id, e = cl((o.d2-o.d1)*3), a = id*6.283; r[0] = (o.dx*Math.cos(a*3)+o.dy*Math.sin(a*3))*1.8+e*.9; r[1] = .2+id*.25+e*.2; r[2] = .55+id*.3; }, // hojas
  ], FZ = [1.3,1.6,1.4,2.6,1.7,1.9,2,2.2];
  function crea(T,ani=4) {
    const d = new Uint8Array(N*N*4*CAPAS.length), h = new Float32Array(N*N); CAPAS.forEach((f,c) => { const o = c*N*N*4, z = FZ[c]; for (let y=0,i=0;y<N;y++) for (let x=0;x<N;x++,i++) { f(x/N,y/N); h[i] = r[0]; d[o+i*4] = cl(r[1])*255; d[o+i*4+1] = cl(r[2])*255; }
      for (let y=0,i=0;y<N;y++) for (let x=0;x<N;x++,i++) { const a = (h[y*N+((x+N-1)&511)]-h[y*N+((x+1)&511)])*z, b = (h[((y+N-1)&511)*N+x]-h[((y+1)&511)*N+x])*z, l = 1/Math.sqrt(a*a+b*b+1); d[o+i*4+2] = 127.5+a*l*127; d[o+i*4+3] = 127.5+b*l*127; } });
    const t = new T.DataArrayTexture(d,N,N,CAPAS.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = ani; t.unpackAlignment = 4; t.needsUpdate = true; return t;
  }
  return {crea};
})();
