import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { LocationsService } from './locations.service';
import { FindAvailabilitiesQueryDto } from './dto/find-availabilities-query.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('locations')
@ApiBearerAuth()
@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get()
  findAll() {
    return this.locationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.locationsService.findOne(id);
  }

  @Get(':id/availabilities')
  findAvailabilities(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: FindAvailabilitiesQueryDto,
  ) {
    return this.locationsService.findAvailabilities(id, query);
  }
}
