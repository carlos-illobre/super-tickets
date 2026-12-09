# Poner Supermercado en marcha en la VM

Supermercado corre en la VM de Oracle donde ya corre Ferrebress, con su propio usuario y su propio
Docker ([ADR-001](../technical/adr/ADR-001-hosting.md)). Estos pasos se hacen **una sola vez**. Después,
cada subida a `main` que pasa `pnpm check` se despliega sola.

Lo que hace falta tener a mano: la cuenta de GitHub dueña del repositorio, la cuenta de DuckDNS y
entrar a la VM con un usuario administrador (el mismo con el que se instaló Ferrebress).

## 1. El dominio en DuckDNS

1. Entrar a [duckdns.org](https://www.duckdns.org) con la cuenta de siempre. Esa cuenta (de Google o de
   GitHub) **tiene que tener la verificación en dos pasos**: quien maneja el dominio maneja la entrada
   a la aplicación.
2. En «sub domain» escribir `supermercado` y tocar **add domain**.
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
2. Con eso aparecen dos paquetes en GitHub: `supermercado-server` y `supermercado-web` (en el perfil,
   pestaña **Packages**).
3. Hacer **públicos** los dos, para que la VM los baje sin contraseña: entrar a cada uno →
   **Package settings** → al final, **Change visibility** → **Public** → escribir el nombre para
   confirmar. Las imágenes no tienen ningún secreto: las claves viven solo en la VM.

## 4. Instalar en la VM

Entrar a la VM con el usuario administrador y correr:

```bash
git clone https://github.com/carlos-illobre/supermercado.git
cd supermercado
NTFY_TOPIC=<el nombre del paso 2> bash deploy/oracle/install.sh
```

`install.sh` hace todo lo demás y muestra cada paso con un ✓:

- crea el usuario `supermercado`, sin privilegios, con su propio Docker;
- copia los scripts de despliegue y el compose;
- arma el `.env` (genera la contraseña de la base sin mostrarla, pone el dominio y el puerto 8092);
- arranca el servicio que escucha los avisos, que baja la última versión;
- suma el dominio al proxy de la máquina (`/etc/caddy/sitios/supermercado.caddy`) y lo recarga;
- comprueba que `https://supermercado.duckdns.org/api/health` responda con las cabeceras de seguridad.

La primera vez puede tardar unos minutos (baja las imágenes). Si se corta con ✗, el mensaje dice qué
falta; se arregla y se vuelve a correr: no pisa lo que ya estaba.

Si dice que `supermercado` no tiene rango en `/etc/subuid`, agregárselo y volver a correr:

```bash
sudo usermod --add-subuids 300000-365535 --add-subgids 300000-365535 supermercado
```

(elegir un rango que no se pise con los que ya están en `/etc/subuid`).

Al final, anotar la fila de Supermercado en `/etc/caddy/sitios/README.md`:
`supermercado.duckdns.org → 127.0.0.1:8092, usuario supermercado`.

## 5. Probar en el celular

1. Abrir `https://supermercado.duckdns.org` en el celular.
2. Tiene que verse Inicio con el nombre de la aplicación y el selector de día y noche, en el tema del
   celular. Tocar el selector cambia el tema; al volver a abrir, queda el elegido.
3. Instalarla: en Chrome, menú → **Agregar a la pantalla principal**; en el iPhone, Compartir →
   **Agregar a inicio**. El ícono es el del ticket naranja.

## 6. Entrar con Google

Para entrar hace falta un «cliente OAuth» de Google: le dice a Google que
`https://supermercado.duckdns.org` puede mostrar el botón «Acceder con Google». Se hace una sola vez,
con la cuenta de Google de Carlos. Hasta que estén las dos variables del final, la versión nueva no
arranca y la VM se queda con la anterior (lo dice `journalctl --user -u supermercado-deploy`).

### El cliente en Google Cloud

1. Entrar a [console.cloud.google.com](https://console.cloud.google.com) con la cuenta de Google de
   Carlos (la misma con la que va a entrar a Supermercado).
2. Arriba a la izquierda, en el selector de proyectos, **Proyecto nuevo**. Nombre: `Supermercado`.
   **Crear**, y elegirlo en el selector.
3. En el menú (☰), **Google Auth Platform** (en algunas cuentas aparece como **APIs y servicios →
   Pantalla de consentimiento de OAuth**). Si pide empezar, **Comenzar** y completar:
   - **Nombre de la aplicación:** `Supermercado`.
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
   - **Nombre:** `Supermercado web`.
   - **Orígenes autorizados de JavaScript:** **Agregar URI** y escribir exactamente
     `https://supermercado.duckdns.org` (sin barra al final).
   - **URI de redireccionamiento autorizados:** ninguno, se deja vacío.
   - **Crear**.
6. Copiar el **ID de cliente** (termina en `.apps.googleusercontent.com`). El «secreto del cliente» no
   se usa: no hace falta guardarlo.

### Las variables en la VM

1. Entrar como el usuario de Supermercado (ver «Si algo no anda») y abrir el `.env`:

   ```bash
   nano ~/supermercado/.env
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

1. En la computadora, abrir `https://supermercado.duckdns.org`: aparece «Acceder con Google». Entrar
   con la cuenta de Carlos: se ve Inicio.
2. En el celular, abrir la misma dirección y entrar con Google: pregunta «¿Usar la huella en este
   celular?». Con **Sí** y la huella, la próxima vez entra con la huella sin pasar por Google.
3. Con otra cuenta de Google (si hay una a mano) tiene que decir «Esta cuenta no puede entrar a
   Supermercado».

## Si algo no anda

Entrar como el usuario de Supermercado:

```bash
sudo -iu supermercado
export DOCKER_HOST=unix:///run/user/$(id -u)/docker.sock
cd ~/supermercado
```

Y desde ahí:

```bash
./deploy.sh                                   # bajar ya la última versión, sin esperar un aviso
./deploy.sh <commit>                          # volver a una versión anterior
docker compose ps                             # cómo están los contenedores
docker compose logs --tail 100 server         # lo último que dijo el servidor
journalctl --user -u supermercado-deploy      # qué hizo el servicio de despliegue
```

Un despliegue que no queda sano vuelve solo a la versión anterior.

Cuando cambian `deploy.sh`, `listen.sh`, el compose o el servicio en el repositorio, se hace
`git pull` en la copia del administrador y se vuelve a correr `install.sh` con el mismo `NTFY_TOPIC`.
