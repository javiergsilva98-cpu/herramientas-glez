// Datos del juego: negocios, locales, mejoras, especialistas, empresas y objetivos. Sin DOM: también se usa en Node.
// Una hora de juego dura 60 segundos reales a velocidad x1 y el día, 24 minutos. Cada día va de las 6 a las 6 siguientes:
// OPENH horas en las que puede haber algo abierto (de 6 a 24) y una noche con todo cerrado.
const HOUR = 60, DAYH = 24, OPENH = 18, H0 = 6;
const ZONES = {
  uni:   {n:'Universidad', mix:{est:.7, ofi:.1, fam:.1, tur:.1}},
  centro:{n:'Centro',      mix:{est:.15, ofi:.4, fam:.2, tur:.25}},
  ofi:   {n:'Oficinas',    mix:{est:.05, ofi:.8, fam:.05, tur:.1}},
  barrio:{n:'Barrio',      mix:{est:.1, ofi:.1, fam:.75, tur:.05}},
  paseo: {n:'Paseo marítimo', mix:{est:.15, ofi:.05, fam:.25, tur:.55}},
  ensanche:{n:'El Ensanche', mix:{fam:.42, ofi:.27, est:.19, tur:.12}, rent:1.04},
  norte: {n:'Parque Norte', mix:{fam:.5, obr:.34, ofi:.16}, rent:.7},
  fragua:{n:'La Fragua', mix:{obr:.78, ofi:.16, fam:.06}, rent:.74},
  muelle:{n:'Muelle Viejo', mix:{tur:.42, est:.36, obr:.22}, rent:.9, hrs:[.6,.95,1.45]},
  altos: {n:'Los Altos', mix:{alto:.76, fam:.2, tur:.04}, rent:1.3},
};
// Barrios que se abren más adelante. lvl: nivel para el primero, el segundo y el tercero que abras; c y s, coste y segundos de cada uno
const AREAS = {
  fragua:{n:'La Fragua', icon:'obra', col:'#a8572f', d:'Polígono de talleres y naves. Locales enormes y baratos, y trabajadores que madrugan.', tips:['Alquileres un 26 % más bajos','Los trabajadores miran mucho el precio','Puedes tener un contrato más a la vez'], x:14, z:-11.5},
  muelle:{n:'Muelle Viejo', icon:'luna', col:'#2b5f8a', d:'El puerto antiguo. Dormido por la mañana y lleno de gente al caer la tarde.', tips:['Por la noche pasa un 45 % más de gente; por la mañana, un 40 % menos','Turistas y estudiantes','Varios locales en ruina, baratos de comprar'], x:55, z:32},
  norte: {n:'Parque Norte', icon:'tienda', col:'#4b6b8f', d:'Naves comerciales junto a la carretera. La gente viene en coche y compra a lo grande.', tips:['Los alquileres más bajos de la ciudad para locales enormes','Familias y trabajadores','Buen sitio para un supermercado o un gimnasio'], x:-18, z:-11.5},
  altos: {n:'Los Altos', icon:'casa', col:'#5b7f3a', d:'La zona de las casas grandes. Vecinos con dinero que pagan lo caro si es bueno.', tips:['Los precios Alto y Premium funcionan mejor que en ningún sitio','Alquileres un 30 % más caros','Si la calidad no acompaña, no vuelven'], x:49, z:-5},
};
const AREA_LVL = [15,18,20,22], AREA_COST = [18000,48000,110000,190000], AREA_SECS = [600,2400,7200,10800];
const PEOPLE = {est:'estudiantes', ofi:'oficinistas', fam:'familias', tur:'turistas', obr:'trabajadores', alto:'vecinos con dinero'};
for (const z of Object.values(ZONES)) for (const k in PEOPLE) z.mix[k] = z.mix[k]||0;
// Gente en la calle según la hora (de 6 a 23) y el tipo de público
const CURVE = {
  ofi:[.3,.8,1.2,1.1,.6,.6,.7,1,1.3,1.1,.6,.6,1,1,.6,.3,.15,.05],
  est:[.05,.2,.7,1,1.1,1,.9,1.1,1.1,.7,.7,.9,1,1.1,1,.9,.7,.5],
  fam:[.1,.4,.8,.8,1,1.1,1.1,.9,.6,.5,.7,1.2,1.3,1.2,.9,.5,.2,.05],
  tur:[.05,.1,.3,.6,.9,1.1,1.2,1.2,1,.8,.8,.9,1,1.2,1.3,1.3,1.1,.8],
  obr:[.9,1.3,1.1,.8,1,.7,.7,1.2,1.3,.8,.6,.7,1.1,.9,.5,.3,.1,.05],
  alto:[.05,.15,.4,.7,.9,1.1,1.1,1,1.1,.9,.8,1.1,1.2,1.1,1.1,1.1,.8,.4],
};
const SIZES = {S:{n:'Pequeño', k:1, slots:4}, M:{n:'Mediano', k:1.6, slots:6}, L:{n:'Grande', k:2.4, slots:9}, X:{n:'Puesto', k:1, slots:2}};
const TIERS = [{n:'Económico', k:.8, q:20}, {n:'Normal', k:1, q:40}, {n:'Alto', k:1.28, q:61}, {n:'Premium', k:1.65, q:81}];
// Cuánta gente entra a cada nivel de precio según quién sea
const PRICEY = {est:[1.4,1,.63,.36], fam:[1.3,1,.73,.46], ofi:[1.14,1,.85,.6], tur:[1.08,1,.89,.7], obr:[1.36,1,.68,.4], alto:[.78,1,1.2,1.2]};
// Momento de la ciudad: cambia cada pocos días y con él lo que la gente está dispuesta a pagar
const TIMES = {normal:{n:'Tiempos normales', d:'La gente gasta como siempre.', m:[1,1,1,1]}, crisis:{n:'Época de apretarse el cinturón', d:'Se mira mucho el precio: lo caro se vende peor.', m:[1.16,1,.8,.66]}, auge:{n:'Buena racha', d:'La gente se da caprichos: lo barato atrae menos.', m:[.88,1,1.14,1.24]}};
const SUPPLY = [{n:'Barato', k:.78, q:-12}, {n:'Normal', k:1, q:0}, {n:'Selecto', k:1.4, q:13}];

