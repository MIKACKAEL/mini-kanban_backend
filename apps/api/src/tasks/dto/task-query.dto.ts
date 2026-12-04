import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { TaskStatus } from '../../generated/prisma/client';

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class TaskQueryDto {
  @ApiPropertyOptional({
    description: 'Filtre sur le statut',
    enum: TaskStatus,
    enumName: 'TaskStatus',
    example: TaskStatus.TODO,
  })
  @IsOptional()
  @IsEnum(TaskStatus, {
    message: 'Le statut doit être TODO, IN_PROGRESS ou DONE',
  })
  status?: TaskStatus;

  @ApiPropertyOptional({
    description: 'Filtre sur le membre affecté',
    example: '00000000-0000-4000-8000-000000000002',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: "L'identifiant du membre est invalide" })
  assigneeId?: string;

  @ApiPropertyOptional({
    description: 'Recherche insensible à la casse sur le titre',
    example: 'bug',
    maxLength: 150,
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  search?: string;
}
