# Arquitectura

Cómo está armado Super Tickets por dentro. El porqué de cada decisión está en los
[ADR](adr/README.md); el diseño de cada módulo, en [modules/](modules/README.md). Esta página no tiene
reglas del negocio: esas están en los [capítulos](../chapters/README.md).

## Las piezas

```
                         ┌─────────────────────────────────┐
  celular ─┐             │ proxy de la máquina (Caddy       │   la VM de Oracle, compartida con
           ├── HTTPS ──▶ │ compartido: HTTPS, certificado,  │   Ferrebress (ADR-001)
  compu  ──┘             │ un dominio por aplicación)       │
                         └───────────────┬─────────────────┘
                                         │ 127.0.0.1:<puerto de Super Tickets>
                         ┌───────────────▼─────────────────┐
                         │ web: Caddy de Super Tickets       │  sirve la aplicación (PWA),
                         │ cabeceras, /api al servidor      │  cabeceras de seguridad
                         └───────────────┬─────────────────┘
                                         │ red interna
  ┌──────────────┐  IMAP IDLE  ┌─────────▼─────────┐        ┌──────────────┐
  │ buzón de los │◀────────────│ server (Node)     │───────▶│ PostgreSQL   │  compras, productos,
  │ tickets (mail│  (saliente) │ un proceso, un    │        └──────────────┘  copias chicas
  │ ADR-013)     │             │ módulo por        │        ┌──────────────┐
  └──────────────┘             │ capítulo          │───────▶│ archivos     │  las fotos de los
                               │                   │        │ (volumen)    │  tickets en curso
  ┌──────────────┐  HTTPS      │                   │        └──────────────┘
  │ API de la IA │◀────────────│                   │        ┌──────────────┐
  │ (ADR-010)    │  (saliente) └───┬───────────────┘───────▶│ SQLite       │  la auditoría
  └──────────────┘                 │ red «images», sin salida └──────────────┘
                                   ▼
                         ┌───────────────────┐   achica, saca los datos de la foto, arma la copia
                         │ images (sharp y   │   chica en blanco y negro y pasa los PDF a imagen,
                         │ poppler, aislado) │   sin ver la base, las claves ni internet (ADR-011)
                         └───────────────────┘
```

Cuatro contenedores en un Docker Compose propio, como Ferrebress: `web`, `server`, `db` e `images`,
en un solo ambiente, producción (ADR-001). No hay copias de seguridad (ADR-015). El código del servidor sale a internet solo a cuatro lugares, todos fijos en el código, en el
`.env` o en los servicios de Configuración (con la huella, ADR-018), y nunca tomados de lo que llega (ni del QR, ni de un mail, ni de lo que lee la IA): la
API de la IA, el buzón de los tickets, Google (las llaves para verificar el pase) y el DNS (las
llaves DKIM de los mails, ADR-013). `images` y `db` no tienen salida. Cada contenedor recibe solo las variables del `.env` que usa (ADR-001). La clave de la IA
y la contraseña de la casilla viven solo en el servidor (selladas en la base con una clave maestra
del `.env`, o en el `.env`): nunca llegan al celular (08 · R7.2; ADR-018).

**Lo que hace el celular:** saca las fotos con la cámara de la aplicación, lee el QR fiscal de la foto
entera, la achica y la manda sin los datos internos (ADR-011). Todo lo demás (leer, controlar,
guardar, calcular) pasa en el servidor, salvo las cuentas que la pantalla rehace al instante mientras
se corrige (el cierre en la revisión), que salen de `src/shared/` y son las mismas.

**Cómo se entera la aplicación de lo que pasa en el servidor** (00 · R3.7: abierta y sin usarse no
pide nada; oculta, nada nunca):

| Qué | Cómo | Por qué |
|---|---|---|
| Todo lo normal | Un pedido HTTP al abrir cada pantalla | — |
| El avance de un ticket que se está leyendo, el aviso de guardado, «Gastos se actualiza» (03 · E09) | Un canal SSE abierto **solo** mientras la aplicación está a la vista y hay algún ticket mandándose o leyéndose; se cierra al ocultarse y cuando no queda ninguno (ADR-017) | Tiempo real sin pedir nada cuando no hace falta |
| Los tickets que llegaron por mail con la aplicación cerrada | Al abrir Inicio y al volver a la vista en Inicio, su único pedido (`/api/home`) trae los tickets en curso y los avisos sin ver | La regla los muestra la próxima vez que se abre (03 · R3.4) |
| Cómo terminó un ticket que se leía mientras la aplicación estaba oculta | Al volver a la vista en otra pantalla, el marco pide los tickets en curso una vez, solo si al ocultarse había alguno mandándose o leyéndose (ADR-017) | 00 · R3.7: «al volver, se ve cómo terminó» |
| La versión nueva | Al abrir, el navegador mira si hay un service worker nuevo; si lo hay, lo baja y lo toma la próxima vez que se abre (00 · R1.5, ADR-005). Un pedido con un contrato viejo recibe `426` y la aplicación se recarga | Sin preguntar y sin pedidos de fondo: no hay `update()` periódico |