// pull: parte de la gente que pasa y entra. rate: clientes por hora y empleado. hours: demanda propia por hora (0 = cerrado)
// products: p precio, w unidades por cliente, k trabajo, use qué gasta; need [línea, nivel] para poder venderlo
const TYPES = {
  perritos:{n:'Puesto de perritos', s:'Perritos', lvl:1, col:'#e0352b', tier:0, setup:350, secs:15, pull:.12, rate:4.9, dirt:1.15, store:150, pay:.8, fam:'comida',
    d:'No paga local y se mueve. El reto es estar donde hay gente a cada hora.',
    aff:{est:1.25, ofi:.85, fam:1, tur:1.1}, hours:[0,0,0,.3,.4,.6,1,1.3,1.3,.8,.6,.7,.8,1,1.3,1.3,1,.7],
    items:{salchicha:{n:'Pan y salchicha', c:.95, rot:.1}, bebida:{n:'Refrescos', c:.5, rot:0}, gourmet:{n:'Salchicha gourmet', c:2, rot:.12}, patata:{n:'Patatas', c:.6, rot:.04}},
    products:{clasico:{n:'Perrito clásico', p:3.5, w:1, k:1, use:{salchicha:1}, main:1}, refresco:{n:'Refresco', p:2, w:.5, k:0, use:{bebida:1}}, especial:{n:'Perrito gourmet', p:6.5, w:.35, k:.35, use:{gourmet:1}, need:['cal',1]}, patatas:{n:'Patatas fritas', p:3, w:.45, k:.25, use:{patata:1}, need:['cap',1]}},
    up:{cap:['Plancha','Atiendes más rápido'], cal:['Recetas','Sube la calidad'], alm:['Nevera','Cabe más y se estropea menos'], amb:['Carrito','Atrae más gente y se ensucia menos']}},
  lavanderia:{n:'Lavandería', s:'Lavandería', lvl:2, col:'#2f7fd1', tier:1, setup:900, secs:45, pull:.062, rate:0, machine:1.15, dirt:.7, store:140, pay:.85, fam:'servicio',
    d:'Casi sin personal. Ingresos bajos y constantes, pero las máquinas se averían.',
    aff:{est:1.35, ofi:.8, fam:1.05, tur:.6}, hours:[.3,.6,.8,.8,.9,1,1,.8,.8,.9,1,1.1,1.2,1.2,1,.8,.5,.2],
    items:{detergente:{n:'Detergente', c:.55, rot:0}, percha:{n:'Bolsas y perchas', c:.7, rot:0}},
    products:{lavado:{n:'Lavado', p:5, w:1, k:1, use:{detergente:1}, main:1}, secado:{n:'Secado', p:3.5, w:.7, k:0, use:{detergente:.15}}, encargo:{n:'Por encargo, lavado y planchado', p:12, w:.2, k:0, use:{detergente:1, percha:1}, staff:1}},
    up:{cap:['Lavadoras','Más máquinas a la vez'], cal:['Programas','Sube la calidad'], alm:['Almacén','Cabe más'], amb:['Sala de espera','Atrae más gente y se ensucia menos']},
    mode:{n:'Mantenimiento', o:[['Mínimo','Gratis, pero se avería mucho'],['Normal','15 € al día'],['Preventivo','45 € al día, casi sin averías']]}},
  cafeteria:{n:'Cafetería', s:'Cafetería', lvl:3, col:'#8a4b2a', tier:2, setup:2400, secs:150, pull:.21, rate:9.2, dirt:1.2, store:260, pay:.95, fam:'comida', seat:15,
    d:'Picos fuertes por la mañana. Vive de la rapidez del personal y de las oficinas cercanas.',
    aff:{est:1.1, ofi:1.3, fam:.9, tur:.95}, hours:[.4,1.2,1.6,1.4,1,.9,.7,.5,.6,.9,1.1,1.1,.9,.6,.3,0,0,0],
    items:{cafe:{n:'Café y leche', c:.35, rot:.03}, tostada:{n:'Pan para tostadas', c:.6, rot:.25, bread:1}, bocata:{n:'Relleno y pan', c:1.4, rot:.28, bread:1}, tarta:{n:'Tartas', c:1.4, rot:.22, bread:1}},
    products:{cafe:{n:'Café', p:1.9, w:1.1, k:.7, use:{cafe:1}, main:1}, tostada:{n:'Tostada', p:2.9, w:.45, k:.3, use:{tostada:1}}, bocata:{n:'Bocadillo', p:4.8, w:.35, k:.35, use:{bocata:1}}, tarta:{n:'Tarta casera', p:4.5, w:.3, k:.12, use:{tarta:1}, need:['cal',1]}},
    up:{cap:['Barra y cafetera','Más rapidez y más mesas'], cal:['Café de origen','Sube la calidad'], alm:['Cámara','Cabe más y se estropea menos'], amb:['Decoración','Atrae más gente y se ensucia menos']},
    mode:{n:'Ritmo de servicio', o:[['Para llevar','25 % más rápido, gastan un 10 % menos'],['Equilibrado','Sin cambios'],['Sin prisa','Gastan un 15 % más, 20 % más lento']]}},
  panaderia:{n:'Panadería', s:'Panadería', lvl:7, col:'#d98a1f', tier:3, setup:5600, secs:420, pull:.32, rate:17, dirt:1, store:2600, pay:1, fam:'comida', cook:'Obrador',
    d:'Horneas al amanecer y lo que sobra se tira. Vende en mostrador y abastece a otros.',
    aff:{est:.9, ofi:1, fam:1.3, tur:.9}, hours:[.6,1.3,1.5,1.3,1.1,1,1.1,1.1,.7,.5,.7,.9,1,.9,.5,0,0,0],
    items:{harina:{n:'Harina y masa', c:.32, rot:.01}},
    products:{pan:{n:'Pan', p:1.5, w:1.2, k:.5, use:{harina:1}, main:1, bake:1}, bollo:{n:'Bollería', p:2.3, w:.75, k:.35, use:{harina:1.7}, bake:1}, tarta:{n:'Tarta entera', p:17, w:.13, k:.15, use:{harina:10}, bake:1}},
    up:{cap:['Horno','Horneas más y atiendes antes'], cal:['Masa madre','Sube la calidad'], alm:['Silo','Cabe más harina'], amb:['Escaparate','Atrae más gente y se ensucia menos']},
    mode:{n:'Pedidos a otros negocios', o:[['Nada','Todo al mostrador'],['Una cuarta parte','Venta segura al 65 % del precio'],['La mitad','Venta segura al 65 % del precio']]}},
  peluqueria:{n:'Peluquería', s:'Peluquería', lvl:10, col:'#c23a86', tier:4, setup:12000, secs:900, pull:.03, rate:1.45, dirt:1.6, store:160, pay:1.75, fam:'servicio',
    d:'Funciona con citas. Los buenos peluqueros hacen clientela propia, y si se van se la llevan.',
    aff:{est:.8, ofi:1.15, fam:1.15, tur:.6}, hours:[0,0,0,.7,1,1.1,1.1,.9,.6,.7,1.1,1.3,1.4,1.2,.6,0,0,0],
    items:{champu:{n:'Champú', c:1.2, rot:0}, tinte:{n:'Tintes', c:6, rot:0}},
    products:{corte:{n:'Corte', p:22, w:.8, k:.62, use:{champu:1}, main:1}, color:{n:'Color', p:52, w:.3, k:.4, use:{champu:1, tinte:1}}, trata:{n:'Tratamiento', p:70, w:.14, k:.2, use:{champu:2, tinte:1}, need:['cal',2]}},
    up:{cap:['Sillones','Cada peluquero atiende a más'], cal:['Productos y técnica','Sube la calidad'], alm:['Almacén','Cabe más'], amb:['Salón','Atrae más gente y se ensucia menos']},
    mode:{n:'Agenda', o:[['Citas cortas','Más clientes, menos gasto por cita'],['Equilibrada','Sin cambios'],['Citas largas','Menos clientes, gastan más y repiten']]}},
  restaurante:{n:'Restaurante', s:'Restaurante', lvl:13, col:'#2e7d4f', tier:5, setup:22000, secs:1800, pull:.125, rate:5.5, dirt:1.5, store:520, pay:1.35, fam:'comida', seat:13, cook:'Cocina', cookRate:9,
    d:'Mesas limitadas y dos turnos. Necesita cocina y sala a la vez, y la carta decide la velocidad.',
    aff:{est:.6, ofi:1, fam:1, tur:1.4}, hours:[0,0,0,0,0,0,.5,1.4,1.7,1.1,.2,0,0,.4,1.3,1.7,1.3,.5],
    items:{menu:{n:'Verdura y básicos', c:4, rot:.2}, carne:{n:'Carne', c:8, rot:.18}, pescado:{n:'Pescado fresco', c:9.5, rot:.45}, dulce:{n:'Postres', c:1.4, rot:.15}, vino:{n:'Vino', c:1.6, rot:0}},
    products:{menu:{n:'Menú de la casa', p:15, w:.55, k:.45, use:{menu:1}, main:1}, carne:{n:'Carnes', p:25, w:.25, k:.28, use:{carne:1}}, pescado:{n:'Pescado del día', p:29, w:.25, k:.34, use:{pescado:1}, need:['cal',1]}, postre:{n:'Postres', p:6, w:.5, k:.12, use:{dulce:1}}, vino:{n:'Vinos', p:6, w:.7, k:.05, use:{vino:1}}},
    up:{cap:['Cocina y mesas','Más mesas y más rapidez'], cal:['Chef','Sube la calidad'], alm:['Cámara fría','Cabe más y se estropea menos'], amb:['Comedor','Atrae más gente y se ensucia menos']},
    mode:{n:'Turnos de mesa', o:[['Ajustados','30 % más de mesas, peor servicio'],['Normales','Sin cambios'],['Relajados','Mejor valoración, 25 % menos de mesas']]}},
  ropa:{n:'Tienda de ropa', s:'Boutique', lvl:11, col:'#7a4fb0', tier:4.5, setup:15000, secs:1100, pull:.066, rate:3.1, dirt:.9, store:260, pay:1.1, fam:'comercio',
    d:'Cada semana cambia la estación, y lo que no hayas vendido pasa de moda.',
    aff:{est:1.15, ofi:1, fam:1, tur:1.2}, hours:[0,0,0,0,.7,1,1.1,.9,.6,.5,.9,1.3,1.5,1.4,.9,0,0,0],
    items:{basico:{n:'Básicos', c:9.5, rot:0}, temp:{n:'Ropa de temporada', c:21, rot:0}, compl:{n:'Bolsos y complementos', c:8.5, rot:0}, viejo:{n:'Restos de otra temporada', c:0, rot:0, own:1}},
    products:{basico:{n:'Básicos', p:22, w:.55, k:.45, use:{basico:1}, main:1}, temp:{n:'Ropa de temporada', p:49, w:.32, k:.45, use:{temp:1}}, compl:{n:'Complementos', p:19, w:.25, k:.1, use:{compl:1}}, traje:{n:'Conjunto a medida', p:98, w:.07, k:.2, use:{temp:2}, need:['cal',2]}, saldo:{n:'Restos rebajados', p:22, w:.6, k:.3, use:{viejo:1}, mode:0}},
    up:{cap:['Probadores y caja','Atiendes a más gente a la vez'], cal:['Colección','Sube la calidad'], alm:['Trastienda','Cabe más'], amb:['Escaparate','Atrae más gente y se ensucia menos']},
    mode:{n:'Escaparate', o:[['Rebajas','30 % más barato y mucha más gente. Es la forma de vender los restos, pero si dura semanas deja de atraer'],['Normal','Sin cambios'],['Última moda','15 % más caro, para quien busca lo nuevo. Entra algo menos de gente']]}},
  supermercado:{n:'Supermercado', s:'Supermercado', lvl:14, col:'#4d8f2f', tier:6, setup:30000, secs:2400, pull:.4, rate:21, dirt:.55, store:2600, pay:1, fam:'comercio',
    d:'Ganas muy poco con cada cliente. Vive de vender muchísimo y de no quedarse nunca sin género.',
    aff:{est:.9, ofi:.9, fam:1.35, tur:.7}, hours:[0,0,0,.7,1,1.1,1.1,.9,.6,.5,.7,1,1.3,1.4,1.1,.5,0,0],
    items:{despensa:{n:'Despensa', c:2.35, rot:.004}, fresco:{n:'Frescos', c:3.05, rot:.22}, bebida:{n:'Bebidas', c:1.45, rot:0}, hogar:{n:'Limpieza y hogar', c:3.1, rot:0}},
    products:{despensa:{n:'Despensa', p:3.2, w:2.1, k:.45, use:{despensa:1}, main:1}, fresco:{n:'Frescos', p:4.4, w:1.05, k:.3, use:{fresco:1}}, bebida:{n:'Bebidas', p:2.1, w:.95, k:.12, use:{bebida:1}}, hogar:{n:'Limpieza y hogar', p:4.6, w:.35, k:.08, use:{hogar:1}}, listo:{n:'Comida preparada', p:6.2, w:.28, k:.2, use:{fresco:1}, need:['cal',1]}},
    up:{cap:['Cajas','Atiendes más rápido'], cal:['Marca propia','Sube la calidad'], alm:['Almacén','Cabe más y se estropea menos'], amb:['Pasillos','Atrae más gente y se ensucia menos']},
    mode:{n:'Precios de la semana', o:[['Ofertas','Un 6 % más barato y un 25 % más de gente. Con tan poco margen, vigila las cuentas'],['Normales','Sin cambios'],['Selección','Un 7 % más caro y un 18 % menos de gente']]}},
  gimnasio:{n:'Gimnasio', s:'Gimnasio', lvl:17, col:'#c9542b', tier:7, setup:42000, secs:3200, pull:.02, rate:21, dirt:.45, store:420, pay:1.05, fam:'servicio', seat:26,
    d:'Vive de las cuotas de los socios. Si se llena, se dan de baja.',
    aff:{est:1.1, ofi:1.25, fam:.8, tur:.15}, hours:[1,1.3,1,.6,.5,.4,.5,.7,.5,.4,.6,1,1.4,1.5,1.2,.7,.2,0],
    items:{agua:{n:'Bebidas y batidos', c:.9, rot:.01}, toalla:{n:'Toallas y limpieza', c:.35, rot:0}},
    products:{pase:{n:'Entrada de un día', p:9, w:.07, k:1, use:{toalla:1}, main:1}, bebida:{n:'Bebidas y batidos', p:2.6, w:.28, k:0, use:{agua:1}}, personal:{n:'Entrenador personal', p:34, w:.035, k:.25, use:{toalla:1}, need:['cal',1]}, cuota:{n:'Cuotas de los socios', p:1.55, w:0, k:0, use:{}, fee:1}},
    up:{cap:['Máquinas','Caben más socios a la vez'], cal:['Clases y monitores','Sube la calidad'], alm:['Taquillas','Cabe más'], amb:['Sala','Atrae más gente y se ensucia menos']},
    mode:{n:'Cuota', o:[['Barata','Un tercio menos al mes. Se apuntan muchos más, y se llena antes'],['Normal','Sin cambios'],['Con clases','Un 40 % más al mes. Se apuntan menos, y están más contentos']]}},
  bar:{n:'Bar de copas', s:'Bar', pl:'bares', lvl:16, col:'#a3324f', tier:5, setup:19000, secs:1700, pull:.2, rate:10.5, dirt:1.1, store:420, pay:1.05, fam:'comida', seat:15, seatK:1.25,
    d:'Vive de la tarde y de la noche. La música llena el local, y también cansa a los vecinos.',
    aff:{est:1.4, ofi:1, fam:.5, tur:1.35}, hours:[0,0,0,0,0,0,0,0,0,0,.35,.6,.9,1.1,1.3,1.6,1.8,1.7],
    items:{cerveza:{n:'Cerveza y refrescos', c:.75, rot:0}, licor:{n:'Licores', c:2.1, rot:0}, tapa:{n:'Tapas', c:1.7, rot:.2}},
    products:{cana:{n:'Caña', p:2.9, w:1.2, k:.5, use:{cerveza:1}, main:1}, copa:{n:'Copa', p:8, w:.55, k:.35, use:{licor:1}}, tapa:{n:'Tapa', p:4.8, w:.45, k:.3, use:{tapa:1}}, coctel:{n:'Cóctel', p:11, w:.25, k:.25, use:{licor:1.2}, need:['cal',1]}},
    up:{cap:['Barra','Más rapidez y más sitio'], cal:['Coctelería','Sube la calidad'], alm:['Bodega','Cabe más y se estropea menos'], amb:['Local e insonorización','Atrae más gente y molesta menos a los vecinos']},
    ml:[.82,1,1.28], noise:1, mode:{n:'Música', o:[['Tranquila','Un 18 % menos de gente. Los vecinos descansan'],['Animada','Las quejas suben despacio'],['A tope','Un 28 % más de gente. Las quejas suben rápido']]}},
  mecanico:{n:'Taller mecánico', s:'Taller', pl:'talleres', lvl:19, col:'#c46a1b', tier:5.5, setup:26000, secs:2200, pull:.024, rate:.78, dirt:4.2, store:110, pay:1.45, fam:'servicio', lift:2, few:1,
    d:'Pocos coches, y cada uno deja mucho. Lo que manda son los elevadores y tener la pieza en casa.',
    aff:{est:.45, ofi:1.15, fam:1.25, tur:.25}, hours:[0,0,1.2,1.3,1.1,1,.9,.6,.5,1,1.2,1.3,1.1,.6,0,0,0,0],
    items:{aceite:{n:'Aceite y filtros', c:21, rot:0}, rueda:{n:'Neumáticos', c:52, rot:0}, pieza:{n:'Piezas', c:74, rot:0}},
    products:{revision:{n:'Revisión', p:74, w:.5, k:.4, use:{aceite:1}, main:1}, rueda:{n:'Cambio de ruedas', p:92, w:.3, k:.2, use:{rueda:1}}, averia:{n:'Avería', p:178, w:.28, k:.4, use:{pieza:1}}, chapa:{n:'Chapa y pintura', p:340, w:.07, k:.3, use:{pieza:1.6}, need:['cal',2]}},
    up:{cap:['Elevadores','Más coches a la vez'], cal:['Diagnosis','Sube la calidad'], alm:['Recambios','Cabe más'], amb:['Recepción','Atrae más gente y se ensucia menos']},
    mp:[.88,1,1.14], ml:[1.22,1,.9], mode:{n:'Presupuestos', o:[['Ajustados','Un 12 % más barato y un 22 % más de coches'],['Normales','Sin cambios'],['Con garantía','Un 14 % más caro, un 10 % menos de coches y mejor valoración']]}},
  electronica:{n:'Tienda de electrónica', s:'Electrónica', pl:'tiendas de electrónica', lvl:23, col:'#1f6f8f', tier:6.5, setup:34000, secs:2900, pull:.085, rate:3.6, dirt:.7, store:130, pay:1.15, fam:'comercio', few:1,
    d:'Ventas grandes con poco margen. Lo que no vendes pronto pierde valor, y hay quien se lo lleva sin pagar.',
    aff:{est:1.3, ofi:1.15, fam:.95, tur:.8}, hours:[0,0,0,0,.8,1,1,.8,.6,.6,.9,1.2,1.4,1.3,.9,0,0,0],
    items:{movil:{n:'Móviles', c:196, rot:.025}, compu:{n:'Portátiles', c:455, rot:.025}, acces:{n:'Accesorios', c:8.5, rot:0}},
    products:{movil:{n:'Móvil', p:265, w:.17, k:.45, use:{movil:1}, main:1}, compu:{n:'Portátil', p:609, w:.045, k:.2, use:{compu:1}}, acces:{n:'Accesorios', p:19, w:.55, k:.2, use:{acces:1}}, repara:{n:'Reparación en tienda', p:58, w:.12, k:.25, use:{acces:1.5}, need:['cal',1]}},
    up:{cap:['Mostradores','Atiendes más rápido'], cal:['Servicio técnico','Sube la calidad'], alm:['Almacén','Cabe más'], amb:['Exposición','Atrae más gente y se ensucia menos']},
    flat:.3, theft:[.045,.014,.003], fixm:[0,30,75], mode:{n:'Seguridad', o:[['Ninguna','Gratis, y desaparece el 4,5 % de lo que vendes'],['Cámaras','30 € al día. Desaparece el 1,4 %'],['Vigilante','75 € al día. No se llevan casi nada']]}},
  logistica:{n:'Almacén logístico', s:'Almacén', pl:'almacenes', lvl:25, col:'#50627a', tier:7.2, setup:39000, secs:3400, pull:.62, rate:9, dirt:.5, store:700, pay:1.05, fam:'comercio', seat:13, seatK:1, b2b:33,
    d:'Guarda y envía lo de otras empresas, y de paso abarata el género de todos tus negocios.',
    aff:{est:1, ofi:1, fam:1, tur:1}, hours:[.9,1.2,1.3,1.2,1.1,1,.8,.8,1,1.1,1.1,.9,.6,0,0,0,0,0],
    items:{caja:{n:'Cajas y precinto', c:.9, rot:0}},
    products:{bulto:{n:'Guardar y preparar', p:5.8, w:1, k:.7, use:{caja:1}, main:1}, urgente:{n:'Envío urgente', p:12, w:.28, k:.3, use:{caja:1}}, frio:{n:'Cámara de frío', p:19, w:.16, k:.2, use:{caja:.5}, need:['cal',1]}},
    up:{cap:['Muelles de carga','Mueves más a la vez'], cal:['Sistema de control','Sube la calidad'], alm:['Estanterías','Cabe más y abarata más tu género'], amb:['Oficina y patio','Atrae más clientes y se ensucia menos']},
    ml:[1.1,1,.9], mc:[1.2,1,.7], own:[.03,.07,.11], mode:{n:'Reparto del espacio', o:[['Casi todo para clientes','Un 20 % más de sitio que alquilar. Tu género, un 3 % más barato'],['Mitad y mitad','Tu género, un 7 % más barato'],['Casi todo para ti','Un 30 % menos de sitio que alquilar. Tu género, un 11 % más barato']]}},
  hotel:{n:'Hotel', s:'Hotel', pl:'hoteles', lvl:31, col:'#2c4f8c', tier:8, setup:56000, secs:4800, pull:.03, rate:5, dirt:6, store:260, pay:1.05, fam:'servicio', rooms:12,
    d:'Cada noche vendes habitaciones limpias. En verano se llena, y en invierno cuesta.',
    aff:{est:.5, ofi:1, fam:.75, tur:1.9}, hours:[0,0,0,0,0,0,.4,.7,1.1,1.4,1.5,1.6,1.7,1.6,1.3,.9,.6,.3],
    items:{ropa:{n:'Sábanas y toallas', c:4.5, rot:0}, desayuno:{n:'Desayunos', c:3.6, rot:.18}},
    products:{noche:{n:'Habitación', p:96, w:1, k:.8, use:{ropa:1}, main:1}, desayuno:{n:'Desayuno', p:11, w:1.1, k:.2, use:{desayuno:1}}, suite:{n:'Mejora a suite', p:58, w:.14, k:.1, use:{ropa:1}, need:['cal',2]}},
    up:{cap:['Habitaciones','Más habitaciones que vender'], cal:['Habitaciones con estilo','Sube la calidad'], alm:['Lencería y cocina','Cabe más y se estropea menos'], amb:['Recepción','Atrae más gente y se ensucia menos']},
    seas:[1,1.32,.96,.76], mp:[.84,1,1.18], ml:[1.32,1,.8], mode:{n:'Tarifa', o:[['De última hora','Un 16 % más barata. Llena en invierno'],['Normal','Sin cambios'],['Alta','Un 18 % más cara. Para el verano o con muchas estrellas']]}},
  discoteca:{n:'Discoteca', s:'Discoteca', pl:'discotecas', lvl:32, col:'#5a2a8a', tier:7.5, setup:46000, secs:4200, pull:.52, rate:24, dirt:.55, store:900, pay:1.3, fam:'comida', seat:46, seatK:.75,
    d:'Casi todo se gana en dos noches a la semana. El resto hay que aguantar los gastos.',
    aff:{est:1.6, ofi:.8, fam:.25, tur:1.35}, hours:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,.6,1.3,1.9,2.2],
    items:{licor:{n:'Licores', c:2, rot:0}, refresco:{n:'Refrescos y hielo', c:.7, rot:.03}},
    products:{entrada:{n:'Entrada', p:13, w:.85, k:.25, use:{refresco:.3}, main:1}, copa:{n:'Copa', p:9, w:1.35, k:.65, use:{licor:1, refresco:.5}}, ropero:{n:'Guardarropa', p:2, w:.4, k:.1, use:{}}, vip:{n:'Mesa reservada', p:85, w:.035, k:.1, use:{licor:9}, need:['cal',1]}},
    up:{cap:['Pista y barras','Más rapidez y más aforo'], cal:['Sonido y luces','Sube la calidad'], alm:['Bodega','Cabe más'], amb:['Local e insonorización','Atrae más gente y molesta menos a los vecinos']},
    wk:[.55,1.9], ml:[.8,1,1.25], noise:1.3, mode:{n:'Música', o:[['Sesión tranquila','Un 20 % menos de gente. Los vecinos descansan'],['Sesión normal','Las quejas suben despacio'],['Fiesta grande','Un 25 % más de gente. Las quejas suben rápido']]}},
};
for (const [t,o,a] of [['bar',1.2,.9],['mecanico',1.6,1],['electronica',.8,1.35],['logistica',1,1],['hotel',.45,1.25],['discoteca',1.05,.8],['perritos',1.35,.6],['lavanderia',1.2,.9],['cafeteria',1.2,1.1],['panaderia',1.15,1.15],['peluqueria',.75,1.35],['restaurante',1.05,1.25],['ropa',.7,1.4],['supermercado',1.15,1],['gimnasio',.95,1.3]]) Object.assign(TYPES[t].aff,{obr:o,alto:a});
// Qué cambia en la maqueta con cada nivel de mejora: [línea][nivel-1]. Las que empiezan por ^ están en lo alto de la fachada o en el tejado.
// Lo dibujan upgradesOut, furnish y makeCart en city.js: si cambia algo aquí, cámbialo también allí
const LOOK = {
  perritos:{cap:['Más salchichas en la plancha','Una freidora','Una segunda plancha al lado','Una campana con humo','Un mostrador más ancho'], cal:['Botes de salsas','Una pizarra con la carta','Una cesta de pan','Una placa dorada','Un perrito gigante sobre la sombrilla'], alm:['Una nevera portátil','Otra nevera encima','Cajas de refrescos','Una nevera con cristal','Un remolque'], amb:['Macetas','Banderines','Una mesa alta para clientes','Bombillas en la sombrilla','Una sombrilla más grande']},
  lavanderia:{cap:['Más lavadoras','^Una chimenea de vapor','Secadoras sobre las lavadoras','^Otra chimenea','Secadoras en toda la fila'], cal:['Una pizarra en la puerta','Paneles digitales','Una tabla de planchar','^Una placa dorada','^Burbujas gigantes en el tejado']},
  cafeteria:{cap:['Una cafetera más grande','^Una chimenea','Otra cafetera','^Otra chimenea','Taburetes en la barra'], cal:['Una pizarra en la puerta','Una vitrina de tartas','Sacos de café','^Una placa dorada','^Una taza gigante en el tejado']},
  panaderia:{cap:['Un carro de bandejas','^Una chimenea','Otro horno','^Otra chimenea','Un tercer horno'], cal:['Una pizarra en la puerta','Más bollería en el mostrador','Tartas en el mostrador','^Una placa dorada','^Un cruasán gigante en el tejado']},
  peluqueria:{cap:['Secadores de casco','Un poste de barbero','Espejos con luces','Otro poste de barbero','Lavacabezas'], cal:['Una pizarra en la puerta','Productos en el mostrador','Un carrito de tintes','^Una placa dorada','^Un peine gigante en el tejado']},
  restaurante:{cap:['Fogones encendidos','^Una chimenea','Una campana de acero','^Otra chimenea','Un horno de leña'], cal:['Una pizarra en la puerta','Vinos en la barra','Un mostrador de pescado','^Una placa dorada','^Una bandeja gigante en el tejado']},
  ropa:{cap:['Más percheros','^Un foco en la fachada','Otro probador','^Otro foco','Una fila de probadores'], cal:['Una pizarra en la puerta','Maniquíes con la colección','Una mesa de complementos','^Una placa dorada','^Una percha gigante en el tejado']},
  supermercado:{cap:['Otra caja','^Un equipo de aire en el tejado','Una tercera caja','^Otro equipo de aire','Una cuarta caja'], cal:['Una pizarra en la puerta','Una sección de fruta','Una isla de congelados','^Una placa dorada','^Un carrito gigante en el tejado']},
  gimnasio:{cap:['Más cintas de correr','^Un equipo de aire en el tejado','Bicicletas','^Otro equipo de aire','Una jaula de pesas'], cal:['Una pizarra en la puerta','Colchonetas para clases','Un saco de boxeo','^Una placa dorada','^Una pesa gigante en el tejado']},
  bar:{cap:['Más grifos en la barra','^Un equipo de aire en el tejado','Otra mesa alta','^Otro equipo de aire','Una segunda barra'], cal:['Una pizarra en la puerta','Botellas iluminadas','Una mesa de billar','^Una placa dorada','^Una copa gigante en el tejado']},
  mecanico:{cap:['Otro elevador','^Una chimenea de extracción','Un banco de herramientas','^Otra chimenea','Un elevador más'], cal:['Una pizarra en la puerta','Un equipo de diagnosis','Un motor en su soporte','^Una placa dorada','^Una rueda gigante en el tejado']},
  electronica:{cap:['Otra mesa de exposición','^Un equipo de aire en el tejado','Otra mesa más','^Otro equipo de aire','Un mostrador más'], cal:['Una pizarra en la puerta','Un banco de reparación','Una pared de pantallas','^Una placa dorada','^Un móvil gigante en el tejado']},
  logistica:{cap:['Más palés','^Un equipo de aire en el tejado','Una carretilla elevadora','^Otro equipo de aire','Una cinta de paquetes'], cal:['Una pizarra en la puerta','Un puesto de control','Una cámara de frío','^Una placa dorada','^Una caja gigante en el tejado']},
  hotel:{cap:['Más habitaciones','^Un equipo de aire en el tejado','Otra fila de camas','^Otro equipo de aire','Más camas al fondo'], cal:['Una pizarra en la puerta','Mesillas con lámpara','Cabeceros dorados','^Una placa dorada','^Una campanilla gigante en el tejado']},
  discoteca:{cap:['Más altavoces','^Un equipo de aire en el tejado','Una tarima','^Otro equipo de aire','Otra barra'], cal:['Una pizarra en la puerta','Focos de colores','Una bola de espejos','^Una placa dorada','^Un disco gigante en el tejado']},
};
for (const [t,box,last] of [['lavanderia','Un armario'],['cafeteria','Una nevera'],['panaderia','Sacos de harina','^Un silo en el tejado'],['peluqueria','Un armario'],['restaurante','Una cámara fría'],['ropa','Un armario'],['supermercado','Una cámara fría'],['gimnasio','Un armario'],['bar','Una cámara fría'],['mecanico','Un armario'],['electronica','Un armario'],['logistica','Una cámara fría'],['hotel','Un armario'],['discoteca','Una cámara fría']]) LOOK[t].alm = ['Una estantería','La estantería llena','Cajas en la puerta',box,last||'Una moto de reparto'];
for (const [t,two] of [['lavanderia','Un sofá y una planta'],['cafeteria','Una alfombra y una planta'],['panaderia','Una alfombra y una planta'],['peluqueria','Un sofá y una planta'],['restaurante','Una alfombra y una planta'],['ropa','Una alfombra y una planta'],['supermercado','Una alfombra y una planta'],['gimnasio','Un suelo de goma y una planta'],['bar','Una alfombra y una planta'],['mecanico','Una alfombra y una planta'],['electronica','Una alfombra y una planta'],['logistica','Una alfombra y una planta'],['hotel','Una alfombra y una planta'],['discoteca','Una alfombra y una planta']]) LOOK[t].amb = ['Macetas en la puerta',two,'^Luces en el toldo','Cuadros y lámparas','^Un rótulo con bombillas'];
// Conceptos de las cuentas. z: 0 ingreso, 1 gasto del negocio, 2 aparte: no cuenta en el beneficio
const BOOK = {
  p:{n:'Ventas', z:0}, sales:{n:'Ventas', z:0}, whole:{n:'Pedidos de otros negocios', z:0}, job:{n:'Contratos y encargos', z:0}, back:{n:'Dinero recuperado', z:0}, let:{n:'Alquileres que cobras', z:0}, fr:{n:'Franquicias', z:0}, tale:{n:'Tratos con vecinos', z:0}, f:{n:'Ventas de la finca', z:0}, own:{n:'Enviado a tus negocios', z:0}, ext:{n:'Portes para otros', z:0}, van:{n:'Furgonetas: conductores y gasóleo', z:1}, div:{n:'Dividendos', z:0},
  temp:{n:'Refuerzos por un día', z:1}, seed:{n:'Semillas y materiales', z:1}, feed:{n:'Pienso', z:1}, animal:{n:'Animales', z:1}, s:{n:'Género', z:1}, stock:{n:'Género', z:1}, deliv:{n:'Reparto del género', z:1}, staff:{n:'Sueldos del equipo', z:1}, mgr:{n:'Sueldo del gerente', z:1}, hr:{n:'Cursos, pagas y despidos', z:1}, rent:{n:'Alquiler del local', z:1}, empty:{n:'Alquiler de locales vacíos', z:1}, bills:{n:'Luz, agua y seguros', z:1}, ads:{n:'Publicidad', z:1}, fix:{n:'Averías y mantenimiento', z:1}, fine:{n:'Contratos sin cumplir', z:1}, misc:{n:'Imprevistos', z:1}, tax:{n:'Impuestos', z:1}, specs:{n:'Especialistas de la oficina', z:1}, int:{n:'Intereses y descubierto', z:1}, brandc:{n:'Marca y campañas', z:1}, frc:{n:'Gastos de franquicias', z:1}, talec:{n:'Tratos con vecinos', z:1},
  works:{n:'Obras y mejoras', z:2}, setup:{n:'Puesta en marcha', z:2}, office:{n:'Obras de la oficina', z:2}, prop:{n:'Locales, casas y barrios', z:2}, propin:{n:'Venta de locales', z:2}, bizin:{n:'Venta de negocios', z:2}, shares:{n:'Compra de acciones', z:2}, sharesin:{n:'Venta de acciones', z:2}, loan:{n:'Préstamos recibidos', z:2}, loanback:{n:'Préstamos devueltos', z:2}, goal:{n:'Premios por objetivos', z:2}, help:{n:'Ayuda al volver', z:2}, bust:{n:'Quiebra', z:2},
};
// Funciones de cada negocio. La clave es lo que hace en la simulación (atender, cocina, limpiar, almacen); n y s, cómo se llama; f, si es en femenino; rep, si además pide el género
const JOBS = {
  perritos:{atender:{n:'Cocinero', s:'Cocineros', d:'Cocina, cobra, repone el género y limpia.', rep:1, clean:.3}},
  lavanderia:{limpiar:{n:'Mantenimiento', s:'Mantenimiento', x:1, d:'Limpia, repone el detergente y arregla las máquinas.', rep:1}, atender:{n:'Encargos', s:'Encargos', x:1, d:'Lava y plancha por encargo, que es lo que más se paga.'}},
  cafeteria:{atender:{n:'Camarero', s:'Camareros', d:'Prepara los cafés y atiende las mesas.'}, limpiar:{n:'Ayudante', s:'Ayudantes', d:'Limpia y repone el género.', rep:1}},
  panaderia:{cocina:{n:'Panadero', s:'Panaderos', d:'Hornea cada mañana y pide la harina.', rep:1}, atender:{n:'Dependiente', s:'Dependientes', d:'Despacha y cobra en el mostrador.'}, limpiar:{n:'Ayudante', s:'Ayudantes', d:'Limpia la tienda y repone lo que falte.', rep:1}},
  peluqueria:{atender:{n:'Peluquero', s:'Peluqueros', d:'Corta y peina. Cada uno va haciendo sus propios clientes.'}, limpiar:{n:'Auxiliar', s:'Auxiliares', d:'Limpia el salón y repone los productos.', rep:1}},
  restaurante:{cocina:{n:'Cocinero', s:'Cocineros', d:'Saca los platos y pide el género de la cocina.', rep:1}, atender:{n:'Camarero', s:'Camareros', d:'Toma nota, sirve las mesas y cobra.'}, limpiar:{n:'Ayudante', s:'Ayudantes', d:'Friega, limpia la sala y repone.', rep:1}},
  ropa:{atender:{n:'Dependiente', s:'Dependientes', d:'Aconseja, cobra y lleva los probadores.'}, limpiar:{n:'Mozo de tienda', s:'Mozos de tienda', d:'Ordena, limpia y repone las prendas.', rep:1}},
  supermercado:{atender:{n:'Cajero', s:'Cajeros', d:'Cobra en las cajas. Con más, menos cola.'}, almacen:{n:'Reponedor', s:'Reponedores', d:'Llena las estanterías y pide el género. Sin nadie aquí atendéis a un 35 % menos.', rep:1}, limpiar:{n:'Limpieza', s:'Limpieza', x:1, d:'Mantiene limpia la tienda.'}},
  gimnasio:{atender:{n:'Monitor', s:'Monitores', d:'Atiende a los socios y da las clases.'}, limpiar:{n:'Mantenimiento', s:'Mantenimiento', x:1, d:'Limpia las salas y repone toallas y bebidas.', rep:1}},
  bar:{atender:{n:'Camarero', s:'Camareros', d:'Sirve las copas y cobra.'}, limpiar:{n:'Ayudante', s:'Ayudantes', d:'Recoge vasos, limpia y repone la barra.', rep:1}},
  mecanico:{atender:{n:'Mecánico', s:'Mecánicos', d:'Repara los coches. Cada uno necesita un elevador.'}, limpiar:{n:'Auxiliar', s:'Auxiliares', d:'Pide los recambios y limpia el taller.', rep:1}},
  electronica:{atender:{n:'Vendedor', s:'Vendedores', d:'Aconseja, vende y cobra.'}, limpiar:{n:'Mozo de tienda', s:'Mozos de tienda', d:'Repone los aparatos y limpia la tienda.', rep:1}},
  logistica:{atender:{n:'Mozo de almacén', s:'Mozos de almacén', d:'Prepara y carga los pedidos.'}, limpiar:{n:'Mantenimiento', s:'Mantenimiento', x:1, d:'Limpia las naves y repone el material.', rep:1}},
  hotel:{atender:{n:'Recepcionista', s:'Recepcionistas', d:'Recibe a los clientes y cobra.'}, limpiar:{n:'Limpieza de habitaciones', s:'Limpieza de habitaciones', x:1, d:'Prepara las habitaciones y repone sábanas y desayunos. Solo se vende la que está lista.', rep:1}},
  discoteca:{atender:{n:'Camarero', s:'Camareros', d:'Sirve en las barras y cobra.'}, limpiar:{n:'Ayudante', s:'Ayudantes', d:'Recoge vasos, limpia y repone las barras.', rep:1}},
};
// Puestos de cada negocio, por orden de importancia: un local tiene los primeros que le quepan, y al crecer abre el siguiente. a atiende, c cocina, l limpia y r repone
const CREW = {perritos:'aaaa', lavanderia:'lal', cafeteria:'aalaaalaalaaa', panaderia:'caalcaaclaaca', peluqueria:'aalaaaalaaala', restaurante:'caalcaaclaaca', ropa:'aalaaalaaalaa', supermercado:'aaralaaraalar', gimnasio:'alaalaalaalaa', bar:'aalaaalaaalaa', mecanico:'aalaaalaaalaa', electronica:'aalaaalaaalaa', logistica:'aalaaalaaalaa', hotel:'allallallalla', discoteca:'aaalaaaalaaal'};
const LETTER = {a:'atender', c:'cocina', l:'limpiar', r:'almacen'}, PAYK = {atender:1, cocina:1.2, limpiar:.88, almacen:.88};
// Cercanía entre negocios: el primero gana clientes si el segundo está al lado
const SYNERGY = [['cafeteria','lavanderia',.12,'Esperan la colada tomando café'],['cafeteria','peluqueria',.08,'Café antes de la cita'],['panaderia','cafeteria',.07,'Desayunos de la zona'],['peluqueria','cafeteria',.08,'Se ven desde la terraza'],['restaurante','peluqueria',.08,'Arreglados para cenar'],['lavanderia','panaderia',.08,'Aprovechan el recado'],['restaurante','panaderia',.07,'Buen pan en la mesa'],['ropa','peluqueria',.08,'Estrenan corte y ropa'],['ropa','cafeteria',.06,'Una pausa entre tiendas'],['cafeteria','ropa',.07,'Descansan de las compras'],['supermercado','lavanderia',.07,'Compran mientras lava'],['gimnasio','supermercado',.07,'Hacen la compra al salir'],['cafeteria','gimnasio',.07,'Desayunan después de entrenar'],['bar','restaurante',.1,'Una copa después de cenar'],['restaurante','bar',.06,'Cenan antes de salir'],['discoteca','bar',.12,'Empiezan la noche en el bar'],['bar','discoteca',.08,'Quedan antes de la discoteca'],['mecanico','cafeteria',.05,'Esperan el coche tomando algo'],['cafeteria','mecanico',.05,'Esperan mientras reparan su coche'],['electronica','ropa',.07,'Tarde de compras'],['hotel','restaurante',.1,'Buena cena a un paso'],['restaurante','hotel',.1,'Huéspedes que bajan a cenar'],['hotel','lavanderia',.06,'Ropa de cama siempre a punto'],['cafeteria','hotel',.08,'Huéspedes que desayunan fuera']];

