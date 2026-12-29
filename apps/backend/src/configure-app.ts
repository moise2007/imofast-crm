import { ApiExceptionFilter } from './common/api-exception.filter.js';
import { ValidationPipe, type INestApplication } from '@nestjs/common';

/** Shared by production and HTTP tests so validation cannot drift. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableCors({
    origin: ( process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173,https://crm.imofast.org' ).split(','),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.enableShutdownHooks();
}
