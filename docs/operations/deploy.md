# Poner Super Tickets en marcha en la VM

Super Tickets corre en la VM de Oracle donde ya corre Ferrebress, con su propio usuario y su propio
Docker ([ADR-001](../technical/adr/ADR-001-hosting.md)). Estos pasos se hacen **una sola vez**. Después,
cada subida a `main` que pasa `pnpm check` se despliega sola.

Lo que hace falta tener a mano: la cuenta de GitHub dueña del repositorio, la cuenta de DuckDNS y
entrar a la VM con un usuario administrador (el mismo con el que se instaló Ferrebress).

## 1. El dominio en DuckDNS

1. Entrar a [duckdns.org](https://www.duckdns.org) con la cuenta de siempre. Esa cuenta (de Google o de
   GitHub) **tiene que tener la verificación en dos pasos**: quien maneja el dominio maneja la entrada
   a la aplicación.
2. En «sub domain» escribir `super-tickets` y tocar **add domain**.
3. En la fila nueva, en «current ip», poner la IP pública de la VM (la misma que tiene el dominio de
   Ferrebress) y tocar **update ip**.

## 2. El canal de avisos en GitHub

GitHub le avisa a la VM que hay una versión nueva por un canal de [ntfy.sh](https://ntfy.sh). El
nombre del canal es como una contraseña: el que lo sabe puede mandar avisos (que solo hacen que la VM
le pregunte a GitHub, así que no es grave, pero mejor que nadie lo sepa).

1. Inventar un nombre al azar, largo, por ejemplo con `openssl rand -hex 16` en cualquier
   computadora. Anotarlo: se usa también en el paso 4.
2. En GitHub, en el repositorio: **Settings → Secrets and variables → Actions → New repository
   secret**.
3. Nombre: `NTFY_TOPIC`. Valor: el nombre inventado. **Add secret**.

Si este secreto falta, el despliegue igual termina bien: publica las imágenes y avisa en el resumen
que la VM no se enteró. En ese caso, la versión nueva se baja a mano (ver «Si algo no anda»).

## 3. La primera versión publicada

1. Subir `main` (lo hace el agente). En GitHub, en **Actions**, tienen que terminar bien
   **Control** y después **Despliegue**.
2. Con eso aparecen tres paquetes en GitHub: `super-tickets-server`, `super-tickets-web` y
   `super-tickets-images` (en el perfil, pestaña **Packages**).
3. Hacer **públicos** los tres, para que la VM los baje sin contraseña: entrar a cada uno →
   **Package settings** → al final, **Change visibility** → **Public** → escribir el nombre para
   confirmar. Las imágenes no tienen ningún secreto: las claves viven solo en la VM.

## 4. Instalar en la VM

Si en la VM quedó una instalación vieja, primero hay que quitarla (ver «Quitar una
instalación vieja», al final): usa el mismo puerto y el mismo dominio.

Entrar a la VM con el usuario administrador y correr:

```bash
git clone https://github.com/carlos-illobre/super-tickets.git
cd super-tickets
NTFY_TOPIC=<el nombre del paso 2> bash deploy/oracle/install.sh
```

`install.sh` hace todo lo demás y muestra cada paso con un ✓:

- crea el usuario `super-tickets`, sin privilegios, con su propio Docker;
- copia los scripts de despliegue y el compose;
- arma el `.env` (genera la contraseña de la base y la clave maestra de los servicios sin mostrarlas,
  pone el dominio y el puerto 8092);
- arranca el servicio que escucha los avisos, que baja la última versión;
- suma el dominio al proxy de la máquina (`/etc/caddy/sitios/super-tickets.caddy`) y lo recarga;
- comprueba que `https://super-tickets.duckdns.org/api/health` responda con las cabeceras de seguridad.

La primera vez puede tardar unos minutos (baja las imágenes). Si se corta con ✗, el mensaje dice qué
falta; se arregla y se vuelve a correr: no pisa lo que ya estaba.

Si dice que `super-tickets` no tiene rango en `/etc/subuid`, agregárselo y volver a correr:

```bash
sudo usermod --add-subuids 300000-365535 --add-subgids 300000-365535 super-tickets
```

(elegir un rango que no se pise con los que ya están en `/etc/subuid`).

Al final, anotar la fila de Super Tickets en `/etc/caddy/sitios/README.md`:
`super-tickets.duckdns.org → 127.0.0.1:8092, usuario super-tickets`.

## 5. Probar en el celular

1. Abrir `https://super-tickets.duckdns.org` en el celular.
2. Tiene que verse Inicio con el nombre de la aplicación y el selector de día y noche, en el tema del
   celular. Tocar el selector cambia el tema; al volver a abrir, queda el elegido.
3. Instalarla: en Chrome, menú → **Agregar a la pantalla principal**; en el iPhone, Compartir →
   **Agregar a inicio**. El ícono es el del ticket naranja.

## 6. Entrar con Google

Para entrar hace falta un «cliente OAuth» de Google: le dice a Google que
`https://super-tickets.duckdns.org` puede mostrar el botón «Acceder con Google». Se hace una sola vez,
con la cuenta de Google de Carlos. Hasta que estén las dos variables del final, la versión nueva no
arranca y la VM se queda con la anterior (lo dice `journalctl --user -u super-tickets-deploy`).

### El cliente en Google Cloud

1. Entrar a [console.cloud.google.com](https://console.cloud.google.com) con la cuenta de Google de
   Carlos (la misma con la que va a entrar a Super Tickets).
2. Arriba a la izquierda, en el selector de proyectos, **Proyecto nuevo**. Nombre: `Super Tickets`.
   **Crear**, y elegirlo en el selector.
3. En el menú (☰), **Google Auth Platform** (en algunas cuentas aparece como **APIs y servicios →
   Pantalla de consentimiento de OAuth**). Si pide empezar, **Comenzar** y completar:
   - **Nombre de la aplicación:** `Super Tickets`.
   - **Correo de asistencia:** el de Carlos.
   - **Público:** **Externo**.
   - **Información de contacto:** el correo de Carlos.
   - Aceptar la política y **Crear**.
4. En **Público** (Audience), con el estado **Prueba** (Testing): en **Usuarios de prueba**, **Agregar
   usuarios** y poner la cuenta de Carlos. Así, aunque alguien copie el botón, Google no deja entrar a
   ninguna otra cuenta. No hace falta publicar la aplicación ni pedir verificación: solo usa el nombre
   y el correo.
5. En **Clientes**, **Crear cliente**:
   - **Tipo de aplicación:** **Aplicación web**.
   - **Nombre:** `Super Tickets web`.
   - **Orígenes autorizados de JavaScript:** **Agregar URI** y escribir exactamente
     `https://super-tickets.duckdns.org` (sin barra al final).
   - **URI de redireccionamiento autorizados:** ninguno, se deja vacío.
   - **Crear**.
6. Copiar el **ID de cliente** (termina en `.apps.googleusercontent.com`). El «secreto del cliente» no
   se usa: no hace falta guardarlo.

### Las variables en la VM

1. Entrar como el usuario de Super Tickets (ver «Si algo no anda») y abrir el `.env`:

   ```bash
   nano ~/super-tickets/.env
   ```

2. Buscar estas dos líneas (si no están, agregarlas al final) y completarlas:

   ```text
   GOOGLE_CLIENT_ID=<el ID de cliente del paso 6>
   OWNER_GOOGLE_EMAIL=<la cuenta de Google de Carlos>
   ```

   El correo va solo acá: no se escribe en el repositorio ni en ningún otro lado. Guardar con
   Ctrl+O, Enter, y salir con Ctrl+X.
3. Bajar la última versión: `./deploy.sh`.

### Probar

1. En la computadora, abrir `https://super-tickets.duckdns.org`: aparece «Acceder con Google». Entrar
   con la cuenta de Carlos: se ve Inicio.
2. En el celular, abrir la misma dirección y entrar con Google: pregunta «¿Usar la huella en este
   celular?». Con **Sí** y la huella, la próxima vez entra con la huella sin pasar por Google.
3. Con otra cuenta de Google (si hay una a mano) tiene que decir «Esta cuenta no puede entrar a
   Super Tickets».

## 7. Leer tickets con la IA

Los tickets los lee Claude, la IA de Anthropic ([ADR-010](../technical/adr/ADR-010-ai-reader.md)). La
aplicación no pone tope al gasto: el tope está en la cuenta de Anthropic. Se hace una sola vez, con la
cuenta de Carlos. Sin la clave, la aplicación anda igual, pero cada ticket queda «No se pudo leer:
falta configurar la clave de la IA: cargala en Configuración».

### La cuenta y el gasto

1. Entrar a [console.anthropic.com](https://console.anthropic.com) (crear la cuenta si no está),
   con la verificación en dos pasos.
2. En **Billing**, cargar un **saldo prepago** (unos pocos dólares alcanzan para cientos de tickets:
   cada lectura cuesta alrededor de US$ 0,001 a US$ 0,01).
3. En **Billing**, dejar **apagada la recarga automática** (Auto reload). Así, si el saldo se acaba, la
   lectura falla con «La cuenta de la IA no tiene saldo: cargale saldo y tocá Reintentar» y no se
   cobra nada más.
4. En **Limits**, poner un **límite de gasto mensual** (Spend limit) para la organización, por ejemplo
   US$ 5.
5. En **API keys**, **Create Key**. Nombre: `Super Tickets`. Copiar la clave (empieza con `sk-ant-`):
   se ve una sola vez.

### La clave en la aplicación

1. En el celular, abrir Super Tickets → **Más** → **Configuración** y bajar hasta **Servicios**.
2. Tocar **La IA que lee los tickets**.
3. En **Clave de Anthropic**, pegar la clave del paso 5. La clave no se vuelve a ver: después solo
   aparecen sus últimos cuatro caracteres. Dejar el modelo en **Haiku 5.5**.
4. Tocar **Probar**: tiene que decir «Anda». No cuesta nada.
5. Tocar **Guardar** y poner la huella (en un celular sin la huella, o en la computadora, se pide
   entrar de nuevo con Google). Aparece «Se guardó la IA», y la próxima lectura ya la usa: no hay que
   reiniciar nada.

La clave va solo ahí: nunca en el repositorio, ni en un mail, ni en un chat. Si Configuración dice
«Para guardar desde acá falta un paso en el servidor», ver «La clave maestra de los servicios», más
abajo.

Si la clave ya estaba en el `.env` de la VM (`ANTHROPIC_API_KEY`), sigue valiendo y Configuración
dice «Del servidor»; cargarla desde la aplicación la reemplaza, y se puede borrar del `.env` cuando se
quiera.

### Grabar las respuestas del juego de prueba

Las pruebas repiten las respuestas de la IA al ticket de Diarco de `tests/receipts/`. Las de ahora
están armadas a mano (dicen `"handMade": true`); hay que reemplazarlas por las de verdad. Llama dos
veces a la IA y cuesta alrededor de US$ 0,01. En la computadora, con el repositorio al día y Node 24:

```bash
ANTHROPIC_API_KEY=<la clave> pnpm receipts:record diarco-barrio-2026-12-06
pnpm receipts:compare
```

La clave se escribe en el comando, no en un archivo. `receipts:compare` tiene que decir «Datos
acertados» y «Tickets sin error» con lo que leyó el modelo; si algo no coincide con lo esperado, lo
lista. Después, subir los dos archivos de `tests/receipts/diarco-barrio-2026-12-06/recorded/` (lo
puede hacer el agente). Para medir otro modelo antes de cambiarlo en Configuración:
`ANTHROPIC_API_KEY=<la clave> pnpm receipts:compare --live --model <modelo>` (llama de verdad y
cuesta).

### Probar

1. En el celular, tocar «Cargar ticket», sacarle una foto a un ticket y tocar «Leer ticket».
2. En Inicio aparece «Leyendo…» con sus tres pasos, que se van tildando, y al terminar «Para
   revisar» con el comercio y el total (guardarlo solo llega con la entrega 4).
3. En Más, Configuración: «Lo que cuesta leer tickets» dice el gasto del mes; tocándolo, cada
   lectura con su costo.
4. Sin conexión (modo avión), «Cargar ticket» se apaga y dice por qué.
5. Sin saldo: con la clave de un saldo en cero, el ticket queda «No se pudo leer: la cuenta de la IA
   no tiene saldo…» con «Reintentar»; después de cargar saldo, «Reintentar» lo lee.

## 8. Los tickets por mail

Carlos reenvía el mail de un ticket a una casilla de Gmail que es solo de Super Tickets, y el servidor
lo toma de ahí ([ADR-013](../technical/adr/ADR-013-inbound-mail.md)). Se hace una sola vez. Sin estos
datos la aplicación anda igual, pero no recibe mails ni muestra la dirección.

### La casilla

1. En [accounts.google.com](https://accounts.google.com), con la sesión de Google cerrada (o en una
   ventana de incógnito), **Crear cuenta** → «Para uso personal». Un nombre que diga qué es, por
   ejemplo «Super Tickets». Anotar la dirección nueva: es la de los tickets.
2. En esa cuenta, **Seguridad** → **Verificación en 2 pasos**: activarla (con el celular de Carlos).
3. En **Seguridad**, buscar **Contraseñas de aplicaciones** (si no aparece, escribirlo en el buscador
   de la cuenta). Nombre: `Super Tickets`. **Crear**. Copiar las 16 letras, sin los espacios: se ven
   una sola vez.
4. No hace falta nada más en Gmail: el servidor la lee por IMAP, que Gmail tiene prendido. No
   reenviarle a esta casilla nada que no sea un ticket: cada mail que llega se lee y después va a la
   Papelera.

### Los datos en la aplicación

1. En el celular, abrir Super Tickets → **Más** → **Configuración** → **Servicios** → **Los tickets
   por mail**.
2. Completar:
   - **Servidor de la casilla:** `imap.gmail.com`;
   - **Casilla:** la dirección de la casilla del paso 1;
   - **Contraseña de aplicación:** las 16 letras del paso 3, sin espacios (después solo se ven sus
     últimos cuatro caracteres);
   - **Dirección de los tickets:** la misma dirección de la casilla;
   - **Tu dirección:** la dirección desde la que Carlos reenvía los tickets.
3. Tocar **Probar**: tiene que decir «Anda» (entró a la casilla).
4. Tocar **Guardar** y poner la huella (o entrar de nuevo con Google). Aparece «Se guardaron los
   datos del mail»: el servidor se conecta solo a la casilla, sin reiniciar nada, y la dirección
   aparece en **Tickets por mail**.

Solo se aceptan los mails que llegan desde **Tu dirección**, firmados por su proveedor (Gmail, por
ejemplo, los firma siempre); los de cualquier otra dirección se tiran sin leerlos. La contraseña va
solo ahí: nunca en el repositorio, ni en un mail, ni en un chat. Si estos datos ya estaban en el
`.env` de la VM (`MAILBOX_*`, `RECEIPTS_ADDRESS`, `OWNER_MAIL_ADDRESS`), siguen valiendo y
Configuración dice «Del servidor».

### Probar

1. Con la aplicación cerrada, desde **Tu dirección**, buscar el mail de un ticket
   (uno con el PDF, o con la foto) y **Reenviar** a la dirección de la casilla.
2. Esperar un minuto y abrir la aplicación: aparece el aviso «Guardada: …» con «Ver» (o, si no
   cierra, el ticket «Para revisar» en Inicio, con «por mail»).
3. Desde otra dirección (otra cuenta de mail), mandar un mail a la casilla: no aparece nada en la
   aplicación, y el mail queda en la Papelera de la casilla.
4. Mandar desde la dirección de Carlos un mail sin ticket (por ejemplo, la foto de otra cosa): queda
   «No se pudo leer este ticket: el mail no trae un ticket», con «Descartar».

## 9. La clave maestra de los servicios

Lo que se carga en Configuración → Servicios (la clave de la IA y los datos de la casilla) se guarda
en la base protegido con una clave maestra que vive solo en el `.env` de la VM
(`SERVICES_MASTER_KEY`, [ADR-018](../technical/adr/ADR-018-services-settings.md)). Una copia de la
base sin el `.env` no alcanza para leerlos.

`install.sh` la genera sola, sin mostrarla. En una instalación anterior a los servicios, hay que
volver a correrlo una vez, como administrador y desde la copia del repositorio al día:

```bash
cd super-tickets && git pull
NTFY_TOPIC=<el mismo nombre del paso 2> bash deploy/oracle/install.sh
```

Agrega `SERVICES_MASTER_KEY` al `.env` sin tocar lo demás y baja la última versión. Hasta que se
corre, Configuración muestra los servicios pero dice «Para guardar desde acá falta un paso en el
servidor».

**No cambiar ni borrar** `SERVICES_MASTER_KEY`: lo guardado en Configuración deja de poder leerse,
el servidor vuelve a usar lo del `.env` (si hay) y hay que cargar todo de nuevo desde la aplicación.
Si se pierde el `.env`, pasa lo mismo.

## Si algo no anda

Entrar como el usuario de Super Tickets:

```bash
sudo -iu super-tickets
export DOCKER_HOST=unix:///run/user/$(id -u)/docker.sock
cd ~/super-tickets
```

Y desde ahí:

```bash
./deploy.sh                                   # bajar ya la última versión, sin esperar un aviso
./deploy.sh <commit>                          # volver a una versión anterior
docker compose ps                             # cómo están los contenedores
docker compose logs --tail 100 server         # lo último que dijo el servidor
journalctl --user -u super-tickets-deploy     # qué hizo el servicio de despliegue
```

Un despliegue que no queda sano vuelve solo a la versión anterior.

Cuando cambian `deploy.sh`, `listen.sh`, el compose o el servicio en el repositorio, se hace
`git pull` en la copia del administrador y se vuelve a correr `install.sh` con el mismo `NTFY_TOPIC`.

## Quitar una instalación vieja

Si en la VM está la instalación de `supermercado` (su usuario, su carpeta `~/supermercado`, su
servicio y su sitio de Caddy), se quita así, entrando con el usuario administrador. Se pierden sus
datos: la base y las fotos se borran con los contenedores.

1. Como administrador, parar el servicio de despliegue y bajar los contenedores con sus datos. Sin
   `sudo -i`, que escapa los `$` de los comandos:

   ```bash
   uid=$(id -u supermercado)
   as_old() { sudo -u supermercado env HOME=/home/supermercado XDG_RUNTIME_DIR=/run/user/$uid \
       DOCKER_HOST=unix:///run/user/$uid/docker.sock "$@"; }
   as_old systemctl --user disable --now supermercado-deploy.service
   as_old docker compose --project-directory /home/supermercado/supermercado down -v
   as_old docker volume ls -q      # no tiene que mostrar ningún supermercado_*
   as_old systemctl --user disable --now docker.service
   ```

2. Ya como administrador, borrar el usuario y su carpeta personal (con todo lo que tenía adentro):

   ```bash
   sudo loginctl disable-linger supermercado
   sudo pkill -KILL -u supermercado || true
   sudo userdel -r supermercado
   ```

   Si dice que no encontró su casilla de correo (`mail spool`), no importa.

3. Liberar su rango en `/etc/subuid` y `/etc/subgid` (queda para `super-tickets`):

   ```bash
   sudo sed -i '/^supermercado:/d' /etc/subuid /etc/subgid
   grep '^supermercado:' /etc/subuid /etc/subgid
   ```

   El `grep` no tiene que mostrar nada.

4. Sacar su sitio del proxy de la máquina y recargarlo:

   ```bash
   sudo rm /etc/caddy/sitios/supermercado.caddy
   sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   sudo systemctl reload caddy
   ```

   Y borrar su fila de `/etc/caddy/sitios/README.md` (`sudo nano /etc/caddy/sitios/README.md`).

5. Borrar la copia del repositorio que usó el administrador para instalarla:

   ```bash
   rm -rf ~/supermercado
   ```

Después se sigue con «4. Instalar en la VM».
