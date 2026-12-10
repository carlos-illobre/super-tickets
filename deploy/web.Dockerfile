# syntax=docker/dockerfile:1
# El Caddy de Super Tickets con la aplicación adentro (ADR-001, ADR-005). Se construye desde la raíz:
# primero se arma la aplicación con Vite y después se copia a Caddy. Las imágenes base van por su
# huella, así una etiqueta movida no cambia lo que se arma; para actualizarlas se cambia la huella
# (docker pull y docker image inspect).
FROM node:24-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53 AS app
WORKDIR /repo
# Un certificado extra solo si se construye detrás de un proxy (las sesiones en la nube); va como
# secreto, así no queda en ninguna capa.
ENV NODE_EXTRA_CA_CERTS=/run/secrets/ca
# git, para bajar el selector nocturno, que viene de su repositorio fijado por commit (ADR-014).
RUN apk add --no-cache git
RUN --mount=type=secret,id=ca,required=false npm install --global pnpm@10.28.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY src/shared/package.json src/shared/
COPY src/app/package.json src/app/
# Las capas que sirven para otros proyectos (ADR-008): son chicas, van enteras.
COPY packages packages
RUN --mount=type=secret,id=ca,required=false \
    GIT_SSL_CAINFO=$([ -f /run/secrets/ca ] && echo /run/secrets/ca || echo /etc/ssl/certs/ca-certificates.crt) \
    pnpm install --frozen-lockfile --filter @super-tickets/app...
COPY tsconfig.base.json ./
COPY src/shared src/shared
COPY src/app src/app
RUN pnpm --filter @super-tickets/app build

FROM caddy:2.11-alpine@sha256:eb4d35b7452d1ab6171fbdbe8d9275b2301dad6dad92115d91e19fb9b24d510f
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=app /repo/src/app/dist /srv
EXPOSE 80
