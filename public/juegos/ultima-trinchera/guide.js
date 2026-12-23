// Guía con sombra: oscurece la pantalla salvo el elemento que toca explicar o pulsar.
// Cada paso: {at, title, text, menu, when, enter, done}.
//   at     selector CSS o función que devuelve {left, top, width, height}; sin él, el mensaje sale centrado
//   done   si existe, el paso se completa cuando devuelve true y el hueco se puede tocar; si no, lleva botón
//   when   espera a que devuelva true antes de mostrarse; mientras tanto el juego sigue
//   pic    dibujo opcional; facts: pares [dato, valor] que salen en una fila
//   menu   true si el paso ocurre sobre una ventana (inicio, árbol) y no sobre la partida
const Coach = (() => {
  let steps = [], i = 0, entered = false, shown = false, skipped = false, onEnd = null, raf = 0;
  const root = document.createElement('div'); root.id = 'coach'; root.hidden = true;
  root.innerHTML = '<div class="shade"></div><div class="block"></div><div class="ring"></div><div class="say" role="dialog" aria-live="polite"><b></b><p></p><dl></dl><div><button class="skip">Saltar guía</button><button class="go"></button></div></div>';
  document.body.append(root);
  const [shade, block, ring, say] = root.children, go = say.querySelector('.go');
  go.onclick = () => next(); say.querySelector('.skip').onclick = () => { finish(); skipped = true; };

  function run(list, end) { stop(); skipped = false; steps = list; i = 0; entered = false; onEnd = end || null; raf = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(raf); raf = 0; steps = []; onEnd = null; hide(); }
  function finish() { const f = onEnd; stop(); f?.(); }
  // Cuela un paso suelto: antes del que está esperando, o detrás del que se está viendo
  function push(s) { if (skipped) return; if (!raf) { run([s]); return; } let k = entered ? i+1 : i; while (steps[k]?.pushed) k++; s.pushed = true; steps.splice(k, 0, s); }
  function next() { i++; entered = false; if (i >= steps.length) finish(); }
  function hide() { root.hidden = true; shown = false; }

  function rectOf(at) {
    if (!at) return null; if (typeof at === 'function') return at();
    const r = document.querySelector(at)?.getBoundingClientRect(); return r && r.width ? r : null;
  }
  function tick() {
    raf = requestAnimationFrame(tick);
    const s = steps[i], onMenu = !document.getElementById('dlg').hidden;
    if (!entered) { if (onMenu !== !!s.menu || (s.when && !s.when())) { hide(); return; } entered = true; s.enter?.(); if (typeof s.at === 'string') document.querySelector(s.at)?.scrollIntoView({block:'nearest'}); fill(s); }
    if (s.done?.()) { next(); return; }
    if (onMenu !== !!s.menu) { hide(); return; }
    draw(rectOf(s.at));
  }
  function fill(s) {
    say.querySelector('b').textContent = s.title; say.querySelector('p').textContent = s.text;
    say.querySelector('canvas')?.remove(); if (s.pic) say.prepend(s.pic); const dl = say.querySelector('dl'); dl.replaceChildren(...(s.facts||[]).map(([k,v]) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('dt'),{textContent:k}), Object.assign(document.createElement('dd'),{textContent:v})); return d; }));
    go.hidden = !!s.done; go.textContent = i === steps.length-1 ? 'Entendido' : 'Siguiente'; block.hidden = !!s.done;
  }
  function draw(r) {
    root.hidden = false; shown = true; const w = innerWidth, h = innerHeight; ring.hidden = !r;
    if (r) {
      const p = 5, a = Math.max(0,r.left-p), b = Math.max(0,r.top-p), c = Math.min(w,r.left+r.width+p), d = Math.min(h,r.top+r.height+p);
      // El hueco del recorte también deja pasar los toques
      shade.style.clipPath = `polygon(evenodd,0 0,${w}px 0,${w}px ${h}px,0 ${h}px,0 0,${a}px ${b}px,${c}px ${b}px,${c}px ${d}px,${a}px ${d}px,${a}px ${b}px)`;
      ring.style.cssText = `left:${a}px;top:${b}px;width:${c-a}px;height:${d-b}px`;
      const sw = say.offsetWidth, sh = say.offsetHeight, below = d+12+sh <= h-8, above = b-12-sh >= 8;
      const y = below ? d+12 : above ? b-12-sh : h-sh-8, x = Math.min(w-sw-10, Math.max(10, (a+c)/2-sw/2));
      say.style.left = x+'px'; say.style.top = y+'px';
    } else { shade.style.clipPath = ''; say.style.left = (w-say.offsetWidth)/2+'px'; say.style.top = (h-say.offsetHeight)/2+'px'; }
  }
  return {run, stop, push, get active() { return !!raf; }, get holding() { return shown; }};
})();
