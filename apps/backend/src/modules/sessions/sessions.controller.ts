import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateSessionDto } from './dto/create-session.dto';
import { FindSessionsQueryDto } from './dto/find-sessions-query.dto';
import { SessionsService } from './sessions.service';

@ApiTags('sessions')
@ApiBearerAuth()
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  findAll(
    @Query() query: FindSessionsQueryDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.findAll(query, userId);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.findOne(id, userId);
  }

  @Post()
  @HttpCode(201)
  create(
    @Body() createSessionDto: CreateSessionDto,
    @CurrentUser('sub') gameMasterId: string,
  ) {
    return this.sessionsService.create(createSessionDto, gameMasterId);
  }
}
