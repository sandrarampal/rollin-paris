import { Test, TestingModule } from '@nestjs/testing';
import { MySessionsController } from './my-sessions.controller';
import { SessionsService } from './sessions.service';

describe('MySessionsController', () => {
  let controller: MySessionsController;
  const sessionsService = { findAll: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MySessionsController],
      providers: [{ provide: SessionsService, useValue: sessionsService }],
    }).compile();

    controller = module.get(MySessionsController);
  });

  it('always restricts the listing to the sessions of the current user', async () => {
    const page = { items: [], total: 0, take: 3, skip: 0 };
    sessionsService.findAll.mockResolvedValue(page);

    await expect(
      controller.findAll({ take: 3, participating: false }, 'user-1'),
    ).resolves.toBe(page);
    expect(sessionsService.findAll).toHaveBeenCalledWith(
      { take: 3, participating: true },
      'user-1',
    );
  });
});