// Especialidades: una por negocio. aff: público; hrs: mañana, tarde y noche; price, cap, pull: multiplicadores; q: calidad; w: peso de cada producto; whole: precio de los pedidos a otros negocios
const SPECIAL = {
  perritos:{autor:{n:'Perritos de autor', d:'Más caros y mejores. Para oficinas y turistas.', price:1.18, q:6, pull:.84, aff:{ofi:1.2,tur:1.2,est:.7}}, expres:{n:'Servicio exprés', d:'Atiendes mucho más rápido y cobras algo menos.', price:.95, cap:1.35, pull:1.12, aff:{est:1.15}}, noche:{n:'Puesto nocturno', d:'Se llena por la tarde y por la noche. Por la mañana, casi nadie.', hrs:[.6,1.1,1.5]}},
  lavanderia:{auto:{n:'Autoservicio 24 horas', d:'Más estudiantes y menos encargos. No necesita a nadie.', pull:1.3, cap:1.2, aff:{est:1.2,ofi:.85}, w:{encargo:.4}}, tinte:{n:'Tintorería', d:'Muchos más encargos, que son lo que más deja. Necesita a alguien atendiendo.', pull:.86, q:3, w:{encargo:2,lavado:.85}, aff:{ofi:1.4}}, empresas:{n:'Lavandería para hoteles', d:'Trabajo seguro de hoteles y pisos turísticos, a menor precio.', price:.9, cap:1.2, pull:1.1, aff:{tur:1.9}}},
  cafeteria:{origen:{n:'Café de especialidad', d:'Más calidad y mejores precios. Menos gente con prisa.', price:1.16, q:7, pull:.82, aff:{tur:1.3}}, llevar:{n:'Desayunos para llevar', d:'Mañanas a tope y muy rápidas. Las tardes se quedan flojas.', hrs:[1.4,.85,.6], cap:1.25, aff:{ofi:1.2,est:1.12}}, merienda:{n:'Salón de meriendas', d:'Tartas y familias por la tarde.', hrs:[.75,1.3,1.3], w:{tarta:1.35,cafe:.9}, aff:{fam:1.25,ofi:.85}}},
  panaderia:{artesana:{n:'Panadería artesana', d:'Pan de calidad, más caro. Se hornea más despacio.', price:1.18, q:8, pull:.86, cap:.92, aff:{tur:1.25,ofi:1.1,fam:.92}}, pastel:{n:'Pastelería', d:'Vives de tartas y bollería. A las familias les encanta.', w:{tarta:1.2,bollo:1.25,pan:.6}, aff:{fam:1.2}}, obrador:{n:'Obrador para hostelería', d:'Los pedidos a otros negocios se pagan al 85 % en vez de al 65 %. Menos mostrador.', whole:.9, pull:.92, cap:1.1}},
  peluqueria:{barberia:{n:'Barbería', d:'Cortes rápidos para oficinas y estudiantes.', price:.97, cap:1.25, w:{corte:1.2,color:.6}, aff:{ofi:1.4,est:1.5,fam:.8}}, color:{n:'Estudio de color', d:'Color y tratamientos. Cada cita vale más, y se tarda más.', w:{color:1.35,trata:1.3,corte:.75}, q:4, pull:.94, aff:{tur:1.25}}, familiar:{n:'Peluquería familiar', d:'Todas las edades, con más clientes fijos y precio contenido.', price:.95, pull:1.12, aff:{fam:1.25,ofi:.85}}},
  restaurante:{brasas:{n:'Asador', d:'Carnes y vino. Cada mesa gasta más.', w:{carne:1.9,vino:1.25,pescado:.4}, q:3, pull:.96, aff:{fam:1.22}}, marisco:{n:'Marisquería', d:'Pescado del día para turistas. El género es caro y se estropea.', w:{pescado:1.8,vino:1.2,carne:.4}, price:1.04, pull:.92, aff:{tur:1.35,fam:.85,ofi:.9}}, menu:{n:'Menú del día', d:'Comidas a tope y muy rápidas. Las cenas bajan.', hrs:[1.25,1.35,.6], cap:1.25, w:{menu:1.4}, price:.97, aff:{ofi:1.3,est:1.7}}},
  ropa:{joven:{n:'Moda joven', d:'Mucha gente y precios contenidos. Lo de temporada se vende antes.', price:.92, pull:1.2, w:{temp:1.25}, aff:{est:1.5,alto:.6}}, firma:{n:'Ropa de firma', d:'Pocos clientes que gastan mucho. Pide mucha calidad.', price:1.3, pull:.72, q:5, w:{traje:1.6}, aff:{alto:1.4,tur:1.25,fam:.75}}, trabajo:{n:'Ropa laboral', d:'Básicos que nunca pasan de moda, para talleres y oficinas.', w:{basico:1.6,temp:.4}, aff:{obr:2,ofi:1.15}}},
  supermercado:{barrio:{n:'De proximidad', d:'Compras pequeñas a todas horas. Se atiende muy rápido.', price:1.05, cap:1.2, aff:{est:1.3,ofi:1.3,fam:.9}}, familiar:{n:'Compra grande', d:'Carros llenos los días tranquilos: cada cliente se lleva más.', w:{despensa:1.35,hogar:1.6}, cap:.88, aff:{fam:1.15}}, fresco:{n:'Mercado de frescos', d:'Fruta, carne y pescado. Más margen, pero se estropea antes.', q:6, w:{fresco:1.9,listo:1.6,despensa:.8}, aff:{alto:1.3}}},
  gimnasio:{pesas:{n:'Sala de fuerza', d:'Socios fieles que vienen a diario y se dan menos de baja.', aff:{obr:1.4,est:1.2}, stay:.75}, clases:{n:'Estudio de clases', d:'Yoga, baile y grupos. Más caro y con menos máquinas.', price:1.15, q:6, cap:.9, aff:{fam:1.4,alto:1.15}}, rapido:{n:'Entrena en 30 minutos', d:'Entran y salen rápido: caben muchos más.', price:.93, cap:1.35, aff:{ofi:1.35}}},
  bar:{cocteles:{n:'Coctelería', d:'Menos gente que gasta más. Necesita calidad.', price:1.14, q:6, pull:.84, w:{coctel:2,copa:1.2,cana:.7}, aff:{alto:1.6,tur:1.15}}, tapeo:{n:'Bar de tapas', d:'La tarde y la cena temprana se llenan. La noche afloja.', hrs:[1,1.5,.82], w:{tapa:1.9}, aff:{fam:1.6,obr:1.2}}, directo:{n:'Música en directo', d:'Mucha más gente por la noche, y más quejas de los vecinos.', hrs:[1,.8,1.25], loud:1.5, aff:{est:1.15,tur:1.1}}},
  mecanico:{rapido:{n:'Mecánica rápida', d:'Revisiones y ruedas en un rato. Caben más coches, y dejan menos.', cap:1.3, pull:1.15, w:{revision:1.3,rueda:1.4,averia:.6}}, flotas:{n:'Taller de flotas', d:'Empresas y repartidores. Trabajo constante, algo más barato.', price:.94, pull:1.2, aff:{obr:1.4,ofi:1.2,fam:.85}}, clasicos:{n:'Coches clásicos', d:'Pocos clientes con dinero, y trabajos largos y caros.', price:1.22, q:7, pull:.7, w:{chapa:2.2}, aff:{alto:1.9,tur:1.3}}},
  electronica:{movil:{n:'Solo telefonía', d:'Móviles y accesorios, con venta rápida.', cap:1.2, w:{movil:1.25,acces:1.4,compu:.3}, aff:{est:1.2}}, taller:{n:'Reparaciones', d:'Arreglar deja mucho más que vender. Necesita servicio técnico.', q:4, pull:.9, w:{repara:3,movil:.8}, aff:{fam:1.15}}, juego:{n:'Videojuegos y ocio', d:'Estudiantes que vuelven cada poco. Portátiles potentes.', w:{compu:1.5,acces:1.3,movil:.7}, aff:{est:1.5,alto:.8}}},
  logistica:{urgente:{n:'Paquetería urgente', d:'Más envíos con prisa, que se pagan mejor.', w:{urgente:1.8,bulto:.85}, cap:.95}, frio:{n:'Almacén de frío', d:'Alimentos y farmacia. Necesita la cámara, y paga bien.', w:{frio:2.6,bulto:.8}, q:4, pull:.94}, volumen:{n:'Gran volumen', d:'Palés y más palés, a menor precio.', price:.9, cap:1.3, pull:1.2}},
  hotel:{negocios:{n:'Hotel de negocios', d:'Oficinas que pagan bien y no miran la estación.', price:1.05, aff:{ofi:1.9,tur:.8}, calm:.35}, encanto:{n:'Hotel con encanto', d:'Pocos huéspedes, y muy satisfechos.', price:1.2, q:7, pull:.82, aff:{tur:1.15,alto:1.5}}, albergue:{n:'Albergue', d:'Literas: caben muchos más, a precio de estudiante.', price:.62, cap:1.55, pull:1.7, aff:{est:3}}},
  discoteca:{electro:{n:'Sala de electrónica', d:'Los dos días fuertes revientan. El resto, más flojo.', peak:1.2, w:{copa:1.1}, aff:{est:1.2,tur:1.15}}, baile:{n:'Salón de baile', d:'Público de toda la semana y menos ruido.', peak:.75, slow:1.7, loud:.6, aff:{fam:3,obr:1.2,est:.75}}, exclusiva:{n:'Club exclusivo', d:'Menos gente y mesas reservadas.', price:1.2, q:6, pull:.74, w:{vip:2.2}, aff:{alto:2}}},
};
// Contratos: quién los pide y de qué. u: cuánto trabajo da cada unidad frente a un cliente normal
const JOBS_LVL = 12, CLIENTS = {
  perritos:[['Festival de verano','clasico'],['Fiestas del colegio','clasico'],['Partido del domingo','refresco']],
  lavanderia:[['Hotel Miramar','lavado'],['Gimnasio Hércules','lavado'],['Clínica del Norte','secado']],
  cafeteria:[['Oficinas Torre Sur','cafe'],['Rodaje de una serie','bocata'],['Escuela de idiomas','tostada']],
  panaderia:[['Comedor del colegio','pan'],['Hotel Miramar','bollo'],['Residencia Los Pinos','pan'],['Salón de bodas','tarta']],
  peluqueria:[['Agencia de bodas','corte'],['Teatro Principal','corte'],['Revista de moda','color']],
  ropa:[['Uniformes del colegio','basico'],['Hotel Miramar','basico'],['Equipo de fútbol local','compl']], supermercado:[['Comedor social','despensa'],['Barco de pesca','despensa'],['Fiestas del pueblo','bebida']], gimnasio:[], bar:[['Fiesta de empresa','copa'],['Despedida de soltera','cana'],['Cumpleaños del barrio','cana']], mecanico:[['Flota de taxis','revision'],['Autoescuela Norte','rueda'],['Reparto Veloz','revision']], electronica:[['Colegio San Blas','acces'],['Oficinas Torre Sur','movil']], logistica:[['Tienda por internet','bulto'],['Editorial Faro','bulto'],['Farmacias del Norte','urgente']], hotel:[], discoteca:[],
  restaurante:[['Congreso médico','menu'],['Empresa Lumbre','menu'],['Cenas de gala','carne']],
};
// Marca y franquicias
const BRAND_COL = ['#d63d2e','#17606b','#7a4fb0','#c98a00','#23744a','#c23a86','#1f2c44'], CITIES = ['Valdemar','Puerto Lirio','Santa Olalla','Monteclaro','Ribera Alta','Las Dunas','Castroviejo','Villa Azahar','Peñafría','Torreluz','Aguasclaras','Montesol'];
// Cadenas rivales. stars: su valoración media; cheap: compiten por precio
const RIVAL_LVL = 19, RIVALS = {
  colmena:{n:'La Colmena', types:['cafeteria','panaderia'], stars:3.5, cheap:1, col:'#e8a400', d:'Compiten por precio: cuanto más caro seas, más lo notarás.'},
  marea:{n:'Grupo Marea', types:['restaurante','cafeteria'], stars:4, col:'#0d6f9c', d:'Cuidan la calidad. Para ganarles necesitas más de cuatro estrellas.'},
  listo:{n:'Limpio y Listo', types:['lavanderia','peluqueria'], stars:3.6, cheap:1, col:'#7a4fb0', d:'Compiten por precio y por rapidez.'},
};

