import 'reflect-metadata';
import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { IncomingMessage, ServerResponse } from 'http';
import helmet from 'helmet';
import { AppModule } from './app.module';

/** Build and configure the Nest app (shared by local/Docker and Vercel). */
async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({
    origin: (process.env.FRONTEND_URL || 'http://localhost:3000').split(',').map((u) => u.trim().replace(/\/$/, '')),
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // API docs at /api/docs (skipped on Vercel to keep cold starts fast; set ENABLE_DOCS=true to show them)
  if (!process.env.VERCEL || process.env.ENABLE_DOCS === 'true') {
    const docs = new DocumentBuilder().setTitle('Loons Seek API').setVersion('1.0').addBearerAuth().build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, docs));
  }

  await app.init();
  return app;
}

/**
 * Vercel: export a request handler. The app is created once per function instance
 * (first request after a cold start) and reused for every request after that.
 */
let appPromise: Promise<INestApplication> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!appPromise) {
    appPromise = createApp().catch((err) => {
      appPromise = null; // let the next request retry instead of failing forever
      throw err;
    });
  }
  const app = await appPromise;
  app.getHttpAdapter().getInstance()(req, res);
}

/** Local development, Docker, Railway, a VPS: start a normal long-running server. */
if (!process.env.VERCEL) {
  createApp().then(async (app) => {
    const port = Number(process.env.PORT || 4000);
    await app.listen(port);
    Logger.log(`API running on http://localhost:${port}/api  (docs: /api/docs)`, 'Bootstrap');
  });
}
