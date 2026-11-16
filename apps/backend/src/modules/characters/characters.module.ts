import { Module } from '@nestjs/common';
import { CharactersService } from './characters.service';
import { CharactersController } from './characters.controller';
import { CampaignCharactersController } from './campaign-characters.controller';

@Module({
  controllers: [CharactersController, CampaignCharactersController],
  providers: [CharactersService],
})
export class CharactersModule {}
