import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateCharacterDto } from './create-character.dto';

// campaignId est exclu : un personnage ne change pas de campagne via l'update
export class UpdateCharacterDto extends PartialType(
  OmitType(CreateCharacterDto, ['campaignId'] as const),
) {}
