# syntax=docker/dockerfile:1

# Image volontairement simple : les devDependencies (Prisma CLI + tsx) restent
# présentes afin d'appliquer les migrations et de lancer le seed au démarrage.
FROM node:24-bookworm-slim

WORKDIR /app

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
RUN npm ci

# 2. Code source + build NestJS (le prebuild regénère le client Prisma).
COPY src ./src
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3001

# 3. Migrations versionnées, seed idempotent, puis démarrage de l'API.
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node dist/main"]
