import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CharactersService } from './characters.service';
import { CurrentUser } from '../modules/auth/decorators/current-user.decorator';

// Routes imbriquées sous une campagne, la logique reste dans CharactersService
@ApiTags('characters')
@ApiBearerAuth()
@Controller('campaigns/:campaignId/characters')
export class CampaignCharactersController {
  constructor(private readonly charactersService: CharactersService) {}

  @Get()
  findAll(
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.charactersService.findAllInCampaign(campaignId, userId);
  }
}
