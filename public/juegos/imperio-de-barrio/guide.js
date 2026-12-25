// Guía con sombra: oscurece la pantalla salvo el elemento que toca explicar o pulsar.
// Cada paso: {at, title, text, when, keep, done}.
//   at     selector CSS o función que devuelve un elemento; sin él, el mensaje sale centrado
//   done   si existe, el paso se completa cuando devuelve true y el hueco se puede tocar; si no, lleva botón
//   when   espera a que devuelva true antes de mostrarse; mientras tanto el juego sigue
//   keep   se llama mientras el paso está a la vista, para que siga abierta la pantalla que se explica
const Coach = (() => {
  let steps = [], i = 0, entered = false, shown = false, onEnd = null, raf = 0;
  const root = document.createElement('div'); root.id = 'coach'; root.hidden = true;
  root.innerHTML = '<div class="shade"></div><div class="block"></div><div class="ring"></div><div class="say" role="dialog" aria-live="polite"><small></small><b></b><p></p><div><button class="skip">Saltar</button><button class="go"></button></div></div>';
  document.body.append(root);
  const [shade, block, ring, say] = root.children, go = say.querySelector('.go');
  go.onclick = () => next(); say.querySelector('.skip').onclick = () => { finish(); };

  function run(list, end) { stop(); steps = list; i = 0; entered = false; onEnd = end || null; raf = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(raf); raf = 0; steps = []; onEnd = null; hide(); }
  function finish() { const f = onEnd; stop(); f?.(); }
  function next() { i++; entered = false; if (i >= steps.length) finish(); }
  function hide() { root.hidden = true; shown = false; }

  const find = at => !at ? null : typeof at === 'function' ? at() : document.querySelector(at);
  function tick() {
    raf = requestAnimationFrame(tick);
    const s = steps[i], onMenu = !document.getElementById('dlg').hidden;
    if (onMenu || (!entered && s.when && !s.when())) { hide(); return; }
    if (s.done?.()) { next(); return; }
    s.keep?.(); const el = find(s.at);
    if (!entered) { entered = true; el?.scrollIntoView({block:'nearest'}); fill(s); }
    let r = el?.getBoundingClientRect(); const box = el?.closest('#body')?.getBoundingClientRect(); if (box && r.width) { const top = Math.max(r.top,box.top), end = Math.min(r.bottom,box.bottom); r = {left:r.left, top, width:r.width, height:Math.max(24,end-top)}; }
    const ok = r && r.width; go.hidden = !!s.done && !!ok; block.hidden = !!s.done && !!ok;
    draw(ok ? r : null);
  }
  function fill(s) {
    say.querySelector('small').textContent = steps.length > 1 ? `${i+1} de ${steps.length}` : ''; say.querySelector('b').textContent = s.title; say.querySelector('p').textContent = s.text;
    go.textContent = i === steps.length-1 ? 'Entendido' : 'Siguiente'; say.querySelector('.skip').hidden = steps.length < 2;
  }
  function draw(r) {
    root.hidden = false; shown = true; const w = innerWidth, h = document.body.clientHeight; ring.hidden = !r;
    if (r) {
      const p = 5, a = Math.max(0,r.left-p), b = Math.max(0,r.top-p), c = Math.min(w,r.left+r.width+p), d = Math.min(h,r.top+r.height+p);
      // El hueco del recorte también deja pasar los toques
      shade.style.clipPath = `polygon(evenodd,0 0,${w}px 0,${w}px ${h}px,0 ${h}px,0 0,${a}px ${b}px,${c}px ${b}px,${c}px ${d}px,${a}px ${d}px,${a}px ${b}px)`;
      ring.style.cssText = `left:${a}px;top:${b}px;width:${c-a}px;height:${d-b}px`;
      const sw = say.offsetWidth, sh = say.offsetHeight, below = d+12+sh <= h-8, above = b-12-sh >= 8;
      // Debajo, encima o al lado: donde no tape lo que se explica
      const side = !below && !above, y = below ? d+12 : above ? b-12-sh : Math.max(8,Math.min(h-sh-8,(b+d)/2-sh/2)), x = side && c+12+sw <= w-8 ? c+12 : side && a-12-sw >= 8 ? a-12-sw : Math.min(w-sw-10, Math.max(10, (a+c)/2-sw/2));
      say.style.left = x+'px'; say.style.top = y+'px';
    } else { shade.style.clipPath = ''; say.style.left = (w-say.offsetWidth)/2+'px'; say.style.top = (h-say.offsetHeight)/2+'px'; }
  }
  return {run, stop, get active() { return !!raf; }, get holding() { return shown; }};
})();

