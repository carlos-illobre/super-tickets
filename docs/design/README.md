# Diseño

La maqueta navegable de todas las pantallas, en el celular (etapa 2 de la
[constitución](../project/constitution.md)). La hace el diseñador y la aprueba Carlos. Una vez
aprobada, manda en cómo se ve y cómo se usa la aplicación; lo que tiene que pasar lo dicen los
[capítulos](../chapters/README.md).

## Qué es y cómo abrirla

**Carlos aprobó la maqueta 2:** es la que manda. La 1 queda solo como referencia.

Hay dos maquetas, para comparar. [`mockups/index.html`](mockups/index.html) deja elegir cuál
abrir:

| Maqueta | Archivo | Qué cambia |
|---|---|---|
| **Versión 1 · verde** | [`mockups/v1/index.html`](mockups/v1/index.html) | La primera: papel de ticket y tinta, acento verde, la letra del sistema |
| **Versión 2 · paleta de Cocinadas** | [`mockups/v2/index.html`](mockups/v2/index.html) | Naranja y letra redondeada, el tema con el selector nocturno, logos de comercios y nueve mejoras (ver [«La maqueta 2»](#la-maqueta-2)) |

Cada una es un solo archivo, con todo adentro: no pide nada a internet. Se abre con doble clic en
cualquier navegador, o en el celular. Lo que sigue vale para las dos, salvo donde dice otra cosa.

«Maqueta 1» y «maqueta 2» son dos propuestas de diseño. No hay que confundirlas con la «versión 1» y
la «versión 2» de la aplicación (la llave de la lista y la marca «V2»), que son las de los capítulos.

- **En el celular** ocupa toda la pantalla, como la aplicación. La franja oscura de arriba
  («Maqueta · Pantallas») no es parte de la aplicación: abre la lista de pantallas y estados.
- **En la computadora** la aplicación se ve dentro de un marco de celular, con la lista de todas las
  pantallas y estados al costado, y tres llaves: tema (el del sistema, claro u oscuro), con o sin
  conexión, y versión 1 o 2.
- **Se usa como la aplicación:** el menú de abajo, tocar una compra, un producto o un mes. El flujo
  de cargar un ticket se recorre entero: «Cargar ticket», la cámara (simulada, con las fotos del
  ticket de prueba), «Sacar otra parte», «Leer», «Leyendo…» con su avance y el aviso «Guardada: …»
  con «Ver». Si se carga otra vez, aparece como repetido.
- **Cada pantalla de la lista tiene su dirección** (`v2/index.html#compra`), para pasarla en un
  mensaje.
- **Los datos son de ejemplo:** el ticket de Diarco Barrio de
  [`tests/receipts`](../../tests/receipts/README.md) y doce meses de compras inventadas (Coto,
  Carrefour, Día, un autoservicio y una verdulería; en la maqueta 2, también Disco), con «hoy» fijo en el 08/12/2026. Los gastos, la
  evolución de los precios y la inflación personal se calculan de esas compras con las reglas de los
  capítulos 06 y 07, así que corregir o borrar una compra en la maqueta cambia los números. Nada se
  guarda: al recargar, vuelve a empezar.

## El lenguaje visual de la maqueta 1

La idea: **papel de ticket y tinta**, con un solo color de acento. Los importes son lo más grande de
cada pantalla.

| Papel | Claro | Oscuro | Para qué |
|---|---|---|---|
| Fondo | `#F4F1EA` | `#111513` | El papel de atrás |
| Superficie | `#FFFDF8` | `#1A201D` | Tarjetas, listas, hojas |
| Superficie 2 | `#EAE5D9` | `#262E2A` | Lo apretado, lo apagado, el fondo de una barra |
| Línea | `#DBD5C7` | `#313A35` | Bordes y separadores |
| Tinta | `#1B2420` | `#ECEFEA` | Texto e importes |
| Tinta 2 | `#525C56` | `#AEB8B1` | Texto secundario |
| Acento (albahaca) | `#17694A` | `#62D2A2` | La acción principal, lo elegido, los gráficos |
| Acento suave | `#D9EDE2` | `#1B3B2E` | El destino actual del menú, «Cierra» |
| Marcado (ámbar) | `#7A4300` sobre `#FFEDCC` | `#FFC76E` sobre `#3A2A0F` | Lo que hay que mirar: no cierra, un dato marcado, «según el QR» |
| Peligro | `#A8231C` | `#FF8F85` | Errores y lo que no se recupera |

- **Subir o bajar un precio no lleva color:** el porcentaje va en tinta, con su signo. El rojo queda
  para los errores y el ámbar para lo marcado.
- **Letra:** la del sistema (`system-ui`), sin pedir fuentes. Los números, con cifras de ancho fijo
  para que encolumnen. La descripción tal como viene en el ticket va en letra de máquina
  (`ui-monospace`), para distinguirla del nombre limpio del producto.
- **Tamaños:** texto 16 px, secundario 13 px, títulos de pantalla 28 px (19 px con «volver»), el gasto
  del mes 38 px. Todo lo que se toca mide 44 px o más.
- **Forma:** tarjetas con esquinas de 16 px y sombra apenas; botones de 48 px de alto con esquinas de
  14 px; el total de una compra cierra con el borde dentado de un ticket.
- **Componentes:** menú de abajo con cinco destinos; lista de renglones; ficha de datos que se corrigen
  tocándolos (cada uno con su lápiz); hoja que sube desde abajo para corregir un dato, elegir o
  confirmar; aviso oscuro arriba del menú con su acción («Ver», «Deshacer») y una línea que marca el
  tiempo que le queda; franja «Sin conexión»; esqueleto gris mientras carga; estado vacío con dibujo,
  una frase y «Cargar ticket».
- **Una mano:** la acción principal de cada pantalla queda fija abajo, arriba del menú («Guardar»,
  «Ver ticket», «Bajar planilla», «Leer»); lo que no se recupera («Borrar compra») queda al final,
  lejos del pulgar, y se confirma en una hoja con los botones abajo.
- **Gráficos:** barras de los últimos 12 meses (el mes en curso, rayado) y línea del precio de un
  producto, con un punto por mes en que se compró. Tocar una barra o un punto lo elige y muestra su
  número; debajo, la misma información en lista.
- **Movimiento:** corto (0,2 a 0,3 s): entrar a una pantalla la desliza desde la derecha y volver,
  desde la izquierda; cambiar de destino en el menú, un fundido; las hojas y los avisos suben. Con
  «reducir movimiento» en el sistema, no hay animaciones.

## Las pantallas

El «id» es el de la lista de la maqueta (`v1/index.html#id`, `v2/index.html#id`). «V2» marca lo de la
versión 2 de la aplicación; «M2», lo que solo está en la maqueta 2.

| Capítulo · pantalla de `screens.md` | En la maqueta (id) |
|---|---|
| 00 · 1. Inicio | `inicio`, `inicio-sin-tickets`, `inicio-en-curso`, `inicio-vacio`, `inicio-cargando`, `inicio-sin-conexion` |
| 00 · Avisos (R3.5; 03 · R2.3, R2.6) | `aviso-guardada`, `aviso-varios`, `compra-deshacer`, `quitar-celular` |
| 00 · 2. Más | `mas`, `mas-v2` (V2) |
| 01 · 1. Entrar | `entrar-huella`, `entrar`, `entrar-google`, `entrar-otra-cuenta`, `entrar-sin-conexion` |
| 01 · 2. ¿Usar la huella en este celular? | `ofrecer-huella` |
| 02 · (sin pantallas propias) | El avance y los errores de lectura, en `inicio-en-curso` y `leyendo`; lo marcado, en `revisar…`; el costo, en `lecturas` |
| 03 · 1. La cámara | `camara`, `camara-foto`, `camara-parte-2`, `camara-sin-permiso`, `camara-partes` (M2), `camara-v2` (V2) |
| 03 · 2. Los tickets en curso | `inicio-en-curso`, `leyendo` |
| 03 · 3. Revisar un ticket | `revisar`, `revisar-renglon`, `revisar-qr`, `revisar-fecha`, `revisar-a-mano`, `revisar-falta`, `revisar-sin-cuit`, `revisar-comercio`, `ver-foto`, `descartar` |
| 03 · 4. Ticket repetido | `repetido`, `repetido-revision` (M2) |
| 04 · 1. Compras | `compras`, `compras-noviembre`, `compras-mes-vacio`, `compras-vacio`, `compras-cargando`, `compras-sin-conexion`, `compras-error` |
| 04 · 2. El detalle de una compra | `compra`, `compra-no-cierra`, `compra-corregir`, `compra-deshacer`, `compra-sin-conexion`, `ver-ticket`, `borrar-compra` |
| 05 · 1. Comercios | `comercios`, `comercios-vacio` |
| 05 · 2. Un comercio | `comercio`, `comercio-sin-sucursal`, `comercio-sin-cuit`, `comercio-renombrar`, `sucursal`, `unir-sucursal` |
| 06 · 1. Productos | `productos`, `productos-buscar`, `productos-sin-resultados`, `productos-vacio` |
| 06 · 2. El detalle de un producto | `producto`, `producto-sin-codigo`, `producto-renombrar`, `unir-producto`, `unir-producto-confirmar` |
| 07 · 1. Gastos | `gastos`, `gastos-vacio`, `gastos-un-mes` |
| 07 · 2. De dónde sale la inflación | `inflacion`, `inflacion-12-meses` |
| 08 · 1. Configuración | `configuracion`, `configuracion-v2` (V2), `tolerancia`, `tolerancia-error`, `quitar-celular` |
| 08 · 2. Lo que cuesta leer tickets | `lecturas`, `lecturas-vacio` |
| 09 · 1. Exportar | `exportar`, `exportar-armando`, `exportar-listo`, `exportar-vacio` |
| 10 · 1. Comparar lectores (V2) | `comparar`, `comparar-ticket`, `comparar-vacio` |

«Sin conexión» se puede ver en cualquier pantalla con la llave «Conexión» de la lista: aparece la
franja y se apaga todo lo que cambia datos.

## Decisiones del diseñador (las dos maquetas)

Lo que se eligió donde las reglas no decían. Valen para las dos maquetas, salvo las que la maqueta 2
cambia (4, 6, 8, 14 y 17; ver [«La maqueta 2»](#la-maqueta-2)). Si Carlos aprueba la maqueta, quedan aprobadas; las que
son más que aspecto conviene pasarlas a su capítulo.

1. **«Cargar ticket» va arriba en Inicio,** como pide 00 · R2.1, aunque lo demás ponga la acción
   principal abajo. Inicio es corta y el botón mide 76 px de alto: se llega con el pulgar.
2. **Revisar un ticket y el detalle de una compra son la misma pantalla,** con los mismos datos en el
   mismo orden. La revisión agrega arriba la línea de por qué está ahí y abajo «Descartar» y
   «Guardar»; el detalle, «Ver ticket» y «Borrar compra».
3. **Un dato se corrige en una hoja que sube desde abajo,** con «Listo». Un renglón se corrige
   entero en una sola hoja (descripción, código, cantidad, precio, importe y descuentos), con «Quitar»
   al final. Tocar el nombre del producto de un ítem va a su ficha; tocar el resto del ítem lo corrige.
4. **La línea de arriba de la revisión** dice «Cierra» en verde solo cuando no queda nada marcado.
   Si cierra pero hay algo para mirar (el QR corrigió la fecha, la fecha es dudosa, falta el
   comercio), sigue en ámbar con ese motivo y «Las cuentas cierran».
5. **Los textos de la fecha dudosa:** «La fecha es de hace más de un año» y «La fecha es futura»,
   con la marca en la fecha. Hay que ajustarlos al texto que fije el capítulo 03.
6. **En el ticket repetido** se aclara, debajo de la compra anterior, que al reemplazar la anterior se
   borra recién cuando la nueva queda guardada.
7. **Entrar: el pedido de la huella** se muestra como la hoja del sistema del celular. Sin conexión,
   los dos botones quedan apagados con «Hace falta conexión para entrar».
8. **La cámara:** después de la foto, «Leer» es el botón grande de abajo; arriba de él, «Volver a
   sacar» y «Sacar otra parte»; «Cancelar», como texto. Desde la segunda parte se ven en miniatura las
   fotos anteriores. La guía son cuatro esquinas y la frase «Que el ticket entre derecho en el marco».
9. **El zoom de «Ver foto» y «Ver ticket»** tiene, además del gesto de pellizcar, dos botones
   (acercar y alejar), que se pueden usar con una mano.
10. **Los 12 meses de Gastos son barras angostas:** tocar una la elige y muestra abajo su mes, su
    gasto y cuántas compras tiene, en un renglón grande que abre las compras. Así cada barra no
    necesita medir 44 px. «Ver los meses en lista» muestra lo mismo como lista.
11. **La evolución del precio** muestra arriba el mes elegido (el último, al entrar) y su cambio
    contra el mes anterior en que se compró; «Ver el precio de cada mes» abre la lista.
12. **Los porcentajes no llevan color** (ver «El lenguaje visual»).
13. **Compras muestra también la hora** de cada compra, al lado de la fecha, para distinguir dos del
    mismo día en el mismo comercio.
14. **En un comercio, tocar una sucursal** abre una hoja con «Cambiar nombre» y «Unir con otra
    sucursal».
15. **«Unir con otro» (productos) es una pantalla aparte,** con su buscador; la confirmación dice qué
    nombre queda.
16. **La dirección para los tickets por mail** va en letra de máquina, con «Copiar» debajo, a lo
    ancho; al copiar, un aviso corto «Dirección copiada». La de la maqueta es inventada.
17. **Exportar:** al terminar, la pantalla dice «Planilla bajada» y el nombre del archivo.
18. **Comparar lectores:** una tabla con una columna por lector; en el detalle de un ticket, un
    renglón por dato, con ✓ si acertó, el valor en rojo si se equivocó y «vacío» en ámbar si avisó
    que no pudo.
19. **Lo de la versión 2** lleva la etiqueta «VERSIÓN 2» en la propia pantalla (Más, Configuración,
    la cámara y Comparar lectores) mientras exista la versión 1.
20. **El aviso «Guardada»** muestra una línea que se achica durante sus 8 segundos; «Deshacer»,
    durante sus 5.
21. **Un ticket en curso que no se pudo leer** muestra sus opciones como botones en el mismo renglón
    de Inicio, sin abrir otra pantalla.
22. **Estados vacíos:** un dibujo de un ticket con una cámara, la frase de la regla y «Cargar
    ticket». En Inicio, la frase «Sacale una foto a tu primer ticket» va en la tarjeta que después
    ocupa el gasto del mes.

## La maqueta 2

Las mismas pantallas y la misma navegación que la maqueta 1, con otro lenguaje visual y los cambios
que pidió Carlos al verla.

### El lenguaje visual

La familia de [Cocinadas](https://github.com/carlos-illobre/cocinadas): fondo casi blanco, tarjetas
blancas, **naranja** de marca y letra redondeada.

| Papel | Claro | Oscuro | Para qué |
|---|---|---|---|
| Fondo | `#FAFAF7` | `#0D0D0D` | Lo de atrás |
| Superficie | `#FFFFFF` | `#1C1C1E` | Tarjetas, listas, hojas |
| Superficie 2 | `#F2F2F0` | `#2C2C2E` | Lo apretado, lo apagado |
| Línea | `#EBEBEA` (fuerte `#C4C4C2`) | `#2F2F31` (fuerte `#545458`) | Bordes y separadores |
| Tinta | `#1C1C1E` | `#FAFAF7` | Texto e importes |
| Tinta 2 · Tinta 3 | `#5C5C5E` · `#6C6C70` | `#AEAEB2` · `#A1A1A6` | Texto secundario y rótulos |
| Naranja de marca | `#FF6B35` → `#FF8C61` | igual | El botón principal (degradé), el logo, lo elegido |
| Texto sobre el naranja | `#1C1C1E` | `#1C1C1E` | La letra de los botones principales |
| Naranja para texto | `#C2410C` | `#FF8C61` | Enlaces, el destino actual del menú, la línea de los gráficos |
| Naranja suave | `#FFEDE7` | `#402922` | El fondo de lo elegido |
| Barras | `#FF8C61`, elegida `#D1440F` | `#A3401C`, elegida `#FF8C61` | Los 12 meses de Gastos |
| Bien (verde) | `#047857` sobre `#E1FAF4`, borde `#06D6A0` | `#06D6A0` sobre `#19322E`, borde `#0B7F62` | «Cierra», los pasos cumplidos |
| Marcado (ámbar) | `#855600` sobre `#FFF4D6`, borde `#F5B731` | `#F5B731` sobre `#3A3221`, borde `#8A6A1F` | No cierra, un dato marcado, repetido |
| Peligro | texto `#C4281C` sobre `#FFEBEA`; botón `#D92D20` con letra blanca | texto `#FF7A72` sobre `#402121`; botón `#FF6961` con letra `#1C1C1E` | Errores y lo que no se recupera |
| Azul | `#4F8FE8` | `#4F8FE8` | El ícono de «Leyendo…» |

- **El blanco sobre el naranja de marca no se lee** (contraste 2,8). Por eso los botones naranjas
  llevan la letra oscura (6 a 7,4) y, donde el naranja es texto, se usa uno más oscuro en claro y uno
  más claro en oscuro. Todos los textos cumplen AA.
- **Letra:** redondeada, sin pedir fuentes: Nunito si está instalada y, si no, la redondeada del
  sistema (`ui-rounded`). **Los números,** en letra de máquina (Space Mono si está; si no,
  `ui-monospace`), para que encolumnen.
- **Lo demás** (tamaños, formas, componentes, una mano, gráficos, movimiento) es igual a la maqueta 1.

### El tema claro u oscuro

Lo cambia el componente [`<selector-nocturno>`](https://github.com/carlos-illobre/selector-nocturno) de
Carlos, copiado tal cual dentro del archivo (con su versión y su licencia, 0BSD, en un comentario).

- **La primera vez** se usa el tema del celular. Desde que se toca el selector, queda el elegido,
  guardado en el navegador.
- **Dónde está:** arriba a la derecha en Inicio, en Configuración (sección «Tema») y en la pantalla de
  entrar. En la computadora, la llave «Tema» de la lista de pantallas hace lo mismo y los dos se
  mueven juntos.

### Los comercios, con logo o inicial

En Compras y en Comercios, cada comercio lleva un círculo de 40 px. **Carrefour, Disco y Diarco** van
con su logo, sobre blanco en los dos temas; los demás, con un color propio y su inicial. Los originales
y de dónde salieron están en [`mockups/logos`](mockups/logos/README.md).

### Lo que cambia en las pantallas

1. **La cámara, con varias fotos** (`camara-partes`): después de «Sacar otra parte» se ve la lista de
   partes, cada una con su miniatura, «Repetir» y «Borrar»; debajo, «Agregar otra parte» y el botón
   «Leer ticket · N fotos».
2. **«Leyendo…»** (`leyendo`) muestra tres pasos que se van tildando («Comercio y fecha», «Productos y
   descuentos», «Comprobar el total»), sin porcentaje, y sigue diciendo que se pueden cargar otros.
3. **Revisar un ticket** (`revisar…`) empieza con la cuenta completa: Productos, Descuentos, Calculado,
   Total leído y la diferencia. Debajo, un botón por cada cosa para mirar («1 dato dudoso», «Fecha a
   verificar», «Falta la sucursal»), que lleva hasta ese dato y lo resalta.
4. **Ticket repetido** (`repetido`, `repetido-revision`) pone lado a lado la compra guardada y el
   ticket nuevo (comercio, sucursal, fecha, comprobante y total) antes de «Reemplazar» o «Descartar el
   nuevo».
5. **El aviso «Guardada»** (`aviso-guardada`) agrega «Las cuentas cierran».
6. **Sin conexión** (`inicio-sin-conexion`), la franja dice «Última actualización: hoy 10:45».
7. **Unir sucursales** (`unir-sucursal`) hace elegir el nombre que queda y dice «Las N compras quedan
   en una sola sucursal. No se pierde ninguna compra».
8. **Exportar** (`exportar`) dice qué trae cada hoja y cuánto se baja (compras e ítems).
9. **Inicio vacío** (`inicio-vacio`) agrega «También podés reenviar un ticket por mail», con «Ver
   cómo», que lleva a Configuración.

### Decisiones del diseñador en la maqueta 2

1. **Botones naranjas con letra oscura,** por el contraste (ver arriba).
2. **El selector reemplaza a la fecha** que la maqueta 1 mostraba arriba en Inicio. Mide 110 × 44 px.
3. **En la cuenta de la revisión,** el título dice «Cierra» o «No cierra por $ X» y toma el color
   (verde o ámbar); reemplaza a la línea de motivos de la maqueta 1.
4. **Los tres pasos de «Leyendo…»** avanzan por tiempo en la maqueta. En la aplicación tienen que
   seguir el avance real del lector (02), o quedar como un solo «Leyendo…» si el lector no lo informa.
5. **En el repetido,** lo que el ticket nuevo todavía no tiene leído dice «todavía sin leer»; lo que
   difiere de la compra guardada va en ámbar.
6. **Al borrar una parte** de la lista, las siguientes se renumeran. Si se borran todas, vuelve la
   cámara.
7. **«Última actualización»** es la hora en que la aplicación trajo datos por última vez; hay que
   sumarla a la regla de «Sin conexión» (00).
8. **Los logos van sobre un círculo blanco** también en el tema oscuro, para que no cambien de color.
9. **El color de la inicial** de un comercio sale de una lista fija de ocho colores, según el
   comercio, y no cambia entre pantallas.

## Qué no hacen las maquetas

No lee tickets de verdad, no usa la cámara ni la huella, no baja ninguna planilla y no guarda nada.
Corregir el código o la descripción de un ítem no lo vuelve a unir con su producto (04 · R4.3), y la
huella y Google se dan por buenos al tocarlos.
