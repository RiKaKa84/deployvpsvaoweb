import { ForbiddenException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
// import { WsAdapter } from '@nestjs/platform-ws';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GLOBAL_MESSAGES } from './common/common.constant';
import { WsAdapter } from './modules/gateway/ws-adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

app.enableCors()
  app.useWebSocketAdapter(new WsAdapter(app));
  // app.useWebSocketAdapter(new WsAdapter(app));
  const config = new DocumentBuilder()
    .setTitle('Api DCOMM')
    .setDescription('The API description')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/v1', app, document);

  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  await app.listen(process.env.PORT || 8000);
}
bootstrap();
