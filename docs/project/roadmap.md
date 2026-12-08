# Plan del proyecto

Lo previsto, por etapa y por módulo. Las etapas de trabajo están en la constitución («Las etapas del
proyecto»). Este archivo es la fuente de verdad de las tareas: los issues de GitHub no se usan.

## Etapas de trabajo

| Etapa | Qué abarca | Estado |
|---|---|---|
| 1. Análisis | Las reglas y las pantallas de todos los capítulos | Reglas y pantallas escritas y revisadas; sigue la maqueta. Lo propuesto, a confirmar por Carlos, está en cada resumen |
| 2. Maqueta | La maqueta navegable de todas las pantallas, en el celular | Aprobada: la maqueta 2 (paleta de Cocinadas) |
| 3. Diseño técnico | El diseño de toda la aplicación, con su revisión, y las entregas | Escrito (`docs/technical/`) y con las entregas; falta su revisión y que Carlos confirme el alojamiento (ADR-001), la dirección de los mails (ADR-013), el lugar de las copias (ADR-015) y el modelo de la IA (ADR-010) |
| 4. Construcción | Las entregas, en orden | Pendiente |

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
| 00 | `app` | El marco: qué se ve al abrirla, el menú, instalarla en el celular, los estados vacíos, cargando y sin conexión, los errores, el formato de importes y fechas | — | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 01 | `sign-in` | Entrar con la huella o con Google siendo el único usuario, cada vez que se abre; los celulares con la huella | 00 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 02 | `receipt-reader` | Qué recibe (las fotos de un ticket) y qué devuelve cualquier lector; qué se lee; el control de que cierre; el QR; las lecturas fallidas; tiempo y costo de cada lectura. La IA (v1) y el OCR (v2) | 00 | 1 y 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 03 | `receipt-upload` | Sacar las fotos con la cámara o recibir el ticket por mail, leerlo, guardar solo lo que cierra, revisar lo que no, los repetidos, la copia chica de respaldo | 02, 05, 06 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 04 | `purchases` | La lista y el detalle de las compras con su copia del ticket, los descuentos, juntar renglones del mismo producto, corregir y borrar | 03 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 05 | `stores` | Los comercios, reconocidos por su CUIT, y sus sucursales; renombrarlos y unir sucursales | 00 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 06 | `products` | El mismo producto entre compras, su nombre y su unidad, unir productos dentro de un comercio, la evolución del precio | 05 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 07 | `analysis` | El gasto del mes contra los meses anteriores y la inflación personal; cada número abre hasta sus compras | 04, 06 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 08 | `settings` | El lector elegido, la tolerancia, lo que cuesta leer tickets, los celulares con la huella, la dirección para los tickets por mail | 02 | 1 y 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 09 | `export` | Llevarse los datos en una planilla | 04 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 10 | `reader-comparison` | El juego de tickets de prueba y la comparación de los dos lectores: aciertos, tiempo y costo | 02, 08 | 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |

## Librerías compartidas

Lo que se toma de Ferrebress y nace como paquete en `packages/` (constitución, principio IX). Lo
decide el arquitecto en la etapa 3.

## Entregas

Las entregas de la etapa 4, en orden. Cada una es chica y Carlos la prueba en el celular, en el
ambiente de pruebas, antes de seguir. Cada tarea (T…) dice de cuáles depende; el diseño de cada
cosa está en `docs/technical/`. Una tarea está hecha cuando pasa `pnpm check` con cobertura total,
tiene las pruebas de los escenarios que cubre y está desplegada en pruebas.

| Entrega | Qué prueba Carlos en el celular | Tareas | Estado |
|---|---|---|---|
| E1 · La base | Abre la dirección de pruebas, instala la aplicación y cambia el tema | T001–T008 | Pendiente |
| E2 · Entrar | Entra con Google, habilita la huella, la usa, sale; el candado de 5 minutos; quita la huella | T009–T016 | Pendiente |
| E3 · Sacar el ticket y leerlo | Saca las fotos del ticket de Diarco, ve los tres pasos y lo que costó la lectura; prueba sin saldo y sin conexión | T017–T027 | Pendiente |
| E4 · Guardar solo | El ticket de Diarco se guarda solo, aparece «Guardada…», ve la compra y su copia; las copias de seguridad corren | T028–T036 | Pendiente |
| E5 · Revisar | Un ticket que no cierra queda para revisar; lo corrige, lo deja para después, lo guarda o lo descarta | T037–T041 | Pendiente |
| E6 · Repetidos | Vuelve a sacar el mismo ticket: «Ya cargaste este ticket», reemplaza o descarta | T042–T044 | Pendiente |
| E7 · Compras | La lista por mes, el detalle, corregir con «Deshacer», borrar | T045–T050 | Pendiente |
| E8 · Gastos | El gasto del mes en Inicio y en Gastos, la inflación personal y de dónde sale | T051–T055 | Pendiente |
| E9 · Productos | Buscar, ver la evolución del precio, renombrar, unir | T056–T060 | Pendiente |
| E10 · Comercios | La lista con logos, renombrar, unir sucursales | T061–T064 | Pendiente |
| E11 · Los tickets por mail | Reenvía un ticket y aparece guardado al abrir; uno de otra dirección no aparece | T065–T070 | Pendiente |
| E12 · Configuración | La tolerancia con «Deshacer», el costo de las lecturas, la dirección de los mails, el tema | T071–T073 | Pendiente |
| E13 · Exportar | Baja la planilla y la abre en Google Sheets | T074–T076 | Pendiente |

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
| T007 | El despliegue: Dockerfile, compose (cada contenedor con solo sus variables, sus topes y las imágenes de terceros fijadas por su huella), Caddy, GitHub Actions a GHCR, el aviso por ntfy y `deploy.sh` en la VM; el ambiente de pruebas con su dirección (ADR-001). **Carlos:** confirmar el alojamiento y crear el acceso a la VM para el usuario de Supermercado | T004, T005, T006 |
| T008 | Las cuentas comunes de `src/shared/`: `money`, `quantity`, `time`, `format`, `text` (00 · R4) | T001 |

