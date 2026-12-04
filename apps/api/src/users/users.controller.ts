import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './users.service';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: "Lister les membres de l'équipe" })
  @ApiOkResponse({ description: "Liste des membres de l'équipe" })
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: "Récupérer un membre de l'équipe" })
  @ApiParam({
    name: 'id',
    description: 'Identifiant UUID du membre',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Membre trouvé' })
  @ApiNotFoundResponse({ description: 'Membre introuvable' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }
}
