# VoltFM production image (self-hosted, replaces the Vercel deployment).
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# NEXT_PUBLIC_* values are baked into the browser bundle at build time.
ARG NEXT_PUBLIC_SITE_URL=https://voltfm.xyz
ARG NEXT_PUBLIC_RADIO_STATION=
ARG NEXT_PUBLIC_RADIO_STREAM_URL=
ARG NEXT_PUBLIC_DISCORD_URL=
ARG NEXT_PUBLIC_RADIO_EMBED=
ENV NEXT_TELEMETRY_DISABLED=1
# placeholders so modules that read these at import time can load during next build; the real values come from .env at runtime
ENV MONGODB_URI=mongodb://build-placeholder:27017 BETTER_AUTH_SECRET=build-only-placeholder-not-used-at-runtime BETTER_AUTH_URL=https://voltfm.xyz
RUN for v in NEXT_PUBLIC_RADIO_STATION NEXT_PUBLIC_RADIO_STREAM_URL NEXT_PUBLIC_DISCORD_URL NEXT_PUBLIC_RADIO_EMBED; do \
      eval "[ -n \"\$$v\" ] || unset $v"; done; \
    npm run build

# Wartungs-Skripte (migrate, make-admin, seed …) als fertige Einzeldateien, damit das End-Image
# weder tsx noch alle node_modules braucht. Aufruf im Container: node tools/migrate.mjs
RUN ./node_modules/.bin/esbuild scripts/migrate.mts scripts/make-admin.mts scripts/seed.mts scripts/seed-categories.mts       scripts/seed-relaunch.mts scripts/hosts-status.mts scripts/artikel.mts       --bundle --platform=node --target=node22 --format=esm --outdir=tools --out-extension:.js=.mjs       --banner:js="import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);"       --external:kerberos --external:@mongodb-js/zstd --external:@aws-sdk/credential-providers --external:gcp-metadata       --external:snappy --external:socks --external:aws4 --external:mongodb-client-encryption --log-level=warning

# Laufzeit: nur .next/standalone (server.js + die wirklich gebrauchten Pakete), statische Dateien und die Skripte.
# Klein halten – Ziel unter 1 GB (vorher 2,3 GB mit allen node_modules).
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/tools ./tools
USER node
EXPOSE 3000
CMD ["node", "server.js"]
