import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({
    description: 'Titre de la tâche (espaces de début et de fin supprimés)',
    example: 'Corriger le bug de connexion',
    maxLength: 150,
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Le titre est obligatoire' })
  @MaxLength(150, { message: 'Le titre ne peut pas dépasser 150 caractères' })
  title: string;

  @ApiPropertyOptional({
    description: 'Description libre, facultative',
    type: String,
    example: 'Le bouton reste bloqué sur mobile',
    maxLength: 2000,
    nullable: true,
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000, {
    message: 'La description ne peut pas dépasser 2000 caractères',
  })
  description?: string;

  @ApiPropertyOptional({
    description: 'Priorité de la tâche (MEDIUM par défaut)',
    enum: TaskPriority,
    enumName: 'TaskPriority',
    example: TaskPriority.MEDIUM,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(TaskPriority, {
    message: 'La priorité doit être LOW, MEDIUM ou HIGH',
  })
  priority?: TaskPriority;

  @ApiPropertyOptional({
    description:
      "Identifiant UUID du membre affecté, ou null pour ne l'affecter à personne",
    type: String,
    example: '00000000-0000-4000-8000-000000000001',
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID('4', { message: "L'identifiant du membre est invalide" })
  assigneeId?: string | null;
}
