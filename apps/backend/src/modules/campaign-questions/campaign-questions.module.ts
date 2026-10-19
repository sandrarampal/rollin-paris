import { Module } from '@nestjs/common';
import { CampaignQuestionsService } from './campaign-questions.service';
import { CampaignQuestionsController } from './campaign-questions.controller';
import { QuestionsController } from './questions.controller';

@Module({
  controllers: [CampaignQuestionsController, QuestionsController],
  providers: [CampaignQuestionsService],
})
export class CampaignQuestionsModule {}
