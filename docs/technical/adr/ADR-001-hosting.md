# ADR-001: Dónde corre y cómo se despliega

**Estado:** propuesto. Lo confirma Carlos.

## Contexto

Lo que la aplicación necesita de dónde se aloja, sacado de la constitución y los capítulos:

1. **Un servidor propio:** la clave de la IA nunca llega al celular (08 · «Lo que no está acá»), y la
   lectura de un ticket sigue aunque la aplicación se oculte o se cierre (00 · R3.7), hasta 2 minutos
   (02 · R5.3).
2. **Recibir tickets por mail** en una dirección de Supermercado y aceptar solo los que reenvía
   Carlos (03 · R3.2), sin que alcance con mirar el campo From.
3. **Entrar con Google y con la huella** (WebAuthn), una sola cuenta, sesiones (01).
4. **Una base de datos con copias** fuera de la máquina (constitución, VI).
5. **Armar la copia chica** de cada foto o página, en blanco y negro (03 · R6.2): achicar imágenes y
   pasar un PDF a imagen.
6. **Costo cero** (constitución, VII), **HTTPS siempre** (VI), una sola persona.
7. **Reutilizar lo de Ferrebress** y probarlo para que Ferrebress lo adopte (IX): Ferrebress corre en
   Node, con PostgreSQL y Docker, en una VM de la capa gratuita de Oracle (ARM, hasta 4 núcleos y
   24 GB) que comparte con otras aplicaciones detrás de un proxy Caddy común (su ADR-011 y ADR-014).

## Opciones comparadas

| Necesidad | **VM de Oracle, junto a Ferrebress** | GitHub Pages solo | Cloudflare Pages + Workers + D1 + R2 + Email Routing |
|---|---|---|---|
| 1. Servidor y clave de la IA | Sí, un proceso Node | **No hay servidor:** la clave tendría que estar en el celular | Sí, la clave como secreto del Worker. Pero lo que sigue después de responder tiene tope (`waitUntil`, unos 30 s): una lectura de 2 minutos pide Durable Objects o Queues |
| 2. Mail entrante | Un buzón gratuito leído por IMAP (ADR-013); o un servidor SMTP propio | No | Email Routing con un Email Worker: nativo y cómodo. **Exige un dominio propio** administrado por Cloudflare (unos US$ 10 por año): un subdominio gratuito (DuckDNS) no sirve |
| 3. Google y huella | Sí, como Ferrebress | Solo del lado del navegador: sin servidor no se puede verificar el pase ni guardar la sesión | Sí: `jose` y SimpleWebAuthn corren en Workers |
| 4. Base y copias | PostgreSQL, `pg_dump` cifrado todas las noches a Object Storage de Oracle (20 GB gratis) (ADR-015) | No hay base | D1 (SQLite) con recuperación a un momento de los últimos días; la copia propia hay que armarla igual |
| 5. Copia chica, PDF a imagen | sharp y poppler en un contenedor aislado, como las fotos de Ferrebress (su ADR-023) | No | Sin sharp ni poppler; en WebAssembly no entra en los 10 ms de CPU del plan gratuito. Habría que armar la copia en el celular, y los PDF del mail quedarían sin copia |
| 6. Costo y HTTPS | Cero; HTTPS con el proxy de la máquina y un subdominio de DuckDNS | Cero; HTTPS | Cero más el dominio; HTTPS |
| 7. Reutilizar Ferrebress | Todo: Node, Hono, Kysely, PostgreSQL, PGlite en las pruebas, el compose, el despliegue | Nada | Hono sí; Kysely con D1 y sin PGlite; ni el compose ni el contenedor de imágenes. Los paquetes probados acá servirían menos para Ferrebress, que corre en Node |
| Lo que se pierde | Depende de una VM compartida: si Oracle la reclama por inactividad o se cae, se caen las dos aplicaciones | — | Una cuenta y un proveedor más; límites del plan gratuito que cambian |

**GitHub Pages solo no alcanza** porque es un sitio de archivos fijos: no tiene dónde guardar la clave
de la IA, ni la base, ni la sesión, ni recibir mails. Para que alcanzara le faltaría un servidor en
otro lado; y con un servidor en otro lado, servir la aplicación desde Pages solo agrega pedidos entre
dos dominios (cookies de terceros, CORS) sin ganar nada: el Caddy del servidor ya sirve los archivos.
Pages sigue sirviendo la maqueta, como hoy.

