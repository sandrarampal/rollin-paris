import {
  Controller,
  Body,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { FindCampaignsQueryDto } from './dto/find-campaigns-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('campaigns')
@ApiCookieAuth()
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  findAll(@Query() query: FindCampaignsQueryDto) {
    return this.campaignsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.campaignsService.findOne(id);
  }

  @Post()
  @HttpCode(201)
  create(
    @Body() createCampaignDto: CreateCampaignDto,
    @CurrentUser('sub') gameMasterId: string,
  ) {
    return this.campaignsService.create(createCampaignDto, gameMasterId);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCampaignDto: UpdateCampaignDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignsService.update(id, updateCampaignDto, userId);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignsService.remove(id, userId);
  }

  @Delete(':id/members/:memberId')
  @HttpCode(204)
  removeMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.campaignsService.removeMember(id, memberId, userId);
  }
}
