import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { TaskPriority } from '../../generated/prisma/client';

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateTaskDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Le titre ne peut pas être vide' })
  @MaxLength(150, { message: 'Le titre ne peut pas dépasser 150 caractères' })
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, {
    message: 'La description ne peut pas dépasser 2000 caractères',
  })
  description?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(TaskPriority, {
    message: 'La priorité doit être LOW, MEDIUM ou HIGH',
  })
  priority?: TaskPriority;
}