**Lo que la aplicación pide sola**, sin que Carlos toque nada, y nada más que esto: al abrirla, la
página (casi siempre del service worker) y `POST /api/sign-in/start`; el botón de Google, solo
cuando la pantalla de entrar lo muestra (en el celular con huella, recién si se cancela la huella,
ADR-012); al abrir cada pantalla, su pedido; al volver a la vista o al volver la conexión, el pedido
de la pantalla a la vista, una vez; y el canal de lectura mientras hay algo leyéndose. Un pedido
automático nuevo se agrega a esta lista antes de programarlo.

## El código

Organizado por funcionalidad: un módulo por capítulo, con el mismo nombre en el capítulo, en el
servidor y en la aplicación. La vista está aparte de la lógica (ADR-005), y lo tecnológico sin negocio
vive en `packages/` (ADR-008).

```
src/
├── shared/               TypeScript puro que usan el servidor y la aplicación (sin dependencias,
│   │                     salvo zod/mini en contracts/)
│   ├── money/            pesos en centavos enteros: leer «27.921,41», sumar, repartir sin perder
│   │                     centavos (lo pagado)
│   ├── quantity/         cantidades en milésimas (1,095 kg = 1095)
│   ├── time/             la zona horaria de Argentina, «hoy», los meses, «a esta altura del mes»
│   ├── format/           cómo se escriben los importes, fechas, cantidades, porcentajes y dólares
│   │                     (00 · R4)
│   ├── text/             normalizar para comparar y buscar (sin acentos, mayúsculas, espacios ni
│   │                     abreviaturas)
│   ├── tax-id/           el CUIT y su dígito verificador (02 · R3.6)
│   ├── barcode/          el código de barras y su dígito verificador; 12 y 13 dígitos (02 · R4.5,
│   │                     06 · R1.1)
│   ├── fiscal-qr/        leer el texto del QR fiscal (02 · R2)
│   ├── receipt/          los controles de un ticket (renglón, unidades, descuentos del pie, cierre),
│   │                     juntar renglones, lo pagado y el ahorro (02 · R3, R4; 04 · R1.2)
│   ├── analysis/         gasto del mes, «a esta altura», precio del mes e inflación personal
│   │                     (06 · R5.2; 07)
│   └── contracts/        la forma de lo que entra y sale por la API, un archivo por módulo, y los
│                         códigos de error
├── server/
│   ├── main.ts           lee el .env, arma la plataforma, registra los módulos y conecta los
│   │                     adaptadores
│   ├── platform/         enchufa los paquetes con la configuración de Super Tickets: config, http,
│   │                     db, files, images, realtime, audit, clock, jobs (las tareas en segundo plano)
│   ├── adapters/         lo que habla con un proveedor intercambiable y cumple una interfaz de un
│   │   │                 módulo; solo main.ts los conecta
│   │   ├── receipt-readers/claude/   el lector con IA (ADR-010)
│   │   ├── receipt-readers/ocr/      el lector con OCR (versión 2)
│   │   └── mailbox/imap/             el buzón de los tickets (ADR-013)
│   ├── testing/          el servidor de prueba, PGlite, el lector grabado, los kits de cada módulo
│   └── modules/
│       ├── app/                00 · lo que pinta Inicio, armado con otras fachadas (sin tablas)
│       ├── sign-in/            01 · entrar
│       ├── receipt-reader/     02 · el contrato de los lectores, los controles, el registro de
│       │                       lecturas y su costo
│       ├── receipt-upload/     03 · los tickets en curso, la cámara y el mail, guardar, revisar,
│       │                       repetidos, la copia chica
│       ├── purchases/          04 · las compras, corregir, borrar
│       ├── stores/             05 · comercios y sucursales
│       ├── products/           06 · productos, unir, evolución del precio
│       ├── analysis/           07 · gastos e inflación personal (sin tablas propias)
│       ├── settings/           08 · la tolerancia, el lector elegido y los servicios
│       ├── export/             09 · la planilla (sin tablas propias)
│       └── reader-comparison/  10 · versión 2
└── app/                  la lógica sin dibujo, y aparte la vista que la dibuja (ADR-005)
    ├── main.ts           arranca la plataforma, monta la vista
    ├── index.html, sw.ts el armazón y el service worker (PWA)
    ├── platform/         enchufa los paquetes del navegador: api (con los contratos), router, lazy,
    │                     connectivity (sin conexión y «Última actualización»), notices (avisos y
    │                     «Deshacer»), realtime, camera, theme, loaded (traer lo que solo se mira,
    │                     con lo último visto); view/ es el contrato de la vista
    ├── shell/            la aplicación entera: arrancar, entrar, el candado de los 5 minutos, qué
    │                     pantalla va, el menú
    ├── modules/<module>/ index.ts, model.ts, api.ts, state.ts, rules.ts, texts.ts y
    │                     use<Screen>.ts (el modelo de cada pantalla)
    └── views/standard/   la vista de la maqueta 3: index.tsx, ui/ (piezas), styles/ (tokens, la
                          letra Kanit y CSS común) y <module>/<Screen>.tsx y .css
```

