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
import { CampaignQuestionsService } from './campaign-questions.service';
import { CreateCampaignQuestionDto } from './dto/create-campaign-question.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

// Routes imbriquées sous une campagne, la logique reste dans CampaignQuestionsService
@ApiTags('campaign-questions')
@ApiBearerAuth()
@Controller('campaigns/:campaignId/questions')
export class CampaignQuestionsController {
  constructor(
    private readonly campaignQuestionsService: CampaignQuestionsService,
  ) {}

  @Get()
  findAll(@Param('campaignId', ParseUUIDPipe) campaignId: string) {
    return this.campaignQuestionsService.findAllInCampaign(campaignId);
  }

  @Post()
  @HttpCode(201)
  create(
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() createCampaignQuestionDto: CreateCampaignQuestionDto,
    @CurrentUser('sub') authorId: string,
  ) {
    return this.campaignQuestionsService.create(
      campaignId,
      createCampaignQuestionDto,
      authorId,
    );
  }
}
