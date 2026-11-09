import { Module } from '@nestjs/common';
import { CampaignApplicationsService } from './campaign-applications.service';
import { CampaignApplicationsController } from './campaign-applications.controller';
import { ApplicationsController } from './applications.controller';

@Module({
  controllers: [CampaignApplicationsController, ApplicationsController],
  providers: [CampaignApplicationsService],
})
export class CampaignApplicationsModule {}
