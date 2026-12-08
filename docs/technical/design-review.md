# Revisión del diseño técnico

La revisión de la etapa 3b (constitución, «Las etapas del proyecto»): el diseño técnico
(`docs/technical/`, `.env.example` y las entregas del [plan](../project/roadmap.md#entregas)) leído
contra la constitución, los capítulos y la maqueta 2, con tres miradas: el diseño, la seguridad y la
performance con datos móviles. Cada hallazgo dice qué se encontró, dónde y qué se hizo: **corregido**
(ya está en el documento que corresponde) o **para Carlos** (es una decisión; va al final, con las
opciones y una recomendación).

## 1. Diseño

| # | Qué se encontró | Dónde | Qué se hizo |
|---|---|---|---|
| D1 | **Ciclos entre módulos.** `purchases` usa a `products` y `stores` (crear y unir al guardar), pero `products` y `stores` leían de `purchases` (cuántas veces, último precio, compras de una sucursal), escuchaban sus eventos y escribían sus ítems al unir. Lo mismo `settings → receipt-reader → purchases → settings`. dependency-cruiser no lo deja pasar (ADR-007) | Arquitectura; `products`, `stores`, `purchases`, `settings` | Corregido: lo que leen va por un puerto que declaran ellos (`PurchaseFacts`, `ReadingCosts`) y conecta `main.ts`; unir publica `products-merged` y `branches-merged`, que escucha `purchases`; lo que queda sin compras lo marca `purchases` por las fachadas. El gráfico de dependencias quedó completo |
| D2 | **`/api/home` en la plataforma** arma la respuesta con fachadas del negocio, y `platform/` no puede conocer el negocio; además la constitución pide el mismo módulo en el capítulo, el servidor y la aplicación | Arquitectura; `app` | Corregido: `src/server/modules/app/`, sin tablas, solo rutas |
| D3 | **El repetido antes de leer no se podía reemplazar:** `POST /receipts` respondía `409` sin crear el ticket, así las fotos nunca llegaban y «Reemplazar» (03 · R5.4) no tenía qué leer | `receipt-upload` | Corregido: siempre crea el ticket, con `duplicateOf`; las partes se mandan y el ticket queda `duplicate` sin leer |
| D4 | **Reemplazar en el orden equivocado** podía dejar sin compras (y borrar) los productos con el nombre que les puso Carlos (03 · E37) | `receipt-upload` | Corregido: primero se guarda la nueva, después se borra la anterior, en la misma transacción |
| D5 | **Lo que quedó sin compras dentro del minuto:** un ticket nuevo de ese comercio o producto lo reutilizaba con el nombre de Carlos, en contra de 05 · E10 y 06 · E19; y no se decía que deja de verse enseguida | `modules/README`, `products`, `stores` | Corregido: solo «Deshacer» (que lleva los identificadores) lo recupera; un ticket nuevo crea de nuevo; lo marcado no se ve; la tarea también corre al arrancar |
| D6 | **La cola de lecturas:** tres a la vez en ADR-003, dos en `receipt-upload` | ADR-003 | Corregido: tres tareas, de las cuales hasta dos lecturas |
| D7 | **La imagen de `images`:** ADR-003 decía que es la del servidor; `.env.example` y las tareas, que es propia | ADR-003, ADR-011 | Corregido: imagen propia (sharp y poppler, sin el código del servidor); se dice que cambia respecto de Ferrebress. Faltaba también `BACKUP_IMAGE` en `.env.example` |
| D8 | **Un comercio** pedía sus compras, que la pantalla 2 de 05 no muestra, y no daba la última compra por sucursal ni las compras sin sucursal, que sí muestra; la lista no decía el orden | `stores` | Corregido |
| D9 | **Los logos** se decían SVG, pero Diarco y Disco son PNG de 10 a 13 KB | `stores` | Corregido: WebP de 80 px, unos 2 KB |
| D10 | **La versión nueva** esperaba «a que la aplicación se cierre», y una aplicación instalada en Android casi nunca se cierra del todo: 00 · R1.5 podía no cumplirse nunca. Tampoco había qué pasa si se despliega una API nueva con la aplicación vieja abierta | ADR-005, `modules/README` | Corregido: al abrir, antes de entrar, se activa la versión que espera; un contrato viejo recibe `426` y la aplicación se recarga |
| D11 | **Un despliegue cortaba las lecturas** en curso y las hacía pagar de nuevo; y un ticket que tumba el servidor se volvía a leer (y pagar) en cada arranque | ADR-003, ADR-001, `receipt-upload` | Corregido: el servidor espera hasta 2,5 minutos al apagarse; hasta tres envíos por ticket |
| D12 | **Un ticket «mandándose» huérfano:** si la aplicación se cierra a mitad del envío, el ticket quedaba `sending` para siempre | `receipt-upload` | Corregido en el servidor (pasa a `send-failed` a los 2 minutos). Qué ofrece si el celular ya no tiene las fotos: **para Carlos** (C3) |
| D13 | **Las fotos sin límite** (03 · R1.3) contra el diseño, que pone 30 partes; y la API de la IA no acepta pedidos de más de 32 MB | `receipt-upload`, ADR-010 | Corregido el tope técnico de bytes (20 MB por ticket, 20 MB por PDF). Que la regla diga un tope: **para Carlos** (C1) |
| D14 | **Las entregas:** T061 (un comercio) necesita las compras (T032) y no lo decía; varias tareas no nombraban lo que esta revisión agrega (el control de origen, el candado de guardar, los eventos de unir, la Papelera de Gmail) | Plan, «Entregas» | Corregido. Cuándo pasar a producción: **para Carlos** (C4) |
| D15 | **Complejidad: 13 paquetes para una persona.** Se revisó uno por uno: todos son lo que la constitución (IX) pide sacar a `packages/` (la auditoría la nombra ella misma), cada uno nace en la entrega que lo usa y ninguno trae negocio. El más chico, `spreadsheet`, es casi solo SheetJS, pero Ferrebress ya la usa y sirve para probar escribir. No se posterga ninguno | ADR-008, arquitectura | Sin cambios |
| D16 | **Cobertura del 100 %** con archivos excluidos (`main.ts`, `sw.ts`, la cámara, el canvas, la entrada de `images`): son líneas que ninguna prueba recorre, y la constitución dice que eso sobra | ADR-006 | **Para Carlos** (C5) |
| D17 | Se buscaron reglas y escenarios sin diseño en los once capítulos: el resto está cubierto (los pasos, el aviso único, la tolerancia que no guarda sola lo que espera revisión, la lectura que sigue con «compra borrada», la planilla sin fórmulas, el tema en dos lugares) | Módulos | Sin cambios |

## 2. Seguridad

| # | Qué se encontró | Dónde | Qué se hizo |
|---|---|---|---|
| S1 | **Pedidos de otro sitio:** la barrera era `SameSite=Strict` más un encabezado propio. Ferrebress además exige `Origin` igual al de la aplicación y el `Content-Type` esperado | `modules/README` | Corregido: como Ferrebress (`server-kit`), sin CORS |
| S2 | **Un pase robado o un error en un bucle** no tenían límite fuera de las rutas de entrar | `modules/README` | Corregido: 300 pedidos por minuto por sesión. El gasto en la IA: **para Carlos** (C2) |
| S3 | **Los `nonce` de entrar** los pide cualquiera sin sesión y se guardan en la base, sin tope; y duraban 2 minutos, así la pantalla de entrar quieta obligaba a renovarlos con un temporizador o fallaba | ADR-012, `sign-in` | Corregido: hasta 100 vivos; el de Google vale 10 minutos y se renueva solo al volver a la vista o al tocar |
| S4 | **La política de contenido** estaba incompleta: la cámara usa `blob:`, el marco de Google necesita `frame-src 'self'` y su propia política, el lector de QR en WebAssembly necesita `'wasm-unsafe-eval'`; faltaban HSTS, `Permissions-Policy` (cámara) y `Referrer-Policy` | `app`, `sign-in` | Corregido, con las dos políticas escritas |
| S5 | **El correo con firma parcial:** una firma DKIM con `l=` firma solo los primeros bytes del cuerpo, y deja agregarle un adjunto a un mail verdadero de Carlos | ADR-013 | Corregido: no vale |
| S6 | **El correo grande o el spam:** el mail se bajaba entero antes de mirar su tamaño, y cada descarte iba a la auditoría sin tope | ADR-013 | Corregido: se mira el tamaño por IMAP antes de bajarlo; la auditoría de descartes con tope |
| S7 | **Lo «borrado» en Gmail queda:** borrar de la bandeja por IMAP, en Gmail, solo archiva; los tickets quedaban para siempre en «Todos los mensajes» | ADR-013 | Corregido: se mueven a la Papelera, que Gmail vacía a los 30 días |
| S8 | **El mismo mail procesado dos veces** si el servidor se corta a la mitad | ADR-013 | Corregido: el `Message-ID` se anota en la transacción que crea los tickets |
| S9 | **Lo que devuelve la IA como dato no confiable:** ya se validaba con el esquema y se mostraba como texto; faltaban los topes de largo (un ticket con texto armado podía inflar la respuesta y el costo) y decirle a la IA que lo escrito en el ticket no es una orden | ADR-010 | Corregido: `max_tokens` 16.000, el contrato con los topes de una compra, la instrucción |
| S10 | **El texto de un mail sin adjuntos** (un boletín reenviado) no tenía tope y podía ser una lectura cara | ADR-013, `receipt-upload` | Corregido: 50.000 caracteres |
| S11 | **SSRF:** el QR fiscal trae una dirección de la AFIP; nada decía que no se visita | Arquitectura, `receipt-upload` | Corregido: el servidor sale solo a lugares fijos en el código o el `.env`; la dirección del QR nunca se visita. El DNS (DKIM) faltaba en la lista |
| S12 | **PDF armado para atacar:** poppler a 150 ppp con una página de tamaño absurdo da una imagen gigante | ADR-011 | Corregido: `-scale-to 2576` y `pdfinfo` antes; además, tope de procesador para `images` |
| S13 | **Los secretos entre contenedores:** con el `.env` entero en cada contenedor (como Ferrebress, que no tiene contenedor de copias), el servidor tendría las llaves del bucket y `backup` la clave de la IA | ADR-001, `.env.example` | Corregido: cada contenedor, solo sus variables |
| S14 | **Las copias de seguridad:** la llave «que solo puede escribir» no podía borrar las viejas, como pedía el paso 4; y si pudiera, quien entra a la VM borraría también las copias de afuera | ADR-015 | Corregido: la llave solo crea objetos; las borran las reglas de vida del bucket (`daily/` 14 días, `monthly/` 400) |
| S15 | **Los avisos de ntfy** son de un canal público para quien sepa el nombre | ADR-015 | Corregido: el aviso no lleva datos |
| S16 | **El dominio de DuckDNS:** quien maneja la cuenta puede apuntar el dominio a otra máquina y usar ahí la huella y Google, atados al dominio | ADR-001 | Corregido: anotado, con la verificación en dos pasos de esa cuenta |
| S17 | **La VM compartida:** faltaban el tope de registros (un disco lleno tumba las dos aplicaciones), las imágenes de terceros fijadas por huella y el tope de procesador de `images` | ADR-001 | Corregido |
| S18 | **Dependencias:** nada decía que se instalan desde el lockfile y sin correr sus guiones de instalación | ADR-002 | Corregido |
| S19 | **Secretos en el repositorio:** las grabaciones de la IA guardaban el pedido entero (con las fotos en base64) y no decían qué cabeceras de la respuesta se guardan; nada controlaba que las fotos del juego de prueba no tengan EXIF ni ubicación | ADR-009, ADR-007 | Corregido: la huella del pedido sin las fotos, solo las cabeceras que se usan; un control en `pnpm check` |
| S20 | **Comparar lectores (versión 2)** subía las corridas con «una llave de un solo uso que imprime el servidor»: un secreto en los registros y una puerta más | `reader-comparison` | Corregido: el comando corre en la VM y escribe por la fachada; no hay ruta para subir |
| S21 | **Dos tickets iguales a la vez** (dos PDF iguales en un mail, el mismo por cámara y por mail) podían guardarse dos veces | `purchases` | Corregido: un candado de la base al guardar y el repetido buscado de nuevo dentro de la transacción |
| S22 | **Lo demás se miró y está bien:** la sesión opaca con su huella en la base, la cuenta única con su `sub`, la huella con verificación obligatoria, el candado de los 5 minutos del lado de la aplicación (con los topes del servidor), el contenedor `images` sin red, el texto de los tickets nunca como HTML, las fórmulas en la planilla, la clave de la IA solo en el servidor | — | Sin cambios |

## 3. Performance y datos móviles

| # | Qué se encontró | Dónde | Qué se hizo |
|---|---|---|---|
| P1 | **El botón de Google en cada apertura:** `/start` daba el `nonce` de Google y la pantalla lo cargaba siempre; en el celular con huella son unos 170 KB (lo midió Ferrebress) que no se usan | ADR-012, `sign-in` | Corregido: el marco de Google se carga recién cuando se ofrece Google |
| P2 | **Inicio hacía dos pedidos** (`/api/home` y `/pending`) en cada apertura y cada vuelta a la vista | `app`, ADR-017 | Corregido: uno solo |
| P3 | **Al volver a la vista fuera de Inicio** no estaba claro quién pedía qué | ADR-017, arquitectura | Corregido: el marco pide los tickets en curso solo si al ocultarse había alguno en camino |
| P4 | **Configuración hacía tres pedidos** (ajustes, celulares, costo del mes) | `settings` | Corregido: uno |
| P5 | **Las fotos de la revisión** (400 a 700 KB cada una) se pedían al abrir la revisión, sin guardarse, cada vez | `receipt-upload` | Corregido: recién con «Ver foto», y en memoria mientras la pantalla está abierta (sin caché del navegador: la foto no queda en el celular) |
| P6 | **Las copias chicas** se guardaban un día; nunca cambian | `purchases` | Corregido: un año, `immutable`, y recién con «Ver ticket» |
| P7 | **El service worker** bajaba de antemano todo lo que arma Vite, también ZXing (que solo usa Safari) y cada módulo, en cada versión | ADR-005 | Corregido: de antemano solo el armazón; el resto la primera vez que se abre |
| P8 | **Mandar fotos con la aplicación oculta** contradice «oculta no pide nada nunca» | ADR-017, `receipt-upload` | Corregido: lo que salió termina; ninguna parte nueva hasta volver a la vista |
| P9 | **La caché de la IA** se pagaba en cada ticket (escribir cuesta 1,25 veces) y casi nunca se leía (dura 5 minutos; diez tickets por mes); y el precio de leerla estaba mal (es la vigésima parte de la entrada, no la décima) | ADR-010 | Corregido: sin caché; el precio, por modelo |
| P10 | **`last_seen_at` en cada pedido** era una escritura en la base por pedido | ADR-012 | Corregido: una por minuto |
| P11 | **Las cuentas caras:** el gasto por mes, la inflación personal (13 meses, unos 1.300 ítems) y la evolución del precio se calculan al pedirlas, en memoria, con una o dos consultas. Con una persona y diez tickets por mes no conviene precalcularlas: guardarlas obligaría a recalcularlas en cada corrección, unión o cambio de tolerancia (07 · R2.9), que es justo lo que el diseño evita | `analysis`, `products` | Sin cambios; se revisa si un pedido pasa de 200 ms |
| P12 | **Consultas por pedido:** todo en lote, las pruebas cuentan las consultas; el ciclo de D1 obligaba a leer por la fachada fila por fila, ya no | Módulos | Sin cambios (y D1) |
| P13 | **Lo que la aplicación pide sola** no estaba en un solo lugar | Arquitectura | Corregido: la lista, y que un pedido automático nuevo se agrega ahí antes de programarlo |

## Lo que decide Carlos

**C1 · ¿Cuántas fotos puede tener un ticket?** La regla dice que las fotos no tienen límite (03 · R1.3),
pero un pedido a la IA no puede pasar de 32 MB, y el diseño ya pone 30 partes y 20 MB. Lo mismo un
PDF: hasta 20 páginas.
- A. La regla dice el tope: «hasta 20 fotos por ticket», y al llegar, «Agregar otra parte» se apaga
  con «Un ticket puede tener hasta 20 fotos»; un PDF de más de 20 páginas queda «No se pudo leer: el
  PDF es demasiado largo».
- B. Se deja la regla sin tope y el diseño pone uno que nunca se alcanza (30 partes), con un error
  genérico si pasa.
- **Recomendación: A**, con 20: ningún ticket de supermercado necesita más, y la regla no promete lo
  que no se puede cumplir. Vuelve al analista (03 · R1.3, un escenario nuevo).

**C2 · ¿Hay un tope para lo que se gasta en la IA?** La regla dice que no (08, «Lo que no está acá»).
Pero con un pase robado o un error que relee en bucle, cada lectura cuesta (unos US$ 0,08 con Opus
5.5).
- A. Nada en la aplicación: la cuenta de Anthropic con saldo prepago **sin recarga automática** y un
  límite de gasto mensual en su consola. La aplicación ya muestra «sin saldo» (02 · R5.2).
- B. Además, un tope técnico en el servidor (por ejemplo, 50 lecturas por día), con su mensaje: cambia
  la regla.
- **Recomendación: A.** Ya hay un límite de 300 pedidos por minuto por sesión y tres envíos por
  ticket; el saldo prepago sin recarga es el tope de verdad, sin tocar la regla.

**C3 · ¿Qué pasa con un ticket a medio mandar si se cierra la aplicación?** La regla dice que las
fotos se conservan para «Reintentar» (03 · R1.4), pero viven en la memoria del celular: si la
aplicación se cierra, se pierden, y el ticket queda «No se pudo mandar el ticket» sin poder
reintentarse.
- A. Ese ticket muestra solo «Descartar» y dice «Sacá las fotos de nuevo».
- B. Guardar las fotos en el celular (IndexedDB) hasta mandarlas, para poder reintentar después de
  cerrarla. Contradice el espíritu de «la foto no queda esperando en el celular» (03).
- **Recomendación: A**, con un escenario nuevo en 03.

**C4 · ¿Cuándo nace producción?** Hoy es T036, en la entrega 4, cuando anda «guardar solo». Pero hasta
la entrega 5 no hay revisión, hasta la 6 no hay repetidos y hasta la 7 no se corrige ni se borra: en
uso real, un ticket que no cierra queda esperando sin salida y un ticket cargado dos veces queda
duplicado.
- A. Como está: producción al cerrar la entrega 4, sabiendo esos huecos.
- B. Producción al cerrar la entrega 7 (Compras): T036 pasa a depender de T039, T043, T046 y T049.
- **Recomendación: B.** Hasta entonces Carlos prueba en el ambiente de pruebas, que tiene su propia
  base y sus copias. Es una prioridad, por eso no se cambió.

**C5 · ¿El 100 % de cobertura admite excepciones?** El diseño deja fuera de la cobertura, cada uno con
su comentario, los archivos que solo conectan con el proceso o el hardware (`main.ts`, `sw.ts`, la
cámara, el dibujo del canvas, la entrada de `images`), con su lógica aparte y probada. La
constitución (VIII) dice «100 % de líneas y ramas» sin excepciones.
- A. Se suma a la constitución: «salvo los archivos que solo conectan con el proceso o el hardware,
  cada uno con su porqué en la configuración; su lógica, aparte y probada». Es lo que hace Ferrebress.
- B. Se cubren también esos, con las pruebas de punta a punta (que no van en `pnpm check`) o con
  dobles del navegador.
- **Recomendación: A.** B prueba la simulación del hardware más que el hardware.

Siguen pendientes, de antes de esta revisión: el alojamiento (ADR-001), la dirección de los mails
(ADR-013), el lugar de las copias (ADR-015) y el modelo de la IA (ADR-010).
