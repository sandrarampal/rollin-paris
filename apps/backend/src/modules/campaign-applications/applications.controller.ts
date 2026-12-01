import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { CampaignApplicationsService } from './campaign-applications.service';
import { UpdateCampaignApplicationStatusDto } from './dto/update-campaign-application-status.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('campaign-applications')
@ApiCookieAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(
    private readonly campaignApplicationsService: CampaignApplicationsService,
  ) {}

  @Patch(':id')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    updateCampaignApplicationStatusDto: UpdateCampaignApplicationStatusDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignApplicationsService.updateStatus(
      id,
      updateCampaignApplicationStatusDto,
      userId,
    );
  }
}
