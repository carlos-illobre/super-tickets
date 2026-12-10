#!/usr/bin/env bash
#
# Instala Super Tickets en la VM de Oracle, o lo pone al día si ya está (ADR-001, copiado de
# Ferrebress): el usuario sin privilegios con su Docker, los scripts de despliegue, el .env, el
# servicio que escucha los avisos y el sitio en el proxy de la máquina. Se puede volver a correr:
# no pisa lo que ya está configurado (el .env y su contraseña quedan como estaban).
#
# Lo corre un administrador con sudo, desde una copia del repositorio (docs/operations/deploy.md):
#
#   NTFY_TOPIC=... bash deploy/oracle/install.sh
set -euo pipefail

USER_NAME=super-tickets
DOMAIN=super-tickets.duckdns.org
WEB_PORT=8092
HERE=$(cd "$(dirname "$0")" && pwd)

step() { printf '\n\033[1m▶ %s\033[0m\n' "$1"; }
ok() { printf '  \033[0;32m✓\033[0m %s\n' "$1"; }
fail() { printf '  \033[0;31m✗ %s\033[0m\n' "$1" >&2; exit 1; }

[ "$(id -u)" -ne 0 ] || fail "correr con un usuario administrador, no como root (usa sudo adentro)"
: "${NTFY_TOPIC:?falta NTFY_TOPIC}"
for tool in dockerd-rootless-setuptool.sh caddy curl openssl; do
    command -v "$tool" >/dev/null || fail "falta $tool en la máquina"
done
sudo -v

# Lo que corre como el usuario de Super Tickets, con su systemd y su Docker. El script va por la
# entrada estándar (bash -s): `sudo -i` rompe los comandos de varias líneas.
as_user() {
    local uid home; uid=$(id -u "$USER_NAME"); home=$(getent passwd "$USER_NAME" | cut -d: -f6)
    sudo -u "$USER_NAME" env HOME="$home" XDG_RUNTIME_DIR="/run/user/$uid" \
        DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$uid/bus" \
        DOCKER_HOST="unix:///run/user/$uid/docker.sock" PATH="$home/bin:/usr/local/bin:/usr/bin:/bin" \
        "$@" bash -s
}

step "El usuario $USER_NAME"
id "$USER_NAME" >/dev/null 2>&1 || sudo useradd --create-home --shell /bin/bash "$USER_NAME"
sudo loginctl enable-linger "$USER_NAME"
grep -q "^$USER_NAME:" /etc/subuid && grep -q "^$USER_NAME:" /etc/subgid \
    || fail "$USER_NAME no tiene rango en /etc/subuid o /etc/subgid"
for _ in $(seq 1 10); do [ -S "/run/user/$(id -u "$USER_NAME")/bus" ] && break; sleep 1; done
ok "existe, con linger y sus rangos"

step "Su Docker sin privilegios"
as_user <<'FIN'
set -euo pipefail
cd ~
if ! docker info >/dev/null 2>&1 </dev/null; then
    dockerd-rootless-setuptool.sh install </dev/null >/dev/null
fi
docker info >/dev/null </dev/null
docker buildx version >/dev/null </dev/null
FIN
ok "anda, con buildx"

step "Los scripts, el compose y el servicio"
home=$(getent passwd "$USER_NAME" | cut -d: -f6)
sudo install -d -o "$USER_NAME" -m 700 "$home/super-tickets"
sudo install -d -o "$USER_NAME" "$home/.config" "$home/.config/systemd" "$home/.config/systemd/user"
sudo install -o "$USER_NAME" -m 755 "$HERE/deploy.sh" "$HERE/listen.sh" "$home/super-tickets/"
sudo install -o "$USER_NAME" -m 644 "$HERE/../compose.yml" "$home/super-tickets/"
sudo install -o "$USER_NAME" -m 644 "$HERE/super-tickets-deploy.service" "$home/.config/systemd/user/"
ok "copiados"

