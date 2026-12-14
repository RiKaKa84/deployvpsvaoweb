import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { WsAdapter } from './modules/gateway/ws-adapter';
import { AppLogger } from './common/logger/app-logger.service';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseSanitizeInterceptor } from './common/security/response-sanitize.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new AppLogger(),
  });

  // Chạy sau Cloudflare + Nginx: tin header X-Forwarded-* từ proxy để lấy IP thật
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // CORS: chỉ cho phép domain frontend (FE_URL, nhiều domain cách nhau bởi dấu phẩy)
  const allowedOrigins = (process.env.FE_URL || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim().replace(/^'|'$/g, ''))
    .filter(Boolean);
  app.enableCors({
    origin: (origin, cb) => {
      // Cho phép request không có Origin (curl, health check, mobile app)
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      AppLogger.audit('CORS_BLOCKED', { origin });
      return cb(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
    maxAge: 600,
  });

  app.useWebSocketAdapter(new WsAdapter(app));
  app.useGlobalFilters(new AllExceptionsFilter());
  // Lọc dữ liệu nhạy cảm (hash mật khẩu, 2FA, email người khác) khỏi mọi phản hồi
  app.useGlobalInterceptors(new ResponseSanitizeInterceptor());

  // Validation đầu vào toàn cục: mọi DTO dùng class-validator đều được kiểm tra
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      // Production không trả chi tiết target object trong lỗi validation
      validationError: { target: false, value: false },
      stopAtFirstError: false,
    }),
  );

  // Swagger chỉ bật khi SWAGGER_ENABLED=true (mặc định bật ở local, tắt ở production)
  const swaggerEnabled =
    (process.env.SWAGGER_ENABLED ??
      (process.env.NODE_ENV === 'production' ? 'false' : 'true')) === 'true';
  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('Api DCOMM')
      .setDescription('The API description')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/v1', app, document);
  }

  const port = process.env.PORT || 8000;
  await app.listen(port);
  AppLogger.write('app', 'info', {
    message: `DCOMM API started on port ${port}`,
    env: process.env.NODE_ENV,
    swagger: swaggerEnabled,
  });
}
bootstrap();