El módulo `app` (00) es casi todo de la aplicación (`src/app/modules/app/`: Inicio, Más, el menú);
en el servidor solo arma `GET /api/home` con las fachadas de otros módulos (en `platform/` no podría:
la plataforma no conoce el negocio). La salud y la versión son de la plataforma.

Fuera de `src/`:

```
packages/<layer>/   las capas sin nada del negocio, cada una un paquete del espacio de trabajo
                    (@carlos-illobre/<layer>), con su README que dice de dónde sale (ADR-008)
tools/              solo cli.ts, que llama a los controles de packages/checks con la configuración
                    de Super Tickets, y los guiones de los tickets de prueba (grabar y comparar)
tests/receipts/     el juego de tickets de prueba: fotos, lo esperado y las respuestas grabadas
                    (ADR-009)
tests/e2e/          las pocas pruebas de punta a punta, con Playwright (ADR-006)
deploy/             Caddyfile, los Dockerfile, compose.yml; deploy/oracle/ lo propio de la VM
```

### Un módulo del servidor

Igual que en Ferrebress (su ADR-001), siempre los mismos archivos:

| Archivo | Qué hace | Qué no hace |
|---|---|---|
| `index.ts` | La fachada: lo único que usan los otros módulos, y el registro (rutas, eventos que escucha) | No tiene lógica propia |
| `routes.ts` | La entrada HTTP: valida el cuerpo con su contrato, exige la sesión, llama a la regla y responde | No decide nada del negocio ni toca la base |
| `rules.ts` | La regla del negocio | No importa tecnología: ni Hono ni Kysely |
| `data.ts` | Las consultas a las tablas de su esquema, siempre en lote | No decide |
| `events.ts` | Los eventos que publica | |
| `migrations/` | Las migraciones de su esquema | |
| `tables.generated.ts` | Los tipos de sus tablas, generados desde las migraciones | No se edita a mano |

La dirección es siempre `routes → rules → data`. Entre módulos, solo por `index.ts`, sin ciclos. Una
transacción puede abarcar varios módulos: quien la abre se la pasa a la fachada del otro, que escribe
solo sus tablas. Las dependencias entre módulos del servidor, en una sola dirección:

```
receipt-upload    ──▶ purchases, receipt-reader, stores, settings
purchases         ──▶ products, stores, settings
receipt-reader    ──▶ purchases (solo escucha sus eventos)
products          ──▶ stores
settings          ──▶ sign-in
app               ──▶ analysis, purchases, settings, receipt-upload
analysis          ──▶ purchases, products
export            ──▶ purchases, stores, products
reader-comparison ──▶ receipt-reader, purchases          (versión 2)
sign-in: no depende de ningún módulo
```