### E2 · Entrar

| Tarea | Qué | Depende de |
|---|---|---|
| T009 | `packages/audit` (SQLite por año) | T006 |
| T010 | `packages/sign-in`, entrada `server`: Google, WebAuthn, sesiones opacas, límites de intentos, el tope de `nonce` vivos (ADR-012) | T004, T006 |
| T011 | El módulo `sign-in` del servidor: tablas, rutas, la cuenta única (`OWNER_GOOGLE_EMAIL`) | T009, T010 |
| T012 | `packages/sign-in`, entrada `browser`, y `google-button.html` | T005, T010 |
| T013 | Pantallas Entrar y ¿Usar la huella? (01 · pantallas 1 y 2), con el botón de Google cargado recién cuando se ofrece. **Carlos:** crear el cliente OAuth de Google para la dirección de pruebas | T011, T012 |
| T014 | El marco: menú, Inicio vacío (00 · R2.4) con `GET /api/home` en el módulo `app` del servidor, Más con Salir, el aviso único con «Deshacer», sin conexión (00 · R3) | T013, T008 |
| T015 | El candado de los 5 minutos y volver a la misma pantalla (01 · R3.2, R3.3) | T014 |
| T016 | Los celulares con la huella en Configuración, con «Quitar» y «Deshacer» (08 · R4) | T014 |

### E3 · Sacar el ticket y leerlo

| Tarea | Qué | Depende de |
|---|---|---|
| T017 | `src/shared/tax-id`, `barcode`, `fiscal-qr` (02 · R2, R3.6, R4.5) | T008 |
| T018 | `packages/camera`: la cámara, el QR (BarcodeDetector y ZXing) y el achique (ADR-011) | T005 |
| T019 | La cámara y la lista de partes (03 · pantalla 1, R1) | T018, T014 |
| T020 | `packages/images` y el contenedor `images`: `normalize`, `pdf-pages`, `copy` (ADR-011) | T007 |
| T021 | `receipt-upload`: los tickets en curso (también en `/api/home`), mandar las partes (ninguna nueva con la aplicación oculta), reintentar y descartar; los topes de partes y de bytes (03 · R1.4, R2.1, R2.2, R2.8) | T019, T020, T017 |
| T022 | `packages/ai-extract`: el cliente de la IA, la salida estructurada, el costo, los errores (ADR-010) | T004 |
| T023 | `receipt-reader`: la interfaz, el adaptador `claude`, la conversión y los pasos (02 · R1, R7; ADR-009) | T022, T017 |
| T024 | El juego de prueba con el ticket de Diarco: `expected.json`, `pnpm receipts:record` y `receipts:compare`. **Carlos:** la clave de la API de Anthropic en el servidor de pruebas y saldo cargado | T023 |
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
| T035 | Las copias de seguridad: el contenedor `backup`, cifrado con age, al bucket con una llave que solo crea objetos y las reglas de vida del bucket, y volver una copia en pruebas (ADR-015). **Carlos:** crear el bucket, sus reglas y la llave, y guardar la llave privada | T007 |
| T036 | El ambiente de producción, con su dirección, cuando Carlos dé por bueno el camino principal (ADR-001). **Carlos:** el cliente OAuth y la clave de la IA de producción | T033, T035 |

### E5 · Revisar

| Tarea | Qué | Depende de |
|---|---|---|
| T037 | Qué pasa por revisión y las marcas (03 · R4.1; 02 · R2.2, R3.5, R3.8; 05 · R1.4) | T033 |
| T038 | La pantalla Revisar: la cuenta de arriba, las etiquetas, corregir, las fotos con zoom (03 · pantalla 3, R4.2, R4.3) | T037 |
| T039 | Guardar desde la revisión, dejar para después, descartar (03 · R4.4–R4.7) | T038 |
| T040 | Comercio sin CUIT: elegirlo de la lista o crearlo (05 · R1.4) | T038 |
| T041 | «Completar a mano» después de una lectura fallida (02 · R5.1) | T038 |

