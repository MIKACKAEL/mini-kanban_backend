import { Controller, Get } from '@nestjs/common';

export interface HealthResponse {
  status: 'ok';
  ref: string;
}

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return {
      status: 'ok',
      ref: 'mangue-42',
    };
  }
}