// Locales. x,z esquina en la maqueta; f fachada (S o E); flow gente por hora; base precio por tamaño y zona; exp ampliación posible
const EXP = {terraza:['Terraza','Más clientes a la vez con buen tiempo'], planta:['Otra planta','Más sitio y más equipo'], anexo:['Anexo trasero','Más sitio y más equipo']};
const LOTS = [
  ['u1','Calle Letras 2','uni','S',0,0,0,'S',95,'terraza'],['u2','Calle Letras 6','uni','M',0,0,5.5,'S',110,null],['u3','Rector 9','uni','S',0,0,1,'E',70,'planta'],
  ['c1','Mayor 1','centro','M',1,0,0,'S',165,'planta'],['c2','Mayor 5','centro','S',1,0,7.5,'S',150,null],['c3','Sastres 3','centro','S',1,0,1.5,'E',105,'anexo'],
  ['o1','Avenida del Banco 10','ofi','L',2,0,0,'S',150,'planta'],['o3','Avenida del Banco 14','ofi','S',2,0,8.2,'S',155,null],['o2','Notarios 2','ofi','M',2,0,-.2,'E',120,'terraza'],
  ['b1','Olmo 4','barrio','S',0,1,0,'S',62,'anexo'],['h1','Olmo 6','barrio','H',0,1,4.4,'S',62,null],['h2','Olmo 8','barrio','H',0,1,8.4,'S',62,null],['b3','Mercado 11','barrio','M',0,1,.2,'E',90,'terraza'],
  ['c4','Plaza Vieja 7','centro','M',2,1,0,'S',140,'terraza'],['c5','Plaza Vieja 9','centro','S',2,1,7.5,'S',120,'planta'],['c6','Notarios 8','centro','M',2,1,.2,'E',110,null],
  ['b4','Fábrica 1','barrio','L',0,2,0,'S',68,'planta'],['h3','Fábrica 5','barrio','H',0,2,8.4,'S',68,null],['b5','Mercado 20','barrio','S',0,2,1,'E',78,null],
  ['p1','Paseo del Mar 3','paseo','M',1,2,0,'S',150,'terraza'],['p2','Paseo del Mar 7','paseo','S',1,2,7.5,'S',145,'terraza'],['p3','Ancla 2','paseo','S',1,2,1.5,'E',90,null],
  ['p4','Paseo del Mar 12','paseo','L',2,2,0,'S',160,'terraza'],['h4','Paseo del Mar 16','paseo','H',2,2,8.4,'S',160,null],['p5','Faro 5','paseo','M',2,2,.2,'E',85,'anexo'],
  ['e1','Gran Vía 2','ensanche','M',-1,0,0,'S',138,'planta'],['e2','Gran Vía 8','ensanche','S',-1,0,7.5,'S',132,null],['e3','Tilos 3','ensanche','M',-1,0,.2,'E',112,'terraza'],
  ['e4','Gran Vía 15','ensanche','L',-1,1,0,'S',134,'planta'],['h8','Gran Vía 21','ensanche','H',-1,1,8.4,'S',110,null],['e5','Tilos 9','ensanche','S',-1,1,1.5,'E',108,'anexo'],
  ['e6','Rompeolas 1','ensanche','M',-1,2,0,'S',142,'terraza'],['e7','Rompeolas 7','ensanche','S',-1,2,7.5,'S',138,'terraza'],['e8','Tilos 14','ensanche','M',-1,2,.2,'E',104,'planta'],
  ['n1','Circunvalación 1','norte','L',-1,-1,0,'S',136,'anexo'],['n2','Circunvalación 9','norte','S',-1,-1,8.2,'S',128,null],['n3','Naves 4','norte','M',-1,-1,.2,'E',112,'planta'],
  ['n4','Circunvalación 15','norte','L',-2,-1,0,'S',140,'planta'],['h9','Circunvalación 23','norte','H',-2,-1,8.4,'S',112,null],['n5','Naves 12','norte','M',-2,-1,.2,'E',108,'anexo'],
  ['f1','Forja 2','fragua','L',0,-1,0,'S',118,'planta'],['f2','Forja 8','fragua','S',0,-1,8.2,'S',113,null],['f3','Tornos 5','fragua','M',0,-1,.2,'E',106,'anexo'],
  ['f4','Forja 14','fragua','L',1,-1,0,'S',130,'anexo'],['h5','Forja 20','fragua','H',1,-1,8.4,'S',108,null],['f5','Talleres 1','fragua','M',1,-1,.2,'E',110,'planta'],
  ['a1','Mirador 3','altos','M',2,-1,0,'S',155,'terraza'],['a2','Mirador 9','altos','S',2,-1,7.5,'S',150,null],['a3','Cedros 2','altos','S',2,-1,1.5,'E',122,'anexo'],
  ['a4','Mirador 15','altos','L',3,-1,0,'S',160,'terraza'],['h6','Mirador 21','altos','H',3,-1,8.4,'S',152,null],['a5','Magnolias 4','altos','M',3,-1,.2,'E',124,'planta'],
  ['a6','Cedros 11','altos','M',3,0,0,'S',142,'anexo'],['h7','Cedros 17','altos','H',3,0,8.4,'S',140,null],
  ['m1','Redes 4','muelle','M',3,1,0,'S',124,'terraza'],['m2','Redes 10','muelle','S',3,1,7.5,'S',120,null],['m3','Almirante 3','muelle','M',3,1,.2,'E',98,'planta'],
  ['m4','Muelle Viejo 1','muelle','L',3,2,0,'S',152,'terraza'],['m5','Muelle Viejo 9','muelle','S',3,2,8.2,'S',148,'terraza'],['m6','Almirante 9','muelle','S',3,2,1,'E',105,'anexo'],
].map(([id,n,zone,size,c,r,o,f,flow,exp]) => {
  const [w,d] = {S:[4,4], M:[6,5], L:[8,5.5], H:[3.4,3.6]}[size], bx = c*16, bz = r*16;
  return {id, n, zone, area:AREAS[zone]?zone:null, size, f, flow, exp, w, d, x: f==='S' ? bx+o+w/2 : bx+12-d/2, z: f==='S' ? bz+12-d/2 : bz+o+w/2, home: size==='H'};
});
const LOT = Object.fromEntries(LOTS.map(l => [l.id, l]));
// Cómo está el barrio al empezar: negocio de otra persona, en ruina o libre
const START = {e1:['ropa',3.5], e4:'ruin', e6:['cafeteria',3.6], e8:['lavanderia',3.2], n1:['supermercado',3.3], n4:'ruin', n5:['gimnasio',3.1], u2:['cafeteria',3.1], c1:['cafeteria',4.1], c3:['peluqueria',3.4], o2:['restaurante',3.7], b3:['panaderia',3.2], c4:['restaurante',2.8], p1:['restaurante',4], b5:['lavanderia',2.5], p3:['panaderia',3.8], c6:['peluqueria',4.2], p5:['lavanderia',3.3], o1:'ruin', p4:'ruin', u3:'ruin', f3:['cafeteria',3.2], f4:'ruin', a2:['peluqueria',4.1], a4:['restaurante',4.2], a6:['panaderia',3.7], m1:'ruin', m3:'ruin', m4:['restaurante',3.1], m6:['lavanderia',2.8]};
const SPOTS = [
  {id:'plaza', n:'Plaza Mayor', zone:'centro', flow:105, x:22, z:28.1, a:0}, {id:'campus', n:'Puerta del campus', zone:'uni', flow:100, x:5, z:12.9, a:0}, {id:'banco', n:'Torre de oficinas', zone:'ofi', flow:105, x:40, z:12.9, a:0},
  {id:'parque', n:'Colegio del barrio', zone:'barrio', flow:92, x:12.9, z:26.3, a:1}, {id:'playa', n:'Paseo del Mar', zone:'paseo', flow:105, x:27, z:46, a:0},
  {id:'avenida', n:'Gran Vía del Ensanche', zone:'ensanche', flow:104, x:-11, z:12.9, a:0}, {id:'naves', n:'Aparcamiento del Parque Norte', zone:'norte', flow:110, x:-11, z:-3.1, a:0},
  {id:'forja', n:'Puerta de los talleres', zone:'fragua', flow:104, x:12.9, z:-4.6, a:1}, {id:'cedros', n:'Mirador de Los Altos', zone:'altos', flow:104, x:56, z:-3.1, a:0}, {id:'dique', n:'Dique del Muelle', zone:'muelle', flow:112, x:55, z:46, a:0},
];
const SPOT = Object.fromEntries(SPOTS.map(s => [s.id, s]));

