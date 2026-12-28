// Reglas de la granja, sin pantalla: se puede probar en Node. x crece hacia la derecha y z hacia quien mira.
// Todo lo que se ve pasar (un huevo que vuela, un corazón) sale de S.ev, que la pantalla vacía en cada imagen.
if (typeof Casa==='undefined') globalThis.Casa = require('./casa.js'); // la casa va en su archivo
const DATA = {
  goods:{egg:{n:'Huevos', one:'huevo', p:18}, corn:{n:'Mazorcas', one:'mazorca', p:5}, wool:{n:'Lana', one:'ovillo', p:90}, milk:{n:'Leche', one:'botella', p:33}, meat:{n:'Carne', one:'pieza', p:64}, cheese:{n:'Queso', one:'queso', p:100}, chorizo:{n:'Chorizo', one:'chorizo', p:118}, honey:{n:'Miel', one:'tarro', p:96},
    // gour: se vende en el mostrador gourmet. raw: no se vende, solo se usa
    acorn:{n:'Bellotas', one:'bellota', p:1, raw:1}, iberico:{n:'Pata ibérica', one:'pata', p:40, raw:1}, qegg:{n:'Huevos de codorniz', one:'huevo de codorniz', p:34, gour:1, lote:6}, perdiz:{n:'Perdiz', one:'perdiz', p:95, gour:1}, pavo:{n:'Pavo', one:'ración de pavo', p:95, gour:1}, buey:{n:'Carne de buey', one:'pieza de buey', p:190, gour:1}, jamon:{n:'Jamón ibérico', one:'jamón', p:260, gour:1},
    gmilk:{n:'Leche de monte', one:'botella de leche de monte', p:110},
    apple:{n:'Manzanas', one:'manzana', p:30, fruit:1}, orange:{n:'Naranjas', one:'naranja', p:42, fruit:1}, lemon:{n:'Limones', one:'limón', p:62, fruit:1}, cherry:{n:'Cerezas', one:'puñado de cerezas', p:85, fruit:1}, olive:{n:'Aceitunas', one:'cesto de aceitunas', p:130, fruit:1},
    // De los talleres. fab: dónde se hace
    jersey:{n:'Jerséis', one:'jersey', p:420, fab:'telar'}, manta:{n:'Mantas', one:'manta', p:800, gour:1, fab:'telar'}, hogaza:{n:'Pan', one:'pan', p:34, fab:'horno'}, bizcocho:{n:'Bizcochos', one:'bizcocho', p:132, fab:'horno'}, tarta:{n:'Tartas de cereza', one:'tarta de cereza', p:600, gour:1, fab:'horno'},
    zumo:{n:'Zumo', one:'botella de zumo', p:82, fab:'conservas'}, mermelada:{n:'Mermelada', one:'tarro de mermelada', p:135, fab:'conservas'}, aceite:{n:'Aceite', one:'botella de aceite', p:420, gour:1, fab:'conservas'}, yogur:{n:'Yogures', one:'yogur', p:78, fab:'queseria'}, monte:{n:'Queso de monte', one:'queso de monte', p:330, gour:1, fab:'queseria'},
    curado:{n:'Chorizo curado', one:'chorizo curado', p:205, fab:'sierra'}, reserva:{n:'Jamón reserva', one:'jamón reserva', p:430, gour:1, fab:'sierra'},
    escabeche:{n:'Escabeche', one:'tarro de escabeche', p:300, gour:1, fab:'conservas'}},
  // Talleres. rec: recetas (qué entra, qué sale, cuántos y segundos por tanda, que a la mitad de ritmo son el doble). up: su mejora propia, la que le da la gracia
  // telar: cada día se lleva un color y lo tejido con él vale más. horno: hornea varias bandejas a la vez y lo recién hecho vale más. conservas: si te quedas al lado, empujas la prensa con el burro y va más deprisa. queseria: cuanto más seguido trabaja, más corre. sierra: lo colgado vale más cuanto más espera
  fab:{
    telar:{n:'Telar', i:'jersey', w:'Teje', c:4500, d:'Lana en jerséis y mantas', g:'Cada día se lleva un color: teje con él y vale más', up:{n:'Mejores tintes', d:'Lo que gana la ropa del color de moda', v:[25,40,60,80,110], f:v => `+${v} %`}, rec:[{in:{wool:3}, out:'jersey', n:1, t:42}, {in:{wool:5}, out:'manta', n:1, t:70}]},
    horno:{n:'Molino y horno', i:'hogaza', w:'Hornea', c:6500, d:'Maíz en harina, pan y bizcochos', g:'Las bandejas se hornean a la vez, y lo que se recoge recién hecho vale un 25 % más', up:{n:'Más bandejas', d:'Tandas que caben en cada hornada', v:[1,2,3,4,6], f:v => `${v}`}, rec:[{in:{corn:8}, out:'hogaza', n:2, t:24}, {in:{corn:2,egg:4,milk:2}, out:'bizcocho', n:2, t:40}, {in:{corn:2,egg:4,cherry:3}, out:'tarta', n:1, t:56}]},
    conservas:{n:'Conservas', i:'mermelada', w:'Prensa', c:10000, d:'Fruta en zumo, mermelada y aceite, y aves en escabeche', g:'Un burro mueve la prensa. Quédate al lado y empujas tú también', up:{n:'Prensa de husillo', d:'Lo deprisa que va cuando ayudas', v:[3,4,5,6,8], f:v => `×${v}`}, rec:[{in:{apple:3}, out:'zumo', n:2, t:26}, {in:{orange:3}, out:'zumo', n:3, t:26}, {in:{orange:2,lemon:1}, out:'mermelada', n:2, t:36}, {in:{olive:4}, out:'aceite', n:2, t:50}, {in:{pavo:2,perdiz:1,qegg:3}, out:'escabeche', n:2, t:44}]},
    queseria:{n:'Quesería', i:'yogur', w:'Cuaja', c:14000, d:'Yogures y queso de monte', g:'Cuanto más seguida trabaja, más fuego y más deprisa. Si se queda sin leche, se enfría', up:{n:'Buen fermento', d:'Hasta dónde coge ritmo si no para', v:[30,50,70,100,140], f:v => `+${v} %`}, rec:[{in:{milk:3}, out:'yogur', n:2, t:26}, {in:{gmilk:1,milk:2}, out:'monte', n:1, t:58}]},
    sierra:{n:'Secadero de sierra', i:'curado', w:'Cura', c:34000, d:'Chorizo curado y jamón reserva', g:'Cuanto más cuelga, más vale: hasta un 70 % más', hang:1, up:{n:'Más ganchos', d:'Piezas colgadas a la vez', v:[6,9,13,18,24], f:v => `${v}`}, rec:[{in:{chorizo:1}, out:'curado', n:1, t:75}, {in:{jamon:1}, out:'reserva', n:1, t:120}]},
  },
  tinte:{rojo:{n:'Rojo',c:'#e2574c'}, azul:{n:'Azul',c:'#3f8fbf'}, amarillo:{n:'Amarillo',c:'#ffc93c'}, verde:{n:'Verde',c:'#58b947'}, malva:{n:'Malva',c:'#a77be0'}}, reciente:{t:35,v:.25}, // tintes del telar; y segundos que el pan sigue caliente y lo que gana
  fabv:[1,.8,.64,.52,.42], fabk:{vel:[.5,1.5,5,14], esp:[.4,1.2,4,12]}, fabHold:[24,32,40,50,60],
  // Frutales: se plantan donde quieras y dan fruta cada t segundos (a la mitad de ritmo, el doble). lvl: nivel del jugador para que lo vendan. grow: lo que tarda en hacerse grande
  tree:{cap:12, grow:110, more:1.3, bee:.04, k:{apple:{n:'Manzano',pl:'manzanos',t:260,out:3,c:160,lvl:0}, orange:{n:'Naranjo',pl:'naranjos',t:300,out:3,c:600,lvl:8}, lemon:{n:'Limonero',pl:'limoneros',t:330,out:3,c:1400,lvl:12}, cherry:{n:'Cerezo',pl:'cerezos',t:380,out:4,c:3500,lvl:16}, olive:{n:'Olivo',pl:'olivos',t:430,out:4,c:9000,lvl:21}}},
  // Ritmo de la granja (cultivos, animales, clientes, obrador). Al principio va a 1 para no esperar; luego, a la mitad
  pace:.5, order:{max:2, wait:[120,220], stay:480, pay:2.6, crece:.3, mejor:.2, // crece y mejor: cuánto más piden y cuánto mejor pagan por cada paso de la granja (tamano)
   
    // Extraespecial: aparece de vez en cuando a partir del cuarto pedido. kinds: cosas distintas; many: cuánto más pide; pay: cuánto más paga; stay: aguanta dos días
    big:{from:4, gap:3, odds:.4, kinds:3, many:1.6, pay:1.7, stay:880, say:['Se casa mi hija y quiero lo mejor.','Es la fiesta del pueblo y vienen todos.','Me visita un cocinero famoso.','Cumplo 80 años y lo celebro a lo grande.','Bautizamos al nieto este domingo.']}},
  price:[{n:'Barato', k:.9, pull:1.6, fame:1.6, more:3, tope:100}, {n:'Normal', k:1, pull:1, fame:1, more:1, tope:100}, {n:'Caro', k:1.35, pull:.42, fame:.4, more:0, tope:60}] /* tope: hasta dónde llega la fama vendiendo a ese precio */,
  // Habilidades del personaje: un punto por nivel
  skill:{
    fuerza:{n:'Fuerza', d:'Llevas más cosas a la vez', v:[8,11,14,18,22,27,32,37,43,50,58], f:v => `${v} cosas`},
    piernas:{n:'Piernas', d:'Andas más deprisa', v:[4.6,4.95,5.3,5.65,6,6.4,6.6,6.8,7,7.2,7.4], f:v => `${Math.round(v/4.6*100)} %`},
    animal:{n:'Mano con los animales', d:'Cada mimo adelanta más lo que da ese animal', v:[12,16,20,24,28,32,36,40,44,48,52], f:v => `${v} %`},
    verde:{n:'Mano verde', d:'El maíz crece antes', v:[1,.88,.77,.68,.6,.52,.48,.44,.41,.38,.35], f:v => `${Math.round(100/v)} %`},
    labia:{n:'Labia', d:'Cobras más por ventas y pedidos', v:[0,5,10,15,20,25,30,35,40,45,50], f:v => `+${v} %`},
    reclamo:{n:'Reclamo', d:'Vienen más clientes', v:[1,1.08,1.16,1.25,1.35,1.45,1.55,1.65,1.75,1.87,2], f:v => `${Math.round(v*100)} %`},
    trato:{n:'Don de gentes', d:'Los vecinos pagan más por sus pedidos', v:[0,8,16,24,32,40,48,56,64,72,80], f:v => `+${v} %`},
    obra:{n:'Buena mano', d:'Construir y comprar animales cuesta menos', v:[0,4,8,12,16,20,23,26,29,32,35], f:v => `−${v} %`},
    suerte:{n:'Suerte', d:'Más huevos de oro, y a veces un animal o una colmena te da el doble', v:[2,3,4.5,6,8,10,11.5,13,14.5,16,18], f:v => `${String(v).replace('.',',')} de cada 100`},
  },
  // Lo que se compra en el banco de trabajo del granero
  // Lo que se nota al llegar una habilidad al nivel 5, además del número
  hito:{fuerza:'Cargas y descargas el doble de rápido', piernas:'Siegas y siembras sin frenar', animal:'Un mimo vale también para los de al lado', verde:'Siegas y siembras el doble de rápido', labia:'1 de cada 8 clientes deja propina', reclamo:'Cada cliente se lleva una cosa más', trato:'Cada encargo cuenta doble para la amistad', obra:'1 de cada 10 compras te sale gratis', suerte:'Los huevos de oro valen el triple'}, hitoAt:5,
  // Cartas: al llegar a estos niveles salen tres y te quedas una
  cartaAt:[4,8,12,17,22,28,34,41],
  carro:12, // lo que cabe en la carretilla
  carta:{silbato:{n:'Silbato', i:'dog', d:'Entras en un recinto y tu perro te trae a los animales que están listos'}, brazos:{n:'Brazos largos', i:'hand', d:'Recoges todo desde el doble de lejos'}, regateo:{n:'Labia', i:'talk', d:'Regateas al entregar un encargo y sacas hasta un 50 % más'}, carretilla:{n:'Carretilla', i:'cart', d:'Te caben 12 cosas más. Solo la sacas cuando no te cabe todo en la cesta'}, madruga:{n:'Madrugador', i:'sun', d:'Al amanecer, animales, maíz y fruta están casi listos'}, regadera:{n:'Regadera', i:'drop', d:'El maíz y los árboles que tienes cerca crecen cuatro veces más rápido'}, farol:{n:'Farolillos', i:'lamp', d:'La tiendita sigue abierta la primera mitad de la noche'}, vecinas:{n:'Buenos vecinos', i:'heart', d:'Cada mañana te dejan un regalo en el granero'}},
  // Maestría: lo que aprende cada animal a nivel 3 y 7. r: de más lejos, q: más rápido, e: comen menos, x: de cada 100 veces, cuántas da el doble
  don:{hen:[{n:'Te conocen',d:'Coges sus huevos desde más lejos',r:1.7},{n:'Dos yemas',d:'1 de cada 8 huevos cuenta doble',x:12}], sheep:[{n:'Mansas',d:'Se esquilan el doble de rápido',q:.5},{n:'Vellón doble',d:'1 de cada 6 veces dan el doble de lana',x:16}], bee:[{n:'Ni una picadura',d:'Sacas la miel el doble de rápido',q:.5},{n:'Jalea real',d:'1 de cada 6 veces, el doble de miel',x:16}], pig:[{n:'Buen comer',d:'Comen la mitad',e:.5},{n:'Bien criado',d:'1 de cada 5 da el doble de carne',x:20}], goat:[{n:'Vuelven solas',d:'Si una se escapa, al rato vuelve ella y trae su leche de monte',home:1},{n:'Leche espesa',d:'1 de cada 6 veces dan el doble',x:16}], cow:[{n:'Ordeño fácil',d:'Se ordeñan el doble de rápido',q:.5},{n:'Nata',d:'1 de cada 6 veces dan el doble de leche',x:16}], quail:[{n:'Sin miedo',d:'Coges sus huevos desde más lejos',r:1.7},{n:'Puesta doble',d:'1 de cada 7 veces dan el doble',x:14}], iber:[{n:'Montanera',d:'Una bellota les dura el doble',e:.5},{n:'Bellota pura',d:'1 de cada 6 da el doble',x:16}], perdiz:[{n:'Confiadas',d:'Las coges desde más lejos',r:1.7},{n:'Bandada fuerte',d:'1 de cada 7 veces, el doble',x:14}], pavo:[{n:'Pico fino',d:'Comen la mitad',e:.5},{n:'Pavo real',d:'1 de cada 7 veces, el doble',x:14}], ox:[{n:'Buen pasto',d:'Comen la mitad',e:.5},{n:'Pieza de concurso',d:'1 de cada 6 da el doble',x:16}]}, donAt:[3,7],
  // Mejoras de cada tierra por separado
  tierra:{abono:{n:'Abono', d:'El maíz crece antes', v:[44,37,31,27,23.5,20], c:[45,200,900,3000,8000], f:v => `${v*2} s`}, semilla:{n:'Semilla buena', d:'Mazorcas dobles', v:[0,15,30,50,75,100], c:[90,420,1500,4000,10000], f:v => `${v} %`}},
  tool:{
    cesta:{n:'Cesta grande', d:'Más sitio en la espalda', v:[0,4,9,16,24,33,43], c:[60,230,900,5000,25000,90000], f:v => `+${v} cosas`},
    comedero:{n:'Comedero', d:'Cabe más maíz y las gallinas ponen más', v:[12,24,40,60], c:[70,280,4000], f:v => `${v} mazorcas${v>12 ? ` y ponen un ${{24:4,40:8,60:12}[v]} % más` : ''}`},
    abono:{n:'Abono', d:'El maíz crece antes', v:[44,37,31,27,23.5,20], c:[110,500,4000,20000,80000], f:v => `${v*2} s`},
    nidal:{n:'Nidales cómodos', d:'Las gallinas ponen antes', v:[17,14.5,12], c:[200,680], f:v => `${v*2} s por huevo`},
    estante:{n:'Tamaño del granero', d:'Dentro cabe más y por fuera se nota', v:[60,80,100,130,170,220], c:[90,360,6000,25000,90000], f:v => `${v} de cada cosa`},
  },
  album:[{id:'huevos', n:'Huevos recogidos', st:'egg', at:[100,400,1200,3000,8000,20000,50000]}, {id:'pedidos', n:'Pedidos entregados', st:'orders', at:[3,10,25,60,120,200,300]}, {id:'mimos', n:'Mimos a los animales', st:'pets', at:[20,80,200,500,1000,2000,4000]}, {id:'maiz', n:'Mazorcas recogidas', st:'corn', at:[100,400,1200,3000,8000,20000,50000]}, {id:'oro', n:'Huevos de oro', st:'gold', at:[3,12,40,100,250,600,1500]}, {id:'ventas', n:'Cosas vendidas', st:'sold', at:[100,400,1200,3000,8000,20000,50000]}],
  need:l => Math.round((90+62*Math.pow(l,1.5))/5)*5, // hacia el nivel 5 en 12 minutos, el 10 en una hora y el 20 en cuatro
  // Segundos de día y de noche. De noche cierra la tiendita y descansan animales y empleados
  day:{len:360, night:80},
  nap:{long:150, wait:420}, meal:{eggs:6, long:180},
  ramas:[{n:'Ganadero', d:'Más producción', k:['animal','verde','suerte']}, {n:'Comerciante', d:'Mejores ventas', k:['labia','reclamo','trato']}, {n:'Manitas', d:'Más carga y obras baratas', k:['fuerza','piernas','obra']}],
  sheep:{cap:6, c:n => Math.round(120*Math.pow(1.28,n)/10)*10, grow:150, wool:2, trough:16},
  gusto:{Carmen:'egg',Paco:'corn',Lola:'wool',Manuel:'chorizo',Rosario:'honey','Julián':'corn',Pilar:'milk','Andrés':'cheese'},
  // Recintos. t: segundos hasta crecer o dar producto. eat: comida en ese tiempo. out: lo que da cada vez. land: terreno en el que está
  // mode: raise crece y de mayor va a carne; milk da producto una y otra vez; flock crece, se recoge y deja una cría
  herd:{
    pig:{mode:'raise', land:'sur', kid:[.04,.5], one:'cerdo', n:'Lechón', pl:'Cerdos', open:2500, c:n => 180+n*30, cap:6, t:200, eat:6, g:'meat', out:4, pen:{x0:2.4,x1:11.6,z0:18.6,z1:24.4,gx:2.4,gz0:21.4,gz1:23.6}, trough:{x:3.3,z:20}, sell:{x:.6,z:18.4}},
    goat:{mode:'milk', land:'sur', n:'Cabra', pl:'Cabras', open:6000, c:n => Math.round(400*Math.pow(1.25,n)/10)*10, cap:6, t:64, eat:1.7, g:'milk', out:1, pen:{x0:-12.4,x1:-3.4,z0:18.6,z1:24.4,gx:-3.4,gz0:21.4,gz1:23.6}, trough:{x:-4.3,z:20}, sell:{x:-1.9,z:18.4}},
    cow:{mode:'milk', land:'sur', n:'Vaca', pl:'Vacas', open:22000, c:n => Math.round(1500*Math.pow(1.25,n)/10)*10, cap:5, t:86, eat:3.4, g:'milk', out:3, pen:{x0:2.4,x1:11.6,z0:27.2,z1:33.4,gx:2.4,gz0:30.2,gz1:32.4}, trough:{x:3.3,z:28.6}, sell:{x:.4,z:26.8}},
    quail:{mode:'milk', act:'grab', land:'dehesa', n:'Codorniz', pl:'Codornices', open:40000, c:n => 600+n*150, cap:8, t:80, eat:1.7, g:'qegg', out:2, pen:{x0:2.4,x1:9,z0:45.8,z1:50,gx:2.4,gz0:47.9,gz1:49.4}, trough:{x:3.3,z:46.9}, sell:{x:.6,z:45.6}},
    iber:{mode:'raise', land:'dehesa', feed:'acorn', kid:[.12,1], one:'cerdo ibérico', n:'Ibérico', pl:'Ibéricos', open:95000, c:n => 1200+n*200, cap:5, t:190, eat:8, g:'iberico', out:3, pen:{x0:-13.6,x1:-3.4,z0:37.8,z1:46,gx:-3.4,gz0:41,gz1:43.2}, trough:{x:-4.3,z:39.4}, sell:{x:-2.2,z:36.7}},
    perdiz:{mode:'flock', land:'dehesa', n:'Perdiz', pl:'Perdices', open:60000, c:n => 1500+n*300, cap:8, t:90, eat:3, g:'perdiz', out:1, pen:{x0:2.4,x1:9,z0:51.8,z1:56,gx:2.4,gz0:53.9,gz1:55.4}, trough:{x:3.3,z:52.9}, sell:{x:.6,z:51.8}},
    pavo:{mode:'flock', land:'dehesa', n:'Pavo', pl:'Pavos', open:190000, c:n => 2500+n*500, cap:6, t:120, eat:5, g:'pavo', out:2, pen:{x0:-11.4,x1:-3.4,z0:48.4,z1:54,gx:-3.4,gz0:51,gz1:53}, trough:{x:-4.3,z:49.8}, sell:{x:-1.9,z:48}},
    ox:{mode:'raise', land:'dehesa', kid:[.15,1], one:'buey', n:'Buey', pl:'Bueyes', open:260000, c:n => 2200+n*400, cap:4, t:240, eat:12, g:'buey', out:5, pen:{x0:2.4,x1:12.6,z0:37.8,z1:43.6,gx:2.4,gz0:40.6,gz1:42.8}, trough:{x:3.3,z:39.4}, sell:{x:.9,z:38}},
  },
  // Mejoras de cada recinto: sitio para más animales, comedero más grande y hábitat, que los hace crecer y producir antes. c: parte de lo que costó abrirlo
  pen:{open:{sheep:600}, food:{sheep:16, other:20}, esp:{n:'Espacio', v:[0,2,4], c:[.6,1.3]}, com:{n:'Comedero', v:[1,1.75,2.75,4,6], c:[.3,.7,1.6,3.5]}, hab:{n:'Hábitat', v:[1,.85,.7], c:[.5,1.1]}, obrador:{n:'Maquinaria', v:[1,.68,.5,.38,.29,.22,.17], c:[3000,12000,45000,140000,260000,520000]}, brio:4 /* con comida, cada nivel del comedero hace producir a sus animales este % más */},
  // Lo propio de cada animal. Su nivel sube al trabajar con él (at: minutos de faena por nivel; rate: cuánto da por minuto, más o menos)
  // own: tres mejoras suyas. k: ritmo, precio, cría, cantidad o una gracia que no tiene otro. base: precio de la primera; cada una pide un nivel del animal
  mast:{at:[0,2,4,14,28,48,75,110,155,210,280], st:{hen:'egg',sheep:'shear',bee:'honey',pig:'pig',goat:'goat',cow:'cow',quail:'qegg',iber:'iberico',perdiz:'perdiz',pavo:'pavo',ox:'ox'}, rate:{hen:10,sheep:2.2,bee:1.8,pig:.4,goat:2.5,cow:1.8,quail:5,iber:.25,perdiz:1.8,pavo:2.2,ox:.18}, bonus:3, pay:.6},
  own:{
    hen:{base:50, up:[{id:'gallo', n:'Gallo', d:'Canta al amanecer y ese rato ponen el doble', v:[0,40,60,80,100,130], f:v => v?`${v} s`:'sin gallo'}, {id:'oro', n:'Pienso dorado', d:'Más huevos de oro', v:[0,1,2,3,4.5,6,8], f:v => `+${String(v).replace('.',',')} de cada 100`}, {id:'ritmo', n:'Nidales cómodos', d:'Ponen antes', k:'sp'}]},
    sheep:{base:120, up:[{id:'racha', n:'Racha de esquila', d:'Esquila varias seguidas y cada una da más lana', v:[1,2,3,4], f:v => `hasta +${v}`}, {id:'precio', n:'Lana fina', d:'Vale más', k:'pr'}, {id:'ritmo', n:'Pasto fresco', d:'La lana crece antes', k:'sp'}]},
    bee:{base:160, up:[{id:'mas', n:'Panales grandes', d:'Más tarros por colmena', v:[0,1,2,3], f:v => `+${v}`}, {id:'polen', n:'Polen', d:'Cada colmena adelanta más el maíz', v:[7,8,9,10,11,12], f:v => `${v} %`}, {id:'ritmo', n:'Campo de flores', d:'Hacen miel antes', k:'sp'}]},
    pig:{base:350, up:[{id:'mas', n:'Buen engorde', d:'Más piezas por cerdo', v:[0,1,2,3,4,5,6], f:v => `+${v}`}, {id:'cria', n:'Paridera', d:'Las crías nacen antes', v:[1,.85,.72,.6,.5,.42], f:v => `${Math.round(100/v)} %`}, {id:'ritmo', n:'Charca de barro', d:'Crecen antes', k:'sp'}]},
    goat:{base:500, up:[{id:'monte', n:'Cabras de monte', d:'La que se escapa trae más leche de monte', v:[2,3,4,5,6,8], f:v => `${v} botellas`}, {id:'precio', n:'Queso curado', d:'El queso vale más', k:'pr'}, {id:'ritmo', n:'Rocas para trepar', d:'Dan leche antes', k:'sp'}]},
    cow:{base:900, up:[{id:'amor', n:'Cencerro', d:'Más corazones de cariño por vaca. Cada dos, una botella más', v:[4,5,6,7,8,10], f:v => `${v} corazones`}, {id:'precio', n:'Leche entera', d:'La leche vale más', k:'pr'}, {id:'ritmo', n:'Música tranquila', d:'Dan leche antes', k:'sp'}]},
    quail:{base:1300, up:[{id:'mas', n:'Nidos escondidos', d:'Más huevos cada vez', v:[0,1,2,3], f:v => `+${v}`}, {id:'precio', n:'Huevo moteado', d:'Valen más', k:'pr'}, {id:'ritmo', n:'Matorral', d:'Ponen antes', k:'sp'}]},
    iber:{base:2600, up:[{id:'mas', n:'Pata negra', d:'Más patas por ibérico', v:[0,1,2,3], f:v => `+${v}`}, {id:'precio', n:'Cura lenta', d:'El jamón vale más', k:'pr'}, {id:'ritmo', n:'Montanera', d:'Crecen antes', k:'sp'}]},
    perdiz:{base:2000, up:[{id:'bando', n:'En bandada', d:'Al coger una, vienen las que estén listas cerca', v:[0,1.5,2.2,3,4,6], f:v => v?`a ${String(v).replace('.',',')} m`:'de una en una'}, {id:'precio', n:'Campo de trigo', d:'Valen más', k:'pr'}, {id:'ritmo', n:'Perdigones fuertes', d:'Crecen antes', k:'sp'}]},
    pavo:{base:3200, up:[{id:'cola', n:'Pavoneo', d:'Cada pavo mayor atrae clientes al abrir la cola', v:[0,1,2,3,4,5,6], f:v => `+${v} %`}, {id:'mas', n:'Pechugas', d:'Más raciones', v:[0,1,2,3], f:v => `+${v}`}, {id:'ritmo', n:'Gallipavera', d:'Crecen antes', k:'sp'}]},
    ox:{base:5000, up:[{id:'arado', n:'Arado', d:'Matas que siembra de cada pasada', v:[1,2,3,4,5,6], f:v => `${v}`}, {id:'mas', n:'Gran porte', d:'Más piezas por buey', v:[0,2,4,6,8], f:v => `+${v}`}, {id:'ritmo', n:'Prado largo', d:'Crecen antes', k:'sp'}]},
  },
  ownk:{sp:{v:[1,.95,.9,.86,.82,.78,.74,.7,.66], f:v => `${Math.round(100/v)} %`}, pr:{v:[0,8,16,25,35,45,56,68,80], f:v => `+${v} %`}, grow:1.95, top:8},
  vacas:['Lucera','Paloma','Canela','Estrella','Morena','Bonita','Gitana','Perla','Romera','Pinta'],
  // Razas: la normal, una mejor y una rara. mul: cuánto más dan. up y rare: de cada 100 crías, cuántas salen mejores
  breeds:{
    hen:['Campera','Castellana','Araucana','Pita pinta','Sedosa','Ayam Cemani','Moñuda holandesa','Empordanesa','Utrerana','Fénix de cola larga','Gallina de oro','Gallina galaxia'],
    sheep:['Churra','Merina','Oveja negra','Xisqueta','Latxa','Valais de cara negra','Jacob','Ojalada','Texel azul','Racka','Oveja arcoíris','Oveja nube'],
    pig:['Blanco','Duroc','Chato murciano','Hampshire','Euskal Txerria','Mangalica','Manchado de Gloucester','Gascón','Pietrain','Kunekune','Cerdo de jade','Cerdo de oro'],
    goat:['Serrana','Murciana','Cabra montés','Payoya','Palmera','Valais de cuello negro','Angora','Malagueña','Blanca celtibérica','Girgentana','Unicabra','Cabra de la noche'],
    cow:['Frisona','Rubia gallega','Highland','Asturiana','Berrenda','Galloway con cinturón','Watusi','Pirenaica','Morucha','Blanca de Chillingham','Vaca lunar','Vaca fresa'],
    quail:['Común','Dorada','Azul','Esmoquin','Arlequina','Moñuda de California','Blanca de Texas','Isabela','Pintada china','De Moctezuma','Codorniz de cristal','Codorniz volcán'],
    iber:['Negro','Retinto','Manchado de Jabugo','Entrepelado','Torbiscal','Dorado gaditano','Negro canario','Lampiño','Silvela','Lunarejo','Ibérico de oro','Ibérico de trufa'],
    perdiz:['Roja','Pardilla','Nival','Moruna','Chukar','Rulrul','Griega','Dáurica','Tibetana','De Madagascar','Perdiz de fuego','Perdiz de hielo'],
    pavo:['Bronceado','Blanco','Pavo azul','Negro de Castilla','Rojo borbón','Ocelado','Pavo real blanco','Pizarra','Narragansett','Palma real','Pavo de carnaval','Pavo del sol'],
    ox:['Marrón','Rubio','Avileño negro','Retinto','Tudanco','Sayagués','Cachena','Limusín','Alistano','Chianino','Buey de piedra','Buey de tormenta']},
  // Estrellas de cada raza, por su sitio en la lista: 1 mejor, 2 rara, 3 legendaria, 4 mítica
  breed:{t:150, tier:[0,1,2,1,2,3,3,1,2,3,4,4], mul:[1,1.5,2,1.5,2,2,2,1.5,2,2,2,2], up:12, rare:7, jump:2, leg:[1,3], mit:[.2,.6] /* de cada 100: con un padre de ese nivel o con los dos */, prize:[0,150,600,150,600,5000,5000,150,600,5000,40000,40000], hen:6},
  // Obrador: qué entra, qué sale y segundos por tanda
  vat:{quesera:{n:'Quesera', a:'milk', b:'cheese', need:2, t:9}, embutidora:{n:'Embutidora', a:'meat', b:'chorizo', need:1, t:9}, secadero:{n:'Secadero', a:'iberico', b:'jamon', need:1, t:16}}, hold:[60,80,100], // tope de cada producto en el gallinero y en el obrador, según lo mejorados que estén
  oak:{t:45, out:4}, gourmet:{kinds:.18, lv:[null,{cap:16,slots:3,every:6.5,c:30000},{cap:24,slots:4,every:4.8,c:120000},{cap:36,slots:5,every:3.6,c:400000}]}, // encinas y mostrador gourmet
  // Furgoneta: lleva fuera lo que sobra del granero. lv: lo que cabe y lo que cuesta; la última trae chófer y sale sola. paga: lo que le gusta a ese sitio; resto: lo demás; fiesta: un día sí y otro no, uno de los tres lo paga todo mejor
  furgo:{km:240, piso:.4, paga:1.25, resto:.8, fiesta:1.5, lv:[null,{cap:40,c:12000},{cap:80,c:90000},{cap:140,c:300000},{cap:220,c:900000,chofer:1}],
    sitio:{ciudad:{n:'La ciudad',i:'jersey',d:'Lo de los talleres y el obrador'}, costa:{n:'La costa',i:'meat',d:'Carnes, aves y fruta'}, sierra:{n:'La sierra',i:'egg',d:'Huevos, leche, lana, miel y maíz'}}},
  // Colmenas: tarros por vez, segundos hasta llenarse y cuánto adelanta cada una el maíz
  hunger:.42, // cuánto comen de lo que marca cada animal
  crowd:.08, // cuantas más gallinas, más tarda cada una: así no sobran huevos
  bee:{cap:4, c:n => Math.round(350*Math.pow(1.45,n)/10)*10, t:195, out:2, boost:.07},
  // Empleados: lo que cuesta contratarlos y, por nivel, velocidad, carga, duración de cada gesto y precio de formarlos
  staff:{tienda:{n:'Rafa', job:'Dependiente', d:'Atiende la tiendita, repone desde el granero', c:220}, repone:{n:'Lola', job:'Reposición', d:'Trae del granero lo que falte en el mostrador y, si hay cola, ayuda a atender', c:480}, repone2:{n:'Manu', job:'Reposición', d:'Lo mismo que Lola: entre los dos traen el doble del granero', c:1400}, repone3:{n:'Sole', job:'Reposición', d:'Otra más para cuando Lola y Manu no dan abasto', c:4200}, campo:{n:'Nico', job:'Campo', d:'Siega, siembra y guarda el maíz o lo echa al comedero más vacío', c:600}, comida:{n:'Pepa', job:'Comida', d:'Reparte el maíz del granero por todos los comederos, empezando por el más vacío', c:700}, obrador:{n:'Inés', job:'Obrador', d:'Lleva leche y carne del granero y saca lo que se hace allí', c:1700},
    // Uno por taller (f)
    f_telar:{f:'telar', n:'Telma', job:'Telar', d:'Lleva la lana y saca lo tejido', c:900}, f_horno:{f:'horno', n:'Olga', job:'Horno', d:'Lleva lo que haga falta y saca lo horneado', c:900}, f_conservas:{f:'conservas', n:'Paula', job:'Conservas', d:'Lleva la fruta y saca los tarros', c:1100}, f_queseria:{f:'queseria', n:'Gonzalo', job:'Quesería', d:'Lleva la leche y saca yogures y quesos', c:1800}, f_sierra:{f:'sierra', n:'Martín', job:'Secadero', d:'Cuelga las piezas y descuelga las que están listas', c:2400},
    // Un cuidador por animal (h). Solo atiende al suyo: recoge, vende o guarda, y le echa de comer del granero
    a_hen:{h:'hen', n:'Alba', job:'Gallinas', d:'Recoge los huevos y llena el comedero', c:250}, a_sheep:{h:'sheep', n:'Bruno', job:'Ovejas', d:'Esquila y llena el comedero', c:400}, a_bee:{h:'bee', n:'Hugo', job:'Abejas', d:'Saca la miel de las colmenas', c:300},
    a_pig:{h:'pig', n:'Celia', job:'Cerdos', d:'Los alimenta y, con el recinto lleno, aprovecha los que ya no engordan más', c:300}, a_goat:{h:'goat', n:'Dani', job:'Cabras', d:'Ordeña y llena el comedero', c:450}, a_cow:{h:'cow', n:'Marta', job:'Vacas', d:'Ordeña y llena el comedero', c:600},
    a_tree:{h:'tree', n:'Iris', job:'Frutales', d:'Recoge la fruta madura de todos los árboles', c:450},
    a_quail:{h:'quail', n:'Nora', job:'Codornices', d:'Recoge los huevos y llena el comedero', c:500}, a_iber:{h:'iber', n:'Tomás', job:'Ibéricos', d:'Varea encinas y, con la dehesa llena, aprovecha los que ya no engordan más', c:700}, a_perdiz:{h:'perdiz', n:'Vera', job:'Perdices', d:'Recoge las mayores y llena el comedero', c:650}, a_pavo:{h:'pavo', n:'Saúl', job:'Pavos', d:'Recoge los mayores y llena el comedero', c:800}, a_ox:{h:'ox', n:'Irene', job:'Bueyes', d:'Los alimenta y, con el recinto lleno, aprovecha uno mayor', c:1200}},
  team:{v:[2.7,3.3,4,4.6,5.4,6.4], cap:[6,10,15,21,29,40], pace:[1,.8,.62,.5,.4,.3], manos:[1,1,1,1,2,3] /* cosas que coge o deja en cada gesto */, c:[600,3000,12000,40000,120000], k:[.6,2,8,28,85]},
  // Caminos: lo que cuesta cada baldosa. Se devuelve al quitarla. ir: cuánto más deprisa se anda por ellos
  camino:[null,{n:'Tierra',c:0},{n:'Grava',c:4},{n:'Madera',c:8},{n:'Losas',c:12},{n:'Ladrillo',c:16}, /* huerto: se pinta igual, pero no es para andar deprisa */ {n:'Lechugas',c:15,h:1},{n:'Tomates',c:20,h:1},{n:'Calabazas',c:25,h:1},{n:'Tulipanes',c:25,h:1},{n:'Lavanda',c:25,h:1},{n:'Girasoles',c:35,h:1}], ir:1.15,
  keep:[3,6,10,13,17,22], // lo que los empleados dejan siempre en el granero de cada cosa, según su tamaño
  llena:{hecho:15, justo:.15, taller:.75, otro:.4, gour:.2}, // con obrador o talleres, hasta dónde llenan el granero antes de llevar a la tiendita: lo que gasta un taller, lo demás y lo gourmet. hecho: cuántos de cada elaborado. justo: lo que se les respeta cuando algo se ha agotado en la tiendita
  hearts:[1,3,5,8,12],
  dogs:[{n:'Bretón naranja y blanco'},{n:'Bretón negro y blanco'},{n:'Bretón tricolor'},{n:'Border collie'},{n:'Pastor alemán'},{n:'Mastín'}],
  coop:[{x0:2,x1:9.5,z0:-3.6,z1:3.4,cap:6,c:0}, {x0:2,x1:9.5,z0:-3.6,z1:6.8,cap:12,c:180}, {x0:2,x1:13,z0:-3.6,z1:6.8,cap:20,c:650}],
  stall:[{cap:14,slots:4,every:8.5,c:0}, {cap:26,slots:5,every:6,c:220}, {cap:44,slots:6,every:4.3,c:1200}, {cap:60,slots:6,every:4,c:15000}, {cap:80,slots:6,every:3.7,c:90000}],
  plots:[{x:-7.6,z:-2.4,c:0}, {x:-7.6,z:2.2,c:130}, {x:-13.1,z:-2.4,c:420}],
  hen:n => Math.round(25*Math.pow(1.21,Math.max(0,n-3))/5)*5,
  folk:['Carmen','Paco','Lola','Manuel','Rosario','Julián','Pilar','Andrés'],
  say:['Hoy toca tortilla.','Vienen mis nietos a comer.','Voy a hacer un bizcocho.','Los tuyos saben a los de antes.','Es para la fiesta del pueblo.','Me he quedado sin nada en casa.'],
  offMax:7200,
};
const POS = {start:{x:-.6,z:-1.2}, trough:{x:2.9,z:-2.3}, basket:{x:5.3,z:-1.5}, stall:{x:3.4,z:-6.5}, coins:{x:8.6,z:-6.6}, crates:[{x:-5,z:-6.9},{x:-3,z:-6.9},{x:-1,z:-6.9}], gate:{z0:-.7,z1:1.5}, counter:{x0:1.5,x1:7.4,z:-7.7}, henHouse:{x:7.6,z:-1.9,w:2.6,d:1.7}};
const PEN = {x0:2.4,x1:11.6,z0:9.6,z1:15.4,gz0:12.5,gz1:14.6}, HERDS = Object.keys(DATA.herd);
// Reparto del mostrador: cada cosa que se vende tiene su hueco
const shelf = (S,g) => { if (DATA.goods[g].gour) { const L = Sim.KINDS.filter(k => DATA.goods[k].gour&&(k===g||!DATA.goods[k].fab||Sim.sells(S,k))), two = L.length>6, c = two ? Math.ceil(L.length/2) : L.length, w = 4.2/c, i = L.indexOf(g); return {x:10.2+w*(i%c+.5), w, two, up:two&&i>=c?1:0}; } const L = Sim.KINDS.filter(k => Sim.sells(S,k)&&!DATA.goods[k].gour), two = L.length>8, c = two ? Math.ceil(L.length/2) : Math.max(3,L.length), w = 5.9/c, i = Math.max(0,L.indexOf(g)); return {x:1.5+w*(i%c+.5), w, two, up:two&&i>=c?1:0}; }; // con más de ocho cosas, dos alturas
POS.trough2 = {x:3.3,z:11}; POS.kennel = {x:-6.5,z:-5.9}; POS.board = {x:-2.9,z:15.1}; POS.gourmet = {x:12.2,z:-6.5};
const OAKS = [{x:-12.3,z:39.9},{x:-9.7,z:40.9},{x:-6.9,z:39.5},{x:-11.9,z:44.4},{x:-8.7,z:44.8},{x:-6,z:44}];
const BEES = [{x:-10,z:3.1},{x:-11.7,z:3.1},{x:-10.8,z:4.9},{x:-12.5,z:4.9}];
// Un círculo de mejoras por edificio. pads: lo que se compra en él; tools: mejoras del granero que ahora están en su edificio
const SITES = {
  coop:{n:'Gallinero', i:'hen', x:.1, z:3.2, pads:['hen','coop'], tools:['comedero']},
  campo:{n:'Primer maizal', i:'corn', x:-2.3, z:1.5, pads:['plot1','plot2'], tools:[], land:0},
  campo1:{n:'Segundo maizal', i:'corn', x:-5.8, z:5.35, pads:[], tools:[], land:1},
  campo2:{n:'Tercer maizal', i:'corn', x:-11.3, z:.75, pads:[], tools:[], land:2},
  bee:{n:'Colmenas', i:'bee', x:-8.6, z:5.7, pads:['bee'], tools:[]},
  tienda:{n:'Tiendita', i:'shop', x:6.3, z:-5.2, pads:['stall','gourmet'], tools:[]},
  sheep:{n:'Ovejas', i:'sheep', x:.3, z:9.2, pads:['pen','sheep'], tools:[]},
  sur:{n:'Terreno del sur', i:'flag', x:-1, z:15, pads:['sur'], tools:[]},
  obrador:{n:'Obrador', i:'obrador', x:-4.2, z:33, pads:['obrador'], tools:[]},
  dehesa:{n:'La dehesa', i:'oak', x:-.6, z:34.6, pads:['dehesa'], tools:[]},
  este:{n:'Más terreno', i:'flag', x:13.5, z:-4.9, pads:['este','este2','este3'], tools:[]},
  furgo:{n:'Furgoneta', i:'furgo', x:16.2, z:-5.8, pads:['furgo'], tools:[]},
  vivero:{n:'Vivero', i:'tree', x:-8.2, z:-4.75, pads:Object.keys(DATA.tree.k).map(k => 'tree_'+k), tools:[]},
};
// Talleres: todos salen de aquí y se colocan donde quieras. FAB: el punto donde se deja y se recoge
SITES.casa = {n:'Tu casa', i:'house', x:-13, z:-5.05, pads:[], tools:[]};
SITES.talleres = {n:'Talleres', i:'gear', x:10.4, z:-5.05, pads:Object.keys(DATA.fab).map(k => 'fab_'+k), tools:[]};
const FAB = {}, FABS = Object.keys(DATA.fab); for (const k of FABS) { FAB[k] = {x:17.3, z:3.6}; SITES[k] = {n:DATA.fab[k].n, i:DATA.fab[k].i, x:19.4, z:3.6, pads:[], tools:[], fab:1}; }
for (const h of HERDS) SITES[h] = {n:DATA.herd[h].pl, i:{quail:'qegg',iber:'iberico',ox:'buey'}[h]||h, ...DATA.herd[h].sell, pads:[h,h+'1'], tools:[]};
const PADS = {}; for (const k in SITES) for (const p of SITES[k].pads) PADS[p] = {x:SITES[k].x, z:SITES[k].z};
// Interiores: cada uno con sus propias medidas. st: puntos donde pasa algo
const DOOR = {house:{x:-10.6,z:-5.75,n:'Casa'}, barn:{x:-6.1,z:14.6,n:'Granero'}, obrador:{x:-7.6,z:31.9,n:'Obrador'}};
const ROOMS = {
  house:{n:'Tu casa', x:4, z:3.2, st:{cama:{x:-2.9,z:-.3,n:'Cama'}, espejo:{x:.2,z:-2.3,n:'Espejo'}, cocina:{x:2.75,z:-1.8,n:'Cocina'}, album:{x:2.8,z:1.1,n:'Álbum'}}}, // Casa.use la pone como la tenga cada partida
  barn:{n:'Granero', x:5, z:3.6, st:{guardar:{x:-2.7,z:.4,n:'Descargar'}, resto:{x:.2,z:-1.7,n:'Coger'}, banco:{x:2.8,z:.4,n:'Mejoras'}}},
  obrador:{n:'Obrador', x:6.2, z:3.2, st:{quesera:{x:-2.2,z:-1.3,n:'Quesera'}, embutidora:{x:2.2,z:-1.3,n:'Embutidora'}, secadero:{x:4.9,z:-1.3,n:'Secadero'}}},
};
// ---- Colocación libre ----
// Todo lo de arriba está escrito en su sitio de siempre. S.map guarda cuánto se ha movido y girado cada cosa: {coop:[dx,dz,r]}, con r en cuartos de vuelta
// alrededor de su centro. use() lo aplica a esas posiciones. r: lo que ocupa de verdad. pts: puntos a los que hay que poder llegar. blanda: se puede pisar.
// m: cuánto sobresale por cada lado (izquierda, derecha, fondo, delante) con todas las mejoras puestas; se mide con pruebas/huella.js.
// giros: los que admite; lo que tiene tejado y se abre por delante no se pone de espaldas, porque taparía a quien trabaja en ello
// Para llegar a un punto pegado a algo que se gira no se suma a mano: rel(objeto,dx,dz) o Place.at(cosa,x,z) con las medidas de siempre
const EAST = 29.2, LANDS = [{k:'este',z0:-4.5,z1:16.3},{k:'este2',z0:16.3,z1:35.3},{k:'este3',z0:35.3,z1:56.8}];
const giro = (r,x,z) => r===1 ? [z,-x] : r===2 ? [-x,-z] : r===3 ? [-z,x] : [x,z], rel = (o,dx,dz) => { const [x,z] = giro(o.rt||0,dx,dz); return {x:o.x+x,z:o.z+z}; };
const UNIT = {
  coop:{n:'Gallinero', r:{x0:2,x1:13,z0:-3.6,z1:6.8}, pts:[{x:1.35,z:-2},{x:1.1,z:.4},SITES.coop], move:[POS.trough,POS.basket,POS.henHouse,POS.gate,SITES.coop,PADS.hen,PADS.coop,...DATA.coop]},
  sheep:{n:'Prado de las ovejas', r:{x0:PEN.x0,x1:PEN.x1,z0:PEN.z0,z1:PEN.z1}, pts:[{x:1.7,z:11},{x:1.5,z:13.5},SITES.sheep], move:[PEN,POS.trough2,SITES.sheep,PADS.pen,PADS.sheep]},
  bee:{n:'Colmenas', m:[.6,.1,.2,.2], r:{x0:-13.9,x1:-9.2,z0:2.5,z1:5.6}, pts:[{x:-10,z:4.1},SITES.bee], move:[...BEES,SITES.bee,PADS.bee]},
  obrador:{n:'Obrador', giros:[0,1,3], m:[0,.9,0,.6], r:{x0:-10.6,x1:-4.6,z0:27.4,z1:31.3}, pts:[{x:DOOR.obrador.x,z:DOOR.obrador.z+.3},SITES.obrador], move:[DOOR.obrador,SITES.obrador,PADS.obrador]},
};
DATA.plots.forEach((o,i) => { UNIT['maiz'+i] = {n:['Primer maizal','Segundo maizal','Tercer maizal'][i], blanda:1, m:i?[.1,.1,.1,.1]:[.1,.9,.1,.3], r:{x0:o.x-.85,x1:o.x+4.45,z0:o.z-.85,z1:o.z+3.25}, pts:[{x:o.x+1.8,z:o.z+1.2},...(i?[]:[SITES.campo])], move:[o,...(i?[SITES['campo'+i]]:[SITES.campo,PADS.plot1,PADS.plot2])]}; });
for (const k of FABS) UNIT[k] = {n:DATA.fab[k].n, fab:1, giros:[0,1,3], r:{x0:16,x1:20.6,z0:0,z1:2.6}, pts:[FAB[k],SITES[k]], move:[FAB[k],SITES[k]]};
for (const h of HERDS) { const H = DATA.herd[h], p = H.pen, l = p.gx===p.x0?-1:1; UNIT[h] = {n:H.pl, r:{x0:p.x0,x1:p.x1,z0:p.z0,z1:p.z1}, pts:[{x:H.trough.x+l*1.55,z:H.trough.z},{x:p.gx+l*.9,z:(p.gz0+p.gz1)/2},SITES[h]], move:[p,H.trough,SITES[h],PADS[h],PADS[h+'1'],...(h==='iber'?OAKS:[])]}; } // las encinas van con la dehesa de los ibéricos
for (const k in UNIT) { const U = UNIT[k]; U.pts = U.pts.map(({x,z}) => ({x,z})); U.giros ||= [0,1,2,3]; U.m ||= [.3,.3,.3,.35]; U.c = [(U.r.x0+U.r.x1)/2,(U.r.z0+U.r.z1)/2]; U.home = U.move.map(o => ({...o})); }
// Lo que se planta en la finca: árboles y adornos. Los dos estorban igual al andar y al construir
const plantado = S => S.v2&&S.v2.puestos&&S.v2.puestos.length ? [...S.trees,...S.v2.puestos] : S.trees;
const Place = (() => {
  const NONE = {}, P = {key:''}; let now = NONE;
  const off = (map,k) => map&&map[k]||[0,0], turnOf = (map,k) => off(map,k)[2]||0;
  // De las medidas de siempre a donde está ahora: un punto y un rectángulo
  const tr = (map,k,x,z) => { const [dx,dz,r] = off(map,k); if (!r) return {x:x+dx,z:z+dz}; const [a,b] = UNIT[k].c, [u,v] = giro(r,x-a,z-b); return {x:a+u+dx,z:b+v+dz}; };
  const trr = (map,k,o) => { const a = tr(map,k,o.x0,o.z0), b = tr(map,k,o.x1,o.z1); return {x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z)}; };
  const rect = (map,k) => trr(map,k,UNIT[k].r), full = (map,k) => { const {r,m} = UNIT[k]; return trr(map,k,{x0:r.x0-m[0],x1:r.x1+m[1],z0:r.z0-m[2],z1:r.z1+m[3]}); }, pts = (map,k) => UNIT[k].pts.map(p => tr(map,k,p.x,p.z)), HM = new Map(); for (const k in UNIT) UNIT[k].move.forEach((o,i) => HM.set(o,UNIT[k].home[i]));
  // Lo mismo con el reparto de la partida que se está usando. hm: cómo es ese objeto en su sitio de siempre
  const at = (k,x,z) => tr(now,k,x,z), box = (k,x0,x1,z0,z1) => trr(now,k,{x0,x1,z0,z1}), hm = o => HM.get(o)||o;
  // La puerta de un recinto. d: cuánto hacia fuera
  const gate = (k,d=0) => { const g = k==='coop' ? {...hm(DATA.coop[0]),gx:hm(DATA.coop[0]).x0,gz0:POS.gate.z0,gz1:POS.gate.z1} : k==='sheep' ? {...hm(PEN),gx:hm(PEN).x0} : hm(DATA.herd[k].pen); return at(k,g.gx+(g.gx===g.x0?-d:d),(g.gz0+g.gz1)/2); };
  // Animales y huevos que van con el recinto, y cómo pasan de un reparto a otro
  const folk = (S,k) => k==='coop' ? [...S.hens,...S.eggs] : k==='sheep' ? S.sheep : DATA.herd[k] ? S.herd[k].a.filter(o => !o.free) : [];
  function carry(L,k,a,b) { const [ax,az,ar=0] = off(a,k), [bx,bz,br=0] = off(b,k), [cx,cz] = UNIT[k].c, d = (br-ar+4)%4; for (const o of L) { const [u,v] = giro(d,o.x-cx-ax,o.z-cz-az); o.x = cx+bx+u; o.z = cz+bz+v; if (o.a!==undefined) o.a += d*Math.PI/2; } }
  // Pone cada cosa donde la tiene esta partida. Con null, todo en su sitio de siempre
  function use(S) { if (S) Casa.use(S,ROOMS); const m = S&&S.map||NONE; if (m===now) return; now = m; P.key = Object.keys(m).sort().map(k => k+m[k]).join(); for (const k in UNIT) { const U = UNIT[k], r = turnOf(m,k); U.move.forEach((o,i) => { const h = U.home[i]; o.rt = r; if (h.x0!==undefined) Object.assign(o,trr(m,k,h)); else if (h.x!==undefined) Object.assign(o,tr(m,k,h.x,h.z)); if (h.w) { o.w = r%2?h.d:h.w; o.d = r%2?h.w:h.d; } }); } }
  const built = (S,k) => k==='coop'||k==='maiz0' ? true : k==='sheep' ? S.pen>0 : k==='bee' ? S.bees.length>0 : k==='obrador' ? S.obrador>0 : k==='maiz1' ? S.tiles.length>=24 : k==='maiz2' ? S.tiles.length>=36 : UNIT[k].fab ? S.fab[k].on>0 : S.herd[k].on>0;
  // Lo que hay en la finca: lo construido y el hueco reservado de lo que falta
  const here = (S,k) => UNIT[k].fab ? !!S.fab&&S.fab[k].on>0 : k==='obrador' ? S.sur>0 : DATA.herd[k] ? S[DATA.herd[k].land]>0 : true, list = S => Object.keys(UNIT).filter(k => here(S,k));
  // Lo que no se mueve: tiendita, casa, granero con su puerta, tablón y estanque
  const FIX = [{x0:-30,x1:40,z0:-20,z1:-4.4},{x0:-10.4,x1:-3.2,z0:10.4,z1:14.1},{x0:-7.2,x1:-5,z0:14,z1:15.4},{x0:-3.9,x1:-1.9,z0:13.8,z1:15.7},{x0:-14.2,x1:-9.4,z0:6.2,z1:10.8}];
  const hit = (a,b,g) => a.x0-g<b.x1&&a.x1+g>b.x0&&a.z0-g<b.z1&&a.z1+g>b.z0;
  const depth = S => S.dehesa?56.8:S.sur?35.3:16.3, right = (S,z0,z1) => LANDS.every(L => z1<=L.z0||z0>=L.z1||S[L.k]) ? EAST+.2 : 14.4;
  const inLand = (S,r) => r.x0>=-14.3&&r.z0>=-4.4&&r.z1<=depth(S)&&r.x1<=right(S,r.z0,r.z1);
  const points = (S,map) => list(S).flatMap(k => pts(map,k).map(p => ({...p,k})));
  const fixedPts = S => [DOOR.barn,DOOR.house,POS.board,POS.kennel,POS.stall,POS.start,...(S.sur?[]:[SITES.sur]),...(S.sur&&!S.dehesa?[SITES.dehesa]:[]),SITES.este,SITES.vivero,SITES.talleres].map(p => ({x:p.x,z:p.z+(p===DOOR.barn?.35:0)}));
  const inR = (p,r,g) => p.x>r.x0-g&&p.x<r.x1+g&&p.z>r.z0-g&&p.z<r.z1+g;
  // ¿Cabe ahí, sin mirar aún si se puede llegar? Devuelve con quién choca
  function clash(S,map,k,skip) {
    P.paso = 0; const r = rect(map,k), F = full(map,k); if (!inLand(S,r)) return 'fuera'; if (FIX.some(f => hit(r,f,0))) return 'fijo'; const mine = pts(map,k);
    for (const q of list(S)) { if (q===k||skip&&skip.includes(q)) continue; const s = rect(map,q); if (hit(F,full(map,q),-.05)) return q; if (!UNIT[q].blanda&&mine.some(p => inR(p,s,.45))||!UNIT[k].blanda&&pts(map,q).some(p => inR(p,r,.45))) { P.paso = 1; return q; } }
    if (plantado(S).some(t => inR(t,r,.5)||mine.some(p => Math.hypot(p.x-t.x,p.z-t.z)<.7))) return 'arbol'; if (!UNIT[k].blanda&&fixedPts(S).some(p => inR(p,r,.6))) return 'fijo'; return mine.some(p => FIX.some(f => f.z1>-4&&inR(p,f,.2))||!inLand(S,{x0:p.x,x1:p.x,z0:p.z,z1:p.z})) ? 'fuera' : null;
  }
  const pon = (x,z,r) => r ? [+x.toFixed(2),+z.toFixed(2),r] : [+x.toFixed(2),+z.toFixed(2)];
  // Primer hueco donde cabe, lo más cerca posible de donde estaba
  function spot(S,map,k) { const r = rect(map,k), cx = r.x0, cz = r.z0, [ox,oz,g] = off(map,k), L = []; for (let x=-14.2;x<EAST;x+=1) for (let z=-4;z<depth(S);z+=1) L.push([x,z,Math.hypot(x-cx,z-cz)]); L.sort((a,b) => a[2]-b[2]); for (const [x,z] of L) { const m = {...map,[k]:pon(Math.round((x-cx+ox)*2)/2,Math.round((z-cz+oz)*2)/2,g)}; if (!clash(S,m,k)) return m; } return null; }
  // ¿Se puede poner k ahí? Si pisa el hueco reservado de algo sin construir, ese hueco se busca otro sitio
  // Devuelve también con quién choca (q), para poder señalarlo
  function check(S,k,dx,dz,r=turnOf(S.map,k)) {
    if (UNIT[k].fab&&!S.fab[k].on) S = {...S, fab:{...S.fab,[k]:{...S.fab[k],on:1}}}; // aún sin comprar: se prueba como si ya estuviera
    { const o = off(S.map,k); if (built(S,k)&&here(S,k)&&o[0]===dx&&o[1]===dz&&(o[2]||0)===r) return {ok:1,map:S.map}; } // donde ya está, siempre vale
    let map = {...S.map,[k]:pon(dx,dz,r)}; const moved = []; for (let i=0;i<6;i++) { const c = clash(S,map,k,moved); if (!c) break; if (c==='fuera') return {ok:0,why:'Fuera de tu terreno'}; if (c==='arbol') return {ok:0,why:S.trees.length<plantado(S).length ? 'Hay un árbol o un adorno' : 'Hay un árbol'}; if (c==='fijo') return {ok:0,why:'Ahí no cabe'}; if (built(S,c)) return {ok:0,q:c,why:(P.paso?'Quedaría sin paso junto a: ':'Choca con: ')+UNIT[c].n.toLowerCase()}; moved.push(c); }
    for (const q of moved) { const m = spot(S,map,q); if (!m) return {ok:0,why:'Falta terreno para '+UNIT[q].n.toLowerCase()}; map = m; }
    if (!P.reach({...S,map,wallsOf:null},[...points(S,map),...fixedPts(S)],S)) return {ok:0,why:'Taparía un paso'}; return {ok:1,map};
  }
  // Primer sitio válido para algo nuevo, cerca de un punto. Mejor sin apartar huecos reservados
  function first(S,k,p) {
    const h = UNIT[k].r, L = [], T = {...S, fab:{...S.fab,[k]:{...S.fab[k],on:1}}}; for (let x=-14;x<EAST;x++) for (let z=-4;z<depth(S);z++) L.push([x,z,Math.hypot(x+(h.x1-h.x0)/2-p.x,z+(h.z1-h.z0)/2-p.z)]); L.sort((a,b) => a[2]-b[2]);
    for (const loose of [0,1]) { let n = 0; for (const [x,z] of L) { const d = [x-h.x0,z-h.z0], c = clash(T,{...S.map,[k]:d},k); if (c&&(!loose||['fuera','fijo','arbol'].includes(c)||built(S,c))) continue; if (++n>30) break; if (check(S,k,d[0],d[1]).ok) return d; } } return null;
  }
  // Mueve algo con sus animales dentro. Los empleados sueltan lo que hacían y vuelven a pensar por dónde ir
  function put(S,k,dx,dz,r) {
    const c = check(S,k,dx,dz,r); if (!c.ok) return false; const L = folk(S,k); carry(L,k,S.map,c.map); for (const o of L) o.tx = null; S.map = c.map; use(S); for (const w of S.staff) { w.act = null; w.job = null; w.path = []; w.wait = .4; w.home = 0; } S.wallsOf = null; const q = rect(c.map,k); S.ev.push({k:'puesto', id:k, x:(q.x0+q.x1)/2, z:(q.z0+q.z1)/2}); return true;
  }
  // ¿Está libre un punto de la finca? g: margen. Lo usan los adornos y sirve para plantar o para que alguien aparezca
  function free(S,x,z,g=.6,pts=1) { const p = {x,z}; return inLand(S,{x0:x,x1:x,z0:z,z1:z})&&!FIX.some(f => inR(p,f,g*.5))&&!list(S).some(k => inR(p,rect(S.map,k),g))&&!(pts&&[...points(S,S.map),...fixedPts(S)].some(q => Math.hypot(q.x-x,q.z-z)<.7+g))&&!plantado(S).some(t => Math.hypot(t.x-x,t.z-z)<g+.7); }
  // Plantar o mover un árbol: n es el que se mueve, si ya existía
  function tree(S,x,z,n=-1) { const o = {...S,trees:S.trees.filter((_,i) => i!==n)}; if (!inLand(S,{x0:x,x1:x,z0:z,z1:z})) return 'Fuera de tu terreno'; if (!free(o,x,z,.8)) return 'Ahí no cabe'; return P.reach({...o,trees:[...o.trees,{x,z}]},[...points(S,S.map),...fixedPts(S)],S) ? '' : 'Taparía un paso'; }
  // Caminos: una baldosa por metro. No estorban a nada: si encima se pone un edificio, siguen debajo
  const baldosa = (x,z) => (Math.floor(x)+15)+(Math.floor(z)+10)*50, sitioBaldosa = k => ({x:k%50-15+.5,z:Math.floor(k/50)-10+.5});
  const cabeBaldosa = (S,k) => { const p = sitioBaldosa(k); return inLand(S,{x0:p.x,x1:p.x,z0:p.z+.4,z1:p.z})&&!FIX.some((f,i) => i!==2&&i!==3&&inR(p,f,0))&&!list(S).some(q => built(S,q)&&!UNIT[q].blanda&&inR(p,rect(S.map,q),0)); };
  // Poner o mover un adorno: mismas reglas que un árbol
  function adorno(S,x,z,n=-1) { return tree({...S,v2:{...S.v2,puestos:S.v2.puestos.filter((_,i) => i!==n)}},x,z); }
  function treeSpot(S,p,n,f=tree) { const L = []; for (let x=-14;x<EAST;x++) for (let z=-4;z<depth(S);z++) L.push([x,z,Math.hypot(x-p.x,z-p.z)]); L.sort((a,b) => a[2]-b[2]); for (const [x,z] of L) if (!f(S,x,z,n)) return {x,z}; return null; }
  // Una partida guardada con un reparto imposible vuelve al de siempre
  // Se es blando con lo que ya estaba puesto: las medidas han cambiado de una versión a otra y nadie debe perder su reparto
  const encima = (S,m,k) => { const r = rect(m,k), s = {x0:r.x0+.35,x1:r.x1-.35,z0:r.z0+.35,z1:r.z1-.35}; return !inLand(S,s)||FIX.some(f => hit(s,f,-.2))||list(S).some(q => q!==k&&!UNIT[q].fab&&hit(s,rect(m,q),-.35)); };
  function clean(S) { const m = {}; for (const k in S.map) { const v = S.map[k]; if (UNIT[k]&&Array.isArray(v)&&(v.length===2||v.length===3&&UNIT[k].giros.includes(v[2]))&&v.every(n => Number.isFinite(n)&&Math.abs(n)<90)&&(v[0]||v[1]||v[2])) m[k] = pon(...v); } S.map = Object.keys(m).some(k => !UNIT[k].fab&&here(S,k)&&encima(S,m,k)) ? {} : m; const puestos = []; for (const k of FABS) if (here(S,k)) { if (m[k]) S.map[k] = m[k]; const r = rect(S.map,k); if (encima(S,S.map,k)||puestos.some(q => hit(r,rect(S.map,q),-.35))) S.map = spot(S,S.map,k)||S.map; puestos.push(k); } }
  return Object.assign(P,{baldosa, sitioBaldosa, cabeBaldosa, at, box, hm, gate, pts, folk, carry, turnOf, first, tree, adorno, treeSpot, use, off, rect, full, built, here, list, check, put, free, clean, spot, clash, depth, home:() => use(null)});
})();
// Nidos del gallinero, pegados a la valla del fondo derecho: 3, 5 y 8 según lo ampliado que esté. En cada uno caben 5 huevos
const NEST = {n:[3,5,8], per:5, at(S,i) { return Place.at('coop',Place.hm(DATA.coop[S.coop]).x1-.72,Place.hm(POS.henHouse).z+(S.coop>1?-.95:1.35)+i*.98); }, slot(S,j) { const p = NEST.at(S,j/NEST.per|0), k = j%NEST.per, a = k*1.57+.6; return k<4 ? {x:p.x+Math.sin(a)*.17, z:p.z+Math.cos(a)*.17} : {x:p.x, z:p.z, up:1}; }};
const TILE = 1.2, WORLD = {x0:-14.2,x1:14.2,z0:-9.2,z1:16};
const Sim = (() => {
  const R = Math.random, hyp = (x,z) => Math.sqrt(x*x+z*z), clamp = (v,a,b) => v<a?a:v>b?b:v;
  const near = (a,b,r) => (a.x-b.x)**2+(a.z-b.z)**2 < r*r;
  const KINDS = Object.keys(DATA.goods), sum = o => KINDS.reduce((t,g) => t+(o[g]||0),0);
  const sk = (S,k) => DATA.skill[k].v[S.skill[k]], tool = (S,k) => DATA.tool[k].v[S.tool[k]], on = (S,b) => (S.buff[b]||0)>S.t;
  const freshFab = () => Object.fromEntries(FABS.map(k => [k,{on:0,rec:0,in:{},out:{},hang:[],t:0,run:0,idle:0,vel:0,esp:0,wait:0}]));
  const freshOwn = () => Object.fromEntries(Object.keys(DATA.own).map(h => [h,Object.fromEntries(DATA.own[h].up.map(u => [u.id,0]))]));
  const penCap = (S,h) => (h==='sheep'?DATA.sheep.cap:DATA.herd[h].cap)+DATA.pen.esp.v[S.up[h].esp], brio = (S,h) => 1+S.up[h].com*DATA.pen.brio/100, foodCap = (S,h) => Math.round((DATA.pen.food[h]||DATA.pen.food.other)*DATA.pen.com.v[S.up[h].com]);
  // Mejoras propias de cada animal
  const OWN = {}; for (const h in DATA.own) { OWN[h] = {}; for (const u of DATA.own[h].up) { if (u.k) { u.v = DATA.ownk[u.k].v; u.f = DATA.ownk[u.k].f; } OWN[h][u.id] = u; } }
  const ow = (S,h,id) => OWN[h][id] ? OWN[h][id].v[S.own[h][id]] : 0, ANIMAL = {egg:'hen',wool:'sheep',honey:'bee',meat:'pig',chorizo:'pig',milk:'cow',cheese:'goat',gmilk:'goat',qegg:'quail',jamon:'iber',perdiz:'perdiz',pavo:'pavo',buey:'ox',yogur:'cow',monte:'goat',jersey:'sheep',manta:'sheep',bizcocho:'hen',curado:'pig',reserva:'iber',escabeche:'perdiz'};
  const mastNeed = (h,l) => Math.max(1,Math.round(DATA.mast.at[l]*DATA.mast.rate[h])), careOf = (S,h) => Math.floor((S.care&&S.care[h]||0)*DATA.mast.rate[h]*.25), mast = (S,h) => { const n = S.st[DATA.mast.st[h]]+careOf(S,h); let l = 0; while (l<DATA.mast.at.length-1&&n>=mastNeed(h,l+1)) l++; return l; };
  const mastInfo = (S,h) => { const l = mast(S,h), n = S.st[DATA.mast.st[h]]+careOf(S,h), max = l>=DATA.mast.at.length-1, a = l?mastNeed(h,l):0; return {l, max, p:max?1:(n-a)/(mastNeed(h,l+1)-a)}; };
  const has1 = (S,h) => h==='hen' ? true : h==='sheep' ? S.pen>0 : h==='bee' ? S.bees.length>0 : S.herd[h].on>0;
  // Qué cuesta el siguiente nivel de una mejora propia y qué nivel del animal pide. Las cortas dan saltos más grandes
  // Aspecto de un edificio, de 0 a 3, según lo mejorado que está. Al pasar de uno a otro se reforma a la vista. Agrandarlo pesa más que lo demás
  const OBRA = {coop:[3,8,16], pen:[2,7,15], fab:[2,4,7], bee:[2,6,12], obrador:[1,2,4], granero:[1,2,3,4,5]}, OBRAN = {coop:['Cabaña de paja','Gallinero de madera','Gallinero de piedra','Palacio de las gallinas'], pen:['Cobertizo de paja','Establo de madera','Establo de piedra','Gran establo'], telar:['Cabaña del telar','Carpa del telar','Carpa de los tintes','Casa de la moda'], horno:['Molino de madera','Molino encalado','Molino de piedra','Gran tahona'], conservas:['Prensa y tonel','Tonel pintado','Prensa de piedra','Gran conservera'], queseria:['Cueva de quesos','Cueva encalada','Cueva de piedra','Gran quesería'], sierra:['Secadero de tablas','Secadero de pizarra','Secadero de piedra','Gran secadero'], bee:['Colmenar','Colmenar pintado','Colmenar cubierto','Jardín de las abejas'], obrador:['Obrador','Obrador de piedra','Obrador ampliado','Gran obrador'], granero:['Granero','Granero con cobertizo','Granero con silo','Granero con silo alto','Granero de dos plantas','Gran granero']};
  const tot = o => Object.values(o).reduce((a,b) => a+b,0);
  function look(S,id) {
    if (id==='casa') { const f = S.casa.f, n = Casa.F[f+1]; return {t:f, n:Casa.F[f].n, next:n&&n.n, p:1, max:Casa.F.length-1}; }
    const k = id==='hen' ? 'coop' : id==='sheep'||DATA.herd[id] ? 'pen' : UNIT[id]&&UNIT[id].fab ? 'fab' : id; if (!OBRA[k]) return null;
    const n = k==='coop' ? S.coop*3+tot(S.own.hen) : k==='pen' ? S.up[id].esp*3+S.up[id].com+tot(S.own[id]) : k==='fab' ? S.fab[id].vel+S.fab[id].esp : k==='bee' ? tot(S.own.bee) : k==='obrador' ? S.up.obrador : S.tool.estante, L = OBRA[k], t = L.filter(v => n>=v).length, a = t ? L[t-1] : 0;
    const N = OBRAN[k==='fab'?id:k]; return {t, n:N[t], next:N[t+1], p:t<L.length ? (n-a)/(L[t]-a) : 1, max:L.length};
  }
  function ownInfo(S,h,id) { const u = OWN[h][id], l = S.own[h][id], n = u.v.length-1; if (l>=n) return {own:id, u, l, n, now:u.v[l]}; const need = Math.ceil((l+1)*DATA.ownk.top/n); return {own:id, u, l, n, now:u.v[l], next:u.v[l+1], need, open:mast(S,h)>=need, c:cost(S,Math.round(DATA.own[h].base*Math.pow(DATA.ownk.grow,need-1)/10)*10)}; }
  function ownUp(S,h,id) { const i = ownInfo(S,h,id); if (i.c===undefined||!i.open||!has1(S,h)||S.cash<i.c) return false; S.cash -= i.c; S.own[h][id]++; S.st.own++; xp(S,20+i.need*10); act(S,'build',1.1,{lock:1,...(PADS[h]||{})}); S.ev.push({k:'built', id:h, ...(PADS[h]||PADS.coop)}); return true; }
  // Avisa cuando un animal sube de nivel, con premio
  // don: lo que ya ha aprendido un animal. r, q y e multiplican; x suma. has: si tienes esa carta. mile: si una habilidad ha llegado a su nivel especial
  function don(S,h,k) { const l = mast(S,h), D = DATA.don[h]; for (let i=0;i<2;i++) if (l>=DATA.donAt[i]&&D[i][k]) return D[i][k]; return k==='x'||k==='home' ? 0 : 1; }
  const has = (S,c) => S.cartas.includes(c), mile = (S,k) => S.skill[k]>=DATA.hitoAt, rch = S => has(S,'brazos') ? 1.9 : 1;
  // Las tres cartas que tocan ahora, o null. Se guardan, para que no cambien al cerrar y abrir
  function deal(S) {
    if (S.mano) return S.mano; if (!got(S,'perro')||S.t<(S.cartaT||0)||DATA.cartaAt.filter(l => l<=S.lvl).length<=S.cartas.length) return null;
    const L = Object.keys(DATA.carta).filter(c => !has(S,c)&&(c!=='farol'||got(S,'empleado'))&&(c!=='silbato'||S.pen)); if (!L.length) return null; return S.mano = L.sort(() => R()-.5).slice(0,3);
  }
  function takeCard(S,c) { if (!S.mano||!S.mano.includes(c)) return false; S.cartas.push(c); S.mano = null; S.cartaT = S.t+150; xp(S,30); return true; }
  function masts(S) { for (const h in DATA.own) { const l = mast(S,h); if (l>(S.mast[h]||0)) { S.mast[h] = l; if (!has1(S,h)) continue; const n = Math.round(DATA.own[h].base*Math.pow(1.6,l-1)*DATA.mast.pay/5)*5; gain(S,n); xp(S,15*l); S.ev.push({k:'mast', h, l, n}); } } }
  // Partidas de antes de las mejoras propias: lo que ya tenían pagado pasa a su sitio y los puntos de la habilidad que cambia vuelven
  const freshLand = () => DATA.plots.map(() => ({abono:0, semilla:0}));
  // Mejoras de una tierra
  function landInfo(S,i,k) { const T = DATA.tierra[k], l = S.tierra[i][k]; return {land:i, k, T, l, n:T.c.length, now:T.v[l], next:T.v[l+1], c:T.c[l]===undefined ? undefined : cost(S,T.c[l])}; }
  function landUp(S,i,k) { i = +i; if (S.tiles.length<=i*12) return false; const u = landInfo(S,i,k), s = SITES['campo'+(i||'')]; if (u.c===undefined||S.cash<u.c) return false; S.cash -= u.c; S.tierra[i][k]++; S.st.tool++; xp(S,10+u.l*10); act(S,'build',1.1,{lock:1,x:s.x,z:s.z-1}); S.ev.push({k:'built', id:'campo', x:DATA.plots[i].x+1.8, z:DATA.plots[i].z+1.2}); return true; }
  function modern(S) {
    // El abono era uno para todos los maizales: quien lo tenía lo conserva en cada tierra, también en las que abra después
    if (!S.tierra) { S.tierra = freshLand(); for (const t of S.tierra) t.abono = S.tool&&S.tool.abono||0; }
    // La experiencia por nivel subió: quien ya jugaba conserva su nivel, sus puntos y lo llena que tenía la barra
    if (!S.cv) { const l = S.lvl||1; S.xp = Math.floor(Math.min(.99,(S.xp||0)/(Math.round((30+28*Math.pow(l,1.35))/5)*5))*DATA.need(l)); S.cv = 1; }
    if (S.own) return S; S.own = freshOwn(); S.mast = {}; for (const k of ['pack','barn','shop']) S[k] = {...zero(),...S[k]}; const st = S.st; st.own ||= 0; st.goat ||= Math.floor((st.milk||0)*.6/2); st.cow ||= S.herd&&S.herd.cow.on ? Math.floor((st.milk||0)*.4/5) : 0; st.big ||= 0; st.yoke ||= 0; st.gmilk ||= 0; st.flee ||= 0; st.run ||= 0;
    for (const h of ['sheep',...HERDS]) if (S.up&&S.up[h]) { S.own[h].ritmo = Math.min(8,S.up[h].hab*2); S.up[h].hab = 0; } if (S.tool&&S.tool.nidal) { S.own.hen.ritmo = S.tool.nidal*2; S.tool.nidal = 0; } if (S.skill&&S.skill.animal) { S.points += S.skill.animal; S.skill.animal = 0; }
    for (const h in DATA.own) S.mast[h] = mast(S,h); return S;
  }
  const night = S => S.clock>=DATA.day.len, DAY = DATA.day.len+DATA.day.night;
  const pace = S => S.seen.includes('mimos') ? DATA.pace : 1;
  const cap = S => sk(S,'fuerza')+tool(S,'cesta')+(S.cartas.includes('carretilla')?DATA.carro:0), load = S => sum(S.pack), coop = S => DATA.coop[S.coop], stall = S => DATA.stall[S.stall], stored = S => sum(S.barn), barnCap = S => tool(S,'estante'), vatMax = S => DATA.hold[Math.min(2,S.up.obrador)], gourmet = S => DATA.gourmet.lv[S.gourmet]||DATA.gourmet.lv[1], gourX = (S,i) => { const n = gourmet(S).slots; return 12.2+(i-(n-1)/2)*Math.min(1.3,4.2/(n-1)); };
  const troughCap = S => tool(S,'comedero'), basketCap = S => Math.min(S.hens.length*6,DATA.hold[S.coop]), /* lo que vale una cosa tuya con lo que han mejorado sus animales, sin contar el precio que pongas */ base = (S,g) => { const h = ANIMAL[g]; return DATA.goods[g].p*(h ? 1+(mast(S,h)*DATA.mast.bonus+(S.esp&&S.esp[h]?ESP[S.esp[h]-1]*100:0)+(['meat','gmilk'].includes(g)?0:ow(S,h,'precio')))/100 : 1); }, price = (S,g) => Math.max(1,Math.round(base(S,g)*DATA.price[S.price].k*(1+(S.cura&&S.cura[g]||0)))), layTime = S => (pace(S)<1?35:17)*(1+DATA.crowd*Math.max(0,S.hens.length-4))*ow(S,'hen','ritmo')/pace(S)/(1+S.tool.comedero*DATA.pen.brio/100), growTime = (S,i=0) => DATA.tierra.abono.v[S.tierra[i].abono]*(S.pueblo&&S.pueblo.vent?.85:1)*sk(S,'verde')/pace(S)*(1-S.bees.length*ow(S,'bee','polen')/100), charm = S => 1+sk(S,'labia')/100;
  // ---- Talleres ----
  const recOf = (S,k) => DATA.fab[k].rec[S.fab[k].rec], fabEsp = (S,k) => DATA.fab[k].up.v[S.fab[k].esp], fabHold = (S,k) => DATA.fabHold[S.fab[k].vel];
  // Las recetas que sacan algo del mostrador gourmet esperan a tenerlo
  const recOpen = (S,k,i) => !DATA.goods[DATA.fab[k].rec[i].out].gour||S.gourmet>0;
  // El color que se lleva hoy. Lo tejido con él se queda con su valor, aunque mañana se lleve otro
  const TINTES = Object.keys(DATA.tinte), moda = S => TINTES[(S.dia*2+1)%TINTES.length];
  function tinte(S,c) { const f = S.fab.telar; if (!DATA.tinte[c]||f.tinte===c) return false; f.tinte = c; return true; }
  // Lo bueno que ha salido cada cosa se guarda como la media de todo lo que tienes de ella
  const mezcla = (S,g,n,b) => { const q = S.pack[g]+S.barn[g]+S.shop[g]+FABS.reduce((a,k) => a+(S.fab[k].out[g]||0),0)+S.staff.reduce((a,w) => a+(w.pack[g]||0),0); S.cura[g] = ((S.cura[g]||0)*q+b*n)/(q+n); };
  // Lo que falta para la siguiente tanda, lo que se puede dejar ahora y lo que hay para recoger
  const fabLack = (S,k) => { const f = S.fab[k], r = recOf(S,k); if (DATA.fab[k].hang) return f.hang.length<fabEsp(S,k) ? Object.keys(r.in)[0] : null; return Object.keys(r.in).find(g => (f.in[g]||0)<r.in[g])||null; };
  const fabTakes = (S,k,g) => { const f = S.fab[k]; return DATA.fab[k].rec.some((r,i) => r.in[g]&&(i===f.rec||recOpen(S,k,i)))&&(DATA.fab[k].hang ? f.hang.length<fabEsp(S,k) : (f.in[g]||0)<fabHold(S,k)); };
  const hangT = (k,o) => DATA.fab[k].rec.find(r => r.in[o.g]).t, hung = (S,k,o) => o.d>=hangT(k,o)*(1+S.fab[k].wait);
  const fabOut = (S,k) => { const f = S.fab[k]; return DATA.fab[k].hang ? f.hang.filter(o => hung(S,k,o)).length : sum(f.out); };
  function fabPut(S,k,g) { const f = S.fab[k]; if (DATA.fab[k].hang) f.hang.push({g,d:0}); else f.in[g] = (f.in[g]||0)+1; f.idle = 0; }
  // Coge una pieza hecha y devuelve cuál. Lo curado vale más cuanto más ha colgado: se guarda la media de lo que tienes
  function fabTake(S,k) {
    const f = S.fab[k]; if (!DATA.fab[k].hang) { const g = Object.keys(f.out).find(g => f.out[g]>0); if (g) { f.out[g]--; if (k==='horno') mezcla(S,g,1,f.hot>0 ? DATA.reciente.v : 0); } return g; }
    const i = f.hang.findIndex(o => hung(S,k,o)); if (i<0) return null; const o = f.hang.splice(i,1)[0], g = DATA.fab[k].rec.find(r => r.in[o.g]).out; mezcla(S,g,1,Math.min(.7,(o.d/hangT(k,o)-1)*.35)); return g;
  }
  let quiet = 0; const fabMade = (S,k,g,n) => { S.st[g] += n; S.st.fab += n; xp(S,Math.max(4,Math.round(DATA.goods[g].p*n/22))); if (!quiet) S.ev.push({k:'hecho', id:k, g, n, ...rel(FAB[k],1,-2)}); };
  const tandas = (S,k,i) => { const f = S.fab[k], r = DATA.fab[k].rec[i], room = Math.floor((fabHold(S,k)-sum(f.out))/r.n); return Math.max(0,Math.min(k==='horno' ? fabEsp(S,k) : 1,room,...Object.keys(r.in).map(g => Math.floor((f.in[g]||0)/r.in[g])))); };
  // ¿Va a llegar lo que le falta a la receta elegida? Lo trae su empleado del granero o lo llevas tú encima y estás al lado
  const viene = (S,k) => { const f = S.fab[k], r = recOf(S,k), w = S.staff.find(w => w.k==='f_'+k), yo = near(S.p,FAB[k],2); return Object.keys(r.in).every(g => { const n = r.in[g]-(f.in[g]||0); return n<=0||(w ? w.pack[g]+Math.max(0,team.spare(S,g)) : 0)+(yo ? S.pack[g] : 0)>=n; }); };
  // La receta que toca ahora: la tanda empezada se acaba, luego manda la elegida y, si a esa le falta género, cualquier otra para la que haya
  function recNow(S,k) {
    const f = S.fab[k], F = DATA.fab[k], A = f.now===undefined||!F.rec[f.now] ? f.rec : f.now; if (F.hang) return f.rec; if (f.t>0&&tandas(S,k,A)>0) return A; if (tandas(S,k,f.rec)>0) return f.rec;
    const L = F.rec.map((r,i) => i).filter(i => i!==f.rec&&recOpen(S,k,i)&&tandas(S,k,i)>0); return L.length&&(f.idle>20||(f.idle>2||A!==f.rec)&&!viene(S,k)) ? L.includes(A) ? A : L[0] : f.rec;
  }
  const recIng = (S,k) => DATA.fab[k].rec[recNow(S,k)], fabLots = (S,k) => tandas(S,k,recNow(S,k));
  const helping = (S,k) => k==='conservas'&&!quiet&&!S.room&&S.fab[k].on&&near(S.p,FAB[k],1.1)&&fabLots(S,k)>0;
  const fabSpeed = (S,k) => 1/DATA.fabv[S.fab[k].vel]*(k==='queseria' ? 1+Math.min(S.fab[k].run*10,fabEsp(S,k))/100 : 1)*(helping(S,k) ? fabEsp(S,k) : 1);
  function fabs(S,dt) {
    for (const k of FABS) { const f = S.fab[k]; if (!f.on) continue; const v = dt*pace(S)*fabSpeed(S,k); if (f.hot>0) f.hot -= dt; if (k==='telar'&&S.staff.some(w => w.k==='f_telar'&&w.lvl>2)) f.tinte = moda(S);
      if (DATA.fab[k].hang) { for (const o of f.hang) { const T = hangT(k,o)*(1+f.wait), was = o.d<T; o.d = Math.min(o.d+v,hangT(k,o)*3); if (was&&o.d>=T) { const r = DATA.fab[k].rec.find(r => r.in[o.g]); fabMade(S,k,r.out,1); } } continue; }
      const i = recNow(S,k), r = DATA.fab[k].rec[i], n = tandas(S,k,i); if (n&&i!==(f.now===undefined?f.rec:f.now)) f.t = 0; if (n) f.now = i; if (!n) { if ((f.idle += dt)>25) f.run = 0; continue; } f.idle = 0;
      if ((f.t += v)<r.t) continue; f.t = 0; f.run++; for (const g in r.in) f.in[g] -= r.in[g]*n; if (k==='telar') mezcla(S,r.out,r.n*n,f.tinte===moda(S) ? fabEsp(S,k)/100 : 0); if (k==='horno') f.hot = DATA.reciente.t; f.out[r.out] = (f.out[r.out]||0)+r.n*n; fabMade(S,k,r.out,r.n*n);
    }
  }
  // Cómo va un trabajo: u, por dónde va la tanda; t, segundos que le faltan; n, tandas que quedan con lo que hay; T, segundos hasta acabarlas; y si está parado, por qué (falta algo o no cabe)
  const vatV = S => pace(S)/DATA.pen.obrador.v[S.up.obrador];
  function vatVa(S,k) { const V = DATA.vat[k], v = S.ob[k], n = Math.max(0,Math.min(Math.floor(v.a/V.need),vatMax(S)-v.b)), t = (V.t-v.t)/vatV(S); return {n, u:Math.min(1,v.t/V.t), t, T:n ? t+(n-1)*V.t/vatV(S) : 0, out:v.b, g:V.b, lleno:v.b>=vatMax(S), falta:v.a<V.need ? [V.a,V.need-v.a] : null}; }
  function fabVa(S,k) {
    const f = S.fab[k], F = DATA.fab[k], r = recIng(S,k), v = pace(S)*fabSpeed(S,k), out = fabOut(S,k);
    if (F.hang) { const L = f.hang.filter(o => !hung(S,k,o)).map(o => { const T = hangT(k,o)*(1+f.wait); return {t:(T-o.d)/v,u:o.d/T}; }).sort((a,b) => a.t-b.t); return {n:L.length, u:L.length?L[0].u:0, t:L.length?L[0].t:0, T:L.length?L[L.length-1].t:0, out, g:r.out, lleno:!L.length&&out>0, falta:L.length||out ? null : [Object.keys(r.in)[0],1]}; }
    const lot = fabLots(S,k), hay = Math.min(...Object.keys(r.in).map(g => Math.floor((f.in[g]||0)/r.in[g]))), n = Math.max(0,Math.min(hay,Math.floor((fabHold(S,k)-sum(f.out))/r.n))), g = fabLack(S,k), t = (r.t-f.t)/v;
    return {n, u:Math.min(1,f.t/r.t), t, T:n ? t+(Math.ceil(n/Math.max(1,lot))-1)*r.t/v : 0, out, g:r.out, lleno:hay>0&&!n, falta:g&&r.in[g] ? [g,r.in[g]-(f.in[g]||0)] : null};
  }
  // Mejoras de un taller y cambio de receta. Lo que quede dentro de la otra receta se guarda para cuando vuelvas a ella
  function fabInfo(S,k,u) { const f = S.fab[k], F = DATA.fab[k], C = DATA.fabk[u], l = f[u], V = u==='vel' ? DATA.fabv : F.up.v; return {fab:k, fu:u, l, n:C.length, now:V[l], next:V[l+1], c:C[l]===undefined ? undefined : cost(S,Math.round(F.c*C[l]/10)*10)}; }
  function fabUp(S,k,u) { const i = fabInfo(S,k,u); if (!S.fab[k].on||i.c===undefined||S.cash<i.c) return false; S.cash -= i.c; S.fab[k][u]++; S.st.tool++; S.st.vel++; xp(S,25+i.l*25); act(S,'build',1.1,{lock:1,...rel(FAB[k],1,-2)}); S.ev.push({k:'built', id:k, ...rel(FAB[k],1,-1.6)}); return true; }
  function recipe(S,k,i) { const f = S.fab[k]; if (!DATA.fab[k].rec[i]||!recOpen(S,k,i)||f.rec===i) return false; f.rec = i; f.now = undefined; f.t = 0; f.run = 0; return true; }
  const fabWait = (S,k,n) => { S.fab[k].wait = Math.max(0,Math.min(2,n)); };
  const uid = () => Array.from({length:10},() => Math.floor(Math.random()*36).toString(36)).join(''); // cada animal lleva el suyo: así uno que va al pueblo y vuelve nunca se repite
  const AWAY = {x:999,z:999}, hero = S => S.room ? AWAY : S.p;
  function xp(S,n) { S.xp += on(S,'xp') ? n*2 : n; while (S.xp>=DATA.need(S.lvl)) { S.xp -= DATA.need(S.lvl); S.lvl++; S.points++; S.ev.push({k:'level', n:S.lvl}); } }
  const tileAt = i => { const p = DATA.plots[i/12|0], k = i%12; return rel(p,(k%4)*TILE,(k/4|0)*TILE); };
  const newHen = (S,age) => { const c = coop(S); return {x:c.x0+1+R()*3, z:c.z0+2+R()*3, a:R()*6.3, tx:null, tz:null, w:R()*3, age, prog:R()*.6, pet:R()*10, k:Math.floor(R()*3), eat:0}; };

  const zero = () => Object.fromEntries(KINDS.map(g => [g,0]));
  function fresh(now) {
    const S = {v:1, cv:1, cartas:[], mano:null, cartaT:0, care:{}, fab:freshFab(), cura:{},  tierra:freshLand(),  map:{}, caminos:{v:0,c:{}}, casa:Casa.NEW(), trees:[], este:0, este2:0, este3:0, at:now, t:0, clock:40, dia:1, hoy:null, cash:0, p:{...POS.start,a:0}, pack:zero(), look:{sex:'m',skin:1,hair:1,ropa:0}, made:0, skill:{fuerza:0,piernas:0,animal:0,verde:0,labia:0,reclamo:0,trato:0,obra:0,suerte:0}, tool:{cesta:0,comedero:0,abono:0,nidal:0,estante:0}, lvl:1, xp:0, points:0, barn:zero(), buff:{}, napAt:0, album:{}, room:null, coop:0, stall:0, price:1, hens:[], trough:0, tiles:Array.from({length:12},()=>1), eggs:[], basket:0,
      shop:zero(), coins:0, fame:50, orders:[null,null,null], ordWait:[0,0,0], gran:0, folk:[], paid:{}, goal:0, cur:'', done:[], seen:[], base:0, sur:0, obrador:0, herd:Object.fromEntries(HERDS.map(k => [k,{on:0,food:0,a:[]}])), ob:{quesera:{a:0,b:0,t:0},embutidora:{a:0,b:0,t:0},secadero:{a:0,b:0,t:0}}, dehesa:0, gourmet:0, furgo:{n:0,v:null}, up:{obrador:0, ...Object.fromEntries(['sheep',...HERDS].map(h => [h,{esp:0,com:0,hab:0}]))}, own:freshOwn(), mast:{}, cock:0, run:0, runT:0, fuga:90, oaks:OAKS.map(() => 1), sheep:[], sbr:0, found:[], bees:[], staff:[], pen:0, trough2:0, dog:null, amigo:{}, st:{...Object.fromEntries(KINDS.filter(g => DATA.goods[g].fab).map(g => [g,0])), fab:0, vel:0, trees:0,fruit:0,big:0,yoke:0,gmilk:0,own:0,goat:0,cow:0,flee:0,run:0,walk:0,corn:0,fed:0,egg:0,put:0,cash:0,hens:0,orders:0,sold:0,lost:0,gold:0,skill:0,tool:0,price:0,nap:0,meal:0,store:0,sow:0,shear:0,wool:0,dog:0,dogpet:0,heart:0,obrador:0,cheese:0,chorizo:0,milk:0,pig:0,iberico:0,ox:0,acorn:0,qegg:0,perdiz:0,pavo:0,jamon:0,gourmet:0,born:0,honey:0,house:0,barn:0,pets:0,earned:0}, sales:[]};
    for (let i=0;i<3;i++) S.hens.push(newHen(S,1));
    return wake(S);
  }
  // Lo que no se guarda
  const extra = () => typeof Extra==='undefined' ? null : Extra; // las sorpresas y los vecinos, en extra.js
  function wake(S) { modern(S); const X = extra(); if (X) X.wake(S); Casa.wake(S); S.map ||= {}; { const c = S.caminos&&S.caminos.c, o = {}; if (c&&typeof c==='object') for (const k in c) if (/^\d{1,4}$/.test(k)&&DATA.camino[c[k]]) o[k] = c[k]; S.caminos = {v:0,c:o}; } S.fab = {...freshFab(),...S.fab}; if (!DATA.tinte[S.fab.telar.tinte]) S.fab.telar.tinte = 'rojo'; S.cura ||= {}; for (const g of KINDS) for (const k of ['st','pack','barn','shop']) S[k][g] ||= 0; for (const k of ['fab','vel','mueble','giant','azahar','viajes','fiestas','viajeMax']) S.st[k] ||= 0; { const f = S.furgo&&typeof S.furgo==='object' ? S.furgo : {}, v = f.v; S.furgo = {n:clamp(f.n|0,0,DATA.furgo.lv.length-1), v:v&&DATA.furgo.sitio[v.a]&&[v.t,v.eur,v.n].every(q => Number.isFinite(q)&&q>=0) ? {a:v.a,t:Math.min(v.t,DATA.furgo.km),eur:v.eur,n:v.n,f:v.f?1:0} : null}; } for (const w of S.staff||[]) for (const g of KINDS) w.pack[g] ||= 0; S.care ||= {}; S.cartas = (S.cartas||[]).filter(c => DATA.carta[c]); if (S.mano) { S.mano = [].concat(S.mano).filter(c => DATA.carta[c]&&!S.cartas.includes(c)); if (!S.mano.length) S.mano = null; } S.trees = (S.trees||[]).filter(t => DATA.tree.k[t.k]&&Number.isFinite(t.x+t.z)&&Math.abs(t.x)<60&&Math.abs(t.z)<90).slice(0,DATA.tree.cap); Place.clean(S); Place.use(S); for (const w of S.staff) if (w.k==='buey') w.ox = {g:1,m:0,r:0,k:0,pet:1,...w.ox}; // el buey que ara no se guardaba
    if (lastHen(S)&&S.hens.length>=DATA.coop[DATA.coop.length-1].cap) { const h = S.hens.find(h => h.k<3)||S.hens[0]; if (h) { h.k = 3; meet(S,'hen',{r:2,x:h.x,z:h.z}); } }
    S.ev = []; for (const k in S.paid) S.cash += S.paid[k]; S.paid = {}; // antes se pagaba poco a poco: lo que estuviera a medias vuelve
    S.act = null; S.cool = 0; S.tick = 0; S.stand = {}; S.next = 2; S.away = 1; S.at0 = null; if (S.room) { S.room = null; S.p = {...S.out}; } S.folk = []; S.moving = 0; team.split(S); S.staff.forEach(team.wake); S.sem ||= 1+Math.floor(Math.random()*9e6); S.sexos = Array.isArray(S.sexos) ? S.sexos.filter(x => /^[a-z]+\d+[mh]$/.test(x)) : []; S.esp = S.esp&&typeof S.esp==='object' ? S.esp : {}; for (const o of [...S.hens,...S.sheep,...HERDS.flatMap(h => S.herd[h].a)]) o.u ||= uid(); for (const o of S.sheep) meet(S,'sheep',o,1); for (const h of HERDS) for (const o of S.herd[h].a) meet(S,h,o,1); for (const h of S.hens) meet(S,'hen',{r:henR(h)},1); meet(S,'hen',{r:0},1); if (S.dog) { S.dog.egg = null; Object.assign(S.dog,{x:S.p.x+.8,z:S.p.z}); } for (const h of ['hen','sheep',...HERDS]) sexar(S,h); /* de las razas que tuviste y ya no están se da por vista la hembra */ for (const f of S.found) { const h = f.replace(/\d+/,''), r = +f.replace(/\D+/,''); if (DATA.breeds[h]&&r&&DATA.breeds[h][r]&&!MH.some(x => S.sexos.includes(f+x))) S.sexos.push(f+'h'); } S.ev = S.ev.filter(e => e.k!=='pareja'); sync(S); return S; }

  // Apunta una raza en la colección; la primera vez que sale una buena da premio
  // La Araucana solo sale al comprar gallinas: si la última que cabe en la granja no la ha traído aún, es ella
  const lastHen = S => !S.found.includes('hen2')&&S.hens.length>=DATA.coop[DATA.coop.length-1].cap-1;
  // Estrellas de una raza. Cada granja tiene sus favoritas (S.sem): unas le salen cuatro veces más que otras, y así dos amigos se complementan
  const tier = r => DATA.breed.tier[r||0]||0, gusto = (S,h,r) => { const v = Math.sin((S.sem||1)*127.1+r*311.7+h.length*74.7+h.charCodeAt(0)*19.3)*43758.5453; return v-Math.floor(v)<.5 ? .4 : 1.6; };
  function sortea(S,h,t) { const L = DATA.breeds[h].map((_,r) => r).filter(r => tier(r)===t), w = L.map(r => gusto(S,h,r)*(S.found.includes(h+r)?1:1.5)); let u = R()*w.reduce((a,b) => a+b,0); for (let i=0;i<L.length;i++) if ((u -= w[i])<=0) return L[i]; return L[0]; }
  function meet(S,h,o,quiet) { const r = o.r||0, id = h+r; if (S.found.includes(id)) return; S.found.push(id); if (!r||quiet) return; const n = DATA.breed.prize[r]; gain(S,n); xp(S,tier(r)*60); S.ev.push({k:'raza', h, r, n, x:o.x, z:o.z}); }
  // Macho (s: 1) o hembra (s: 0). Todos producen igual; hacen falta los dos para criar. S.sexos apunta cuáles se han tenido de cada raza (cow6m, cow6h)
  // Lo que se compra viene del sexo que falta, así dos compras son siempre una pareja. De cada raza que ya se tenía, se reparten para que haya de los dos
  const MH = ['h','m'], mayor = o => (o.age!==undefined ? o.age : o.g??1)>=1, cuantos = (L,s) => L.filter(o => o.s===s&&!o.old).length, falta = L => cuantos(L,1)<cuantos(L,0) ? 1 : 0;
  function sexar(S,h) { const L = folkOf(S,h); for (const o of L.filter(o => o.s!==0&&o.s!==1).sort((a,b) => mayor(b)-mayor(a))) { const Q = L.filter(q => rank(h,q)===rank(h,o)&&(q.s===0||q.s===1)); o.s = cuantos(Q,0)===cuantos(Q,1) ? falta(L) : falta(Q); ficha(S,h,rank(h,o),o.s,o); } }
  // Al criar sale uno u otro, y algo más a menudo el que nunca has tenido de esa raza
  const nacido = (S,h,r) => { const f = MH.map(x => S.sexos.includes(h+r+x)); return f[0]===f[1] ? +(R()<.5) : R()<.65 ? +f[0] : +f[1]; };
  // Una raza está completa con su macho y su hembra. at: dónde se celebra; sin él, no dice nada
  const completa = (S,h,r) => MH.every(x => S.sexos.includes(h+r+x)), ESP = [.1,.2]; // lo que suben sus productos: la especie sin las míticas, y con ellas
  function ficha(S,h,r,s,at) { const id = h+r+MH[s]; if (S.sexos.includes(id)) return; S.sexos.push(id); if (r&&completa(S,h,r)&&at) S.ev.push({k:'pareja', h, r, x:at.x, z:at.z}); especie(S,h); }
  function especie(S,h) { const L = DATA.breeds[h].map((_,r) => r).filter(r => r), n = L.every(r => completa(S,h,r)) ? 2 : L.every(r => tier(r)>3||completa(S,h,r)) ? 1 : 0; while ((S.esp[h]||0)<n) { const l = S.esp[h] = (S.esp[h]||0)+1, X = extra(), e = X ? X.premio(S,l*30) : l*1e5; gain(S,e); xp(S,l*1500); S.ev.push({k:'especie', h, l, n:e}); } }
  // Un cerdo mayor bien alimentado sigue engordando: o.gi va de 0 a 1 (gigante) y da hasta un 60 % más
  const GI = {pig:1,iber:1}, yields = (S,h,o) => Math.ceil(((GI[h] ? 1+.6*(o.gi||0) : 1)*(h==='sheep'?DATA.sheep.wool:DATA.herd[h].out)+ow(S,h,'mas'))*DATA.breed.mul[o.r||0])+(h==='cow'?Math.floor((o.love||0)/2):0), beeOut = S => DATA.bee.out+ow(S,'bee','mas'), found = S => S.found.filter(f => tier(+f.replace(/\D+/,''))>0).length;
  // Con comida, sitio, un macho y una hembra mayores nace una cría cada cierto tiempo. Sale a uno de sus padres y a veces mejor
  // Suerte: a veces lo que recoges tú viene doble, hasta donde te quepa. Devuelve lo que se suma
  function lucky(S,g,n,o) { if (R()>=(sk(S,'suerte')+(ANIMAL[g] ? don(S,ANIMAL[g],'x') : 0))/100) return 0; const x = Math.min(n,Math.max(0,cap(S)-load(S))); if (!x) return 0; S.pack[g] += x; for (let i=0;i<x;i++) S.ev.push({k:'fly', g, from:{x:o.x,z:o.z,y:.9}, to:'me'}); S.ev.push({k:'doble', x:o.x, z:o.z}); return x; }
  // Mimos: al pasar junto a uno que aún no está listo, le adelantas un poco lo suyo. f: qué se adelanta
  function cuddle(S,o,f,r) { if (S.act||S.t<(o.mimo||0)||!near(hero(S),o,r)) return; o.mimo = S.t+70; const up = o => { if (!o.old&&o[f]<1) o[f] = Math.min(.995,o[f]+sk(S,'animal')/100); }; up(o); const h = S.sheep.includes(o) ? 'sheep' : HERDS.find(h => S.herd[h].a.includes(o)); if (h) S.care[h] = (S.care[h]||0)+1; if (h&&mile(S,'animal')) for (const q of h==='sheep' ? S.sheep : S.herd[h].a) if (q!==o&&near(q,o,2.4)&&S.t>=(q.mimo||0)&&(q.g??1)>=1===(o.g??1)>=1) { q.mimo = S.t+70; up(q); S.ev.push({k:'heart', x:q.x, z:q.z}); } S.st.pets++; xp(S,3); if (o.name) o.love = Math.min(ow(S,'cow','amor'),(o.love||0)+1); act(S,'pet',.5,{x:o.x,z:o.z}); S.ev.push({k:'heart', x:o.x, z:o.z}); }
  // La raza de una gallina va en su color (k): 3 es la rara, 4 la mejor y las demás son corrientes
  const henR = h => h.k===3 ? 2 : h.k===4 ? 1 : h.k>4 ? h.k-2 : 0, henK = r => r===2 ? 3 : r===1 ? 4 : r>2 ? r+2 : 0;
  function litter(S,h,L,cap,food,s,k,dt) {
    if (L.some(o => o.s===undefined)) sexar(S,h); const big = h==='hen' ? L.filter(o => o.age>=1).map(o => ({x:o.x,z:o.z,a:o.a,s:o.s,r:henR(o)})) : L.filter(o => (o.g??1)>=(DATA.herd[h]&&DATA.herd[h].mode!=='milk'?.5:1)); const kid = DATA.herd[h]&&DATA.herd[h].kid; if (big.length<2||L.length>=cap||food<=0||!big.some(o => o.s===1)||!big.some(o => o.s===0)) return; if ((s[k] = (s[k]||0)+dt/(ow(S,h,'cria')||1)*(kid ? (1+kid[0]*(big.length-2))/Math.pow(ow(S,h,'ritmo'),kid[1]) : 1)*pace(S))<DATA.breed.t) return; s[k] = 0;
    const a = big[Math.floor(R()*big.length)], otros = big.filter(o => o.s!==a.s), b = otros[Math.floor(R()*otros.length)], B = DATA.breed, luck = 1+S.skill.suerte*.15, t = R()*100, ta = tier(a.r), tb = tier(b.r), alto = Math.max(ta,tb), los2 = Math.min(ta,tb)>=alto ? 1 : 0; let r = (R()<.6)===(ta>=tb) ? a.r||0 : b.r||0; const T = tier(r); if (!T) { const n = t<B.jump*luck ? 2 : t<(B.up+B.jump)*luck ? 1 : 0; if (n) r = sortea(S,h,n); } else if (T===1&&t<B.rare*luck) r = sortea(S,h,2); else if (T===2&&t<B.leg[los2]*luck) r = sortea(S,h,3); else if (T===3&&t<B.mit[los2]*luck) r = sortea(S,h,4); if (h==='hen') { const c = newHen(S,0); if (r) c.k = henK(r); Object.assign(c,{x:a.x, z:a.z, a:a.a, s:nacido(S,h,r)}); L.push(c); S.st.born++; S.st.hens++; xp(S,10); S.ev.push({k:'born', x:a.x, z:a.z}); meet(S,h,{r,x:a.x,z:a.z}); ficha(S,h,r,c.s,a); return; }
    const o = h==='sheep' ? newSheep() : newBeast(h); Object.assign(o,{x:a.x, z:a.z, a:a.a, g:0, r, w:1.5, s:nacido(S,h,r)}); if (h==='sheep') o.wool = 0; else o.m = 0; L.push(o); S.st.born++; xp(S,10); S.ev.push({k:'born', x:a.x, z:a.z}); meet(S,h,o); ficha(S,h,r,o.s,o);
  }
  // Vender un animal deja sitio para crías mejores
  const worth = (h,r) => Math.round({sheep:60,pig:45,goat:85,cow:190,quail:30,iber:90,perdiz:60,pavo:100,ox:160,hen:10}[h]*[1,2,4,10,40][tier(r)]/5)*5, folkOf = (S,h) => h==='hen' ? S.hens : h==='sheep' ? S.sheep : S.herd[h].a, rank = (h,o) => h==='hen' ? henR(o) : o.r||0;
  // Cuál se vendería de esa raza: el que menos cariño te tiene. Nunca uno que ande suelto
  const toSell = (S,h,r,s) => folkOf(S,h).filter(o => rank(h,o)===r&&(s===undefined||o.s===s)&&!o.old&&!o.free).sort((a,b) => (a.love||0)-(b.love||0))[0];
  function sellBeast(S,h,r,s) { const L = folkOf(S,h), o = toSell(S,h,r,s); if (L.length<2||!o) return 0; L.splice(L.indexOf(o),1); const n = worth(h,r); gain(S,n); return n; }

  // Objetivos: los primeros enseñan y los demás marcan hacia dónde crecer. at: a dónde apunta la flecha
  // Con la carga llena no se puede segar: la flecha lleva antes a descargar
  const ripe = S => { if (load(S)>=cap(S)) return S.pack.corn ? POS.trough : POS.stall; let b = null, d = 1e9; S.tiles.forEach((g,i) => { if (g>=1) { const p = tileAt(i), e = hyp(p.x-S.p.x,p.z-S.p.z); if (e<d) { d = e; b = p; } } }); return b||tileAt(5); };
  const bare = S => { let b = null, d = 1e9; S.tiles.forEach((g,i) => { if (g<0) { const p = tileAt(i), e = hyp(p.x-S.p.x,p.z-S.p.z); if (e<d) { d = e; b = p; } } }); return b||(S.pack.corn&&(load(S)>=cap(S)||S.pack.corn>=Math.ceil(cap(S)*.75)) ? POS.trough : ripe(S)); };
  const egg = S => { let b = null, d = 1e9; for (const p of S.eggs) { const e = hyp(p.x-S.p.x,p.z-S.p.z); if (e<d) { d = e; b = p; } } return b||(S.basket ? POS.basket : POS.trough); };
  const feed = S => S.pack.corn ? POS.trough : ripe(S), sell = S => S.pack.egg ? POS.stall : egg(S);
  const crate = S => S.orders.some(Boolean)&&!carrying(S)&&KINDS.some(g => S.barn[g]&&owed(S,g)) ? DOOR.barn : POS.crates[Math.max(0,S.orders.findIndex(o => o&&fitsIn(S,o)),S.orders.findIndex(Boolean))], hen = () => PADS.hen;
  // card: explicación que sale al empezar la misión, cuando estrena algo. r: euros, x: experiencia
  const ownSum = S => { let n = 0; for (const h in S.own) for (const u in S.own[h]) n += S.own[h][u]; return n; };
  const GOALS = [
    {id:'anda', t:'Pon el dedo donde quieras y arrastra para andar', n:2, st:'walk', at:ripe, r:0, x:5},
    {id:'maiz', t:'Pasa por el maíz para segarlo', n:3, st:'corn', at:ripe, r:0, x:5},
    {id:'siembra', t:'Pasa por la tierra vacía para sembrar', n:3, st:'sow', at:bare, r:0, x:5},
    {id:'comedero', t:'Llena el comedero de las gallinas', n:1, st:'fed', at:feed, r:0, x:5},
    {id:'huevos', t:'Recoge los huevos', n:3, st:'egg', at:egg, r:0, x:5},
    {id:'vende', t:'Ponlos a la venta en tu tiendita', n:1, st:'put', at:sell, r:0, x:10},
    {id:'dinero', t:'Atiende en el mostrador y recoge el dinero', n:1, st:'cash', at:S => S.coins>=1||(S.coins&&!S.shop.egg) ? POS.coins : S.shop.egg ? POS.stall : sell(S), r:10, x:10, card:{i:'shop', h:'Atiende tú', p:'Quédate junto al mostrador para servir a quien venga. Si te vas, la gente espera un rato y luego se marcha. El dinero se queda en la mesita.'}},
    {id:'gallina', t:'Compra una gallina en el círculo verde del gallinero', n:1, st:'hens', at:hen, r:5, x:10, card:{i:'hen', h:'Tu granja crece', p:'Cada edificio tiene dos círculos. En el blanco descargas lo que llevas. En el verde se abre un menú con todo lo que puedes comprar y mejorar.'}},
    {id:'mimos', t:'Acaricia a una gallina pasando a su lado', n:1, st:'pets', at:S => S.hens.reduce((b,h) => h.age>=1&&h.pet<=0&&(!b||hyp(h.x-S.p.x,h.z-S.p.z)<hyp(b.x-S.p.x,b.z-S.p.z)) ? h : b, null)||S.hens[0], r:10, x:15, card:{i:'heart', h:'Mimos', p:'Una gallina con mimos pone antes el siguiente huevo. Puedes repetir con cada una al cabo de un rato.'}},
    {id:'habilidad', t:'Elige tu primera habilidad', n:1, st:'skill', tab:'habilidades', r:10, x:10, point:1, card:{i:'star', h:'Has subido de nivel', p:'Casi todo lo que haces da experiencia. Cada nivel es un punto para mejorar a tu personaje como tú quieras.'}},
    {id:'pedido', t:'Llena la caja de un vecino', n:1, st:'orders', at:S => S.orders.some(Boolean) ? S.pack.egg ? crate(S) : egg(S) : POS.crates[0], r:20, x:20, card:{i:'box', h:'Pedidos de vecinos', p:'De vez en cuando un vecino te pide algo especial. Encima de su caja ves qué quiere y cuánto paga, mucho más que la tiendita. Si no te interesa, déjalo pasar.'}},
    {id:'casa', t:'Entra en tu casa', n:1, st:'house', room:'house', r:10, x:10, card:{i:'house', h:'Tu casa', p:'Ya puedes entrar. Dentro tienes la cama, la cocina, el espejo de las habilidades y el álbum con premios.'}},
    {id:'siesta', t:'Échate una siesta en la cama', n:1, st:'nap', room:'house', spot:'cama', r:15, x:15},
    {id:'granero', t:'Entra en el granero', n:1, st:'barn', room:'barn', r:10, x:10, card:{i:'barn', h:'El granero', p:'Aquí guardas lo que te sobra para los pedidos grandes, y en el banco de trabajo compras mejoras para la granja.'}},
    {id:'guarda', t:'Guarda algo en el granero', n:1, st:'store', room:'barn', spot:'guardar', r:20, x:15},
    {id:'banco', t:'Compra una mejora en el banco de trabajo', n:1, st:'tool', room:'barn', spot:'banco', r:20, x:20},
    {id:'propia', t:'Compra una mejora propia de las gallinas', n:1, st:'own', at:() => PADS.coop, r:30, x:25, card:{i:'star', h:'Cada animal, a su manera', p:'Cuanto más trabajas con un animal, más nivel coge, y con cada nivel puedes comprar mejoras que solo tiene él. Están en el círculo de su recinto.'}},
    {id:'precio', t:'Prueba otro precio en la tiendita', n:1, st:'price', tab:'tienda', r:20, x:15, card:{i:'coin', h:'Tú pones los precios', p:'Barato trae más clientes, y cada uno se lleva más cosas. Caro deja más por venta. Si te sobran huevos, baja; si te faltan, sube. Ya puedes vender también mazorcas.'}},
    {id:'perro', t:'Adopta un perro en la caseta', n:1, st:'dog', at:() => POS.kennel, r:10, x:20, card:{i:'dog', h:'Un perro para la granja', p:'Junto a tu casa hay una caseta. Elige la raza y ponle nombre. Te acompaña a todas partes y te trae los huevos que encuentra.'}},
    {id:'g6', t:'Ten 6 gallinas', n:6, v:S => S.hens.length, at:hen, r:30, x:25},
    {id:'nh2', t:'Sube las gallinas a nivel 2', n:2, v:S => mast(S,'hen'), at:egg, r:50, x:30},
    {id:'gallinero2', t:'Amplía el gallinero', n:1, v:S => S.coop, at:() => PADS.coop, r:40, x:30, card:{i:'hammer', h:'Ampliaciones', p:'El gallinero se ha quedado pequeño. Desde ahora puedes ampliarlo, abrir otro maizal y agrandar la tiendita, cada cosa en su círculo verde.'}},
    {id:'maizal2', t:'Abre el segundo maizal', n:2, v:S => S.tiles.length/12, at:() => PADS.plot1, r:40, x:30},
    {id:'empleado', t:'Contrata a un dependiente en el tablón', n:1, v:S => S.staff.some(w => w.k==='tienda') ? 1 : 0, at:() => POS.board, r:100, x:40, card:{i:'team', h:'Contrata a gente', p:'La tiendita solo vende si hay alguien atendiendo. En el tablón junto al granero contratas a un dependiente, que atiende por ti, también con el juego cerrado.'}},
    {id:'tortilla', t:'Cocina una tortilla en tu casa', n:1, st:'meal', room:'house', spot:'cocina', r:30, x:20, card:{i:'pan', h:'La cocina', p:'Con 6 huevos te haces una tortilla y durante 3 minutos ganas el doble de experiencia.'}},
    {id:'pedidos4', t:'Entrega un pedido especial', n:1, st:'orders', at:crate, r:60, x:40},
    {id:'amigo', t:'Gana un corazón con un vecino', n:1, v:S => Math.min(1,DATA.folk.filter(n => hearts(S,n)>0).length), at:crate, r:40, x:30, card:{i:'heart', h:'Buenos vecinos', p:'Cada pedido te acerca a quien lo hizo. Con más corazones, ese vecino paga mejor y te hace regalos.'}},
    {id:'tienda2', t:'Agranda la tiendita', n:1, v:S => S.stall, at:() => PADS.stall, r:60, x:40},
    {id:'gallo', t:'Consigue un gallo en el gallinero', n:1, v:S => S.own.hen.gallo, at:() => PADS.coop, r:60, x:40},
    {id:'surtido3', t:'Ten huevos y maíz a la venta a la vez', n:2, v:S => KINDS.filter(g => S.shop[g]>0).length, at:() => POS.stall, r:80, x:40},
    {id:'ovejas', t:'Abre el recinto de las ovejas', n:1, v:S => S.pen, at:() => PADS.pen, r:80, x:60, card:{i:'sheep', h:'Llegan las ovejas', p:'Al sur hay un prado esperando. La primera oveja viene con el recinto. Comen maíz de su propio comedero y dan lana, lo que más se paga hasta ahora.'}},
    {id:'esquila', t:'Esquila a una oveja con mucha lana', n:1, st:'shear', at:S => S.pack.corn&&S.trough2<2 ? POS.trough2 : S.sheep.find(o => o.wool>=1)||(S.trough2<2 ? feed(S) : S.sheep[0]||POS.trough2), r:30, x:30},
    {id:'lana', t:'Vende 2 de lana en la tiendita', n:2, st:'wool', at:S => S.pack.wool ? POS.stall : S.sheep.find(o => o.wool>=1)||POS.trough2, r:60, x:40},
    {id:'racha', t:'Esquila varias ovejas seguidas y haz racha', n:1, st:'run', at:S => S.sheep.length<3 ? PADS.sheep : S.t-S.runT<12||S.sheep.filter(o => o.wool>=1).length>1 ? S.sheep.find(o => o.wool>=1)||POS.trough2 : POS.trough2, r:80, x:40, card:{i:'wool', h:'Racha de esquila', p:'Si esquilas otra oveja antes de 12 segundos, da más lana. Espera a que haya varias pomposas y hazlas de una pasada.'}},
    {id:'g12', t:'Ten 12 gallinas', n:12, v:S => S.hens.length, at:hen, r:100, x:50},
    {id:'vende150', t:'Vende 60 cosas', n:60, st:'sold', at:sell, r:120, x:60},
    {id:'frutal', t:'Planta un árbol frutal', n:1, st:'trees', at:() => SITES.vivero, r:60, x:50, card:{i:'tree', h:'Árboles frutales', p:'En el vivero, junto a tu casa, compras árboles y los plantas donde quieras. Dan fruta una y otra vez, todo el año. Con cada nivel llegan más clases.'}},
    {id:'fruta', t:'Recoge fruta de tu árbol', n:3, st:'fruit', at:S => S.trees.find(t => t.f>=1)||S.trees[0]||SITES.vivero, r:80, x:50},
    {id:'maizal3', t:'Abre el tercer maizal', n:3, v:S => S.tiles.length/12, at:() => PADS.plot2, r:120, x:60},
    {id:'techo', t:'Tapa el tejado de tu casa', n:1, v:S => S.casa.f, at:S => casaAt(S), r:100, x:50, card:{i:'house', h:'Tu casa está en ruinas', p:'Era una casa preciosa y puede volver a serlo. Arréglala por fases en su círculo verde: crecerá por fuera y por dentro.'}},
    {id:'mueble', t:'Pon un mueble en tu casa', n:1, st:'mueble', room:'house', spot:'decorar', r:80, x:40, card:{i:'house', h:'A tu gusto', p:'Dentro de casa, pulsa Decorar para comprar muebles y elegir colores. Para mover un mueble, tócalo.'}},
    {id:'ov4', t:'Ten 4 ovejas', n:4, v:S => S.sheep.length, at:() => PADS.sheep, r:150, x:70},
    {id:'lana20', t:'Vende 8 de lana', n:8, st:'wool', at:() => POS.stall, r:200, x:70},
    {id:'no3', t:'Sube las ovejas a nivel 2', n:2, v:S => mast(S,'sheep'), at:S => S.sheep.find(o => o.wool>=1)||POS.trough2, r:200, x:80},
    {id:'abejas', t:'Pon tu primera colmena', n:1, v:S => S.bees.length, at:() => PADS.bee, r:120, x:60, card:{i:'bee', h:'Abejas', p:'Dan miel, que se paga muy bien, y cada colmena hace que todo el maíz crezca un 7 % antes. Caben cuatro.'}},
    {id:'miel', t:'Recoge 2 tarros de miel', n:2, st:'honey', at:S => { const i = S.bees.findIndex(b => b.h>=1); return S.bees.length ? BEES[Math.max(0,i)] : PADS.bee; }, r:120, x:60},
    {id:'pedidos8', t:'Entrega 2 encargos especiales', n:2, st:'orders', at:crate, r:250, x:90},
    {id:'colm3', t:'Ten 3 colmenas', n:3, v:S => S.bees.length, at:() => PADS.bee, r:250, x:80},
    {id:'este', t:'Compra el prado del este', n:1, v:S => S.este||FABS.some(k => S.fab[k].on) ? 1 : 0, at:() => PADS.este, r:900, x:80, card:{i:'flag', h:'Sitio para tus talleres', p:'Al este hay un prado vacío. Ahí caben talleres para convertir lo que da la granja en cosas que valen mucho más.'}},
    {id:'telar', t:'Monta un telar', n:1, v:S => S.fab.telar.on, at:() => PADS.fab_telar, r:300, x:90, card:{i:'jersey', h:'Talleres', p:'Dentro de los talleres se ve cómo trabajan. En el círculo blanco dejas la materia prima y recoges lo hecho. En el verde eliges qué receta va primero y lo mejoras.'}},
    {id:'jersey', t:'Teje un jersey', n:1, st:'jersey', at:() => FAB.telar, r:300, x:90},
    {id:'sur', t:'Compra el terreno del sur', n:1, v:S => S.sur, at:() => PADS.sur, r:100, x:80, card:{i:'flag', h:'La finca se agranda', p:'El vecino vende sus tierras del sur. Ahí caben cerdos, cabras, vacas y un obrador para hacer queso y chorizo.'}},
    {id:'ayuda', t:'Contrata a quien reparte la comida', n:1, v:S => S.staff.some(w => w.k==='comida') ? 1 : 0, at:() => POS.board, r:200, x:80, card:{i:'team', h:'Pepa reparte la comida', p:'Lleva el maíz del granero a todos los comederos, siempre al más vacío primero. Los cuidadores se dedican a lo suyo.'}},
    {id:'cerdos', t:'Abre el recinto de los cerdos', n:1, v:S => S.herd.pig.on, at:() => PADS.pig, r:80, x:60, card:{i:'pig', h:'Cerdos', p:'Llegan de lechones y crecen comiendo maíz. De mayores dan carne para vender.'}},
    {id:'cerdo1', t:'Cría un cerdo y saca su carne', n:1, st:'pig', at:S => S.herd.pig.food<2 ? (S.pack.corn ? DATA.herd.pig.trough : ripe(S)) : S.herd.pig.a.find(o => o.g>=1&&!o.old)||S.herd.pig.a[0]||PADS.pig, r:80, x:60},
    {id:'cerdos4', t:'Ten 4 cerdos', n:4, v:S => S.herd.pig.a.length, at:() => PADS.pig, r:300, x:80},
    {id:'horno', t:'Monta el molino y el horno', n:1, v:S => S.fab.horno.on, at:() => PADS.fab_horno, r:400, x:90, card:{i:'hogaza', h:'Molino y horno', p:'Muele el maíz y hornea pan. Con huevos y leche salen bizcochos. Cuantas más bandejas tengas, más se hornea de una vez.'}},
    {id:'pan', t:'Hornea 4 panes', n:4, st:'hogaza', at:() => FAB.horno, r:300, x:80},
    {id:'nc2', t:'Sube los cerdos a nivel 2', n:2, v:S => mast(S,'pig'), at:S => S.herd.pig.a.find(o => o.g>=1&&!o.old)||DATA.herd.pig.trough, r:300, x:80},
    {id:'cabras', t:'Abre el recinto de las cabras', n:1, v:S => S.herd.goat.on, at:() => PADS.goat, r:120, x:80},
    {id:'leche', t:'Ordeña hasta tener 3 de leche', n:3, st:'milk', at:S => S.herd.goat.food<2 ? (S.pack.corn ? DATA.herd.goat.trough : ripe(S)) : S.herd.goat.a.find(o => o.m>=1)||S.herd.goat.a[0]||PADS.goat, r:80, x:50, card:{i:'milk', h:'A ordeñar', p:'Las cabras comen maíz y dan leche. Acércate a la que esté lista y la ordeñas.'}},
    {id:'fuga', t:'Trae de vuelta a una cabra que se escape', n:1, st:'flee', at:S => S.herd.goat.a.length<2 ? PADS.goat : (S.herd.goat.a.some(o => o.free===2) ? Place.gate('goat',.8) : S.herd.goat.a.find(o => o.free===1)||null), r:300, x:90, card:{i:'goat', h:'Cabras traviesas', p:'De vez en cuando una salta la valla. Tócala, te seguirá, y llévala a la puerta de su recinto. Vuelve con leche de monte, que vale mucho. Si no vas, tu perro la busca, pero trae menos.'}},
    {id:'obrador', t:'Construye el obrador', n:1, v:S => S.obrador, at:() => PADS.obrador, r:150, x:100},
    {id:'queso', t:'Haz un queso en el obrador', n:1, st:'cheese', room:'obrador', spot:'quesera', r:150, x:80, card:{i:'cheese', h:'El obrador', p:'Deja la leche en la quesera y la carne en la embutidora. Dos de leche dan un queso, y cada pieza de carne, un chorizo. Trabajan solas aunque te vayas.'}},
    {id:'queso15', t:'Haz 5 quesos en el obrador', n:5, st:'cheese', at:() => DOOR.obrador, r:900, x:120},
    {id:'conservas', t:'Monta el taller de conservas', n:1, v:S => S.fab.conservas.on, at:() => PADS.fab_conservas, r:700, x:110, card:{i:'mermelada', h:'Conservas', p:'La fruta se hace zumo, mermelada o aceite. Si te quedas al lado, prensas tú y va mucho más deprisa.'}},
    {id:'zumo', t:'Prensa 2 botellas de zumo', n:2, st:'zumo', at:() => FAB.conservas, r:500, x:90},
    {id:'extra1', t:'Entrega un encargo extraespecial', n:1, st:'big', at:crate, r:900, x:150},
    {id:'vacas', t:'Abre el recinto de las vacas', n:1, v:S => S.herd.cow.on, at:() => PADS.cow, r:250, x:120, card:{i:'cow', h:'Vacas', p:'Dan más leche que nadie, pero también comen más. Mantén el comedero lleno.'}},
    {id:'amor', t:'Gánate 2 corazones de una vaca con mimos', n:2, v:S => Math.max(0,...S.herd.cow.a.map(o => o.love||0)), at:S => S.herd.cow.a.find(o => S.t>=(o.mimo||0))||S.herd.cow.a[0], r:900, x:120, card:{i:'cow', h:'Cada vaca, un nombre', p:'Pasa a su lado para mimarla. Con cada mimo te quiere más, y cada dos corazones da una botella más de leche.'}},
    {id:'vacas3', t:'Ten 3 vacas', n:3, v:S => S.herd.cow.a.length, at:() => PADS.cow, r:1500, x:120},
    {id:'queseria', t:'Monta la quesería', n:1, v:S => S.fab.queseria.on, at:() => PADS.fab_queseria, r:1200, x:140, card:{i:'yogur', h:'Quesería', p:'Con leche hace yogures, y con leche de monte, un queso que vuela en el mostrador gourmet. Cuanto más seguido trabaja, más deprisa va.'}},
    {id:'yogur', t:'Haz 4 yogures', n:4, st:'yogur', at:() => FAB.queseria, r:900, x:120},
    {id:'equipo3', t:'Ten 3 empleados', n:3, v:S => S.staff.filter(w => w.k!=='buey').length, at:() => POS.board, r:400, x:120},
    {id:'sabor', t:'Consigue 3 mieles con sabor', n:3, st:'azahar', at:() => SITES.bee, r:400, x:100, card:{i:'honey', h:'Miel con sabor', p:'La miel sabe a lo que haya cerca. Mueve las colmenas o planta un árbol frutal a su lado y valdrá más.'}},
    {id:'gigante', t:'Cría un cerdo gigante', n:1, st:'giant', at:S => { const P = S.herd.pig, L = P.a.filter(o => !o.old).sort((a,b) => (b.gi||0)-(a.gi||0)||b.g-a.g); return L[0]&&L[0].gi>=1 ? L[0] : P.food<2 ? (S.pack.corn ? DATA.herd.pig.trough : ripe(S)) : L[0]||PADS.pig; }, r:600, x:120, card:{i:'pig', h:'Cerdos gigantes', p:'Un cerdo mayor bien alimentado sigue engordando. Si esperas a que sea gigante, da un 60 % más.'}},
    {id:'casa2', t:'Reforma tu casa', n:2, v:S => S.casa.f, at:S => casaAt(S), r:500, x:120},
    {id:'cria', t:'Consigue una cría en un recinto', n:1, st:'born', at:S => { const h = ['cow','goat','pig'].find(h => S.herd[h].on&&S.herd[h].a.length<penCap(S,h)); return h ? (S.herd[h].a.length<2 ? PADS[h] : DATA.herd[h].trough) : S.sheep.length<penCap(S,'sheep') ? POS.trough2 : PADS.cow; }, r:200, x:100, card:{i:'heart', h:'Crías y razas', p:'Con un macho y una hembra mayores, comida y un hueco libre, nacen crías solas. A veces salen de una raza mejor, que da más, y muy de vez en cuando de una rara. Si están llenos, vende un animal desde su menú para hacer hueco.'}},
    {id:'chorizo', t:'Haz 3 chorizos en el obrador', n:3, st:'chorizo', room:'obrador', spot:'embutidora', r:250, x:100},
    {id:'surtido6', t:'Ten 6 productos distintos a la venta a la vez', n:6, v:S => KINDS.filter(g => S.shop[g]>0).length, at:() => POS.stall, r:1200, x:140},
    {id:'maq', t:'Mejora la maquinaria del obrador', n:1, v:S => S.up.obrador, at:() => PADS.obrador, r:1200, x:120},
    {id:'sierra', t:'Monta el secadero de sierra', n:1, v:S => S.fab.sierra.on, at:() => PADS.fab_sierra, r:2500, x:160, card:{i:'curado', h:'Secadero de sierra', p:'Cuelga chorizos y deja que se curen. Tú decides cuándo descolgarlos: cuanto más esperan, más valen, pero ocupan el gancho.'}},
    {id:'curado', t:'Cura 2 chorizos', n:2, st:'curado', at:() => FAB.sierra, r:1500, x:140},
    {id:'mejorataller', t:'Mejora un taller', n:1, st:'vel', at:S => SITES[FABS.find(k => S.fab[k].on)||'talleres'], r:1500, x:140},
    {id:'gallinero3', t:'Ten el gallinero más grande', n:2, v:S => S.coop, at:() => PADS.coop, r:200, x:80},
    {id:'formar', t:'Forma a un empleado en el tablón', n:1, v:S => Math.max(0,...S.staff.map(w => w.lvl)), at:() => POS.board, r:300, x:100, card:{i:'team', h:'Formar al equipo', p:'Con formación andan más deprisa, cargan más y tardan menos en cada tarea. Son cinco niveles.'}},
    {id:'cuid5', t:'Ten 5 empleados', n:5, v:S => S.staff.filter(w => w.k!=='buey').length, at:() => POS.board, r:1500, x:140},
    {id:'tienda4', t:'Lleva la tiendita al nivel 4', n:3, v:S => S.stall, at:() => PADS.stall, r:2500, x:180},
    {id:'pedidos10', t:'Entrega 2 pedidos especiales', n:2, st:'orders', at:crate, r:1500, x:100},
    {id:'g20', t:'Ten 20 gallinas', n:20, v:S => S.hens.length, at:hen, r:400, x:150},
    {id:'oro10', t:'Recoge 3 huevos de oro', n:3, st:'gold', at:egg, r:2000, x:150},
    {id:'nh6', t:'Sube las gallinas a nivel 6', n:6, v:S => mast(S,'hen'), at:egg, r:2500, x:200},
    {id:'extra3', t:'Entrega otro encargo extraespecial', n:1, st:'big', at:crate, r:3500, x:250},
    {id:'amigos3', t:'Ten 2 vecinos con dos corazones', n:2, v:S => DATA.folk.filter(n => hearts(S,n)>1).length, at:crate, r:3500, x:250},
    {id:'dehesa', t:'Compra la dehesa', n:1, v:S => S.dehesa, at:() => PADS.dehesa, r:500, x:150, card:{i:'oak', h:'La dehesa', p:'Al fondo hay una finca con encinas. Es el sitio de los animales más caros: codornices, ibéricos, perdices, pavos y bueyes.'}},
    {id:'codornices', t:'Abre el recinto de las codornices', n:1, v:S => S.herd.quail.on, at:() => PADS.quail, r:300, x:100},
    {id:'qegg', t:'Recoge 4 huevos de codorniz', n:4, st:'qegg', at:S => beast(S,'quail'), r:200, x:80},
    {id:'cod6', t:'Ten 6 codornices', n:6, v:S => S.herd.quail.a.length, at:() => PADS.quail, r:4000, x:150},
    {id:'gourmet', t:'Construye el mostrador gourmet', n:1, v:S => S.gourmet, at:() => PADS.gourmet, r:400, x:150, card:{i:'star', h:'Mostrador gourmet', p:'Al lado de la tiendita. Aquí vienen clientes que pagan mucho más, pero solo quieren lo mejor. Alguien tiene que atender, igual que en la tiendita.'}},
    {id:'gour12', t:'Vende 6 cosas en el mostrador gourmet', n:6, st:'gourmet', at:() => POS.gourmet, r:6000, x:200},
    {id:'iberico', t:'Abre la dehesa a los ibéricos', n:1, v:S => S.herd.iber.on, at:() => PADS.iber, r:400, x:150, card:{i:'pig', h:'Cerdo ibérico', p:'No come maíz, solo bellotas. Acércate a una encina con bellotas para varearla y llénale el comedero.'}},
    {id:'bellotas', t:'Recoge 4 bellotas de las encinas', n:4, st:'acorn', at:S => { const i = S.oaks.findIndex(o => o>=1); return OAKS[Math.max(0,i)]; }, r:200, x:80},
    {id:'jamon', t:'Cura un jamón en el obrador', n:1, st:'jamon', at:S => S.pack.iberico||S.ob.secadero.a ? DOOR.obrador : S.herd.iber.food<2 ? (S.pack.acorn ? DATA.herd.iber.trough : OAKS[Math.max(0,S.oaks.findIndex(o => o>=1))]) : beast(S,'iber'), r:800, x:200, card:{i:'jamon', h:'Jamón ibérico', p:'Cuando el ibérico sea mayor, lleva las patas al secadero del obrador. Es lo más caro que vas a vender.'}},
    {id:'jamon12', t:'Cura 5 jamones', n:5, st:'jamon', at:() => DOOR.obrador, r:12000, x:300},
    {id:'surtido10', t:'Ten 10 productos distintos a la venta a la vez', n:10, v:S => KINDS.filter(g => S.shop[g]>0).length, at:() => POS.stall, r:15000, x:300},
    {id:'furgo', t:'Compra la furgoneta', n:1, v:S => S.furgo.n, at:S => S.este ? PADS.furgo : PADS.este, r:3000, x:200, card:{i:'furgo', h:'Lo que sobra, fuera', p:'Cuando el granero se llena, la furgoneta lleva lo que sobra a la ciudad, a la costa o a la sierra. A cada sitio le gustan cosas distintas, y los días de fiesta pagan más.'}},
    {id:'casa3', t:'Añade un salón a tu casa', n:3, v:S => S.casa.f, at:S => casaAt(S), r:2000, x:200},
    {id:'hogar40', t:'Consigue 40 puntos de hogar', n:40, v:S => Casa.hogar(S), room:'house', spot:'decorar', at:() => null, r:3000, x:200},
    {id:'viajes2', t:'Manda la furgoneta 2 veces', n:2, st:'viajes', at:S => S.este ? PADS.furgo : PADS.este, r:6000, x:200},
    {id:'perdices', t:'Abre el recinto de las perdices', n:1, v:S => S.herd.perdiz.on, at:() => PADS.perdiz, r:400, x:120},
    {id:'bando', t:'Compra «En bandada» para las perdices', n:1, v:S => S.own.perdiz.bando, at:() => PADS.perdiz, r:12000, x:200},
    {id:'perdiz25', t:'Recoge 10 perdices', n:10, st:'perdiz', at:S => beast(S,'perdiz'), r:15000, x:300},
    {id:'gourmet2', t:'Amplía el mostrador gourmet', n:2, v:S => S.gourmet, at:() => PADS.gourmet, r:12000, x:250},
    {id:'pavos', t:'Abre el recinto de los pavos', n:1, v:S => S.herd.pavo.on, at:() => PADS.pavo, r:500, x:150},
    {id:'cola', t:'Haz que los pavos atraigan clientes', n:1, v:S => S.own.pavo.cola, at:() => PADS.pavo, r:15000, x:200},
    {id:'escabeche', t:'Haz 4 tarros de escabeche', n:4, st:'escabeche', at:S => S.fab.conservas.on ? FAB.conservas : PADS.fab_conservas, r:15000, x:250},
    {id:'extra5', t:'Entrega un encargo extraespecial más', n:1, st:'big', at:crate, r:20000, x:350},
    {id:'buey', t:'Abre el recinto de los bueyes', n:1, v:S => S.herd.ox.on, at:() => PADS.ox, r:800, x:200, card:{i:'cow', h:'El buey', p:'Tarda mucho en crecer y come como nadie, pero su carne es un lujo.'}},
    {id:'arado', t:'Pon un buey a arar desde su recinto', n:1, st:'yoke', at:() => PADS.ox, r:20000, x:250, card:{i:'buey', h:'El buey al arado', p:'Cuando sea mayor, puedes ponerlo a arar desde el círculo de su recinto. Siembra el maizal él solo.'}},
    {id:'maq5', t:'Lleva la maquinaria del obrador al nivel 5', n:5, v:S => S.up.obrador, at:() => PADS.obrador, r:40000, x:300},
    {id:'razas', t:'Descubre 3 razas nuevas criando', n:3, v:S => found(S), at:() => null, r:12000, x:200, card:{i:'star', h:'La colección', p:'Mira en el álbum de tu casa cuáles te faltan. Si un recinto está lleno, abre su menú y vende un animal corriente para dejar sitio a una cría.'}},
    {id:'gour40', t:'Vende 15 cosas en el mostrador gourmet', n:15, st:'gourmet', at:() => POS.gourmet, r:12000, x:300},
    {id:'fiesta1', t:'Vende en un día de fiesta con la furgoneta', n:1, st:'fiestas', at:S => S.este ? PADS.furgo : PADS.este, r:20000, x:300},
    {id:'monte', t:'Haz un queso de monte', n:1, st:'monte', at:() => FAB.queseria, r:4000, x:250},
    {id:'manta', t:'Teje 3 mantas', n:3, st:'manta', at:() => FAB.telar, r:9000, x:300},
    {id:'reserva', t:'Cura 2 jamones reserva', n:2, st:'reserva', at:() => FAB.sierra, r:15000, x:350},
    {id:'raras3', t:'Consigue 3 razas raras ★★', n:3, v:S => S.found.filter(f => DATA.breed.tier[+f.replace(/\D+/,'')]>1).length, at:() => null, r:40000, x:400},
    {id:'niv8', t:'Lleva 3 animales a nivel 8', n:3, v:S => Object.keys(DATA.own).filter(h => mast(S,h)>=8).length, at:() => null, r:60000, x:500},
    {id:'tienda5', t:'Ten la tiendita más grande', n:4, v:S => S.stall, at:() => PADS.stall, r:40000, x:400},
    {id:'propias100', t:'Compra 100 mejoras de animales en total', n:100, v:S => ownSum(S), at:() => null, r:100000, x:600},
    {id:'extra10', t:'Entrega 3 encargos extraespeciales', n:3, st:'big', at:crate, r:120000, x:700},
    {id:'razas12', t:'Descubre 12 razas nuevas', n:12, v:S => found(S), at:() => null, r:150000, x:800},
    {id:'niv10', t:'Lleva un animal a nivel 10', n:1, v:S => Object.keys(DATA.own).filter(h => mast(S,h)>=10).length, at:() => null, r:200000, x:900},
    {id:'propias180', t:'Compra 150 mejoras de animales en total', n:150, v:S => ownSum(S), at:() => null, r:300000, x:1200},
    {id:'casa4', t:'Levanta la segunda planta', n:4, v:S => S.casa.f, at:S => casaAt(S), r:10000, x:400},
    {id:'casa5', t:'Ten una casa señorial', n:5, v:S => S.casa.f, at:S => casaAt(S), r:50000, x:900},
    // Para el tramo final: todas dependen de lo que hagas tú, no de esperar a que crezca un animal
    {id:'camino60', t:'Pon 60 baldosas de camino', n:60, v:S => Object.values(S.caminos&&S.caminos.c||{}).filter(t => !DATA.camino[t].h).length, at:() => null, r:40000, x:400, card:{i:'flag', h:'La gran finca', p:'Los animales tardan lo suyo en subir de nivel. Mientras tanto hay retos nuevos que solo dependen de ti, con premios cada vez mayores.'}},
    {id:'manta8', t:'Teje 8 mantas', n:8, st:'manta', at:() => FAB.telar, r:80000, x:500},
    {id:'gourmet3', t:'Ten el mostrador gourmet más grande', n:3, v:S => S.gourmet, at:() => PADS.gourmet, r:80000, x:500},
    {id:'gour100', t:'Vende 100 cosas en el mostrador gourmet', n:100, st:'gourmet', at:() => POS.gourmet, r:100000, x:600},
    {id:'mimos60', t:'Haz 60 mimos a tus animales', n:60, st:'pets', at:() => null, r:100000, x:600},
    {id:'tarta6', t:'Hornea 6 tartas de cereza', n:6, st:'tarta', at:() => FAB.horno, r:120000, x:700},
    {id:'viajes10', t:'Haz 10 viajes con la furgoneta', n:10, st:'viajes', at:S => S.este ? PADS.furgo : PADS.este, r:120000, x:700},
    {id:'hogar90', t:'Consigue 90 puntos de hogar', n:90, v:S => Casa.hogar(S), room:'house', spot:'decorar', at:() => null, r:120000, x:700},
    {id:'pedidos12', t:'Entrega 12 encargos especiales', n:12, st:'orders', at:crate, r:150000, x:800},
    {id:'surtido20', t:'Ten 20 productos distintos a la venta a la vez', n:20, v:S => KINDS.filter(g => S.shop[g]>0).length, at:() => POS.stall, r:150000, x:800},
    {id:'maq6', t:'Ten la mejor maquinaria del obrador', n:6, v:S => S.up.obrador, at:() => PADS.obrador, r:150000, x:800},
    {id:'furgo4', t:'Compra el camión con chófer', n:4, v:S => S.furgo.n, at:S => S.este ? PADS.furgo : PADS.este, r:200000, x:900},
    {id:'gigantes3', t:'Cría 3 cerdos gigantes', n:3, st:'giant', at:S => GOALS[IX.gigante].at(S), r:150000, x:800},
    {id:'aceite10', t:'Prensa 10 botellas de aceite', n:10, st:'aceite', at:() => FAB.conservas, r:160000, x:800},
    {id:'reserva6', t:'Cura 6 jamones reserva', n:6, st:'reserva', at:() => FAB.sierra, r:180000, x:900},
    {id:'amigos5', t:'Ten 5 vecinos con 3 corazones', n:5, v:S => DATA.folk.filter(n => hearts(S,n)>2).length, at:crate, r:200000, x:1000},
    {id:'viaje30', t:'Gana 30.000 € en un solo viaje', n:30000, v:S => S.st.viajeMax, at:S => S.este ? PADS.furgo : PADS.este, r:200000, x:900},
    {id:'fiestas5', t:'Vende en 5 días de fiesta', n:5, st:'fiestas', at:S => S.este ? PADS.furgo : PADS.este, r:250000, x:1000},
    {id:'extra15', t:'Entrega 5 encargos extraespeciales', n:5, st:'big', at:crate, r:300000, x:1200},
    {id:'hogar120', t:'Consigue 120 puntos de hogar', n:120, v:S => Casa.hogar(S), room:'house', spot:'decorar', at:() => null, r:400000, x:1500},
    {id:'todos8', t:'Lleva todos los animales a nivel 8', n:11, v:S => Object.keys(DATA.own).filter(h => mast(S,h)>=8).length, at:() => null, r:500000, x:2000},
  ];
  function beast(S,h) { const H = DATA.herd[h], s = S.herd[h], f = H.feed||'corn'; return s.food<2&&!s.a.some(o => ready(h,o)) ? (S.pack[f] ? H.trough : f==='acorn' ? OAKS[Math.max(0,S.oaks.findIndex(o => o>=1))] : ripe(S)) : s.a.find(o => ready(h,o))||s.a[0]||PADS[h]; }
  const IX = {}; GOALS.forEach((g,i) => { IX[g.id] = i; });
  // Orden de las misiones en la primera versión, que guardaba solo un número
  const OLD = 'anda maiz siembra comedero huevos vende dinero gallina mimos habilidad pedido casa siesta granero guarda banco precio g6 gallinero2 maizal2 tortilla pedidos4 tienda2 g12 vende150 maizal3 gallinero3 pedidos10 g20'.split(' ');
  const got = (S,id) => S.seen.includes(id);
  // Pone como actual la primera sin cumplir. Se guardan por id, así que se pueden añadir misiones en cualquier sitio
  function sync(S) { if (!S.cur&&S.goal>0) { S.done = OLD.slice(0,S.goal); S.seen = OLD.slice(0,S.goal+1); S.cur = OLD[S.goal]||''; } let i = GOALS.findIndex(g => !S.done.includes(g.id)); if (i<0) i = GOALS.length; S.goal = i; const g = GOALS[i]; if (g&&!S.seen.includes(g.id)) S.seen.push(g.id); if (g&&S.cur!==g.id) { S.cur = g.id; S.base = g.st ? S.st[g.st] : 0; } return g; }
  // Un animal ya listo para dar lo suyo
  const ready = (h,o) => DATA.herd[h].mode==='milk' ? o.m>=1&&o.g>=1 : o.g>=1&&!o.old;
  const gour = S => S.gourmet>0, open = {gmilk:S => S.st.gmilk>0, acorn:() => false, iberico:() => false, qegg:gour, perdiz:gour, pavo:gour, buey:gour, jamon:gour, house:S => got(S,'casa'), barn:S => got(S,'granero'), precio:S => got(S,'precio'), pedidos:S => got(S,'pedido'), perro:S => got(S,'perro'), equipo:S => got(S,'empleado')||S.staff.length>0, honey:S => S.bees.length>0, ...Object.fromEntries(Object.keys(DATA.tree.k).map(k => [k,S => S.trees.some(t => t.k===k)||S.pack[k]+S.barn[k]+S.shop[k]>0])), wool:S => S.pen>0, obrador:S => S.obrador>0, milk:S => S.herd.goat.on||S.herd.cow.on||S.pack.milk>0, meat:S => S.herd.pig.on>0, cheese:S => S.obrador>0, chorizo:S => S.obrador>0, talleres:S => got(S,'telar'), ...Object.fromEntries(KINDS.filter(g => DATA.goods[g].fab).map(g => [g,S => S.st[g]>0&&(!DATA.goods[g].gour||S.gourmet>0)]))};
  // Con un taller en marcha el maíz ya no se vende: es para los animales y para el horno
  const taller = S => FABS.some(k => S.fab[k].on), sells = (S,g) => g==='egg'||(g==='corn' ? open.precio(S)&&!taller(S) : !!open[g](S));
  // Lo que quedara en la tiendita vuelve al granero, y quien venía a por él pide huevos
  function sinMaiz(S) { if (!S.shop.corn||!taller(S)) return; const n = S.shop.corn; S.shop.corn = 0; const a = Math.min(n,Math.max(0,barnCap(S)-S.barn.corn)); S.barn.corn += a; S.coins += (n-a)*DATA.goods.corn.p; for (const f of S.folk) if (f.g==='corn'&&f.s!=='out'&&!f.got) f.g = 'egg'; }
  // Segar de más no sirve de nada: con el granero lleno de maíz, el campo se queda dorado hasta que haga falta
  const maizDeSobra = S => taller(S)&&S.barn.corn+S.pack.corn>=barnCap(S)&&(GOALS[S.goal]||{}).st!=='corn';
  // A dónde lleva la flecha de la misión, también si hay que entrar o salir de un edificio
  // ---- La flecha ----
  // Solo señala sitios donde ahora mismo se puede hacer algo: con la mochila llena manda a descargar y, si falta género, a por él.
  // Devuelve un punto de la finca o {go:habitación, st:punto de dentro}
  const roomy = S => cap(S)-load(S), IN = (go,st,g) => ({go,st,g});
  const stockAt = (S,g) => S.barn[g]&&open.barn(S) ? IN('barn','resto',g) : null, vatOf = g => Object.keys(DATA.vat).find(k => DATA.vat[k].b===g);
  // Dónde soltar lo que llevas: una caja que lo pide, un comedero con sitio, un mostrador o el granero
  function unpack(S) {
    const i = S.orders.findIndex(o => o&&fitsIn(S,o)); if (i>=0) return POS.crates[i]; if (paraCasa(S)) return SITES.casa; const G = KINDS.filter(g => S.pack[g]);
    if (S.room!=='barn') {
      if (S.pack.corn>2) { if (S.trough<=troughCap(S)-3) return POS.trough; if (S.pen&&S.trough2<=foodCap(S,'sheep')-3) return POS.trough2; } for (const h of HERDS) if (S.herd[h].on&&S.pack[DATA.herd[h].feed||'corn']>2&&S.herd[h].food<=foodCap(S,h)-3) return DATA.herd[h].trough;
      if (S.gourmet&&G.some(g => DATA.goods[g].gour&&S.shop[g]<gourmet(S).cap)) return POS.gourmet; const n = G.filter(g => sells(S,g)&&!DATA.goods[g].gour).reduce((n,g) => n+Math.min(S.pack[g],stall(S).cap-S.shop[g]),0); if (n>2) return POS.stall;
    }
    return open.barn(S)&&G.some(g => S.barn[g]<barnCap(S)) ? IN('barn','guardar') : POS.stall;
  }
  // Llevar comida a un comedero: si no la tienes, a por ella; si no cabe, antes a descargar
  function fodder(S,at,f='corn') { if (S.pack[f]) return at; if (roomy(S)<1) return unpack(S); return f==='acorn' ? OAKS[Math.max(0,S.oaks.findIndex(o => o>=1))] : stockAt(S,f)||ripe(S); }
  // Un animal del que se pueda recoger ya; si no hay ninguno, su comedero vacío; si está comiendo, a su lado
  function pickAt(S,h) {
    if (h==='hen') { if (S.eggs.length||S.basket) return roomy(S)<1 ? unpack(S) : egg(S); return S.trough<1 ? fodder(S,POS.trough) : S.hens.length ? POS.basket : PADS.hen; }
    if (h==='sheep') { const o = S.sheep.find(o => o.wool>=1); if (o) return roomy(S)<Math.min(cap(S),yields(S,h,o)) ? unpack(S) : o; return !S.sheep.length ? PADS.sheep : S.trough2<1 ? fodder(S,POS.trough2) : S.sheep[0]; }
    if (h==='bee') { const i = S.bees.findIndex(b => b.h>=1); return !S.bees.length ? PADS.bee : i>=0&&roomy(S)<Math.min(cap(S),beeOut(S)) ? unpack(S) : BEES[Math.max(0,i)]; }
    const s = S.herd[h], H = DATA.herd[h]; if (!s.on||!s.a.length) return PADS[h]; const o = s.a.find(o => ready(h,o)&&!o.free&&!o.old); if (o) return roomy(S)<Math.min(cap(S),yields(S,h,o)) ? unpack(S) : o; return s.food<1 ? fodder(S,H.trough,H.feed) : s.a.find(o => !o.free&&!o.old)||PADS[h];
  }
  // De dónde sale una cosa: del granero, del animal que la da o del obrador
  function atFab(S,k,g) {
    if (!S.fab[k].on) return null; const F = DATA.fab[k], f = S.fab[k]; if (fabOut(S,k)&&(F.hang ? f.hang.some(o => hung(S,k,o)&&F.rec.find(r => r.in[o.g]).out===g) : f.out[g]>0)) return roomy(S)<1 ? unpack(S) : FAB[k];
    if (recOf(S,k).out!==g) return F.rec.some((r,i) => r.out===g&&recOpen(S,k,i)) ? SITES[k] : null; if (F.hang&&f.hang.some(o => recOf(S,k).in[o.g])) return FAB[k]; const r = recOf(S,k), q = Object.keys(r.in).filter(g => (f.in[g]||0)<r.in[g]); if (!q.length) return FAB[k]; const need = q.find(g => S.pack[g]+(f.in[g]||0)<r.in[g]&&!(F.hang&&S.pack[g])); if (!need) return FAB[k];
    return source(S,need)||(F.rec.some((r,i) => r.out===g&&i!==f.rec) ? SITES[k] : null);
  }
  // La receta que hace falta ahora en un taller, por la misión o por un encargo, si no es la que está puesta. Si no, -1
  function askRec(S,k) {
    const now = recOf(S,k).out, g = GOALS[S.goal], hacen = o => DATA.fab[k].rec.findIndex((r,i) => r.out===o&&recOpen(S,k,i)), falta = o => S.orders.some(q => q&&(q.need[o]||0)>(q.have[o]||0)+S.pack[o]+S.barn[o]);
    if (g&&DATA.goods[g.st]&&DATA.goods[g.st].fab===k) return g.st===now ? -1 : hacen(g.st); if (falta(now)) return -1; const r = DATA.fab[k].rec.find(r => falta(r.out)); return r ? hacen(r.out) : -1;
  }
  function source(S,g) {
    const b = stockAt(S,g); if (b) return roomy(S)<1 ? unpack(S) : b; if (DATA.goods[g].fab) return atFab(S,DATA.goods[g].fab,g); const v = vatOf(g); if (v) return !S.obrador ? null : S.ob[v].b&&roomy(S)<1 ? unpack(S) : atVat(S,v); if (g==='corn') return roomy(S)<1 ? unpack(S) : ripe(S); if (g==='acorn') return S.dehesa ? fodder(S,null,'acorn') : null;
    if (DATA.tree.k[g]) return fruitAt(S,g); if (g==='gmilk') { const o = S.herd.goat.a.find(o => o.free===1); return S.herd.goat.a.some(o => o.free===2) ? Place.gate('goat',.8) : o||null; } if (g==='milk') { const L = ['goat','cow'].filter(h => S.herd[h].on); return L.length ? pickAt(S,L.find(h => S.herd[h].a.some(o => ready(h,o)&&!o.free))||L[0]) : null; }
    const h = {egg:'hen',wool:'sheep',honey:'bee'}[g]||HERDS.find(h => DATA.herd[h].g===g); return h&&(h==='hen'||h==='sheep'&&S.pen||h==='bee'&&S.bees.length||S.herd[h]&&S.herd[h].on) ? pickAt(S,h) : null;
  }
  // El obrador: dentro si hay algo que dejar, curar o recoger; si no, a por la materia prima
  function atVat(S,k) { const V = DATA.vat[k], v = S.ob[k]; return v.b||S.pack[V.a]||v.a>=V.need ? IN('obrador',k) : source(S,V.a); }
  // Poner a la venta: si no llevas nada, a por ello
  const sellAt = (S,L) => { const a = L.find(g => S.pack[g]&&S.shop[g]<(DATA.goods[g].gour?gourmet(S).cap:stall(S).cap))||L.find(g => S.shop[g]); return a ? DATA.goods[a].gour ? POS.gourmet : POS.stall : L.map(g => source(S,g)).find(Boolean); };
  const FROM = {egg:'hen', gold:'hen', shear:'sheep', honey:'bee', pig:'pig', qegg:'quail', perdiz:'perdiz'}, ITS = {propia:'hen', gallo:'hen', bando:'perdiz', cola:'pavo'}, LVL = {nh2:'hen', nh6:'hen', no3:'sheep', nc2:'pig'};
  // Un árbol con fruta madura o, si no, el que más cerca esté de tenerla
  function fruitAt(S,k) { const L = S.trees.filter(t => !k||t.k===k).sort((a,b) => b.g+b.f-a.g-a.f), t = L[0]; return !t ? k ? null : SITES.vivero : t.f>=1&&roomy(S)<DATA.tree.k[t.k].out ? unpack(S) : t; }
  // Cosechas de árbol que faltan para un encargo: la flecha lleva antes al que menos obliga a esperar
  const waits = (S,o) => { let n = 0; for (const k in o.need) if (DATA.goods[k].fruit) { const T = S.trees.filter(t => t.k===k), left = o.need[k]-(o.have[k]||0)-S.pack[k]-(open.barn(S) ? S.barn[k] : 0); if (left>0) n += T.length ? Math.ceil(left/DATA.tree.k[k].out/T.length) : 99; } return n; };
  function spotOf(S,g) {
    if (g.st==='fruit') return fruitAt(S); if (DATA.goods[g.st]&&DATA.goods[g.st].fab) { const k = DATA.goods[g.st].fab; return S.fab[k].on ? atFab(S,k,g.st) : PADS['fab_'+k]; }
    const h = FROM[g.st]||LVL[g.id]; if (h) return pickAt(S,h); if (g.st==='corn') return source(S,'corn'); if (g.st==='acorn') return roomy(S)<1 ? unpack(S) : g.at(S); if (g.st==='milk') return source(S,'milk'); if (g.st==='run') { const n = S.sheep.filter(o => o.wool>=1).length, P = S.p, go = n>1||n&&S.t-S.runT<12;
      if (S.sheep.length<3) return PADS.sheep; if (S.trough2<1&&!n) return pickAt(S,'sheep'); if (roomy(S)<4) return unpack(S); if (go) return g.at(S);
      return P.x>PEN.x0-.5&&P.x<PEN.x1&&P.z>PEN.z0&&P.z<PEN.z1 ? Place.gate('sheep',1.3) : null; } /* se espera fuera: dentro las esquilarías de una en una y no habría racha */
    if (ITS[g.id]) { const w = ITS[g.id]; return DATA.own[w].up.some(u => (g.id==='propia'||u.id===g.id)&&ownInfo(S,w,u.id).open) ? g.at(S) : pickAt(S,w); }
    if (g.st==='yoke'&&!S.herd.ox.a.some(o => o.g>=1&&!o.old)) return pickAt(S,'ox');
    if (g.st==='store') return load(S) ? IN('barn','guardar') : pickAt(S,'hen'); if (g.st==='meal') return S.pack.egg+S.barn.egg<DATA.meal.eggs ? pickAt(S,'hen') : IN('house','cocina'); if (vatOf(g.st)) return atVat(S,vatOf(g.st));
    if (g.at===crate) { const big = g.st==='big', L = S.orders.map((o,i) => ({o,i})).filter(x => x.o&&(!big||x.o.big)).sort((a,b) => waits(S,a.o)-waits(S,b.o)), c = L.find(x => fitsIn(S,x.o)); if (c) return POS.crates[c.i]; for (const {o} of L) for (const k in o.need) if ((o.have[k]||0)<o.need[k]) { const a = source(S,k); if (a) return a; } return L.length ? POS.crates[L[0].i] : null; }
    if (g.st==='wool') return sellAt(S,['wool']); if (g.st==='sold') return sellAt(S,KINDS.filter(k => sells(S,k)&&!DATA.goods[k].gour)); if (g.st==='gourmet') return sellAt(S,KINDS.filter(k => DATA.goods[k].gour&&(sells(S,k)||S.pack[k])));
    if (/^surtido/.test(g.id)) { const L = KINDS.filter(k => sells(S,k)&&!S.shop[k]&&(!DATA.goods[k].gour||S.gourmet)), k = L.find(k => S.pack[k]); if (k) return sellAt(S,[k]); for (const k of L) { const a = source(S,k); if (a) return a; } }
    return g.room ? IN(g.room,g.spot) : g.at(S);
  }
  // Qué hay que coger del granero para la misión de ahora, si es que está ahí
  const wanted = S => { const g = GOALS[S.goal], t = g&&!g.tab ? spotOf(S,g) : null; return t&&t.go==='barn'&&t.g||null; };
  function target(S) {
    const g = GOALS[S.goal]; if (!g||g.tab) return null; const exit = S.room&&{x:0,z:ROOMS[S.room].z-.35};
    if (night(S)&&!g.room&&(['sold','cash','gourmet'].includes(g.st)||g.st==='wool'&&S.pack.wool)) return S.room==='house' ? ROOMS.house.st.cama : exit||DOOR.house;
    let t = spotOf(S,g); if (S.room==='barn'&&roomy(S)<cap(S)*.6&&S.inT>0&&S.at0==='guardar') t = unpack(S); // ya que estás guardando, que quede hueco de verdad
    if (!t) return exit||null; if (!t.go) return exit||t; return S.room===t.go ? ROOMS[t.go].st[t.st]||null : exit||DOOR[t.go];
  }
  const goal = S => { const g = GOALS[S.goal]; return g && {...g, i:S.goal, have:Math.min(g.n, Math.floor(g.st ? S.st[g.st]-S.base : g.v(S)))}; };
  function goals(S) { const g = goal(S); if (!g||g.have<g.n) return; S.done.push(g.id); const m = sync(S); if (g.r) gain(S,g.r); xp(S,g.x); if (m&&m.point&&!S.points) xp(S,DATA.need(S.lvl)-S.xp); if (S.cur==='mimos') S.hens.forEach(h => { h.pet = 0; }); if (S.cur==='pedido') S.ordWait[0] = 0; S.ev.push({k:'goal', t:g.t, r:g.r, x:g.x, card:m&&m.card}); }
  const gain = (S,n) => { S.cash += n; S.st.earned += n; };

  // Qué se puede construir ahora y cuánto cuesta. Aparece poco a poco para no abrumar
  function pads(S) {
    const o = [], c = coop(S), k = 1-sk(S,'obra')/100;
    if (got(S,'gallina')&&S.hens.length<c.cap) o.push({id:'hen', n:'Gallina', c:DATA.hen(S.hens.length)});
    if (got(S,'gallinero2')&&DATA.coop[S.coop+1]) o.push({id:'coop', n:`Espacio para ${DATA.coop[S.coop+1].cap} gallinas`, c:DATA.coop[S.coop+1].c});
    if (got(S,'gallinero2')&&S.tiles.length<24) o.push({id:'plot1', n:'Nuevo maizal', c:DATA.plots[1].c});
    if (got(S,'tortilla')&&S.tiles.length>=24&&S.tiles.length<36) o.push({id:'plot2', n:'Nuevo maizal', c:DATA.plots[2].c});
    if (got(S,'gallinero2')&&DATA.stall[S.stall+1]) o.push({id:'stall', n:'Agrandar tiendita', c:DATA.stall[S.stall+1].c});
    if (!S.pen&&got(S,'ovejas')) o.push({id:'pen', n:'Recinto de ovejas', c:600}); if (S.pen&&S.sheep.length<penCap(S,'sheep')) o.push({id:'sheep', n:'Oveja', c:DATA.sheep.c(S.sheep.length)});
    if (got(S,'abejas')&&S.bees.length<DATA.bee.cap) o.push({id:'bee', n:'Colmena', c:DATA.bee.c(S.bees.length)});
    if (!S.sur&&got(S,'sur')) o.push({id:'sur', n:'Terreno del sur', c:4000});
    if (S.pen&&!S.este) o.push({id:'este', n:'Prado del este', c:2500}); if (S.este&&S.sur&&!S.este2) o.push({id:'este2', n:'Prado del sureste', c:14000}); if (S.este2&&S.dehesa&&!S.este3) o.push({id:'este3', n:'Prado del fondo', c:120000});
    if (S.sur&&!S.dehesa&&got(S,'dehesa')) o.push({id:'dehesa', n:'La dehesa', c:60000}); if (DATA.gourmet.lv[S.gourmet+1]&&(S.gourmet||got(S,'gourmet'))) o.push({id:'gourmet', n:S.gourmet ? 'Ampliar el mostrador gourmet' : 'Mostrador gourmet', c:DATA.gourmet.lv[S.gourmet+1].c});
    if (S.este&&S.dehesa&&DATA.furgo.lv[S.furgo.n+1]) o.push({id:'furgo', n:['Furgoneta','Furgoneta mediana','Furgoneta grande','Camión con chófer'][S.furgo.n], c:DATA.furgo.lv[S.furgo.n+1].c});
    if (S.sur) { for (const h of HERDS) { const H = DATA.herd[h], s = S.herd[h]; if (!S[H.land]) continue; if (!s.on) { if (got(S,{pig:'cerdos',goat:'cabras',cow:'vacas',quail:'codornices',iber:'iberico',perdiz:'perdices',pavo:'pavos',ox:'buey'}[h])) o.push({id:h, n:'Recinto de '+H.pl.toLowerCase(), c:H.open}); } else if (s.a.length<penCap(S,h)) o.push({id:h+'1', n:H.n, c:H.c(s.a.length)}); } if (!S.obrador&&got(S,'obrador')) o.push({id:'obrador', n:'Obrador', c:12000}); }
    if ((got(S,'frutal')||S.trees.length)&&S.trees.length<DATA.tree.cap) for (const t in DATA.tree.k) if (S.lvl>=DATA.tree.k[t].lvl) o.push({id:'tree_'+t, n:DATA.tree.k[t].n, c:Math.round(DATA.tree.k[t].c*Math.pow(DATA.tree.more,S.trees.filter(q => q.k===t).length)/10)*10});
    if (open.talleres(S)) for (const f of FABS) if (!S.fab[f].on&&(f==='telar'||got(S,f))) o.push({id:'fab_'+f, n:DATA.fab[f].n, c:DATA.fab[f].c});
    for (const p of o) { p.c = Math.round(p.c*k); Object.assign(p,PADS[p.id]); }
    return o;
  }
  // Los círculos de mejoras que se ven ahora, con todo lo que ofrece cada edificio
  function sites(S) {
    const P = pads(S), out = [], more = got(S,'banco'); for (const id in SITES) {
      const T = SITES[id], buys = P.filter(p => T.pads.includes(p.id)), built = T.fab ? S.fab[id].on : id==='talleres' ? FABS.some(k => S.fab[k].on) : id==='sheep' ? S.pen : id==='bee' ? S.bees.length>0 : id==='vivero' ? S.trees.length>0 : DATA.herd[id] ? S.herd[id].on : id==='obrador' ? S.obrador : id==='furgo' ? S.furgo.n>0 : id==='campo1' ? S.tiles.length>=24 : id==='campo2' ? S.tiles.length>=36 : id==='coop'||id==='campo'||id==='tienda'||id==='casa'&&got(S,'siesta'), ups = [];
      if (built&&id==='casa') { const c = casaInfo(S); if (c) ups.push(c); }
      else if (built&&T.fab) for (const u of ['vel','esp']) ups.push(fabInfo(S,id,u)); else if (built&&more) { for (const k of T.tools) ups.push({tool:k}); if (T.land!==undefined) for (const k in DATA.tierra) ups.push(landInfo(S,T.land,k));
        if (id==='sheep'||DATA.herd[id]) for (const k of ['esp','com']) ups.push(upInfo(S,id,k)); const h = id==='coop' ? 'hen' : id; if (DATA.own[h]) for (const u of DATA.own[h].up) ups.push(ownInfo(S,h,u.id)); if (id==='obrador') ups.push(upInfo(S,id,'obrador')); }
      // can: hay algo que se puede pagar ahora. min: lo más barato que queda. max: ya no queda nada, ni ahora ni más adelante
      const costs = [...buys.map(p => p.c), ...ups.map(u => u.tool ? DATA.tool[u.tool].c[S.tool[u.tool]] : (u.own||u.casa)&&!u.open ? undefined : u.c)].filter(c => c!==undefined), wait = ups.some(u => (u.own||u.casa)&&u.c!==undefined&&!u.open)||id==='vivero'&&S.trees.length<DATA.tree.cap&&Object.values(DATA.tree.k).some(k => S.lvl<k.lvl)||id==='talleres'&&FABS.some(k => !S.fab[k].on), min = costs.length ? Math.min(...costs) : 0;
      const full = built&&(more||id==='casa')&&!costs.length&&!wait&&(id==='tienda' ? !DATA.stall[S.stall+1]&&S.gourmet>=DATA.gourmet.lv.length-1 : id==='campo' ? S.tiles.length>=36 : id==='bee' ? S.bees.length>=DATA.bee.cap : id==='coop' ? !DATA.coop[S.coop+1] : true);
      if (buys.length||ups.length||full||(built&&(T.fab||id==='talleres'||id==='vivero'||id==='sheep'||DATA.herd[id]))) out.push({id, ...T, buys, ups, built, wait, min, max:full, can:min>0&&S.cash>=min});
    } return out;
  }
  // La casa: siguiente fase, lo que cuesta y las cosas que pide, de la mochila o del granero
  const hay = (S,g) => S.pack[g]+S.barn[g];
  // Las cosas se pueden ir dejando por partes junto al círculo de la casa: se quedan en S.casa.d hasta que se hace la obra
  const dejado = (S,g) => S.casa.d[g]||0, paraCasa = S => { const n = !S.visita&&got(S,'siesta')&&Casa.F[S.casa.f+1]; return n&&Object.keys(n.need).find(g => S.pack[g]>0&&dejado(S,g)<n.need[g])||null; };
  function dejaCasa(S,ev) { const p = SITES.casa, g = near(S.p,p,1.5)&&paraCasa(S); if (!g) return; const n = Casa.F[S.casa.f+1].need[g]; S.pack[g]--; S.casa.d[g] = dejado(S,g)+1; act(S,'put',.22,{x:p.x,z:p.z-1}); ev.push({k:'fly', g, from:'me', to:{x:p.x,z:p.z-.9,y:.5}}); if (!S.pack[g]||S.casa.d[g]>=n) ev.push({k:'obra', g, d:S.casa.d[g], n, x:p.x, z:p.z}); }
  function casaInfo(S) { const n = Casa.F[S.casa.f+1]; if (!n) return null; const need = Object.keys(n.need).map(g => ({g,n:n.need[g],d:dejado(S,g),have:Math.min(n.need[g],dejado(S,g)+hay(S,g))})); return {casa:1, n:n.n, d:n.d, c:cost(S,n.c), need, open:need.every(q => q.have>=q.n)}; }
  function casaUp(S) { const u = casaInfo(S); if (!u||!u.open||S.cash<u.c||S.act) return false; S.cash -= u.c; for (const q of u.need) { const m = q.n-q.d, a = Math.min(m,S.pack[q.g]); S.pack[q.g] -= a; S.barn[q.g] -= m-a; } S.casa.d = {}; Casa.grow(S); S.st.tool++; xp(S,40*S.casa.f); act(S,'build',2,{lock:1,x:DOOR.house.x,z:-7.7}); S.ev.push({k:'built', id:'casa', x:-11.5, z:-6}); return true; }
  // Lo que falta para la fase f: o las cosas que pide, o el círculo de la casa
  const casaAt = S => { const u = casaInfo(S), q = u&&u.need.find(q => q.have<q.n); return q&&source(S,q.g)||SITES.casa; };
  // Muebles: se compran al ponerlos, se mueven, se guardan sin coste y se vuelven a sacar
  function mueble(S,o,n=-1,from='') {
    const q = Casa.snap(S,{k:o.k,x:o.x,z:o.z,r:o.r||0,c:o.c||0}), c = S.casa; if (Casa.check(S,q,n)) return false;
    if (n>=0) c.m[n] = q; else { if (from==='g') { const i = c.g.findIndex(e => e.k===o.k&&e.c===o.c0); if (i<0) return false; c.g.splice(i,1); } else { const p = Casa.M[o.k].c; if (!p||S.cash<p) return false; S.cash -= p; xp(S,10); } c.m.push(q); S.st.mueble = (S.st.mueble||0)+1; }
    c.v++; if (S.room==='house') Casa.aparta(S,S.p); return true; }
  function guardar(S,n) { const c = S.casa, o = c.m[n]; if (!o||Casa.M[o.k].fijo) return false; c.m.splice(n,1); c.g.push({k:o.k,c:o.c||0}); c.v++; return true; }
  function pintar(S,k,i) { if (!Casa.P[k]||!Casa.P[k].c[i]||S.casa.f<(Casa.P[k].fuera?2:1)) return false; S.casa.p[k] = i; S.casa.v++; return true; }
  // El hogar alarga la siesta y la tortilla: un 1 % por punto
  const hogar = S => 1+Casa.hogar(S)/100;
  function upInfo(S,h,k) { const U = DATA.pen[k], l = k==='obrador' ? S.up.obrador : S.up[h][k], base = k==='obrador' ? 1 : DATA.pen.open[h]||DATA.herd[h].open; return {k, n:U.n, l, c:U.c[l]===undefined ? undefined : cost(S,Math.round(U.c[l]*base/10)*10), now:U.v[l], next:U.v[l+1]}; }
  function upgrade(S,h,k) { const u = upInfo(S,h,k); if (u.c===undefined||S.cash<u.c) return false; S.cash -= u.c; if (k==='obrador') S.up.obrador++; else S.up[h][k]++; S.st.tool++; xp(S,25); act(S,'build',1.1,{lock:1,...(PADS[h]||{})}); S.ev.push({k:'built', id:h, ...PADS[h]}); return true; }
  // Comprar un animal, una ampliación o un edificio desde su menú
  function buy(S,id) { if (/^tree_/.test(id)) { const q = Place.treeSpot(S,S.p); return q&&plant(S,id.slice(5),q.x,q.z); } const p = pads(S).find(p => p.id===id); if (!p||S.cash<p.c) return false; if (/^fab_/.test(id)) { const f = id.slice(4), o = Place.off(S.map,f); if (!Place.check(S,f,o[0],o[1]).ok) { const q = Place.first(S,f,S.p); if (!q) return false; Place.put(S,f,...q); } } S.cash -= p.c; if (mile(S,'obra')&&p.c>0&&R()<.1) { S.cash += p.c; S.ev.push({k:'gratis', n:p.c, x:S.p.x, z:S.p.z}); } build(S,id); if (!/^(hen|sheep|.*1)$/.test(id)||id==='plot1') act(S,'build',1.1,{lock:1}); return p; }
  const newSheep = () => ({...Place.gate('sheep',-1.2), a:1.5+(PEN.rt||0)*Math.PI/2, tx:null, tz:null, w:.5, wool:.55, k:R()<.18?1:0, pet:R()*10});
  const newBeast = h => { const p = DATA.herd[h].pen; return {...Place.gate(h,-1.3), a:(p.gx===Place.hm(p).x0?1.5:-1.5)+(p.rt||0)*Math.PI/2, tx:null, tz:null, w:.5, g:DATA.herd[h].mode==='milk'?1:0, m:.4, k:R()<.4?1:0, pet:R()*10}; };
  function build(S,id) {
    delete S.paid[id]; S.away = 0;
    if (id.startsWith('fab_')) S.fab[id.slice(4)].on = 1;
    else if (id==='hen') { const h = newHen(S,0); Object.assign(h,Place.gate('coop',-.8)); if (S.hens.length>5&&R()*100<DATA.breed.hen*(1+S.skill.suerte*.15)||lastHen(S)) { h.k = 3; meet(S,'hen',{r:2,x:h.x,z:h.z}); } S.hens.push(h); S.st.hens++; }
    else if (id==='furgo') S.furgo.n++; else if (id==='bee') S.bees.push({h:.35}); else if (id==='sur') S.sur = 1; else if (id==='obrador') S.obrador = 1; else if (id==='dehesa') S.dehesa = 1; else if (/^este/.test(id)) S[id] = 1; else if (id==='gourmet') S.gourmet = Math.min(DATA.gourmet.lv.length-1,S.gourmet+1); else if (DATA.herd[id]) { S.herd[id].on = 1; S.herd[id].food = 4; S.herd[id].a.push(newBeast(id)); } else if (DATA.herd[id.slice(0,-1)]) S.herd[id.slice(0,-1)].a.push(newBeast(id.slice(0,-1)));
    else if (id==='pen') { S.pen = 1; S.sheep.push(newSheep()); } else if (id==='sheep') S.sheep.push(newSheep()); else if (id==='coop') S.coop++; else if (id==='stall') S.stall++;
    else for (let i=0;i<12;i++) S.tiles.push(.5+R()*.4);
    xp(S,id==='hen'?8:30); S.ev.push({k:'built', id, ...PADS[id]});
  }
  function train(S,k) { if (!S.points||S.skill[k]>=DATA.skill[k].v.length-1) return false; S.points--; S.skill[k]++; S.st.skill++; S.ev.push({k:'up'}); return true; }
  function buyTool(S,k) { const c = DATA.tool[k].c[S.tool[k]]; if (c===undefined||S.cash<c) return false; S.cash -= c; S.tool[k]++; S.st.tool++; xp(S,15); act(S,'build',1.3,S.room?{lock:1,x:4.6,z:.2}:{lock:1}); S.ev.push({k:'up'}); const at = !S.room&&{abono:{x:DATA.plots[0].x+2,z:DATA.plots[0].z+3.5},comedero:POS.trough,nidal:POS.henHouse}[k]; if (at) S.ev.push({k:'built', id:k, x:at.x, z:at.z}); return true; }
  function setPrice(S,i) { if (i!==S.price) { S.price = i; S.st.price++; } }
  const enCamino = (S,p) => S.caminos&&(DATA.camino[S.caminos.c[Place.baldosa(p.x,p.z)]]||{h:1}).h!==1;
  // Lo que cuesta pasar de unos caminos a otros. Quitar una baldosa devuelve lo que valía
  const obraCaminos = (a,b) => { let n = 0; for (const k in b) if (b[k]!==a[k]) n += DATA.camino[b[k]].c; for (const k in a) if (a[k]!==b[k]) n -= DATA.camino[a[k]].c; return n; };
  function caminar(S,antes,c) { const n = obraCaminos(antes,c); if (n>S.cash) return false; S.cash -= n; S.caminos = {v:S.caminos.v+1,c}; return true; }
  function nap(S) { if (S.t<S.napAt||S.act) return false; S.napAt = S.t+DATA.nap.wait; act(S,'sleep',3.4,{lock:1, end() { S.buff.speed = S.t+DATA.nap.long*hogar(S); S.st.nap++; S.ev.push({k:'buff', b:'speed'}); }}); return true; }
  // La tortilla gasta primero lo que llevas y luego lo del granero
  function meal(S) { const n = DATA.meal.eggs; if (S.pack.egg+S.barn.egg<n||on(S,'xp')||S.act) return false; const a = Math.min(n,S.pack.egg); S.pack.egg -= a; S.barn.egg -= n-a; const co = Casa.at(S,'cocina'); act(S,'cook',3.2,{lock:1, x:co.x, z:co.z, end() { S.buff.xp = S.t+DATA.meal.long*hogar(S); S.st.meal++; S.ev.push({k:'buff', b:'xp'}); }}); return true; }
  const album = S => DATA.album.map(a => { const i = S.album[a.id]||0, n = a.at[i]; return {...a, i, goal:n, have:S.st[a.st], pay:[60,200,600,2000,8000,25000,80000][i], ok:n!==undefined&&S.st[a.st]>=n}; });
  function claim(S,id) { const a = album(S).find(a => a.id===id); if (!a||!a.ok) return 0; S.album[id] = a.i+1; gain(S,a.pay); xp(S,40*(a.i+1)); return a.pay; }
  function enter(S,room) { S.out = {...rel(DOOR[room],0,.9), a:(DOOR[room].rt||0)*Math.PI/2}; S.room = room; S.p = {x:0, z:ROOMS[room].z-1.9, a:Math.PI}; if (S.dog) Object.assign(S.dog,{x:1,z:S.p.z,egg:null}); S.away = 0; S.at0 = null; S.st[room]++; }
  let fromT = 0; // segundos desde que saliste por una puerta
  function leave(S) { S.p = {...S.out}; S.from = S.room; fromT = 0; S.room = null; S.away = 0; if (S.dog) Object.assign(S.dog,{x:S.p.x+.8,z:S.p.z}); }

  const hearts = (S,n) => DATA.hearts.filter(v => (S.amigo[n]||0)>=v).length;
  // Los encargos los prepara y los entrega solo el jugador. owed: cuánto falta por reunir de algo, sin contar lo que ya llevas
  const short = (S,g) => S.orders.reduce((n,o) => n+(o ? Math.max(0,(o.need[g]||0)-(o.have[g]||0)) : 0),0), owed = (S,g) => Math.max(0,short(S,g)-S.pack[g]), fitsIn = (S,o) => Object.keys(o.need).some(g => S.pack[g]&&(o.have[g]||0)<o.need[g]), carrying = S => S.orders.some(o => o&&fitsIn(S,o));
  // Coger del granero, de una vez, lo que piden los encargos
  function gather(S) { let n = 0; for (const g of KINDS) { const k = Math.min(S.barn[g],owed(S,g),cap(S)-load(S)); if (k>0) { S.barn[g] -= k; S.pack[g] += k; n += k; } } if (n) act(S,'grab',.4); return n; }
  // Los encargos crecen con la granja: con la dehesa y con cada nivel del gourmet piden más y pagan mejor. De 0 a 4
  const tamano = S => (S.dehesa ? 1 : 0)+Math.min(3,S.gourmet);
  function makeOrder(S,big) {
    const busy = S.orders.filter(Boolean).map(o => o.who), who = DATA.folk.filter(n => !busy.includes(n)), k = S.st.orders, lay = S.hens.length, need = {}, me = who[Math.floor(R()*who.length)], like = DATA.gusto[me];
    if (k===0) need.egg = 5; else { const q = {egg:() => Math.min(30,Math.round(4+R()*lay*.6+k*.2)), corn:() => Math.round(5+R()*S.tiles.length*.25), wool:() => 2+Math.floor(R()*S.sheep.length*.9)}, monte = S.pack.gmilk+S.barn.gmilk, quesos = S.pack.monte+S.barn.monte, viene = g => { const h = HERDS.find(h => DATA.herd[h].g===(g==='jamon'?'iberico':g)); return !DATA.goods[g].gour||!!DATA.goods[g].fab||!h||S.herd[h].on>0||S.pack[g]+S.barn[g]>=4; } /* lo gourmet, solo si ya tienes el animal que lo da */, can = KINDS.filter(g => g==='corn'||sells(S,g)&&viene(g)&&(g!=='gmilk'||monte>0)&&(g!=='monte'||quesos>0)&&(!DATA.goods[g].fab||S.pack[g]+S.barn[g]>0||!!atFab(S,DATA.goods[g].fab,g))); /* y de los talleres, solo lo que ahora se puede hacer */ /* leche y queso de monte: solo lo que ya tienes, porque dependen de que se escape una cabra */ q.gmilk = () => Math.min(monte,1+Math.floor(R()*2)); for (const g of KINDS) if (DATA.goods[g].fab) q[g] = DATA.goods[g].p<100 ? () => 2+Math.floor(R()*3) : () => DATA.goods[g].p<300 ? 1+Math.floor(R()*2) : 1; /* de los talleres, pocos: cada uno lleva su tiempo */ for (const g of ['milk','meat','cheese','chorizo','honey']) q[g] = () => 2+Math.floor(R()*4); q.qegg = () => 3+Math.floor(R()*7); for (const g of ['perdiz','pavo','buey','jamon']) q[g] = () => 1+Math.floor(R()*2); q.monte = () => Math.min(quesos,1); /* fruta: nunca más de la que dan tus árboles de una vez */ const crop = g => DATA.tree.k[g].out*S.trees.filter(t => t.k===g).length; for (const g in DATA.tree.k) q[g] = () => Math.min(2+Math.floor(R()*4),Math.max(1,crop(g))); const two = can.filter(g => S.orders.filter(o => o&&o.need[g]).length<2), a = can.includes(like)&&two.includes(like)&&R()<.65 ? like : (two.length?two:can)[Math.floor(R()*(two.length||can.length))]; need[a] = q[a](); if (k>1&&R()<.4) { const b = can[Math.floor(R()*can.length)]; need[b] ||= q[b](); }
      { const T = 1+DATA.order.crece*tamano(S); for (const g in need) if (!DATA.goods[g].fab&&!DATA.goods[g].fruit&&g!=='gmilk') need[g] = Math.min(60,Math.round(need[g]*T)); else if (DATA.goods[g].fab&&g!=='monte'&&T>1.5) need[g]++; }
      if (big) { for (const g of can.filter(g => !need[g]).sort(() => R()-.5)) if (Object.keys(need).length<DATA.order.big.kinds) need[g] = q[g](); for (const g in need) need[g] = g==='gmilk' ? Math.min(monte,Math.ceil(need[g]*DATA.order.big.many)) : g==='monte' ? Math.min(quesos,2) : DATA.goods[g].fab ? Math.min(need[g]+1,DATA.goods[g].p<100 ? 5 : 2) : DATA.goods[g].fruit ? Math.min(Math.ceil(need[g]*DATA.order.big.many),Math.max(1,crop(g))) : Math.ceil(need[g]*DATA.order.big.many); } }
    let v = 0; for (const g in need) v += need[g]*(g==='corn'?4:Math.max(DATA.goods[g].p,base(S,g)/1.35)); // el maíz cuesta más trabajo del que vale en la tiendita
    const B = big ? DATA.order.big : null, T = B ? B.say : DATA.say; return {who:me, ...(B?{big:1}:{}), say:T[Math.floor(R()*T.length)], need, have:{}, pay:Math.max(40,Math.ceil(v*DATA.order.pay*(1+DATA.order.mejor*tamano(S))*(B?B.pay:1)*charm(S)*(1+sk(S,'trato')/100+hearts(S,me)*.06)/5)*5), t:S.t};
  }
  const orderDone = o => Object.keys(o.need).every(g => (o.have[g]||0)>=o.need[g]);
  function dropOrder(S,i) { const o = S.orders[i]; if (!o) return; for (const g in o.have) { const n = Math.min(o.have[g], cap(S)-load(S)); if (n>0) S.pack[g] += n; } S.orders[i] = null; S.ordWait[0] = Math.max(S.ordWait[0],60); }

  // Vallas y edificios: rectángulos que no se pisan
  function walls(S) {
    Place.use(S);
    const h = POS.henHouse, r = (x0,x1,z0,z1) => ({x0,x1,z0,z1}), D = Place.hm(DOOR.obrador);
    return [...penWalls('coop',{...Place.hm(coop(S)),gz0:POS.gate.z0,gz1:POS.gate.z1},1), r(h.x-h.w/2,h.x+h.w/2,h.z-h.d/2,h.z+h.d/2),
      r(POS.counter.x0,POS.counter.x1,-8.1,-7.4), r(-14.2,-7,-9.2,-6.2), r(-5.7,-.3,-9.2,-7.4), r(-8.7,-3.5,10.7,14), ...(S.tool.estante>0 ? [r(-9.9,-8.6,12,13.7)] : []), ...(S.tool.estante>1 ? [r(-10.2,-8.6,10.7,12)] : []), r(-13.8,-9.8,6.6,10.4), r(-7.1,-5.9,-8,-6.9), r(-3.4,-2.4,13.95,14.15), ...(S.este ? [...(S.dehesa||S.furgo&&S.furgo.n ? [r(18.6,34,-12,-4.7), r(14.5,18.6,-12,-6.9)] : [r(14.5,34,-12,-4.7)]), ...(S.este2?[]:[r(14.5,34,16.5,36)]), ...(S.este3?[]:[r(14.5,34,35.5,60)])] : []), ...plantado(S).map(t => r(t.x-.16,t.x+.16,t.z-.16,t.z+.16)), ...S.bees.map((b,i) => r(BEES[i].x-.35,BEES[i].x+.35,BEES[i].z-.3,BEES[i].z+.3))].concat(penWalls('sheep',Place.hm(PEN),S.pen), ...HERDS.filter(h => S[DATA.herd[h].land]).map(h => penWalls(h,Place.hm(DATA.herd[h].pen),S.herd[h].on)), S.dehesa ? OAKS.map(o => r(o.x-.12,o.x+.12,o.z-.12,o.z+.12)) : [], S.gourmet ? [r(10.2,14.4,-8.1,-7.4)] : [], S.sur&&S.obrador ? [Place.box('obrador',D.x-2.6,D.x+2.6,D.z-4,D.z-.7)] : [], S.fab ? FABS.filter(k => S.fab[k].on).map(k => Place.rect(S.map,k)) : []);
  }
  // Un recinto: cerrado del todo o con su puerta
  const penWalls = (k,p,on) => { const r = (...a) => Place.box(k,...a); if (!on) return [r(p.x0,p.x1,p.z0,p.z1)]; const g = p.gx??p.x0, o = g===p.x0 ? p.x1 : p.x0; return [r(p.x0,p.x1,p.z0,p.z0), r(p.x0,p.x1,p.z1,p.z1), r(o,o,p.z0,p.z1), r(g,g,p.z0,p.gz0), r(g,g,p.gz1,p.z1)]; };
  // Hacia dónde mira quien come: al comedero, que va a lo largo
  const morro = (t,o) => (t.rt||0)%2 ? {x:o.x,z:t.z} : {x:t.x,z:o.z};
  const inside = (room,S) => { const {x,z} = ROOMS[room]; return room==='house' ? Casa.rects(S) : room==='obrador' ? [{x0:-x,x1:x,z0:-z,z1:-2.1}] : [{x0:-x,x1:-3.9,z0:-2.6,z1:1.6},{x0:-3,x1:3.4,z0:-z,z1:-2.7},{x0:4.4,x1:x,z0:-1.2,z1:1.6}]; };
  function push(p,w,r) { const x = clamp(p.x,w.x0,w.x1), z = clamp(p.z,w.z0,w.z1), dx = p.x-x, dz = p.z-z, d = hyp(dx,dz); if (d>=r) return; if (d>1e-5) { p.x = x+dx/d*r; p.z = z+dz/d*r; return; }
    const o = [[p.x-w.x0,-1,0],[w.x1-p.x,1,0],[p.z-w.z0,0,-1],[w.z1-p.z,0,1]].sort((a,b) => a[0]-b[0])[0]; p.x += o[1]*(o[0]+r); p.z += o[2]*(o[0]+r); }

  // Lo que está haciendo el personaje, para que se vea. lock: no puede andar hasta terminar, y entonces pasa end
  const act = (S,k,l,o={}) => { if (S.act&&S.act.lock) return; S.act = {k,t:S.act&&S.act.k===k&&S.act.t<S.act.l ? S.act.t%S.act.l : 0,l,...o}; if (o.x!==undefined) { S.act.a = Math.atan2(o.x-S.p.x,o.z-S.p.z); } };
  const farmKey = S => [Place.key,S.tool.estante,S.fab ? FABS.map(k => S.fab[k].on).join('') : '',S.este,S.este2,S.este3,S.coop,S.pen,S.sur,S.dehesa,S.gourmet,S.furgo.n>0,S.obrador,S.bees.length,plantado(S).map(t => t.x+'_'+t.z),...HERDS.map(h => S.herd[h].on)].join();
  function step(S,dt,ix,iz) {
    Place.use(S); if (S.act) { const c = S.act; c.t += dt; if (c.lock) { ix = iz = 0; S.p.a = c.a??S.p.a; } if (c.t>=c.l) { S.act = null; if (c.end) c.end(); } }
    S.t += dt; const P = S.p, m = Math.min(1,hyp(ix,iz)), ev = S.ev;
    S.moving = m;
    if (m>.05) {
      const v = sk(S,'piernas')*(on(S,'speed')?1.25:1)*(!S.room&&enCamino(S,P)?DATA.ir:1)*(S.act&&['cut','sow'].includes(S.act.k)&&!mile(S,'piernas')?.6:1)*m, l = hyp(ix,iz), ox = P.x, oz = P.z; P.x += ix/l*v*dt; P.z += iz/l*v*dt;
      const to = Math.atan2(ix,iz); let d = to-P.a; d = Math.atan2(Math.sin(d),Math.cos(d)); P.a += d*Math.min(1,dt*14); P.a = Math.atan2(Math.sin(P.a),Math.cos(P.a));
      const key = S.room==='house' ? 'house'+S.casa.v : S.room||farmKey(S); if (S.wallsOf!==key) { S.walls = S.room ? inside(S.room,S) : walls(S); S.wallsOf = key; }
      for (let i=0;i<2;i++) for (const w of S.walls) push(P,w,.42);
      const q = ROOMS[S.room], B = q ? {x0:.4-q.x,x1:q.x-.4,z0:.4-q.z,z1:q.z-.2} : {...WORLD, x1:S.este?EAST:WORLD.x1, z1:S.dehesa?56.6:S.sur?35:16}; P.x = clamp(P.x,B.x0,B.x1); P.z = clamp(P.z,B.z0,B.z1); S.st.walk += hyp(P.x-ox,P.z-oz);
    }
    if (got(S,'siesta')) { S.hoy ||= today(S); const n = night(S); S.clock += dt; if (!n&&night(S)) S.ev.push({k:'noche', first:S.dia===1}); if (S.clock>=DAY) dawn(S); if (night(S)) S.orders.forEach(o => { if (o) o.t = (o.t??S.t)+dt; }); }
    crops(S,dt); hens(S,dt); flock(S,dt); herds(S,dt); flee(S,dt); vats(S,dt); fabs(S,dt); whistle(S); hives(S,dt); oaks(S,dt); trees(S,dt); team.step(S,dt); dog(S,dt); shop(S,dt); orders(S,dt); furgo(S,dt);
    S.tick -= dt; if (S.tick<=0) { S.tick = Math.max(.035,.09-cap(S)*.0015)*(mile(S,'fuerza')?.5:1); S.room ? shelves(S) : hands(S); }
    spots(S,dt); goals(S); masts(S); { const X = extra(); if (X) X.step(S,dt); }
  }
  // Lo que llevaba ganado al empezar el día, para el resumen de la mañana siguiente
  const today = S => ({e:S.st.earned, s:S.st.sold, o:S.st.orders});
  function morning(S) {
    if (has(S,'madruga')) { const u = v => v<0 ? v : Math.min(1,v+.6); S.tiles = S.tiles.map(u); S.sheep.forEach(o => { if ((o.g??1)>=1) o.wool = u(o.wool); else o.g = u(o.g); }); S.bees.forEach(b => { b.h = u(b.h); }); S.trees.forEach(t => { if (t.g<1) t.g = u(t.g); else t.f = u(t.f); }); for (const h of HERDS) S.herd[h].a.forEach(o => { if (o.g<1) o.g = u(o.g); else o.m = u(o.m||0); }); }
    if (has(S,'vecinas')) { const L = KINDS.filter(g => sells(S,g)&&S.barn[g]<barnCap(S)), g = L[Math.floor(R()*L.length)]; if (g) { const n = Math.min(DATA.goods[g].gour?2:5,barnCap(S)-S.barn[g]), who = DATA.folk[Math.floor(R()*DATA.folk.length)]; S.barn[g] += n; S.ev.push({k:'regalo', g, n, who}); } }
  }
  function dawn(S,slept) { morning(S); const a = S.hoy||today(S), b = today(S); S.clock = 0; S.dia++; S.hoy = b; if (ow(S,'hen','gallo')) { S.cock = S.t+ow(S,'hen','gallo'); S.ev.push({k:'gallo', n:ow(S,'hen','gallo')}); } S.ev.push({k:'amanece', slept, dia:S.dia, earned:b.e-a.e, sold:b.s-a.s, orders:b.o-a.o}); }
  // Dormir hasta la mañana: el maíz crece y el obrador trabaja lo que quedaba de noche, y te levantas descansado
  function sleep(S) { if (!night(S)||S.act) return false; act(S,'sleep',2.6,{lock:1, end() { S.buff.speed = S.t+DATA.nap.long*hogar(S); S.st.nap++; if (!night(S)) return; /* amaneció mientras se acostaba */ const r = Math.max(0,DAY-S.clock); S.tiles = S.tiles.map((g,i) => g<0 ? g : Math.min(1,g+r/growTime(S,i/12|0))); quiet = 1; for (let i=0;i<r;i++) { vats(S,1); fabs(S,1); } quiet = 0; for (const w of S.staff) { w.act = null; w.job = null; w.path = []; } dawn(S,1); }}); return true; }
  // Puertas y puntos de los interiores. S.away evita entrar y salir sin querer: hay que apartarse antes
  const SITEK = Object.keys(SITES);
  function spots(S,dt) {
    const P = S.p; let at = null;
    if (S.room) { if (near(P,{x:0,z:ROOMS[S.room].z-.2},.75)) at = 'exit'; else for (const k in ROOMS[S.room].st) if (near(P,ROOMS[S.room].st[k],.75)) at = k; }
    else { if (S.from&&(!near(P,DOOR[S.from],1.6)||(fromT += dt)>4&&target(S)===DOOR[S.from])) S.from = null; for (const k in DOOR) if (k!==S.from&&near(P,DOOR[k],.6)&&open[k](S)) at = k; } /* al salir, esa puerta no responde hasta que te apartas de verdad */ if (!at&&!S.room&&open.perro(S)&&near(P,POS.kennel,.7)) at = 'perro'; if (!at&&!S.room&&open.equipo(S)&&near(P,POS.board,.7)) at = 'equipo'; if (!at&&!S.room&&SITEK.some(k => near(P,SITES[k],.75))) for (const s of sites(S)) if (near(P,s,.75)) at = 'sitio:'+s.id; /* la lista completa cuesta: solo si hay un círculo cerca */
    if (at==='sitio:casa'&&paraCasa(S)) at = null; /* primero deja lo que lleva; luego se abre la obra */ if (at!==S.at0) { S.at0 = at; S.inT = 0; S.said = 0; } if (!at) { S.away = 1; return; }
    S.inT += dt; if (S.inT>.16&&!S.said&&S.away&&(at==='exit'||DOOR[at]||S.moving<.05||S.inT>1.1)) { S.said = 1; if (at==='exit') S.ev.push({k:'leave'}); else if (DOOR[at]) S.ev.push({k:'enter', room:at}); else if (at.startsWith('sitio:')||['perro','equipo','cama','espejo','cocina','album','banco','resto'].includes(at)) S.ev.push({k:'spot', id:at}); }
  }
  // El obrador trabaja solo mientras tenga materia prima y sitio
  function vats(S,dt) { for (const k in DATA.vat) { const V = DATA.vat[k], v = S.ob[k]; if (v.a<V.need||v.b>=vatMax(S)) continue; v.t += dt*vatV(S); if (v.t>=V.t) { v.t = 0; v.a -= V.need; v.b++; S.st[V.b]++; xp(S,4); if (S.room==='obrador') S.ev.push({k:'made', id:k}); } } }
  function take(S,g,q=1e9) { const n = Math.min(q,S.barn[g],cap(S)-load(S)); if (n<=0) return; S.barn[g] -= n; S.pack[g] += n; act(S,'grab',.4); }
  function shelves(S) {
    if (S.room==='obrador'&&DATA.vat[S.at0]) { const V = DATA.vat[S.at0], v = S.ob[S.at0], p = ROOMS.obrador.st[S.at0]; if (S.pack[V.a]&&v.a<vatMax(S)) { S.pack[V.a]--; v.a++; act(S,'put',.22,{x:p.x,z:-3}); S.ev.push({k:'fly', g:V.a, from:'me', to:{x:p.x-.5,z:-2.6,y:1.2}}); } else if (v.b&&load(S)<cap(S)) { v.b--; S.pack[V.b]++; act(S,'grab',.22); S.ev.push({k:'fly', g:V.b, from:{x:p.x+1,z:-2.5,y:1.1}, to:'me'}); } else if (v.a>=V.need&&S.moving<.05) act(S,'stir',.6,{x:p.x-.3,z:-3}); return; }
    if (S.room!=='barn'||!S.at0) return; const at = S.at0;
    if (at==='guardar') { const g = KINDS.find(g => S.pack[g]&&S.barn[g]<barnCap(S)); if (g) { S.pack[g]--; S.barn[g]++; S.st.store++; act(S,'put',.22,{x:-4.4,z:0}); S.ev.push({k:'fly', g, from:'me', to:{x:-4.4,z:0,y:1}}); } }
  }
  // Mazorca doble, según la semilla de esa tierra
  const twin = (S,i) => R()*100<DATA.tierra.semilla.v[S.tierra[i/12|0].semilla];
  function crops(S,dt) {
    const v = S.tierra.map((_,i) => dt/growTime(S,i)), full = cap(S), P = hero(S);
    let cut = -1, sow = -1, dc = 1.25*rch(S), ds = 1.25*rch(S); const wet = has(S,'regadera')&&!S.room; let drops = 0;
    for (let i=0;i<S.tiles.length;i++) {
      const g = S.tiles[i]; if (g>=0&&g<1) { let q = v[i/12|0]; if (wet) { const t = tileAt(i); if (near(P,t,2)) { q *= 4; drops++; if (R()<dt*1.6) S.ev.push({k:'riega', ...t}); } } S.tiles[i] = Math.min(1,g+q); continue; }
      const t = tileAt(i), d = hyp(t.x-P.x,t.z-P.z); if (g<0) { if (d<ds) { ds = d; sow = i; } } else if (d<dc) { dc = d; cut = i; }
    }
    // Segar y sembrar llevan un gesto cada uno. El maíz no llena toda la mochila: siempre queda sitio para los huevos
    if ((S.cool -= dt)>0) return; const quick = Math.max(.07,.23-.02*S.skill.verde)*(mile(S,'verde')?.5:1);
    if (cut>=0&&!maizDeSobra(S)&&load(S)<full&&S.pack.corn<Math.ceil(full*.75)) { const t = tileAt(cut); S.tiles[cut] = -1; S.pack.corn++; S.st.corn++; if (load(S)<full&&twin(S,cut)) { S.pack.corn++; S.st.corn++; S.ev.push({k:'doble', ...t}); } xp(S,1); S.cool = quick; act(S,'cut',.26,t); S.ev.push({k:'cut', ...t},{k:'fly', g:'corn', from:{...t,y:.8}, to:'me'}); }
    else if (sow>=0) { const t = tileAt(sow); S.tiles[sow] = 0; S.st.sow++; S.cool = quick; act(S,'sow',.3,t); S.ev.push({k:'sow', ...t}); }
  }
  // Los animales no se meten unos dentro de otros y se apartan un poco cuando pasas
  function apart(S,L,r,b,dt) {
    const P = S.act&&S.act.lock ? null : hero(S), k = Math.min(1,dt*6);
    for (let i=0;i<L.length;i++) { const a = L[i], ra = r*(.55+.45*(a.age??a.g??1));
      for (let j=i+1;j<L.length;j++) { const c = L[j], m = ra+r*(.55+.45*(c.age??c.g??1)), dx = a.x-c.x||.01, dz = a.z-c.z||.01, d2 = dx*dx+dz*dz; if (d2>=m*m) continue; const d = Math.sqrt(d2), q = (m-d)/2*k/d; a.x += dx*q; a.z += dz*q; c.x -= dx*q; c.z -= dz*q; }
      if (P) { const m = ra+.22, dx = a.x-P.x||.01, dz = a.z-P.z||.01, d = hyp(dx,dz); if (d<m) { a.x += dx/d*(m-d)*k; a.z += dz/d*(m-d)*k; } }
      a.x = clamp(a.x,b.x0,b.x1); a.z = clamp(a.z,b.z0,b.z1); }
  }
  function turn(o,to,dt) { const a = Math.atan2(to.x-o.x,to.z-o.z)-o.a; o.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6); }
  // Hueco libre para un huevo: en ese nido o, si está lleno, en otro. -1 si no queda ninguno
  function freeSlot(S,n) { const used = new Set(S.eggs.map(e => e.i)), T = NEST.n[S.coop], P = NEST.per; for (let a=0;a<T;a++) for (let k=0;k<P;k++) { const j = (n+a)%T*P+k; if (!used.has(j)) return j; } return -1; }
  function nestFor(S,h) { let b = 0, d = 1e9; for (let i=0;i<NEST.n[S.coop];i++) { const p = NEST.at(S,i), e = hyp(p.x-h.x,p.z-h.z)+S.hens.filter(o => o.go===i).length*2+S.eggs.filter(g => (g.i/NEST.per|0)===i).length*.5; if (e<d) { d = e; b = i; } } return b; }
  // Los huevos sueltos de partidas de antes, y los de un gallinero recién ampliado, pasan a los nidos
  function seat(S) { for (let q=S.eggs.length;q--;) { const e = S.eggs[q]; if (e.nc===S.coop) continue; const lost = e.i===undefined; if (lost) { const i = freeSlot(S,q%NEST.n[S.coop]); if (i<0&&!e.gold) { S.eggs.splice(q,1); S.basket++; continue; } e.i = Math.max(0,i); } e.up = 0; Object.assign(e,NEST.slot(S,e.i)); e.nc = S.coop; } }
  function hens(S,dt) {
    const c = coop(S), P = hero(S), lay = layTime(S), h0 = POS.henHouse, C = Place.hm(c), H0 = Place.hm(h0), va = (h,x,z) => { const q = Place.at('coop',x,z); h.tx = q.x; h.tz = q.z; }, tr = Place.box('coop',C.x0,C.x0+1.25,C.z0+.2,C.z0+3), adult = S.hens.filter(h => h.age>=1), zz = night(S); let golden = S.eggs.filter(e => e.gold).length; seat(S); if (!zz&&got(S,'gallinero2')) litter(S,'hen',S.hens,c.cap,S.trough,S,'hbr',dt/1.4);
    for (const h of S.hens) {
      if (h.age<1) { h.age = Math.min(1,h.age+dt/45*pace(S)); if (h.age===1) S.ev.push({k:'grown', x:h.x, z:h.z}); }
      else if (!zz&&S.eggs.length-golden+S.basket<basketCap(S)) { h.prog += dt/lay*(S.trough>0?1:.25)*DATA.breed.mul[henR(h)]*(S.cock>S.t?2:1); if (h.prog>=1) {
        // Va andando a un nido con sitio y pone allí. Si no llega, pone igual
        if (h.go===undefined||h.go>=NEST.n[S.coop]) { h.go = nestFor(S,h); h.gt = 0; h.stuck = 0; } const q = NEST.at(S,h.go); h.gt += dt; h.w = h.eat = 0; h.tx = q.x; h.tz = q.z;
        if (hyp(h.x-q.x,h.z-q.z)<.42||h.gt>16) { h.prog = Math.min(.5,h.prog-1); S.trough = Math.max(0,S.trough-.5*DATA.hunger); const gold = golden<6&&R()<(sk(S,'suerte')+ow(S,'hen','oro'))/100, i = freeSlot(S,h.go); if (gold) golden++; if (i<0&&!gold) S.basket++; else S.eggs.push({...NEST.slot(S,Math.max(0,i)), i:Math.max(0,i), nc:S.coop, gold, t:S.t}); S.ev.push({k:'lay', x:q.x, z:q.z}); h.tx = null; h.w = 1.3; h.go = undefined; continue; } } }
      h.pet -= dt; if (h.pet<=0&&h.age>=1&&near(P,h,1)) { h.pet = 50; h.prog += .5; S.care.hen = (S.care.hen||0)+1; if (mile(S,'animal')) for (const q of S.hens) if (q!==h&&q.age>=1&&q.pet<=0&&near(q,h,2)) { q.pet = 50; q.prog += .5; S.ev.push({k:'heart', x:q.x, z:q.z}); } S.st.pets++; xp(S,3); act(S,'pet',.5,{x:h.x,z:h.z}); S.ev.push({k:'heart', x:h.x, z:h.z}); }
      // Pasear, picotear y acercarse a comer
      if (zz) { h.at = 0; if (!h.bed) { h.bed = 1; h.w = R()*3; va(h,clamp(H0.x-1.6+R()*3.2,C.x0+.6,C.x1-.6),clamp(H0.z+1.3+R()*1.7,C.z0+.6,C.z1-.6)); h.eat = 0; } if (h.tx===null) { h.w = 1; continue; } } else if (h.bed) { h.bed = 0; h.w = R()*4; }
      if (h.w>0) { h.w -= dt; if (h.at) turn(h,morro(POS.trough,h),dt); continue; } h.at = 0;
      if (h.tx===null&&h.age<1&&adult.length&&R()<.85) { const m = adult[Math.floor(h.k+h.x*7&1023)%adult.length]; h.tx = clamp(m.x+R()*1.6-.8,c.x0+.6,c.x1-.6); h.tz = clamp(m.z+R()*1.6-.8,c.z0+.6,c.z1-.6); h.eat = 0; } else if (h.tx===null) { if (S.trough>0&&R()<.35) { va(h,C.x0+1.35,Place.hm(POS.trough).z+R()*1.6-.8); h.eat = 1; } else { h.tx = c.x0+.7+R()*(c.x1-c.x0-1.4); h.tz = c.z0+.7+R()*(c.z1-c.z0-1.4); h.eat = 0; } }
      const dx = h.tx-h.x, dz = h.tz-h.z, d = hyp(dx,dz); if (d<.12||h.stuck>6||(h.eat&&d<.45&&h.stuck>2.5)) { h.at = h.eat&&d<.8&&S.trough>0 ? 1 : 0; h.tx = null; h.stuck = 0; h.w = h.age<1 ? .5+R()*1.5 : 2+R()*4; continue; }
      h.stuck = (h.stuck||0)+dt; const v = Math.min(d,dt*(h.go!==undefined?1.5:h.age<1?1.3:.7)); h.x += dx/d*v; h.z += dz/d*v; const a = Math.atan2(dx,dz)-h.a; h.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*8);
      push(h,tr,.12); push(h,{x0:h0.x-h0.w/2,x1:h0.x+h0.w/2,z0:h0.z-h0.d/2,z1:h0.z+h0.d/2},.3);
    }
    apart(S,S.hens,.3,{x0:c.x0+.4,x1:c.x1-.4,z0:c.z0+.4,z1:c.z1-.4},dt);
  }
  // Ovejas: comen dos mazorcas por esquila y, sin maíz, la lana crece cuatro veces más despacio
  function flock(S,dt) {
    const P = hero(S), G = DATA.sheep, sp = night(S) ? 0 : dt/G.grow*pace(S)/ow(S,'sheep','ritmo')*(S.trough2>0 ? brio(S,'sheep') : 1); if (S.pen&&sp) litter(S,'sheep',S.sheep,penCap(S,'sheep'),S.trough2,S,'sbr',dt);
    for (const o of S.sheep) { const G = {wool:yields(S,'sheep',o)};
      if ((o.g??1)<1) o.g = Math.min(1,o.g+sp*(S.trough2>0?1:.25)); else if (o.wool<1) { o.wool = Math.min(1,o.wool+sp*(S.trough2>0?1:.25)); S.trough2 = Math.max(0,S.trough2-(S.trough2>0?sp*2*DATA.hunger:0)); if (o.wool===1) S.ev.push({k:'fluffy', x:o.x, z:o.z}); }
      else if (near(P,o,1.25*rch(S))&&cap(S)-load(S)>=G.wool&&!S.act?.lock) { o.w = 1.4; o.wool = .999; act(S,'shear',.95*don(S,'sheep','q'),{lock:1, x:o.x, z:o.z, end() { o.wool = 0; o.jump = .5; S.pack.wool += G.wool; { const b = Math.min(streak(S),Math.max(0,cap(S)-load(S))); if (b) { S.pack.wool += b; S.st.run++; S.ev.push({k:'racha', x:o.x, z:o.z, n:S.run, b}); } } lucky(S,'wool',G.wool,o); S.st.shear++; xp(S,8); for (let i=0;i<G.wool;i++) S.ev.push({k:'fly', g:'wool', from:{x:o.x,z:o.z,y:.8}, to:'me'}); S.ev.push({k:'shorn', x:o.x, z:o.z}); }}); }
      if (o.wool<.998) cuddle(S,o,(o.g??1)<1?'g':'wool',1.15); if (o.jump>0) o.jump -= dt; if (!sp&&o.tx===null) o.w = Math.max(o.w,R()*4); if (o.w>0) { o.w -= dt; if (o.at) turn(o,morro(POS.trough2,o),dt); continue; } o.at = 0;
      // Con el perro cerca, las que tienen lana se acercan solas a ti
      const call = sp&&S.dog&&o.wool>=1&&!S.room&&near(P,o,has(S,'silbato')?30:6)&&P.x>PEN.x0&&P.x<PEN.x1&&P.z>PEN.z0&&P.z<PEN.z1;
      if (call) { o.tx = P.x; o.tz = P.z; } else if (o.tx===null) { if (S.trough2>0&&R()<.3) { const q = rel(POS.trough2,1,-.6+R()*1.3); o.tx = q.x; o.tz = q.z; o.eat = 1; } else { const h = Place.hm(PEN), q = Place.at('sheep',h.x0+1.6+R()*(h.x1-h.x0-2.4),h.z0+.9+R()*(h.z1-h.z0-1.8)); o.tx = q.x; o.tz = q.z; } }
      const dx = o.tx-o.x, dz = o.tz-o.z, d = hyp(dx,dz); if (d<(call?1.1:.15)||o.stuck>12) { o.at = o.eat&&!call&&near(o,rel(POS.trough2,.9,0),1.5) ? 1 : 0; o.eat = 0; o.tx = null; o.stuck = 0; o.w = call ? .1 : 1.5+R()*4; continue; }
      o.stuck = (o.stuck||0)+dt; const v = Math.min(d,dt*(call?has(S,'silbato')?4.2:2.6:.75)); o.x = clamp(o.x+dx/d*v,PEN.x0+.7,PEN.x1-.7); o.z = clamp(o.z+dz/d*v,PEN.z0+.7,PEN.z1-.7); const a = Math.atan2(dx,dz)-o.a; o.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6);
    }
    apart(S,S.sheep,.5,{x0:PEN.x0+.7,x1:PEN.x1-.7,z0:PEN.z0+.7,z1:PEN.z1-.7},dt);
  }
  // Colmenas: se llenan solas. Se saca la miel con el ahumador
  // La miel sabe a lo que las abejas tienen cerca: vale más junto a encinas, naranjos o cerezos. k: a qué sabe, v: cuánto más vale
  const MIEL = [{k:'encina',n:'de encina',v:.45,d:'Junto a las encinas de la dehesa'},{k:'azahar',n:'de azahar',v:.3,d:'Junto a un naranjo o un limonero',t:['orange','lemon']},{k:'cerezo',n:'de cerezo',v:.2,d:'Junto a un cerezo',t:['cherry']},{k:'huerto',n:'de huerto',v:.1,d:'Junto a un manzano o un olivo',t:['apple','olive']},{k:'flores',n:'de flores',v:0,d:'Lejos de todo eso'}];
  function mielDe(S,i) { const b = BEES[i]; return MIEL.find(m => m.k==='encina' ? S.dehesa&&OAKS.some(o => near(b,o,5)) : m.t ? S.trees.some(t => t.g>=1&&m.t.includes(t.k)&&near(b,t,5)) : 1); }
  // Al recoger n tarros se guarda la media de lo que vale la miel que tienes
  function miel(S,i,n) { const m = mielDe(S,i), q = S.pack.honey+S.barn.honey+S.shop.honey+S.staff.reduce((a,w) => a+(w.pack.honey||0),0); S.cura.honey = ((S.cura.honey||0)*q+m.v*n)/(q+n); if (m.v) S.st.azahar += n; return m; }
  function hives(S,dt) {
    if (night(S)) return;
    const P = hero(S), B = {...DATA.bee,out:beeOut(S)}; S.bees.forEach((b,i) => { const o = BEES[i]; if (b.h<1) { b.h = Math.min(1,b.h+dt/B.t/ow(S,'bee','ritmo')*pace(S)); if (b.h===1) S.ev.push({k:'fluffy', x:o.x, z:o.z}); }
      else if (near(P,o,1.35*rch(S))&&cap(S)-load(S)>=B.out&&!S.act?.lock) { b.h = .999; act(S,'smoke',1.2*don(S,'bee','q'),{lock:1, x:o.x, z:o.z, end() { b.h = 0; const m = miel(S,i,B.out); if (m.v) S.ev.push({k:'sabor', x:o.x, z:o.z, n:m.n, v:m.v}); S.pack.honey += B.out; S.st.honey += B.out+lucky(S,'honey',B.out,o); xp(S,8); for (let j=0;j<B.out;j++) S.ev.push({k:'fly', g:'honey', from:{x:o.x,z:o.z,y:.9}, to:'me'}); }}); } });
  }
  // Frutales: crecen, echan fruta poco a poco y, cuando está madura, se coge al acercarse. Las abejas los adelantan
  const treeCost = (S,k) => cost(S,Math.round(DATA.tree.k[k].c*Math.pow(DATA.tree.more,S.trees.filter(t => t.k===k).length)/10)*10);
  function trees(S,dt) {
    const P = hero(S), B = (1+S.bees.length*DATA.tree.bee)*pace(S)*(S.cur==='fruta'?5:1); for (const t of S.trees) { const K = DATA.tree.k[t.k], wet = has(S,'regadera')&&!S.room&&near(P,t,2.2)&&!(t.g>=1&&t.f>=1) ? 4 : 1; if (wet>1&&R()<dt*5) S.ev.push({k:'riega', x:t.x+R()*1.2-.6, z:t.z+R()*.8-.2});
      if (t.g<1) t.g = Math.min(1,t.g+dt/DATA.tree.grow*B*wet); else if (t.f<1) { t.f = Math.min(1,t.f+dt/K.t*B*wet); if (t.f===1) S.ev.push({k:'fluffy', x:t.x, z:t.z}); }
      else if (near(P,t,1.45*rch(S))&&cap(S)-load(S)>=K.out&&!S.act?.lock) { t.f = .999; act(S,t.k==='olive'?'shake':'pick',.9,{lock:1, x:t.x, z:t.z, end() { t.f = 0; S.pack[t.k] += K.out; S.st.fruit += K.out; lucky(S,t.k,K.out,t); xp(S,K.out*2); for (let j=0;j<K.out;j++) S.ev.push({k:'fly', g:t.k, from:{x:t.x+R()-.5,z:t.z+.5,y:1.6}, to:'me'}); }}); } }
  }
  function plant(S,k,x,z) { const c = treeCost(S,k); if (S.trees.length>=DATA.tree.cap||S.cash<c||S.lvl<DATA.tree.k[k].lvl||Place.tree(S,x,z)) return false; S.cash -= c; S.trees.push({k,x,z,g:S.trees.length?.12:.5,f:0}); S.st.trees++; xp(S,25); act(S,'sow',.8,{lock:1,x,z}); S.ev.push({k:'puesto', id:'tree', x, z}); return true; }
  function replant(S,i,x,z) { const t = S.trees[i]; if (!t||Place.tree(S,x,z,i)) return false; t.x = x; t.z = z; for (const w of S.staff) { w.act = null; w.job = null; w.path = []; w.wait = .3; } S.ev.push({k:'puesto', id:'tree', x, z}); return true; }
  // Encinas: se varean y sueltan bellotas
  function oaks(S,dt) {
    if (!S.dehesa) return; const P = hero(S); S.oaks.forEach((v,i) => { const o = OAKS[i]; if (v<1) S.oaks[i] = Math.min(1,v+dt/DATA.oak.t*pace(S)); else if (S.herd.iber.on&&near(P,o,1.3*rch(S))&&cap(S)-load(S)>=DATA.oak.out&&!S.act?.lock) { S.oaks[i] = .999; act(S,'shake',.9,{lock:1, x:o.x, z:o.z, end() { S.oaks[i] = 0; S.pack.acorn += DATA.oak.out; S.st.acorn += DATA.oak.out; xp(S,3); for (let j=0;j<DATA.oak.out;j++) S.ev.push({k:'fly', g:'acorn', from:{x:o.x+R()-.5,z:o.z+.5,y:1.8}, to:'me'}); }}); } });
  }
  // Animales de recinto. Comen del comedero de su recinto; sin comida van cuatro veces más despacio
  function herds(S,dt) {
    const P = hero(S);
    for (const h of HERDS) { const H = DATA.herd[h], s = S.herd[h], p = H.pen, left = p.gx===Place.hm(p).x0; if (!s.on) continue; const tq = (H.trough.rt||0)%2, tr = {x0:H.trough.x-(tq?1:.3),x1:H.trough.x+(tq?1:.3),z0:H.trough.z-(tq?.3:1),z1:H.trough.z+(tq?.3:1)}; let eat = 0; const zz = night(S); if (!zz) litter(S,h,s.a,penCap(S,h),s.food,s,'br',dt);
      for (const o of s.a) { if (o.free) continue; if (h==='cow'&&!o.name) o.name = DATA.vacas.find(n => !s.a.some(q => q.name===n))||DATA.vacas[0]; const out = Math.min(yields(S,h,o),cap(S));
        const v = zz ? 0 : dt/H.t*pace(S)/ow(S,h,'ritmo')*(s.food>0?brio(S,h):.25);
        if (o.g<1) { o.g = Math.min(1,o.g+v); eat++; if (o.g===1) S.ev.push({k:'fluffy', x:o.x, z:o.z, big:H.mode==='raise'?1:0}); } else if (GI[h]&&!o.old&&(o.gi||0)<1&&s.food>0) { o.gi = Math.min(1,(o.gi||0)+v/1.5*(S.cur==='gigante'?2.5:1)); eat += .5; if (o.gi===1) S.ev.push({k:'fluffy', x:o.x, z:o.z, big:2}); } else if (H.mode==='milk') { if (o.m<1) { o.m = Math.min(1,o.m+v); eat++; if (o.m===1) S.ev.push({k:'fluffy', x:o.x, z:o.z}); } }
        const at = h==='cow'||h==='ox'?1.75:1.4, close = near(P,o,H.mode==='raise'?at:at*Math.max(rch(S),don(S,h,'r')));
        if (close&&H.mode!=='raise'&&ready(h,o)&&cap(S)-load(S)>=out&&!S.act?.lock) { const f = H.mode==='flock'?'g':'m', bird = H.mode==='flock'||H.act; o.w = 1.8; o[f] = .999; act(S,bird?'grab':'milk',(bird?.5:1.25)*don(S,h,'q'),{lock:1, x:o.x, z:o.z, end() { o[f] = 0; S.pack[H.g] += out; if (h==='goat'||h==='cow') S.st[h]++; if (h==='perdiz') { const n = covey(S,o,cap(S)-load(S)); S.pack.perdiz += n; S.st.perdiz += n; } S.st[H.g] += out+lucky(S,H.g,out,o); xp(S,H.out*3); for (let i=0;i<out;i++) S.ev.push({k:'fly', g:H.g, from:{x:o.x,z:o.z,y:.5}, to:'me'}); S.ev.push({k:'heart', x:o.x, z:o.z}); }}); }
        if (o.old||(H.mode==='milk'&&o.g>=1 ? o.m : o.g)<.998) cuddle(S,o,o.g<1?'g':'m',h==='cow'||h==='ox'?1.6:1.2);
        if (H.mode==='raise'&&o.g>=1&&!o.old) { if (close&&S.moving<.05) { o.w = Math.max(o.w,.5); o.ask = (o.ask||0)+dt; if (o.ask>.45&&!o.said) { o.said = 1; S.ev.push({k:'pig', o, h}); } } else { o.ask = 0; if (!near(P,o,2.6)) o.said = 0; } }
        if (zz&&o.tx===null) o.w = Math.max(o.w,R()*4); if (o.w>0) { o.w -= dt; if (o.at) turn(o,morro(H.trough,o),dt); continue; } o.at = 0;
        const wh = has(S,'silbato'), call = !zz&&S.dog&&(H.mode==='milk' ? o.m>=1 : H.mode!=='raise'&&wh&&o.g>=1)&&!S.room&&near(P,o,wh?30:6)&&P.x>p.x0&&P.x<p.x1&&P.z>p.z0&&P.z<p.z1;
        if (call) { o.tx = P.x; o.tz = P.z; } else if (o.tx===null) { if (s.food>0&&R()<.3) { const q = rel(H.trough,left?1.1:-1.1,R()*1.4-.7); o.tx = q.x; o.tz = q.z; o.eat = 1; } else { o.tx = p.x0+1.2+R()*(p.x1-p.x0-2.4); o.tz = p.z0+1+R()*(p.z1-p.z0-2); } }
        const dx = o.tx-o.x, dz = o.tz-o.z, d = hyp(dx,dz); if (d<(call?1.4:.15)||o.stuck>12) { o.at = o.eat&&!call&&near(o,H.trough,2.1) ? 1 : 0; o.eat = 0; o.tx = null; o.stuck = 0; o.w = call ? .1 : 1.5+R()*4; continue; }
        o.stuck = (o.stuck||0)+dt; const q = Math.min(d,dt*(call?wh?4:2.6:h==='cow'||h==='ox'?.6:.85)), m = h==='cow'||h==='ox'?1:.75; o.x = clamp(o.x+dx/d*q,p.x0+m,p.x1-m); o.z = clamp(o.z+dz/d*q,p.z0+m,p.z1-m); push(o,tr,.5); const a = Math.atan2(dx,dz)-o.a; o.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6);
      }
      { const big = h==='cow'||h==='ox', m = big?1:.75; apart(S,s.a.filter(o => !o.free),big?.85:{quail:.28,perdiz:.32,pavo:.45}[h]||.55,{x0:p.x0+m,x1:p.x1-m,z0:p.z0+m,z1:p.z1-m},dt); }
      if (!zz) s.food = Math.max(0,s.food-eat*dt*pace(S)*DATA.hunger*H.eat/H.t*don(S,h,'e'));
    }
  }
  // Animal mayor: a carne, y solo el que se elige tocándolo. Los que se jubilaron en versiones anteriores siguen en su prado (o.old). Devuelve false si no cabe la carne
  function pigFate(S,o,h='pig') { const H = DATA.herd[h], L = S.herd[h].a, i = L.indexOf(o), out = Math.min(yields(S,h,o),cap(S)); if (i<0) return true; if (cap(S)-load(S)<out) return false; L.splice(i,1); S.pack[H.g] += out; lucky(S,H.g,out,o); for (let j=0;j<out;j++) S.ev.push({k:'fly', g:H.g, from:{x:o.x,z:o.z,y:.6}, to:'me'}); S.ev.push({k:'shorn', x:o.x, z:o.z}); S.st[{pig:'pig',iber:'iberico',ox:'ox'}[h]]++; if (o.gi>=1) S.st.giant++; xp(S,h==='pig'?20:50); return true; }
  // Racha: esquilar otra antes de 12 segundos suma lana, hasta el tope que permita la mejora
  function streak(S) { S.run = S.t-S.runT<12 ? S.run+1 : 1; S.runT = S.t; return Math.min(S.run-1,ow(S,'sheep','racha')); }
  // Bandada: las perdices listas que estén cerca vienen con la que coges. Devuelve cuántas unidades
  function covey(S,o,room) { const d = ow(S,'perdiz','bando'); let n = 0; if (d) for (const q of S.herd.perdiz.a) if (q!==o&&ready('perdiz',q)&&near(q,o,d)) { const y = yields(S,'perdiz',q); if (n+y>room) break; n += y; q.g = 0; S.ev.push({k:'heart', x:q.x, z:q.z}); } return n; }
  // Con el silbato, al entrar en un recinto con animales listos se oye y acuden
  function whistle(S) {
    if (!has(S,'silbato')||!S.dog||S.room||night(S)) return; const P = S.p, inside = p => P.x>p.x0&&P.x<p.x1&&P.z>p.z0&&P.z<p.z1; const h = S.pen&&inside(PEN) ? 'sheep' : HERDS.find(h => S.herd[h].on&&inside(DATA.herd[h].pen))||''; if (h===S.silba) return; S.silba = h; if (!h) return;
    const L = h==='sheep' ? S.sheep.filter(o => o.wool>=1) : S.herd[h].a.filter(o => DATA.herd[h].mode!=='raise'&&ready(h,o)); if (!L.length) return; for (const o of L) { o.w = 0; o.tx = null; } S.ev.push({k:'silba', x:P.x, z:P.z}); }
  // Cabras que se escapan. free: 1 suelta, 2 te sigue, 3 la trae el perro. Al volver deja leche de monte
  const gateOf = () => Place.gate('goat',.8);
  function flee(S,dt) {
    const s = S.herd.goat, GATE = gateOf(); if (!s.on) return; const out = s.a.find(o => o.free);
    if (!out) { if (night(S)||S.room||s.a.length<2||(S.fuga -= dt)>0) return; const L = s.a.filter(o => o.g>=1), o = L[Math.floor(R()*L.length)]; if (!o) return; S.fuga = 260+R()*200; Object.assign(o,{free:1, ft:0, x:GATE.x, z:GATE.z, tx:null, w:0}); S.ev.push({k:'fuga', x:o.x, z:o.z}); return; }
    const o = out, P = S.p; o.ft += dt; if (o.free===1&&!S.room&&near(P,o,1.5)) { o.free = 2; o.ft = 0; S.ev.push({k:'pillada', x:o.x, z:o.z}); }
    if (o.free===1&&S.dog&&!S.room&&S.dog.goat&&near(S.dog,o,.9)) { o.free = 3; S.ev.push({k:'heart', x:o.x, z:o.z}); }
    if (o.free===1&&o.ft>14&&don(S,'goat','home')) { o.free = 3; S.ev.push({k:'heart', x:o.x, z:o.z}); }
    if (o.free===1&&(o.ft>150||night(S))) { home(S,o,0); return; }
    let t = o.free===1 ? (o.tx===null ? null : {x:o.tx,z:o.tz}) : o.free===3||hyp(P.x-GATE.x,P.z-GATE.z)<3.2 ? GATE : S.room ? null : P; const v = o.free===1 ? 1.3 : o.free===3 ? 2.6 : 4.2;
    if (o.free===1&&!t) { if ((o.w -= dt)<=0) { o.tx = -2.2+R()*3.4; o.tz = 17.4+R()*8.5; } return; } if (!t) return;
    const dx = t.x-o.x, dz = t.z-o.z, d = hyp(dx,dz); if (t===GATE&&d<.7) { home(S,o,o.free===2?1:.5); return; } if (d<(t===P?1.2:.2)) { if (o.free===1) { o.tx = null; o.w = 1+R()*3; } o.go = 0; return; } o.go = 1;
    const q = Math.min(d,v*dt); o.x += dx/d*q; o.z += dz/d*q; const a = Math.atan2(dx,dz)-o.a; o.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*8);
  }
  function home(S,o,k) { const n = Math.ceil(ow(S,'goat','monte')*k), p = Place.gate('goat',-1.2); o.free = 0; o.go = 0; o.x = p.x; o.z = p.z; o.tx = null; o.w = 1; if (!n) return; S.st.flee++; S.st.gmilk += n; const a = Math.min(n,Math.max(0,cap(S)-load(S))); S.pack.gmilk += a; S.barn.gmilk += n-a; for (let i=0;i<n;i++) S.ev.push({k:'fly', g:'gmilk', from:{x:o.x,z:o.z,y:.8}, to:a>i?'me':{x:o.x,z:o.z-1,y:.5}}); xp(S,30); S.ev.push({k:'vuelta', x:o.x, z:o.z, n, dog:k<1}); }
  // Buey al arado: sale del prado, va al maizal y siembra solo. Se quita y se pone desde su recinto
  const yoked = S => S.staff.find(w => w.k==='buey');
  function yoke(S) { const w = yoked(S), L = S.herd.ox.a; if (w) { S.staff.splice(S.staff.indexOf(w),1); L.push({...w.ox, ...Place.gate('ox',-1.3), tx:null, w:1}); return true; } const i = L.findIndex(o => o.g>=1&&!o.old); if (i<0) return false; const o = L.splice(i,1)[0]; S.staff.push(team.wake({k:'buey', lvl:0, ox:o, ...Place.gate('ox',.8), a:0, pack:zero()})); S.st.yoke++; return true; }
  const retired = S => HERDS.reduce((n,h) => n+S.herd[h].a.filter(o => o.old).length,0);
  // El perro te sigue y, si llevas sitio, va a por huevos y te los trae
  function adopt(S,raza,name) { const n = !S.dog; S.dog = {x:POS.kennel.x, z:POS.kennel.z-.4, a:0, pet:0, wait:2, ...(S.dog||{}), raza, name:name||'Chispa'}; if (n) { S.st.dog++; S.ev.push({k:'buff', b:'dog'}); } }
  function dog(S,dt) {
    const d = S.dog, P = S.p; if (!d) return; d.wait -= dt; d.pet -= dt; d.still = S.moving>.05 ? 0 : (d.still||0)+dt;
    // quieto, se pone a tu lado y a la vista
    let tx = P.x-Math.sin(P.a)*.7+Math.cos(P.a)*1, tz = P.z-Math.cos(P.a)*.7-Math.sin(P.a)*1, stop = .5; if (d.still>.25) { tx = P.x+1.1; tz = P.z+.45; stop = .2; }
    // Si hay una cabra suelta y no vas tú, a los 20 segundos sale a por ella y la lleva a su puerta
    { const g = !S.room&&S.herd.goat.a.find(o => o.free===3||o.free===1&&o.ft>20&&near(P,o,16)); d.goat = g ? 1 : 0; if (g) { const q = g.free===3 ? {x:g.x+.9,z:g.z+.4} : g; tx = q.x; tz = q.z; stop = .3; d.egg = null; } }
    if (S.room) d.egg = null; else if (d.goat) ; else if (d.has) { tx = P.x; tz = P.z; stop = .9; if (near(d,P,1.1)) { if (load(S)<cap(S)) { S.pack.egg++; S.st.egg++; S.ev.push({k:'fly', g:'egg', from:{x:d.x,z:d.z,y:.6}, to:'me'}); } else S.basket++; d.has = 0; d.wait = 1.2; } }
    else if (d.egg) { if (!S.eggs.includes(d.egg)) d.egg = null; else { tx = d.egg.x; tz = d.egg.z; stop = .25; if (near(d,d.egg,.45)) { S.eggs.splice(S.eggs.indexOf(d.egg),1); d.egg = null; d.has = 1; } } }
    else if (d.wait<=0&&load(S)<cap(S)) { d.wait = .8; d.egg = S.eggs.find(e => !e.gold&&S.t-e.t>1.5&&near(e,P,8))||null; }
    else if (d.still>.7&&d.pet<=0&&near(d,P,1.5)&&!S.act) { d.pet = 60; act(S,'pet',.7,{x:d.x,z:d.z}); S.st.dogpet++; xp(S,4); S.ev.push({k:'heart', x:d.x, z:d.z}); }
    const dx = tx-d.x, dz = tz-d.z, l = hyp(dx,dz); d.v = l>stop ? Math.min(sk(S,'piernas')*(on(S,'speed')?1.3:1.12), 1.5+l*2.2) : 0;
    if (!d.v&&d.still>.5) { const a = .45-d.a; d.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*5); }
    if (l>(d.goat?30:14)) { d.x = tx; d.z = tz; } else if (d.v) { const v = Math.min(l,d.v*dt); d.x += dx/l*v; d.z += dz/l*v; const a = Math.atan2(dx,dz)-d.a; d.a += Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*10); }
  }
  // Dejar y coger, de uno en uno, según dónde estés
  function hands(S) {
    const P = S.p, full = cap(S), ev = S.ev;
    for (let i=0;i<S.eggs.length;i++) { const e = S.eggs[i]; if (S.t-e.t<.4||!near(P,e,1.35*Math.max(rch(S),don(S,'hen','r')))) continue;
      if (e.gold) { S.eggs.splice(i,1); const v = mile(S,'suerte')?90:30; gain(S,v); S.st.gold++; ev.push({k:'gold', x:e.x, z:e.z, n:v}); break; }
      if (load(S)<full) { S.eggs.splice(i,1); S.pack.egg++; S.st.egg++; if (load(S)<full&&R()*100<don(S,'hen','x')) { S.pack.egg++; S.st.egg++; ev.push({k:'doble', x:e.x, z:e.z}); } xp(S,1); act(S,'grab',.22); ev.push({k:'fly', g:'egg', from:e, to:'me'}); break; } }
    if (S.basket&&load(S)<full&&near(P,POS.basket,1.4)) { S.basket--; S.pack.egg++; S.st.egg++; xp(S,1); act(S,'grab',.22); ev.push({k:'fly', g:'egg', from:POS.basket, to:'me'}); }
    if (S.pack.corn&&S.trough<=troughCap(S)-1&&near(P,POS.trough,1.7)) { S.pack.corn--; S.trough++; S.st.fed++; act(S,'feed',.3,rel(POS.trough,0,.3)); for (const h of S.hens) if (h.w>0&&R()<.2) { h.w = 0; h.eat = 1; { const q = Place.at('coop',Place.hm(coop(S)).x0+1.35+R()*.4,Place.hm(POS.trough).z+R()*2-.7); h.tx = q.x; h.tz = q.z; } } ev.push({k:'fly', g:'corn', from:'me', to:{x:POS.trough.x,z:POS.trough.z+R()-.5,y:.5}}); }
    if (S.pen&&S.pack.corn&&S.trough2<=foodCap(S,'sheep')-1&&near(P,POS.trough2,1.9)) { S.pack.corn--; S.trough2++; S.st.fed++; act(S,'feed',.3,morro(POS.trough2,P)); ev.push({k:'fly', g:'corn', from:'me', to:{x:POS.trough2.x,z:POS.trough2.z+R()-.5,y:.5}}); }
    if (S.sur) for (const h of HERDS) { const s = S.herd[h], q = DATA.herd[h].trough, f = DATA.herd[h].feed||'corn'; if (s.on&&S.pack[f]&&s.food<=foodCap(S,h)-1&&near(P,q,1.95)) { S.pack[f]--; s.food++; S.st.fed++; act(S,'feed',.3,morro(q,P)); ev.push({k:'fly', g:f, from:'me', to:{x:q.x,z:q.z+R()-.5,y:.5}}); break; } }
    if (near(P,POS.stall,1.8)||near(P,{x:5.9,z:-6.4},1.1)) for (const g of KINDS) if (S.pack[g]&&S.shop[g]<stall(S).cap&&sells(S,g)&&!DATA.goods[g].gour) { S.pack[g]--; S.shop[g]++; S.st.put++; act(S,'put',.22,{x:S.p.x,z:POS.counter.z}); ev.push({k:'fly', g, from:'me', to:{x:shelf(S,g).x,z:POS.counter.z,y:1.1}}); break; }
    if (S.pack.corn&&near(P,POS.stall,1.8)&&taller(S)&&S.barn.corn>=barnCap(S)) { S.pack.corn--; S.coins += 2; ev.push({k:'fly', g:'corn', from:'me', to:{x:POS.stall.x,z:POS.counter.z,y:1.1}}); } // si no te cabe en ningún sitio, te lo compran al peso
    if (S.gourmet&&near(P,POS.gourmet,2)) for (const g of KINDS) if (DATA.goods[g].gour&&S.pack[g]&&S.shop[g]<gourmet(S).cap) { S.pack[g]--; S.shop[g]++; S.st.put++; act(S,'put',.22,{x:S.p.x,z:POS.counter.z}); ev.push({k:'fly', g, from:'me', to:{x:shelf(S,g).x,z:POS.counter.z,y:1.1}}); break; }
    for (const k of FABS) if (S.fab[k].on&&near(P,FAB[k],.95)) { const L = Object.keys(recOf(S,k).in), pide = g => S.orders.some(o => o&&(o.need[g]||0)>(o.have[g]||0)), to = {...rel(FAB[k],.2,-1.9),y:.9}, g = L.filter(g => S.pack[g]&&fabTakes(S,k,g)).sort((a,b) => (S.fab[k].in[a]||0)/recOf(S,k).in[a]-(S.fab[k].in[b]||0)/recOf(S,k).in[b])[0]||KINDS.find(g => S.pack[g]&&!L.includes(g)&&fabTakes(S,k,g)&&!pide(g));
      if (g) { S.pack[g]--; fabPut(S,k,g); act(S,'put',.22,{x:to.x,z:to.z}); ev.push({k:'fly', g, from:'me', to}); } else if (load(S)<full&&fabOut(S,k)) { const g = fabTake(S,k); S.pack[g]++; act(S,'grab',.22); ev.push({k:'fly', g, from:{...rel(FAB[k],2,-1.8),y:1}, to:'me'}); } break; }
    dejaCasa(S,ev);
    S.orders.forEach((o,i) => { if (!o||!near(P,POS.crates[i],1.05)) return; for (const g in o.need) if (S.pack[g]&&(o.have[g]||0)<o.need[g]) { S.pack[g]--; o.have[g] = (o.have[g]||0)+1; act(S,'put',.22,{x:POS.crates[i].x,z:-8}); ev.push({k:'fly', g, from:'me', to:{...POS.crates[i],y:.6}}); break; }
      if (orderDone(o)) finishOrder(S,i); });
    if (S.coins&&near(P,POS.coins,1.7)) { const n = Math.min(S.coins,Math.max(2,Math.ceil(S.coins*.14))); S.coins -= n; gain(S,n); S.st.cash += n; ev.push({k:'coin', from:POS.coins, to:'me', n}); }
  }
  function finishOrder(S,i) { const o = S.orders[i], ev = S.ev; gain(S,o.pay); if (has(S,'regateo')) { const n = Math.max(5,Math.round(o.pay*(.1+R()*.4)/5)*5); gain(S,n); ev.push({k:'regateo', n, x:POS.crates[i].x, z:POS.crates[i].z}); } S.st.orders++; xp(S,o.big?80:25); if (o.big) { S.points++; S.st.big++; } S.fame = Math.min(100,S.fame+5); { const h = hearts(S,o.who); S.amigo[o.who] = (S.amigo[o.who]||0)+(mile(S,'trato')?2:1); const n = hearts(S,o.who); if (n>h) { const gift = 25*n*n; gain(S,gift); S.st.heart++; ev.push({k:'friend', who:o.who, n, gift}); } } S.orders[i] = null; S.ordWait[0] = Math.max(S.ordWait[0],DATA.order.wait[0]); ev.push({k:'order', big:o.big, who:o.who, n:o.pay, ...POS.crates[i]}); }
  // Una misión de encargos extraespeciales hace que salgan antes
  const bigGoal = S => { const g = GOALS[S.goal]; return !!g&&g.st==='big'; };
  function orders(S,dt) { if (!open.pedidos(S)||night(S)) return; 
    const O = DATA.order; S.orders.forEach((o,i) => { if (!o) return; o.t ??= S.t; if (S.t-o.t>(o.big?O.big.stay:O.stay)&&S.st.orders&&!sum(o.have)) { S.orders[i] = null; S.ordWait[0] = Math.max(S.ordWait[0],O.wait[0]); } }); // si no te interesa, al rato se retira
    const n = S.orders.filter(Boolean).length; if (n>=(S.st.orders<2?1:O.max)||(S.ordWait[0]-=dt*(GOALS[S.goal]&&(GOALS[S.goal].st==='orders'||['amigo','amigos3','amigos5'].includes(S.cur))?2:1))>0) return; const free = [0,1,2].filter(i => !S.orders[i]), i = free[Math.floor(R()*free.length)]; const big = S.st.orders>=O.big.from&&(S.gran>=O.big.gap||bigGoal(S)&&S.gran>=1)&&!S.orders.some(o => o&&o.big)&&KINDS.filter(g => sells(S,g)).length>=O.big.kinds&&(bigGoal(S)||R()<O.big.odds); S.gran = big ? 0 : S.gran+1; S.orders[i] = makeOrder(S,big); S.ordWait[0] = O.wait[0]+R()*(O.wait[1]-O.wait[0]); S.ev.push({k:'neworder', i, ...POS.crates[i], who:S.orders[i].who, n:S.orders[i].pay, big}); }
  // Solo se vende si hay alguien en el mostrador: tú o el dependiente. Devuelve quién atiende
  // Con farolillos se sigue vendiendo la primera mitad de la noche
  const shut = S => night(S)&&!(has(S,'farol')&&S.clock<DATA.day.len+DATA.day.night/2);
  const COUNTER = {x0:1,x1:9.6,z0:-7.4,z1:-5.2}, atCounter = (p,S) => p.x>COUNTER.x0&&p.x<(S.gourmet?14.6:COUNTER.x1)&&p.z>COUNTER.z0&&p.z<COUNTER.z1;
  const clerk = S => { const w = S.staff.find(w => w.k==='tienda'); return !S.room&&atCounter(S.p,S) ? 'yo' : w&&atCounter(w,S) ? w : null; };
  // Cosas distintas de los talleres a la venta: traen más gente
  const made = (S,gour) => KINDS.filter(g => DATA.goods[g].fab&&!!DATA.goods[g].gour===!!gour&&sells(S,g)&&S.shop[g]>0).length;
  // De lo que ya no cabe en el granero la gente se lleva más de una vez, sobre todo con reponedores que lo traigan: va de 0 (dos tercios lleno) a 1 (lleno)
  const sobra = (S,g) => Math.max(0,Math.min(1,(S.barn[g]/barnCap(S)-.66)/.3));
  function shop(S,dt) {
    sinMaiz(S);
    const who = clerk(S); S.serve = Math.max(0,(S.serve||0)-dt);
    const L = stall(S), L0 = L, k = DATA.price[S.price]; // la gente pide más de lo que más se ve en el mostrador
    if ((got(S,'vende')||S.st.put)&&!shut(S)) S.next -= dt*pace(S)*k.pull*sk(S,'reclamo')*(1+retired(S)*.04+S.herd.pavo.a.filter(o => o.g>=1).length*ow(S,'pavo','cola')/100)*(.6+S.fame/125);
    if (S.next<=0) {
      S.next = L.every/(1+.07*Math.max(0,KINDS.filter(g => sells(S,g)&&S.shop[g]>0).length-2)+.08*made(S,0))*(.7+R()*.6)*(sum(S.shop) ? 1 : 1.8); const used = S.folk.filter(f => f.s!=='out').map(f => f.slot), free = [...Array(L.slots).keys()].filter(i => !used.includes(i));
      if (free.length) { const slot = free[Math.floor(R()*free.length)], side = R()<.5?-1:1, g = (() => { const L = KINDS.filter(g => sells(S,g)&&S.shop[g]>0&&!DATA.goods[g].gour); if (!L.length||R()<.12) return 'egg'; const w = {egg:3,corn:1.4,wool:1.5,milk:1.8,meat:1.3,cheese:1.4,chorizo:1.4,honey:1.4,gmilk:1}; const k = g => (w[g]||(DATA.goods[g].fab?4:1.2))*(.4+S.shop[g]/L0.cap+S.barn[g]/barnCap(S)); let t = R()*L.reduce((a,g) => a+k(g),0); return L.find(g => (t -= k(g))<=0)||'egg'; })();
        S.folk.push({slot, g, n:1+Math.floor(R()*2)+Math.floor(R()*(1.6+S.stall*.7))+(S.stall ? k.more : 0)+(mile(S,'reclamo')?1:0)+Math.round(sobra(S,g)*(3+3*S.staff.filter(w => w.k.startsWith('repone')).length)), got:0, x:side*19, z:-11.6-R(), a:0, s:'in', w:0, serve:0, look:Math.floor(R()*1000)}); }
    }
    // Clientes del mostrador gourmet: huecos del 10 en adelante. Solo vienen si hay algo que comprar
    if (S.gourmet&&!shut(S)&&(S.nextG = (S.nextG??2)-dt*pace(S)*k.pull*sk(S,'reclamo')*(.6+S.fame/125))<=0) {
      const G = gourmet(S), L = KINDS.filter(g => DATA.goods[g].gour&&S.shop[g]>0), used = S.folk.filter(f => f.s!=='out').map(f => f.slot), free = [...Array(G.slots).keys()].map(i => i+10).filter(i => !used.includes(i)); S.nextG = G.every*(.7+R()*.6)/(1+.2*made(S,1)+DATA.gourmet.kinds*Math.max(0,L.filter(g => !DATA.goods[g].fab).length-1)); const M = L.flatMap(g => DATA.goods[g].fab ? [g,g,g] : DATA.goods[g].lote ? Array(1+Math.min(3,Math.floor(S.barn[g]/barnCap(S)*6))).fill(g) : [g]);
      // Lo que va por lotes, como los huevos de codorniz, se vende por cartones: uno, o dos o tres si se acumulan en el granero, y nunca más de lo que hay a la vista
      const cajas = g => Math.min(DATA.goods[g].lote*(1+Math.min(2,Math.floor(S.barn[g]/barnCap(S)*4))),S.shop[g]);

      if (L.length&&free.length) { const g = M[Math.floor(R()*M.length)]; S.folk.push({slot:free[Math.floor(R()*free.length)], g, n:DATA.goods[g].lote ? cajas(g) : 1+Math.floor(R()*2)+Math.round(sobra(S,g)*2), got:0, x:19, z:-11.6-R(), a:0, s:'in', w:0, serve:0, look:Math.floor(R()*1000)}); }
    }
    for (const f of S.folk) {
      const sx = f.slot>=10 ? gourX(S,f.slot-10) : POS.counter.x0+.6+f.slot*.95; let tx = sx, tz = -8.75;
      if (f.s==='wait') {
        f.w += who?dt:dt*.35; f.a = 0; f.serve -= dt; // sin nadie atendiendo esperan más, unos 40 segundos
        if (who&&f.serve<=0&&S.serve<=0&&S.shop[f.g]>0&&f.got<f.n) { S.shop[f.g]--; f.got++; f.serve = .3; { const w = S.staff.find(w => w.k.startsWith('repone')&&w!==who&&!w.job&&atCounter(w,S)), two = !!w; S.serve = two ? .1 : .2; if (two&&!w.act) w.act = {k:'put', t:0, l:.35, a:Math.atan2(f.x-w.x,f.z-w.z)}; } f.w = Math.min(f.w,8); if (who==='yo') { if (!S.act&&S.moving<.05) act(S,'put',.3,{x:f.x,z:f.z}); } else if (!who.act&&!who.job) who.act = {k:'put', t:0, l:.35, a:Math.atan2(f.x-who.x,f.z-who.z)}; S.ev.push({k:'fly', g:f.g, from:{x:shelf(S,f.g).x,z:POS.counter.z,y:1.1}, to:{x:f.x,z:f.z,y:1}}); }
        if ((f.got>=f.n&&who)||(f.w>15&&f.got)) { const tip = mile(S,'labia')&&R()<.125, v = Math.max(1,Math.round(f.got*price(S,f.g)*charm(S)*(tip?1.6:1))); if (tip) S.ev.push({k:'propina', x:f.x, z:f.z}); S.coins += v; S.st.sold += f.got; if (f.g==='wool') S.st.wool += f.got; if (DATA.goods[f.g].gour) S.st.gourmet += f.got; xp(S,f.got*2); S.fame = S.fame>k.tope ? Math.max(k.tope,S.fame-.25) : Math.min(k.tope,S.fame+k.fame); S.sales.push([S.t,v]); if (S.sales.length>60) S.sales.shift(); f.s = 'out'; f.mood = 1; f.dir = R()<.5?-1:1; S.ev.push({k:'sale', x:f.x, z:f.z, n:v}); }
        else if (f.w>15) { f.s = 'out'; f.mood = -1; f.dir = R()<.5?-1:1; S.st.lost++; if (who) S.fame = Math.max(0,S.fame-1.5); S.ev.push({k:'sad', x:f.x, z:f.z, solo:!who}); }
        continue;
      }
      if (f.s==='out') { tx = f.z>-11 ? f.x : f.dir*20; tz = f.z>-11 ? -11.4 : f.z; } else if (Math.abs(f.x-sx)>.15&&f.z<-9.4) tz = f.z;
      const dx = tx-f.x, dz = tz-f.z, d = hyp(dx,dz), v = Math.min(d,dt*2.2);
      if (d<.05) { if (f.s==='in') f.s = 'wait'; } else { f.x += dx/d*v; f.z += dz/d*v; f.a = Math.atan2(dx,dz); }
      if (f.s==='out'&&Math.abs(f.x)>19) f.gone = 1;
    }
    if (S.folk.some(f => f.gone)) S.folk = S.folk.filter(f => !f.gone);
  }
  // ---- Furgoneta ----
  // Lo que se carga es lo que pasa de DATA.furgo.piso del granero, sin tocar la reserva ni los encargos, y primero lo que más pagan allí
  const GUSTA = {ciudad:g => !!DATA.goods[g].fab||['cheese','chorizo','jamon'].includes(g), costa:g => !!DATA.goods[g].fruit||['meat','perdiz','pavo','buey'].includes(g), sierra:g => ['egg','qegg','milk','gmilk','wool','honey','corn'].includes(g)};
  const fiesta = S => S.dia%2 ? null : Object.keys(DATA.furgo.sitio)[(S.dia/2)%3];
  function carga(S,a) {
    const F = DATA.furgo, f = fiesta(S)===a, mul = g => (GUSTA[a](g) ? F.paga : F.resto)*(f ? F.fiesta : 1), eur = g => base(S,g)*(1+(S.cura&&S.cura[g]||0))*charm(S)*mul(g), L = []; let sitio = S.furgo.n ? F.lv[S.furgo.n].cap : 0, v = 0, n = 0;
    for (const g of KINDS.filter(g => !DATA.goods[g].raw&&S.barn[g]>0).sort((a,b) => eur(b)-eur(a))) { const k = Math.min(sitio,Math.floor(S.barn[g]-Math.max(barnCap(S)*F.piso,team.keep(S,g)))); if (k>0) { L.push([g,k,eur(g)]); sitio -= k; n += k; v += k*eur(g); } }
    return {a, L, n, eur:Math.round(v), fiesta:f};
  }
  function viaje(S,a) { if (S.visita||!S.furgo.n||S.furgo.v||!DATA.furgo.sitio[a]) return null; const c = carga(S,a); if (!c.n) return null; for (const [g,k] of c.L) S.barn[g] -= k; S.furgo.v = {a, t:DATA.furgo.km, eur:c.eur, n:c.n, f:c.fiesta?1:0}; S.ev.push({k:'viaje', a, n:c.n}); return c; }
  const vuelta = (S,v) => { S.furgo.v = null; S.st.viajes++; if (v.f) S.st.fiestas++; S.st.viajeMax = Math.max(S.st.viajeMax,v.eur); xp(S,Math.min(400,30+v.n*2)); };
  let mira = 0; function furgo(S,dt) {
    const F = S.furgo, v = F.v; if (!F.n||S.visita) return; if (v) { if ((v.t -= dt)<=0) { vuelta(S,v); gain(S,v.eur); S.ev.push({k:'vuelve', a:v.a, n:v.eur}); } return; }
    if (!DATA.furgo.lv[F.n].chofer||night(S)||(mira += dt)<6) return; mira = 0; const c = Object.keys(DATA.furgo.sitio).map(a => carga(S,a)).sort((a,b) => b.eur-a.eur)[0]; if (c.n>=DATA.furgo.lv[F.n].cap*.5) viaje(S,c.a);
  }
  const perMin = S => { const a = S.sales.filter(s => S.t-s[0]<60); return a.reduce((t,s) => t+s[1],0); };

  // Lo que pasa con el juego cerrado: menos que jugando, y como mucho 2 horas. Devuelve el resumen
  function away(S,now) {
    const s = clamp((now-S.at)/1000,0,DATA.offMax); S.at = now; if (s<60||!got(S,'gallina')) return null; if (night(S)) { S.clock = 0; S.dia++; S.hoy = null; }
    const n = S.hens.filter(h => h.age>=1).length; S.hens.forEach(h => { h.age = 1; }); S.tiles = S.tiles.map(g => g<0 ? g : 1);
    S.sheep.forEach(o => { o.wool = Math.min(1,o.wool+s/600); }); S.bees.forEach(b => { b.h = Math.min(1,b.h+s/700); }); S.oaks = S.oaks.map(() => 1); S.trees.forEach(t => { if (t.g<1) t.g = Math.min(1,t.g+s/500); else t.f = Math.min(1,t.f+s/900); }); HERDS.forEach(h => S.herd[h].a.forEach(o => { o.g = Math.min(1,o.g+s/900); o.m = Math.min(1,o.m+s/500); })); for (const k in DATA.vat) { const V = DATA.vat[k], v = S.ob[k], n = Math.min(Math.floor(v.a/V.need),Math.floor(s/V.t*DATA.pace),Math.max(0,vatMax(S)-v.b)); v.a -= n*V.need; v.b += n; S.st[V.b] += n; } for (let i=Math.min(3600,Math.floor(s/2));i>0;i-=5) { quiet = 1; fabs(S,5); } quiet = 0; const sold = {}, sells2 = S.staff.some(w => w.k==='tienda'); KINDS.forEach((g,i) => { sold[g] = !sells2 ? 0 : Math.min(S.shop[g],Math.floor(s/([12,20,45,30,45,60,60,50][i]||90))); }); let coins = 0; for (const g in sold) { S.shop[g] -= sold[g]; coins += sold[g]*price(S,g); }
    if (S.furgo.v&&!S.visita&&(S.furgo.v.t -= s)<=0) { const v = S.furgo.v; coins += v.eur; vuelta(S,v); }
    const room = Math.max(0,basketCap(S)-S.eggs.length-S.basket), rate = layTime(S)*4, eggs = Math.min(room,Math.floor(n*s/rate)); S.trough = Math.max(0,S.trough-Math.ceil(eggs*.5*DATA.hunger)); S.basket += eggs; S.coins += coins;
    for (let i=0;i<3;i++) S.ordWait[i] = 0;
    return eggs||coins ? {s, eggs, coins} : null;
  }
  function save(S,now) { S.at = now; const {from,ev,act,cool,tick,stand,next,folk,moving,serve,walls:a,wallsOf,pend,sales,at0,inT,said,away:b,...d} = S; return JSON.parse(JSON.stringify({...d, sales:[], staff:d.staff.map(({k,lvl,x,z,a,pack,ox,tr}) => ({k,lvl,x,z,a,pack,ox,tr:tr||undefined}))})); }
  const cost = (S,c) => Math.round(c*(1-sk(S,'obra')/100)), team = (typeof Staff!=='undefined' ? Staff : require('./staff.js'))({gourmet, miel, twin, closed:shut, night, penCap, PEN, coop, foodCap, yields, beeOut, streak, covey, DATA, OAKS, ready, POS, DOOR, HERDS, KINDS, BEES, ow, sells, stall, vatMax, barnCap, tileAt, troughCap, walls, farmKey, fab:{recOf, recOpen, hold:fabHold, trays:(S,k) => k==='horno'||DATA.fab[k].hang ? fabEsp(S,k) : 1, takes:fabTakes, put:fabPut, take:fabTake, out:fabOut, lack:fabLack, FAB, FABS}, gain, xp, sum, zero, cost, shelf, owed, enCamino, rel, gate:Place.gate, hm:Place.hm, use:Place.use}); Place.reach = team.reach;
  return {tier, henK, uid, sexar, ficha, completa, cuantos, ESP, fiesta, carga, viaje, tamano, taller, gourmet, brio, TINTES, tinte, vatVa, fabVa, enCamino, obraCaminos, caminar, MIEL, mielDe, casaInfo, casaUp, mueble, guardar, pintar, look, askRec, recOf, recNow, recIng, recOpen, moda, fabEsp, fabHold, fabLack, fabOut, fabLots, fabSpeed, fabInfo, fabUp, fabWait, recipe, hung, hangT, helping, wanted, deal, takeCard, has, mile, don, shut, landUp, twin, plant, replant, treeCost, modern, ow, mast, mastInfo, ownInfo, ownUp, yoke, yoked, has1, beeOut, basketCap, vatMax, owed, gather, night, sleep, DAY, sites, buy, upgrade, penCap, foodCap, yields, worth, sellBeast, toSell, rank, folkOf, found, ready, clerk, team, cost, fresh, wake, step, pads, goal, GOALS, zero, take, pigFate, retired, IX, got, sells, KINDS, sum, hearts, adopt, target, open, on, train, buyTool, setPrice, nap, meal, album, claim, enter, leave, stored, barnCap, layTime, growTime, dropOrder, away, save, cap, load, coop, stall, troughCap, price, tileAt, perMin, near};
})();
if (typeof module!=='undefined') module.exports = {rel, FAB, FABS, NEST, Place, UNIT, Sim, DATA, POS, PADS, SITES, DOOR, ROOMS, PEN, HERDS, BEES, OAKS};
