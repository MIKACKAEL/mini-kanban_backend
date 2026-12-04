import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { TaskStatus } from '../../generated/prisma/client';

export class ChangeStatusDto {
  @ApiProperty({
    description: 'Nouveau statut de la tâche',
    enum: TaskStatus,
    enumName: 'TaskStatus',
    example: TaskStatus.IN_PROGRESS,
  })
  @IsEnum(TaskStatus, {
    message: 'Le statut doit être TODO, IN_PROGRESS ou DONE',
  })
  status: TaskStatus;
}
