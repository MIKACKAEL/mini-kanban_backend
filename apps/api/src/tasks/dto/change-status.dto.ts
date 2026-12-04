import { IsEnum } from 'class-validator';
import { TaskStatus } from '../../generated/prisma/client';

export class ChangeStatusDto {
  @IsEnum(TaskStatus, {
    message: 'Le statut doit être TODO, IN_PROGRESS ou DONE',
  })
  status: TaskStatus;
}
