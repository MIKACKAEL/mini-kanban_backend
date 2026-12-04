import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { TaskPriority } from '../../generated/prisma/client';

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateTaskDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Le titre est obligatoire' })
  @MaxLength(150, { message: 'Le titre ne peut pas dépasser 150 caractères' })
  title: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000, {
    message: 'La description ne peut pas dépasser 2000 caractères',
  })
  description?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(TaskPriority, {
    message: 'La priorité doit être LOW, MEDIUM ou HIGH',
  })
  priority?: TaskPriority;

  @IsOptional()
  @IsUUID('4', { message: "L'identifiant du membre est invalide" })
  assigneeId?: string | null;
}
