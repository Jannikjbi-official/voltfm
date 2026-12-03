# VoltFM Zentrale – schlankes Image (Alpine): nur Node, ffmpeg und die Produktions-Pakete.
# Stufe 1: Pakete installieren (ohne Dev-Abhängigkeiten, ohne npm-Cache im Ergebnis)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# Stufe 2: Laufzeit auf reinem Alpine – Node aus den Alpine-Paketen (ohne npm/yarn) und ffmpeg
# für den Stream (MP3 → Opus). Nutzer „node“ mit UID/GID 1000 wie im offiziellen Node-Image.
FROM alpine:3.22
RUN apk add --no-cache nodejs ffmpeg ca-certificates && addgroup -g 1000 -S node && adduser -u 1000 -S -G node node
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json bot.mjs ./
USER node
ENV NODE_ENV=production
CMD ["node", "bot.mjs"]
