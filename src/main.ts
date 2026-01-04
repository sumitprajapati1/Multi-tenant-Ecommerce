import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  const app = await NestFactory.create(AppModule);
  
  const configService = app.get(ConfigService);
  
  // Get config values
  const port = configService.get<number>('app.port', 3000);
  const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
  const apiVersion = configService.get<string>('app.apiVersion', 'v1');
  const corsOrigins = configService.get('cors.origins', '*');
  
  // Global prefix: /api/v1
  app.setGlobalPrefix(`${apiPrefix}/${apiVersion}`);
  
  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip unknown properties
      forbidNonWhitelisted: true, // Throw error for unknown properties
      transform: true, // Auto-transform payloads to DTO types
      transformOptions: {
        enableImplicitConversion: true, // Convert query params to proper types
      },
    }),
  );
  
  // CORS configuration
  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Tenant-ID'],
  });
  
  await app.listen(port);
  
  logger.log(`🚀 Application running on: http://localhost:${port}/${apiPrefix}/${apiVersion}`);
  logger.log(`📚 Environment: ${configService.get('app.nodeEnv', 'development')}`);
}

bootstrap();

