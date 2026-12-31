// Reglas del juego, sin pantalla: habitaciones, muebles, reservas, desayuno, huerto, gallinero, álbum y tu casa.
const R = (() => {
  const rand = (a,b) => a+Math.random()*(b-a), ri = (a,b) => Math.floor(rand(a,b+1)), pick = a => a[Math.floor(Math.random()*a.length)], cl = (v,a,b) => Math.max(a,Math.min(b,v));
  const MUEBLE = {
    silla:{n:'Silla',p:22,taller:0,esp:{n:'Mecedora del abuelo',t:'Los senderistas descansan de lujo',to:'senderista'},esp2:{n:'Silla de enea pintada',t:'Los artistas la dibujan una y otra vez',to:'artista'}},
    mesilla:{n:'Mesilla',p:20,taller:0,esp:{n:'Mesilla con cajón secreto',t:'Las propinas suben un 30 %',tip:.3},esp2:{n:'Mesilla del farero',t:'La habitación vale 5 € más por noche',eur:5}},
    lampara:{n:'Lámpara',p:26,taller:0,esp:{n:'Lámpara modernista',t:'La habitación vale 6 € más por noche',eur:6},esp2:{n:'Quinqué de la mina',t:'Los senderistas leen el mapa a su luz',to:'senderista'}},
    espejo:{n:'Espejo',p:30,taller:0,esp:{n:'Espejo dorado',t:'A las parejas les encanta',to:'pareja'},esp2:{n:'Espejo de la feria',t:'Las familias se parten de risa',to:'familia'}},
    comoda:{n:'Cómoda',p:46,taller:1,esp:{n:'Cómoda de la bisabuela',t:'A las familias les cabe todo',to:'familia'},esp2:{n:'Cómoda de la botica',t:'Los ciclistas guardan aquí de todo',to:'ciclista'}},
    escritorio:{n:'Escritorio',p:52,taller:1,esp:{n:'Escritorio de notario',t:'Quien teletrabaja no quiere irse',to:'tele'},esp2:{n:'Mesa de dibujo',t:'Los artistas trabajan en ella hasta tarde',to:'artista'}},
    cama:{n:'Cama antigua',p:64,taller:2,esp:{n:'Cama con dosel',t:'Las parejas sueñan con ella',to:'pareja'},esp2:{n:'Cama del carretero',t:'Los ciclistas duermen como troncos',to:'ciclista'}},
  };
  // comoda y escritorio comparten sitio: ahí se decide para quién es la habitación
  const HUECO = {silla:'silla',mesilla:'mesilla',lampara:'lampara',espejo:'espejo',comoda:'grande',escritorio:'grande',cama:'cama'};
  const TIPO = {
    senderista:{n:'Senderista',pers:1,p:24,like:['silla','cama'],pide:['Vengo molido de la ruta','Solo quiero una buena silla y dormir']},
    pareja:{n:'Pareja',pers:2,p:36,like:['espejo','lampara'],pide:['Queremos algo con encanto','Celebramos nuestro aniversario']},
    familia:{n:'Familia',pers:3,p:46,like:['comoda','mesilla'],pide:['Traemos ropa para un regimiento','Los niños lo tocan todo, aviso']},
    ciclista:{n:'Ciclistas',pers:2,p:38,like:['cama','comoda'],pide:['Cien kilómetros y dos puertos hoy','¿Las bicis pueden dormir dentro?']},
    artista:{n:'Artista',pers:1,p:36,like:['lampara','silla'],pide:['Busco buena luz y calma','Aquí se me ocurrirá algo, seguro']},
    tele:{n:'Teletrabajo',pers:1,p:32,like:['escritorio','silla'],pide:['Necesito un escritorio y silencio','Tengo reunión a primera hora']},
  };
  const COLOR = [['Crema','#f6e7c8'],['Salvia','#b9cfae'],['Cielo','#a9cfe0'],['Rosa','#efc3bd'],['Mostaza','#efcf7d'],['Lavanda','#cbbfe3']];
  const MURO = [['Cal','#fff6e6'],['Crema','#f6e3b8'],['Melocotón','#f0c3a0'],['Salvia','#c9d8b8'],['Cielo','#bcd9e4'],['Rosa','#eec4bf'],['Ocre','#e0b05c']], TEJA = [['Terracota','#d0704a'],['Vino','#a04a42'],['Pizarra','#66707c'],['Verde','#5f8a6a']], POSTIGO = [['Verde','#4f8f7a'],['Azul','#4f7fa5'],['Rojo','#c9573f'],['Miel','#c98b4b'],['Lavanda','#9a86c4'],['Blanco','#fffaf0']];
  const FIN = [['Nogal','#8a5a38'],['Miel','#c98b4b'],['Blanco roto','#efe6d2'],['Verde salvia','#7fa386'],['Azul añil','#4f7fa5'],['Rojo teja','#c9573f']];
  const COMIDA = {pan:{n:'Pan',p:1},cafe:{n:'Café',p:1},tomate:{n:'Tomates',p:2},fresa:{n:'Fresas',p:2},huevo:{n:'Huevos',p:2},dulce:{n:'Bizcocho',p:0}};
  // A quién se dedica una habitación, con tres mejoras que se ven dentro
  const TEMA = {
    senderista:{n:'Refugio del caminante',c:'#7fa386',lv:['Mapas y perchero de botas','Banco para la mochila','Estufa de leña']},
    pareja:{n:'Nido de enamorados',c:'#e98a7c',lv:['Guirnalda de luces','Banco con flores y cava','Chimenea de piedra']},
    familia:{n:'Cuarto de aventuras',c:'#ffc93c',lv:['Banderines y estrellas','Baúl de juguetes','Cama tienda para los niños']},
    tele:{n:'Estudio tranquilo',c:'#7fb6d6',lv:['Corcho y reloj','Archivador e impresora','Librería hasta el techo']},
    ciclista:{n:'Parada de ciclistas',c:'#c9573f',lv:['Medallas y maillot','Banco de herramientas','Soporte para la bici']},
    artista:{n:'Estudio de artista',c:'#b48cf2',lv:['Cuadros del pueblo','Baúl de pinturas','Caballete junto a la luz']},
  };
  const PTEMA = [90,210,420], VISTA = [85,170], COLEC = {1:'Herencia de la tía',2:'Artesanía del pueblo'};
  // Los huéspedes: [nombre, tipo, cara, quién es, qué te cuenta cuando ya es amigo, regalo, condición]. cara%4 en 2 o 3: pelo largo
  // Regalo: un mueble especial (tipo y colección), una gallina o dinero
  const GENTE = [
    ['Paco','senderista',0,'Cartero jubilado. Anda más ahora que cuando repartía.','Guarda todas las postales que nunca encontraron dueño. Te ha escrito una.',['m','silla',1]],
    ['Nuria','senderista',6,'Cuenta pájaros para una revista. Va por el 312.','El pájaro 313 lo vio desde tu huerto y le ha puesto el nombre de la casa.',['e',60]],
    ['Iker','senderista',12,'Hace el camino por una apuesta que perdió en 2009.','Resulta que la apuesta la ganó. Le gusta tanto andar que no lo dijo.',['m','lampara',2]],
    ['Lola','senderista',22,'Viaja con un bastón que talló su abuelo.','Ha añadido una muesca al bastón por cada noche que durmió aquí.',['m','cama',1]],
    ['Mateo','senderista',28,'Geólogo. Llena la mochila de piedras y luego se queja.','La piedra de tu puerta tiene cien millones de años. Dice que no la muevas.',['e',70]],
    ['Greta','senderista',35,'Va descalza siempre que puede. En enero también.','Te regala sus botas, sin estrenar. Le hacían daño a la vista.',['m','silla',2]],
    ['Ana y Luis','pareja',2,'Se conocieron en un ascensor averiado.','Han llamado Avería a su perra. Vendrán con ella.',['m','espejo',1]],
    ['Marta e Inés','pareja',7,'Se casan en junio y no se ponen de acuerdo en la tarta.','Al final, tu bizcocho. Quieren la receta para doscientos.',['m','mesilla',1]],
    ['Hugo y Leo','pareja',13,'Uno madruga y el otro trasnocha. Se ven para comer.','Aquí han desayunado juntos por primera vez en años.',['m','lampara',1]],
    ['Clara y Tomás','pareja',18,'Celebran su aniversario cada mes, por si acaso.','Ya van por el aniversario 214. El 215 también lo quieren aquí.',['e',90]],
    ['Rosa y Pepe','pareja',26,'Cincuenta años juntos y siguen discutiendo el mapa.','Pasaron su luna de miel en esta casa, con tu tía. Era la habitación 1.',['m','cama',1]],
    ['Los Ruiz','familia',4,'Vienen con una niña que lo pregunta todo.','La niña quiere ser hotelera. Te ha hecho un plano de la casa con tobogán.',['m','comoda',1]],
    ['Los Vega','familia',11,'El pequeño solo come cosas rojas.','Tu huerto de tomates y fresas les ha salvado las vacaciones.',['g']],
    ['Los Ferrer','familia',16,'Llevan parchís, dominó y tres barajas.','Te han dejado un parchís con tu color ya elegido: el amarillo.',['m','espejo',2]],
    ['Los Molina','familia',25,'Han perdido una tortuga en cada viaje. Siempre vuelve.','La tortuga se quedó tres semanas en tu huerto. Volvió más gorda.',['m','mesilla',2]],
    ['Los Prado','familia',30,'Mellizos y un padre que duerme de pie.','El padre durmió once horas seguidas. Llora al recordarlo.',['e',100]],
    ['Sofía','tele',3,'Programadora. Habla con un pato de goma.','El pato lleva una pegatina de tu casa. Dice que ahora le da mejores ideas.',['m','escritorio',1]],
    ['Bruno','tele',9,'Traduce manuales de lavadora a cinco idiomas.','En la página 43 de un manual ha escondido tu dirección.',['e',70]],
    ['Aitana','tele',14,'Hace crucigramas para el periódico.','Ocho letras, donde mejor se duerme: tu casa salió el domingo.',['m','lampara',2]],
    ['Dani','tele',21,'Tiene reuniones con gente que está desayunando en Japón.','Su jefa ha visto tu huerto por la cámara. Viene en primavera.',['m','escritorio',2]],
    ['Elsa','tele',38,'Escribe una novela de crímenes en un pueblo tranquilo.','En la novela nadie muere en tu casa. Lo ha puesto por escrito.',['m','silla',1]],
    ['Nico y Sara','ciclista',8,'Van en tándem. Deciden los dos, frena uno.','Te confiesan que Sara no pedalea en las cuestas. Nico ya lo sabía.',['m','comoda',2]],
    ['Eva y Marcos','ciclista',34,'Coleccionan puertos de montaña y agujetas.','Han puesto a la cuesta de tu camino el nombre de tu tía.',['m','cama',2]],
    ['Las Gemelas Rubio','ciclista',15,'Compiten hasta para subir la escalera.','Empataron. Es la primera vez y no saben qué hacer.',['e',110]],
    ['Vera','artista',10,'Pinta solo puertas. La tuya le parece muy seria.','Tu puerta cuelga ahora en una galería, sonriendo.',['m','silla',2]],
    ['Teo','artista',20,'Compone con los ruidos de las casas viejas.','El crujido de tu escalera es el estribillo de su última canción.',['m','escritorio',2]],
    ['Olga','artista',27,'Hace cerámica y rompe la mitad a propósito.','Te ha hecho una taza. Entera.',['e',90]],
    ['Doña Remedios','pareja',42,'La mejor amiga de tu tía. Trae a su hermana y muchas opiniones.','Tu tía ganó la casa al mus. Ella le debía la revancha y nunca se la dio.',['m','cama',1],['Quiere ver el salón de tu casa bien arreglado',S => S.casa.salon>1]],
    ['Chef Amaya','artista',31,'Cocinera famosa que viaja de incógnito con el gorro puesto.','Ha puesto en su carta «Huevos como los de aquella casa».',['e',200],['Ha oído hablar de tu bizcocho',S => S.st.bizcocho>1]],
    ['El Conde de Pega','tele',17,'Dice que es conde. Lleva la corona en la maleta.','No es conde. Es actor y lleva doce años ensayando el papel.',['m','espejo',1],['Solo duerme en casas con buena fachada',S => S.casa.fach.lv>1]],
    ['Los Trotamundos','familia',44,'Tres generaciones, una furgoneta y ningún plan.','Llevan una foto tuya en el salpicadero, junto a las de la familia.',['g'],['Buscan una casa donde ya tengas buenos amigos',S => Object.values(S.album).filter(a => a.c>2).length>3]],
  ].map(([n,tipo,cara,bio,sec,reg,cond]) => ({n,tipo,cara,bio,sec,reg,cond})), QUIEN = Object.fromEntries(GENTE.map(g => [g.n,g]));
  const HITOS = [[8,80],[14,150],[20,260],[26,400],[GENTE.length,800]];
  const OBRA = [0,150,320,650,950,1350], ESCALERA = 600, ALA = 380, FACH = [120,300,650], COCINA = [160,340,650], DESP = [150,320,600], SALON = [140,320,620], GAL = {p:[170,260,420],cap:[0,4,8,12],ave:22}, COLCHON = [70,160], BANO = [110,240], DORM = [110,320,700], TALLER = [140,420], HUERTO = [70,160];
  const DORMN = ['Colchón en el suelo','Cama de verdad','Dormitorio acogedor','Suite de la casa'], TALLERN = ['Rincón con un banco','Taller con herramientas','Taller de ebanista'];

  const COCINAN = ['Una habitación con polvo','Cocina con fogones','Cocina de campo','Cocina de la abuela'], DESPN = ['Una habitación con polvo','Mesa y agenda','Despacho con teléfono','Despacho de anfitrión'], SALONN = ['Una habitación con polvo','Sofá y alfombra','Salón con chimenea','Salón con piano y libros'], FACHN = ['Desconchada','Recién pintada','Con flores y farolillos','La más bonita del pueblo'];
  // Tamaño de cada habitación: cuánto cuesta abrirla (f) y ponerle cosas (am)
  const TAM = {1:{n:'Individual',d:'Para una persona',f:.7,am:.75},2:{n:'Doble',d:'Para una o dos personas',f:1,am:1},3:{n:'Familiar',d:'Hasta tres personas',f:1.4,am:1.3}};
  const coste = (i,t) => Math.round(OBRA[i]*TAM[t].f/5)*5, amuebla = (r,v) => Math.round(v*TAM[r.tam].am/5)*5, reforma = (i,a,b) => 60+Math.max(0,coste(i||1,b)-coste(i||1,a));
  const cuarto = f => ({pre:0,deco:{},fase:f,tam:2,color:0,colchon:0,bano:0,vista:0,tema:null,tl:0,m:{},sucia:0,limpia:1});
  // La finca se descuida sola: maleza, hojas y fachada. Lo que ve el huésped al llegar cuenta en su reseña
  const NMAL = 10, NHOJ = 4, VECINOS = [['Carmen',6,'la panadera'],['Don Julián',20,'el maestro'],['Paquita',10,'la del estanco'],['Ramón',5,'el pastor'],['Lucía',27,'la veterinaria'],['Fermín',13,'el cartero']];
  const imagen = S => cl(1-.055*S.finca.mal.length-.06*S.finca.hoj.length-.3*S.finca.fach,0,1);
  function crecen(S) { const f = S.finca, nuevo = (L,n) => { const l = Array.from({length:n},(_,i) => i).filter(i => !L.includes(i)); if (l.length) L.push(pick(l)); }; nuevo(f.mal,NMAL); if (S.dia%2||fecha(S.dia).e===2) nuevo(f.hoj,NHOJ); f.fach = Math.min(1,f.fach+.08); }
  // Lo que hay enterrado bajo la maleza
  function hallazgos(S) { const L = [{k:'moneda',v:ri(3,7)}]; if (Math.random()<.6) L.push({k:'moneda',v:ri(3,9)}); const x = Math.random(); if (x<.34) L.push({k:'mueble',m:trasto(S,null,Math.random()<.2?1:0)}); else if (x<.44) L.push({k:'cofre',v:ri(18,35)}); else L.push({k:'caracol'}); return L; }
  function desbroza(S,i,L) { const f = S.finca.mal; f.splice(f.indexOf(i),1); S.st.maleza++; let e = 0, m = 0; for (const h of L) { if (h.v) e += h.v; if (h.m) { S.trastos.push(h.m); m++; } } cobra(S,e); return {e,m}; }
  // Vecinos con algo roto: pagan más que la venta si queda como lo piden
  function encarga(S) { const v = pick(VECINOS.filter(v => v[0]!==S.ultV)), t = trasto(S,null,0); S.ultV = v[0]; const q = S.dia<3 ? 3 : pick([3,4,4]); S.vec = {quien:v[0],cara:v[1],ofi:v[2],t,fin:ri(0,FIN.length-1),q,paga:Math.round(MUEBLE[t.t].p*(1.25+.13*q)+8)}; }
  function acepta2(S) { const v = S.vec; S.banco.push({...v.t,enc:{quien:v.quien,fin:v.fin,q:v.q,paga:v.paga}}); S.vec = null; }
  function nueva() {
    const S = {v:1,at:0,dia:1,h:10,din:40,ganado:0,res:[],n:0,sum:0,rooms:[0,1,2,3,4,5].map(i => cuarto(i?-1:0)),alto:0,gal:{lv:0,n:0,grano:0,nido:0},album:{},hitos:0,anuncio:null,trastos:[],lleva:[],banco:[],piezas:[],ofertas:[],reservas:[],buf:{pan:0,cafe:0,tomate:0,fresa:0,huevo:0,dulce:0},despensa:{tomate:0,fresa:0,huevo:0,dulce:0},huerto:[0,1,2,3].map(() => ({k:null,g:0,agua:0})),casa:{dorm:0,taller:0,ala:0,cocina:0,desp:0,salon:0,sofa:0,fach:{lv:0,m:-1,t:-1,p:-1}},buff:0,mision:0,id:1,st:{restaurados:0,vendidos:0,huespedes:0,peticiones:0,durmio:0,regado:0,cosecha:0,limpiezas:0,colocados:0,bufet:0,maleza:0,encargos:0,hojas:0,lavados:0,huevos:0,bizcocho:0},libro:[],vistoF:0,finca:{mal:[0,1,2,3,4,5,6,7],hoj:[0,1],fach:.75},vec:null,horas:{d:1,t:0,e:0},mid:null,hechas:{},sigue:null,cat:0,caja:{hues:0,mueb:0,otro:0,gasto:0,n:0,e:0},ayer:null,deco:{},equipo:{},imp:null,impH:null,impU:null,petD:{d:0,n:0},cielo:{d:1,k:'sol',a:0,b:0,ro:1.2}};
    for (const t of ['silla','mesilla','espejo','lampara','silla','espejo']) S.trastos.push(trasto(S,t,0)); return S;
  }
  // Una partida de una versión anterior se completa con lo que le falte
  function completa(d) { const f = nueva(), viejo = d.mid===undefined, sinHechas = !d.hechas, une = (a,b) => { for (const k in b) if (a[k]===undefined) a[k] = b[k]; else if (b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])) une(a[k],b[k]); return a; }; une(d,f);
    // Las misiones van por id: las nuevas de en medio no cambian por dónde vas
    if (sinHechas) { const id = viejo ? VIEJAS[d.mision] : d.mid, i = M.findIndex(m => m[0]===id), n = i>=0 ? i : d.mid==='fin' ? M.length : viejo&&d.mision<VIEJAS.length ? d.mision : M.findIndex(m => m[0]==='suite')+1; M.slice(0,n).forEach(m => { if (!/^(est\d|deco|equipo|averia)$/.test(m[0])) d.hechas[m[0]] = 1; }); } if (d.horas.d!==d.dia) d.horas = {d:d.dia,t:0,e:0};
    for (const r of d.rooms) { if (r.tam===undefined) r.tam = r.fase>=0 ? 3 : 2; une(r,cuarto(-1)); } while (d.rooms.length<6) d.rooms.push(cuarto(-1));
    for (const q of [...d.reservas,...d.ofertas]) if (QUIEN[q.nom]) q.cara = QUIEN[q.nom].cara; if (!Object.keys(d.album).length) for (const o of [...d.res].reverse()) if (QUIEN[o.nom]) amigo(d,o.nom,o.e,1); for (const q of d.reservas) q.pf ??= 1; for (const q of d.reservas) if (q.estado==='cuarto'&&QUIEN[q.nom]) d.album[q.nom] ||= {v:1,c:0};
    // Reservas de antes: se les asigna habitación, y la que no quepa por una doble reserva antigua se anula
    for (const q of [...d.reservas].sort((a,b) => a.dia-b.dia)) { if (q.estado==='espera'&&q.dia<=d.dia) { q.dia = d.dia; q.llega = Math.min(q.llega,19.5); } if (q.room===undefined&&q.plan===undefined) { const m = reparte(d,q); if (m) mueve(m); else if (q.estado==='espera') d.reservas.splice(d.reservas.indexOf(q),1); } }
    return d; }
  // Álbum: una visita buena suma un corazón, y con tres te cuenta su secreto y te hace un regalo
  function amigo(S,nom,e,viejo) { const a = S.album[nom] ||= {v:0,c:0}; if (viejo) a.v++; if (e>=4&&a.c<3) { a.c++; return a.c; } return 0; }
  function regalo(S,nom) { const g = QUIEN[nom].reg; if (g[0]==='e') { cobra(S,g[1]); return 'Te deja '+g[1]+' € en un sobre'; } if (g[0]==='g') { if (S.gal.lv&&S.gal.n<GAL.cap[S.gal.lv]) { S.gal.n++; return 'Te regala una gallina'; } cobra(S,80); return 'Quería regalarte una gallina, pero no te cabe. Te deja 80 €'; } const p = {id:S.id++,t:g[1],raro:g[2],semilla:ri(1,999),q:5,fin:ri(0,FIN.length-1)}; S.piezas.push(p); return 'Te regala un mueble: '+nombre(p); }
  function hito(S) { const h = HITOS[S.hitos]; if (h&&Object.keys(S.album).length>=h[0]) { S.hitos++; cobra(S,h[1]); return h; } return null; }

  const listas = S => S.rooms.filter(r => r.fase>=3).length;
  const rep = S => S.n ? (S.sum+3.6*3)/(S.n+3) : 3.6;
  function trasto(S,t,raro) { const lv = S.casa.taller, L = Object.keys(MUEBLE).filter(k => MUEBLE[k].taller<=lv); t ||= pick(L); return {id:S.id++,t,raro:raro?ri(1,2):raro??(Math.random()<[.09,.17,.28][lv]?ri(1,2):0),semilla:ri(1,999)}; }
  const esp = p => p.raro===2 ? MUEBLE[p.t].esp2 : p.raro ? MUEBLE[p.t].esp : {}, nombre = p => p.raro&&p.q ? esp(p).n : MUEBLE[p.t].n;
  const valor = p => Math.round(MUEBLE[p.t].p*(.35+.15*p.q)*(p.raro?2.1:1));
  // Cuánto cambia la habitación si pones este mueble: en % y en euros por noche, y a quién le gusta más o menos
  function compara(S,p,i) { const r = S.rooms[i], n = {...r,m:{...r.m,[HUECO[p.t]]:p}}, V = r => 34*(.62+.12*encanto(r))+extra(r)+3*Object.keys(TIPO).reduce((a,t) => a+Math.min(1.6,gusto(r,t)),0), k = Object.keys(TIPO).map(t => [t,gusto(n,t)-gusto(r,t)]).filter(x => Math.abs(x[1])>.04).sort((a,b) => Math.abs(b[1])-Math.abs(a[1])); const pc = 100*(V(n)/V(r)-1); return {pc:Math.abs(pc)<.5?0:Math.sign(pc)*Math.max(1,Math.round(Math.abs(pc))),eur:extra(n)-extra(r),mas:k.filter(x => x[1]>0).map(x => x[0]),menos:k.filter(x => x[1]<0).map(x => x[0]),viejo:r.m[HUECO[p.t]]}; }
  function restaurado(S,id,q,fin) { const i = S.banco.findIndex(p => p.id===id); if (i<0) return null; const p = S.banco.splice(i,1)[0]; p.q = cl(Math.round(q),1,5); p.fin = fin; if (p.enc) { p.bien = p.fin===p.enc.fin&&p.q>=p.enc.q; p.cobro = p.bien ? p.enc.paga : Math.round(p.enc.paga*(p.q>=p.enc.q||p.fin===p.enc.fin?.6:.4)); cobra(S,p.cobro,'mueb'); S.st.restaurados++; S.st.encargos++; return p; } if (p.q===5&&!p.raro&&Math.random()<.1) { p.raro = ri(1,2); p.sorpresa = 1; } S.piezas.push(p); S.st.restaurados++; return p; }
  function vende(S,id) { const i = S.piezas.findIndex(p => p.id===id); if (i<0) return 0; const v = valor(S.piezas[i]); S.piezas.splice(i,1); cobra(S,v,'mueb'); S.st.vendidos++; return v; }
  function coloca(S,id,r) { const i = S.piezas.findIndex(p => p.id===id); if (i<0) return; const p = S.piezas.splice(i,1)[0], h = HUECO[p.t], old = S.rooms[r].m[h]; S.rooms[r].m[h] = p; if (old) S.piezas.push(old); S.st.colocados++; return old; }
  function quita(S,r,h) { const p = S.rooms[r].m[h]; if (p) { delete S.rooms[r].m[h]; S.piezas.push(p); } }
  const cobra = (S,v,k='otro') => { S.din += v; S.ganado += v; S.caja[k] += v; }, paga = (S,v) => S.din>=v ? (S.din -= v,S.caja.gasto += v,true) : false;

  // Lo que suma una habitación por noche, y lo que gusta a cada huésped
  const coleccion = r => { for (const k of [1,2]) if (Object.values(r.m).filter(p => p.raro===k).length>2) return k; return 0; }; // tres piezas de la misma colección
  const SUMA = {colchon:[0,7,16],bano:[0,9,22],vista:[0,6,14]};
  const mimo = r => Object.keys(r.deco||{}).reduce((a,k) => a+Deco.CUARTO[k].s,0), estilo = S => Deco.L.reduce((a,d) => a+(S.deco[d.id]?d.pt:0),0)/Deco.max;
  const extra = r => Math.round(mimo(r)+SUMA.colchon[r.colchon]+SUMA.bano[r.bano]+SUMA.vista[r.vista]+(coleccion(r)?12:0)+Object.values(r.m).reduce((a,p) => a+p.q+(esp(p).eur||0),0));
  function gusto(r,tipo) { let g = r.tema===tipo ? .3+.25*r.tl : 0; const L = TIPO[tipo].like; for (const p of Object.values(r.m)) { if (L.includes(p.t)) g += .25+.07*p.q; if (esp(p).to===tipo) g += .5; } return g; }
  const encanto = r => cl(2.35+.02*mimo(r)+.3*r.colchon+.3*r.bano+.12*r.vista+.06*r.tl+(coleccion(r)?.2:0)+Object.values(r.m).reduce((a,p) => a+.035*p.q,0),1,5);
  // Qué falta para la siguiente mejora de una habitación dedicada
  const faltaTema = r => { const n = Object.keys(r.m).length; return r.tl===0&&n<2 ? 'Pon antes 2 muebles en la habitación' : r.tl===1&&n<4 ? 'Pon antes 4 muebles en la habitación' : r.tl===2&&!Object.values(r.m).some(p => p.raro) ? 'Pide tener un mueble especial en la habitación' : null; };
  // Lo que pide cada habitación nueva: [condición, texto]
  const PIDE = {2:[S => S.casa.dorm>0,'una cama de verdad en tu dormitorio'],4:[S => S.casa.ala>0,'ampliar tu propia casa'],5:[S => S.casa.salon>0,'tener arreglado el salón de tu casa']};

  // ---- Calendario: cuatro estaciones de dos semanas, fines de semana y un puente en cada una ----
  const DIAS = ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'], TEMP = [
    {n:'Primavera',d:1,p:1,w:{artista:1.8,ciclista:1.6},t:'Vienen artistas y ciclistas',pu:'Puente de mayo'},
    {n:'Verano',d:1.3,p:1.12,w:{familia:2.2,pareja:1.5},t:'Temporada alta: muchas familias y parejas, y pagan más',pu:'Fiestas del pueblo'},
    {n:'Otoño',d:1,p:1,w:{senderista:1.8,tele:1.6},t:'Senderistas y teletrabajo. Caen más hojas',pu:'Puente de las castañas'},
    {n:'Invierno',d:.75,p:.92,w:{pareja:1.8,tele:1.4},t:'Temporada baja: menos gente y paga algo menos. El huerto crece despacio',pu:'Navidad'}];
  const fecha = d => { const k = (d-1)%56, e = Math.floor(k/14), ds = (d-1)%7, puente = k%14>10; return {ds,dia:DIAS[ds],e,T:TEMP[e],finde:ds===4||ds===5,puente,cambia:k%14===0}; };
  const demanda = d => { const f = fecha(d); return f.T.d*(f.puente?1.7:f.finde?1.3:.85); }, tarifa = d => { const f = fecha(d); return f.T.p*(f.puente?1.25:f.finde?1.12:1); };
  // ---- Tiempo: cada día amanece con el suyo. Los dos primeros, sol ----
  function cielo(S) { const e = fecha(S.dia).e, x = Math.random(), ll = [.24,.1,.3,.34][e], ni = [.1,.03,.22,.24][e], c = {d:S.dia,k:'sol',a:0,b:0,ro:rand(.55,1.5)}; if (S.dia>2&&x<ll) { c.k = 'lluvia'; c.a = pick([7.5,11,14,16.5]); c.b = c.a+rand(2.5,6); } else if (S.dia>2&&x<ll+ni) { c.k = 'niebla'; c.a = 6; c.b = rand(10,12.5); } else if (x>.93) c.ro = 1.8; S.cielo = c; }
  const rampa = (h,a,b) => cl(Math.min((h-a)/.5,(b-h)/.8),0,1), llueve = S => S.cielo.k==='lluvia' ? rampa(S.h,S.cielo.a,S.cielo.b) : 0, niebla = S => S.cielo.k==='niebla' ? rampa(S.h+.4,S.cielo.a,S.cielo.b) : 0;
  // ---- Reservas ----
  const ocupa = (S,d) => S.reservas.filter(q => q.dia<=d&&d<q.dia+q.noches).length;
  // Cada reserva tiene su habitación (`plan`) desde que se acepta; `room` es ya la llave dada
  // Precio de cada habitación: lo que cada uno está dispuesto a pagar depende de él, de la categoría y de cuánto le gusta el cuarto
  const PRE = {'-1':{n:'Barato',f:.85,e:.1},0:{n:'Normal',f:1,e:0},1:{n:'Alto',f:1.2,e:-.12},2:{n:'De lujo',f:1.45,e:-.3}};
  const tope = (S,q,i) => 1+((q.id*37)%60)/100+.08*S.cat+.12*estilo(S)+.07*Math.min(2,gusto(S.rooms[i],q.tipo)), precio = (S,q,i) => Math.round(q.p*(q.pf??PRE[S.rooms[i]?.pre||0].f));
  const donde = q => q.room??q.plan, cruza = (a,b) => a.dia<b.dia+b.noches&&b.dia<a.dia+a.noches, cabeEn = (S,q,i) => S.rooms[i].fase>=3&&S.rooms[i].tam>=Math.min(3,q.pers)&&(q.pf!==undefined||q.estado!=='espera'||PRE[S.rooms[i].pre||0].f<=tope(S,q,i));
  const nota = (S,q,i) => gusto(S.rooms[i],q.tipo)+(S.rooms[i].tam===q.pers?.3:0)-(S.rooms[i].tam-q.pers)*.05;
  // Reparte las habitaciones para que entre `q` (en `fija`, si se pide), moviendo solo a quien aún no ha entrado. Devuelve [[reserva,habitación]] o null
  function reparte(S,q,fija) {
    const R0 = S.rooms.map((r,i) => i), quietos = S.reservas.filter(o => o!==q&&o.room!==undefined), otros = S.reservas.filter(o => o!==q&&o.room===undefined&&o.plan!==undefined), choca = (o,i,L) => L.some(([p,k]) => k===i&&cruza(p,o)), base = quietos.map(o => [o,o.room]);
    const op = (fija===undefined?R0:[fija]).filter(i => cabeEn(S,q,i)&&!choca(q,i,base)).sort((a,b) => nota(S,q,b)-nota(S,q,a)); for (const i of op) if (!choca(q,i,otros.map(o => [o,o.plan]))) return [[q,i]];
    let pasos = 0; for (const i of op) { const L = [...base,[q,i]], libres = [], mal = []; for (const o of otros) (o.plan===i&&cruza(o,q)?mal:libres).push(o); const orden = [...mal,...libres], sale = [];
      const va = k => { if (k===orden.length) return true; if (++pasos>1500) return false; const o = orden[k]; for (const j of [o.plan,...R0.filter(j => j!==o.plan)]) { if (!cabeEn(S,o,j)||choca(o,j,L)) continue; L.push([o,j]); if (va(k+1)) { if (j!==o.plan) sale.push([o,j]); return true; } L.pop(); } return false; }; if (va(0)) return [[q,i],...sale]; }
    return null;
  }
  const mueve = L => { for (const [q,i] of L) q.plan = i; }, puede = (S,q,i) => libre(S,i)&&(q.plan===undefined||!!reparte(S,q,i));
  const tarde = (S,q) => q.dia<S.dia||q.dia===S.dia&&S.h>18.8; let memoK = '', memo = new Map();
  const cabe = (S,q,room) => { if (tarde(S,q)) return false; const k = S.dia+'|'+S.reservas.map(o => [o.id,o.dia,o.plan,o.room]).join(';')+'|'+S.rooms.map(r => r.fase*100+r.tam*10+(r.pre||0)+extra(r)/1000).join()+S.cat+Object.keys(S.deco).length; if (k!==memoK) { memoK = k; memo.clear(); } const m = q.id+'|'+room; if (!memo.has(m)) memo.set(m,!!reparte(S,q,room)); return memo.get(m); };
  const mayor = S => Math.max(0,...S.rooms.filter(r => r.fase>=3).map(r => r.tam));
  // Quién puede escribir: más los de las habitaciones dedicadas y el anuncio, y mejor si aún no lo conoces o quedó contento
  function quien(S,tipos) {
    const usa = new Set([...S.ofertas,...S.reservas].map(q => q.nom)), W = {}, max = mayor(S); for (const t of tipos) if (TIPO[t].pers<=max) W[t] = (W[t]||0)+1; if (S.dia>6) for (const t in W) W[t] *= fecha(S.dia).T.w[t]||1; for (const r of S.rooms) if (r.fase>2) for (const t in W) if (TIPO[t].pers===r.tam) W[t] += .5; for (const r of S.rooms) if (r.tema&&r.fase>2&&W[r.tema]) W[r.tema] += .8+.5*r.tl; if (S.casa.desp>1&&W[S.anuncio]) W[S.anuncio] *= 3.5;
    const L = GENTE.filter(g => W[g.tipo]&&!usa.has(g.n)&&(!g.cond||g.cond[1](S))).map(g => { const a = S.album[g.n], n = GENTE.filter(o => o.tipo===g.tipo).length; return [g,W[g.tipo]/n*(!a?g.cond?5:2:a.c?a.c>2?1.2:S.casa.desp>2?3.6:2.6:.6)]; }); if (!L.length) return null;
    let x = Math.random()*L.reduce((a,l) => a+l[1],0); for (const [g,w] of L) if ((x -= w)<=0) return g; return L[0][0];
  }
  // Peticiones: [clave, a quién le pega]. Como mucho dos al día en toda la casa
  const PETS = [['gato'],['toallas'],['cena',['pareja','senderista','artista','ciclista']],['manta'],['infusion'],['bombilla'],['flores',['pareja','artista']],['mapa',['senderista','ciclista','familia']],['bomba',['ciclista']],['pelota',['familia']],['wifi',['tele']]];
  function oferta(S,dia,forzado) {
    const n = listas(S), r = rep(S), g = forzado ? QUIEN[forzado] : quien(S,S.dia<2 ? ['senderista','pareja'] : ['senderista','senderista','pareja','pareja','tele','familia',...(n>2?['ciclista','artista']:[])]); if (!g) return null;
    const tipo = g.tipo, T = TIPO[tipo], a = S.album[g.n], noches = n>=3 ? pick(S.casa.desp?[1,2,2,3,3,4]:[1,1,2,2,3,4]) : 1, sube = (1+.08*S.cat)*(1+.04*S.casa.fach.lv)*(S.casa.desp>2?1.1:1)*(1+.04*(a?a.c:0));
    const d = {id:S.id++,tipo,nom:g.n,cara:g.cara,pers:T.pers,dia,noches,p:Math.round(T.p*(.62+.12*r)*rand(.92,1.1)*(noches>2?.92:1)*sube*(1+.15*estilo(S))*Array.from({length:noches},(_,i) => tarifa(dia+i)).reduce((a,v) => a+v,0)/noches),llega:rand(13,19.5),frase:a&&a.c?pick(['¡Qué ganas tenía de volver!','Aquí otra vez. Ya es como mi casa','He soñado con vuestro desayuno']):pick(T.pide),estado:'espera',cad:S.dia+1}; if (a) d.vuelve = 1;
    const x = Math.random(); if (Math.random()<(S.dia<7?.65:n>3?.35:.45)) d.pet = {k:pick(PETS.filter(x => !x[1]||x[1].includes(tipo))) [0],e:0}; if (S.dia>2&&x<.1) d.critico = 1; return d;
  }
  function ofertas(S) { const n = listas(S), dp = S.casa.desp; if (!n) return; S.ofertas = S.ofertas.filter(o => o.cad>S.dia&&o.dia>=S.dia); for (let k=0;k<(n>2?3:2)+(dp?2:0);k++) { const d = S.dia+k; if (k===0&&S.h>14) continue; let libres = n-ocupa(S,d)-S.ofertas.filter(o => o.dia===d).length; const cu = Math.max(1,Math.round((libres+1)*demanda(d))); for (let i=0;i<cu&&S.ofertas.length<(n>3?9:6)+(dp?2:0);i++) if (n>ocupa(S,d)) { const o = oferta(S,d); if (o) S.ofertas.push(o); } } }
  function acepta(S,id) { const i = S.ofertas.findIndex(o => o.id===id), q = S.ofertas[i]; const L = q&&!tarde(S,q)&&reparte(S,q); if (!L) return false; S.ofertas.splice(i,1); if (q.dia===S.dia) q.llega = Math.min(19.6,Math.max(q.llega,S.h+.8)); q.pf = PRE[S.rooms[L[0][1]].pre||0].f; mueve(L); S.reservas.push(q); return L; }
  const libre = (S,i) => S.rooms[i].fase>=3&&!S.rooms[i].sucia&&!S.reservas.some(q => q.room===i);
  function aloja(S,q,i) { if (q.plan!==undefined&&q.plan!==i) { const L = reparte(S,q,i); if (L) mueve(L); } q.plan = q.room = i; q.estado = 'cuarto'; q.limpia = S.rooms[i].limpia; if (q.dia<S.dia) q.dia = S.dia; S.st.huespedes++; if (q.pet) { if (S.petD.d!==S.dia) S.petD = {d:S.dia,n:0}; if (S.petD.n>1) q.pet = null; else S.petD.n++; } if (QUIEN[q.nom]) { q.nuevo = S.album[q.nom] ? 0 : 1; (S.album[q.nom] ||= {v:0,c:0}).v++; } return gusto(S.rooms[i],q.tipo); }

  // ---- Desayuno ----
  // Quien aún no ha desayunado hoy; si no queda nadie, se prepara ya lo de mañana
  const hoy = S => S.h<11 && S.reservas.some(q => q.estado==='cuarto'&&q.dia<S.dia&&q.comio!==S.dia);
  const manana = S => { const h = hoy(S), d = h ? S.dia : S.dia+1; return S.reservas.filter(q => q.dia<d&&d<=q.dia+q.noches&&(!h||q.comio!==S.dia)).reduce((a,q) => a+q.pers,0); };
  // Huevos: una gallina que ha comido grano pone dos al día; sin grano, una de cada dos pone uno. Se gasta uno por persona en el desayuno y dos por bizcocho
  const pondran = S => S.gal.grano ? S.gal.n*2 : Math.ceil(S.gal.n/2), HORNO = [0,0,10,18];
  const prevision = S => { const p = manana(S); return {pan:p,cafe:p,tomate:Math.ceil(p*.5),fresa:Math.ceil(p*.5),...(S.gal.lv?{huevo:p}:{}),...(S.casa.cocina>1?{dulce:p}:{})}; };
  function sirve(S,q) { // el huésped se sirve: uno de cada por persona, y tomate o fresas
    let ok = 0; for (let i=0;i<q.pers;i++) { for (const k of ['pan','cafe']) if (S.buf[k]>0) { S.buf[k]--; ok++; } const f = (q.id+i)%2 ? ['tomate','fresa'] : ['fresa','tomate']; const k = f.find(k => S.buf[k]>0); if (k) { S.buf[k]--; ok++; if (S.casero) q.casero = 1; } for (const [k,v] of [['huevo',2],['dulce',3]]) if (S.buf[k]>0) { S.buf[k]--; q.rico = (q.rico||0)+v; } } // huevos y bizcocho se pagan aparte
    q.des = (q.des??0)+ok/(q.pers*3); q.desn = (q.desn||0)+1; return ok/(q.pers*3);
  }
  // ---- La cuenta y la reseña ----
  function cuenta(S,q) {
    const r = S.rooms[q.room], d = q.desn ? q.des/q.desn : 0; let e = encanto(r)+gusto(r,q.tipo)+((q.limpia??.8)-.6)*.9+(d-.45)*1.3+(q.casero?.15:0)+Math.min(.3,(q.rico||0)*.06/(q.pers*(q.desn||1)))+(q.pet?q.pet.e===2?.45:-.15:.1)-(q.espera||0)+((q.img??imagen(S))-.5)*.7+.3*estilo(S)-(q.mal?.4:0)+(Object.values(PRE).find(x => x.f===q.pf)?.e||0)+(q.pers>r.tam?-.9:q.pers===r.tam?.15:0); e = cl(Math.round(e*2)/2,1,5);
    let tip = Math.max(0,(e-3)*q.p*.14*q.noches); for (const p of Object.values(r.m)) if (esp(p).tip) tip *= 1+esp(p).tip; tip = Math.round(tip*(1+.2*S.casa.salon));
    const hab = precio(S,q,q.room)*q.noches, ex = (extra(r)+(r.tema===q.tipo?Math.round(q.p*.12*r.tl):0))*q.noches, rico = q.rico||0, w = q.critico ? 3 : 1; S.sum += e*w; S.n += w; if (S.n>40) { S.sum *= 40/S.n; S.n = 40; } cobra(S,hab+ex+tip+rico,'hues'); S.caja.n++; S.caja.e += e; r.sucia = 1; S.reservas.splice(S.reservas.indexOf(q),1);
    const nota = e>=4.5 ? ((q.img??0)>.85&&q.id%3===0?'Qué casa tan cuidada, da gusto llegar':q.pet&&q.pet.e===2?'Se desvivieron por ayudarnos':gusto(r,q.tipo)>.5?'La habitación parecía hecha para nosotros':'Volveremos seguro') : q.mal ? 'Hubo una avería y nadie la arregló' : q.pers>r.tam ? 'Dormimos muy apretados' : d<.6 ? 'El desayuno se quedó corto' : (q.limpia??1)<.6 ? 'La habitación podía estar más limpia' : encanto(r)<3.2 ? 'Correcto, pero le faltan muebles y comodidades' : (q.img??1)<.45 ? 'El jardín y la fachada piden un repaso' : (q.img??0)>.85 ? 'Qué casa tan cuidada, da gusto llegar' : 'Una estancia agradable';
    const o = {nom:q.nom,tipo:q.tipo,cara:q.cara,e,nota,total:hab+ex+tip+rico,hab,ex,tip,rico,critico:q.critico}; if (QUIEN[q.nom]) { o.cor = amigo(S,q.nom,e); if (o.cor===3) o.reg = regalo(S,q.nom); } S.res.unshift(o); S.res.length = Math.min(S.res.length,20); return o;
  }
  function peticion(S,q) { q.pet.e = 2; S.st.peticiones++; const v = ri(6,12); cobra(S,v,'hues'); let pista = 0; if (Math.random()<.35&&S.trastos.length<9) { S.trastos.push(trasto(S,null,1)); pista = 1; } return {v,pista}; }

  // ---- Paso del tiempo ----
  const NMAX = 12;
  function dia(S) { // las 7:00
    S.dia++; S.h -= 24; cielo(S); S.ayer = S.caja; S.caja = {hues:0,mueb:0,otro:0,gasto:0,n:0,e:0}; S.sueldos = 0; S.faltan = []; for (const k in S.equipo) { const s = PUESTO[k].s; if (S.equipo[k].hoy = S.din>=s?1:0) { paga(S,s); S.sueldos += s; } else S.faltan.push(k); }
    S.impPag = 0; if (S.imp) { S.impPag = Math.min(45,Math.floor(S.din)); paga(S,S.impPag); for (const q of S.reservas) if (q.estado==='cuarto') q.mal = 1; S.imp = null; } S.impH = S.dia>4&&listas(S)>1&&!S.impAyer&&Math.random()<.5 ? rand(9.6,18) : null; S.impAyer = S.impH?1:0;
    S.buff = S.durmio ? S.casa.dorm : 0; S.durmio = 0; const n = S.dia<4 ? 5 : [3,4,4][S.casa.taller]; crecen(S); S.horas = {d:S.dia,t:0,e:0}; S.vec = null; for (let i=0;i<n&&S.trastos.length<NMAX;i++) S.trastos.push(trasto(S)); if (S.gal.n) { S.gal.nido = Math.min(S.gal.n*4,S.gal.nido+pondran(S)); S.gal.grano = 0; } ofertas(S);
  }
  const RITMO = h => h<23 ? 16/290 : 8/70; // horas de juego por segundo: 6 minutos el día entero
  function crece(S,dh) { for (const p of S.huerto) if (p.k&&p.g<1) { if (p.agua>0) p.g = Math.min(1,p.g+dh*(fecha(S.dia).e===3?.6:1)/(p.k==='fresa'?28:38)); p.agua = Math.max(0,p.agua-dh/26); } }
  function paso(S,dt,ev) {
    const dh = dt*RITMO(S.h); S.h += dh; crece(S,dh); if (llueve(S)>.3) { for (const p of S.huerto) if (p.k) p.agua = 1; S.finca.fach = Math.max(0,S.finca.fach-dh*.04); if (S.cielo.av!==1) { S.cielo.av = 1; ev({k:'lluvia'}); } }
    if (S.h>=8&&!hoy(S)&&S.tiraDia!==S.dia) { S.tiraDia = S.dia; const g = S.casa.cocina>0; let n = 0, v = 0; if (S.dia>1&&S.bufDia!==S.dia+1) { for (const k in S.buf) { if (g&&k in S.despensa) { S.despensa[k] += S.buf[k]; v += S.buf[k]; } else if (k!=='cafe') n += S.buf[k]; S.buf[k] = 0; } if (n||v) ev({k:'tira',n,v}); } }
    // Algo se rompe, siempre de día y nunca más de una cosa a la vez
    if (S.impH&&S.h>=S.impH&&S.h<19) { S.impH = null; imprevisto(S); if (S.imp) ev({k:'imp'}); }
    // Durante el día llegan más trastos y algún vecino con un encargo: más los primeros días
    const H = S.horas, HT = S.dia<4 ? [12,15.5,18.5] : [15], HE = S.dia<4 ? [11,16] : [12]; if (S.h>=HT[H.t]&&S.h<21) { H.t++; let n = 0; while (n<(S.dia<4?3:2)&&S.trastos.length<NMAX) { S.trastos.push(trasto(S)); n++; } if (n) ev({k:'tanda',n}); }
    // Nunca te quedas sin nada con lo que ganar dinero: si se acaban los muebles viejos, aparecen dos más al rato
    if (S.rooms[0].fase>2&&!S.trastos.length&&!S.lleva.length&&!S.banco.length&&S.h<23.5) { H.sin ??= S.h+1.2; if (S.h>=H.sin) { H.sin = null; S.trastos.push(trasto(S),trasto(S)); ev({k:'tanda',n:2}); } } else H.sin = null;
    if (S.st.restaurados&&S.h>=HE[H.e]&&S.h<20) { H.e++; if (!S.vec&&S.banco.filter(b => b.enc).length<2) { encarga(S); ev({k:'vecino'}); } } if (S.vec&&S.h>=20.5) S.vec = null;
    if (S.h>=31) { dia(S); ev({k:'dia'}); }
  }
  function imprevisto(S,k) { const L = S.rooms.map((r,i) => i).filter(i => S.rooms[i].fase>=3), K = ['gotera','grifo','apagon','valla',...(S.gal.lv&&S.gal.n>2?['gallinas']:[])].filter(x => x!==S.impU); k ||= pick(K); S.impU = k; S.imp = {k,i:pick(L),L:k==='gallinas'?[0,1,2]:null}; }
  // Empleados: se contratan desde el despacho y cobran cada mañana
  const PUESTO = {limpieza:{n:'Limpieza',q:'Rosario',c:6,s:32,t:'Hace las habitaciones cuando se quedan vacías',col:'#7fb6d6'},recepcion:{n:'Recepción',q:'Manuel',c:12,s:30,t:'Recibe a los huéspedes y les da la llave de su reserva',col:'#c9573f'},jardin:{n:'Jardín',q:'Eusebio',c:21,s:26,t:'Desbroza, barre las hojas, lava la fachada y riega el huerto',col:'#5a9d4a'},cocina:{n:'Cocina',q:'Pilar',c:10,s:28,t:'Llena el bufet cada tarde con lo tuyo y compra lo que falte. Hornea si hay huevos',col:'#fffaf0'}}, PLAZAS = [0,1,2,4];
  // Pone en el bufet lo que falte, primero lo tuyo. Devuelve si está completo
  function rellena(S) { const pr = prevision(S); let ok = true; S.bufDia = hoy(S)?S.dia:S.dia+1; for (const k in pr) while (S.buf[k]<pr[k]) { if (S.despensa[k]>0) { S.despensa[k]--; S.casero = 1; } else if (k==='dulce') break; else if (!paga(S,COMIDA[k].p)) { ok = false; break; } S.buf[k]++; } return ok; }
  function duerme(S) { if (S.equipo.cocina?.hoy) rellena(S); if (S.equipo.limpieza?.hoy) for (const r of S.rooms) if (r.sucia) { r.sucia = 0; r.limpia = .8; } const dh = 31-S.h; crece(S,dh); S.durmio = 1; S.st.durmio++; S.h = 31; dia(S); }
  const MADURA = p => p.k&&p.g>=1;

  // ---- Misiones: por id y en orden ----
  const VIEJAS = 'tablones papel pinta recibe trastos restaura coloca planta bufet duerme limpia reserva obra2 dorm cinco obra3 taller pet fama lujo suite'.split(' ');
  const M = [
    ['tablones','Quita los tablones de la habitación',S => S.rooms[0].fase>0,5,'r0'],
    ['papel','Arranca el papel viejo',S => S.rooms[0].fase>1,5,'r0'],
    ['pinta','Píntala del color que quieras',S => S.rooms[0].fase>2,10,'r0'],
    ['recibe','Recibe a tu primer huésped',S => S.st.huespedes>0,10,'desk'],
    ['trastos','Coge muebles viejos del trastero',S => S.lleva.length||S.banco.length||S.st.restaurados,5,'trastos'],
    ['restaura','Restaura un mueble en tu taller',S => S.st.restaurados>0,10,'banco'],
    ['coloca','Vende un mueble o ponlo en la habitación',S => S.st.vendidos+S.st.colocados>0,10,'banco'],
    ['maleza','Desbroza un rincón del jardín',S => S.st.maleza>0,10,'mal'],
    ['planta','Planta algo en el huerto',S => S.huerto.some(p => p.k),5,'huerto'],
    ['bufet','Prepara el bufet para mañana',S => S.st.bufet>0,10,'bufet'],
    ['duerme','Duerme en tu cama cuando sea de noche',S => S.st.durmio>0,10,'cama'],
    ['limpia','Haz la habitación cuando se vaya el huésped',S => S.st.limpiezas>0,15,'r0'],
    ['encargo','Restaura el encargo de un vecino',S => S.st.encargos>0,20,'vecino'],
    ['reserva','Acepta una reserva en el ordenador',S => S.st.huespedes>1||S.reservas.length>0,10,'desk'],
    ['bonita','Sube la imagen de la casa al 70 %',S => imagen(S)>=.7,40,'mal'],
    ['est1','Consigue la primera estrella de la casa',S => S.cat>0,60,'fama'],
    ['obra2','Abre la segunda habitación',S => S.rooms[1].fase>2,30,'r1'],
    ['dorm','Mejora tu dormitorio',S => S.casa.dorm>0,20,'cama'],
    ['cinco','Pon 3 muebles en una habitación',S => S.rooms.some(r => Object.keys(r.m).length>2),30,'banco'],
    ['obra3','Abre la tercera habitación',S => S.rooms[2].fase>2,50,'r2'],
    ['taller','Mejora tu taller',S => S.casa.taller>0,40,'banco'],
    ['pet','Cumple 3 peticiones de huéspedes',S => S.st.peticiones>2,40,null],
    ['fama','Llega a 4,3 estrellas',S => rep(S)>=4.3,60,null],
    ['lujo','Pon colchón y baño al máximo en una habitación',S => S.rooms.some(r => r.colchon>1&&r.bano>1),80,'r0'],
    ['suite','Haz tu dormitorio más acogedor',S => S.casa.dorm>1,60,'cama'],
    ['escalera','Arregla la escalera',S => S.alto>1,60,'esc'],
    ['deco','Compra dos cosas de decoración',S => Object.keys(S.deco).length>1,60,'desk'],
    ['obra4','Abre la habitación 4, arriba',S => S.rooms[3].fase>2,80,'r3'],
    ['tema','Dedica una habitación a un tipo de huésped',S => S.rooms.some(r => r.tl>0),50,null],
    ['gal','Arregla el gallinero del jardín',S => S.gal.lv>0,40,'gal'],
    ['huevos','Recoge 5 huevos',S => S.st.huevos>4,40,'gal'],
    ['est2','Consigue la segunda estrella',S => S.cat>1,150,'fama'],
    ['ala','Amplía tu casa',S => S.casa.ala>0,60,'ala'],
    ['cocina','Prepara la cocina de tu casa',S => S.casa.cocina>0,50,'cocina'],
    ['amigo','Consigue 3 corazones con un huésped',S => Object.values(S.album).some(a => a.c>2),80,null],
    ['obra5','Abre la habitación 5',S => S.rooms[4].fase>2,100,'r4'],
    ['bizcocho','Hornea un bizcocho',S => S.st.bizcocho>0,80,'cocina'],
    ['desp','Arregla tu despacho',S => S.casa.desp>0,60,'desp'],
    ['equipo','Contrata a alguien desde tu despacho',S => Object.keys(S.equipo).length>0,80,'desp'],
    ['averia','Arregla dos imprevistos',S => (S.st.arreglos||0)>1,80,null],
    ['fach','Pinta la fachada a tu gusto',S => S.casa.fach.lv>0,60,'fach'],
    ['salon','Arregla el salón de tu casa',S => S.casa.salon>0,60,'salon'],
    ['obra6','Abre la habitación 6',S => S.rooms[5].fase>2,150,'r5'],
    ['tema3','Lleva una habitación dedicada al máximo',S => S.rooms.some(r => r.tl>2),150,null],
    ['colec','Reúne 3 muebles de una colección en una habitación',S => S.rooms.some(r => coleccion(r)),150,null],
    ['est3','Consigue la tercera estrella',S => S.cat>2,400,'fama'],
    ['album','Conoce a 20 huéspedes distintos',S => Object.keys(S.album).length>19,200,null],
  ];
  // Tres misiones a la vez; las de aprender van de una en una, y otras esperan a la que las abre
  const TRAS = {deco:'obra2',equipo:'desp',averia:'obra3',est1:'obra2',obra3:'obra2',cinco:'obra2',taller:'obra2',lujo:'obra2',gal:'obra2',suite:'dorm',escalera:'obra3',tema:'obra3',fach:'obra3',obra4:'escalera',est2:'est1',ala:'escalera',obra5:'ala',cocina:'ala',desp:'ala',salon:'ala',bizcocho:'cocina',huevos:'gal',obra6:'salon',tema3:'tema',est3:'est2'};
  const misiones = S => { const L = []; for (let i=0;i<M.length&&L.length<3;i++) { const m = M[i]; if (S.hechas[m[0]]||TRAS[m[0]]&&!S.hechas[TRAS[m[0]]]) continue; L.push(m); if (i<7) break; } return L; }, sigue = S => { const L = misiones(S); return L.find(m => m[0]===S.sigue)||L[0]; };
  // Categoría de la casa: de 0 a 3 estrellas, con mejoras y buena fama
  const abiertas = S => S.rooms.filter(r => r.fase>=3), CAT = [
    [['Dos habitaciones abiertas',S => [listas(S),2]],['Media de 3,8 en las reseñas',S => [rep(S),3.8]],['Cinco huéspedes recibidos',S => [S.st.huespedes,5]],['Imagen de la casa al 60 %',S => [Math.round(imagen(S)*100),60]]],
    [['Cuatro habitaciones abiertas',S => [listas(S),4]],['Media de 4,3 en las reseñas',S => [rep(S),4.3]],['Veinte huéspedes recibidos',S => [S.st.huespedes,20]],['Ducha o bañera en cuatro habitaciones',S => [abiertas(S).filter(r => r.bano).length,4]],['Fachada pintada',S => [S.casa.fach.lv,1]],['Cuatro cosas de decoración',S => [Object.keys(S.deco).length,4]]],
    [['Seis habitaciones abiertas',S => [listas(S),6]],['Media de 4,6 en las reseñas',S => [rep(S),4.6]],['Cincuenta huéspedes recibidos',S => [S.st.huespedes,50]],['Colchón de plumas y bañera en cuatro habitaciones',S => [abiertas(S).filter(r => r.bano>1&&r.colchon>1).length,4]],['Fachada con flores y farolillos',S => [S.casa.fach.lv,2]],['Diez cosas de decoración',S => [Object.keys(S.deco).length,10]],['Una habitación dedicada al máximo',S => [abiertas(S).some(r => r.tl>2)?1:0,1]]],
  ], pideCat = S => (CAT[S.cat]||[]).map(([t,f]) => { const [v,n] = f(S); return {t,v,n,ok:v>=n-1e-9}; }), subeCat = S => { const L = pideCat(S); if (!L.length||L.some(x => !x.ok)) return false; S.cat++; return true; };
  return {cielo,llueve,niebla,rellena,PRE,precio,estilo,fecha,demanda,PUESTO,PLAZAS,imprevisto,SUMA,misiones,sigue,CAT,pideCat,subeCat,reparte,mueve,puede,tarde,cabeEn,TAM,coste,amuebla,reforma,mayor,imagen,hallazgos,desbroza,acepta2,compara,MURO,TEJA,POSTIGO,TEMA,PTEMA,VISTA,COLEC,GENTE,QUIEN,HITOS,ESCALERA,ALA,FACH,COCINA,DESP,SALON,GAL,COCINAN,DESPN,SALONN,FACHN,PIDE,esp,coleccion,faltaTema,hito,regalo,MUEBLE,HUECO,TIPO,COLOR,FIN,COMIDA,OBRA,COLCHON,BANO,DORM,TALLER,HUERTO,DORMN,TALLERN,M,nueva,completa,listas,rep,trasto,nombre,valor,restaurado,vende,coloca,quita,cobra,paga,extra,gusto,encanto,ocupa,cabe,oferta,ofertas,acepta,libre,aloja,manana,hoy,prevision,sirve,pondran,HORNO,cuenta,peticion,paso,duerme,MADURA,pick,ri,cl,rand};
})();
