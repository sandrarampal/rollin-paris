import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateSessionDto } from './dto/create-session.dto';
import { FindSessionsQueryDto } from './dto/find-sessions-query.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { RespondParticipationDto } from './dto/respond-participation.dto';
import { SessionsService } from './sessions.service';

@ApiTags('sessions')
@ApiCookieAuth()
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

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSessionDto: UpdateSessionDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.update(id, updateSessionDto, userId);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.cancel(id, userId);
  }

  @Put(':id/participation')
  respond(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() respondParticipationDto: RespondParticipationDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.respond(id, respondParticipationDto, userId);
  }

  @Post(':id/participants/:playerId')
  @HttpCode(201)
  inviteParticipant(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('playerId', ParseUUIDPipe) playerId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.inviteParticipant(id, playerId, userId);
  }

  @Delete(':id/participants/:playerId')
  @HttpCode(204)
  removeParticipant(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('playerId', ParseUUIDPipe) playerId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.removeParticipant(id, playerId, userId);
  }

  @Post(':id/participants/:playerId/reinstate')
  @HttpCode(200)
  reinstateParticipant(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('playerId', ParseUUIDPipe) playerId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.reinstateParticipant(id, playerId, userId);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.remove(id, userId);
  }
}
