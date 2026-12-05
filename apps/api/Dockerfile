# syntax=docker/dockerfile:1

# Image volontairement simple : les devDependencies (Prisma CLI + tsx) restent
# présentes afin d'appliquer les migrations et de lancer le seed au démarrage.
FROM node:24-bookworm-slim

WORKDIR /app

# Réseau instable (Docker Desktop, proxy d'entreprise, Wi-Fi) : sans ces
# réglages, un unique `ECONNRESET` interrompt `npm ci` et fait échouer tout le
# build. On augmente donc le nombre de tentatives, les timeouts et on limite les
# connexions simultanées, qui sont la principale cause des coupures.
ENV npm_config_fetch_retries=8 \
    npm_config_fetch_retry_mintimeout=20000 \
    npm_config_fetch_retry_maxtimeout=180000 \
    npm_config_fetch_timeout=600000 \
    npm_config_maxsockets=4 \
    npm_config_audit=false \
    npm_config_fund=false

# Prisma a besoin d'OpenSSL sur l'image Debian slim.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# 1. Dépendances. Le `postinstall` du projet exécute `prisma generate`, donc le
#    schéma, la configuration Prisma et le tsconfig doivent être copiés avant
#    `npm ci`.
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma7.config.ts tsconfig.json tsconfig.build.json nest-cli.json ./
#    - `--mount=type=cache` conserve le cache npm entre deux builds : une
#      coupure réseau reprend au lieu de retélécharger tous les paquets.
#    - La boucle relance `npm ci` jusqu'à 3 fois ; comme `npm ci` repart d'un
#      `node_modules` vide, une nouvelle tentative est toujours sûre.
RUN --mount=type=cache,target=/root/.npm \
    attempt=1; \
    until npm ci --no-audit --no-fund; do \
        if [ "$attempt" -ge 3 ]; then \
            echo "npm ci a échoué après ${attempt} tentatives (réseau)." >&2; \
            exit 1; \
        fi; \
        attempt=$((attempt + 1)); \
        echo "npm ci a échoué, nouvelle tentative ${attempt}/3 dans 5s..." >&2; \
        sleep 5; \
    done

# 2. Code source + build NestJS (le prebuild regénère le client Prisma).
COPY src ./src
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3001

# 3. Migrations versionnées, seed idempotent, puis démarrage de l'API.
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node dist/main"]
