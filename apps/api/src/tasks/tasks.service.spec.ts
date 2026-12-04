import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TaskPriority, TaskStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from './tasks.service';

const TASK_ID = '00000000-0000-4000-8000-0000000000aa';
const USER_ID = '00000000-0000-4000-8000-000000000001';

/**
 * `jest.fn()` sans générique renvoie `Mock<UnknownFunction>` : ses méthodes
 * `mockResolvedValue`/`mockRejectedValue` acceptent alors uniquement `never`
 * et TypeScript rejette les valeurs mockées. On type donc chaque mock comme
 * une fonction asynchrone générique.
 */
type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;

const createAsyncMock = (): AsyncMock =>
  jest.fn<(...args: unknown[]) => Promise<unknown>>();

type MockPrisma = {
  task: {
    create: AsyncMock;
    findMany: AsyncMock;
    findUnique: AsyncMock;
    update: AsyncMock;
    delete: AsyncMock;
  };
  user: {
    findUnique: AsyncMock;
    findMany: AsyncMock;
  };
};

function createMockPrisma(): MockPrisma {
  return {
    task: {
      create: createAsyncMock(),
      findMany: createAsyncMock(),
      findUnique: createAsyncMock(),
      update: createAsyncMock(),
      delete: createAsyncMock(),
    },
    user: {
      findUnique: createAsyncMock(),
      findMany: createAsyncMock(),
    },
  };
}

const baseTask = {
  id: TASK_ID,
  title: 'Développer la page de connexion',
  description: null,
  status: TaskStatus.TODO,
  priority: TaskPriority.MEDIUM,
  assigneeId: null,
  assignee: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('TasksService', () => {
  let service: TasksService;
  let prisma: MockPrisma;

  beforeEach(() => {
    prisma = createMockPrisma();
    service = new TasksService(prisma as unknown as PrismaService);
  });

  it('crée une tâche avec le statut TODO et la priorité MEDIUM par défaut', async () => {
    prisma.task.create.mockResolvedValue(baseTask);

    await service.create({ title: 'Développer la page de connexion' });

    expect(prisma.task.create).toHaveBeenCalledTimes(1);
    expect(prisma.task.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Développer la page de connexion',
          status: TaskStatus.TODO,
          priority: TaskPriority.MEDIUM,
          assigneeId: null,
          description: null,
        }),
      }),
    );
  });

  it('refuse la création lorsque le membre affecté est inconnu', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        title: 'Tâche affectée',
        assigneeId: USER_ID,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.task.create).not.toHaveBeenCalled();
  });

  it('applique les filtres statut, membre et recherche dans findAll', async () => {
    prisma.task.findMany.mockResolvedValue([]);

    await service.findAll({
      status: TaskStatus.IN_PROGRESS,
      assigneeId: USER_ID,
      search: '  api  ',
    });

    expect(prisma.task.findMany).toHaveBeenCalledWith({
      where: {
        status: TaskStatus.IN_PROGRESS,
        assigneeId: USER_ID,
        title: {
          contains: 'api',
          mode: 'insensitive',
        },
      },
      include: {
        assignee: { select: { id: true, name: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('met à jour le statut d’une tâche existante', async () => {
    prisma.task.findUnique.mockResolvedValue(baseTask);
    prisma.task.update.mockResolvedValue({
      ...baseTask,
      status: TaskStatus.DONE,
    });

    const result = await service.changeStatus(TASK_ID, TaskStatus.DONE);

    expect(prisma.task.update).toHaveBeenCalledWith({
      where: { id: TASK_ID },
      data: { status: TaskStatus.DONE },
      include: {
        assignee: { select: { id: true, name: true, createdAt: true } },
      },
    });
    expect(result.status).toBe(TaskStatus.DONE);
  });

  it('désaffecte une tâche lorsque assigneeId vaut null', async () => {
    prisma.task.findUnique.mockResolvedValue(baseTask);
    prisma.task.update.mockResolvedValue({ ...baseTask, assigneeId: null });

    await service.assign(TASK_ID, null);

    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.task.update).toHaveBeenCalledWith({
      where: { id: TASK_ID },
      data: { assigneeId: null },
      include: {
        assignee: { select: { id: true, name: true, createdAt: true } },
      },
    });
  });

  it('lève une erreur 404 lorsqu’une tâche est introuvable', async () => {
    prisma.task.findUnique.mockResolvedValue(null);

    await expect(service.findOne(TASK_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