**Lo que `products` y `stores` necesitan de las compras** (cuántas veces se compró un producto, su
último precio, sus compras, cuántas compras tiene cada sucursal) no lo importan de `purchases`, que
depende de ellos: sería un ciclo. Cada uno declara en su `index.ts` lo que necesita leer
(`PurchaseFacts`), y `main.ts` lo conecta con la fachada de `purchases`, igual que a un adaptador.
Lo mismo `settings` con el costo de las lecturas (`ReadingCosts`, de `receipt-reader`, que escucha a
`purchases`, que lee la tolerancia de `settings`).
Lo que **escriben** en las compras va por eventos, al revés de las flechas: al unir dos productos,
`products` publica «productos unidos» y `purchases` pasa los ítems; al unir dos sucursales, `stores`
publica «sucursales unidas» y `purchases` pasa las compras, todo en la misma transacción. Lo que
quedó sin compras lo marca `purchases` llamando a la fachada de cada uno ([modules](modules/README.md)).

Los eventos van al revés de las flechas, dentro de la misma transacción (el bus de eventos de
`@carlos-illobre/server-kit`): `purchases` publica «compra guardada», «compra corregida» y «compra
borrada»; `receipt-reader` los escucha para decir en cada lectura cómo terminó (08 · R3.2), y en la
versión 2, `reader-comparison`. dependency-cruiser controla que no haya ciclos.

### Un módulo de la aplicación

| Archivo | Qué hace |
|---|---|
| `index.ts` | La fachada para los demás módulos y el registro: sus rutas, su lugar en el menú; liviano |
| `model.ts` | La fachada para la vista: los modelos de las pantallas y sus textos |
| `<parte>/model.ts`, `<parte>/index.ts` | Las fachadas de una parte que se baja aparte (la cámara, la revisión y un repetido de `receipt-upload`), con sus textos: así lo que nombran no viaja con el arranque |
| `api.ts` | Las llamadas al servidor, validadas con los contratos de `src/shared/contracts/` |
| `state.ts` | Una máquina de estados con acciones con nombre y un reductor puro, si el proceso la necesita (la cámara, la revisión) |
| `rules.ts` | Las reglas puras de la aplicación, si las hay |
| `texts.ts` | Los textos en castellano |
| `use<Screen>.ts` | El modelo de una pantalla: los datos listos para mostrar y las acciones con nombre (`save()`, `retry()`). Todo el estado y los efectos están acá |

En `views/standard/<module>/`, cada `<Screen>.tsx` dibuja el modelo de su pantalla y le avisa lo que
toca la persona, sin lógica, con su `<Screen>.css` al lado. Las pruebas de los escenarios usan un
conductor por pantalla (`<screen>-kit.ts`) que busca por rol y texto, así una vista nueva se prueba
con las mismas pruebas (ADR-005).

## Los datos

- **PostgreSQL 17**, una base con un esquema por módulo (ADR-004). Solo el estado actual. Los importes
  en centavos (`bigint`), las cantidades en milésimas (`integer`), las fechas de las compras como
  fecha y hora locales de Argentina (`date` y `time`, sin zona: son las que imprime el ticket).
- **Las copias chicas del ticket**, en la base (`bytea`, unos 20 KB cada una): se borran en la misma
  transacción que su compra (03 · R6.3). Si se pierde la VM, se pierden con todo lo demás (ADR-015).
- **Las fotos de los tickets en curso**, en un volumen de archivos (`FILES_PATH`), una vez por
  contenido (su SHA-256), detrás de `@carlos-illobre/storage/files`. Se borran al guardar o
  descartar el ticket (03 · R6.1). Son de paso.
- **La auditoría**, en SQLite, un archivo por año (ADR-012): entradas, rechazos y mails descartados.
- **En el celular**, solo lo que no es del negocio ni secreto, en `localStorage`: el identificador del
  dispositivo, el tema (00 · R1.6), si ya se contestó «¿Usar la huella?» (01 · R2.3). Nada de las
  compras se guarda en el celular: sin conexión no se entra (01 · R2.5), y lo último que se vio vive
  solo en la memoria mientras la aplicación está abierta (00 · R3.2).
- **Los identificadores** son UUID v7, que genera el servidor.
- **«Hoy»** lo cuenta el servidor en la zona de Argentina (`America/Argentina/Buenos_Aires`); la
  aplicación lo recibe en cada respuesta que lo necesita.

## Qué se toma de Ferrebress

Ferrebress se lee y no se toca (constitución, IX). Lo que sirve se copia a `packages/` sin nada de
ninguno de los dos negocios; lo que es la forma de trabajar se copia a la configuración.

