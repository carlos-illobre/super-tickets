# Plan del proyecto

Lo previsto, por etapa y por módulo. Las etapas de trabajo están en la constitución («Las etapas del
proyecto»). Este archivo es la fuente de verdad de las tareas: los issues de GitHub no se usan.

## Etapas de trabajo

| Etapa | Qué abarca | Estado |
|---|---|---|
| 1. Análisis | Las reglas y las pantallas de todos los capítulos | Reglas y pantallas escritas y revisadas; sigue la maqueta |
| 2. Maqueta | La maqueta navegable de todas las pantallas, en el celular | Aprobada: la maqueta 3 (estilo de PancakeSwap) |
| 3. Diseño técnico | El diseño de toda la aplicación, con su revisión, y las entregas | Escrito, revisado (`docs/technical/design-review.md`) y con las decisiones de Carlos aplicadas; sigue la construcción |
| 4. Construcción | Las entregas, en orden | Las trece entregas de la versión 1 programadas; falta desplegarlas y que Carlos las pruebe |

## Versiones del producto

| Versión | Qué trae |
|---|---|
| 1 | Cargar tickets con el lector de IA, guardarlos y analizarlos |
| 2 | El lector con OCR, y comparar los dos lectores con los mismos tickets |

## Módulos

Los arma el analista funcional en la etapa 1. El mismo nombre se usa en el capítulo
(`docs/chapters/NN-<module>/`), en el diseño técnico (`docs/technical/modules/<module>.md`) y en el
código. El número es fijo; un módulo nuevo va al final. El orden de construcción lo fija el
arquitecto en la etapa 3.

| # | Módulo | Qué cubre | Depende de | Versión | Estado |
|---|---|---|---|---|---|
| 00 | `app` | El marco: qué se ve al abrirla, el menú, instalarla en el celular, los estados vacíos, cargando y sin conexión, los errores, el formato de importes y fechas | — | 1 | Reglas y pantallas escritas |
| 01 | `sign-in` | Entrar con la huella o con Google siendo el único usuario, cada vez que se abre; los celulares con la huella | 00 | 1 | Reglas y pantallas escritas |
| 02 | `receipt-reader` | Qué recibe (las fotos de un ticket) y qué devuelve cualquier lector; qué se lee; el control de que cierre; el QR; las lecturas fallidas; tiempo y costo de cada lectura. La IA (v1) y el OCR (v2) | 00 | 1 y 2 | Reglas y pantallas escritas |
| 03 | `receipt-upload` | Sacar las fotos con la cámara o recibir el ticket por mail, leerlo, guardar solo lo que cierra, revisar lo que no, los repetidos, la copia chica de respaldo | 02, 05, 06 | 1 | Reglas y pantallas escritas |
| 04 | `purchases` | La lista y el detalle de las compras con su copia del ticket, los descuentos, juntar renglones del mismo producto, corregir y borrar | 03 | 1 | Reglas y pantallas escritas |
| 05 | `stores` | Los comercios, reconocidos por su CUIT, y sus sucursales; renombrarlos y unir sucursales | 00 | 1 | Reglas y pantallas escritas |
| 06 | `products` | El mismo producto entre compras, su nombre y su unidad, unir productos dentro de un comercio, la evolución del precio | 05 | 1 | Reglas y pantallas escritas |
| 07 | `analysis` | El gasto del mes contra los meses anteriores y la inflación personal; cada número abre hasta sus compras | 04, 06 | 1 | Reglas y pantallas escritas |
| 08 | `settings` | El lector elegido, la tolerancia, lo que cuesta leer tickets, los celulares con la huella, la dirección para los tickets por mail, los servicios (la IA y la casilla) | 02 | 1 y 2 | Reglas y pantallas escritas |
| 09 | `export` | Llevarse los datos en una planilla | 04 | 1 | Reglas y pantallas escritas |
| 10 | `reader-comparison` | El juego de tickets de prueba y la comparación de los dos lectores: aciertos, tiempo y costo | 02, 08 | 2 | Reglas y pantallas escritas |

## Librerías compartidas

