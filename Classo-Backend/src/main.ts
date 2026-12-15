import * as fs from 'fs';
import * as path from 'path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

function loadLocalEnvFile() {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '..', '.env'),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

loadLocalEnvFile();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 0. HTTP Security Headers (chống Clickjacking, MIME sniffing, ẩn thông tin server)
  const expressApp = app.getHttpAdapter().getInstance();
  if (typeof expressApp?.disable === 'function') {
    expressApp.disable('x-powered-by');
  }
  app.use((_req: any, res: any, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    next();
  });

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
