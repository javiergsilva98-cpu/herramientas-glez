// Mi corral: ordenar el prado de la granja escuela con el dedo. Recintos, caminos, vallas, flores, adornos y terreno.
// Un dedo pinta, arrastra lo elegido o mueve el mapa; con dos se mueve siempre y se acerca o se aleja. Cada cosa se guarda en cuanto se pone.
// c: lo que presta puebloui.js: {E(), S(), me(), apunta, decide, World, ic, eur, esc, ico, alSalir}
const PuebloTaller = c => {
  const PU = Pueblo, {World, ic, eur} = c, E = () => c.E(), S = () => c.S();
  const TABS = [['rec','Recintos'],['cam','Caminos'],['val','Vallas'],['flo','Flores'],['ado','Adornos'],['tierra','Terreno']], ESPECIE = {hen:'Gallinas',quail:'Codornices',perdiz:'Perdices',pavo:'Pavos',sheep:'Ovejas',goat:'Cabras',pig:'Cerdos',iber:'Ibéricos',cow:'Vacas',ox:'Bueyes'};
  // ed: null si no se está ordenando. sel: {tipo:'rec'|'ado', q, viejo: cómo estaba, ok, por}
  let ed = null, zona = 'prado', tab = 'rec', color = {cam:1,val:1,flo:1}, modo = 'pinta', trazo = null, atras = [], dicho = '', html = ''; const dedos = new Map(); let gesto = null;
  const capa = document.createElement('div'); capa.id = 'pcapa'; capa.hidden = true; document.querySelector('#hud').before(capa); const pan = document.createElement('div'); pan.id = 'ptaller'; pan.hidden = true; document.querySelector('#nav').after(pan);
  const nuevoId = () => { const b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map(x => (x%36).toString(36)).join(''); }, pintando = () => zona==='prado'&&!!PU.PINTA[tab], lim = (v,a,b) => Math.max(a,Math.min(b,v));

  // donde: 'prado' o 'pueblo'. En el pueblo solo hay adornos
  function abre(t,donde='prado') { if (ed) return; const m = c.me(); zona = donde; if (t) tab = t; if (zona==='pueblo') tab = 'ado'; modo = 'pinta'; ed = {x:zona==='pueblo'?lim(m.x,-16,16):lim(m.x,PU.limite(E())+4,-25),z:lim(m.z,-8,12)+2,zoom:1.25,sel:null,mueve:0}; atras = []; dicho = ''; capa.hidden = pan.hidden = false; document.body.classList.add('ordenando'); dibuja(); }
  function cierra() { if (!ed) return; if (trazo) finTrazo(); ed = null; dedos.clear(); gesto = null; capa.hidden = pan.hidden = true; document.body.classList.remove('ordenando'); c.alSalir(); }

  // ---- Panel ----
  const b = (a,t,cl='',no) => `<button data-t="${a}" class="${cl}" ${no?'disabled':''}>${t}</button>`;
  function dibuja() {
    if (!ed) return; const s = ed.sel, e = E(), din = S().cash; let h = '';
    if (s) { const rec = s.tipo==='rec', nuevo = !s.viejo, precio = nuevo ? rec ? PU.precio(e,s.q.t) : PU.ADO[s.q.k].c : rec ? cambio(s) : 0, falta = precio>din;
      h = `<div class="cab"><b>${rec?`Recinto de ${ESPECIE[s.q.h].toLowerCase()}`:PU.ADO[s.q.k].n}</b><small class="${s.ok&&!falta?'':'mal'}">${falta?`Te faltan ${eur(precio-din)}`:s.ok?'Arrástralo donde quieras':s.por}</small></div>${rec?`<div class="tira igual">${PU.TAM.map((T,i) => b('tam|'+i,T.n,s.q.t===i?'on':'')).join('')}</div>`:''}
      <div class="pie">${b('gira','Girar','btn alt')}${nuevo?'':b('quita',s.seguro?vale(s)?`¿Seguro? Te dan ${eur(vale(s))}`:'¿Seguro?':'Quitar','btn '+(s.seguro?'rojo':'alt'),rec&&s.q.b.length>0)}${b('suelta',nuevo?rec?'Cancelar':'Terminar':'Dejar como estaba','btn alt')}${b('pon',precio?`Poner · ${eur(precio)}`:'Poner aquí','btn',!s.ok||falta)}</div>${!nuevo&&rec&&s.q.b.length?'<small class="nota">Para quitarlo, sus animales tienen que volver antes a la granja.</small>':''}`; }
    else { h = `<div class="cab con"><div><b>${zona==='pueblo'?'Decorar el pueblo':'Ordenar el prado'}</b><small class="${dicho?'mal':''}">${dicho||(tab==='tierra'?`Tenéis ${e.tierra} de ${PU.PRADO.n} prados`:pintando()?modo==='mapa'?'Arrastra para mover el mapa':modo==='borra'?'Pasa el dedo por lo que quieras quitar':'Pinta con el dedo. Con dos, mueves el mapa':tab==='rec'?'Elige una especie, o toca un recinto para moverlo':'Elige un adorno, o toca uno para moverlo')}</small></div>${b('listo','Listo','btn')}</div>${zona==='pueblo'?'':`<div class="tabs">${TABS.map(([k,n]) => b('tab|'+k,n,tab===k?'on':'')).join('')}</div>`}`;
      if (tab==='rec') h += `<div class="tira todas">${Object.keys(ESPECIE).map(k => b('rec|'+k,`${ic(c.ico[k])}${ESPECIE[k]}`)).join('')}</div>`; else if (tab==='ado') h += `<div class="tira">${PU.estatuas(e).map(k => b('ado|'+k,`<b>${PU.ADO[k].n}</b><em>Gratis</em>`,'est')).join('')}${Object.entries(PU.ADO).filter(([,A]) => !A.est).map(([k,A]) => b('ado|'+k,`<b>${A.n}</b><em>${eur(A.c)}</em>`)).join('')}</div><small class="nota">Cada raza que completéis, macho y hembra, os da su estatua.</small>`;
      else if (tab==='tierra') { const p = PU.TIERRA[e.tierra]; h += p ? `<p>El prado crece hacia el oeste. Cada parcela da sitio para unos quince recintos más.</p>${b('compra',din<p?`Te faltan ${eur(p-din)}`:`Comprar terreno · ${eur(p)}`,'btn big',din<p)}` : '<p>El prado ya es todo vuestro.</p>'; }
      else h += `<div class="tira">${PU.PINTA[tab].map((o,i) => o ? b('color|'+i,`<i class="pt" style="background:${o.t}"></i>${o.n}<em>${o.c} €</em>`,modo==='pinta'&&color[tab]===i?'on':'') : '').join('')}</div>`;
      const pie = `${pintando()?b('modo|borra','Borrar','btn alt'+(modo==='borra'?' on':''))+b('modo|mapa','Mover mapa','btn alt'+(modo==='mapa'?' on':'')):''}${atras.length?b('atras','Deshacer','btn alt'):''}`; if (pie) h += `<div class="pie">${pie}</div>`; }
    if (h===html) return; html = h; const t = pan.querySelector('.tira'), x = t ? t.scrollLeft : 0, k0 = pan.dataset.k, k1 = s?'s':tab; pan.innerHTML = h; pan.dataset.k = k1; const n = pan.querySelector('.tira'); if (n&&k0===k1) n.scrollLeft = x;
  }
  const vale = s => Math.round((s.tipo==='rec' ? 3000*PU.TAM[s.viejo.t].c : PU.ADO[s.q.k].c)/2), cambio = s => Math.max(0,Math.round(6000*(PU.TAM[s.q.t].c-PU.TAM[s.viejo.t].c))); // agrandar un recinto cuesta la diferencia

  // ---- Lo que se está colocando ----
  function mide() { const s = ed.sel; s.por = zona==='prado'&&PU.enPueblo(s.q) ? 'Se sale del prado' : zona==='pueblo'&&!PU.enPueblo(s.q) ? 'Se sale del pueblo' : PU.estorba(E(),s.tipo,s.q); s.ok = !s.por; }
  function elige(tipo,q,viejo) { ed.sel = {tipo,q:{...q},viejo:viejo?{...q}:null}; mide(); dicho = ''; if (tipo==='ado'&&tab!=='ado') tab = 'ado'; if (tipo==='rec'&&tab!=='rec') tab = 'rec'; }
  function nuevo(tipo,q) { const e = E(), L = tipo==='rec'?e.rec:e.ado; if (L.length>=PU.TOPE[tipo]) { dicho = 'Ya no caben más en el prado'; return; } const p = {...q,id:nuevoId(),x:Math.round(ed.x*2)/2,z:Math.round((ed.z-2)*2)/2}, o = tipo==='rec'&&PU.hueco(e,tipo,{...p,aire:1.3})||PU.hueco(e,tipo,p); /* de primeras, con sitio para pasar entre recintos */ if (!o) { dicho = 'No queda sitio. Compra terreno o mueve algo'; return; } if (tipo==='rec') Object.assign(o,{b:[],n:0,com:0,mim:0,cri:0}); elige(tipo,o); acerca(o); }
  // Si lo nuevo cae fuera de lo que se ve, la vista va hasta allí
  function acerca(o) { if (Math.abs(o.x-ed.x)>3.5) ed.x = o.x; if (o.z-ed.z>1||o.z-ed.z<-7) ed.z = o.z+2; }
  function pon() { const s = ed.sel, e = E(); mide(); const nu = !s.viejo, eurs = nu ? s.tipo==='rec' ? PU.precio(e,s.q.t) : PU.ADO[s.q.k].c : s.tipo==='rec' ? cambio(s) : 0; if (!s.ok||S().cash<eurs) return; const {id,...v} = s.q; c.apunta({que:s.tipo+id,valor:s.tipo==='rec'?PU.plano(s.q):v,eur:eurs}); Sonido.event({k:'put'},S());
    if (nu&&s.tipo==='ado'&&!PU.ADO[s.q.k].est) { const g = {k:s.q.k,g:s.q.g}; ed.sel = null; const o = PU.hueco(E(),'ado',{...g,id:nuevoId(),x:s.q.x+(ed.x>s.q.x?1:-1)*Math.max(1,PU.ADO[g.k].r*2),z:s.q.z}); if (o) { elige('ado',o); acerca(o); } } else ed.sel = null; }

  // ---- Pintar ----
  // trazo: {c: capa, L: Map casilla -> [antes, ahora], eur}
  function pasa(g) {
    const e = E(), v = modo==='borra' ? 0 : color[tab], u = trazo.u||g, d = Math.hypot(g.x-u.x,g.z-u.z), n = Math.max(1,Math.ceil(d/.2)); for (let k=0;k<=n;k++) { const [i,j] = PU.casilla(u.x+(g.x-u.x)*k/n,u.z+(g.z-u.z)*k/n); if (i<0||i>=PU.PRADO.w*e.tierra||j<0||j>=PU.PRADO.h) continue; const a = PU.pintado(e,tab,i,j); if (a===v) continue;
      const q = i*PU.PRADO.h+j, antes = trazo.L.has(q) ? trazo.L.get(q)[0] : a, coste = v&&v!==antes ? PU.PINTA[tab][v].c : 0, tenia = trazo.L.has(q)&&trazo.L.get(q)[1]&&trazo.L.get(q)[1]!==antes ? PU.PINTA[tab][trazo.L.get(q)[1]].c : 0; if (trazo.eur+coste-tenia>S().cash) { dicho = 'No te llega para seguir pintando'; break; } trazo.eur += coste-tenia; trazo.L.set(q,[antes,v]); PU.pinta(e,tab,i,j,v); } trazo.u = g;
  }
  const guarda = (c0,L,cual,eurs) => { const e = E(), P = new Set(); for (const [q,v] of L) P.add(PU.pinta(e,c0,Math.floor(q/PU.PRADO.h),q%PU.PRADO.h,v[cual])); [...P].forEach((p,n) => c.apunta({que:c0+p,valor:E().capa[c0][p]?{s:E().capa[c0][p]}:null,eur:n?0:eurs})); };
  function finTrazo() { const t = trazo; trazo = null; if (!t||!t.L.size) return; guarda(t.c,t.L,1,t.eur); atras.push(t); if (atras.length>12) atras.shift(); Sonido.event({k:'put'},S()); }

  // Si al girar o agrandar ya no cabe por poco, se arrima al hueco más cercano
  function arrima(m=4) { const s = ed.sel; s.seguro = 0; mide(); if (s.ok) return; const o = PU.hueco(E(),s.tipo,s.q); if (o&&Math.hypot(o.x-s.q.x,o.z-s.q.z)<m) { s.q = o; mide(); acerca(o); } }

  // ---- Botones ----
  const HAZ = {
    tab:k => { tab = k; modo = 'pinta'; dicho = ''; }, color:i => { color[tab] = +i; modo = 'pinta'; dicho = ''; }, modo:m => { modo = modo===m ? 'pinta' : m; dicho = ''; }, listo:cierra, rec:h => nuevo('rec',{h,t:1,g:0,v:(Object.keys(ESPECIE).indexOf(h)+E().rec.length)%6,s:0,d:1,e:0,f:0}), ado:k => nuevo('ado',{k,g:0}),
    tam:i => { const s = ed.sel; if (s.tipo==='rec') { s.q.t = +i; arrima(); } }, gira:() => { const s = ed.sel; s.q.g = s.tipo==='rec' ? s.q.g?0:1 : (s.q.g+1)%4; arrima(); }, suelta:() => { ed.sel = null; }, pon,
    quita:() => { const s = ed.sel; if (s.tipo==='rec'&&s.q.b.length) return; if (!s.seguro) { s.seguro = 1; return; } S().cash += vale(s); c.apunta({que:s.tipo+s.q.id,valor:null}); if (s.tipo==='rec') for (const k of ['com','mim','cri']) c.decide(k+s.q.id,null); ed.sel = null; },
    atras:() => { const t = atras.pop(); if (!t) return; S().cash += t.eur; guarda(t.c,t.L,0,0); }, compra:() => { const e = E(), p = PU.TIERRA[e.tierra]; if (!p||S().cash<p) return; c.apunta({que:'tierra',valor:e.tierra+1,eur:p}); Sonido.event({k:'gold'},S()); ed.x = PU.limite(E())+7; },
  };
  pan.addEventListener('click',e => { const q = e.target.closest('[data-t]'); if (!q||q.disabled||!ed) return; const [a,...r] = q.dataset.t.split('|'); HAZ[a](...r); dibuja(); });

  // ---- Dedos ----
  const suelo = e => World.ground(e.x,e.y), dentro = g => { const s = ed.sel, r = s.tipo==='rec' ? PU.caja(s.q) : (a => ({x0:s.q.x-a,x1:s.q.x+a,z0:s.q.z-a,z1:s.q.z+a}))(Math.max(.7,PU.ADO[s.q.k].r)); return g.x>r.x0-.5&&g.x<r.x1+.5&&g.z>r.z0-1&&g.z<r.z1+.6; };
  function mueveMapa(a,z) { ed.x = zona==='pueblo' ? lim(ed.x-a,-17,17) : lim(ed.x-a,PU.limite(E())+2,-22); ed.z = lim(ed.z-z,-9,17); ed.mueve = .1; }
  capa.addEventListener('pointerdown',e => { if (!ed) return; e.preventDefault(); try { capa.setPointerCapture(e.pointerId); } catch {} dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (dedos.size===2) { if (trazo) finTrazo(); const [p,q] = [...dedos.values()]; gesto = {t:'dos',l:Math.hypot(p.x-q.x,p.y-q.y),zoom:ed.zoom,m:{x:(p.x+q.x)/2,y:(p.y+q.y)/2}}; return; } if (dedos.size>2) return;
    const m = {x:e.clientX,y:e.clientY}, g = suelo(m); if (!ed.sel&&pintando()&&modo!=='mapa') { gesto = {t:'pinta'}; trazo = {c:tab,L:new Map(),eur:0,u:null}; dicho = ''; pasa(g); return; } if (ed.sel&&dentro(g)) { gesto = {t:'lleva',dx:g.x-ed.sel.q.x,dz:g.z-ed.sel.q.z,m}; return; } gesto = {t:'mapa',m,de:m,t0:e.timeStamp,n:0}; });
  capa.addEventListener('pointermove',e => { const d = dedos.get(e.pointerId); if (!d||!ed||!gesto) return; d.x = e.clientX; d.y = e.clientY; const m = {x:d.x,y:d.y};
    if (gesto.t==='dos') { const [p,q] = [...dedos.values()]; if (!q) return; const n = {x:(p.x+q.x)/2,y:(p.y+q.y)/2}, a = suelo(gesto.m), b = suelo(n); mueveMapa(b.x-a.x,b.z-a.z); gesto.m = n; ed.zoom = lim(gesto.zoom*gesto.l/Math.max(30,Math.hypot(p.x-q.x,p.y-q.y)),.8,2.4); return; }
    if (gesto.t==='pinta') { const L = e.getCoalescedEvents ? e.getCoalescedEvents() : [], P = L.length ? L : [e]; for (const q of P) pasa(suelo({x:q.clientX,y:q.clientY})); return; } if (gesto.t==='lleva') { gesto.m = m; lleva(); return; }
    if (!gesto.n&&Math.hypot(m.x-gesto.de.x,m.y-gesto.de.y)<8) return; gesto.n = 1; const a = suelo(gesto.m), b = suelo(m); mueveMapa(b.x-a.x,b.z-a.z); gesto.m = m; });
  function lleva() { const s = ed.sel, g = suelo(gesto.m); s.seguro = 0; const x = Math.round((g.x-gesto.dx)*2)/2, z = Math.round((g.z-gesto.dz)*2)/2; if (x===s.q.x&&z===s.q.z) return; s.q.x = x; s.q.z = z; mide(); dibuja(); }
  const suelta = e => { if (!dedos.delete(e.pointerId)||!ed) return; const g = gesto; if (dedos.size) { gesto = null; return; } gesto = null; if (!g) return; if (g.t==='pinta') finTrazo(); else if (g.t==='mapa'&&!g.n&&e.type==='pointerup') { const p = suelo(g.m), q = PU.tocado(E(),p.x,p.z); if (q&&(zona==='pueblo')===PU.enPueblo(q.q)&&!(ed.sel&&ed.sel.q.id===q.q.id)) elige(q.tipo,q.q,1); else if (ed.sel) { ed.sel.q.x = Math.round(p.x*2)/2; ed.sel.q.z = Math.round(p.z*2)/2; arrima(2.5); } } dibuja(); };
  for (const k of ['pointerup','pointercancel']) capa.addEventListener(k,suelta);

  return {abre, cierra, toma(tipo,q) { if (!ed) return; tab = tipo; elige(tipo,q,1); acerca(q); dibuja(); }, get ed() { return ed; }, get ocupado() { return !!trazo; },
    // Lo que llega del servidor no borra lo que se está pintando ni lo que se tiene en la mano
    repasa() { if (!ed) return; const e = E(); if (trazo) for (const [q,v] of trazo.L) PU.pinta(e,trazo.c,Math.floor(q/PU.PRADO.h),q%PU.PRADO.h,v[1]); const s = ed.sel; if (s&&s.viejo) { const q = (s.tipo==='rec'?e.rec:e.ado).find(q => q.id===s.q.id); if (!q) ed.sel = null; else if (s.tipo==='rec') Object.assign(s.q,{b:q.b,n:q.n}); } if (ed.sel) mide(); dibuja(); },
    frame(dt) { if (!ed) return; ed.mueve = Math.max(0,ed.mueve-dt); if (gesto&&gesto.t==='lleva') { const w = innerWidth, h = pan.getBoundingClientRect().top, f = (v,a,b) => v<a ? (v-a)/a : v>b ? Math.min(1,(v-b)/50) : 0, x = f(gesto.m.x,46,w-46), y = f(gesto.m.y,90,h-50); if (x||y) { mueveMapa(-x*dt*11,-y*dt*12); ed.mueve = 0; lleva(); } } dibuja(); }};
};