Lo que se toma de Ferrebress y nace como paquete en `packages/` (constitución, principio IX). Cada
uno se llama `@carlos-illobre/<capa>`, no trae nada de ningún negocio y nace en la tarea que lo usa
por primera vez. El detalle (qué hace y qué lo ata todavía a un proyecto) está en la
[arquitectura](../technical/architecture.md#los-paquetes-que-nacen).

| Paquete | Qué hace | De dónde sale | Nace en |
|---|---|---|---|
| `checks` | Los controles propios de `pnpm check` | Ferrebress | T002 |
| `server-kit` | El servidor Hono armado: origen, contratos, límites, errores, eventos, reloj, identificadores | Ferrebress | T004 |
| `app-kit` | El router, la carga diferida, la llamada al servidor, sin conexión, los avisos con «Deshacer» | Ferrebress | T005 |
| `theme` | El tema claro u oscuro, antes de pintar, recordado en el dispositivo | Nuevo | T005 |
| `storage` | PostgreSQL o PGlite, migraciones, el almacén de archivos por contenido | Ferrebress | T006 |
| `audit` | La auditoría en SQLite por año | Ferrebress | T009 |
| `sign-in` | Entrar con Google y con la huella, las sesiones | Ferrebress | T010 y T012 |
| `camera` | La cámara, leer el QR de la foto, achicarla sin sus datos | Ferrebress | T018 |
| `images` | El contenedor aislado que normaliza fotos, pasa PDF a imágenes y arma la copia chica | Ferrebress, más poppler | T020 |
| `ai-extract` | Mandar fotos, PDF o texto a la IA con un esquema de salida; pasos, costo y grabaciones | Nuevo | T022 |
| `realtime` | El canal SSE abierto solo mientras se espera algo | Ferrebress | T025 |
| `mail-in` | Leer un buzón por IMAP y verificar que el mail es de quien dice | Nuevo | T063 |
| `spreadsheet` | Escribir un Excel con hojas de filas tipadas (SheetJS) | Nuevo, con la SheetJS de Ferrebress | T072 |

No nace ningún paquete de copias de seguridad: no hay copias (ADR-015).

## Entregas

Las entregas de la etapa 4, en orden. Cada una es chica y Carlos la prueba en el celular, en la
aplicación de verdad (hay un solo ambiente, producción: ADR-001), antes de seguir. Cada tarea (T…) dice de cuáles depende; el diseño de cada
cosa está en `docs/technical/`. Una tarea está hecha cuando pasa `pnpm check` con cobertura total,
tiene las pruebas de los escenarios que cubre y está desplegada.

| Entrega | Qué prueba Carlos en el celular | Tareas | Estado |
|---|---|---|---|
| E1 · La base | Abre la dirección de la aplicación, la instala y cambia el tema | T001–T008 | Programada: falta desplegar y que Carlos la pruebe |
| E2 · Entrar | Entra con Google, habilita la huella, la usa, sale; el candado de 5 minutos; quita la huella; todo con el estilo de la maqueta 3 | T009–T016, T075 | Programada: falta que Carlos cree el cliente de Google ([deploy](../operations/deploy.md), §6), desplegar y que la pruebe |
| E3 · Sacar el ticket y leerlo | Saca las fotos del ticket de Diarco, ve los tres pasos y lo que costó la lectura; prueba sin saldo y sin conexión | T017–T027 | Programada: falta que Carlos abra la cuenta de la IA y ponga la clave ([deploy](../operations/deploy.md), §7), desplegar y que la pruebe |
| E4 · Guardar solo | El ticket de Diarco se guarda solo, aparece «Guardada…», ve la compra y su copia | T028–T034 | Programada: falta desplegar y que Carlos la pruebe |
| E5 · Revisar | Un ticket que no cierra queda para revisar; lo corrige, lo deja para después, lo guarda o lo descarta | T035–T039 | Programada: falta desplegar y que Carlos la pruebe |
| E6 · Repetidos | Vuelve a sacar el mismo ticket: «Ya cargaste este ticket», reemplaza o descarta | T040–T042 | Programada: falta desplegar y que Carlos la pruebe |
| E7 · Compras | La lista por mes, el detalle, corregir con «Deshacer», borrar | T043–T048 | Programada: falta desplegar y que Carlos la pruebe |
| E8 · Gastos | El gasto del mes en Inicio y en Gastos, la inflación personal y de dónde sale | T049–T053 | Programada: falta desplegar y que Carlos la pruebe |
| E9 · Productos | Buscar, ver la evolución del precio, renombrar, unir | T054–T058 | Programada: falta desplegar y que Carlos la pruebe |
| E10 · Comercios | La lista con logos, renombrar, unir sucursales | T059–T062 | Programada: falta desplegar y que Carlos la pruebe |
| E11 · Los tickets por mail | Reenvía un ticket y aparece guardado al abrir; uno de otra dirección no aparece | T063–T068 | Programada: falta que Carlos cree la casilla de Gmail y cargue sus variables ([deploy](../operations/deploy.md), §8), desplegar y que la pruebe |
| E12 · Configuración | La tolerancia con «Deshacer», el costo de las lecturas, la dirección de los mails, el tema | T069–T071 | Programada: falta desplegar y que Carlos la pruebe |
| E13 · Exportar | Baja la planilla y la abre en Google Sheets | T072–T074 | Programada: falta desplegar y que Carlos la pruebe |
| E14 · Servicios | Carga la clave de la IA y los datos de la casilla desde Configuración, los prueba, los guarda con la huella, lee un ticket y recibe un mail sin reiniciar nada | T076–T081 | Programada: falta volver a correr `install.sh` para la clave maestra ([deploy](../operations/deploy.md), §9), desplegar y que Carlos la pruebe |

La versión 2 (el OCR y Comparar lectores) se planifica al terminar la versión 1.

### E1 · La base

| Tarea | Qué | Depende de |
|---|---|---|
| T001 | El espacio de trabajo: pnpm, TypeScript estricto, Node 24, las carpetas `src/shared`, `src/server`, `src/app`, `packages/`, `tools/` (ADR-002) | — |
| T002 | `packages/checks` y `pnpm check`: Biome, tipos, dependency-cruiser, duplicados, secretos, auditoría de dependencias, enlaces, peso del arranque, cobertura total (ADR-007) | T001 |
| T003 | Vitest en los tres proyectos y Playwright con una prueba de humo (ADR-006) | T001 |
| T004 | `packages/server-kit` y el servidor mínimo: `main.ts`, la plataforma, `/api/health`; el control de `Origin` y `Content-Type` en los cambios, la versión del contrato (`426`), el límite de pedidos por sesión, el apagado que espera las lecturas (ADR-003; [modules](../technical/modules/README.md)) | T002, T003 |
| T005 | La aplicación mínima: Vite, Preact, PWA instalable (el service worker guarda de antemano solo el armazón y toma la versión nueva al abrir), la vista aparte, los tokens de la maqueta 2, `packages/theme` y `selector-nocturno`, las cabeceras y la política de contenido (ADR-005, ADR-014; diseño de `app`) | T002, T003 |
| T006 | `packages/storage` y PostgreSQL con migraciones por módulo y PGlite en las pruebas (ADR-004) | T004 |
| T007 | El despliegue: Dockerfile, compose (cada contenedor con solo sus variables, sus topes y las imágenes de terceros fijadas por su huella), Caddy, GitHub Actions a GHCR, el aviso por ntfy y `deploy.sh` en la VM; el único ambiente, producción, en `super-tickets.duckdns.org`, desplegado desde `main` (ADR-001). **Carlos:** crear el acceso a la VM para el usuario de Super Tickets y el dominio de DuckDNS, con la verificación en dos pasos en esa cuenta | T004, T005, T006 |
| T008 | Las cuentas comunes de `src/shared/`: `money`, `quantity`, `time`, `format`, `text` (00 · R4) | T001 |

### E2 · Entrar

| Tarea | Qué | Depende de |
|---|---|---|
| T009 | `packages/audit` (SQLite por año) | T006 |
| T010 | `packages/sign-in`, entrada `server`: Google, WebAuthn, sesiones opacas, límites de intentos, el tope de `nonce` vivos (ADR-012) | T004, T006 |
| T011 | El módulo `sign-in` del servidor: tablas, rutas, la cuenta única (`OWNER_GOOGLE_EMAIL`) | T009, T010 |
| T012 | `packages/sign-in`, entrada `browser`, y `google-button.html` | T005, T010 |
| T013 | Pantallas Entrar y ¿Usar la huella? (01 · pantallas 1 y 2), con el botón de Google cargado recién cuando se ofrece. **Carlos:** crear el cliente OAuth de Google para la dirección de la aplicación | T011, T012 |
| T014 | El marco: menú, Inicio vacío (00 · R2.4) con `GET /api/home` en el módulo `app` del servidor, Más con Salir, el aviso único con «Deshacer», sin conexión (00 · R3) | T013, T008 |
| T015 | El candado de los 5 minutos y volver a la misma pantalla (01 · R3.2, R3.3) | T014 |
| T016 | Los celulares con la huella en Configuración, con «Quitar» y «Deshacer» (08 · R4) | T014 |
| T075 | El estilo de la maqueta 3: la letra Kanit servida por la aplicación, los tokens claro y oscuro, los radios, los bordes y los botones como teclas, en `packages/theme` y en la vista, para todo lo ya hecho ([diseño](../design/README.md), «La maqueta 3»; ADR-005, ADR-014) | T005 |

### E3 · Sacar el ticket y leerlo

| Tarea | Qué | Depende de |
|---|---|---|
| T017 | `src/shared/tax-id`, `barcode`, `fiscal-qr` (02 · R2, R3.6, R4.5) | T008 |
| T018 | `packages/camera`: la cámara, el QR (BarcodeDetector y ZXing) y el achique (ADR-011) | T005 |
| T019 | La cámara y la lista de partes, hasta 20 fotos con su mensaje (03 · pantalla 1, R1) | T018, T014 |
| T020 | `packages/images` y el contenedor `images`: `normalize`, `pdf-pages`, `copy` (ADR-011) | T007 |
| T021 | `receipt-upload`: los tickets en curso (también en `/api/home`), mandar las partes (con la aplicación oculta, la que salió termina y no empieza ninguna nueva), reintentar y descartar; si la aplicación se cerró a mitad del envío, el ticket ofrece solo «Descartar»; los topes de 20 fotos y 20 MB (03 · R1.3, R1.4, R2.1, R2.2, R2.8) | T019, T020, T017 |
| T022 | `packages/ai-extract`: el cliente de la IA, la salida estructurada, el costo, los errores, el rechazo sin respaldo de Haiku 5.5 (ADR-010) | T004 |
| T023 | `receipt-reader`: la interfaz, el adaptador `claude`, la conversión y los pasos (02 · R1, R7; ADR-009) | T022, T017 |
| T024 | El juego de prueba con el ticket de Diarco: `expected.json`, `pnpm receipts:record` y `receipts:compare` (con `--live --model` para medir otro modelo), con Claude Haiku 5.5. **Carlos:** la clave de la API de Anthropic en el servidor; en la consola de Anthropic, saldo prepago **sin recarga automática** y un límite de gasto mensual (ADR-010) | T023 |
| T025 | `packages/realtime` y los pasos en Inicio (03 · R2.9; ADR-017) | T021, T023 |
| T026 | Las lecturas que fallan: no se pudo leer, sin saldo, sin clave, 2 minutos, «Sacar otra» (02 · R5; 03 · R2.5, R2.7) | T025 |
| T027 | El registro de lecturas y «Lo que cuesta leer tickets» (02 · R1.5; 08 · R3; 08 · pantalla 2) | T023, T014 |

### E4 · Guardar solo

| Tarea | Qué | Depende de |
|---|---|---|
| T028 | `src/shared/receipt`: controles, juntar renglones, descuentos del pie, cierre, lo pagado (02 · R3, R4; 04 · R1.2) | T008 |
| T029 | `settings`: la tolerancia y el lector elegido en el servidor (08 · R1, R2.1) | T006 |
| T030 | `stores`: crear comercios y sucursales al guardar, logos e iniciales (05 · R1.1, R1.2, R1.6, R2.1–R2.3) | T006, T008 |
| T031 | `products`: unir cada ítem con su producto o crearlo (06 · R1.1–R1.4, R2) | T030 |
| T032 | `purchases`: guardar la compra con sus ítems, descuentos y copias, con el candado de guardar; los eventos; `PurchaseFacts` para `products` y `stores` (04 · R1; [arquitectura](../technical/architecture.md)) | T028, T029, T031 |
| T033 | Guardar solo lo que cierra, el aviso «Guardada…» y varios avisos juntos; la lectura que vuelve a leerse al reiniciar, hasta tres envíos (03 · R2.3, R2.6, R6) | T032, T026 |
| T034 | El detalle de la compra, solo para mirar, y «Ver ticket» (04 · pantalla 2, R3) | T033 |

### E5 · Revisar

| Tarea | Qué | Depende de |
|---|---|---|
| T035 | Qué pasa por revisión y las marcas (03 · R4.1; 02 · R2.2, R3.5, R3.8; 05 · R1.4) | T033 |
| T036 | La pantalla Revisar: la cuenta de arriba, las etiquetas, corregir, las fotos con zoom (03 · pantalla 3, R4.2, R4.3) | T035 |
| T037 | Guardar desde la revisión, dejar para después, descartar (03 · R4.4–R4.7) | T036 |
| T038 | Comercio sin CUIT: elegirlo de la lista o crearlo (05 · R1.4) | T036 |
| T039 | «Completar a mano» después de una lectura fallida (02 · R5.1) | T036 |

### E6 · Repetidos

| Tarea | Qué | Depende de |
|---|---|---|
| T040 | Reconocer el repetido por el QR antes de leer y después de leer (03 · R5.1, R5.2) | T033 |
| T041 | La pantalla Repetido, «Reemplazar» y «Descartar el nuevo» (03 · pantalla 4, R5.3–R5.6) | T040 |
| T042 | El repetido al guardar desde la revisión (03 · R5.7) | T041, T037 |

### E7 · Compras

| Tarea | Qué | Depende de |
|---|---|---|
| T043 | La lista por mes (04 · pantalla 1, R2) | T034 |
| T044 | Corregir los datos de la compra, con «Deshacer» y los controles de nuevo (04 · R4.1, R4.2, R4.7) | T043 |
| T045 | Corregir ítems y descuentos; volver a unir con su producto y cambiar el comercio (04 · R4.3) | T044 |
| T046 | Lo que queda sin compras deja de existir (lo marca `purchases` por las fachadas; deja de verse enseguida; la tarea del minuto, también al arrancar), y solo «Deshacer» lo recupera (04 · R4.6; 05 · R1.5; 06 · R1.7) | T045 |
| T047 | Borrar la compra con su confirmación (04 · R5) | T043 |
| T048 | Sin conexión: lo último visto y todo apagado (00 · R3.2; 04 · R4.5) | T044 |

### E8 · Gastos

| Tarea | Qué | Depende de |
|---|---|---|
| T049 | `src/shared/analysis`: gasto del mes, «a esta altura», precio del mes, inflación personal y acumulada (07) | T008 |
| T050 | El gasto del mes en Inicio (00 · R2.2) | T049, T043 |
| T051 | La pantalla Gastos: 12 meses, «a esta altura», inflación y acumulada (07 · pantalla 1) | T050 |
| T052 | De dónde sale la inflación (07 · pantalla 2, R2.8) | T051 |
| T053 | Cada mes abre su lista de compras (07 · R1.4) | T051 |

### E9 · Productos

| Tarea | Qué | Depende de |
|---|---|---|
| T054 | La lista y el buscador (06 · pantalla 1, R4) | T031 |
| T055 | El detalle con la evolución del precio (06 · pantalla 2, R5) | T054, T049 |
| T056 | Renombrar con «Deshacer» (06 · R2.1) | T055 |
| T057 | Unir dos productos, con `products-merged` que escucha `purchases` (06 · R3) | T055 |
| T058 | Del detalle de la compra al producto (04 · R3.3) | T055 |

### E10 · Comercios

| Tarea | Qué | Depende de |
|---|---|---|
| T059 | La lista de comercios y un comercio (05 · pantallas 1 y 2) | T030, T032 |
| T060 | Renombrar comercio y sucursal (05 · R1.3, R2.4) | T059 |
| T061 | Unir dos sucursales, con `branches-merged` que escucha `purchases` (05 · R2.5) | T059 |
| T062 | Los logos de Carrefour, Disco y Diarco, por CUIT y por la cadena impresa en el ticket: Carrefour (INC S.A.) 30-68731043-4, Disco (Jumbo Retail Argentina S.A.) 30-70877296-4, Diarco 30-60737179-9 (05 · R1.6). El CUIT de Disco es también el de Jumbo y Vea: solo las compras de Disco llevan su logo, y cada compra muestra el nombre de su cadena (R1.7) | T059 |

### E11 · Los tickets por mail

| Tarea | Qué | Depende de |
|---|---|---|
| T063 | `packages/mail-in`: IMAP IDLE, verificación DKIM y DMARC, topes (ADR-013). **Carlos:** crear la cuenta de Gmail dedicada, con la verificación en dos pasos y una contraseña de aplicación | T004 |
| T064 | El adaptador del buzón (los mails tomados o descartados van a la Papelera de Gmail) y la auditoría de los mails descartados, con tope (03 · R3.2) | T063, T009 |
| T065 | Qué es un ticket en un mail: PDF, imágenes o texto (03 · R3.3); un PDF de más de 20 páginas, «No se pudo leer: el PDF tiene más de 20 páginas…» sin leerlo (03 · R3.7) | T064, T020 |
| T066 | Leer un PDF y el texto de un mail; la copia en texto (02 · R1.1; 03 · R6.2) | T065, T023 |
| T067 | Los avisos al abrir la aplicación y el mail que no es un ticket (03 · R3.4, R3.6) | T066, T033 |
| T068 | La dirección en Inicio la primera vez (00 · R2.4) | T067 |

### E12 · Configuración

| Tarea | Qué | Depende de |
|---|---|---|
| T069 | La pantalla Configuración completa, con un solo pedido (`ReadingCosts` y los celulares por la fachada de `sign-in`): la tolerancia con «Deshacer» (08 · R2) | T029, T016, T027 |
| T070 | La dirección de los tickets con «Copiar» (08 · R5) | T069, T064 |
| T071 | El tema también en Configuración, junto con el del marco (08 · R6) | T069 |

### E13 · Exportar

| Tarea | Qué | Depende de |
|---|---|---|
| T072 | `packages/spreadsheet` con SheetJS (ADR-016) | T001 |
| T073 | `export`: las dos hojas, números y fechas, sin fórmulas en los textos (09 · R1.2–R1.4) | T072, T043 |
| T074 | La pantalla Exportar, el resumen y lo apagado (09 · pantalla 1, R1.5, R1.6) | T073 |

### E14 · Servicios

| Tarea | Qué | Depende de |
|---|---|---|
| T076 | `server-kit`: sellar y abrir textos con AES-256-GCM (`sealing.ts`); `SERVICES_MASTER_KEY` en la configuración (32 bytes en base64, o nada); `RECEIPT_READER_MODEL` y las del buzón dejan de ser obligatorias (ADR-018). **Carlos:** volver a correr `install.sh`, que agrega la clave maestra ([deploy](../operations/deploy.md), §9) | T004 |
| T077 | `sign-in`: la confirmación para un cambio, con la huella o con Google: `POST /api/sign-in/confirm-options`, el desafío `webauthn-confirm` y la fachada `confirmations.verify` (01 · R3.5, E14; ADR-018) | T011 |
| T078 | `settings`: los servicios sellados en `settings.services`, con lo del `.env` de respaldo; `services` en `GET /api/settings` (nunca las claves: los últimos cuatro caracteres); `PUT /services/ai` y `/mail` con la confirmación; la validación y la auditoría (08 · R7.1–R7.3, R7.5, R7.6, R7.8–R7.10, E13, E16–E19, E23–E26) | T076, T077, T069 |
| T079 | «Probar»: `checkKey` en `ai-extract` (la consulta del modelo, sin costo) y `checkMailbox` en `mail-in` (entrar por IMAP); `POST /services/ai/test` y `/mail/test`, con su tope y sin sacar la contraseña guardada a otro servidor (08 · R7.4, E14, E15, E20, E21) | T078 |
| T080 | Sin reiniciar: el lector con IA pide la clave y el modelo a `settings.ai()` en cada lectura; el buzón se reconecta con `onMailboxChange` (08 · R7.7, E16, E22; 02 · R7.3) | T078 |
| T081 | La sección Servicios y la hoja de cada servicio en Configuración, con «Probar», la confirmación con la huella o con Google y sus errores; la e2e de Servicios con la IA y el IMAP simulados (08 · pantallas 1 y 3, R7.11) | T079, T080 |
