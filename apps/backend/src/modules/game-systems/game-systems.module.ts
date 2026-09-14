import { Module } from '@nestjs/common';
import { GameSystemsService } from './game-systems.service';
import { GameSystemsController } from './game-systems.controller';

@Module({
  controllers: [GameSystemsController],
  providers: [GameSystemsService],
})
export class GameSystemsModule {}
