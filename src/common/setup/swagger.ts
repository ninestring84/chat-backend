import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const swaggerSetup = (app: INestApplication) =>
  SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('cocoa')
      .setDescription('cocoa API document')
      .setVersion('1.0')
      // .addApiKey(
      //   {
      //     description: 'Enter language code (e.g., "en", "ja", "ko")',
      //     name: 'X-Language',
      //     'x-tokenName': 'X-Language',
      //     type: 'apiKey',
      //     in: 'Header',
      //   },
      //   'X-Language',
      // )
      .addBearerAuth(
        {
          description: `Please enter token in following format: Bearer <JWT>`,
          name: 'Authorization',
          bearerFormat: 'Bearer',
          scheme: 'Bearer',
          type: 'http',
          in: 'Header',
        },
        'token',
      )
      .build(),
  );
