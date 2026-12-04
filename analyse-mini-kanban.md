# Analyse technique complète – Mini tableau de tâches Kanban

> **Projet :** Test technique – Mini tableau de tâches  
> **Stack imposée :** Next.js, NestJS, TypeScript, Zustand et Prisma  
> **Base de données recommandée :** PostgreSQL  
> **Durée visée par le sujet :** 4 à 6 heures, avec un rendu sous 2 jours

---

## Sommaire

1. [Compréhension du projet et du métier](#1-compréhension-du-projet-et-du-métier)
2. [Conception de la base de données PostgreSQL](#2-conception-de-la-base-de-données-postgresql)
3. [Conception du backend – NestJS](#3-conception-du-backend--nestjs)
4. [Conception du frontend – Nextjs et Zustand](#4-conception-du-frontend--nextjs-et-zustand)
5. [Méthodes et choix techniques à justifier](#5-méthodes-et-choix-techniques-à-justifier)
6. [Méthode de développement et organisation du travail](#6-méthode-de-développement-et-organisation-du-travail)
7. [Méthode de test](#7-méthode-de-test)
8. [Structure finale du dépôt Git](#8-structure-finale-du-dépôt-git)
9. [Fonctionnalités obligatoires et facultatives](#9-fonctionnalités-obligatoires-et-facultatives)
10. [Erreurs d'architecture à éviter](#10-erreurs-darchitecture-à-éviter)
11. [Texte de justification technique pour le README](#11-texte-de-justification-technique-pour-le-readme)
12. [Recommandation finale](#12-recommandation-finale)

---

# 1. Compréhension du projet et du métier

Après analyse du cahier des charges, le projet consiste à développer une petite application de gestion des tâches sous forme de tableau Kanban.

Le but de l'évaluation n'est pas de développer une application très complexe. Le recruteur veut surtout vérifier la qualité du code, la capacité à structurer un projet, la compréhension des règles métier et la capacité à justifier les choix techniques.

## 1.1. Stack technique

| Couche | Technologies |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript |
| Gestion d'état | Zustand |
| Backend | NestJS, TypeScript |
| Base de données | PostgreSQL |
| ORM | Prisma |
| Tests backend | Jest + Supertest |
| Tests frontend | Jest ou Vitest + Testing Library |
| Style | Tailwind CSS ou CSS Modules |

## 1.2. Les acteurs

Dans le périmètre demandé, il existe un seul type d'acteur fonctionnel : le membre de l'équipe.

| Acteur | Responsabilités |
|---|---|
| Membre de l'équipe | Peut être affecté à une tâche |
| Application | Permet de créer, modifier, supprimer et déplacer les tâches |
| Base de données | Conserve les tâches et les membres de l'équipe |

**Attention :** le cahier des charges demande une table des utilisateurs et quelques utilisateurs préenregistrés, mais ne demande ni authentification, ni inscription, ni écran de gestion des utilisateurs. Il ne faut donc pas développer un système complet de connexion ou de gestion des rôles.

## 1.3. Les fonctionnalités métier

Je découperais l'application en cinq grands métiers.

### Métier 1 – Gestion des tâches

- Créer une tâche.
- Consulter une tâche.
- Modifier son titre, sa description et sa priorité.
- Supprimer une tâche après confirmation.

### Métier 2 – Gestion du workflow Kanban

- Déplacer une tâche entre les colonnes.
- Modifier son statut.
- Afficher les tâches selon leur statut.
- Compter les tâches de chaque colonne.

### Métier 3 – Affectation des tâches

- Affecter une tâche à un membre.
- Modifier le membre responsable.
- Retirer l'affectation.
- Afficher le nom ou les initiales du membre.

### Métier 4 – Recherche et filtrage

- Rechercher une tâche par titre.
- Filtrer par statut.
- Filtrer par membre affecté.
- Combiner plusieurs filtres.

### Métier 5 – Consultation des membres

- Récupérer les membres de l'équipe.
- Afficher les membres disponibles dans le formulaire.
- Vérifier qu'un membre existe avant de lui affecter une tâche.

## 1.4. Fonctionnement du Kanban

L'application possède trois colonnes :

| Statut technique | Libellé affiché | Signification |
|---|---|---|
| `TODO` | À faire | Tâche en attente |
| `IN_PROGRESS` | En cours | Tâche en traitement |
| `DONE` | Terminé | Tâche achevée |

Exemple de fonctionnement :

1. Un membre crée une tâche : « Développer la page de connexion ».
2. La tâche est automatiquement placée dans « À faire ».
3. Elle est affectée à un membre de l'équipe.
4. Le membre commence le développement et déplace la tâche vers « En cours ».
5. Une fois le travail terminé, il la déplace vers « Terminé ».

Une tâche peut être déplacée dans les deux sens entre les trois colonnes. Le cahier des charges n'impose pas de transition stricte entre les statuts.

---

# 2. Conception de la base de données PostgreSQL

Je recommande une base relationnelle simple avec **deux tables principales** :

1. `users` : les membres de l'équipe.
2. `tasks` : les tâches du tableau Kanban.

Il n'est pas nécessaire de créer d'autres tables pour ce projet.

## 2.1. Modèle conceptuel des données (MCD)

```mermaid
erDiagram
    USERS ||--o{ TASKS : "est assigne a"

    USERS {
        UUID id PK
        VARCHAR name
        TIMESTAMPTZ created_at
    }

    TASKS {
        UUID id PK
        VARCHAR title
        TEXT description
        task_status status
        task_priority priority
        UUID assignee_id FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
```

### Explication de la relation

- Un utilisateur peut avoir plusieurs tâches.
- Une tâche peut être affectée à un seul utilisateur.
- Une tâche peut également ne posséder aucun utilisateur affecté.
- La relation est donc de type **1 à N**, avec une affectation facultative du côté de la tâche.

## 2.2. Table `users`

Cette table contient les membres de l'équipe disponibles pour l'affectation.

| Champ | Type PostgreSQL | Règle |
|---|---|---|
| `id` | UUID | Clé primaire |
| `name` | VARCHAR(100) | NOT NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |

Pourquoi conserver une table séparée ?

Parce qu'un membre peut être affecté à plusieurs tâches. Il serait incorrect de stocker directement le nom du membre dans chaque tâche.

Par exemple, si le nom d'un membre change, il suffit de modifier son enregistrement plutôt que de modifier toutes ses tâches.

### Initialisation des membres

Utiliser un fichier `seed.ts` avec Prisma pour insérer quelques membres au démarrage de la base.

Je recommande un `upsert` pour rendre le remplissage **idempotent** : exécuter plusieurs fois le seed ne doit pas créer de doublons.

Il n'est pas nécessaire de développer un CRUD complet des utilisateurs.

## 2.3. Table `tasks`

C'est la table centrale du projet.

| Champ | Type PostgreSQL | Règle |
|---|---|---|
| `id` | UUID | Clé primaire |
| `title` | VARCHAR(150) | NOT NULL |
| `description` | TEXT | NULL |
| `status` | ENUM | DEFAULT `TODO` |
| `priority` | ENUM | DEFAULT `MEDIUM` |
| `assignee_id` | UUID | Clé étrangère, NULL autorisé |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | Mis à jour automatiquement par Prisma |

### Énumération `TaskStatus`

| Valeur en base | Affichage frontend |
|---|---|
| `TODO` | À faire |
| `IN_PROGRESS` | En cours |
| `DONE` | Terminé |

### Énumération `TaskPriority`

| Valeur en base | Affichage frontend |
|---|---|
| `LOW` | Faible |
| `MEDIUM` | Moyenne |
| `HIGH` | Élevée |

Les niveaux de priorité sont une proposition de conception : le sujet impose une priorité, mais ne précise pas ses valeurs.

### Pourquoi utiliser ENUM ?

Les statuts et priorités représentent un ensemble fermé de valeurs.

Un ENUM permet d'éviter des données incohérentes comme :

- `ENCOURS`
- `EN_COURS`
- `en cours`
- `INPROGRESS`

On conserve une seule convention dans toute l'application.

## 2.4. Schéma Prisma recommandé

Voici une proposition de modèle à utiliser comme base du fichier `schema.prisma` :

```prisma
enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
}

model User {
  id        String   @id @default(uuid()) @db.Uuid
  name      String   @db.VarChar(100)

  tasks     Task[]   @relation("TaskAssignee")

  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  @@map("users")
}

model Task {
  id          String       @id @default(uuid()) @db.Uuid
  title       String       @db.VarChar(150)
  description String?      @db.Text

  status      TaskStatus   @default(TODO)
  priority    TaskPriority @default(MEDIUM)

  assigneeId  String?      @map("assignee_id") @db.Uuid

  assignee    User?        @relation(
    "TaskAssignee",
    fields: [assigneeId],
    references: [id],
    onDelete: SetNull
  )

  createdAt   DateTime     @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt   DateTime     @updatedAt @map("updated_at") @db.Timestamptz(3)

  @@index([status])
  @@index([assigneeId])
  @@index([status, assigneeId])
  @@index([createdAt])

  @@map("tasks")
}
```

Ce schéma est une proposition de modèle, à intégrer dans la configuration Prisma du projet.

## 2.5. Les règles métier de la base de données

| Situation | Comportement |
|---|---|
| Création d'une tâche | Statut `TODO` par défaut |
| Priorité non fournie | `MEDIUM` par défaut |
| Description absente | `NULL` autorisé |
| Tâche sans responsable | `assignee_id = NULL` |
| Responsable inexistant | Affectation refusée par le backend |
| Suppression d'un membre | Ses tâches restent présentes et deviennent non affectées |
| Suppression d'une tâche | Suppression réelle de l'enregistrement |
| Modification d'une tâche | `updated_at` actualisé |

### Pourquoi `ON DELETE SET NULL` ?

Imaginons qu'une tâche soit affectée à un membre. Si ce membre est retiré de la base, il ne faut pas supprimer automatiquement ses tâches.

La tâche doit rester disponible, mais sans responsable. C'est précisément le comportement de `ON DELETE SET NULL`.

### Pourquoi des index ?

Je recommande :

- Un index sur `status` pour retrouver rapidement les tâches d'une colonne.
- Un index sur `assignee_id` pour filtrer par membre.
- Un index composé sur `(status, assignee_id)` pour les filtres combinés.
- Un index sur `created_at` pour le classement chronologique.

Pour la recherche de sous-chaînes dans les titres, un index PostgreSQL classique ne suffit pas nécessairement. Sur un petit tableau, une recherche `ILIKE` convient. Une optimisation avec `pg_trgm` pourra être ajoutée si le volume devient important.

### Pourquoi ne pas ajouter d'autres tables ?

Le projet ne nécessite ni historique des tâches, ni commentaires, ni pièces jointes, ni équipes multiples, ni système de permissions. Ajouter ces éléments serait du surdéveloppement et ferait perdre du temps sur les exigences principales.

---

# 3. Conception du backend – NestJS

## 3.1. Architecture recommandée

Je recommande une **architecture modulaire en couches**, inspirée du MVC et de la séparation des responsabilités.

Je ne recommande pas une Clean Architecture ou une architecture hexagonale complète pour ce test : elles seraient possibles, mais leur mise en place demanderait davantage de temps et de fichiers sans apporter suffisamment de valeur à ce mini-projet.

### Structure des dossiers

```text
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── config/
│   │   └── configuration.ts
│   │
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   │
│   ├── health/
│   │   └── health.controller.ts
│   │
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.controller.ts
│   │   └── users.service.ts
│   │
│   ├── tasks/
│   │   ├── dto/
│   │   │   ├── create-task.dto.ts
│   │   │   ├── update-task.dto.ts
│   │   │   ├── change-status.dto.ts
│   │   │   └── task-query.dto.ts
│   │   │
│   │   ├── tasks.module.ts
│   │   ├── tasks.controller.ts
│   │   └── tasks.service.ts
│   │
│   └── common/
│       └── filters/
│
└── test/
    └── tasks.e2e-spec.ts
```

## 3.2. Le rôle de chaque couche

| Élément | Responsabilité |
|---|---|
| Controller | Reçoit les requêtes HTTP et retourne les réponses |
| DTO | Définit et valide les données entrantes |
| Service | Contient les règles métier |
| PrismaService | Gère les interactions avec PostgreSQL |
| Module | Organise et connecte les composants NestJS |
| Guard | Contrôle l'accès aux routes, lorsqu'une authentification est nécessaire |
| Filter | Uniformise la gestion des exceptions, si nécessaire |

Règle importante : **le Controller ne doit pas contenir les règles métier.**

### Flux d'une requête

```mermaid
flowchart TD
    A[Frontend Next.js] --> B[Requête HTTP]
    B --> C[TasksController]
    C --> D[Validation DTO]
    D --> E[TasksService]
    E --> F[PrismaService]
    F --> G[(PostgreSQL)]
    G --> F
    F --> E
    E --> C
    C --> H[Réponse HTTP]
    H --> A
```

Chaque couche a ainsi une responsabilité précise.

## 3.3. Les métiers et méthodes du backend

### A. `TasksService`

C'est le service métier principal.

| Méthode | Rôle métier |
|---|---|
| `create()` | Créer une nouvelle tâche |
| `findAll()` | Récupérer les tâches avec filtres |
| `findOne()` | Consulter une tâche par ID |
| `update()` | Modifier les informations d'une tâche |
| `changeStatus()` | Déplacer une tâche vers une autre colonne |
| `assign()` | Affecter ou désaffecter un membre |
| `remove()` | Supprimer une tâche |

Je conseille de séparer `changeStatus()` de `update()` pour isoler le fonctionnement du Kanban. Modifier le titre d'une tâche et changer son état sont deux opérations métier différentes.

### B. `UsersService`

| Méthode | Rôle |
|---|---|
| `findAll()` | Retourner les membres disponibles |
| `findOne()` | Vérifier qu'un membre existe |

Pas besoin de créer `createUser()`, `updateUser()` ou `deleteUser()` puisque ce n'est pas demandé.

## 3.4. Les routes REST recommandées

| Méthode HTTP | Route | Fonction |
|---|---|---|
| GET | `/health` | Vérifier l'état de l'API |
| GET | `/users` | Récupérer les membres |
| GET | `/tasks` | Lister et filtrer les tâches |
| GET | `/tasks/:id` | Consulter une tâche |
| POST | `/tasks` | Créer une tâche |
| PATCH | `/tasks/:id` | Modifier une tâche |
| PATCH | `/tasks/:id/status` | Changer son statut |
| PATCH | `/tasks/:id/assignee` | Modifier son responsable |
| DELETE | `/tasks/:id` | Supprimer une tâche |

Le découpage de l'affectation et du changement de statut est un choix architectural recommandé, et non une contrainte du cahier des charges.

### Exemple : création d'une tâche

Requête :

```http
POST /tasks
Content-Type: application/json
```

```json
{
  "title": "Développer la page de connexion",
  "description": "Créer le formulaire et connecter l'API",
  "priority": "HIGH",
  "assigneeId": "uuid-du-membre"
}
```

Réponse : `201 Created`

```json
{
  "id": "uuid-de-la-tache",
  "title": "Développer la page de connexion",
  "description": "Créer le formulaire et connecter l'API",
  "status": "TODO",
  "priority": "HIGH",
  "assigneeId": "uuid-du-membre",
  "assignee": {
    "id": "uuid-du-membre",
    "name": "Jean"
  }
}
```

### Exemple : déplacer une tâche

```http
PATCH /tasks/uuid-de-la-tache/status
Content-Type: application/json
```

```json
{
  "status": "IN_PROGRESS"
}
```

Le backend vérifie que la tâche existe et que le statut appartient bien à l'énumération autorisée.

### Exemple : désaffecter une tâche

```http
PATCH /tasks/uuid-de-la-tache/assignee
Content-Type: application/json
```

```json
{
  "assigneeId": null
}
```

La tâche reste dans le tableau, mais elle n'a plus de responsable.

### Exemple : filtrer les tâches

```http
GET /tasks?status=TODO&assigneeId=uuid&search=connexion
```

Les trois filtres peuvent être combinés avec une logique ET. Le backend doit rechercher les tâches :

- ayant le statut `TODO` ;
- affectées au membre indiqué ;
- dont le titre contient « connexion ».

## 3.5. Gestion des codes HTTP

Le cahier des charges demande notamment les codes HTTP `201`, `204`, `400` et `404`.

| Code | Utilisation |
|---|---|
| 200 OK | Lecture ou modification réussie |
| 201 Created | Création réussie |
| 204 No Content | Suppression réussie |
| 400 Bad Request | Données invalides |
| 404 Not Found | Tâche ou ressource inexistante |
| 500 Internal Server Error | Erreur serveur inattendue |

Pour la route de santé, le résultat doit être exactement :

```json
{
  "status": "ok",
  "ref": "mangue-42"
}
```

C'est une exigence explicite du document, à ne pas oublier.

## 3.6. Validation avec `class-validator`

C'est un point important de l'évaluation. Je recommande un `ValidationPipe` global dans `main.ts`.

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

Pourquoi ces options ?

| Option | Justification |
|---|---|
| `whitelist` | Retire les champs non déclarés dans le DTO |
| `forbidNonWhitelisted` | Refuse les propriétés inconnues |
| `transform` | Transforme les valeurs reçues vers les types attendus |

Exemple de DTO :

```typescript
export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;
}
```

Pour l'affectation facultative, le DTO dédié doit également autoriser explicitement `null` afin de pouvoir désaffecter une tâche.

Il faut aussi vérifier que le membre existe réellement. `@IsUUID()` vérifie uniquement la forme de l'identifiant, pas son existence en base.

## 3.7. Configuration CORS

Le frontend et le backend peuvent fonctionner sur deux ports différents.

Exemple :

- Frontend : `http://localhost:3000`
- Backend : `http://localhost:3001`

Le backend doit autoriser le domaine du frontend avec CORS. Je recommande de configurer l'origine via une variable d'environnement plutôt que de l'écrire en dur.

---

# 4. Conception du frontend – Next.js et Zustand

## 4.1. Architecture recommandée

Je recommande une organisation par fonctionnalités, avec une séparation entre composants, état global et accès API.

```text
apps/web/
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── globals.css
    │
    ├── components/
    │   ├── ui/
    │   │
    │   └── board/
    │       ├── TaskBoard.tsx
    │       ├── TaskColumn.tsx
    │       ├── TaskCard.tsx
    │       ├── TaskFormDialog.tsx
    │       ├── TaskFilters.tsx
    │       ├── DeleteTaskDialog.tsx
    │       ├── BoardLoading.tsx
    │       └── BoardEmpty.tsx
    │
    ├── store/
    │   └── task.store.ts
    │
    ├── lib/
    │   └── api-client.ts
    │
    ├── types/
    │   ├── task.types.ts
    │   └── user.types.ts
    │
    └── hooks/
        └── use-task-board.ts
```

## 4.2. Les composants et leurs métiers

| Composant | Responsabilité |
|---|---|
| `TaskBoard` | Afficher le tableau complet |
| `TaskColumn` | Afficher une colonne et son compteur |
| `TaskCard` | Afficher les informations d'une tâche |
| `TaskFormDialog` | Créer ou modifier une tâche |
| `TaskFilters` | Gérer recherche et filtres |
| `DeleteTaskDialog` | Confirmer une suppression |
| `BoardLoading` | Afficher le chargement |
| `BoardEmpty` | Afficher une liste vide |

### Organisation visuelle suggérée

```text
┌──────────────────────────────────────────────────────────────┐
│ Tableau de tâches                                             │
│ [Rechercher une tâche...]                 [Filtrer par membre] │
├────────────────────┬────────────────────┬────────────────────┤
│ À FAIRE            │ EN COURS           │ TERMINÉ            │
│       2            │       1            │       1            │
│                    │                    │                    │
│ ┌────────────────┐ │ ┌────────────────┐ │ ┌────────────────┐ │
│ │ Page connexion │ │ │ API utilisateurs│ │ │ Initialisation │ │
│ │ Priorité haute │ │ │ Priorité moyenne│ │ │ Priorité faible│ │
│ │ Jean           │ │ │ Mickael         │ │ │ Jean           │ │
│ └────────────────┘ │ └────────────────┘ │ └────────────────┘ │
│                    │                    │                    │
└────────────────────┴────────────────────┴────────────────────┘
```

L'interface finale devra être adaptée aux écrans mobiles.

## 4.3. Le rôle de Zustand

Zustand est le gestionnaire d'état central de l'application.

Le cahier des charges lui attribue la gestion des tâches, des utilisateurs, des filtres et de l'état de la modale. Il demande aussi des actions typées et des sélecteurs.

### Structure du store

```typescript
interface TaskStore {
  // Données
  tasks: Task[];
  users: User[];

  // Filtres
  filters: {
    search: string;
    assigneeId: string | null;
  };

  // Interface
  isModalOpen: boolean;
  editingTaskId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchTasks: () => Promise<void>;
  fetchUsers: () => Promise<void>;

  addTask: (data: CreateTaskDto) => Promise<void>;
  updateTask: (id: string, data: UpdateTaskDto) => Promise<void>;
  moveTask: (id: string, status: TaskStatus) => Promise<void>;
  assignTask: (id: string, userId: string | null) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}
```

### Pourquoi centraliser l'état ?

Sans Zustand, plusieurs composants pourraient gérer chacun leur propre liste de tâches. Cela pourrait provoquer des incohérences :

- La colonne « À faire » n'est plus synchronisée.
- Le compteur n'est pas actualisé.
- La tâche reste affichée dans une ancienne colonne.
- Le formulaire modifie une donnée sans mettre à jour le tableau.

Avec Zustand, tous les composants utilisent la même source d'état.

## 4.4. Les sélecteurs : ne pas stocker les données en double

C'est une exigence technique importante. Il ne faut pas avoir plusieurs copies de la même donnée dans le store :

```typescript
// À éviter
 tasks: [];
 filteredTasks: [];
 todoTasks: [];
 inProgressTasks: [];
 doneTasks: [];
```

Toutes ces listes peuvent être déduites de `tasks`.

Je recommande :

```typescript
export const selectFilteredTasks = (state: TaskStore) => {
  const search = state.filters.search.trim().toLowerCase();

  return state.tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(search);

    const matchesAssignee =
      !state.filters.assigneeId ||
      task.assigneeId === state.filters.assigneeId;

    return matchesSearch && matchesAssignee;
  });
};
```

Ensuite, chaque colonne reçoit les tâches correspondant à son statut :

```typescript
const todoTasks = filteredTasks.filter(
  (task) => task.status === "TODO",
);

const progressTasks = filteredTasks.filter(
  (task) => task.status === "IN_PROGRESS",
);

const doneTasks = filteredTasks.filter(
  (task) => task.status === "DONE",
);
```

**Justification :** il existe une seule source de vérité. Une modification de tâche met automatiquement à jour les résultats dérivés.

Pour ce petit volume, le filtrage côté client est suffisant. L'API conserve néanmoins ses propres filtres pour respecter le contrat demandé et permettre une évolution vers une pagination serveur.

## 4.5. Le changement de statut optimiste

C'est probablement l'un des points les plus intéressants à maîtriser lors de l'entretien.

Le cahier des charges exige que le changement de colonne soit optimiste, avec un retour à l'état précédent en cas d'échec de l'API.

### Fonctionnement

```mermaid
flowchart TD
    A[Utilisateur déplace une tâche] --> B[Sauvegarder l'ancien statut]
    B --> C[Modifier immédiatement Zustand]
    C --> D[Envoyer PATCH au backend]
    D --> E{API réussie ?}
    E -->|Oui| F[Conserver le nouvel état]
    E -->|Non| G[Restaurer l'ancien statut]
    G --> H[Afficher une erreur]
```

Pourquoi cette méthode ?

Sans mise à jour optimiste, l'utilisateur doit attendre la réponse du serveur avant de voir la tâche changer de colonne.

Avec cette approche, l'interface répond immédiatement.

### Exemple de logique

```typescript
moveTask: async (id, newStatus) => {
  const previousTask = get().tasks.find(
    (task) => task.id === id,
  );

  if (!previousTask) return;

  // Mise à jour immédiate
  set((state) => ({
    tasks: state.tasks.map((task) =>
      task.id === id
        ? { ...task, status: newStatus }
        : task,
    ),
  }));

  try {
    const updatedTask = await api.patch(
      `/tasks/${id}/status`,
      { status: newStatus },
    );

    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? updatedTask : task,
      ),
    }));
  } catch {
    // Retour à l'ancien état
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id
          ? { ...task, status: previousTask.status }
          : task,
      ),
      error: "Impossible de déplacer la tâche.",
    }));
  }
},
```

Ce code illustre le principe ; il faut adapter la gestion des erreurs, des réponses API et des requêtes simultanées à l'implémentation finale.

## 4.6. Gestion des autres opérations frontend

| Action | Comportement conseillé |
|---|---|
| `addTask` | Envoyer au backend puis ajouter la tâche retournée |
| `updateTask` | Envoyer les modifications puis actualiser le store |
| `assignTask` | Envoyer le nouvel `assigneeId`, ou `null` |
| `deleteTask` | Attendre la confirmation du backend puis retirer la tâche |
| `fetchTasks` | Récupérer les tâches |
| `fetchUsers` | Récupérer les membres |

Pourquoi attendre la réponse pour la création ? Parce que c'est le backend qui génère l'identifiant définitif de la tâche. Cela évite de créer des tâches temporaires avec des identifiants qui ne correspondent pas à ceux de PostgreSQL.

## 4.7. Les états visuels obligatoires

Il faut absolument prévoir les situations suivantes :

- **Chargement :** skeleton ou indicateur de chargement lorsque les données arrivent.
- **Erreur :** message explicite lorsque l'API ne répond pas ou qu'une opération échoue.
- **Liste vide :** message adapté, par exemple « Aucune tâche pour le moment ».
- **Suppression :** confirmation avant de supprimer une tâche.
- **Formulaire :** validation côté client.

## 4.8. Next.js : Server Components et Client Components

Je recommande de garder la page principale comme Server Component :

```text
app/page.tsx
      |
      v
components/board/TaskBoard.tsx
      |
      v
     Zustand
```

`TaskBoard.tsx` sera un Client Component avec `"use client"` car il utilise Zustand, les événements utilisateur et les interactions.

Pour le test, un chargement initial déclenché côté client via `useEffect` suffit. Un chargement initial par Server Component est un bonus, pas une obligation.

---

# 5. Méthodes et choix techniques à justifier

Cette partie est particulièrement importante : lors d'un entretien technique, il faut pouvoir expliquer pourquoi une technologie ou une méthode a été choisie.

| Choix | Méthode utilisée | Justification |
|---|---|---|
| Architecture backend | Architecture modulaire et en couches | Séparer les responsabilités et faciliter la maintenance |
| Communication | API REST | Échange simple entre Next.js et NestJS |
| Base de données | PostgreSQL | Stockage relationnel et intégrité des relations |
| ORM | Prisma | Accès typé à la base, migrations et requêtes structurées |
| Validation | DTO + class-validator | Contrôler les données reçues |
| Gestion des erreurs | Exceptions HTTP NestJS | Retourner des réponses cohérentes |
| Gestion d'état | Zustand | Centraliser les données de l'interface |
| Filtrage | Selectors Zustand | Éviter de stocker plusieurs fois les mêmes données |
| Changement de statut | Optimistic UI | Améliorer la réactivité de l'interface |
| Tests backend | Unitaires + E2E | Vérifier les règles métier et les routes |
| Tests frontend | Store + composants | Vérifier les interactions et les affichages |
| Versionnement | Git avec commits réguliers | Suivre l'évolution du développement |

## 5.1. Pourquoi PostgreSQL plutôt que SQLite ?

Le sujet autorise SQLite ou PostgreSQL via Prisma. Je choisirais PostgreSQL.

Justifications :

- C'est un véritable système de gestion de base de données relationnelle.
- Il gère les clés étrangères et les contraintes d'intégrité.
- Il prend en charge les types ENUM, UUID et TIMESTAMPTZ.
- Il possède de bonnes capacités d'indexation.
- Il convient à une éventuelle évolution de l'application.

SQLite serait plus simple à installer, mais PostgreSQL permet de démontrer une meilleure maîtrise d'un environnement de base de données relationnelle destiné à des applications web.

## 5.2. Pourquoi Prisma ?

Prisma sert de couche d'accès aux données entre NestJS et PostgreSQL.

Ses responsabilités :

- Définir les modèles de données.
- Générer un client TypeScript.
- Effectuer les opérations CRUD.
- Gérer les migrations.
- Exécuter les requêtes avec des paramètres typés.

Exemple :

```typescript
const tasks = await this.prisma.task.findMany({
  where: {
    status: TaskStatus.TODO,
  },
  include: {
    assignee: {
      select: {
        id: true,
        name: true,
      },
    },
  },
});
```

Cette méthode permet de récupérer les tâches avec les informations du membre affecté sans devoir écrire manuellement une requête SQL avec jointure.

## 5.3. Pourquoi NestJS ?

NestJS offre une structure organisée avec des modules, des contrôleurs, des services et l'injection de dépendances.

C'est particulièrement adapté à un projet où l'on souhaite démontrer une bonne architecture backend. Par exemple, le module Tasks peut évoluer indépendamment du module Users.

## 5.4. Pourquoi Zustand plutôt que Context API ?

Pour ce projet, Zustand est déjà imposé. Mais il faut savoir expliquer son intérêt :

- Il centralise facilement les données.
- Les actions sont simples à organiser.
- Il évite de multiplier les providers.
- Il permet de créer des sélecteurs.
- Il convient aux interfaces interactives.

Son utilisation est plus directe pour ce petit tableau Kanban qu'une architecture de gestion d'état plus lourde.

## 5.5. Pourquoi REST plutôt que GraphQL ?

Je recommande REST parce que :

- Les opérations sont simples et bien identifiées.
- Le besoin correspond naturellement aux opérations CRUD.
- Les routes peuvent être testées facilement.
- NestJS propose une intégration REST directe.
- Il n'y a pas de besoin complexe de composition de données.

GraphQL n'apporterait pas d'avantage suffisamment important pour justifier son ajout.

## 5.6. Pourquoi ne pas mettre toute la logique dans les composants React ?

Parce qu'un composant frontend doit principalement gérer l'affichage et les interactions.

Les règles de gestion de l'état doivent être déléguées au store Zustand, tandis que les appels HTTP doivent être centralisés dans le client API.

Cela facilite les tests et évite la duplication de code.

---

# 6. Méthode de développement et organisation du travail

Je conseille une méthode de développement progressive : **Database First, puis Backend, puis Frontend, puis Tests**.

Pourquoi ? Parce que les contrats de données et les endpoints doivent être disponibles avant de construire correctement l'interface.

## Phase 1 – Analyse et initialisation

- Créer le dépôt Git.
- Créer les dossiers `apps/api` et `apps/web`.
- Initialiser NestJS et Next.js.
- Configurer TypeScript et les variables d'environnement.
- Installer et configurer PostgreSQL.

**Résultat attendu :** les deux applications démarrent correctement.

## Phase 2 – Base de données

- Créer le modèle Prisma.
- Définir les ENUM.
- Créer les relations entre users et tasks.
- Générer les migrations.
- Créer le fichier seed.
- Vérifier les données dans PostgreSQL.

**Résultat attendu :** la base est opérationnelle et contient les membres de l'équipe.

## Phase 3 – Backend

Ordre conseillé :

1. Configurer PrismaService.
2. Créer HealthModule.
3. Créer UsersModule.
4. Créer TasksModule.
5. Implémenter les DTO.
6. Développer les méthodes métier.
7. Développer les routes REST.
8. Configurer ValidationPipe et CORS.
9. Tester les endpoints.

**Résultat attendu :** l'API fonctionne indépendamment du frontend.

## Phase 4 – Frontend

Ordre conseillé :

1. Créer les types TypeScript.
2. Créer le client API.
3. Créer le store Zustand.
4. Créer les composants du tableau.
5. Afficher les tâches dans les trois colonnes.
6. Développer le formulaire.
7. Ajouter la modification et la suppression.
8. Développer les filtres et la recherche.
9. Implémenter le déplacement optimiste.
10. Adapter le rendu aux mobiles.

**Résultat attendu :** l'interface consomme réellement l'API.

## Phase 5 – Tests et livraison

- Tester les services backend.
- Tester une route avec Supertest.
- Tester le store Zustand.
- Tester un composant React.
- Vérifier les erreurs et les cas limites.
- Rédiger le README.
- Vérifier les commandes d'installation.
- Vérifier le dépôt Git.

## 6.1. Répartition indicative du temps

Estimation indicative pour une session de 5 heures :

| Phase | Temps estimé |
|---|---:|
| Initialisation | 30 min |
| Base de données | 40 min |
| Backend | 85 min |
| Frontend | 120 min |
| Tests | 35 min |
| README et contrôle | 20 min |
| **Total** | **330 min (5 h 30)** |

Cette estimation est indicative. Le cahier des charges vise 4 à 6 heures et demande de privilégier un projet propre plutôt que des fonctionnalités supplémentaires inachevées.

---

# 7. Méthode de test

Le test technique demande au minimum trois tests unitaires backend, un test E2E backend et deux tests frontend.

## 7.1. Tests backend

### Tests unitaires – `TasksService`

| Test | Résultat attendu |
|---|---|
| Création d'une tâche | Création avec le statut `TODO` et la priorité `MEDIUM` par défaut |
| Filtrage des tâches | Retourner uniquement les tâches correspondant aux filtres |
| Changement de statut | Mettre à jour correctement le statut |
| Affectation d'un membre | Accepter un membre existant et refuser un membre inexistant |

Trois tests sont le minimum, mais quatre cas métier sont préférables.

### Test E2E – Supertest

Tester un véritable parcours HTTP :

```text
GET /health
    ↓
POST /tasks
    ↓
GET /tasks
    ↓
PATCH /tasks/:id/status
    ↓
DELETE /tasks/:id
```

Le test E2E doit utiliser une base de test isolée, et non la base de développement.

## 7.2. Tests frontend

### Test 1 – Zustand

Vérifier que `moveTask()` :

- Modifie immédiatement le statut.
- Conserve le nouveau statut lorsque l'API réussit.
- Restaure l'ancien statut lorsque l'API échoue.

### Test 2 – `TaskCard`

Vérifier que :

- Le titre apparaît.
- La priorité est affichée.
- Le membre affecté est visible.
- Une tâche sans membre affiche un état cohérent.

Ces tests démontrent que l'on sait tester aussi bien la logique que l'interface utilisateur.

---

# 8. Structure finale du dépôt Git

Je recommande un monorepo, puisque le document accepte explicitement cette organisation.

```text
mini-kanban/
│
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   ├── src/
│   │   ├── test/
│   │   ├── package.json
│   │   └── .env.example
│   │
│   └── web/
│       ├── src/
│       ├── public/
│       ├── package.json
│       └── .env.example
│
├── README.md
├── .gitignore
└── docker-compose.yml
```

Le `docker-compose.yml` est facultatif. Il peut servir à lancer PostgreSQL et les applications plus facilement, mais je le garderais pour la fin.

## 8.1. Organisation des commits Git

Il faut éviter un seul gros commit final.

Exemple :

```text
chore: initialize monorepo structure

feat(database): add prisma schema and migrations

feat(api): implement tasks and users modules

feat(api): add validation and filtering

test(api): add unit and e2e tests

feat(frontend): implement kanban board

feat(frontend): add zustand store and api integration

feat(frontend): implement optimistic task movement

test(frontend): add store and component tests

docs: complete project README
```

## 8.2. Le `README.md`

Le README est une partie importante du test. Le document demande notamment les commandes d'installation, les variables d'environnement, les justifications techniques, les améliorations envisagées, le temps réellement passé et la déclaration de l'utilisation de l'IA.

Je recommande cette organisation :

```text
README.md
│
├── 1. Présentation du projet
├── 2. Fonctionnalités
├── 3. Stack technique
├── 4. Architecture du projet
├── 5. Modèle de données
├── 6. Installation
├── 7. Variables d'environnement
├── 8. Lancement du Backend
├── 9. Lancement du Frontend
├── 10. Migrations et Seed
├── 11. API REST
├── 12. Tests
├── 13. Choix techniques et justifications
├── 14. Utilisation des outils IA
└── 15. Améliorations futures et temps passé
```

---

# 9. Fonctionnalités obligatoires et facultatives

Il faut bien distinguer les exigences obligatoires des bonus. C'est très important pour respecter le temps disponible.

| Fonctionnalité | Priorité |
|---|---|
| CRUD des tâches | Obligatoire |
| Gestion des trois statuts | Obligatoire |
| Affectation aux utilisateurs | Obligatoire |
| Seed des utilisateurs | Obligatoire |
| Recherche et filtres backend | Obligatoire |
| Validation DTO | Obligatoire |
| Route `GET /health` | Obligatoire |
| Zustand et ses actions typées | Obligatoire |
| Filtres dérivés par sélecteurs | Obligatoire |
| Optimistic UI avec rollback | Obligatoire |
| Design responsive | Obligatoire |
| Tests demandés | Obligatoire |
| Drag & Drop avec dnd-kit | Bonus facultatif |
| Persistance des filtres | Bonus facultatif |
| Docker Compose | Bonus facultatif |
| Swagger | Bonus facultatif |
| Pagination et tri API | Bonus facultatif |
| Server Component pour le premier chargement | Bonus facultatif |

**Conseil :** ne développe aucun bonus avant d'avoir terminé les fonctionnalités obligatoires et leurs tests.

---

# 10. Erreurs d'architecture à éviter

Voici les erreurs qui peuvent donner une mauvaise impression au recruteur.

| Mauvaise pratique | Bonne pratique |
|---|---|
| Mettre les requêtes Prisma dans les Controllers | Les placer dans les Services |
| Mettre toute la logique dans React | Utiliser Zustand et des services API |
| Stocker les tâches filtrées en double | Utiliser des sélecteurs |
| Stocker le nom de l'utilisateur dans Task | Utiliser une clé étrangère |
| Accepter n'importe quel statut | Utiliser un ENUM |
| Supprimer une tâche avant confirmation serveur | Attendre la réponse de l'API |
| Ne pas gérer les erreurs API | Prévoir rollback et messages |
| Créer une architecture trop complexe | Garder des modules simples |
| Ajouter une authentification inutile | Respecter le périmètre du sujet |
| Ajouter beaucoup de fonctionnalités bonus | Prioriser la qualité du socle |

Je déconseille notamment d'ajouter des systèmes de rôles, de permissions, des commentaires, un historique des modifications, des notifications ou des WebSockets. Ces fonctionnalités ne font pas partie du besoin.

---

# 11. Texte de justification technique pour le README

Le texte suivant peut être adapté au projet final.

## Choix techniques et architecture

### Backend

Le Backend utilise NestJS avec une architecture modulaire et une séparation en couches afin de distinguer les responsabilités entre les contrôleurs, les services métier et l'accès aux données.

L'API REST assure la communication entre le frontend et le backend. Les données entrantes sont validées avec des DTO et class-validator à travers un ValidationPipe global.

Prisma est utilisé comme ORM pour faciliter les interactions avec PostgreSQL, garantir un typage cohérent et gérer les migrations de la base de données.

### Base de données

PostgreSQL a été retenu pour son modèle relationnel, ses contraintes d'intégrité et sa prise en charge des types ENUM et UUID.

Le modèle repose sur deux entités principales : User et Task. Une tâche peut être affectée à un membre de l'équipe ou rester sans responsable.

### Frontend

Next.js avec TypeScript permet de structurer l'interface en composants réutilisables.

Zustand centralise l'état des tâches, des utilisateurs, des filtres et des interactions de l'interface.

Les tâches filtrées sont calculées à l'aide de sélecteurs afin d'éviter la duplication des données.

Le déplacement des tâches utilise une approche optimiste : l'interface est actualisée immédiatement et restaure son état précédent lorsque l'opération échoue côté serveur.

### Tests

Le backend est testé avec Jest et Supertest pour vérifier les règles métier et les routes HTTP.

Le frontend utilise des tests unitaires du store Zustand et des tests de composants avec Testing Library.

### Organisation

Le projet est organisé dans un monorepo afin de séparer clairement les applications frontend et backend, tout en conservant un dépôt Git unique.

---

# 12. Recommandation finale

## Architecture retenue

### PostgreSQL + Prisma

- Deux tables principales.
- Deux ENUM : statuts et priorités.
- Une relation facultative entre User et Task.
- Des migrations et un seed.

### NestJS modulaire

- Modules Health, Users, Tasks et Prisma.
- Controllers, DTO, Services et validation globale.

### Next.js + Zustand

- Composants réutilisables.
- Store unique.
- Sélecteurs.
- Client API centralisé.
- Mise à jour optimiste.

### Tests

- 3 à 4 tests unitaires backend.
- 1 test E2E backend.
- 1 test Zustand.
- 1 test de composant au minimum.

## Les trois points à mettre particulièrement en avant devant le recruteur

1. **La conception relationnelle :** savoir expliquer pourquoi une tâche possède une clé étrangère facultative vers un utilisateur.
2. **La séparation des responsabilités :** savoir expliquer le rôle de chaque couche NestJS et pourquoi les composants React ne doivent pas gérer directement toute la logique métier.
3. **La gestion d'état optimiste :** savoir expliquer le fonctionnement du déplacement d'une tâche, la sauvegarde de l'ancien état et le rollback en cas d'échec.

Enfin, le document autorise l'utilisation des outils d'IA, mais précise que chaque ligne de code devra pouvoir être expliquée pendant l'entretien. Il vaut donc mieux avoir une application simple, entièrement comprise et bien testée qu'une application sophistiquée dont les choix techniques ne sont pas maîtrisés.

**Verdict :** cette architecture est suffisamment professionnelle pour démontrer des compétences Full-Stack, tout en respectant le périmètre et le temps du test technique.

---

## Source

Analyse réalisée à partir du cahier des charges fourni : **« Test technique : mini tableau de tâches »**, daté du 1er décembre 2026, trois pages.
