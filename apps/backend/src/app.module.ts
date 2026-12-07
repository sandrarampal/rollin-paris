import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.validation';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './modules/users/users.module';
import { LocationsModule } from './modules/locations/locations.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { AuthModule } from './modules/auth/auth.module';
import { GameSystemsModule } from './modules/game-systems/game-systems.module';
import { CharactersModule } from './modules/characters/characters.module';
import { CampaignQuestionsModule } from './modules/campaign-questions/campaign-questions.module';
import { CampaignApplicationsModule } from './modules/campaign-applications/campaign-applications.module';
import { SessionsModule } from './modules/sessions/sessions.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Utilisé uniquement par LoginThrottlerGuard : 5 tentatives par minute
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    LocationsModule,
    CampaignsModule,
    CharactersModule,
    CampaignQuestionsModule,
    CampaignApplicationsModule,
    GameSystemsModule,
    SessionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
