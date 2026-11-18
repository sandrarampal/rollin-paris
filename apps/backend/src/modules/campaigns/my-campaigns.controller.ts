import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { FindMyCampaignsQueryDto } from './dto/find-my-campaigns-query.dto';
import { CampaignsService } from './campaigns.service';

@ApiTags('campaigns')
@ApiBearerAuth()
@Controller('users/me/campaigns')
export class MyCampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  findAll(
    @Query() { status }: FindMyCampaignsQueryDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignsService.findMine(userId, status);
  }
}
