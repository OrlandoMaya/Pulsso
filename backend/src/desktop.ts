import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { AddressInfo } from 'net';
import { createConnection } from 'mongoose';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { Mail, MailService } from './mail/mail.service';

/**
 * Entrada de la API dentro de la app de escritorio (desktop/): Electron la lanza como proceso
 * aparte, con las variables de entorno ya puestas, y se entera por mensajes de cómo va.
 */
type Message =
  | { type: 'ready'; port: number }
  | { type: 'error'; message: string }
  | { type: 'reset-link'; url: string };

const parent = (process as unknown as { parentPort: { postMessage(m: Message): void } }).parentPort;

async function bootstrap() {
  // Nest reintenta durante minutos si la base no responde: comprobarla antes para avisar pronto
  const probe = createConnection(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 12_000 });
  try {
    await probe.asPromise();
  } finally {
    await probe.close().catch(() => {});
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { abortOnError: false });
  configureApp(app);

  // En el escritorio no hay correo saliente: el enlace de recuperación se abre en la propia ventana
  app.get(MailService, { strict: false }).send = async (mail: Mail) => {
    const url = mail.text.match(/\S+\/restablecer\?token=\w+/)?.[0];
    if (url) parent.postMessage({ type: 'reset-link', url });
  };

  // Solo este equipo, y en un puerto libre cualquiera
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  parent.postMessage({ type: 'ready', port });
}

bootstrap().catch((e: Error) => {
  console.error(e);
  parent.postMessage({ type: 'error', message: e.message });
});