| De Ferrebress | Va a | Qué cambia |
|---|---|---|
| `tools/checks/` (enlaces, tamaños, carpetas, cabeceras, lógica en vistas, estado local, HTML crudo, selectores en pruebas, peso del arranque) | `packages/checks` | Reciben sus carpetas y límites por parámetro, en lugar de los caminos de Ferrebress; sin el control del manual |
| `.dependency-cruiser.cjs`, `biome.json`, `.jscpd.json`, `.secretlintrc.json`, `.npmrc`, `tsconfig.base.json`, `vitest.config.ts` | La raíz | Las mismas reglas; sin las del teclado ni del espejo |
| `src/server/platform/http.ts`, `guards.ts`, `limits/`, `events.ts`, `ids.ts`, `clock.ts`, `config.ts`, `device.ts`, `device-names.ts` | `packages/server-kit` | Sin la cabecera `X-Ferrebress`: el nombre del producto y sus cabeceras se pasan al armarlo |
| `src/server/platform/storage/db.ts`, `files.ts`, `receive.ts`, `testing/pglite-template.ts`, `db-types.ts` (tipos de las tablas) | `packages/storage` | Igual; el nombre de la base y los esquemas, por parámetro |
| `src/server/platform/storage/audit/` | `packages/audit` | Sin la consulta de la pantalla de auditoría (acá no hay pantalla): solo escribir y leer por fecha |
| `src/server/modules/sign-in/` (Google, la huella, las sesiones opacas) y `src/app/modules/sign-in/google/`, `passkeys/`, `google-button.html` | `packages/sign-in` (con entradas `server` y `browser`) | Una sola cuenta permitida en lugar de la tabla de personas y permisos; sin el QR para la computadora, sin entrar sin conexión, sin la llave de prueba de la sesión |
| `src/server/platform/realtime/` (el hub y los temas) y `src/app/platform/realtime/` (el canal SSE de la pestaña) | `packages/realtime` | Solo la forma «canal abierto mientras se espera» (su ADR-003); sin el vínculo, el espejo ni la cabecera |
| `src/server/platform/images/`, `workers/` y la parte de `images` de `deploy/compose.yml` (su ADR-023) | `packages/images` | Suma pasar un PDF a imágenes con poppler y la copia en blanco y negro con su tope de bytes |
| `src/app/platform/camera/` (`detectors.ts`: BarcodeDetector con ZXing de respaldo, el permiso) y `src/app/platform/images/` (achicar en el celular) | `packages/camera` | Lee el QR de una foto fija (no de un video) y saca la foto entera de la cámara |
| `src/app/platform/router.ts`, `lazy.ts`, `screens.ts`, `last-seen.ts`, `latest.ts`, `server/api.ts`, `view/notify.ts`, `view/save-choice.ts` | `packages/app-kit` | Sin el espejo ni el teclado; los avisos con «Deshacer» de 5 segundos (00 · R3.5) |
| SheetJS 0.20.3 en el repositorio, con su suma (su ADR-021) | `packages/spreadsheet` | Escribe en lugar de leer |
| `deploy/` (Caddyfile, compose, Dockerfiles, `oracle/`), `.github/workflows/check.yml` y `deploy.yml` | `deploy/`, `.github/workflows/` | Otro usuario de la VM, otro puerto, otro dominio, un solo ambiente; no son paquetes: se copian |
| ADR-001, 005, 008, 009, 012, 013, 015, 016, 019 y 020 | Los ADR de acá | Se citan como origen; cada uno dice qué cambia |

**No se toma:** el teclado (`packages/keyboard`: en el celular no hace falta), el trabajo sin conexión
con su cola (acá sin conexión no se entra), el vínculo entre celular y computadora con su espejo, el QR
para entrar en la computadora, el manual, la lectura de listas de precios, la tabla de personas y
permisos.

## Los paquetes que nacen

Cada uno en `packages/<layer>/`, con su `package.json` (`@carlos-illobre/<layer>`), su README (de dónde
sale y qué cambió respecto de Ferrebress) y sus pruebas con cobertura del 100 %. `pnpm check` falla si
un paquete importa algo de `src/`. Lo de Super Tickets (la configuración, los textos, qué se guarda)
queda en `src/server/platform/`, `src/app/platform/` y los módulos.