const ADS = {
  apertura:{n:'Fiesta de inauguración', lvl:1, days:1, k:.25, c:70, party:.16, d:'Solo en los primeros días. Un montón de vecinos te conocen de golpe.'},
  octavillas:{n:'Octavillas', lvl:1, days:1, k:.3, c:45, d:'Reparto en la zona durante un día.'},
  redes:{n:'Redes sociales', lvl:2, days:3, k:.35, c:170, young:1, d:'Tres días. Funciona mejor con estudiantes y turistas.'},
  radio:{n:'Radio local', lvl:6, days:4, k:.2, c:600, all:1, d:'Cuatro días para todos tus negocios a la vez.'},
  creador:{n:'Creador de contenido', lvl:8, days:3, k:.6, c:480, risk:1, echo:.14, d:'Tres días a lo grande, y después sigue viniendo un 14 % más de gente durante 12 días. Si tu valoración no llega a 3,5, te perjudica.'},
};
// Campañas de la marca: llegan a la vez a todos los negocios que la llevan. k: gente de más con fama 40; el precio es base más una parte (rate) de lo que venden esos negocios en un día, por cada día; fame: lo que sube la fama al día
const BRAND_ADS = {
  carteles:{n:'Carteles y octavillas', lvl:1, days:3, k:.12, base:45, rate:.012, fame:2.5, d:'Tres días por todas las calles donde tienes negocios.'},
  autobuses:{n:'Anuncio en los autobuses', lvl:13, days:5, k:.18, base:300, rate:.017, fame:3.5, d:'Cinco días dando vueltas por la ciudad.'},
  tele:{n:'Anuncio en la tele local', lvl:18, days:4, k:.3, base:1000, rate:.03, fame:5, d:'Cuatro días a lo grande. La ciudad entera te ve.'},
};
const PERKS = {
  regateo:['Regateo','Comprar y alquilar locales te cuesta un 4 % menos'], manos:['Manos rápidas','Limpias, reparas y atiendes un 20 % más rápido'], olfato:['Buen ojo','Los candidatos que se presentan son mejores'],
  prov:['Trato con proveedores','El género te cuesta un 3 % menos'], fama:['Buena fama','Entra un 4 % más de gente en todos tus negocios'], obra:['Jefe de obra','Las obras tardan un 8 % menos'],
  equipo:['Buen jefe','Tu equipo trabaja más contento'], noche:['Todo atado','Tus negocios siguen 30 minutos más con el juego cerrado'], orden:['Orden','Los locales se ensucian un 10 % más despacio'],
};
const PERKMAX = 5;

