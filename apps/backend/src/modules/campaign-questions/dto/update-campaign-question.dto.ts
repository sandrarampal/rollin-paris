import { PartialType } from '@nestjs/swagger';
import { CreateCampaignQuestionDto } from './create-campaign-question.dto';

export class UpdateCampaignQuestionDto extends PartialType(
  CreateCampaignQuestionDto,
) {}
