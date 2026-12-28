// Mi corral: fichas para decorar la finca y los retratos de la casa. Qué hay y qué cuesta lo dice decora.js.
// main.js la llama una vez con lo suyo (k)
const DecoraUI = k => {
  const {ic, eur, PAGE, A, open, close, show, banner, keep, poner, World} = k, S = () => k.S(), D = Decora, NOM = {t:'Tejado',f:'Valla',w:'Paredes'}; let tab = 'adornos';
  const TABS = [['adornos','Adornos'],['estatuas','Estatuas'],['colores','Colores'],['suelo','Huertos']], foto = a => `<img alt="" src="${World.fotoAdorno(a)}">`;
  const muestras = (c,q) => { const v = S().deco[c][q]||0; return `<div class="lab">${q==='finca'?'Valla de la finca':NOM[c]}</div><div class="tonos">${D.L[c].map((x,i) => `<button data-a="tinta|${c}|${q}|${i}" class="${v===i?'on':''}" ${x?`style="background:${x}"`:''} aria-label="${x?`${NOM[c]}, color ${i}`:'Como siempre'}">${x?'':'De serie'}</button>`).join('')}</div>`; };
  const colores = q => ['w','t','f'].filter(c => D.CON[c].includes(q)).map(c => muestras(c,q)).join('');
  A.tinta = (c,q,i) => { if (D.pinta(S(),c,q,+i)) { show(); keep(); } };
  A.decotab = t => { tab = t; show(); };

  // La puesta de un adorno nuevo. Lo que se paga, al ponerlo; y sigue con otro igual hasta cancelar
  const cerca = () => Place.treeSpot(S(),{x:S().p.x+1,z:S().p.z},-1,Place.adorno);
  A.compraado = a => { if (S().room) return banner('Sal a la finca para ponerlo'); const no = D.puede(S(),a); if (no) return banner(no); const p = cerca(); if (!p) return banner('No queda sitio. Compra más terreno'); poner(a,-1,p,D.precio(a)); };
  const otra = a => { if (D.est(a)||D.puede(S(),a)) return; const p = cerca(); if (p) poner(a,-1,p,D.precio(a)); };

  function estatuas() {
    const s = S(), L = D.libres(s), T = D.ESTATUAS.length, C = D.ESTATUAS.filter(q => { const e = D.est(q); return D.completa(s,e.h,e.r); }).length;
    return `<div class="mast">${ic('star')}<div><b>${C} de ${T} razas completas</b><div class="bar"><i style="width:${C/T*100}%"></i></div><small>Una raza se completa con su macho y su hembra. Entonces puedes poner su estatua, gratis.</small></div></div>${L.length?`<div class="mueb">${L.map(a => `<button data-a="compraado|${a}">${foto(a)}<b>${DATA.breeds[D.est(a).h][D.est(a).r]}</b><small>${D.metal(D.est(a).r)[0]}</small></button>`).join('')}</div>`:`<p>${C?'Ya has puesto todas las que tienes.':'Aún no tienes ninguna raza completa.'}</p>`}`;
  }
  PAGE.decofinca = () => {
    const s = S(), G = Object.keys(s.v2.adornos).filter(a => s.v2.adornos[a]>0&&Extra.vale(a));
    const h = tab==='estatuas' ? estatuas() : tab==='colores' ? `${muestras('w','granero')}<div class="lab">Tejado del granero</div>${muestras('t','granero').replace(/^<div class="lab">.*?<\/div>/,'')}${muestras('f','finca')}<p>El tejado y la valla de cada recinto se eligen en su círculo verde.</p>`
      : tab==='suelo' ? `<p>Pinta con el dedo caminos y huertos de adorno: lechugas, tomates, calabazas, tulipanes, lavanda y girasoles.</p><button class="btn big" data-a="caminos">Pintar caminos y huertos</button>`
      : `${G.length?`<h3>Guardados</h3><div class="mueb">${G.map(a => `<button data-a="adorno|${a}">${foto(a)}<b>${Extra.nombre(a)}</b><small>${s.v2.adornos[a]>1?`Tienes ${s.v2.adornos[a]}`:'Poner'}</small></button>`).join('')}</div><h3>Comprar</h3>`:''}<div class="mueb">${Object.keys(D.A).map(a => `<button data-a="compraado|${a}" ${s.cash>=D.A[a].c?'':'disabled'}>${foto(a)}<b>${D.A[a].n}</b><small>${eur(D.A[a].c)}</small></button>`).join('')}</div>`;
    return ['Decorar la finca',`<div class="seg cuatro">${TABS.map(([q,n]) => `<button data-a="decotab|${q}" class="${tab===q?'on':''}">${n}</button>`).join('')}</div>${h}${s.v2.puestos.length&&tab!=='colores'&&tab!=='suelo'?'<button class="btn alt big" data-a="moverado">Mover o guardar un adorno</button>':''}`];
  };
  // En el menú de cada edificio, sus colores
  { const f = PAGE.sitio; PAGE.sitio = () => { const [t,h] = f(), q = k.sitio(), T = q!=='casa'&&Sim.sites(S()).find(s => s.id===q); return [t,T&&T.built&&h ? h+(c => c&&`<h3>Colores</h3>${c}`)(colores(q)) : h]; }; }

  // Retratos: la raza se elige antes de colgarlo
  PAGE.retratos = () => { const L = D.retratos(S()), c = Casa.M.retrato.c; return ['Retrato de raza',`<p>De las razas que tienes o has completado. Cada uno, ${eur(c)}.</p><div class="mueb">${L.map(q => { const {h,r} = D.raza(q); return `<button data-a="retrato|${q}" ${S().cash>=c?'':'disabled'}><img alt="" src="${World.foto('retrato',q)}"><b>${DATA.breeds[h][r]}</b><small>${'★'.repeat(DATA.breed.tier[r])||'Sin estrella'}</small></button>`; }).join('')}</div>`]; };
  A.retrato = q => k.amueblar({k:'retrato',c:q});
  const siguiente = c => { const L = D.retratos(S()); return L.length ? L[(L.indexOf(c)+1)%L.length] : c; };
  return {otra, siguiente};
};
