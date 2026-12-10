# Diseño

La maqueta navegable de todas las pantallas, en el celular (etapa 2 de la
[constitución](../project/constitution.md)). La hace el diseñador y la aprueba Carlos. Una vez
aprobada, manda en cómo se ve y cómo se usa la aplicación; lo que tiene que pasar lo dicen los
[capítulos](../chapters/README.md).

## Qué es y cómo abrirla

**Carlos aprobó la maqueta 3:** es la que manda. Tiene las mismas pantallas, textos y flujos que la
2, con el estilo de PancakeSwap (ver [«La maqueta 3»](#la-maqueta-3)). La 1 y la 2 quedan solo como
referencia.

Hay tres maquetas, para comparar. [`mockups/index.html`](mockups/index.html) deja elegir cuál
abrir:

| Maqueta | Archivo | Qué cambia |
|---|---|---|
| **Versión 1 · verde** | [`mockups/v1/index.html`](mockups/v1/index.html) | La primera: papel de ticket y tinta, acento verde, la letra del sistema |
| **Versión 2 · paleta de Cocinadas** | [`mockups/v2/index.html`](mockups/v2/index.html) | Naranja y letra redondeada, el tema con el selector nocturno, logos de comercios y nueve mejoras (ver [«La maqueta 2»](#la-maqueta-2)) |
| **Versión 3 · estilo PancakeSwap** | [`mockups/v3/index.html`](mockups/v3/index.html) | Lo mismo que la 2, con letra Kanit, cian y violeta, tarjetas grandes y botones como teclas (ver [«La maqueta 3»](#la-maqueta-3)) |

Cada una es un solo archivo, con todo adentro: no pide nada a internet. Se abre con doble clic en
cualquier navegador, o en el celular. Lo que sigue vale para las tres, salvo donde dice otra cosa.

«Maqueta 1», «maqueta 2» y «maqueta 3» son propuestas de diseño. No hay que confundirlas con la «versión 1» y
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

El «id» es el de la lista de la maqueta (`v1/index.html#id`, `v2/index.html#id`, `v3/index.html#id`).
«V2» marca lo de la versión 2 de la aplicación; «M2», lo que solo está en las maquetas 2 y 3.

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
| 08 · 1. Configuración: Servicios (R7) | `servicios`, `servicios-app`, `servicios-faltan-datos`, `servicios-sin-clave-maestra` |
| 08 · 3. Cambiar un servicio | `servicio-ia`, `servicio-ia-probando`, `servicio-ia-anda`, `servicio-ia-no-anda`, `servicio-ia-guardada`, `servicio-mail`, `servicio-mail-anda`, `servicio-mail-no-anda`, `servicio-mail-otra-casilla`, `servicio-mail-error`, `servicio-huella`, `servicio-google`, `servicio-cancelado`, `servicio-guardado` |
| 09 · 1. Exportar | `exportar`, `exportar-armando`, `exportar-listo`, `exportar-vacio` |
| 10 · 1. Comparar lectores (V2) | `comparar`, `comparar-ticket`, `comparar-vacio` |

«Sin conexión» se puede ver en cualquier pantalla con la llave «Conexión» de la lista: aparece la
franja y se apaga todo lo que cambia datos.

## Decisiones del diseñador (todas las maquetas)

Lo que se eligió donde las reglas no decían. Valen para las tres maquetas, salvo las que la maqueta 2
cambia (4, 6, 8, 14 y 17; ver [«La maqueta 2»](#la-maqueta-2)), que la 3 mantiene como la 2. Si Carlos aprueba la maqueta, quedan aprobadas; las que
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
con su logo, sobre blanco en los dos temas; los demás, con un color propio y su inicial. En el detalle
de la compra, en el aviso «Guardada…» y en el repetido, el mismo círculo va chico (22 px), al lado del
nombre del comercio. Los originales y de dónde salieron están en [`mockups/logos`](mockups/logos/README.md).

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

## La maqueta 3

Las mismas pantallas, textos, flujos y cambios que la maqueta 2, con el estilo gráfico de
[PancakeSwap](https://pancake.xyz/liquidity/pools?chain=bsc). Se toma el estilo, no la marca: no hay
conejo, logo, ilustraciones, dibujos ni nombres de PancakeSwap. El ícono de Super Tickets, los logos de
Carrefour, Disco y Diarco, las iniciales de los demás comercios y el `<selector-nocturno>` son los de
la maqueta 2.

### El lenguaje visual

Fondo blanco o gris violáceo, tinta violeta muy oscura, **cian** para la acción y **violeta** para lo
elegido, letra **Kanit**, tarjetas de esquinas grandes y botones que parecen teclas.

- **Letra:** Kanit en todo, también en los números, como en PancakeSwap. Solo la descripción tal como
  viene en el ticket sigue en letra de máquina (`ui-monospace`), para distinguirla del nombre limpio.
- **Botones como teclas:** el borde de abajo es más grueso y más oscuro que el resto (3 px en los
  comunes, 4 px en los principales, 6 px en «Cargar ticket»). Al apretarlos bajan y el borde se achica.
- **Tarjetas y listas:** esquinas de 24 px, un borde de 1 px que abajo es de 2 px y una sombra apenas.
  Como en PancakeSwap, las tarjetas son un poco más oscuras que la pantalla en los dos temas: en el
  claro, pantalla blanca y tarjetas gris violáceo; en el oscuro, pantalla gris y tarjetas casi negras.
- **El gasto del mes** (Inicio y Gastos) va sobre el degradé suave de PancakeSwap, de celeste a lila
  en el claro y de azul a violeta en el oscuro.
- **Rótulos de sección** en mayúsculas, violeta, 13 px y peso 600 (los de PancakeSwap: «FROM … PICKS»).
- **Lo elegido** va en violeta: el destino del menú (con su fondo lila y borde de 2 px abajo), la opción
  de un selector (píldora rellena), un mes, un punto del gráfico. Los enlaces también son violetas.
- **Los avisos de estado** (bien, marcado, peligro) son tarjetas con su color de fondo, el borde del
  color y 2 px abajo. «Sin conexión» es una franja ámbar con borde abajo.
- **Barras de Gastos:** cian, con la elegida y el mes en curso (rayado) en violeta. La barra de avance
  de «Leyendo…» es un degradé de cian a violeta.
- **Lo demás** (tamaños mínimos de 44 px para tocar, una mano, gráficos, movimiento, hojas que suben)
  es igual a la maqueta 2.

### Los valores, para programarla

Todo está en las variables del principio del `<style>` de [`mockups/v3/index.html`](mockups/v3/index.html);
el tema va en `data-tema` de la raíz (`claro` u `oscuro`).

**Colores que cambian con el tema** (variable: claro · oscuro; para qué)

- `--bg`: `#FFFFFF` · `#27262C`; la pantalla, la barra de arriba, el menú y las hojas.
- `--surface`: `#FAF9FA` · `#18171A`; tarjetas y listas.
- `--surface2`: `#EEEAF4` · `#372F47`; campos de texto, buscador, selector de opciones, lo apagado, el
  fondo de la computadora.
- `--line`: `#E7E3EB` · `#383241`; bordes de tarjetas y separadores.
- `--line2`: `#D7CAEC` · `#55496E`; bordes de campos, selectores y etiquetas.
- `--ink`: `#280D5F` · `#F4EEFF`; texto e importes.
- `--ink2` y `--ink3`: `#66599A` · `#B8ADD2`; texto secundario y rótulos. (PancakeSwap usa `#7A6EAA`
  en el claro, que no llega a 4,5 sobre las tarjetas: se oscureció.)
- `--accent-ink`: `#7645D9` · `#A881FC`; enlaces, rótulos de sección, el destino actual del menú.
- `--accent-soft`: `#F3EFFF` · `#322B48`; el fondo de lo elegido.
- `--teal-ink`: `#00727A` · `#48D0DB`; la letra de los botones comunes y de los de borde cian.
- `--tertiary`: `#EFF4F5` · `#353547`; el fondo de los botones comunes.
- `--hero`: `linear-gradient(139.73deg, #E5FDFF 0%, #F3EFFF 100%)` ·
  `linear-gradient(139.73deg, #313D5C 0%, #3D2A54 100%)`; la tarjeta del gasto del mes.
- `--bar` y `--bar-sel`: `#53DEE9` y `#7645D9` · `#0098A1` y `#A881FC`; las barras de Gastos.
- `--ok`, `--ok-bg`, `--ok-line`: `#067962` sobre `#EAFBF7`, borde `#31D0AA` · `#3DDBB5` sobre
  `#0C3A32`, borde `#129E7D`; «Cierra», los pasos cumplidos.
- `--warn`, `--warn-bg`, `--warn-line`: `#824903` sobre `#FBF2E7`, borde `#FFB237` · `#FFB237` sobre
  `#452E14`, borde `#754300`; no cierra, un dato marcado, repetido, sin conexión.
- `--danger`, `--danger-bg`: `#AF287E` sobre `#FFF0F9` · `#FB7EC1` sobre `#3A1A2E`; errores.
- `--danger-btn` y `--on-danger`: `#ED4B9E` con letra `#191326` · `#F35EAB` con letra `#191326`; el
  botón de lo que no se recupera («Borrar compra»).
- `--seg-on` y `--on-seg`: `#66599A` con letra `#FFFFFF` · `#B8ADD2` con letra `#191326`; la opción
  elegida de un selector.
- `--scrim`: `rgba(40,13,95,.6)` · `rgba(8,6,11,.7)`; lo de atrás de una hoja.
- `--shadow`: `0 2px 12px -8px rgba(25,19,38,.1), 0 1px 1px rgba(25,19,38,.05)` ·
  `0 2px 12px -8px rgba(0,0,0,.5), 0 1px 1px rgba(0,0,0,.2)`; tarjetas y listas.
- `--press` y `--press-soft`: `rgba(0,0,0,.2)` y `rgba(0,0,0,.1)` · `rgba(0,0,0,.3)` y
  `rgba(0,0,0,.25)`; el borde de abajo de los botones comunes y del de peligro.

**Colores iguales en los dos temas**

- `--accent` `#1FC7D4` (cian): el fondo del botón principal; `--accent-deep` `#0098A1`, su borde de
  abajo; `--accent-2` `#53DEE9`, cian claro.
- `--on-accent` `#191326`: la letra sobre el cian (8,8 a 1). **No va blanca**, como en el claro de
  PancakeSwap, porque el blanco sobre ese cian da 2,0.
- `--violet` `#7645D9`: el foco, el resaltado de un dato al que se salta, el borde de la opción elegida.
- `--focus`: `0 0 0 1px #7645D9, 0 0 0 4px rgba(118,69,217,.6)`; el anillo de foco de botones y campos.
- Avisos de color propio: `--green` `#31D0AA`, `--amber` `#FFB237`, `--red` `#ED4B9E`, `--blue`
  `#4BA0E7` (el ícono de «Leyendo…»).
- Iniciales de los comercios (fondo y letra), en este orden: `#1FC7D4`/`#191326`,
  `#7645D9`/`#FFFFFF`, `#31D0AA`/`#191326`, `#FFB237`/`#191326`, `#66599A`/`#FFFFFF`,
  `#D7CAEC`/`#191326`, `#4BA0E7`/`#191326`, `#ED4B9E`/`#191326`.
- La cámara y el visor son oscuros en los dos temas: fondo `#0B0D0C`, botones `#353547` con letra
  `#48D0DB`, el principal cian; la lista de partes, tarjetas `#18171A` con borde `#383241`.

**Letra**

- Kanit 400, 500 y 600, solo el juego latino, en [`mockups/fonts`](mockups/fonts/README.md)
  (`kanit-400.woff2`, `kanit-500.woff2`, `kanit-600.woff2`, con su licencia `OFL.txt`). La aplicación la
  sirve desde su servidor (`font-src 'self'`); en la maqueta va incrustada.
- Pila: `"Kanit", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Letra de máquina:
  `ui-monospace, "SF Mono", "Cascadia Mono", "Roboto Mono", Menlo, Consolas, monospace`.
- Pesos: 400 el texto y el menú; 500 los importes de las listas, los datos de una ficha y las
  etiquetas; 600 títulos, botones, nombres, rótulos, negritas e importes grandes. No hay 700 ni 800.
- Tamaños: texto 16 px con interlineado 1,4; secundario 13 a 14 px; menú 12 px; rótulos de sección
  13 px en mayúsculas con espaciado `.04em`; títulos de pantalla 28 px (20 px con «volver»); títulos
  de hoja 20 px; el gasto del mes 40 px y sus centavos al 55 %; el total de una compra 24 px.
- Espaciado: botones `.02em`; títulos `-.01em`; importes `.01em`.
- **Los números no son de ancho fijo:** Kanit no trae cifras tabulares (`tnum`). Los importes se
  alinean a la derecha para que encolumnen por la coma.

**Forma**

- Esquinas (`--r`, `--r-btn`, `--r-sm`): tarjetas, listas, la cuenta de la revisión, la lista de
  partes y «Cargar ticket», 24 px; botones, campos, selectores, avisos, chips y opciones, 16 px; botones
  chicos, íconos de renglón y esqueletos, 12 px; hojas que suben, 32 px arriba; etiquetas y avatares,
  redondos.
- Bordes: tarjetas, listas, avisos, campos, opciones y buscador, 1 px con 2 px abajo; la barra de
  arriba de las pantallas con «volver» y el menú, 1 px.
- **El borde de abajo de los botones:** comunes, 3 px `--press-soft`; principal, 4 px `--accent-deep`;
  «Cargar ticket», 6 px; peligro, 3 px `--press`; chips de la revisión, 3 px de su color. Al apretar:
  `translateY(2px)` y el borde baja a 1 px («Cargar ticket»: 4 px y 2 px). El de borde cian
  (`.btn.quiet`) tiene 2 px de cian alrededor y no cambia.
- Sombras: `--shadow` en tarjetas; las hojas, `0 -10px 40px rgba(0,0,0,.2)`; el aviso,
  `0 8px 28px rgba(0,0,0,.3)`. Los botones no llevan sombra: el borde hace de sombra.
- Medidas: botones de 48 px de alto (44 px los chicos, 76 px «Cargar ticket»); menú de 64 px; barra de
  arriba de 56 px; todo lo que se toca, 44 px o más.

### Lo que no se tomó de PancakeSwap

- **La marca:** el conejo, el logo, las ilustraciones, los íconos de tokens y los nombres.
- **El botón redondo levantado del centro del menú** (el de «Swap»): Super Tickets tiene cinco destinos
  iguales y «Cargar ticket» ya está arriba en Inicio; agregarlo sería otra función.
- **La letra blanca sobre el cian** del tema claro: no cumple AA. Va oscura en los dos temas.
- **El gris de los textos secundarios** (`#7A6EAA`): se oscureció a `#66599A` en el claro para llegar
  a 4,5 sobre las tarjetas y los campos.
- **El verde para lo que sube y el rosa para lo que baja:** los porcentajes siguen sin color, como en
  las maquetas 1 y 2. El rosa queda para los errores y el borrar.
- **Las tablas anchas, los filtros y los menús desplegables** de la versión de computadora: la
  aplicación es para el celular.

### Decisiones del diseñador en la maqueta 3

1. **Las tarjetas, más oscuras que la pantalla en los dos temas,** como en PancakeSwap. Se distinguen
   por el borde (con sus 2 px abajo) más que por la sombra.
2. **El botón común es el «terciario» de PancakeSwap** (gris azulado con letra verde azulada), no uno
   blanco con borde: así todos los botones son teclas.
3. **«Cancelar» y las acciones secundarias** usan el botón común. El de borde cian (`.btn.quiet`)
   queda para lo que en la maqueta 2 iba sin fondo: «Descartar» en un ticket que no se pudo leer.
4. **Los botones de pie toman el ancho de su texto,** sin cortarse en dos renglones, porque Kanit es
   más ancha que Nunito: «Descartar el nuevo» no entraba en la mitad del ancho.
5. **La franja «Sin conexión»** pasa de oscura a ámbar: en PancakeSwap lo oscuro sobre claro no se usa
   para avisos.
6. **El aviso de abajo** («Guardada», «Deshacer») sigue en tinta sobre fondo, con la línea del tiempo
   en cian.
7. **En el gráfico de Gastos,** el mes en curso rayado y el elegido van en violeta, y los demás en cian.

### Desventajas para esta aplicación

- **Los números no encolumnan del todo:** Kanit no tiene cifras de ancho fijo; en las listas de
  importes las cifras bailan un poco aunque estén alineadas a la derecha. Si molesta, se pueden poner
  solo los importes en una letra con cifras tabulares, a costa de mezclar dos letras.
- **Kanit es ancha y alta:** entra menos texto por renglón que con Nunito o la letra del sistema; los
  nombres largos de productos pasan antes a dos renglones y los botones de pie dejan de ser de igual
  ancho (ver la decisión 4).
- **Los secundarios en violeta grisáceo** se leen peor que el gris neutro de la maqueta 2 al sol,
  aunque cumplan AA (5,1 a 6,1 en el claro).
- **El cian no se puede usar para texto** sobre blanco (2,0): los enlaces son violetas y los botones
  comunes, verde azulado. Son tres colores de acción en vez de uno.
- **Lo oscuro es violáceo, no negro:** en pantallas OLED gasta algo más de batería que el `#0D0D0D` de
  la maqueta 2.
- **Pesa más:** tres pesos de Kanit son unos 58 KB (77 KB incrustados en la maqueta); la aplicación
  los baja una vez y quedan en caché. Mientras cargan, se ve la letra del sistema.

## Qué no hacen las maquetas

No lee tickets de verdad, no usa la cámara ni la huella, no baja ninguna planilla y no guarda nada.
Corregir el código o la descripción de un ítem no lo vuelve a unir con su producto (04 · R4.3), y la
huella y Google se dan por buenos al tocarlos.
