# Mini Kanban — Test technique Full-Stack

Application de gestion de tâches sous forme de tableau Kanban, composée de deux
dépôts frères :

| Dossier | Rôle | Stack |
|---|---|---|
| `mini-kanban_backend/apps/api` | API REST | NestJS 12, Prisma 7, PostgreSQL |
| `mini-kanban_frontend/apps/web` | Interface utilisateur | Next.js 16 (App Router), React 19, TypeScript, Zustand, Tailwind CSS |

---

## 1. Fonctionnalités

- Création, modification et suppression de tâches (avec confirmation).
- Trois colonnes Kanban : **À faire** (`TODO`), **En cours** (`IN_PROGRESS`),
  **Terminé** (`DONE`).
- Déplacement optimiste des tâches entre les colonnes, avec rollback en cas
  d'échec de l'API.
- Affectation / désaffectation d'une tâche à un membre de l'équipe.
- Gestion des priorités : `LOW`, `MEDIUM`, `HIGH`.
- Recherche par titre et filtrage par membre dans l'interface ; l'API expose
  également le filtre par statut.
- Compteur de tâches par colonne.
- États de chargement (skeleton), liste vide, erreurs et validation des
  formulaires.
- Interface responsive (mobile, tablette, desktop).

---

## 2. Principes d'architecture

### Backend NestJS

Architecture modulaire en couches :

```
Controller  -> reçoit la requête HTTP et retourne la réponse
DTO         -> valide et normalise les données entrantes
Service     -> contient les règles métier
Prisma      -> accès typé à PostgreSQL
```

Un `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`)
protège toutes les routes. Les erreurs métier sont traduites en exceptions HTTP
(`400`, `404`, `500`).

### Frontend Next.js

- `src/app/page.tsx` reste un **Server Component** ; `TaskBoard` est le Client
  Component qui porte les interactions.
- **Zustand** centralise l'état métier : tâches, utilisateurs, filtres, modale.
- Les listes filtrées sont **dérivées par sélecteurs** : elles ne sont jamais
  stockées en double.
- Le client API est isolé dans `src/lib/api-client.ts`.

### Base de données

Deux tables (`users`, `tasks`) et deux énumérations (`TaskStatus`,
`TaskPriority`). La relation `tasks.assignee_id -> users.id` est facultative et
utilise `ON DELETE SET NULL`.

---

## 3. Prérequis

- Node.js **20.19+** ou **22.12+** (testé avec Node 24).
- npm 10+.
- PostgreSQL 15+ (PostgreSQL 17 recommandé).

---

## 4. Installation

### 4.1. Backend

```bash
cd mini-kanban_backend/apps/api
npm install
```

Créer la base PostgreSQL :

```bash
createdb mini_kanban
# ou avec psql :
# CREATE DATABASE mini_kanban;
```

Configurer l'environnement :

```bash
cp .env.example .env
# adapter DATABASE_URL à votre instance locale
```

Variables utilisées :

| Variable | Exemple | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/mini_kanban?schema=public` | Connexion PostgreSQL |
| `PORT` | `3001` | Port d'écoute de l'API |
| `CORS_ORIGIN` | `http://localhost:3000` | Origines autorisées, séparées par des virgules |

Appliquer les migrations et le seed :

```bash
npm run prisma:generate
npm run prisma:migrate   # applique prisma/migrations
npm run prisma:seed      # insère les membres de l'équipe
```

Lancer l'API :

```bash
npm run start:dev
# API disponible sur http://localhost:3001
```

### 4.2. Frontend

```bash
cd mini-kanban_frontend/apps/web
npm install
cp .env.example .env
npm run dev
# Interface disponible sur http://localhost:3000
```

Variable utilisée :

| Variable | Exemple |
|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` |

---

## 5. Modèle de données

```
users
├── id          UUID PK
├── name        VARCHAR(100) NOT NULL
└── created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()

