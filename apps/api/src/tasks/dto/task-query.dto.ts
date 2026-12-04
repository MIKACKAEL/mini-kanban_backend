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
  @IsOptional()
  @IsEnum(TaskStatus, {
    message: 'Le statut doit être TODO, IN_PROGRESS ou DONE',
  })
  status?: TaskStatus;

  @IsOptional()
  @IsUUID('4', { message: "L'identifiant du membre est invalide" })
  assigneeId?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  search?: string;
}