### E6 · Repetidos

| Tarea | Qué | Depende de |
|---|---|---|
| T042 | Reconocer el repetido por el QR antes de leer y después de leer (03 · R5.1, R5.2) | T033 |
| T043 | La pantalla Repetido, «Reemplazar» y «Descartar el nuevo» (03 · pantalla 4, R5.3–R5.6) | T042 |
| T044 | El repetido al guardar desde la revisión (03 · R5.7) | T043, T039 |

### E7 · Compras

| Tarea | Qué | Depende de |
|---|---|---|
| T045 | La lista por mes (04 · pantalla 1, R2) | T034 |
| T046 | Corregir los datos de la compra, con «Deshacer» y los controles de nuevo (04 · R4.1, R4.2, R4.7) | T045 |
| T047 | Corregir ítems y descuentos; volver a unir con su producto y cambiar el comercio (04 · R4.3) | T046 |
| T048 | Lo que queda sin compras deja de existir (lo marca `purchases` por las fachadas; deja de verse enseguida; la tarea del minuto, también al arrancar), y solo «Deshacer» lo recupera (04 · R4.6; 05 · R1.5; 06 · R1.7) | T047 |
| T049 | Borrar la compra con su confirmación (04 · R5) | T045 |
| T050 | Sin conexión: lo último visto y todo apagado (00 · R3.2; 04 · R4.5) | T046 |

### E8 · Gastos

| Tarea | Qué | Depende de |
|---|---|---|
| T051 | `src/shared/analysis`: gasto del mes, «a esta altura», precio del mes, inflación personal y acumulada (07) | T008 |
| T052 | El gasto del mes en Inicio (00 · R2.2) | T051, T045 |
| T053 | La pantalla Gastos: 12 meses, «a esta altura», inflación y acumulada (07 · pantalla 1) | T052 |
| T054 | De dónde sale la inflación (07 · pantalla 2, R2.8) | T053 |
| T055 | Cada mes abre su lista de compras (07 · R1.4) | T053 |

### E9 · Productos

| Tarea | Qué | Depende de |
|---|---|---|
| T056 | La lista y el buscador (06 · pantalla 1, R4) | T031 |
| T057 | El detalle con la evolución del precio (06 · pantalla 2, R5) | T056, T051 |
| T058 | Renombrar con «Deshacer» (06 · R2.1) | T057 |
| T059 | Unir dos productos, con `products-merged` que escucha `purchases` (06 · R3) | T057 |
| T060 | Del detalle de la compra al producto (04 · R3.3) | T057 |

### E10 · Comercios

| Tarea | Qué | Depende de |
|---|---|---|
| T061 | La lista de comercios y un comercio (05 · pantallas 1 y 2) | T030, T032 |
| T062 | Renombrar comercio y sucursal (05 · R1.3, R2.4) | T061 |
| T063 | Unir dos sucursales, con `branches-merged` que escucha `purchases` (05 · R2.5) | T061 |
| T064 | Los logos de Carrefour, Disco y Diarco. **Carlos:** confirmar los CUIT de Carrefour y Disco | T061 |

### E11 · Los tickets por mail

| Tarea | Qué | Depende de |
|---|---|---|
| T065 | `packages/mail-in`: IMAP IDLE, verificación DKIM y DMARC, topes (ADR-013). **Carlos:** elegir la dirección y crear el buzón | T004 |
| T066 | El adaptador del buzón (los mails tomados o descartados van a la Papelera de Gmail) y la auditoría de los mails descartados, con tope (03 · R3.2) | T065, T009 |
| T067 | Qué es un ticket en un mail: PDF, imágenes o texto (03 · R3.3) | T066, T020 |
| T068 | Leer un PDF y el texto de un mail; la copia en texto (02 · R1.1; 03 · R6.2) | T067, T023 |
| T069 | Los avisos al abrir la aplicación y el mail que no es un ticket (03 · R3.4, R3.6) | T068, T033 |
| T070 | La dirección en Inicio la primera vez (00 · R2.4) | T069 |

### E12 · Configuración

| Tarea | Qué | Depende de |
|---|---|---|
| T071 | La pantalla Configuración completa, con un solo pedido (`ReadingCosts` y los celulares por la fachada de `sign-in`): la tolerancia con «Deshacer» (08 · R2) | T029, T016, T027 |
| T072 | La dirección de los tickets con «Copiar» (08 · R5) | T071, T066 |
| T073 | El tema también en Configuración, junto con el del marco (08 · R6) | T071 |

### E13 · Exportar

| Tarea | Qué | Depende de |
|---|---|---|
| T074 | `packages/spreadsheet` con SheetJS (ADR-016) | T001 |
| T075 | `export`: las dos hojas, números y fechas, sin fórmulas en los textos (09 · R1.2–R1.4) | T074, T045 |
| T076 | La pantalla Exportar, el resumen y lo apagado (09 · pantalla 1, R1.5, R1.6) | T075 |
