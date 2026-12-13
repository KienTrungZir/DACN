import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. CORS (cho phép localhost & domain Cloudflare Tunnel)
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3100',
      'http://localhost:3000',
      'http://localhost:3100',
      'https://classo.localexplorerai.site',
      /\.localexplorerai\.site$/,
    ],
    credentials: true,
  });

  // 2. Global Prefix
  app.setGlobalPrefix('api/v1');

  // 3. Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 4. Swagger OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('Classo API - Smart School Management & Communication Platform')
    .setDescription('Tài liệu API hệ thống quản lý trường học đa trường Classo')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);

  console.log('==================================================');
  console.log(`🚀 Classo Backend API is running on: http://localhost:${port}/api/v1`);
  console.log(`📚 Swagger API Docs available at:     http://localhost:${port}/api/docs`);
  console.log('==================================================');
}

bootstrap();
