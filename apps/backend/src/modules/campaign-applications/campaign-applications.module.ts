import { Module } from '@nestjs/common';
import { CampaignApplicationsService } from './campaign-applications.service';
import { CampaignApplicationsController } from './campaign-applications.controller';

@Module({
  controllers: [CampaignApplicationsController],
  providers: [CampaignApplicationsService],
})
export class CampaignApplicationsModule {}
