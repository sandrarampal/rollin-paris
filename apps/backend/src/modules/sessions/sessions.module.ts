import { Module } from '@nestjs/common';
import { SessionsController } from './sessions.controller';
import { MySessionsController } from './my-sessions.controller';
import { SessionsService } from './sessions.service';

@Module({
  controllers: [SessionsController, MySessionsController],
  providers: [SessionsService],
})
export class SessionsModule {}