tasks
├── id          UUID PK
├── title       VARCHAR(150) NOT NULL
├── description TEXT NULL
├── status      TaskStatus   NOT NULL DEFAULT 'TODO'
├── priority    TaskPriority NOT NULL DEFAULT 'MEDIUM'
├── assignee_id UUID NULL -> users.id ON DELETE SET NULL
├── created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
└── updated_at  TIMESTAMPTZ NOT NULL
```

Le script SQL complet, commenté et idempotent, est disponible dans
`apps/api/mini_kanban.sql`.

---

## 6. API REST

Base URL : `http://localhost:3001`

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/health` | Vérifie l'état de l'API |
| `GET` | `/users` | Liste les membres |
| `GET` | `/users/:id` | Détail d'un membre |
| `GET` | `/tasks` | Liste les tâches (filtres) |
| `GET` | `/tasks/:id` | Détail d'une tâche |
| `POST` | `/tasks` | Crée une tâche (`201`) |
| `PATCH` | `/tasks/:id` | Modifie titre / description / priorité |
| `PATCH` | `/tasks/:id/status` | Change le statut |
| `PATCH` | `/tasks/:id/assignee` | Affecte ou désaffecte |
| `DELETE` | `/tasks/:id` | Supprime une tâche (`204`) |

### Contrat de santé (attendu par le sujet)

```http
GET /health
```

```json
{ "status": "ok", "ref": "mangue-42" }
```

### Filtres de `GET /tasks`

```http
GET /tasks?status=TODO&assigneeId=uuid&search=connexion
```

Les filtres sont combinés avec une logique **ET**. La recherche est insensible
à la casse (`ILIKE` / `mode: insensitive`).

### Créer une tâche

```http
POST /tasks
Content-Type: application/json

{
  "title": "Développer la page de connexion",
  "description": "Créer le formulaire et connecter l'API",
  "priority": "HIGH",
  "assigneeId": "00000000-0000-4000-8000-000000000001"
}
```

Sans `priority`, la tâche est créée avec `MEDIUM`. Sans `assigneeId`, elle n'est
affectée à personne. Le statut initial est toujours `TODO`.

### Déplacer une tâche

```http
PATCH /tasks/:id/status
{ "status": "IN_PROGRESS" }
```

### Désaffecter une tâche

```http
PATCH /tasks/:id/assignee
{ "assigneeId": null }
```

---

## 7. Tests

### Backend

```bash
cd mini-kanban_backend/apps/api
npm test        # tests unitaires
npm run test:e2e
npm run lint
```

- 3+ tests unitaires `TasksService` (valeurs par défaut, filtres, changement de
  statut, affectation, 404).
- 1 test E2E du parcours complet (health, création, lecture, déplacement,
  suppression, validation) exécuté avec un **faux Prisma en mémoire** : il ne
  dépend donc pas d'une base PostgreSQL.
- Lint `oxlint` sans erreur.

### Frontend

```bash
cd mini-kanban_frontend/apps/web
npm test
npm run lint
npm run build
```

- Tests du store Zustand : mise à jour optimiste, rollback, sélecteurs dérivés.
- Tests du composant `TaskCard` : titre, priorité, membre, état sans membre,
  changement de statut.

---

## 8. Choix techniques

| Choix | Justification |
|---|---|
| PostgreSQL + Prisma | Modèle relationnel, typage fort, migrations versionnées, ENUM et UUID natifs |
| Architecture modulaire NestJS | Séparation Controller / DTO / Service / Prisma, testabilité et évolution |
| DTO + `class-validator` | Validation centralisée des entrées et messages d'erreur cohérents |
| API REST | Contrat simple et adapté à un CRUD de tâches |
| Zustand | État global léger, actions typées, sélecteurs dérivés |
| Optimistic UI | Réactivité immédiate du Kanban, rollback si l'API échoue |
| Filtrage client | Volume faible ; l'API conserve néanmoins ses propres filtres |

---

## 9. Limites et améliorations futures

- Pas d'authentification : le périmètre du sujet ne la demande pas.
- Pas de drag & drop avancé (`dnd-kit`) : le déplacement se fait via un sélecteur
  de statut, accessible au clavier. Le drag & drop est un bonus possible.
- Pas de pagination serveur.
- Docker Compose est fourni pour lancer PostgreSQL, l'API et le frontend (voir
  section 11).

Pistes d'amélioration : ajouter `dnd-kit`, la persistance des filtres dans
l'URL, Swagger, une pagination/tri serveur et des tests d'intégration Prisma
contre une base de test dédiée.

### Temps réellement passé

Environ **5 h 30** au total : environ 3 h pour l'API (base, routes, tests,
documentation), 2 h pour l'interface et 30 min pour l'intégration, Docker et la
vérification finale.

---

## 10. Utilisation d'outils IA

Une assistance IA a été utilisée pour structurer l'architecture, générer une
partie du code et rédiger cette documentation. Chaque fichier a été relu,
adapté au projet et validé par les commandes de build, de lint et de tests
documentées ci-dessus. L'objectif est de pouvoir expliquer et défendre chaque
choix technique lors de l'entretien.

---

## 11. Lancement avec Docker

Le dépôt backend contient un `docker-compose.yml` qui démarre **PostgreSQL,
l'API NestJS et le frontend Next.js**. Le dépôt frontend doit se trouver à côté
du dépôt backend :

```text
<parent>/
├── mini-kanban_backend/
└── mini-kanban_frontend/
```

### Démarrage

```bash
cd mini-kanban_backend
docker compose up --build
```

Au premier démarrage, le conteneur `api` :

1. attend que PostgreSQL soit prêt (`healthcheck`) ;
2. applique les migrations (`prisma migrate deploy`) ;
3. insère les 4 membres d'exemple (`prisma db seed`, idempotent) ;
4. lance NestJS sur `http://localhost:3001`.

