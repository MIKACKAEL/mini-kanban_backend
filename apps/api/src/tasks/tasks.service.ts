import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  TaskPriority,
  TaskStatus,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

const ASSIGNEE_SELECT = {
  id: true,
  name: true,
  createdAt: true,
} as const;

const TASK_INCLUDE = {
  assignee: {
    select: ASSIGNEE_SELECT,
  },
} as const;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTaskDto) {
    if (dto.assigneeId) {
      await this.ensureAssigneeExists(dto.assigneeId);
    }

    return this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        status: TaskStatus.TODO,
        assigneeId: dto.assigneeId ?? null,
      },
      include: TASK_INCLUDE,
    });
  }

  findAll(query: TaskQueryDto) {
    const where: Prisma.TaskWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.assigneeId) {
      where.assigneeId = query.assigneeId;
    }

    const search = query.search?.trim();
    if (search) {
      where.title = {
        contains: search,
        mode: 'insensitive',
      };
    }

    return this.prisma.task.findMany({
      where,
      include: TASK_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: TASK_INCLUDE,
    });

    if (!task) {
      throw new NotFoundException(`Tâche ${id} introuvable`);
    }

    return task;
  }

  async update(id: string, dto: UpdateTaskDto) {
    await this.findOne(id);

    const data: Prisma.TaskUncheckedUpdateInput = {};

    if (dto.title !== undefined) {
      data.title = dto.title;
    }

    if (dto.description !== undefined) {
      data.description = dto.description;
    }

    if (dto.priority !== undefined) {
      data.priority = dto.priority;
    }

    return this.prisma.task.update({
      where: { id },
      data,
      include: TASK_INCLUDE,
    });
  }

  async changeStatus(id: string, status: TaskStatus) {
    await this.findOne(id);

    return this.prisma.task.update({
      where: { id },
      data: { status },
      include: TASK_INCLUDE,
    });
  }

  async assign(id: string, assigneeId: string | null) {
    await this.findOne(id);

    if (assigneeId) {
      await this.ensureAssigneeExists(assigneeId);
    }

    return this.prisma.task.update({
      where: { id },
      data: { assigneeId },
      include: TASK_INCLUDE,
    });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);

    await this.prisma.task.delete({ where: { id } });
  }

  private async ensureAssigneeExists(assigneeId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException(
        `Le membre ${assigneeId} n'existe pas`,
      );
    }
  }
}
