import { Test, TestingModule } from '@nestjs/testing';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';

describe('SessionsController', () => {
  let controller: SessionsController;
  let sessionsService: { create: jest.Mock };

  beforeEach(async () => {
    sessionsService = { create: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SessionsController],
      providers: [{ provide: SessionsService, useValue: sessionsService }],
    }).compile();

    controller = module.get<SessionsController>(SessionsController);
  });

  it('create delegates to SessionsService.create with the current user', async () => {
    const dto = { title: 'Ravenloft' } as CreateSessionDto;
    sessionsService.create.mockResolvedValue({ id: 'session-1' });

    const result = await controller.create(dto, 'gm-1');

    expect(sessionsService.create).toHaveBeenCalledWith(dto, 'gm-1');
    expect(result).toEqual({ id: 'session-1' });
  });
});
