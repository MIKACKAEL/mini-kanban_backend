import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ChangeStatusDto } from './dto/change-status.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { UpdateAssigneeDto } from './dto/update-assignee.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

const ID_PARAM = {
  name: 'id',
  description: 'Identifiant UUID de la tâche',
  format: 'uuid',
} as const;

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({
    summary: 'Lister les tâches',
    description:
      'Les filtres `status`, `assigneeId` et `search` sont combinés avec un ET. Tri par date de création décroissante.',
  })
  @ApiOkResponse({ description: 'Liste des tâches correspondantes' })
  findAll(@Query() query: TaskQueryDto) {
    return this.tasksService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer une tâche' })
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ description: 'Tâche trouvée' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasksService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Créer une tâche',
    description:
      'La tâche est toujours créée avec le statut `TODO` et la priorité `MEDIUM` par défaut.',
  })
  @ApiCreatedResponse({ description: 'Tâche créée avec le statut TODO' })
  @ApiBadRequestResponse({
    description: 'Données invalides ou membre inexistant',
  })
  create(@Body() dto: CreateTaskDto) {
    return this.tasksService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Mettre à jour une tâche',
    description:
      "Le responsable ne peut pas être modifié ici : utiliser `PATCH /tasks/{id}/assignee`.",
  })
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ description: 'Tâche mise à jour' })
  @ApiBadRequestResponse({ description: 'Données invalides' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: "Changer le statut d'une tâche" })
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ description: 'Statut mis à jour' })
  @ApiBadRequestResponse({ description: 'Statut invalide' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatusDto,
  ) {
    return this.tasksService.changeStatus(id, dto.status);
  }

  @Patch(':id/assignee')
  @ApiOperation({
    summary: 'Affecter ou désaffecter une tâche',
    description: '`assigneeId: null` désaffecte la tâche.',
  })
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ description: 'Responsable mis à jour' })
  @ApiBadRequestResponse({ description: 'Membre inexistant ou UUID invalide' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  updateAssignee(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAssigneeDto,
  ) {
    return this.tasksService.assign(id, dto.assigneeId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprimer une tâche' })
  @ApiParam(ID_PARAM)
  @ApiNoContentResponse({ description: 'Tâche supprimée' })
  @ApiNotFoundResponse({ description: 'Tâche introuvable' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.tasksService.remove(id);
  }
}
