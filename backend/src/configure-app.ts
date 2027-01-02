import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

/** Ajustes comunes al servidor (main.ts) y a la app de escritorio (desktop.ts) */
export function configureApp(app: NestExpressApplication) {
  const config = app.get(ConfigService);

  // Detrás de un proxy (nginx en docker-compose): usar la IP real del cliente
  // para el límite de intentos. Solo activarlo cuando hay un proxy delante.
  const trustProxy = config.get<number>('TRUST_PROXY');
  if (trustProxy) app.set('trust proxy', trustProxy);

  app.use(helmet());
  app.enableCors({
    origin: config
      .get<string>('CORS_ORIGIN', 'http://localhost:4040')
      .split(',')
      .map((o) => o.trim()),
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
}