// Contenido de las guías. ui es el estado de la pantalla y S() la partida; open(sub) deja abierta esa ficha del puesto
const Guide = (S, ui, open) => {
  const $ = q => document.querySelector(q), up = (q, p) => () => $(q)?.closest(p), tab = (from, to, title, text) => ({at:`[data-a="sub|${to}"]`, title, text, keep:() => open(from), done:() => ui.sub === to});
  const type = t => () => { const b = ui.sel && Sim.at(S(), ui.sel); return !!b && b.type === t && !b.work && ui.sub === 'resumen'; };
  const mode = '[data-a="mode|1"]', ftab = (from, to, title, text) => ({at:`[data-a="ftab|${to}"]`, title, text, keep:() => open('f:'+from), done:() => ui.fs === to});
  const busy = k => Sim.farm.doing(S(),k);
  return {
    // El recorrido de quien empieza en la finca
    granja: [
      {at:'#cash', title:'Tu dinero', text:'Lo que tienes y lo que has vendido hoy. Con esto pagas semillas, sueldos y obras.'},
      {at:'#pins .pin[data-a="sel|farm"]', title:'La finca de la abuela', text:'Aquí empieza todo. Tócala para entrar.', done:() => ui.sel === 'farm'},
      ftab('inicio','campos','Tus huertos','Hay lechugas listas para recoger. Toca Campo.'),
      {at:'[data-a^="fharv|"]', title:'Recoge la cosecha', text:'Recoger lleva su tiempo. Verás el avance y, al terminar, todo irá al granero.', keep:() => open('f:campos'), done:() => S().flags.crop || busy('cosecha')},
      {at:'#body .fhrs', title:'Tu tiempo de trabajo', text:'Tienes 10 horas al día y haces una cosa cada vez. Lo que pidas mientras tanto espera su turno. Con más gente haréis varias a la vez.', keep:() => open('f:campos')},
      {at:'[data-a^="fplot|"]', title:'Ahora, a sembrar', text:'Un huerto vacío no da nada. Toca Sembrar.', keep:() => open('f:campos'), done:() => ui.sow || S().flags.sow || busy('siembra')},
      {at:'#body .crp', title:'Elige qué sembrar', text:'Los brotes están listos hoy mismo. Lo que tarda más suele dejar más. Elige uno.', done:() => S().flags.sow || busy('siembra')},
      ftab('campos','animales','Tus gallinas','Ponen huevos todos los días. Toca Animales.'),
      {at:'[data-a="feggs"]', title:'Recoge los huevos', text:'Si los nidos se llenan, dejan de poner.', keep:() => open('f:animales'), done:() => S().flags.eggs || busy('huevos')},
      ftab('animales','puesto','Tu primer negocio','Tienes un puesto en la entrada de la finca. Toca Ventas.'),
      {at:'#body .stand', title:'Aquí cobras tú', text:'Cuando alguien quiera comprar, saldrá una moneda encima del puesto en el mapa. Tócala y cobras. Con más cosas distintas, paran más.', keep:() => open('f:puesto')},
      {at:up('[data-a="ftier|0"]','.seg'), title:'El precio', text:'Más caro deja más por persona, pero para menos gente.', keep:() => open('f:puesto')},
      ftab('puesto','almacen','El granero','Aquí está todo lo que has recogido. Toca Almacén.'),
      {at:'#body .good', title:'Vender al mayorista', text:'Paga menos que el puesto, pero se lo lleva todo de una vez. Lo que se estropea pronto, no lo guardes mucho.', keep:() => open('f:almacen')},
      {at:'#head [data-a="back"]', title:'De vuelta al mapa', text:'Todo sigue creciendo solo. Cierra la ficha.', done:() => !ui.sel && !ui.tab},
      {at:'#speed', title:'El tiempo es tuyo', text:'En pausa puedes hacer todo con calma, y si sales del juego en pausa, todo te espera parado. A velocidad normal, una hora dura un minuto. El x5 se abre cuando tengas capataz.'},
      {at:'#nav', title:'Tu futuro imperio', text:'En Negocios puedes ver ya todo lo que llegarás a montar, cómo funciona y cuánto deja.'},
      {at:'#goal', title:'Tu siguiente objetivo', text:'Aquí sabrás siempre qué hacer. Cuando acabes de recoger la cosecha, tócalo y cobra.'},
      {title:'Ya puedes empezar', text:'Encima de cada huerto verás un icono cuando haya algo que hacer. Lo demás te lo explico cuando lo desbloquees.'},
    ],
    // El recorrido inicial de antes, con el puesto: se aprende haciéndolo
    main: [
      {at:'#cash', title:'Tu dinero', text:'Lo que tienes y lo que has vendido hoy. Con esto pagas género, sueldos, locales y mejoras.'},
      {at:'#pins .pin[data-a="sel|cart"]', title:'Tu primer negocio', text:'Lucía y tú atendéis este puesto. Tócalo para entrar.', done:() => ui.sel === 'cart'},
      {at:'#body .now', title:'Qué lo frena ahora', text:'Mira siempre aquí primero: te dice cuál es el problema y te lleva a arreglarlo.', keep:() => open('resumen')},
      tab('resumen','stock','El género','Sin salchichas no hay perritos. Toca Género.'),
      {at:'[data-a="fillnow"]', title:'Haz un pedido', text:'Calcula solo lo que vas a vender. Debajo puedes elegir para cuántos días rellena siempre.', keep:() => open('stock'), done:() => S().flags.order},
      tab('stock','equipo','Tu equipo','El pedido ya viene de camino. Ahora toca Equipo.'),
      {at:'#body .card', title:'Cada persona es distinta', text:'Fíjate en su rapidez, su trato y su ánimo. Un cocinero cocina, cobra, repone y limpia.', keep:() => open('equipo')},
      tab('equipo','resumen','Volvemos al resumen','Queda ver qué piensan tus clientes. Toca Resumen.'),
      {at:'[data-a="task|limpiar"]', title:'Limpia el puesto', text:'La suciedad baja la valoración y atrae a sanidad. Mientras limpias, dejas de atender un momento.', keep:() => open('resumen'), done:() => S().task || S().flags.clean},
      {at:'#body .bars:not(.known)', title:'Tus estrellas', text:'Salen de estas cinco cosas. Con más estrellas entra más gente.', keep:() => open('resumen')},
      {at:'#body .known', title:'Tu clientela', text:'Al principio te conocen pocos. Si atiendes bien, se corre la voz y cada día vienen más.', keep:() => open('resumen')},
      {at:up('[data-a="tier|1"]','.seg'), title:'Los precios', text:'Más caro deja más por cliente, pero entra menos gente. Depende de quién pase por la zona y de tu calidad.', keep:() => open('resumen')},
      {at:up('[data-a="spot|0|1"]','.item'), title:'Dónde se pone', text:'El puesto se mueve. Elige un sitio para la mañana, otro para la tarde y otro para la noche.', keep:() => open('resumen')},
      tab('resumen','mejoras','Las mejoras','Toca Mejoras.'),
      {at:'[data-a="up|cap"]', title:'Tu primera mejora', text:'Cada una encarece las siguientes, así que empieza por lo que te frene. Con la plancha atiendes más rápido, y lo verás en el puesto.', keep:() => open('mejoras'), done:() => S().flags.up},
      {at:'#head [data-a="back"]', title:'De vuelta a la ciudad', text:'La obra avanza sola. Cierra la ficha.', done:() => !ui.sel && !ui.tab},
      {at:'#speed', title:'El tiempo es tuyo', text:'En pausa puedes hacer todas las gestiones con calma, y si sales del juego así, todo te espera parado. A velocidad normal, una hora dura un minuto. Con x2 vendes antes, pero las obras tardan lo mismo. El x5 se abre con tu primer gerente. Cuando todo esté cerrado, podrás pasar la noche de golpe.'},
      {at:'#nav', title:'Todo tu imperio', text:'Tus negocios, los locales que puedes conseguir, la oficina, los avisos que piden una decisión y tus cuentas.'},
      {at:'#goal', title:'Tu siguiente objetivo', text:'Aquí sabrás siempre qué hacer. Este ya lo has cumplido: tócalo y cobra.', done:() => S().goal > 0},
      {title:'Ya puedes empezar', text:'Lo demás te lo explico cuando lo desbloquees. Puedes repetir este recorrido en Cuentas, en el apartado Ayuda.'},
    ],
    // Guías cortas: salen una sola vez, la primera vez que se abre cada cosa
    mini: [
      {id:'parte', when:() => ui.tab === 'parte' && !ui.sel && !!S().report, steps:[
        {at:'#body .nums', title:'El parte del día', text:'Sale cada mañana a las 6: lo que has ganado, lo que has vendido y lo que has invertido.'},
        {at:'#body [data-a="fillall"], #body .btn.off', title:'Género para todos', text:'Un toque y cada negocio pide lo suyo, según el relleno que hayas elegido en su ficha.'},
        {at:'#body .lst', title:'Lo más urgente, primero', text:'Toca un negocio para ir directo a lo que tiene que arreglar.'}]},
      {id:'relleno', when:() => ui.sub === 'stock' && !!$('#body [data-a="fill|0"]') && S().flags.tour && S().stats.days > 0, steps:[{at:up('#body [data-a="fill|0"]','.seg'), title:'Tu relleno de siempre', text:'Elige para cuántos días quieres tener género, o ponlo a medida. Cada negocio tiene el suyo.'}]},
      {id:'cuentas', when:() => ui.tab === 'cuentas' && ui.acc === 'negocios' && !ui.sel && S().flags.tour && !!$('#body .tbl'), steps:[
        {at:'#body .seg:nth-of-type(2)', title:'Hoy, ayer o 7 días', text:'Elige qué días quieres ver. Lo de hoy ya descuenta los sueldos y recibos que se pagan a las 6.'},
        {at:'#body .tbl', title:'Lo que gana cada negocio', text:'Ingresos, gastos y beneficio de todos. Toca uno para ver sus ventas por producto y cada gasto.'}]},
      {id:'banco', when:() => ui.tab === 'cuentas' && ui.acc === 'banco' && !ui.sel, steps:[
        {at:'#body .bar.big', title:'Tu historial', text:'El banco se fía más de quien devuelve. Un buen historial te da más dinero y menos intereses.'},
        {at:up('#body [data-a="term|0"]','.seg') , title:'Elige el plazo', text:'Más días, cuota más pequeña, pero pagas más en total. La cuota sale sola al cerrar cada día.'}]},
      {id:'especialidad', when:() => ui.sub === 'mejoras' && !!$('#body [data-a^="style|"]'), steps:[
        {at:'#body .sty', title:'Elige una especialidad', text:'Cada una atrae a gente distinta. Mira cómo cambian aquí la gente, el gasto y la rapidez.'}]},
      {id:'diag', when:() => ui.sub === 'diag' && !!$('#body .dg') && S().flags.tour, steps:[
        {at:'#body .dg', title:'La nota de tu negocio', text:'De 0 a 100, según lo que gana, cómo atiende, su equipo y sus estrellas. En Negocios los verás ordenados por esta nota.'},
        {at:'#body .pb', title:'Lo que más te quita', text:'Las causas, ordenadas por el dinero que pierdes cada día. Toca una para ir donde se arregla.'},
        {at:'#body .fun', title:'Dónde los pierdes', text:'De los que pasan, cuántos entran y a cuántos atiendes. En rojo, el paso donde se van más.'}]},
      {id:'refuerzo', when:() => ui.sub === 'resumen' && !!$('#body [data-a="temp"]'), steps:[
        {at:'#body .now', title:'Hay más gente de la que podéis atender', text:'Aquí verás qué os frena y cómo arreglarlo: contratar, mejorar o cambiar tareas.'},
        {at:'#body .help', title:'Un refuerzo por un día', text:'Empieza al momento y se va al cerrar. Te saca del apuro mientras contratas a alguien.'}]},
      {id:'historia', when:() => ui.tab === 'avisos' && !ui.sel && S().inbox.some(e => e.tale), steps:[
        {at:() => [...document.querySelectorAll('#body .ev')].find(e => e.querySelector('.face')), title:'Esto tendrá consecuencias', text:'Es alguien del barrio. Lo que decidas hoy vuelve dentro de unos días, para bien o para mal.'}]},
      {id:'contratos', when:() => ui.tab === 'avisos' && ui.av === 'contratos' && !ui.sel && S().jobs.offers.length > 0 && !S().jobs.on.length, steps:[
        {at:'#body .job dl', title:'Un contrato con plazo', text:'Te piden una cantidad en unos días. Si llegas, cobras todo junto. Si no, pagas una penalización.'},
        {at:() => document.querySelector('#body .job p'), title:'Mira si puedes', text:'Compara lo que piden al día con lo que te sobra. También gasta género, y tu relleno ya lo tendrá en cuenta.'}]},
      {id:'contrato', when:() => !!$('#body [data-a^="jobfirst|"]'), steps:[
        {at:up('#body [data-a^="jobfirst|"]','.job'), title:'Cómo va el encargo', text:'En los huecos no molesta a nadie. Con prioridad llegas a tiempo, aunque algún cliente se vaya.'}]},
      {id:'barrio', when:() => !!ui.sel && ui.sel[1] === ':' && !!$('#body [data-a^="area|"]'), steps:[
        {at:'#body .tips', title:'Un barrio con su carácter', text:'Cada uno tiene su gente y sus precios. Mira qué negocios tuyos encajarían mejor aquí.'}]},
      {id:'finca', when:() => S().start !== 'granja' && ui.sel === 'farm' && ui.fs === 'campos' && !ui.sow && !!S().farm && !!$('#body .plot'), steps:[
        {at:'#body .fhrs', title:'Tu tiempo de trabajo', text:'Cada tarea del campo lo gasta, y cada botón dice cuánto. Un rato al día basta para empezar, y si te hace falta más, trabaja aquí o contrata a alguien.'},
        {at:'#body .plot', title:'Tus parcelas', text:'Siembra, riega y cosecha. También puedes tocar los iconos que salen encima de cada parcela en el mapa.'}]},
      {id:'vacas', when:() => ui.sel === 'farm' && ui.fs === 'animales' && !!S().farm && !S().farm.cows && S().lvl >= Sim.need(S(),'vacas') && !!$('#vacas'), steps:[
        {at:() => $('#body [data-a="fbuild|establo"]') || $('#body [data-a^="fcows|"]') || $('#vacas'), title:'Vacas para el prado', text:'Construye el establo y compra las que quieras. Se ordeñan a diario, y si tienes a alguien con los animales lo hace solo. La leche se vende o va a tus cafeterías.'}]},
      {id:'flujo', when:() => ui.sel === 'farm' && ui.fs === 'inicio' && !!$('#body .fl .fb.c'), steps:[
        {at:'#body .flow', title:'A dónde va lo que produces', text:'Tu finca sirve primero a tus negocios, sola. La barra verde es la parte de lo suyo que cubres; el resto lo compran. Toca uno para verlo por productos.'}]},
      {id:'capataz', when:() => ui.sel === 'farm' && !!S().farm && !!S().farm.boss && ui.fs === 'inicio', steps:[
        {at:'#body .card', title:'Todo organizado', text:'Tomasa elige qué sembrar, repone animales y vende mejor. Si pone una alerta naranja o roja en el mapa, es que necesita algo de ti.'}]},
      {id:'moneda', when:() => S().flags.tour && !ui.sel && !ui.tab && !!$('#pins .pin.coin'), steps:[
        {at:'#pins .pin.coin', title:'Alguien quiere comprar', text:'Toca la moneda y cobras a todos los que esperan. Aguantan un rato; si no llegas, solo la mitad deja el dinero en la caja.', done:() => S().farm.stand.hand > 0}]},
      {id:'puestos', when:() => ui.sel === 'farm' && ui.fs === 'gente' && !!$('#body [data-post]'), steps:[
        {at:'#body [data-post="puesto"]', title:'Un puesto para cada uno', text:'Uno atiende la venta, otro lleva las tierras y otro cuida los animales. Con los tres, la finca funciona sin ti.'}]},
      {id:'flota', when:() => ui.sel === 'fleet' && !!$('#body .book'), steps:[
        {at:'#body .book', title:'Echa las cuentas', text:'Compara lo que pagas por cada viaje con lo que cuestan los conductores. Con pocos envíos no compensa.'}]},
      {id:'fsilo', when:() => ui.sel === 'farm' && ui.fs === 'almacen' && !!$('#body .good'), steps:[
        {at:'#body .good', title:'Vender o esperar', text:'El precio sube y baja cada día. Lo que aguanta, guárdalo para un buen día; lo que se estropea, véndelo pronto.'}]},
      {id:'marca', when:() => ui.tab === 'oficina' && ui.off === 'marca' && !!$('#body .brand'), steps:[
        {at:'#body .fam', title:'La fama de tu marca', text:'La marca vertical es el punto neutro. Por encima, entra más gente en los negocios que la llevan; por debajo, menos.'},
        {at:'#body .br', title:'Quién está dentro', text:'Aquí ves lo que cada negocio daría a la marca y lo que ganaría. Mete los buenos: uno flojo perjudica a todos.'}]},
      {id:'franquicia', when:() => !!$('#body [data-a^="grant|"]'), steps:[
        {at:up('#body [data-a^="grant|"]','.card'), title:'Alguien quiere tu franquicia', text:'Paga una entrada y después un porcentaje de lo que venda cada día. Quien mejor gestiona acepta menos.'}]},
      {id:'finanzas', when:() => ui.tab === 'oficina' && ui.off === 'finanzas' && !!$('#body .risk'), steps:[
        {at:'#body .bar.big', title:'Tu riesgo de quiebra', text:'Mira cuatro cosas: tu colchón, si ganas o pierdes, lo que debes y si dependes de un solo negocio.'},
        {at:'#body dl', title:'Tu perfil de crédito', text:'Lo que piensa el banco de ti y cuánto te prestaría hoy.'},
        {at:'#body .fin', title:'Cada negocio por dentro', text:'En qué se va cada euro que vende. El verde es lo que queda para ti. Tócalo para abrirlo.'}]},
      {id:'locales', when:() => ui.tab === 'locales' && !ui.sel && S().lvl > 1, steps:[
        {at:'#body .seg', title:'Buscar local', text:'Filtra por libres, con un negocio en marcha o casas. Los marcadores blancos de la ciudad son locales libres.'},
        {at:'#body .lst', title:'Compara antes de elegir', text:'Mira el tamaño, la zona y cuánta gente pasa. A la derecha, el alquiler por día y lo que cuesta comprarlo.'}]},
      {id:'local', when:() => !!$('#body [data-a^="rent|"]'), steps:[
        {at:up('#body [data-a^="rent|"]','.row'), title:'Alquilar o comprar', text:'Alquilar cuesta poco para empezar, pero pagas cada día y la renta sube. Comprar es caro, y luego puedes alquilarlo o venderlo.'},
        {at:'#body dl', title:'La ficha del local', text:'Comprueba el público de la zona: cada negocio gusta más a un tipo de gente. Si es ampliable, podrá crecer.'}]},
      {id:'plan', when:() => !!$('#body .chips'), steps:[{at:'#body .chips', title:'Cuánto cuesta abrir', text:'Elige un negocio y verás todos los gastos de abrirlo aquí y lo que te quedaría en caja.'}]},
      {id:'reforma', when:() => !!$('#body [data-a^="openbiz|"]'), steps:[{at:up('#body [data-a^="openbiz|"]','.lst'), title:'Elige qué abrir', text:'Antes de pagar verás el desglose y podrás ponerle nombre. Mientras lo preparan, contrata al equipo y pide género.'}]},
      {id:'nota', when:() => ui.tab === 'parte' && !ui.sel && !!$('#body .xp'), steps:[{at:'#body .xp', title:'Tu nota del día', text:'Subes de nivel por llevar bien tus negocios: buenas estrellas, poca cola, limpieza y género. Vender mucho cuenta poco.'}]},
      {id:'funciones', when:() => ui.sub === 'equipo' && !!$('#body .job1') && S().flags.tour, steps:[{at:'#body .job1', title:'Cada uno, a su puesto', text:'Cada puesto tiene su función y aquí ves cuántos hay cubiertos. Toca a alguien para formarle o cambiarle de puesto.'}]},
      {id:'gerente', when:() => ui.sub === 'equipo' && !!$('#body [data-a^="mhire|"]'), steps:[{at:up('#body [data-a^="mhire|"]','.lst'), title:'Un gerente', text:'Limpia, pide género y resuelve problemas por ti. Con más estrellas cobra más, pero acierta más.'}]},
      {id:'orden', when:() => ui.sub === 'equipo' && !!$('#body [data-a="mgoal|0"]'), steps:[{at:up('#body [data-a="mgoal|0"]','.card'), title:'Dale una orden', text:'Elige si debe ganar más, cuidar la valoración o crecer, y cuánto puede gastar al día sin preguntarte.'}]},
      {id:'aviso', when:() => S().inbox.length > 0 && !ui.sel && !ui.tab, steps:[
        {at:'#nav [data-a="tab|avisos"]', title:'Tienes un aviso', text:'Un negocio necesita que decidas algo. Tócalo.', done:() => ui.tab === 'avisos'},
        {at:'#body .ev', title:'Tú decides', text:'Cada opción tiene su riesgo. Si se acaba el tiempo, sale la peor, o decide el gerente si lo tienes.'}]},
      {id:'lavanderia', when:type('lavanderia'), steps:[{at:up(mode,'.seg'), title:'Las máquinas se averían', text:'El mantenimiento cuesta cada día, pero evita averías. Si una se rompe, la arreglas tú gratis o llamas al técnico.'}]},
      {id:'cafeteria', when:type('cafeteria'), steps:[{at:up(mode,'.seg'), title:'El ritmo de la cafetería', text:'Por la mañana se llena: para llevar atiende más rápido. Sin prisa, cada cliente gasta más.'}]},
      {id:'panaderia', when:type('panaderia'), steps:[
        {at:up(mode,'.seg'), title:'Mostrador o pedidos', text:'El mostrador deja más dinero. Los pedidos a otros negocios pagan menos, pero son venta segura.'},
        {at:'[data-a="sub|stock"]', title:'La hornada', text:'Toca Género para decidir cuánto se hornea.', done:() => ui.sub === 'stock'},
        {at:'#body .item', title:'Hornea lo justo', text:'Se hornea a las 6 y lo que sobra se tira. Te digo cuánto se espera vender.'}]},
      {id:'peluqueria', when:type('peluqueria'), steps:[
        {at:up(mode,'.seg'), title:'La agenda', text:'Citas cortas para atender a más gente, o largas para que gasten más y repitan.'},
        {at:'[data-a="sub|equipo"]', title:'Cuida a tus peluqueros', text:'Cada uno hace su propia clientela. Si se va descontento, se la lleva.'}]},
      {id:'ropa', when:type('ropa'), steps:[
        {at:'#body .ssn', title:'La temporada manda', text:'La estación cambia cada 7 días. Lo que quede de temporada pasa de moda, así que pide lo justo al final.'},
        {at:up(mode,'.seg'), title:'El escaparate', text:'En rebajas ganas menos por prenda, pero es la única forma de vender los restos.'}]},
      {id:'supermercado', when:type('supermercado'), steps:[
        {at:'#body .mrg', title:'Poco margen, mucha gente', text:'Ganas unos céntimos por euro. Aquí se crece vendiendo muchísimo, así que evita quedarte sin género.'},
        {at:'[data-a="sub|equipo"]', title:'Contrata a un reponedor', text:'Sin un reponedor, o un gerente, atiendes a un 35 % menos de gente.'}]},
      {id:'gimnasio', when:type('gimnasio'), steps:[
        {at:'#body .soc', title:'Vives de los socios', text:'Pagan cada día, vengan o no. Si en la hora punta no caben, se dan de baja.'},
        {at:up(mode,'.seg'), title:'La cuota', text:'Barata llena antes. Más cara trae menos socios, pero más contentos y con más sitio.'}]},
      {id:'bar', when:type('bar'), steps:[{at:'#body .noi', title:'Los vecinos', text:'Esta barra sube con la música. Si se llena, os cierran un día y pagas una multa.'},{at:up(mode,'.seg'), title:'La música', text:'Súbela para llenar, y bájala unos días cuando los vecinos se quejen.'}]},
      {id:'mecanico', when:type('mecanico'), steps:[{at:'#body .tal', title:'Los elevadores', text:'Cada mecánico necesita uno. Con más gente que elevadores, alguien se queda mirando.'}]},
      {id:'electronica', when:type('electronica'), steps:[{at:'#body .ele', title:'El género vale mucho', text:'Aquí ves lo que tienes parado en la tienda, lo que pierde de valor cada día y lo que se llevan.'}]},
      {id:'logistica', when:type('logistica'), steps:[{at:'#body .log', title:'También trabaja para ti', text:'Esto es lo que ahorras en el género de todos tus negocios.'},{at:up(mode,'.seg'), title:'Reparte el espacio', text:'Con pocos negocios, alquílalo. Con muchos, guárdate más para ti.'}]},
      {id:'hotel', when:type('hotel'), steps:[{at:'#body .hot', title:'Habitaciones listas', text:'Solo se venden las que da tiempo a limpiar. Contrata gente de limpieza hasta llegar a todas.'},{at:up(mode,'.seg'), title:'La tarifa', text:'Más alta en verano, y más baja cuando no se llene.'}]},
      {id:'discoteca', when:type('discoteca'), steps:[{at:'#body .noi', title:'Días fuertes y vecinos', text:'Aquí ves cuánto falta para los días buenos y cómo llevan el ruido los vecinos.'}]},
      {id:'restaurante', when:type('restaurante'), steps:[
        {at:up(mode,'.seg'), title:'Los turnos de mesa', text:'Ajustados caben más clientes. Relajados, cenan mejor y te valoran más.'},
        {at:'[data-a="sub|equipo"]', title:'Cocina y sala', text:'Necesitas gente en las dos. Si una va más lenta, frena a la otra.'}]},
      {id:'oficina', when:() => (ui.tab === 'oficina' || ui.sel === 'office') && ui.off === 'salas' && Sim.room(S(),'despacho') > 0, steps:[
        {at:'#body .card', title:'Tu despacho', text:'Es el corazón de la oficina: ninguna otra sala puede superar su nivel. Lo que ganas aquí vale para todos tus negocios.'},
        {at:() => document.querySelectorAll('#body .card')[1], title:'Una obra cada vez', text:'La sala de reuniones abre los especialistas, y la de inversiones, la bolsa. Las obras siguen con el juego cerrado.'}]},
      {id:'especialistas', when:() => !!$('#body [data-a^="shire|"]'), steps:[{at:'#body .card', title:'Tus especialistas', text:'Cada sala de reuniones tiene un número de sitios. Cobran cada día, así que ficha al que más te ahorre ahora.'}]},
      {id:'bolsa', when:() => !!$('#body .spark'), steps:[
        {at:'#body .nums', title:'La bolsa', text:'Lo que valen tus acciones, lo que ganas o pierdes y cuánto más puedes invertir. Son empresas inventadas.'},
        {at:'#body .spark', title:'El precio', text:'Los últimos cuatro días. Las empresas tranquilas reparten dividendos; las movidas pueden dar mucho o quitártelo.'},
        {at:up('#body [data-a^="buyst|"]','.row'), title:'Invertir', text:'Los rumores pueden ser falsos. No metas lo que necesites para sueldos y género.'}]},
    ],
  };
};
// Fichas que salen al desbloquear algo
const CARDS = {
  jornaleros:['equipo','Ya puedes contratar a gente','Tres puestos en la finca, y sitio para crecer.',['Venta: cobra en el puesto por ti. Tierras: riega, recoge y siembra. Animales: huevos, vacas y cerdos','Compra más tierra en Campos','Un gallinero grande y un granero mejor están en Edificios']],
  maquinas:['tractor','Ya puedes tener maquinaria','Más cosecha con menos horas de trabajo.',['El tractor da un 20 % más en cada cosecha y tarda la mitad','Con el riego por goteo no hace falta regar','También puedes sembrar fresas: valen mucho y son delicadas']],
  obradores:['tarro','Ya puedes tener cerdos y obradores','Lo mismo que produces, transformado, vale más.',['El de embutidos convierte la carne en salchichas','El de conservas hace botes de tomate y mermelada','No se estropean, así que esperas al mejor precio']],
  capataz:['equipo','Ya puedes tener una capataz','Tomasa organiza a tu gente, y tú te dedicas a lo siguiente.',['Elige qué sembrar, repone animales y saca un 8 % más al mayorista','Solo te avisa si algo no puede arreglarlo','Con ella se abre la velocidad x5']],
  foodtruck:['perritos','Ya puedes tener un foodtruck','Vendes en la ciudad, ya cocinado, lo que da tu finca.',['Viene con dos cocineros, que también cobran, reponen y limpian','Sale cargado de tu granero, y lo que falte lo compra solo','Muévelo donde haya gente a cada hora']],
  transporte:['transporte','Ya puedes tener tu empresa de furgonetas','Hasta ahora pagas cada pedido y cada envío. Con las tuyas, solo conductores y gasóleo.',['Recoger tú el género lo abarata un poco','Lo que te sobre se vende como portes a otros','Con pocos viajes no compensa: mira la comparación en Negocios']],
  locales:['llave','Ya puedes tener locales','Alquila o compra sitios por la ciudad y abre lo que quieras dentro.',['Un negocio nuevo empieza con pocos clientes, y crece al darse a conocer','Los que están en marcha traen clientela y equipo, y a veces un problema oculto','Abrir siempre cuesta algo: equipar el local y la licencia','Los viejos o en ruina son más baratos, pero necesitan una reforma']],
  banco:['grafica','Ya puedes tener préstamos del banco','Están en Cuentas, en el apartado Banco.',['Devolver a tiempo mejora tu historial: más dinero y menos intereses','Si te quedas en números rojos tienes unos días para salir','Antes de quebrar podrás vender algo a mal precio y salvarte']],
  lavanderia:['lavanderia','Nuevo negocio: lavandería','Funciona casi sola, con ingresos bajos y constantes.',['No necesita a nadie atendiendo','Las máquinas se averían: vigila el mantenimiento','Al lado de una cafetería, las dos ganan clientes']],
  cafeteria:['cafeteria','Nuevo negocio: cafetería','Vive de los desayunos y de la rapidez del equipo.',['Hace casi todo el día por la mañana','El pan y los bocadillos se estropean pronto','Con dos personas atendiendo evitas las colas']],
  gerente:['equipo','Ya puedes tener gerentes','Un gerente lleva el negocio casi solo. Tú le das una orden y un límite de gasto.',['Limpia, repone y cuida al equipo','Si hay un problema te avisa, y si no contestas decide','Contrátalo en la pestaña Equipo de cada negocio']],
  casas:['casa','Ya puedes comprar casas','Se compran para alquilarlas y cobrar cada día.',['Eliges inquilino: el que paga más se retrasa más','Tus inquilinos compran en tus negocios cercanos','Su valor cambia con el barrio']],
  oficina:['oficina','Ya puedes construir tu oficina','Está en la Plaza Mayor, y sus ventajas valen para todos tus negocios.',['Se mejora por salas, con obras en tiempo real','Con la sala de reuniones fichas abogado, fiscalista y más','Con la de inversiones entras en bolsa','En Finanzas ves cada negocio, tu riesgo de quiebra y tu crédito']],
  especialidad:['meta','Ya puedes especializar tus negocios','Una cafetería puede vivir de los desayunos, del café bueno o de las meriendas. Tú eliges.',['Está en Mejoras, dentro de cada negocio','Hace falta haber hecho dos mejoras','La mejor depende de quién pase por la zona']],
  granja:['granja','Ya puedes tener una finca','Hay una en venta en el campo, al oeste de la ciudad.',['Siembras lo que quieras y lo cuidas tú, al principio a mano','Con gallinas, cerdos y un obrador harás hasta tus propias salchichas','Vendes al mayorista o abasteces a tus negocios, que pagan menos y gustan más','Es opcional: si no la quieres, todo sigue igual']],
  rivales:['tienda','Llegan las cadenas rivales','Abrirán cerca de tus negocios para quitarte clientes, siempre con aviso.',['Si tienes mejores estrellas, pierden fuerza hasta cerrar','Pueden tentar a tu mejor gente: cuida el ánimo y el sueldo','También puedes quedarte con sus locales']],
  contratos:['meta','Ya puedes tener contratos con plazo','Hoteles, colegios y oficinas te piden una cantidad en unos días y lo pagan de una vez.',['Están en Avisos, en el apartado Contratos','Mira si te sobra sitio: si no llegas a tiempo, pagas','Cumplir te da fama, y los siguientes pagan mejor']],
  barrios:['llave','Ya puedes tener un barrio nuevo','Hay cuatro alrededor de tu ciudad, todavía sin pintar. Tú decides cuál abrir primero.',['La Fragua: naves enormes, baratas y con trabajadores','Muelle Viejo: turistas y estudiantes, sobre todo de noche','Los Altos: vecinos con dinero que pagan bien lo bueno','Parque Norte: naves comerciales junto a la carretera']],
  marca:['estrella','Ya puedes tener tu propia marca','Está en la oficina, en la pestaña Marca. Tú eliges qué negocios la llevan.',['Los buenos le dan fama, y con fama entra más gente en todos','Los que abras con ella empiezan siendo más conocidos','Uno malo con tu nombre perjudica a los demás']],
  franquicia:['estrella','Ya puedes conceder franquicias','Otras personas abrirán con tu marca en más ciudades y te pagarán cada día.',['Construye el departamento de marca en la oficina','Hace falta un negocio modelo con tu marca y casi 4 estrellas','Sus estrellas también cuentan para tu fama']],
  panaderia:['panaderia','Nuevo negocio: panadería','Horneas al amanecer, vendes en mostrador y abasteces a otros.',['Decides la hornada: lo que sobra se tira','Pon a alguien en el obrador','Tus cafeterías y restaurantes tendrán pan mejor y más barato']],
  peluqueria:['peluqueria','Nuevo negocio: peluquería','Pocos clientes, pero cada uno gasta mucho.',['Cada peluquero hace su propia clientela','Si se va descontento, se la lleva','La calidad y el trato mandan']],
  ropa:['ropa','Nuevo negocio: tienda de ropa','Cada semana cambia la estación, y con ella lo que la gente quiere.',['Lo que no vendas de temporada pasa de moda','Los básicos no caducan, pero dejan menos','Las rebajas vacían la trastienda']],
  supermercado:['supermercado','Nuevo negocio: supermercado','Ganas muy poco con cada cliente, pero vienen cientos cada día.',['Busca un local grande, y mejora pronto el almacén','Pon a alguien reponiendo','Los frescos se estropean: pide para un día']],
  gimnasio:['gimnasio','Nuevo negocio: gimnasio','Vive de las cuotas de sus socios, que pagan aunque no vengan.',['Crece despacio, pero es dinero seguro','Si se llena en la hora punta, se dan de baja','Oficinas y vecinos con dinero son su mejor público']],
  bar:['bar','Nuevo negocio: bar de copas','Se llena por la noche, cuando casi todo lo demás cierra.',['Con la música a tope viene más gente','Los vecinos se quejan: si te pasas, os cierran un día','Insonorizar está en Mejoras']],
  mecanico:['mecanico','Nuevo negocio: taller mecánico','Pocos coches, y cada uno deja mucho.',['El límite son los elevadores','Ten piezas en casa: sin ellas no hay reparación','Con furgonetas propias, su revisión sale más barata']],
  electronica:['electronica','Nuevo negocio: tienda de electrónica','Ventas muy grandes con poco margen.',['Pide para pocos días: lo que se queda pierde valor','Hay robos: elige cuánta seguridad pagas','Reparar deja mucho más que vender']],
  logistica:['logistica','Nuevo negocio: almacén logístico','Trabaja para otras empresas y también para ti.',['Todo el género de tus negocios sale más barato','Tú repartes el espacio entre tus clientes y tú','No depende de la gente que pasa: busca un local grande y barato']],
  hotel:['hotel','Nuevo negocio: hotel','Vendes habitaciones cada noche, y solo las que estén limpias.',['Pon a gente en Limpieza','En verano se llena y en invierno cuesta: cambia la tarifa','Tus restaurantes y cafeterías de al lado ganan clientes']],
  discoteca:['discoteca','Nuevo negocio: discoteca','Dos noches a la semana que valen por el resto.',['Los dos últimos días de la semana viene más del triple de gente','Llama a refuerzos esas noches','El ruido molesta más que en un bar']],
  restaurante:['restaurante','Nuevo negocio: restaurante','El más difícil: mesas limitadas y dos turnos al día.',['Necesita cocina y sala a la vez','El pescado se estropea enseguida','Los turistas del paseo son su mejor público']],
};
const CARDS_AT = {2:['locales','lavanderia'], 3:['cafeteria'], 4:['gerente'], 5:['oficina'], 6:['especialidad'], 7:['panaderia'], 8:['casas'], 9:['granja'], 10:['peluqueria'], 11:['ropa'], 12:['contratos'], 13:['restaurante'], 14:['supermercado'], 15:['barrios'], 16:['franquicia'], 17:['gimnasio'], 19:['rivales']};

