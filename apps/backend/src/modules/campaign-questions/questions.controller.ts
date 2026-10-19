import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CampaignQuestionsService } from './campaign-questions.service';
import { UpdateCampaignQuestionDto } from './dto/update-campaign-question.dto';
import { AnswerCampaignQuestionDto } from './dto/answer-campaign-question.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('campaign-questions')
@ApiBearerAuth()
@Controller('questions')
export class QuestionsController {
  constructor(
    private readonly campaignQuestionsService: CampaignQuestionsService,
  ) {}

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCampaignQuestionDto: UpdateCampaignQuestionDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignQuestionsService.update(
      id,
      updateCampaignQuestionDto,
      userId,
    );
  }

  @Patch(':id/answer')
  answer(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() answerCampaignQuestionDto: AnswerCampaignQuestionDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignQuestionsService.answer(
      id,
      answerCampaignQuestionDto,
      userId,
    );
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignQuestionsService.remove(id, userId);
  }
}
