import { ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiPropertyOptional({
    description: 'Nouveau titre (espaces de début et de fin supprimés)',
    example: 'Corriger le bug de connexion mobile',
    maxLength: 150,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Le titre ne peut pas être vide' })
  @MaxLength(150, { message: 'Le titre ne peut pas dépasser 150 caractères' })
  title?: string;

  @ApiPropertyOptional({
    description: 'Nouvelle description, ou null pour l\'effacer',
    type: String,
    example: 'Reproduit uniquement sur iOS',
    maxLength: 2000,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000, {
    message: 'La description ne peut pas dépasser 2000 caractères',
  })
  description?: string | null;

  @ApiPropertyOptional({
    description: 'Nouvelle priorité',
    enum: TaskPriority,
    enumName: 'TaskPriority',
    example: TaskPriority.HIGH,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(TaskPriority, {
    message: 'La priorité doit être LOW, MEDIUM ou HIGH',
  })
  priority?: TaskPriority;
}
