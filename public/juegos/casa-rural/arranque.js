// Solo en la web: espera a saber qué partida toca, ofrece la que venga en un enlace y entonces carga el juego
(async () => {
  const $ = q => document.querySelector(q), espera = ms => new Promise(r => setTimeout(r,ms)), trae = location.hash.startsWith(Pasar.MARCA) ? location.hash.slice(Pasar.MARCA.length) : '';
  const pregunta = (t,x,si,no) => new Promise(r => { $('#oh').textContent = t; $('#op').textContent = x; $('#os').textContent = si; $('#on').textContent = no||''; $('#on').hidden = !no; $('#otro').hidden = false; $('#os').onclick = () => { $('#otro').hidden = true; r(true); }; $('#on').onclick = () => { $('#otro').hidden = true; r(false); }; });
  Guarda.otro = () => pregunta('Has seguido en otro aparato','Esta partida se ha guardado después desde otro sitio. Se abre por donde la dejaste allí.','Seguir').then(() => location.reload());
  await Promise.race([Guarda.carga,espera(trae?10000:5000)]);
  if (trae) {
    try { history.replaceState(null,'',location.pathname+location.search); } catch {}
    const eur = n => Math.floor(n||0).toLocaleString('es')+' €', di = d => `día ${d.dia}, ${eur(d.din)}`, d = Guarda.vale(await Pasar.unpack(trae)), l = Guarda.vale(Guarda.local());
    if (!d) await pregunta('Enlace incompleto','No se ha podido leer la partida. Crea otro enlace en Ajustes, en el otro sitio.','Vale');
    else if (await pregunta('¿Traer tu partida?',`La del enlace va por el ${di(d)}.`+(l?` Sustituye a la que tienes aquí, que va por el ${di(l)}.`:' Seguirás justo donde la dejaste.'),'Traer','Ahora no')) Guarda.trae(d);
  }
  Guarda.empieza(); const s = document.createElement('script'); s.src = '/juegos/casa-rural/juego.js'; s.onerror = () => { $('#cgp').textContent = 'No se ha podido cargar. Prueba a recargar.'; }; document.body.append(s);
})();
