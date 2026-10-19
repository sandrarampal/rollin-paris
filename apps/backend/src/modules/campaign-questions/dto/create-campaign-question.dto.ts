import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCampaignQuestionDto {
  @ApiProperty({
    example: 'Faut-il apporter ses propres dés ?',
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  question: string;
}
