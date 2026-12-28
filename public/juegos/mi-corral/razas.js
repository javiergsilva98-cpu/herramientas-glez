// Mi corral: el dibujo de las razas. Cada raza tiene su color y, si lo merece, algo propio: cinturón, cuernos, flequillo, moño, rizos.
// Los nombres, las estrellas y cómo salen al criar están en sim.js (DATA.breeds, DATA.breed y litter). world.js lo usa en la finca y pueblodib.js en la granja escuela.
const RazasDib = ({Build, Many, P, part, base}) => {
  const B = () => new Build(), W = '#ffffff', bolas = (b,L) => { for (const [r,x,y,z,o] of L) b.ball(r,x,y,z,W,{lod:1,...o}); return b; }, dos = f => { const b = B(); for (const s of [-1,1]) f(b,s); return b; };
  // Lomos: todo va en blanco y el color se elige al dibujarlo
  P.rz_vc = new Many(bolas(B(),[[.56,0,.92,0,{lod:2,sz:.62}]]),80);
  P.rz_vm = new Many(bolas(B(),[[.3,.3,1.02,.3,{sx:.7}],[.34,-.3,.92,-.22,{sx:.66}],[.24,.24,.8,-.4,{sx:.8}],[.22,-.1,1.32,.12,{sy:.6}],[.2,-.36,.9,.42,{sx:.6}]]),80);
  P.rz_vk = new Many(dos((b,s) => { b.cyl(.085,.07,.42,s*.17,.24,0,'#f2e3c0',{n:8,rz:-s*1.15}); b.cyl(.07,.045,.42,s*.5,.4,0,'#efdcb0',{n:8,rz:-s*.5}); b.cyl(.045,.012,.34,s*.68,.74,0,'#6a5444',{n:8,rz:s*.12}); }),80);
  P.rz_vf = new Many(bolas(B(),[[.12,0,.3,.24,{sy:1.5}],[.11,-.12,.24,.27,{sy:1.8,rz:.2}],[.11,.12,.24,.27,{sy:1.8,rz:-.2}],[.1,-.2,.24,.14,{sy:1.6}],[.1,.2,.24,.14,{sy:1.6}],[.1,0,.38,.1,{}]]),80);
  P.rz_vp = new Many(dos((b,s) => { for (let i=0;i<6;i++) b.ball(.16,s*.4,.62+(i%2)*.1,-.5+i*.2,W,{lod:1,sy:1.7,sx:.6}); }),80);
  P.rz_cc = new Many(bolas(B(),[[.405,0,.5,.12,{lod:2,sz:.5}]]),80);
  P.rz_cm = new Many(bolas(B(),[[.17,.24,.62,.14,{sx:.7}],[.2,-.24,.56,-.12,{sx:.7}],[.15,.2,.48,-.28,{sx:.8}],[.14,-.05,.83,.05,{sy:.5}],[.12,-.26,.5,.26,{sx:.7}]]),80);
  P.rz_ct = new Many(bolas(B(),[[.37,0,.5,-.3,{lod:2,sz:.72}]]),80);
  P.rz_cr = new Many((() => { const b = B(); for (let i=0;i<34;i++) { const y = 1-i/34*1.5, a = i*2.4, q = Math.sqrt(Math.max(0,1-y*y)); b.ball(.095,Math.cos(a)*q*.35,.5+y*.35,Math.sin(a)*q*.5,W,{lod:1}); } return b; })(),80);
  P.rz_gf = new Many(bolas(B(),[[.31,0,.65,.2,{lod:2,sz:.95}],[.185,0,.83,.35,{sy:1.5,rx:.5}]]),80);
  P.rz_gk = new Many(dos((b,s) => { for (let i=0;i<8;i++) { const a = i/7*1.9; b.ball(.062-i*.005,s*(.08+i*.022),.18+Math.sin(a)*.42,-.02-(1-Math.cos(a))*.3,i%2?'#a08a70':'#84705a',{lod:1}); } }),80);
  P.rz_gl = new Many((() => { const b = B(); for (const s of [-1,1]) for (let i=0;i<7;i++) for (let j=0;j<2;j++) b.ball(.12,s*(.2+j*.09),.72-j*.24,-.4+i*.13,W,{lod:1,sy:1.7}); for (let i=0;i<5;i++) b.ball(.13,0,.88,-.34+i*.15,W,{lod:1}); return b; })(),80);
  P.rz_ok = new Many(dos((b,s) => { b.cyl(.05,.015,.42,s*.07,.26,-.02,'#6b5a4c',{n:7,rz:-s*.22,rx:-.2}); for (let i=0;i<7;i++) { const a = i/6*3.6; b.ball(.055-i*.004,s*(.2+Math.sin(a)*.1),.2-(1-Math.cos(a))*.13,.02-Math.sin(a)*.05+i*.02,'#7d6a58',{lod:1}); } }),80);
  P.rz_oc = new Many(dos((b,s) => { for (let i=0;i<10;i++) { const a = i/9*5; b.ball(.07-i*.004,s*(.22+i*.012),.17+Math.cos(a)*.13,-.03-Math.sin(a)*.14,i%2?'#d9c7a0':'#c2ae86',{lod:1}); } }),80);
  P.rz_hm = new Many(bolas(B(),[[.15,0,.36,.02,{lod:2}],[.1,-.1,.34,-.02,{}],[.1,.1,.34,-.02,{}],[.1,0,.42,-.06,{}],[.09,0,.38,.11,{}]]),80);
  P.rz_hp = new Many((() => { const b = B(); for (let i=0;i<22;i++) { const y = 1-i/22*1.7, a = i*2.4, q = Math.sqrt(Math.max(0,1-y*y)); b.ball(.12,Math.cos(a)*q*.28,.42+y*.26,Math.sin(a)*q*.34,W,{lod:1}); } return b; })(),80);
  P.rz_hs = new Many((() => { const b = B(); for (let i=0;i<20;i++) { const y = .85-i/20*1.3, a = i*2.4, q = Math.sqrt(Math.max(0,1-y*y)); b.ball(.045,Math.cos(a)*q*.3,.42+y*.285,Math.sin(a)*q*.36,W,{lod:1}); } return b; })(),80);
  P.rz_qp = new Many(B().cyl(.018,.022,.16,0,.52,.2,'#2c2422',{n:5,rx:.3}).ball(.06,0,.71,.29,'#2c2422',{lod:1,sy:1.4,sz:.8}).ball(.09,0,.38,.24,'#2c2422',{lod:1}).ball(.05,0,.47,.22,'#ffffff',{lod:1,sx:2.4,sy:.5}),80);
  P.rz_qs = new Many(bolas(B(),[[.09,.1,.36,.06,{}],[.1,-.1,.34,-.08,{}],[.08,.08,.32,-.18,{}],[.07,-.03,.5,.12,{}],[.12,0,.26,.16,{}]]),80);
  P.rz_pc = new Many((() => { const b = B(); for (let i=-2;i<=2;i++) b.ball(.06,i*.05,.78-Math.abs(i)*.02,.12,'#d8322b',{lod:1,sy:2.2,sx:.6,rz:-i*.3}); b.ball(.06,0,.68,.32,'#ffffff',{lod:1,sy:.6}); return b; })(),80);
  P.rz_to = new Many((() => { const b = B(); for (let i=-4;i<=4;i++) { const a = i*.3; b.ball(.09,Math.sin(a)*.76,.62+Math.cos(a)*.76,-.29,'#3f8fe0',{lod:1,sz:.5}); b.ball(.045,Math.sin(a)*.76,.62+Math.cos(a)*.76,-.25,'#ffb52e',{lod:1,sz:.6}); } return b; })(),40);
  P.rz_tr = new Many((() => { const b = B(); for (let i=-7;i<=7;i++) { const a = i*.21; for (const [d,r] of [[.62,.13],[.92,.12],[1.2,.11]]) b.ball(r,Math.sin(a)*d,.5+Math.cos(a)*d,-.42,i%2?'#ffffff':'#eef3f8',{lod:1,sx:.7,sy:1.6,sz:.3,rz:-a}); b.ball(.05,Math.sin(a)*1.26,.5+Math.cos(a)*1.26,-.38,'#bfe3f2',{lod:1,sz:.5}); } return b; })(),40);
  // Por especie y raza: c, color del cuerpo; f, de la cara; y lo que lleva en el lomo (b) y en la cabeza (h), cada cosa con su color
  P.rz_gu = new Many(B().cyl(.07,.008,.6,0,.2,.12,'#ffe08a',{n:8,rx:.35}).ball(.09,0,.2,.1,W,{lod:1}),40);
  P.rz_gs = new Many(dos((b,s) => { for (let i=0;i<9;i++) b.ball(.055-i*.003,s*(.08+i*.012)+Math.sin(i*1.4)*.05,.2+i*.075,-.02+Math.cos(i*1.4)*.05,i%2?'#a08a70':'#c2ae8a',{lod:1}); }),80);
  P.rz_hc = new Many((() => { const b = B(); for (let i=0;i<4;i++) for (const s of [-1,0,1]) b.ball(.09,s*.09,.6-i*.13,-.42-i*.13,W,{lod:1,sx:.6,sy:1.4,rx:.7}); return b; })(),80);
  P.rz_co = new Many((() => { const b = B().cyl(.15,.15,.09,0,.3,.02,'#ffc21f',{n:12}); for (let i=0;i<6;i++) b.ball(.035,Math.cos(i*1.047)*.14,.42,.02+Math.sin(i*1.047)*.14,i%2?'#e2574c':'#ffe27a',{lod:1,sy:1.7}); return b; })(),40);
  // Por especie y raza: c, color del cuerpo; f, de la cara; y lo que lleva en el lomo (b) y en la cabeza (h), cada cosa con su color. 'iris' cambia de color sin parar
  const N = '#35302f', ORO = '#ffcb35', X = {
    cow:[,,{h:[['vf','#d0703c'],['vk',W]],b:[['vp','#d0703c']]},{c:'#e0a468',f:'#f0cfa4'},{b:[['vm','#a8452c']]},{c:'#4a4342',b:[['vc',W]]},{c:'#a9502c',h:[['vk',W]]},{c:'#f0cf9a'},{c:'#7f8790'},{c:'#ffffff',b:[['vm','#ffffff'],['vp','#ffffff']],h:[['vk',W]]},{c:'#8fa8ff',b:[['vm','#ffe9a0']],h:[['co',W]]},{c:'#ff9fb8',b:[['vm','#fff3f6']],h:[['vf','#5fae3a']]}],
    ox:[,,,{c:'#8e4526'},{c:'#a9a49c',f:'#7d7872',h:[['vk',W]]},{c:'#4a423e',b:[['vm','#6d5f57']],h:[['vf','#2f2927']]},{c:'#d9a463',h:[['vk',W],['vf','#c98f4c']]},{c:'#d98242'},{c:'#6a4c3a',b:[['vc','#a07b5c']]},{c:'#fbf6ec',f:'#e6e0d6'},{c:'#9aa0a6',b:[['vm','#6fae4a'],['vp','#6fae4a']],h:[['vk',W]]},{c:'#4b5a86',b:[['vm','#ffe14a']],h:[['vk',W],['vf','#cfe0ff']]}],
    pig:[,,,{c:'#4b4442',b:[['cc','#ffd9d4']]},{f:'#4a4341',b:[['ct','#4a4341']]},{c:'#e8c98a',b:[['cr','#f0d79c']]},{c:'#f6cfc4',b:[['cm',N]]},{c:'#5a5352'},{c:'#ffe9e4',b:[['cm','#6d6663']]},{c:'#d9954e',b:[['cr','#c07a38'],['cm',N]]},{c:'#6fd3a0',h:[['co',W]]},{c:ORO,b:[['cm','#fff2b0']],h:[['co',W]]}],
    iber:[,,,{c:'#8a6a60',b:[['cr','#5a4642']]},{c:'#8f4a34',b:[['cm','#5b2f24']]},{c:'#e0ad4f'},{c:'#3c3837',b:[['cr','#2c2928']]},{c:'#4f474a'},{c:'#b06a4a',b:[['ct','#7e4632']]},{c:'#c9a090',b:[['cm','#3b3230']]},{c:ORO,h:[['co',W]]},{c:'#4a382f',b:[['cr','#6b5140'],['cm','#d9b98a']],h:[['co',W]]}],
    goat:[,,{h:[['gk',W]]},{b:[['gf','#8a4a2c']],f:'#8a4a2c'},{c:'#6f4a34',b:[['gl','#7d563d']],h:[['gk',W]]},{b:[['gf',N],['gl',W]],f:N,h:[['gk',W]]},{c:'#fff6e4',b:[['gl','#fffaf0']]},{c:'#c9713c'},{c:'#ffffff',h:[['gk',W]]},{c:'#f6e7cf',b:[['gl','#f2dfc0']],h:[['gs',W]]},{c:'#fff4fb',b:[['gl','iris']],h:[['gu',W]]},{c:'#3a3f78',b:[['gl','#6a5fc0']],f:'#2c2f5c',h:[['gs','#cfd4ff']]}],
    sheep:[,,,{c:'#fffaf2',f:'#4a3a32'},{c:'#f3ead8',f:'#3a3331',h:[['oc',W]]},{c:'#ffffff',f:'#1f1c1c',h:[['oc',W]]},{c:'#a58a74',f:'#f6efe6',h:[['ok',W]]},{c:'#fff3df',f:'#d9b48c'},{c:'#a9b6c6',f:'#5f6b7a'},{c:'#d8c3a0',f:'#8a6a4c',h:[['gs',W]]},{c:'iris',f:'#fffaf2'},{c:'#e4f3ff',f:'#ffffff',h:[['gu',W]]}],
    hen:[,,,{c:'#4a4442',b:[['hs',W]]},{c:'#fdf6ea',b:[['hp','#fffaf2']],h:[['hm','#fffaf2']]},{c:'#2d2a33',f:'#2d2a33'},{c:'#3a3a44',h:[['hm',W]]},{c:'#c96a3a',b:[['hs','#f3d9a0']]},{c:'#6a625e',f:'#c9803f'},{c:'#e8b04a',b:[['hc','#7a3f2a']]},{c:ORO,b:[['hs','#fff2b0']],h:[['co',W]]},{c:'#3b3a7a',b:[['hs','iris']],h:[['hm','#6a5fc0']]}],
    quail:[,,,{c:'#8a7f8f',b:[['qs',W]]},{c:'#f3dcae',b:[['qs','#7a4b2f']]},{c:'#a9b6cc',b:[['qp',W]]},{c:'#ffffff',b:[['qs',W]]},{c:'#f0d8b8'},{c:'#7fa0d8',b:[['qs','#b0603a']]},{c:'#c9b0a0',b:[['qs',N],['qp',W]]},{c:'#c8f4ff',b:[['qs','#e8fbff'],['qp',W]]},{c:'#ff7a4a',b:[['qs','#ffd23a']]}],
    perdiz:[,,,{c:'#d9a08a'},{c:'#dfe6ee'},{c:'#4f9c84',b:[['pc',W]]},{c:'#b9d4ff'},{c:'#e8b06a'},{c:'#c9a0b0'},{c:'#b0704a',b:[['pc',W]]},{c:'#ff6a3a',b:[['pc',W]]},{c:'#9fe4ff',b:[['pc','#bfe8ff']]}],
    pavo:[,,,{c:'#5d5a63'},{c:'#ff9a6a'},{c:'#b9f0d0',b:[['to',W]]},{blanco:1,b:[['tr',W]]},{c:'#a9b4c4'},{c:'#e0d2c0',b:[['to','#d8c0a0']]},{blanco:1,b:[['to','#5a5560']]},{c:'#ffb0e0',b:[['tr','iris']]},{blanco:1,c:'#ffe27a',b:[['tr','#ff8a5a'],['to',W]]}],
  };
  const IR = Array.from({length:36},(_,i) => { const f = n => { const q = (n+i/3)%12; return Math.round(255*(.78-.22*Math.max(-1,Math.min(q-3,9-q,1)))).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); }), vivo = c => c==='iris' ? IR[Math.floor(performance.now()/90)%36] : c;
  const de = (h,r) => X[h]&&X[h][r]||{}, pega = (L,x,y,z,rx) => { if (L) for (const [m,c] of L) part(P['rz_'+m],vivo(c),x,y,z,rx); };
  const color = (h,r,c) => vivo(de(h,r).c||c), cara = (h,r,c) => vivo(de(h,r).f)||color(h,r,c), lomo = (h,r,rx=0) => pega(de(h,r).b,0,0,0,rx), cabeza = (h,r,y,z,rx=0) => pega(de(h,r).h,0,y,z,rx);
  const LEGS = [[-1,1,1],[1,1,-1],[-1,-1,-1],[1,-1,1]], G = {pig:['pig',1.15,.6,.46,.18,.3,.27], goat:['goat',1.12,1.02,.44,.15,.29,.42], cow:['cow',1.18,1.12,.82,.26,.48,.52]}; G.iber = G.pig; G.ox = G.cow;
  const BASE = {cow:['#ffffff','#efc08a','#d0703c'], ox:['#c98a52','#f3d6a6','#57504f'], pig:['#ffffff','#d98a6e','#8d8488'], iber:['#6f5552','#a85c48','#d8b4a8'], goat:['#ffffff','#8a5238','#e8a94f'], sheep:['#fffaf2','#ffeeb0','#4d4644'], hen:['#ffffff','#55505e','#9fb6cc'], quail:['#ffffff','#ffe27a','#9cc3ff'], perdiz:['#ffffff','#e8c08f','#ffffff'], pavo:['#ffffff','#ffffff','#8fd0ff']};
  // Un animal cualquiera, mayor, donde se diga. o: {go, come, t}
  function bicho(h,r,x,z,a,s,o) {
    const c = color(h,r,BASE[h][r]||'#ffffff'), ph = o.t*(h==='cow'||h==='ox'?7:12)+x, sw = o.go?Math.sin(ph)*.5:0, y = o.go?Math.abs(Math.sin(ph))*.05:0;
    if (G[h]) { const [m,k,hy,hz,lx,lz,ly] = G[h], Y = o.come?hy*.55:hy, R = o.come?.6+Math.sin(o.t*6)*.08:0; base(x,y,z,a,o.go?Math.sin(ph)*.05:0,k*s); part(P[m],c); lomo(h,r); part(P[m+'Head'],cara(h,r,c),0,Y,hz,R); cabeza(h,r,Y,hz,R); for (const [i,j,q] of LEGS) part(P[m+'Leg'],c,i*lx,ly,j*lz,sw*q); }
    else if (h==='sheep') { base(x,y,z,a,0,1.12*s); part(P.sheepBody,'#f3b7a0'); part(P.fleece,c); lomo(h,r); const Y = o.come?.44:.74, R = o.come?.7:0; part(P.sheepHead,cara(h,r,c),0,Y,.5,R); cabeza(h,r,Y,.5,R); for (const [i,j,q] of LEGS) part(P.sheepLeg,'#fff',i*.17,.35,j*.26,sw*q); }
    else if (h==='hen') { base(x,y,z,a,0,1.2*s); part(P.hen,c); lomo(h,r); const Y = o.come?.44:.68, Z = o.come?.36:.26, R = o.come?.9:0; part(P.henHead,cara(h,r,c),0,Y,Z,R); cabeza(h,r,Y,Z,R); for (const i of [-1,1]) part(P.henLeg,'#fff',i*.11,.21,0,sw*i); }
    else { base(x,y,z,a,0,{quail:1.5,perdiz:1.6,pavo:1.2}[h]*s,o.come?.3+Math.sin(o.t*9)*.1:0); part(P[h==='quail'?'quail':h==='perdiz'?(r===2?'nival':'partridge'):r===1||de(h,r).blanco?'turkeyW':'turkey'],c); lomo(h,r); const l = h==='pavo'?.13:.07; for (const i of [-1,1]) part(P.henLeg,'#fff',i*l,h==='pavo'?.24:.16,0,sw*i); }
  }
  return {color, cara, lomo, cabeza, bicho, blanco:(h,r) => !!de(h,r).blanco};
};