step "La configuración"
# Parte del .env que haya (o de .env.example) y completa solo lo que sigue vacío: lo ya
# configurado no se pisa. La contraseña de la base se genera acá y no se muestra. Las variables de
# las entregas que todavía no llegaron quedan vacías hasta que su entrega diga cómo llenarlas.
env_file="$home/super-tickets/.env"
current=$(sudo cat "$env_file" 2>/dev/null || cat "$HERE/../../.env.example")
unset_value() { grep -q "^$1=$" <<<"$current"; }
fill() { unset_value "$1" && current=$(sed "s|^$1=$|$1=$2|" <<<"$current") || true; }
# Una variable que el .env de una instalación anterior no tiene: se agrega vacía, para llenarla.
add_missing() { grep -q "^$1=" <<<"$current" || current=$(printf '%s\n%s=\n' "$current" "$1"); }
if unset_value POSTGRES_PASSWORD; then
    password=$(openssl rand -hex 24)
    fill POSTGRES_PASSWORD "$password"
    # La contraseña es la recién generada, no una escrita acá.
    fill DATABASE_URL "postgres://super_tickets:$password@db/super_tickets" # secretlint-disable-line
fi
fill PUBLIC_ORIGIN "https://$DOMAIN"
fill WEB_PORT "$WEB_PORT"
# El modelo que lee los tickets (ADR-010), si no se elige en Configuración.
fill RECEIPT_READER_MODEL claude-haiku-5-5
# La clave maestra de los servicios (ADR-018): 32 bytes al azar, generada acá y sin mostrarla. Si ya
# hay una, no se toca: cambiarla deja ilegible lo guardado en Configuración.
add_missing SERVICES_MASTER_KEY
fill SERVICES_MASTER_KEY "$(openssl rand -base64 32)"
printf '%s\n' "$current" | sudo install -o "$USER_NAME" -m 600 /dev/stdin "$env_file"
printf 'NTFY_TOPIC=%s\n' "$NTFY_TOPIC" | sudo install -o "$USER_NAME" -m 600 /dev/stdin "$home/super-tickets/deploy.env"
ok ".env y deploy.env al día, con permisos 600"

step "El servicio de despliegue"
as_user <<'FIN'
set -euo pipefail
systemctl --user daemon-reload </dev/null
systemctl --user enable super-tickets-deploy.service </dev/null >/dev/null 2>&1
systemctl --user restart super-tickets-deploy.service </dev/null
systemctl --user is-active --quiet super-tickets-deploy.service </dev/null
FIN
ok "corriendo"

step "El sitio en el proxy de la máquina"
sudo install -m 644 "$HERE/machine-proxy/super-tickets.caddy" /etc/caddy/sitios/super-tickets.caddy
sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 \
    || fail "la configuración de Caddy no valida; no se recargó"
sudo systemctl reload caddy
ok "instalado y Caddy recargado"

step "Comprobación (puede tardar unos minutos: baja las imágenes)"
for _ in $(seq 1 60); do
    health=$(curl -sf "https://$DOMAIN/api/health" || true)
    [ -n "$health" ] && break
    sleep 5
done
[ -n "$health" ] || fail "https://$DOMAIN/api/health no responde; mirá: sudo -u $USER_NAME journalctl --user -u super-tickets-deploy"
ok "https://$DOMAIN/api/health → $health"
headers=$(curl -sI "https://$DOMAIN/")
grep -qi '^content-security-policy:' <<<"$headers" && grep -qi '^strict-transport-security:' <<<"$headers" \
    || fail "faltan las cabeceras de seguridad en https://$DOMAIN/"
ok "cabeceras de seguridad presentes"

cat <<FIN

Listo. Si es la primera vez, anotá la fila de Super Tickets en /etc/caddy/sitios/README.md
($DOMAIN → 127.0.0.1:$WEB_PORT, usuario $USER_NAME).
FIN
