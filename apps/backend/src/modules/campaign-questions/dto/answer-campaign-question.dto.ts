import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AnswerCampaignQuestionDto {
  @ApiProperty({
    example: 'Non, des dés sont prêtés sur place.',
    maxLength: 2000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  answer: string;
}
