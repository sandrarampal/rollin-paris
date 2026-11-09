import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CampaignApplicationsService } from './campaign-applications.service';
import { CreateCampaignApplicationDto } from './dto/create-campaign-application.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('campaign-applications')
@ApiBearerAuth()
@Controller('campaigns/:campaignId/applications')
export class CampaignApplicationsController {
  constructor(
    private readonly campaignApplicationsService: CampaignApplicationsService,
  ) {}

  @Get()
  findAll(
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignApplicationsService.findAllInCampaign(
      campaignId,
      userId,
    );
  }

  @Post()
  @HttpCode(201)
  create(
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() createCampaignApplicationDto: CreateCampaignApplicationDto,
    @CurrentUser('sub') applicantId: string,
  ) {
    return this.campaignApplicationsService.create(
      campaignId,
      createCampaignApplicationDto,
      applicantId,
    );
  }
}
