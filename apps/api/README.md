# API Mini Kanban — NestJS / Prisma / PostgreSQL

API REST du test technique Mini Kanban. Elle expose les membres de l'équipe et
le CRUD complet des tâches, avec validation, filtres et règles métier.

La documentation globale (installation des deux dépôts, fonctionnalités,
justifications) se trouve dans le [`README.md`](../../README.md) à la racine du
dépôt backend.

---

## Stack

- NestJS 12 (Express)
- Prisma 7 + `@prisma/adapter-pg`
- PostgreSQL
- `class-validator` / `class-transformer`
- `@nestjs/swagger` (OpenAPI 3)
- Jest + Supertest + `ts-jest`
- `oxlint`

---

## Démarrage rapide

```bash
npm install                       # exécute aussi prisma generate
cp .env.example .env              # adapter DATABASE_URL
createdb mini_kanban              # si la base n'existe pas encore
npm run prisma:migrate            # applique prisma/migrations
npm run prisma:seed               # insère les 4 membres d'exemple
npm run start:dev                 # http://localhost:3001
```

> **Docker** : à la racine du dépôt backend, `docker compose up --build` démarre
> PostgreSQL, l'API (migrations + seed automatiques) et le frontend. Voir la
> section « Lancement avec Docker » du [README global](../../README.md#11-lancement-avec-docker).

Variables d'environnement :

| Variable | Défaut / exemple | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/mini_kanban?schema=public` | Connexion PostgreSQL |
| `PORT` | `3001` | Port HTTP |
| `CORS_ORIGIN` | `http://localhost:3000` | Origines autorisées (CSV) |

Scripts utiles :

```bash
npm run build             # nest build (prisma generate en prebuild)
npm run start:dev         # watch mode
npm run start:prod        # node dist/main
npm run prisma:generate
npm run prisma:migrate
npm run prisma:deploy     # migrations en production
npm run prisma:seed
npm run prisma:studio
npm test                  # tests unitaires
npm run test:e2e          # tests E2E (faux Prisma, sans PostgreSQL)
npm run lint
npm run format
```

> Le fichier `mini_kanban.sql` contient le schéma complet et les données
> initiales. Il peut être exécuté directement avec `psql` en alternative aux
> migrations Prisma.

---

## Architecture

```text
prisma/
├── schema.prisma          # modèles + enums
├── migrations/            # migration initiale versionnée
└── seed.ts                # membres d'exemple (upsert idempotent)

src/
├── main.ts                # ValidationPipe global + CORS + port
├── app.module.ts          # assemblage des modules
├── prisma/
│   ├── prisma.module.ts   # module global
│   └── prisma.service.ts  # PrismaClient + adapter pg + lifecycle
├── health/
│   ├── health.module.ts
│   └── health.controller.ts
├── users/
│   ├── users.module.ts
│   ├── users.controller.ts
│   └── users.service.ts
└── tasks/
    ├── tasks.module.ts
    ├── tasks.controller.ts
    ├── tasks.service.ts
    ├── dto/
    │   ├── create-task.dto.ts
    │   ├── update-task.dto.ts
    │   ├── change-status.dto.ts
    │   ├── update-assignee.dto.ts
    │   └── task-query.dto.ts
    └── tasks.service.spec.ts
```

Règle de conception : les contrôleurs ne contiennent aucune requête Prisma. Les
règles métier (statut par défaut, vérification de l'existence d'un membre) sont
dans les services.

---

## Règles métier

- Une tâche créée démarre toujours avec le statut `TODO`.
- La priorité vaut `MEDIUM` par défaut.
- La description est facultative (`null`).
- Une tâche peut ne pas avoir de responsable (`assigneeId: null`).
- Affecter un membre inexistant renvoie `400 Bad Request`.
- Supprimer une tâche supprime réellement la ligne (`204 No Content`).
- Supprimer un membre (hors périmètre API) met `assigneeId` à `NULL` grâce à
  `ON DELETE SET NULL`.
- `updatedAt` est automatiquement actualisé par Prisma.

---

## Validation

Le `ValidationPipe` est déclaré dans `src/main.ts` :

```ts
new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
```

Conséquences :

- Les propriétés inconnues sont rejetées (`400`).
- Les champs sont transformés vers les types attendus.
- `PATCH /tasks/:id` refuse `assigneeId` : l'affectation passe uniquement par la
  route dédiée.
- `PATCH /tasks/:id/assignee` accepte explicitement `null` pour désaffecter.

---

## API

| Méthode | Route | Succès |
|---|---|---|
| `GET` | `/health` | `200` |
| `GET` | `/users` | `200` |
| `GET` | `/users/:id` | `200` / `404` |
| `GET` | `/tasks` | `200` |
| `GET` | `/tasks/:id` | `200` / `404` |
| `POST` | `/tasks` | `201` |
| `PATCH` | `/tasks/:id` | `200` |
| `PATCH` | `/tasks/:id/status` | `200` |
| `PATCH` | `/tasks/:id/assignee` | `200` |
| `DELETE` | `/tasks/:id` | `204` |

### `GET /health`

Réponse exacte attendue par le sujet :

```json
{ "status": "ok", "ref": "mangue-42" }
```

### Documentation OpenAPI (Swagger)

Swagger est servi directement par l'API, sans service supplémentaire :

- UI interactive : <http://localhost:3001/docs>
- Contrat OpenAPI brut : <http://localhost:3001/docs-json>

La configuration (titre, version, tags) est dans `src/main.ts`, via
`DocumentBuilder` et `SwaggerModule`. Les schémas viennent des décorateurs
`@ApiProperty` / `@ApiPropertyOptional` des DTO (types, `enum`, exemples,
`maxLength`, `format: uuid`) et les routes de `@ApiTags`, `@ApiOperation`,
`@ApiParam` et `@ApiResponse` / `@ApiNotFoundResponse` / `@ApiNoContentResponse`
des contrôleurs. `GET /` (route d'exemple du squelette Nest) est masqué avec
`@ApiExcludeEndpoint`.

> L'UI est servie depuis `swagger-ui-dist`, embarqué par `@nestjs/swagger` :
> aucun CDN n'est nécessaire. En Docker, l'URL reste
> `http://localhost:3001/docs`, mais l'image doit être reconstruite
> (`docker compose up --build`) pour embarquer le nouveau code.

### Filtres `GET /tasks`

- `status` : `TODO`, `IN_PROGRESS` ou `DONE`.
- `assigneeId` : UUID du membre.
- `search` : recherche insensible à la casse sur le titre.

Les filtres sont combinés avec un **ET**.

---

## Tests

```bash
npm test
npm run test:e2e
```

- `TasksService` : création avec valeurs par défaut, refus d'un membre inconnu,
  construction des filtres, changement de statut, désaffectation, `404`.
- E2E : `GET /health`, `GET /users`, parcours complet
  `POST -> GET -> PATCH status -> DELETE -> 404`, validation `400`.
- Le test E2E remplace `PrismaService` par un faux en mémoire : il s'exécute
  sans PostgreSQL et reste donc utilisable en CI.

---

## Choix techniques

- **Prisma 7 avec `prisma-client` et `PrismaPg`** : client typé et adaptateur
  PostgreSQL sans moteur Rust séparé.
- **Client généré dans `src/generated/prisma`** : il reste dans le `rootDir` du
  build Nest, ce qui conserve `dist/main.js`.
- **Seed idempotent** : UUID fixes + `upsert`, rejouable sans doublons.
- **ENUM PostgreSQL** : évite les statuts incohérents et documente le contrat.
- **Index** sur `status`, `assignee_id`, `(status, assignee_id)` et `created_at`.

---

## Temps passé et limites

Implémentation estimée : environ 3 h de travail effectif (base, API, tests,
documentation). Limites assumées : pas d'authentification ni de gestion des
utilisateurs (hors périmètre), pas de pagination serveur.

L'utilisation d'outils IA est déclarée dans le README global. Chaque fichier a
été relu et validé par les commandes de build, lint et tests ci-dessus.
