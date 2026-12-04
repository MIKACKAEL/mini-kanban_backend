import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

export interface HealthResponse {
  status: 'ok';
  ref: string;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: "État de l'API" })
  @ApiOkResponse({
    description: 'Réponse exacte attendue par le sujet',
    schema: {
      type: 'object',
      required: ['status', 'ref'],
      properties: {
        status: { type: 'string', example: 'ok' },
        ref: { type: 'string', example: 'mangue-42' },
      },
    },
  })
  check(): HealthResponse {
    return {
      status: 'ok',
      ref: 'mangue-42',
    };
  }
}
