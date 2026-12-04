import { jest } from '@jest/globals';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

interface FakeUser {
  id: string;
  name: string;
  createdAt: Date;
}

interface FakeTask {
  id: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  assigneeId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const SEEDED_USER: FakeUser = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Arvin',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

/**
 * Faux Prisma en mémoire : le test E2E ne dépend pas d'une base PostgreSQL
 * et peut donc tourner en CI. Les tests d'intégration Prisma réels restent
 * possibles en lançant l'API contre une base de test.
 */
function createFakePrisma() {
  const users: FakeUser[] = [SEEDED_USER];
  const tasks: FakeTask[] = [];

  return {
    user: {
      findMany: jest.fn(() => [...users]),
      findUnique: jest.fn(
        ({ where, select }: { where: { id: string }; select?: unknown }) => {
          const user = users.find((item) => item.id === where.id) ?? null;
          if (!user) {
            return null;
          }
          return select ? { id: user.id, name: user.name } : user;
        },
      ),
    },
    task: {
      create: jest.fn(
        ({
          data,
        }: {
          data: Pick<
            FakeTask,
            'title' | 'description' | 'status' | 'priority' | 'assigneeId'
          >;
        }) => {
          const now = new Date();
          const task: FakeTask = {
            id: randomUUID(),
            title: data.title,
            description: data.description ?? null,
            status: data.status,
            priority: data.priority,
            assigneeId: data.assigneeId ?? null,
            createdAt: now,
            updatedAt: now,
          };
          tasks.push(task);
          return task;
        },
      ),
      findMany: jest.fn(
        ({
          where,
        }: {
          where: {
            status?: string;
            assigneeId?: string;
            title?: { contains: string };
          };
        }) => {
          const search = where.title?.contains.toLowerCase();
          return tasks.filter((task) => {
            if (where.status && task.status !== where.status) {
              return false;
            }
            if (where.assigneeId && task.assigneeId !== where.assigneeId) {
              return false;
            }
            if (search && !task.title.toLowerCase().includes(search)) {
              return false;
            }
            return true;
          });
        },
      ),
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        return tasks.find((task) => task.id === where.id) ?? null;
      }),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<FakeTask>;
        }) => {
          const task = tasks.find((item) => item.id === where.id);
          if (!task) {
            throw new Error('Task not found');
          }
          Object.assign(task, data, { updatedAt: new Date() });
          return task;
        },
      ),
      delete: jest.fn(({ where }: { where: { id: string } }) => {
        const index = tasks.findIndex((task) => task.id === where.id);
        if (index === -1) {
          throw new Error('Task not found');
        }
        const [deleted] = tasks.splice(index, 1);
        return deleted;
      }),
    },
  };
}

describe('Mini Kanban API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(createFakePrisma())
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health retourne le contrat exact', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', ref: 'mangue-42' });
  });

  it('GET /users retourne les membres seedés', async () => {
    const response = await request(app.getHttpServer())
      .get('/users')
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ name: 'Arvin' });
  });

  it('parcours complet : création, lecture, déplacement et suppression', async () => {
    const created = await request(app.getHttpServer())
      .post('/tasks')
      .send({
        title: 'Développer la page de connexion',
        description: 'Créer le formulaire',
        priority: 'HIGH',
        assigneeId: SEEDED_USER.id,
      })
      .expect(201);

    expect(created.body).toMatchObject({
      title: 'Développer la page de connexion',
      status: 'TODO',
      priority: 'HIGH',
      assigneeId: SEEDED_USER.id,
    });

    const taskId = created.body.id as string;

    const list = await request(app.getHttpServer())
      .get('/tasks')
      .query({ status: 'TODO', search: 'connexion' })
      .expect(200);

    expect(list.body).toHaveLength(1);
    expect(list.body[0].id).toBe(taskId);

    const moved = await request(app.getHttpServer())
      .patch(`/tasks/${taskId}/status`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    expect(moved.body.status).toBe('IN_PROGRESS');

    await request(app.getHttpServer())
      .delete(`/tasks/${taskId}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/tasks/${taskId}`)
      .expect(404);
  });

  it('rejette un corps invalide avec 400', async () => {
    await request(app.getHttpServer())
      .post('/tasks')
      .send({ title: '', unknownField: true })
      .expect(400);
  });

  it('rejette un membre inexistant avec 400', async () => {
    await request(app.getHttpServer())
      .post('/tasks')
      .send({
        title: 'Tâche invalide',
        assigneeId: '00000000-0000-4000-8000-0000000000ff',
      })
      .expect(400);
  });

  it('rejette les valeurs null non autorisées avec 400', async () => {
    await request(app.getHttpServer())
      .post('/tasks')
      .send({ title: 'Priorité nulle', priority: null })
      .expect(400);

    const created = await request(app.getHttpServer())
      .post('/tasks')
      .send({ title: 'Tâche à modifier' })
      .expect(201);

    const taskId = created.body.id as string;

    await request(app.getHttpServer())
      .patch(`/tasks/${taskId}`)
      .send({ title: null })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/tasks/${taskId}`)
      .send({ priority: null })
      .expect(400);

    await request(app.getHttpServer())
      .delete(`/tasks/${taskId}`)
      .expect(204);
  });
});