**Otras plataformas gratuitas** con funciones (Vercel, Netlify, Supabase, Render, Firebase) se
descartaron por lo mismo que Cloudflare y por algo más: topes de 10 a 60 s por pedido, bases que se
pausan a la semana sin uso o se borran al mes, sin correo entrante, o el plan gratuito sin salida a
internet desde las funciones.

## Decisión (propuesta)

**La VM de Oracle donde corre Ferrebress**, como otra aplicación de la máquina, igual que Ferrebress:

- Su propio usuario de la máquina, sin privilegios, con su propio Docker sin privilegios.
- Un Docker Compose propio (`deploy/compose.yml`) con `web` (Caddy con la aplicación), `server`,
  `db` (PostgreSQL 17), `images` (sharp y poppler, sin red hacia afuera ni claves) y `backup`. CI arma
  cuatro imágenes: `web`, `server`, `images` y `backup`.
- Su Caddy escucha solo en `127.0.0.1` (8092 en pruebas, 8093 en producción). El proxy de la máquina
  le pasa sus dominios con un archivo propio (`/etc/caddy/sitios/supermercado.caddy`), que instala
  un administrador una vez. No abre ningún puerto nuevo hacia adentro: el mail se lee hacia afuera
  (ADR-013).
- Dominios de DuckDNS: `supermercado-pruebas.duckdns.org` y, cuando exista producción,
  `supermercado.duckdns.org`. La huella queda atada al dominio (WebAuthn): cambiar de dominio después
  obliga a habilitarla de nuevo.
- **El despliegue, copiado de Ferrebress** (su ADR-014): en cada subida a `main`, GitHub corre `pnpm
  check`; si pasa, arma las imágenes para ARM, las publica en GitHub Container Registry y manda un
  aviso vacío a un canal de ntfy.sh. En la máquina, un servicio de usuario escucha ese canal (solo
  una conexión saliente), le pregunta a GitHub el último commit de su rama, baja el compose de ese
  commit, fija las imágenes por su huella, levanta y vuelve a la versión anterior si no queda sana.
- **Dos ambientes:** pruebas, desde `main`, y producción, desde una rama `production` que se promueve
  a pedido de Carlos. Cada uno con su base, su buzón y su `.env`. Mientras no exista producción,
  Carlos prueba en el de pruebas.

## Consecuencias

- Costo cero, y todo lo de Ferrebress se usa tal cual: es la mejor prueba de que los paquetes le
  sirven.
- Lo que depende de esta VM va en `deploy/oracle/` (instalar, desplegar, el archivo del proxy); el
  resto de `deploy/` sirve en cualquier lado. Llevar Supermercado a otra nube es cambiar esa carpeta.
- Supermercado y Ferrebress comparten la máquina: cada contenedor tiene su tope de memoria (servidor
  512 MB, base 256 MB, `images` 512 MB) y `images`, además, de procesador (un núcleo) y de procesos,
  para que uno no tumbe al otro; los registros de cada servicio tienen tope (10 MB por 3 archivos,
  como en Ferrebress), así nada llena el disco común.
- **Cada contenedor recibe solo sus variables,** listadas en el compose, no el `.env` entero: el
  servidor no tiene las llaves del bucket, `backup` no tiene la clave de la IA ni la del buzón, e
  `images` y `web` no tienen ninguna. Las imágenes de terceros (PostgreSQL, Caddy) se fijan por su
  huella (`@sha256:…`), como en Ferrebress.
- **El servidor tiene 2 minutos y medio para apagarse** (`stop_grace_period`), así un despliegue
  espera a que termine la lectura en curso (ADR-003).
- **Quien maneja el dominio maneja la entrada:** con la cuenta de DuckDNS se puede apuntar el
  dominio a otra máquina, sacarle un certificado y usar ahí la huella y el botón de Google, que
  están atados al dominio. La cuenta de DuckDNS (que se entra con una cuenta de Google o GitHub de
  Carlos) tiene que tener la verificación en dos pasos; su token vive solo en la VM.
- Si la VM se pierde, se pierden las dos aplicaciones hasta reinstalar; los datos de Supermercado
  vuelven de la copia de Object Storage (ADR-015).
- Si algún día Carlos compra un dominio, el mail puede pasar a Cloudflare Email Routing sin tocar el
  resto (ADR-013).