| Service | URL | Description |
|---|---|---|
| `web` | http://localhost:3000 | Interface Kanban |
| `api` | http://localhost:3001 | API REST (`/health`, `/tasks`, `/users`) |
| `db` | `localhost:5433` | PostgreSQL 17 |

### Commandes utiles

```bash
docker compose ps              # état des conteneurs
docker compose logs -f api  
docker compose up -d         # logs de l'API
docker compose down               # arrêt
docker compose down -v            # arrêt + suppression des données PostgreSQL
```

### Personnalisation

Les variables suivantes peuvent être définies dans un `.env` à la racine du
dépôt backend (ou en variables d'environnement) :

| Variable | Défaut |
|---|---|
| `API_PORT` | `3001` |
| `WEB_PORT` | `3000` |
| `POSTGRES_PORT` | `5433` |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `postgres` / `postgres` / `mini_kanban` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` |
| `CORS_ORIGIN` | `http://localhost:3000` |
| `WEB_CONTEXT` | `../mini-kanban_frontend/apps/web` |

> Le port hôte PostgreSQL est **5433** par défaut afin de ne pas entrer en
> conflit avec une installation locale sur 5432. L'API utilise toujours
> `db:5432` en interne. Pour exposer la base sur 5432, arrêtez le service local
> puis définissez `POSTGRES_PORT=5432`.

> `NEXT_PUBLIC_API_URL` est injectée **au build** de l'image frontend. Si vous
> changez le port ou l'hôte de l'API, reconstruisez l'image :
> `docker compose build web && docker compose up`.

Pour ne lancer que la base et l'API :

```bash
docker compose up --build db api
```

### Sans Docker

Les instructions d'installation locale des sections 4.1 et 4.2 restent
valables.

### lancement Swagger lien
- UI interactive_ : [](http://localhost:3001/docs)<http://localhost:3001/docs>

- Contrat OpenAPI brut: [](http://localhost:3001/docs-json)<http://localhost:3001/docs-json>
