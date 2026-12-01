import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { ACCESS_TOKEN_COOKIE } from './modules/auth/auth-cookie';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Remplit req.cookies, où le guard lit le JWT
  app.use(cookieParser());

  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? 'http://localhost:3000',
    // Autorise le navigateur à envoyer le cookie d'auth depuis le front
    credentials: true,
  });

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
