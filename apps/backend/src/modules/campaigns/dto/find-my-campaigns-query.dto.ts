import { PickType } from '@nestjs/swagger';
import { FindCampaignsQueryDto } from './find-campaigns-query.dto';

export class FindMyCampaignsQueryDto extends PickType(FindCampaignsQueryDto, [
  'status',
] as const) {}
