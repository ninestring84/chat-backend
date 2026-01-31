import fastifyCors from '@fastify/cors';
import fastifyCsrfProtection from '@fastify/csrf-protection';
import fastifyHelmet from '@fastify/helmet';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { SwaggerModule } from '@nestjs/swagger';
import { I18nService } from 'nestjs-i18n';

import { AllExceptionsFilter } from './common/filters/all.exception.filter';
import { AuthGuard } from './common/guards/auth.guard';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { coresOption } from './common/setup/cores';
import { fastifyAdapter } from './common/setup/fastify';
import { helmetOption } from './common/setup/helmet';
import { RedisIoAdapter } from './common/setup/redisIoAdapter';
import { swaggerSetup } from './common/setup/swagger';
import { handleUncaughtError } from './common/setup/uncaughtError';
import { validationOption } from './common/setup/validation';
import { viewOption } from './common/setup/viewEngine';
import {
  Environment,
  NodeEnvironment,
} from './common/validators/env.validator';
import { I18nTranslations } from './localization/generated/i18n.generated';
import { AppModule } from './modules/app/app.module';
import { CacheService } from './modules/cache/cache.service';
import { DatabaseService } from './modules/database/database.service';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    fastifyAdapter,
  );

  const jwtService = app.get(JwtService);
  const database = app.get(DatabaseService);
  const cacheService = app.get(CacheService);
  const configService = app.get(ConfigService);
  const httpAdapterHost = app.get(HttpAdapterHost);
  const i18nService = app.get(I18nService<I18nTranslations>);
  const redisIoAdapter = new RedisIoAdapter(app, configService);

  await redisIoAdapter.connectToRedis();
  await app.register(fastifyCsrfProtection);
  await app.register(fastifyCors, coresOption);
  await app.register(fastifyHelmet, helmetOption);

  app.useWebSocketAdapter(redisIoAdapter);
  app.useGlobalGuards(new AuthGuard(jwtService, cacheService, configService));
  app.useGlobalInterceptors(new LoggingInterceptor(database));
  app.useGlobalPipes(new ValidationPipe(validationOption));
  app.useGlobalFilters(
    new AllExceptionsFilter(
      database,
      i18nService,
      configService,
      httpAdapterHost,
    ),
  );

  app.setViewEngine(viewOption);
  app.enableShutdownHooks();

  if (configService.get(Environment.NODE_ENV) !== NodeEnvironment.PRODUCTION) {
    SwaggerModule.setup('api', app, swaggerSetup(app));
  }

  await app.listen(Number(process.env.PORT ?? 3030), '0.0.0.0');

  process.on('uncaughtException', (error: Error) => {
    handleUncaughtError(error, database);
  });
}

bootstrap()
  .then(() => console.log(`🚀 Server on port ${process.env.PORT ?? 3030}`))
  .catch((err) => console.error('🆘 Failed to start server:', err));
