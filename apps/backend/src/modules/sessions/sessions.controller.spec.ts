import { ParticipationStatus } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';

describe('SessionsController', () => {
  let controller: SessionsController;
  let sessionsService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    cancel: jest.Mock;
    respond: jest.Mock;
    removeParticipant: jest.Mock;
    reinstateParticipant: jest.Mock;
    inviteParticipant: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    sessionsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      cancel: jest.fn(),
      respond: jest.fn(),
      removeParticipant: jest.fn(),
      reinstateParticipant: jest.fn(),
      inviteParticipant: jest.fn(),
      remove: jest.fn(),
    };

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

  it('findAll delegates to SessionsService.findAll with the current user', async () => {
    const query = { participating: true };
    sessionsService.findAll.mockResolvedValue([]);

    await expect(controller.findAll(query, 'user-1')).resolves.toEqual([]);
    expect(sessionsService.findAll).toHaveBeenCalledWith(query, 'user-1');
  });

  it('findOne delegates to SessionsService.findOne with the current user', async () => {
    sessionsService.findOne.mockResolvedValue({ id: 'session-1' });

    await expect(controller.findOne('session-1', 'user-1')).resolves.toEqual({
      id: 'session-1',
    });
    expect(sessionsService.findOne).toHaveBeenCalledWith('session-1', 'user-1');
  });

  it('update delegates to SessionsService.update with the current user', async () => {
    const dto = { title: 'Nouveau titre' };
    sessionsService.update.mockResolvedValue({ id: 'session-1' });

    await expect(controller.update('session-1', dto, 'gm-1')).resolves.toEqual({
      id: 'session-1',
    });
    expect(sessionsService.update).toHaveBeenCalledWith(
      'session-1',
      dto,
      'gm-1',
    );
  });

  it('cancel delegates to SessionsService.cancel with the current user', async () => {
    sessionsService.cancel.mockResolvedValue({ id: 'session-1' });

    await expect(controller.cancel('session-1', 'gm-1')).resolves.toEqual({
      id: 'session-1',
    });
    expect(sessionsService.cancel).toHaveBeenCalledWith('session-1', 'gm-1');
  });

  it('respond delegates to SessionsService.respond with the current user', async () => {
    const dto = { status: ParticipationStatus.CONFIRMED };
    sessionsService.respond.mockResolvedValue(dto);

    await expect(
      controller.respond('session-1', dto, 'player-1'),
    ).resolves.toBe(dto);
    expect(sessionsService.respond).toHaveBeenCalledWith(
      'session-1',
      dto,
      'player-1',
    );
  });

  it('removeParticipant delegates to SessionsService.removeParticipant', async () => {
    sessionsService.removeParticipant.mockResolvedValue(undefined);

    await controller.removeParticipant('session-1', 'player-1', 'gm-1');

    expect(sessionsService.removeParticipant).toHaveBeenCalledWith(
      'session-1',
      'player-1',
      'gm-1',
    );
  });

  it('inviteParticipant delegates to SessionsService.inviteParticipant', async () => {
    const participation = { role: 'PLAYER', status: 'PENDING' };
    sessionsService.inviteParticipant.mockResolvedValue(participation);

    await expect(
      controller.inviteParticipant('session-1', 'player-1', 'gm-1'),
    ).resolves.toBe(participation);
    expect(sessionsService.inviteParticipant).toHaveBeenCalledWith(
      'session-1',
      'player-1',
      'gm-1',
    );
  });

  it('reinstateParticipant delegates to SessionsService.reinstateParticipant', async () => {
    const participation = { role: 'PLAYER', status: 'PENDING' };
    sessionsService.reinstateParticipant.mockResolvedValue(participation);

    await expect(
      controller.reinstateParticipant('session-1', 'player-1', 'gm-1'),
    ).resolves.toBe(participation);
    expect(sessionsService.reinstateParticipant).toHaveBeenCalledWith(
      'session-1',
      'player-1',
      'gm-1',
    );
  });

  it('remove delegates to SessionsService.remove with the current user', async () => {
    sessionsService.remove.mockResolvedValue(undefined);

    await controller.remove('session-1', 'gm-1');

    expect(sessionsService.remove).toHaveBeenCalledWith('session-1', 'gm-1');
  });
});