| Paquete | Qué hace | De dónde sale | Qué lo ata todavía a un proyecto |
|---|---|---|---|
| `checks` | Los controles propios de `pnpm check` | Ferrebress | Nada: recibe carpetas y límites. Las convenciones de carpetas que revisa (`views/`, `modules/`) son las de los dos proyectos |
| `server-kit` | Hono armado: origen, tamaño del cuerpo, contratos, límites de pedidos, errores, la dirección real, el bus de eventos dentro de la transacción, el reloj, los UUID v7, la salud, sellar y abrir textos con AES-256-GCM (ADR-018) | Ferrebress | Que el servidor sea Hono sobre Node |
| `storage` | Abrir PostgreSQL o PGlite, migrar por esquema, la plantilla de PGlite para las pruebas, contar consultas, los tipos de las tablas, el almacén de archivos por contenido | Ferrebress | PostgreSQL y Kysely |
| `audit` | La auditoría en SQLite por año, escrita por tandas | Ferrebress | `node:sqlite` |
| `sign-in` | Entrar con Google (verificar el pase), con la huella (WebAuthn: registrar, entrar, quitar), las sesiones opacas en cookie con su memoria, los límites de intentos; del lado del navegador, el botón de Google en su marco y las llamadas de WebAuthn | Ferrebress | Acá admite **una sola cuenta**; Ferrebress tiene varias personas con permisos: para que Ferrebress lo adopte, la cuenta permitida pasa a ser una función que el proyecto da (`isAllowed(identity)`), que acá compara con la cuenta fijada |
| `realtime` | Un canal SSE por pestaña, abierto solo mientras alguien espera un tema; el hub de temas en el servidor | Ferrebress | Nada del negocio; las otras formas de Ferrebress (cabecera, directo) no vienen |
| `images` | El contenedor aislado que achica, gira, saca los datos de la foto, pasa a blanco y negro con tope de bytes y pasa un PDF a imágenes; su cliente para el servidor | Ferrebress, más poppler | El formato de la copia (WebP gris) es un parámetro; el contenedor es el mismo para los dos |
| `camera` | Abrir la cámara trasera, sacar una foto fija, leer un QR de ella, achicarla y sacarle los datos (JPEG nuevo dibujado en un canvas) | Ferrebress | Nada |
| `app-kit` | El router, la carga diferida, las pantallas abiertas, la llamada al servidor con contratos, sin conexión y «Última actualización», los avisos con «Deshacer» | Ferrebress | Preact (`preact/hooks`) |
| `theme` | El tema claro u oscuro: aplicarlo antes de pintar, recordarlo en el dispositivo, seguir al sistema la primera vez y mover juntos todos los `<selector-nocturno>` | Nuevo (la idea, de Cocinadas y de las maquetas) | La clave de `localStorage` y el atributo (`data-theme`) son parámetros |
| `mail-in` | Escuchar un buzón por IMAP IDLE, verificar que un mail viene de verdad de una dirección (DKIM alineado con el remitente, el destinatario firmado) y entregar sus partes (PDF, imágenes, texto); probar que una casilla acepta la entrada | Nuevo | Nada del negocio |
| `ai-extract` | Mandar imágenes, un PDF o un texto a la IA con un esquema de salida, avisar a medida que aparece cada parte de la respuesta, devolver lo leído, el tiempo y el costo en dólares; grabar y repetir respuestas para las pruebas; probar sin costo que una clave y un modelo andan | Nuevo | El proveedor (la API de Anthropic) |
| `spreadsheet` | Escribir un Excel con hojas de filas tipadas (números, fechas, texto) | Nuevo, con la SheetJS de Ferrebress | SheetJS |

Ferrebress podría usar más adelante, además de lo que ya es suyo: `mail-in` (recibir listas de precios
por mail), `ai-extract` (leer una lista de precios fotografiada), `theme` y `spreadsheet`.

## Controles en `pnpm check`

Los mismos que Ferrebress (ADR-007): tipos estrictos, formato y complejidad con Biome, qué puede
importar a qué (dependency-cruiser), código repetido (jscpd), pruebas con cobertura del 100 % (con la lista
corta de excepciones de ADR-006), secretos (secretlint), dependencias con fallas conocidas, tamaños de archivos y carpetas, el
comentario de cabecera, los enlaces de `docs/`, la lógica fuera de las vistas y el peso del arranque.

## Escala

Un proceso alcanza de sobra para una persona y unos diez tickets por mes. Lo que vive en memoria del
servidor (las sesiones ya vistas, los canales abiertos, la cola de lecturas) obligaría a repensarlo
solo con varias copias del servidor, que no hacen falta.
