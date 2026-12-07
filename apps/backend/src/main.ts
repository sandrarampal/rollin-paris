import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { ACCESS_TOKEN_COOKIE } from './modules/auth/auth-cookie';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Remplit req.cookies, où le guard lit le JWT
  app.use(cookieParser());

  // En-têtes HTTP de sécurité (nosniff, HSTS, CSP, X-Frame-Options...)
  app.use(helmet());

  // Pas de CORS : le front appelle l'API via son propre proxy (même origine)

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Rollin Paris API')
    .setDescription('API documentation for the Rollin Paris backend')
    .setVersion('1.0')
    // Le login posé depuis Swagger (même origine) envoie ensuite le cookie
    .addCookieAuth(ACCESS_TOKEN_COOKIE)
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
