import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { FindMySessionsQueryDto } from './dto/find-my-sessions-query.dto';
import { SessionsService } from './sessions.service';

// Séances de l'utilisateur connecté (MJ, y compris ses brouillons, ou participant actif)
@ApiTags('sessions')
@ApiBearerAuth()
@Controller('users/me/sessions')
export class MySessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  findAll(
    @Query() query: FindMySessionsQueryDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.sessionsService.findAll(
      { ...query, participating: true },
      userId,
    );
  }
}
