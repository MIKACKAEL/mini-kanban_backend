import { IsUUID, ValidateIf } from 'class-validator';

export class UpdateAssigneeDto {
  /**
   * `null` permet de désaffecter la tâche.
   * La propriété est obligatoire : une valeur absente déclenche une 400.
   */
  @ValidateIf((_object, value) => value !== null)
  @IsUUID('4', { message: "L'identifiant du membre est invalide" })
  assigneeId: string | null;
}