// Vista previa de cada negocio: cómo gana dinero y qué tiene de difícil
const HOW = {
  perritos:{how:'Vende comida rápida a quien pasa por la calle. No paga alquiler, así que casi todo lo que deja cada cliente es para ti.', hard:'Estar donde hay gente a cada hora y no hacer esperar. Si llueve, vende casi la mitad.'},
  lavanderia:{how:'Los clientes usan las máquinas y pagan por lavado. Ingresos bajos, pero constantes de la mañana a la noche.', hard:'Las máquinas se averían. Hay que elegir entre pagar mantenimiento o arriesgarse.'},
  cafeteria:{how:'Muchos clientes que gastan poco, sobre todo en el desayuno. Los bocadillos y la tarta dejan más que el café.', hard:'La hora punta de la mañana: si no hay manos suficientes, la gente se va.'},
  panaderia:{how:'Hornea al amanecer, vende en el mostrador y sirve pan a tus cafeterías y restaurantes.', hard:'Decidir la hornada: lo que sobra se tira y lo que falta no se vende.'},
  peluqueria:{how:'Pocos clientes, pero cada uno gasta mucho y casi no hay género que pagar.', hard:'La clientela es de cada peluquero. Si uno bueno se va, se la lleva.'},
  restaurante:{how:'Sirve comidas y cenas. Cada mesa deja mucho dinero, y más si cocina bien.', hard:'Cocina y sala tienen que ir a la par, y el sitio es limitado. Los sueldos pesan mucho.'},
  ropa:{how:'Gana mucho por prenda. Lo de temporada se vende mejor y más caro.', hard:'Cada semana cambia la estación, y lo que no hayas vendido pasa de moda.'},
  supermercado:{how:'Gana unos céntimos por cada euro, pero vende a cientos de personas cada día.', hard:'No quedarse nunca sin género y tener siempre a alguien reponiendo.'},
  gimnasio:{how:'Los socios pagan su cuota cada día, vengan o no. Es el ingreso más estable.', hard:'Crece despacio, y si se llena en la hora punta, los socios se dan de baja.'},
  bar:{how:'Cañas, copas y tapas desde media tarde. Gana más cuanto más avanza la noche.', hard:'El ruido. La música trae gente y enfada a los vecinos, y pueden cerrarte un día.'},
  mecanico:{how:'Revisiones, ruedas y averías. Cada coche deja mucho, y si tienes furgonetas las mantiene más baratas.', hard:'Los elevadores son pocos, y los buenos mecánicos cobran bien.'},
  electronica:{how:'Móviles, portátiles y accesorios. Cada venta es grande, pero deja poco.', hard:'El género cuesta mucho dinero, pierde valor cada día y hay robos.'},
  logistica:{how:'Guarda y envía lo de otras empresas, y abarata el género de todos tus negocios.', hard:'Repartir el espacio: lo que te guardas para ti no lo alquilas.'},
  hotel:{how:'Vende habitaciones cada noche, con desayuno. Los turistas y las oficinas lo llenan.', hard:'Hay que limpiar cada habitación antes de venderla, y en invierno viene menos gente.'},
  discoteca:{how:'Entradas y copas de ocho a doce de la noche, sobre todo los dos últimos días de la semana.', hard:'Entre semana casi no viene nadie y los sueldos se pagan igual. Además, hace ruido.'},
};
