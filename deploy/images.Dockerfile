# syntax=docker/dockerfile:1
# El contenedor `images` (ADR-011): sharp y poppler, sin el código del servidor. Se construye desde
# la raíz del repositorio con solo packages/images y sus dependencias. Corre sin red hacia afuera,
# sin el .env, con el disco de solo lectura y sin privilegios (compose.yml).
FROM node:24-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53 AS dependencies
WORKDIR /repo
ENV NODE_EXTRA_CA_CERTS=/run/secrets/ca
RUN --mount=type=secret,id=ca,required=false npm install --global pnpm@10.28.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/images/package.json packages/images/
RUN --mount=type=secret,id=ca,required=false \
    pnpm install --frozen-lockfile --prod --filter @carlos-illobre/images

FROM node:24-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53
# poppler-utils trae pdfinfo y pdftoppm, para los PDF de los mails. Detrás de un proxy, el
# certificado extra vale solo para esta bajada.
RUN --mount=type=secret,id=ca,required=false \
    cat /etc/ssl/certs/ca-certificates.crt /run/secrets/ca > /tmp/ca.crt 2>/dev/null; \
    SSL_CERT_FILE=/tmp/ca.crt apk add --no-cache poppler-utils && rm -f /tmp/ca.crt
WORKDIR /repo
COPY --from=dependencies /repo ./
COPY packages/images packages/images
ENV NODE_ENV=production
USER node
EXPOSE 3100
HEALTHCHECK --interval=10s --timeout=3s --retries=6 \
  CMD wget -qO- http://127.0.0.1:3100/health >/dev/null || exit 1
CMD ["node", "packages/images/src/worker-entry.ts"]
