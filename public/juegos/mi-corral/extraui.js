// Fichas, letreros y avisos de las sorpresas, los vecinos con historia, los adornos y las visitas a amigos.
// main.js lo llama una vez con lo suyo (k) y usa lo que devuelve en events(), labels() y hud().
const ExtraUI = k => {
  const {$, ic, eur, num, esc, need, PAGE, A, open, close, show, card, banner, pop, pin, keep, kind, PI, STAR, poner} = k, S = () => k.S(), V = () => S().v2;
  const linea = t => `<p class="dice">${esc(t)}</p>`;
  const FOTO = {farol:'lamp', veleta:'hen', enano:'enano', fuente:'drop', banco:'banco', molinillo:'molinillo', espanta:'espanta', bebedero:'pajaro'};

  // ---- Adornos ----
  const guardados = () => Object.keys(V().adornos).filter(a => V().adornos[a]>0&&Extra.vale(a)), FT = a => FOTO[a]?ic(FOTO[a]):`<img alt="" src="${k.World.fotoAdorno(a)}">`;
  const adornos = () => { const G = guardados(), n = V().puestos.length; return G.length||n ? `<h3>Adornos<small>Ponlos donde quieras de tu finca</small></h3>${G.length?`<div class="cosas">${G.map(a => `<button data-a="adorno|${a}">${FT(a)}<b>${V().adornos[a]}</b><small>${Extra.nombre(a)}</small></button>`).join('')}</div>`:''}${n?`<button class="btn alt big" data-a="moverado">Mover un adorno</button>`:''}` : ''; };
  { const f = PAGE.mochila; PAGE.mochila = () => { const [t,h] = f(); return [t,h+adornos()]; }; }
  A.adorno = a => { const p = Place.treeSpot(S(),{x:S().p.x+1,z:S().p.z},-1,Place.adorno); if (!p) return banner('No queda sitio. Compra más terreno'); if (S().room) return banner('Sal a la finca para ponerlo'); poner(a,-1,p); };
  A.moverado = () => { if (S().room) return banner('Sal a la finca para moverlos'); const L = V().puestos; let n = 0; L.forEach((o,i) => { if (Math.hypot(o.x-S().p.x,o.z-S().p.z)<Math.hypot(L[n].x-S().p.x,L[n].z-S().p.z)) n = i; }); if (L[n]) poner(L[n].k,n,L[n]); };

  // ---- Vecinos ----
  const corazones = who => { const h = Sim.hearts(S(),who); return `<span class="love" aria-label="${h} de 5 corazones">${'♥'.repeat(h)}<s>${'♥'.repeat(5-h)}</s></span>`; };
  PAGE.vecino = () => { const c = V().cap; if (!c) return ['Vecinos','<p>Ya se ha ido.</p>']; const p = Extra.capPaso(S()), H = Extra.HIST[c.who], n = H.pasos.length; return [c.who, `<div class="mast">${ic('heart')}<div><b>${H.frase}</b>${corazones(c.who)}<small>Su historia: parte ${c.i+1} de ${n}</small></div></div>${p.di.map(linea).join('')}${p.pide?`<div class="need">${Object.keys(p.pide).map(g => `<span>${ic(g)}${p.pide[g]} de ${DATA.goods[g].n.toLowerCase()}</span>`).join('')}</div>`:''}<button class="btn big" data-a="acepta">Cuenta conmigo</button><button class="btn alt big" data-a="close">Luego vengo</button>`]; };
  A.acepta = () => { const c = V().cap; if (Extra.acepta(S())) { close(); banner(`${ic('heart')}${esc(Extra.capPaso(S()).t)}`); keep(); } };
  { const f = PAGE.pedidos; PAGE.pedidos = () => { const [t,h] = f(), v = V(); if (!Extra.activa(S())) return [t,h]; return [t, `${h}<h3>Historias<small>Con más corazones te cuentan más</small></h3><div>${Object.keys(Extra.HIST).map(w => { const H = Extra.HIST[w], i = v.hist[w]||0, n = H.pasos.length, p = H.pasos[i], ya = v.cap&&v.cap.who===w&&v.cap.ok===1; return `<div class="row"><div><b>${w}</b><small>${!p?H.premio:ya?p.t:Sim.hearts(S(),w)<p.corazones?`Necesitas ${p.corazones} ${p.corazones>1?'corazones':'corazón'} con ${w}`:'Vendrá a verte un día de estos'}</small><div class="dots">${H.pasos.map((_,j) => `<i class="${j<i?'on':''}"></i>`).join('')}</div></div></div>`; }).join('')}</div>`]; }; }

  // ---- Vendedor ----
  PAGE.vendedor = () => { const e = V().ev; if (!e||e.k!=='vendedor') return ['Vendedor','<p>Ya ha recogido el carro. Volverá otro día.</p>']; if (e.hecho) return ['Vendedor','<p>¡Trato hecho! Hasta la próxima.</p>'];
    return ['Vendedor ambulante', `<p>«Todo de primera. Bueno, de segunda. Llévate una cosa, solo una.»</p><div>${e.of.map((o,i) => { const ok = o.dar ? S().pack[o.dar.g]>=o.dar.n : S().cash>=o.c, lleno = o.k==='saco'&&S().barn.corn>=Sim.barnCap(S()); return `<div class="row">${ic(o.k==='adorno'?FOTO[o.id]:o.k==='saco'?'corn':o.k==='cria'?PI[o.h]:'pan')}<div><b>${esc(o.n)}</b><small>${o.k==='adorno'?'Para ponerlo donde quieras':o.k==='saco'?`${o.cuanto} mazorcas`:o.k==='cria'?`Da un 50 % más. ${STAR[1]}`:'Andas más deprisa un rato'}</small></div><button class="btn" data-a="compra|${i}" ${ok&&!lleno?'':'disabled'}>${lleno?'Granero lleno':o.dar?`${o.dar.n} ${ic(o.dar.g)}`:eur(o.c)}${o.dar&&!ok?`<br><small>Llevas ${S().pack[o.dar.g]}</small>`:''}</button></div>`; }).join('')}</div>`]; };
  A.compra = i => { const o = V().ev&&V().ev.of&&V().ev.of[+i]; if (!Extra.compra(S(),+i)) return show(); close(); keep(); if (o.k==='adorno') A.adorno(o.id); else k.World.cheer(); };

  // ---- Feria ----
  PAGE.feria = () => { const e = V().ev; if (!e||e.k!=='feria') return ['Feria','<p>La feria ya ha terminado.</p>']; if (e.hecho) return ['Feria','<p>¡Hasta la próxima feria!</p>']; const L = Extra.candidatos(S(),e.h).slice(0,6), m = Extra.mimosF(S());
    return ['Feria del pueblo', `<div class="mast">${ic('cinta')}<div><b>${Extra.DATOS.feriaT[e.h]}</b><small>Cuentan la raza, el nivel y los mimos que has dado desde que se anunció: ${m} de 10</small></div></div><p>¿A quién presentas?</p><div>${L.map((o,i) => { const r = Sim.rank(e.h,o); return `<div class="row">${ic(PI[e.h])}<div><b>${esc(o.name||DATA.breeds[e.h][r]||kind(e.h))} ${STAR[r]}</b><div class="bar"><i style="width:${Math.min(100,Extra.puntos(S(),e.h,o))}%"></i></div></div><button class="btn" data-a="presenta|${i}">Presentar</button></div>`; }).join('')}</div>`]; };
  A.presenta = i => { if (Extra.presenta(S(),+i)) { close(); keep(); } else show(); };

  // ---- Lo que pasa ----
  const FERIA = ['','¡Primer premio!','Segundo premio','Tercer premio'], CINTA = ['','cinta','cinta2','cinta3'];
  const EV = {
    ficha:e => open(e.ficha), visita:e => banner(`${ic('talk')}${e.who} ha venido a verte`), dice:e => { card({i:'talk',h:e.who,p:'«'+e.t+'»'}); }, cava:e => { pop(e.x,e.z,e.si?'¡Aquí está!':e.t,1.6); k.World.burst(e.x,e.z,14,.4); if (e.si) banner(`${ic('gear')}${e.t}</div><div>Llévasela a Paco`,'lv'); },
    capitulo:e => { k.World.cheer(); k.World.burst(e.x??S().p.x,e.z??S().p.z,40,1.6); card({i:'heart',h:e.who,p:e.fin.map(t => '«'+t+'»').join(' '),x:`<span>${ic('coin')}+${eur(e.n)}</span>`}); if (e.premio) card({i:'star',h:'Fin de la historia',p:e.premio+'.'}); keep(); },
    tortilla:() => banner(`${ic('pan')}Carmen te ha dejado una tortilla</div><div>Doble experiencia 3 minutos`),
    tormenta:() => banner(`${ic('nube')}¡Tormenta!</div><div>Acércate a las ovejas para calmarlas`), calma:e => { pop(e.x,e.z,'Ya está, ya está…',1.8); k.World.event({k:'heart',x:e.x,z:e.z}); }, arcoiris:e => { k.World.cheer(); banner(`${ic('arco')}¡Todas tranquilas!</div><div>${ic('coin')}+${eur(e.n)}. El maíz ha crecido`,'lv'); }, escampa:() => banner(`${ic('sun')}Ha dejado de llover</div><div>El maíz ha crecido`),
    zorro:() => {}, ladra:e => banner(e.perro?`${ic('dog')}¡${esc(S().dog.name)} ladra! Hay un zorro</div><div>Ve hacia él para espantarlo`:`${ic('zorro')}¡Un zorro ronda los huevos!</div><div>Ve hacia él para espantarlo`), zorro_fuera:e => { pop(e.x,e.z,'¡Fuera!',1.6); k.World.cheer(); banner(`${ic('zorro')}¡El zorro ha salido corriendo!</div><div>${ic('coin')}+${eur(e.n)}`,'lv'); }, robo:e => banner(`${ic('zorro')}El zorro se ha llevado ${e.n} ${e.n>1?'huevos':'huevo'}</div><div>Se le veía contento`), zorro_nada:e => pop(e.x,e.z,'¿No hay huevos?',1.6),
    vendedor:() => banner(`${ic('cart')}Ha llegado un vendedor</div><div>Acércate a su carro`), comprado:e => banner(`${ic('cart')}${esc(e.o.n)}: ¡tuyo!`), adios:() => {},
    feria_aviso:e => card({i:'cinta',h:'Mañana hay feria',p:`Tema: «${e.tema}». Hasta entonces, mima a los tuyos: el jurado lo nota.`}), feria:() => banner(`${ic('cinta')}¡Hoy hay feria!</div><div>Busca al jurado en tu finca`,'lv'),
    feria_fin:e => { k.World.burst(e.x,e.z,50,1.6); if (e.puesto===1) k.World.cheer(); card({i:CINTA[e.puesto],h:FERIA[e.puesto],p:`«${e.di}» Tu escarapela ya cuelga en su recinto.`,x:`<span>${ic('coin')}+${eur(e.din)}</span>`}); }, feria_tarde:() => banner(`${ic('cinta')}La feria ha terminado</div><div>Otra vez será`),
  };
  function event(e) { if (EV[e.id]) EV[e.id](e); }

  // ---- Letreros ----
  function labels() {
    for (const [i,o] of Extra.actors(S()).entries()) if (o.k==='persona'&&!o.ya) pin('v2'+i,o.x,2.5,o.z,o.who?esc(o.who):o.look==='feria'?`${ic('cinta')}Jurado`:`${ic('cart')}Vendedor`,'vec'); const m = Extra.meta(S()), c = V()&&V().cap; if (m&&c.pj&&m.x===c.pj.x&&m.z===c.pj.z) { const p = Extra.capPaso(S()); if (p.pide) pin('v2p',m.x,3.5,m.z,`<div>${need({need:p.pide,have:c.hay})}</div>`,'col vec'); }
    if (V().ev&&V().ev.k==='tormenta') S().sheep.forEach((o,i) => { if (V().ev.mal[i]) pin('susto'+i,o.x,1.9,o.z,'¡Beee!','no'); });
    V().puestos.forEach((o,i) => { if (o.k==='bebedero'||Math.hypot(o.x-S().p.x,o.z-S().p.z)>1.1) return; pin('ado'+i,o.x,o.k==='fuente'?1.6:2,o.z,Extra.nombre(o.k)); });
  }
  // Si quien te busca queda fuera de la pantalla, una señal en el borde dice hacia dónde está
  const borde = document.createElement('div'); borde.className = 'borde'; borde.hidden = true; $('#pins').after(borde);
  function busca() {
    const s = S(), v = V(); if (!v||s.visita||s.room||!k.libre()) return null; const e = v.ev, m = Extra.meta(s), c = v.cap;
    if (e&&e.k==='zorro'&&e.fase!=='huye'&&e.fase!=='viene') return {i:'zorro',x:e.x,z:e.z}; if (m) return {i:'heart',x:m.x,z:m.z};
    if (e&&(e.k==='vendedor'||e.k==='feria')&&!e.hecho&&!e.fuera) return {i:e.k==='feria'?'cinta':'cart',x:e.x,z:e.z}; if (c&&c.pj&&!c.ok&&!c.pj.fuera) return {i:'talk',x:c.pj.x,z:c.pj.z}; return null;
  }
  function senal() {
    const q = busca(), p = q&&k.World.toScreen(q.x,1,q.z), W = innerWidth, H = innerHeight, a = 34, y0 = Math.min(H/2,Math.max(150,(window.pie||0)+30)), y1 = H-150; if (!q||p.x>a&&p.x<W-a&&p.y>y0-30&&p.y<y1+30) { borde.hidden = true; return; }
    const cx = W/2, cy = (y0+y1)/2, dx = p.x-cx, dy = p.y-cy, t = Math.min(1,(W/2-a)/Math.max(1,Math.abs(dx)),(y1-y0)/2/Math.max(1,Math.abs(dy))); if (borde._i!==q.i) { borde._i = q.i; borde.innerHTML = `<b></b>${ic(q.i)}`; }
    borde.hidden = false; borde.style.transform = `translate(${cx+dx*t-22}px,${cy+dy*t-22}px)`; borde.firstChild.style.transform = `rotate(${Math.atan2(dy,dx)}rad)`;
  }
  // Encargo del vecino, bajo las rachas de rapidez y experiencia
  const chip = () => { senal(); const m = S().visita ? null : Extra.meta(S()); return m ? `<div class="cap">${ic('heart')}${esc(m.t)}${m.n>1?` ${m.have}/${m.n}`:''}</div>` : ''; };

  // ==== Amigos. Solo en la web y con cuenta ====
  let am = null, casa = null, con = null, sello = 0, frase = 0, foto = 0, aviso = '', propuesto = null, pidiendo = false; // am: lo último que ha dicho el servidor. casa: tu granja, mientras visitas otra
  const LEJOS = '<p>Para jugar con otra persona hay que hacerlo en la web, con la sesión iniciada. Allí os visitáis, os ayudáis y hacéis encargos entre los dos.</p>', dueno = () => casa||S(), amigo = c => am&&(am.amigos||[]).find(a => a.codigo===c);
  async function trae() { const r = await Amigos.pide(); if (r.mal) { am = {mal:r.mal, cod:r.cod}; return am; } am = r; firmes(); dejados(); buzon(); return am; }
  // Al servidor solo se le avisa de lo que ya estaba en la partida guardada. Si ese guardado no vale, porque se ha jugado en otro aparato, el regalo o el premio vuelve a llegar allí
  const recien = new Map(), firme = k => Date.now()-(recien.get(k)||0)>5000;
  function firmes() {
    const a = dueno().amigos||{}, vistos = a.vistos||[], cobrados = a.cobrados||[], ya = (am.buzon||[]).map(m => Number(m.id)).filter(id => vistos.includes(id)), ids = ya.filter(id => firme('m'+id)); am.buzon = (am.buzon||[]).filter(m => !ya.includes(Number(m.id)));
    if (ids.length) Amigos.pide('recibido',{ids}); for (const e of am.encargos||[]) if (cobrados.includes(e.id)&&firme('e'+e.id)) Amigos.pide('cobrado',{id:e.id}); am.encargos = (am.encargos||[]).filter(e => !cobrados.includes(e.id));
  }
  // Encargos que cualquiera de los dos ha dejado: se recupera lo puesto. Vale también de visita, sobre tu propia granja
  function dejados() {
    const s = dueno(), L = (am.encargos||[]).filter(e => e.dejado); am.encargos = (am.encargos||[]).filter(e => !e.dejado); if (!s.made) return;
    for (const e of L) { const v = Amigos.devuelve(s,e); if (!v) continue; recien.set('e'+e.id,Date.now()); k.guarda(s); const t = v.map(([g,n]) => `${DATA.goods[g].n.toLowerCase()} (${n})`).join(' y ');
      card({i:'team', h:'Encargo dejado', p:`${e.id===dejo?'Ya podéis empezar otro.':`${e.nombre} ha dejado el encargo que teníais a medias.`}${t?` Vuelve a tu granero: ${t}.`:''}`}); }
    if (L.length) setTimeout(() => { if (!k.ocupado()) trae(); },6000);
  }
  // Lo recibido se mete en tu granja, se guarda y entonces se avisa al servidor
  function buzon() {
    if (casa||!S().made||!am.buzon||!am.buzon.length) return; const {ids,cosas} = Amigos.recibe(S(),am.buzon); am.buzon = []; ids.forEach(id => recien.set('m'+id,Date.now())); k.guarda(S()); setTimeout(() => { if (!k.ocupado()) trae(); },6000); if (!cosas.length) return;
    const t = c => c.tipo==='regalo' ? `${c.de} te ha mandado ${DATA.goods[c.cosa].n.toLowerCase()} (${c.n}).` : c.tipo==='adorno' ? `${c.de} te ha regalado: ${Extra.DATOS.adornos[c.cosa].toLowerCase()}.` : c.tipo==='firma' ? `${c.de} ha firmado: ${Amigos.PEGATINAS[c.p]} «${Amigos.FRASES[c.f]}»` : `${c.de} ${{mimo:'ha mimado a tus animales',comer:'ha llenado un comedero',segar:'ha segado maíz para ti',cabra:'ha traído una cabra de vuelta'}[c.que]}.`;
    card({i:'team', h:'Has tenido visita', p:cosas.slice(0,5).map(t).join(' ')});
  }
  let ultima = 0; function mandaFoto() { if (!am||!am.yo||casa||!S().made||Date.now()-ultima<6e5) return; ultima = Date.now(); Amigos.pide('escaparate',{datos:Amigos.foto(S())}); }
  if (k.Save.web) setTimeout(() => { if (S()&&S().made) trae().then(() => { mandaFoto(); }); },5000), setInterval(() => { if (!document.hidden&&S()&&am&&am.yo) { mandaFoto(); if (!casa&&k.libre()) trae(); } },12e4);
  const error = r => { aviso = r.mal||''; if (r.mal) show(); return !!r.mal; };
  PAGE.amigos = () => {
    if (!k.Save.web) return ['Jugar con amigos',LEJOS+(k.WEB?`<a class="btn big" href="${k.WEB}" target="_blank" rel="noopener">Abrir la web</a>`:'')]; if (!am) return ['Jugar con amigos','<p role="status">Llamando a los vecinos…</p>'];
    if (am.mal) return ['Jugar con amigos',`<p role="status">${esc(am.mal)}</p><button class="btn alt big" data-a="amigos">Probar otra vez</button>`]; if (am.usuario===null) return ['Jugar con amigos',LEJOS+(A.login?'<button class="btn big" data-a="login">Iniciar sesión</button>':'')];
    const mal = aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:''; if (!am.yo) return ['Jugar con amigos',`<p>Ponle nombre a tu granja. Es lo que verán tus amigos, junto con tu finca, sin tu dinero.</p><input id="an" class="campo" maxlength="16" autocomplete="off" aria-label="Nombre" placeholder="Tu nombre">${mal}<button class="btn big" data-a="alta">Empezar</button>`];
    const f = dueno().amigos&&dueno().amigos.firmas||[];
    return ['Amigos',`<div class="row"><div><b>${esc(am.yo.nombre)}</b><small>Tu código, para que te añadan</small></div><strong class="cod">${esc(am.yo.codigo)}</strong></div>${mal}<div>${(am.amigos||[]).map(a => `<div class="row">${ic('team')}<div><b>${esc(a.nombre)}</b><small>${a.aceptada?a.granja?'Puedes ir a su granja':'Aún no ha abierto la granja':a.mia?'Falta que acepte':'Quiere ser tu amigo'}</small></div>${a.aceptada?`<button class="btn" data-a="amistad|${esc(a.codigo)}">Ver</button>`:a.mia?'':`<button class="btn" data-a="aceptar|${esc(a.codigo)}">Aceptar</button>`}</div>`).join('')||'<p>Aún no tienes amigos aquí. Pide un código o da el tuyo.</p>'}</div><div class="lab">Añadir con su código</div><div class="junto"><input id="ac" class="campo" maxlength="12" autocomplete="off" autocapitalize="characters" aria-label="Código de tu amigo"><button class="btn" data-a="pedir">Añadir</button></div>${f.length?`<h3>Libro de visitas</h3><div>${f.slice(0,8).map(x => `<div class="row"><span class="peg">${Amigos.PEGATINAS[x.p]||'⭐'}</span><div><b>${esc(x.de)}</b><small>${Amigos.FRASES[x.f]||''}</small></div></div>`).join('')}</div>`:''}`];
  };
  A.amigos = async () => { aviso = ''; open('amigos'); if (!k.Save.web) return; am = null; show(); await trae(); if (k.sheet()==='amigos') show(); };
  const haz = async (accion,datos,luego) => { if (pidiendo) return; pidiendo = true; aviso = ''; const r = await Amigos.pide(accion,datos); pidiendo = false; if (error(r)) return; await luego(r); };
  A.alta = () => haz('alta',{nombre:$('#an').value.trim()},async () => { await trae(); mandaFoto(); show(); }); A.pedir = () => haz('pedir',{codigo:$('#ac').value.trim().toUpperCase()},async () => { await trae(); show(); }); A.aceptar = c => haz('aceptar',{codigo:c},async () => { await trae(); show(); });
  A.amistad = c => { con = c; aviso = ''; propuesto = null; open('amistad'); };
  let quitando = false, dejando = false, dejo = 0; // dejo: el encargo que has dejado tú
  PAGE.amistad = () => { const a = amigo(con); if (!a) return PAGE.amigos(); const E = (am.encargos||[]).find(e => e.con===a.codigo), s = dueno();
    const cosa = E ? `<h3>${Amigos.MOTIVOS[E.motivo]||'Encargo'}<small>Entre los dos</small></h3><div>${Object.keys(E.pide).filter(g => DATA.goods[g]).map(g => { const f = Amigos.falta(E,g), n = E.pide[g], tengo = s.barn[g]+s.pack[g]; return `<div class="row">${ic(g)}<div><b>${n-f} de ${n}</b><small>Tú ${E.mio[g]||0}, ${esc(a.nombre)} ${E.suyo[g]||0}</small><div class="bar"><i style="width:${(n-f)/n*100}%"></i></div></div>${f?`<button class="btn" data-a="aportar|${g}" ${tengo?'':'disabled'}>Poner ${Math.min(f,tengo)||''}</button>`:'<small class="top">Listo</small>'}</div>`; }).join('')}</div>${E.acabado?'<button class="btn big" data-a="cobrarj">¡Entregado! Cobrar tu parte</button>':`<button class="btn alt big" data-a="dejar">${dejando?'Se devuelve lo puesto. ¿Dejarlo?':'Dejar este encargo'}</button>`}` : `<button class="btn alt big" data-a="proponer">Hacer un encargo entre los dos</button>`;
    return [a.nombre, `${aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:''}<button class="btn big" data-a="visitar" ${a.granja?'':'disabled'}>${a.granja?'Ir a su granja':'Aún no ha abierto la granja'}</button>${cosa}<button class="btn alt big" data-a="open|regalar" ${a.regalo?'disabled':''}>${a.regalo?'Regalo de hoy, enviado':'Mandar un regalo'}</button><button class="btn alt big" data-a="quitar">${quitando?'Sí, quitar de amigos':'Quitar de amigos'}</button>`]; };
  A.quitar = () => { if (!quitando) { quitando = true; setTimeout(() => { quitando = false; },6000); return show(); } quitando = false; haz('quitar',{codigo:con},async () => { await trae(); open('amigos'); }); };
  PAGE.regalar = () => { const s = dueno(), L = Amigos.regalable(s), G = casa ? [] : guardados().filter(a => Extra.DATOS.adornos[a]); return ['Un regalo al día', `<p>Sale de tu granero.</p>${aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:''}<div class="cosas">${L.map(g => `<button data-a="regala|${g}">${ic(g)}<b>${Math.min(Amigos.PESO[g],s.barn[g])}</b><small>${DATA.goods[g].n}</small></button>`).join('')}${G.map(g => `<button data-a="regala|${g}">${ic(FOTO[g])}<b>1</b><small>${Extra.DATOS.adornos[g]}</small></button>`).join('')}</div>${L.length+G.length?'':'<p>Tu granero está vacío.</p>'}`]; };
  A.regala = g => { const s = dueno(), ado = !Object.hasOwn(Amigos.PESO,g), n = ado ? 1 : Math.min(Amigos.PESO[g],s.barn[g]); if (!(n>0)) return; haz('enviar',{codigo:con,tipo:'regalo',datos:{cosa:g,n}},async () => { if (ado) s.v2.adornos[g] = Math.max(0,s.v2.adornos[g]-1); else s.barn[g] = Math.max(0,s.barn[g]-n); k.guarda(s); const a = amigo(con); if (a) a.regalo = true; close(); banner(`${ic('heart')}¡Regalo enviado!`); }); };
  A.proponer = () => haz('visitar',{codigo:con},async r => { const f = r.r&&Amigos.visita(r.r,k.fill); Place.use(S()); if (!f) { aviso = 'Tu amigo aún no ha abierto la granja.'; return show(); } propuesto = Amigos.propon(dueno(),f); const q = await Amigos.pide('encargo',{codigo:con,...propuesto}); if (!error(q)) { await trae(); show(); } });
  A.aportar = g => { const E = am.encargos.find(e => e.con===con), s = dueno(), n = Math.min(Amigos.falta(E,g),s.barn[g]+s.pack[g]); if (!(n>0)) return; haz('aportar',{id:E.id,cosa:g,n},async r => { let q = Math.min(n,+r.r||0); const b = Math.min(q,s.barn[g]); s.barn[g] -= b; s.pack[g] = Math.max(0,s.pack[g]-(q-b)); k.guarda(s); await trae(); show(); }); };
  A.dejar = () => { if (!dejando) { dejando = true; setTimeout(() => { dejando = false; if (k.sheet()==='amistad') show(); },6000); return show(); } dejando = false; const E = am.encargos.find(e => e.con===con); if (!E) return show(); haz('dejar',{id:E.id},async r => { if (r.r) dejo = E.id; await trae(); show(); }); };
  A.cobrarj = () => { const E = am.encargos.find(e => e.con===con), s = dueno(), r = Amigos.cobra(s,E); recien.set('e'+E.id,Date.now()); am.encargos = am.encargos.filter(e => e!==E); k.guarda(s); setTimeout(() => { if (!k.ocupado()) trae(); },6000); close(); if (r) { k.World.cheer(); card({i:'team',h:'¡Entre los dos!',p:`Encargo entregado con ${E.nombre}. Lleváis ${r.pareja}.`,x:`<span>${ic('coin')}+${eur(r.n)}</span>`}); } };

  // ---- De visita: tu granja se queda guardada y quieta hasta que vuelves ----
  A.visitar = () => haz('visitar',{codigo:con},async r => { const f = r.r&&Amigos.visita(r.r,k.fill); if (!f) { Place.use(S()); aviso = 'Ahora mismo no se puede ver su granja.'; return show(); } const a = amigo(con); f.anfitrion.look = f.look; f.anfitrion.n = a.nombre; f.look = {...S().look}; f.p.x += .9; f.p.z += 1.2; keep(true); close(); k.wipe('hen',a.nombre,'De visita',() => { casa = S(); k.cambia(f); barra(); }); });
  // Se llama también al salir de la aplicación o si llega otra partida: nunca se guarda la granja ajena
  function vuelve() { if (!casa) return false; const c = casa; casa = null; k.cambia(c); barra(); return true; }
  A.volver = () => { close(); k.wipe('hen','Tu granja','De vuelta',() => { vuelve(); trae(); }); };
  function barra() { document.body.classList.toggle('visita',!!casa); $('#visita').hidden = !casa; if (casa) $('#vn').textContent = S().anfitrion.n; }
  PAGE.ayudar = () => { const a = amigo(con), q = 5-(a&&+a.favores||0); return ['Echar una mano', `<p>${q>0?`Hoy puedes hacerle ${q} ${q>1?'favores':'favor'}.`:'Por hoy ya has ayudado bastante. Mañana más.'}</p>${aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:''}<div>${Amigos.favores(S()).map(f => `<div class="row">${ic(f.que==='mimo'?'heart':f.que==='comer'?'trough':f.que==='segar'?'corn':'goat')}<div><b>${Amigos.FAVORES[f.que]}</b><small>${f.a==='corn'?'Para su granero':kind(f.a)}</small></div><button class="btn" data-a="favor|${f.que}|${f.a}" ${q>0?'':'disabled'}>Hacer</button></div>`).join('')}</div>`]; };
  const donde = f => f.a==='corn' ? Sim.tileAt(5) : f.que==='comer' ? f.a==='hen' ? POS.trough : f.a==='sheep' ? POS.trough2 : DATA.herd[f.a].trough : Sim.folkOf(S(),f.a)[0]||S().p;
  A.favor = (que,a) => haz('enviar',{codigo:con,tipo:'favor',datos:{que,a}},async () => { const x = amigo(con); if (x) x.favores = (+x.favores||0)+1; if (!casa) return; const q = donde({que,a}), p = {x:q.x,z:q.z}; Amigos.favor(S(),{que,a}); close(); k.World.look(p); for (let i=0;i<4;i++) k.World.event({k:'heart',x:p.x+(i-1.5)*.5,z:p.z}); k.World.cheer(); banner(`${ic('heart')}¡${esc(S().anfitrion.n)} lo verá al entrar!`); });
  PAGE.firmar = () => { const a = amigo(con); return ['Firmar en su libro', a&&a.firma ? '<p>Ya has firmado hoy. Mañana puedes volver.</p>' : `<div class="pegs">${Amigos.PEGATINAS.map((p,i) => `<button data-a="sello|${i}" class="${sello===i?'on':''}">${p}</button>`).join('')}</div><div class="recetas">${Amigos.FRASES.map((t,i) => `<button data-a="frase|${i}" class="${frase===i?'on':''}"><span>${t}</span></button>`).join('')}</div>${aviso?`<p class="lleno" role="status">${esc(aviso)}</p>`:''}<button class="btn big" data-a="firma">Firmar</button>`]; };
  A.sello = i => { sello = +i; show(); }; A.frase = i => { frase = +i; show(); }; A.firma = () => haz('enviar',{codigo:con,tipo:'firma',datos:{pegatina:sello,frase}},async () => { const a = amigo(con); if (a) a.firma = true; close(); banner(`${Amigos.PEGATINAS[sello]} ¡Firmado!`); });
  { const f = PAGE.ajustes; PAGE.ajustes = () => { const [t,h] = f(); return [t,'<button class="btn big" data-a="amigos">Jugar con amigos</button>'+h]; }; }
  return {duena:dueno, event, labels, chip, vuelve, olvida() { if (casa) { casa = null; barra(); } }, get visitando() { return !!casa; }, prueba:{set am(v) { am = v; }, get am() { return am; }, trae}};
};