const investCap = l => l ? 4000*l*(l+1)/2 : 0;
// Oficina: salas. c coste base, s segundos base
const ROOMS = {
  despacho:{n:'Despacho', c:1800, s:60, max:10, d:'Es el corazón de la oficina. Las demás salas no pueden superarlo.', e:l => `Todo tu negocio atrae un ${l*2} % más de gente`},
  reuniones:{n:'Sala de reuniones', c:1500, s:80, max:5, d:'Cada nivel hace sitio para un especialista más.', e:l => l===1 ? '1 especialista' : `${l} especialistas`},
  control:{n:'Sala de control', c:1200, s:70, max:10, d:'Tus negocios siguen más tiempo y rinden más con el juego cerrado.', e:l => `+${l} h con el juego cerrado, y tus negocios rinden al ${50+l*3} %`},
  compras:{n:'Central de compras', c:1700, s:90, max:10, d:'Compras el género de todos los negocios a la vez.', e:l => `Género un ${l*2} % más barato`},
  escuela:{n:'Escuela', c:1600, s:90, max:10, d:'Formación más barata y mejores candidatos.', e:l => `Cursos un ${l*6} % más baratos y rápidos`},
  marca:{n:'Departamento de marca', lvl:14, c:5000, s:240, max:8, d:'Concedes franquicias en otras ciudades, y tu marca se hace famosa antes.', e:l => `Hasta ${l*2} franquicias, y la fama de tu marca sube un ${l*8} % más deprisa`},
  inversion:{n:'Sala de inversiones', c:1400, s:60, max:8, d:'Abre la bolsa: más empresas, más dinero invertido y menos comisión.', e:l => `${Math.min(6, 2+l)} empresas, hasta ${String(investCap(l)).replace(/\B(?=(\d{3})+$)/g,'.')} €`},
};
const SPECS = {
  abogado:{n:'Abogado', d:'Compras locales más baratos y te aceptan mejor las ofertas.', e:s => `Locales un ${s*3} % más baratos, contraofertas +${s*6} %`},
  fiscal:{n:'Fiscalista', d:'Pagas menos impuestos cada semana.', e:s => `Impuestos: del 20 % al ${(20-s*2.4).toFixed(1).replace('.',',').replace(',0','')} %`},
  compras:{n:'Jefe de compras', d:'Mejores precios de proveedores y menos género estropeado.', e:s => `Género un ${(s*2.5).toString().replace('.',',')} % más barato`},
  personal:{n:'Director de personal', d:'Baja lo que pagas en sueldos en todos tus negocios y en la finca. Además, mejores candidatos y un equipo más contento.', e:s => `Sueldos un ${s*4} % más baratos, candidatos mejores, ánimo +${s*4}`},
  analista:{n:'Analista', d:'Descubre los problemas ocultos antes de comprar y afina los rumores de bolsa.', e:s => `Ve los problemas ocultos, rumores fiables al ${60+s*7} %`},
};
const FIRMS = [
  {id:'HAR', n:'Harinas del Sur', sec:'Alimentación', p:24, vol:.008, div:.012, d:'Tranquila, reparte buenos dividendos'},
  {id:'LUM', n:'Lumbre Energía', sec:'Energía', p:41, vol:.011, div:.009, d:'Estable, sensible a las noticias'},
  {id:'TEJ', n:'Tejares y Obras', sec:'Construcción', p:17, vol:.017, div:.006, d:'Va a rachas'},
  {id:'NAV', n:'Naviera Levante', sec:'Transporte', p:63, vol:.015, div:.007, d:'Gana cuando hay turismo'},
  {id:'PIX', n:'Píxel Norte', sec:'Tecnología', p:88, vol:.026, div:0, d:'Sube y baja mucho, sin dividendos'},
  {id:'BIO', n:'Biomarea', sec:'Farmacia', p:9, vol:.036, div:0, d:'Todo o nada: puede doblarse o hundirse'},
];
const NEWS = [['ha firmado un gran contrato',1],['prepara un producto nuevo',1],['podría recibir una oferta de compra',1],['aumenta sus ventas más de lo previsto',1],['tiene problemas con un proveedor',-1],['retrasa su proyecto estrella',-1],['pierde a un cliente importante',-1],['afronta una multa',-1]];
const NAMES = ['Lucía','Mateo','Carmen','Hugo','Sofía','Diego','Alba','Iker','Noa','Pablo','Marta','Leo','Inés','Rubén','Vera','Samir','Olga','Nico','Aitana','Bruno','Yasmin','Teo','Elena','Marcos','Rocío','Dani','Fátima','Álex','Julia','Omar','Candela','Víctor','Nerea','Gael','Paula','Andrés','Irene','Joel','Clara','Lola'];
const TRAITS = {normal:null, rapido:'Muy rápido', amable:'Cae bien a la gente', ambicioso:'Aprende antes, pero pide aumentos', fiel:'No se va fácilmente', manitas:'Evita averías', dormilon:'Flojea por la mañana'};
// Experiencia. Cada día cerrado da hasta 100 puntos por lo bien que se ha llevado (y más si hay varios negocios): vender mucho cuenta poco
const LEVELS = [0,0,150,400,800,1250,1750,2350,3050,3850,4750,5800,7000,8350,9900];
const xpFor = l => l < LEVELS.length ? LEVELS[l] : Math.round(LEVELS[LEVELS.length-1]*Math.pow(1.17, l-LEVELS.length+1));
// Nivel en que llega cada cosa: una novedad importante cada vez.
const LV = {locales:2, cafeteria:3, gerente:4, oficina:5, marca:5, especialidad:6, panaderia:7, casas:8, granja:9, vacas:9, peluqueria:10, ropa:11, contratos:12, restaurante:13, supermercado:14, barrios:15, franquicia:16, gimnasio:17, rivales:19, bar:21, mecanico:23, electronica:24, logistica:25, hotel:26, discoteca:27, radio:6, creador:8};
const UNLOCKS = {2:['locales','Alquilar y comprar locales, y tu primera lavandería'],3:['cafeteria','Cafetería'],4:['gerente','Gerentes'],5:['oficina','La oficina, con tu marca, sus especialistas y la bolsa'],6:['especialidad','Especializar tus negocios'],7:['panaderia','Panadería'],8:['casas','Casas para alquilar'],9:['granja','Una finca en el campo, con cultivos y animales'],10:['peluqueria','Peluquería'],11:['ropa','Tienda de ropa'],12:['contratos','Contratos con plazo'],13:['restaurante','Restaurante'],14:['supermercado','Supermercado'],15:['barrios','Tu primer barrio nuevo'],16:['franquicia','Franquicias en otras ciudades'],17:['gimnasio','Gimnasio'],18:['','Un segundo barrio nuevo'],19:['rivales','Llegan las cadenas rivales'],20:['','Un tercer barrio nuevo'],21:['bar','Bar de copas'],22:['','El cuarto barrio nuevo'],23:['mecanico','Taller mecánico'],24:['electronica','Tienda de electrónica'],25:['logistica','Almacén logístico'],26:['hotel','Hotel'],27:['discoteca','Discoteca']};
// Estaciones: una por semana de juego. fresh: lo que apetece la ropa de temporada según el día
const SEASONS = ['primavera','verano','otoño','invierno'], SEASON_D = 7, FRESH = [1.15,1.12,1.06,1,.95,.88,.8];
// Locales libres que hay que reformar antes de abrir. Los demás solo necesitan la puesta en marcha
const WORN = ['b4','c5','p2','f1','f5','a3','m2'];
// Nombres que se proponen al abrir. Se pueden cambiar
const SHOPS = {
  perritos:['El Perrito Feliz','Salchipapa','Don Perrito','La Mostaza'], lavanderia:['La Espuma','Burbujas','Ropa Limpia','El Tambor','Blanco Nube','Vuelta y Vuelta'],
  cafeteria:['Café Lucero','La Tacita','El Buen Café','Café Central','Dos Azucarillos','La Media Mañana'], panaderia:['La Espiga','Pan de Hoy','El Horno Viejo','Miga y Corteza','La Tahona','Harina Fina'],
  peluqueria:['Tijeras','Rizos','El Peine de Oro','Corte y Color','Salón Aurora','Flequillo'], ropa:['Hilo y Aguja','La Percha','Trapos','Armario Nuevo','Costura Fina','Puntada'], supermercado:['La Despensa','El Carrito','Súper Olmo','Compra Buena','La Cesta','Mercasol'], gimnasio:['Hierro','Sala 5','Pulso','El Ring','En Forma','Músculo'], bar:['La Última','El Trébol','Luna Baja','Bar Nogal','La Barra','Medianoche'], mecanico:['Motor 7','Taller Rueda','La Bujía','Hermanos Llave','El Elevador','A Punto'], electronica:['Voltio','Píxel','Enchufe','Conecta','La Pantalla','Chispa'], logistica:['Nave Uno','Palé y Punto','El Muelle','Envía Ya','La Estantería','Todo en Caja'], hotel:['Hotel Mirador','Hotel Olmo','La Almohada','Hotel Faro','Gran Nogal','Hotel Brisa'], discoteca:['Eclipse','Neón','La Pista','Sala Cometa','Vértigo','Prisma'], restaurante:['Casa Manuela','El Mantel','La Cuchara','Mesa Doce','El Fogón','La Buena Mesa'],
};
// Dos formas de empezar. Las partidas antiguas («puesto») siguen con su puesto de perritos y sus desbloqueos; las nuevas («granja»), con la finca heredada y un foodtruck.
// dress() deja las tablas de arriba como le toca a cada partida: hay que llamarla siempre que cambie la partida en curso
// Empresa de furgonetas. c: comprarla, con 2. van: cada una más. trips: viajes que hace al día cada furgoneta. ext: lo que paga otro por un porte
const FLEET = {c:11500, n:2, van:6800, max:8, trips:8, driver:66, keep:12, fuel:4, ext:21, off:.05, fix:150, back:.55};
const TRUCK = {c:1250, lic:150, down:400, pay:92, days:12, spot:'plaza'};
const STARTS = {
  puesto:{LV:{...LV, transporte:10}, AREA:[15,18,20,22], XP:[...LEVELS,11583,13552,15856,18551,21705,25200,28500,31800,35200,38700,42300,46000,49800], UNLOCKS:{...UNLOCKS, 10:['peluqueria','Peluquería, y tu propia empresa de furgonetas']}, CARDS:{2:['locales','lavanderia'], 3:['cafeteria'], 4:['gerente'], 5:['oficina'], 6:['especialidad'], 7:['panaderia'], 8:['casas'], 9:['granja'], 10:['peluqueria','transporte'], 11:['ropa'], 12:['contratos'], 13:['restaurante'], 14:['supermercado'], 15:['barrios'], 16:['franquicia'], 17:['gimnasio'], 19:['rivales'], 21:['bar'], 23:['mecanico'], 24:['electronica'], 25:['logistica'], 26:['hotel'], 27:['discoteca']},
    type:TYPES.perritos, look:LOOK.perritos, special:SPECIAL.perritos, shops:SHOPS.perritos, uses:{salchicha:[['salchicha',1]], patata:[['patata',.5]]}},
  granja:{LV:{granja:1, gente:2, maquinas:3, taller:4, capataz:5, perritos:6, vacas:6, locales:7, lavanderia:7, cafeteria:8, gerente:9, oficina:10, marca:10, especialidad:11, panaderia:12, casas:13, transporte:14, peluqueria:15, bar:16, contratos:17, ropa:18, mecanico:19, restaurante:20, barrios:21, supermercado:22, electronica:23, logistica:25, franquicia:26, gimnasio:28, rivales:29, hotel:31, discoteca:32, redes:7, radio:11, creador:13}, AREA:[21,24,27,30],
    XP:[0,0,70,150,215,320,352,470,800,1650,2450,3450,4700,6100,7650,9300,11100,13100,15400,18000,20700,23500,26300,29200,32100,35100,38100,41200,44300,47500,50700,54000,57300],
    UNLOCKS:{2:['jornalero','Gente para la venta, las tierras y los animales, y más tierra'],3:['tractor','Tractor y riego por goteo'],4:['cesta','Cerdos y obradores: tus propios embutidos y conservas'],5:['equipo','Tomasa, la capataz que organiza la finca'],6:['perritos','Un foodtruck para vender en la ciudad lo que da tu granja, y vacas para el prado'],7:['locales','Alquilar y comprar locales, y tu primera lavandería'],8:['cafeteria','Cafetería'],9:['gerente','Gerentes'],10:['oficina','La oficina, con tu marca, sus especialistas y la bolsa'],11:['especialidad','Especializar tus negocios'],12:['panaderia','Panadería'],13:['casas','Casas para alquilar'],14:['transporte','Tu propia empresa de furgonetas'],15:['peluqueria','Peluquería'],16:['bar','Bar de copas'],17:['contratos','Contratos con plazo'],18:['ropa','Tienda de ropa'],19:['mecanico','Taller mecánico'],20:['restaurante','Restaurante'],21:['barrios','Tu primer barrio nuevo'],22:['supermercado','Supermercado'],23:['electronica','Tienda de electrónica'],24:['','Un segundo barrio nuevo'],25:['logistica','Almacén logístico'],26:['franquicia','Franquicias en otras ciudades'],27:['','Un tercer barrio nuevo'],28:['gimnasio','Gimnasio'],29:['rivales','Llegan las cadenas rivales'],30:['','El cuarto barrio nuevo'],31:['hotel','Hotel'],32:['discoteca','Discoteca']},
    CARDS:{2:['jornaleros'], 3:['maquinas'], 4:['obradores'], 5:['capataz'], 6:['foodtruck'], 7:['locales','lavanderia'], 8:['cafeteria'], 9:['gerente'], 10:['oficina'], 11:['especialidad'], 12:['panaderia'], 13:['casas'], 14:['transporte'], 15:['peluqueria'], 16:['bar'], 17:['contratos'], 18:['ropa'], 19:['mecanico'], 20:['restaurante'], 21:['barrios'], 22:['supermercado'], 23:['electronica'], 25:['logistica'], 26:['franquicia'], 28:['gimnasio'], 29:['rivales'], 31:['hotel'], 32:['discoteca']},
    type:{n:'Foodtruck', s:'Foodtruck', lvl:6, col:'#e0672b', tier:0, setup:900, secs:15, pull:.115, rate:3.7, dirt:1.1, store:170, pay:.8, fam:'comida',
      d:'Cocinas en la calle lo que da tu finca. No paga local y se mueve: el reto es estar donde hay gente a cada hora.',
      aff:TYPES.perritos.aff, hours:TYPES.perritos.hours,
      items:{huevo:{n:'Huevos y pan', c:1.15, rot:.05}, bebida:{n:'Refrescos', c:.5, rot:0}, verde:{n:'Verdura fresca', c:1.05, rot:.14}, patata:{n:'Patatas', c:.6, rot:.04}, salchicha:{n:'Pan y salchicha', c:.95, rot:.1}},
      products:{clasico:{n:'Bocadillo de tortilla', p:4, w:1, k:1, use:{huevo:1}, main:1}, ensalada:{n:'Ensalada de la huerta', p:4.6, w:.26, k:.3, use:{verde:1}}, refresco:{n:'Refresco', p:2, w:.5, k:0, use:{bebida:1}}, patatas:{n:'Patatas fritas', p:3, w:.45, k:.25, use:{patata:1}, need:['cap',1]}, especial:{n:'Perrito de la casa', p:4.8, w:.35, k:.35, use:{salchicha:1}, need:['cal',1]}},
      up:{cap:['Cocina','Trabajáis más rápido'], cal:['Recetas','Sube la calidad'], alm:['Nevera','Cabe más y se estropea menos'], amb:['Furgón','Atrae más gente y se ensucia menos']}},
    look:{cap:['Una freidora','Una plancha más grande','Una segunda ventana para recoger','Una chimenea con humo','Un remolque cocina enganchado'], cal:['Botes de salsas','Una pizarra con la carta','Cestas con huevos y verduras','Una placa dorada','Un huevo frito gigante en el techo'], alm:['Una nevera portátil','Otra nevera encima','Cajas de verduras','Una nevera con cristal','Un depósito en el techo'], amb:['Macetas','Banderines','Una mesa alta para clientes','Bombillas en el toldo','Un toldo más grande y rayas nuevas']},
    special:{autor:{n:'Cocina de la huerta', d:'Más caro y mejor. Para oficinas y turistas.', price:1.18, q:6, pull:.84, aff:{ofi:1.2,tur:1.2,est:.7}}, expres:{...SPECIAL.perritos.expres}, noche:{...SPECIAL.perritos.noche, n:'Ruta nocturna'}},
    shops:['La Tortillera','El Huerto Rodante','Finca Móvil','La Furgo de la Abuela'],
    uses:{huevo:[['huevos',.2]], verde:[['brote',.18],['verdura',.35],['tomate',.3]], patata:[['patata',.5]], salchicha:[['salchicha',1]]}},
};
function dress(S) {
  const D = STARTS[S.start==='granja'?'granja':'puesto'], put = (o,n) => { for (const k in o) if (!(k in n)) delete o[k]; Object.assign(o,n); };
  put(LV,D.LV); LEVELS.splice(0,LEVELS.length,...D.XP); put(UNLOCKS,D.UNLOCKS); AREA_LVL.splice(0,AREA_LVL.length,...D.AREA); TYPES.perritos = D.type; LOOK.perritos = D.look; SPECIAL.perritos = D.special; SHOPS.perritos = D.shops; USES.perritos = D.uses; for (const k in TYPES) TYPES[k].lvl = LV[k]||1;
  if (typeof CARDS_AT!=='undefined') put(CARDS_AT,D.CARDS); return S;
}
if (typeof module !== 'undefined') module.exports = {FLEET,STARTS,TRUCK,dress,SEASONS,SEASON_D,FRESH,LV,WORN,SHOPS,BOOK,LOOK,AREAS,AREA_LVL,AREA_COST,AREA_SECS,JOBS_LVL,CLIENTS,BRAND_COL,CITIES,SPECIAL,RIVALS,RIVAL_LVL,investCap,PRICEY,TIMES,HOUR,DAYH,OPENH,H0,ZONES,PEOPLE,CURVE,SIZES,TIERS,SUPPLY,TYPES,JOBS,CREW,LETTER,PAYK,SYNERGY,EXP,LOTS,LOT,START,SPOTS,SPOT,ADS,BRAND_ADS,PERKS,PERKMAX,ROOMS,SPECS,FIRMS,NEWS,NAMES,TRAITS,xpFor,UNLOCKS};
