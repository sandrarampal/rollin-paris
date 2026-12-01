import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CampaignApplicationsService } from './campaign-applications.service';

@ApiTags('campaign-applications')
@ApiCookieAuth()
@Controller('users/me/applications')
export class MyApplicationsController {
  constructor(
    private readonly campaignApplicationsService: CampaignApplicationsService,
  ) {}

  // Candidatures reçues (en attente) sur les campagnes que l'utilisateur mène
  @Get()
  findAll(@CurrentUser('sub') userId: string) {
    return this.campaignApplicationsService.findPendingForGameMaster(userId);
  }

  // Candidatures envoyées par l'utilisateur, avec leur statut
  @Get('sent')
  findSent(@CurrentUser('sub') userId: string) {
    return this.campaignApplicationsService.findSentByApplicant(userId);
  }
}
