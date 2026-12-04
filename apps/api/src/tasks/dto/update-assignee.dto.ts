import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, ValidateIf } from 'class-validator';

export class UpdateAssigneeDto {
  /**
   * `null` permet de désaffecter la tâche.
   * La propriété est obligatoire : une valeur absente déclenche une 400.
   */
  @ApiProperty({
    description:
      "Identifiant UUID du membre à affecter, ou null pour désaffecter la tâche",
    type: String,
    example: '00000000-0000-4000-8000-000000000002',
    format: 'uuid',
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== null)
  @IsUUID('4', { message: "L'identifiant du membre est invalide" })
  assigneeId: string | null;
}
