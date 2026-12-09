import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
  @Get('/cancel')
  cancel() {
    return 'canceled';
  }

  /** Health check cho giám sát / Docker healthcheck / backup script */
  @Get('/health')
  health() {
    return {
      status: 'ok',
      db: this.connection.readyState === 1 ? 'up' : 'down',
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString(),
    };
  }
}
