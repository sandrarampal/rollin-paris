import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: {
    findAll: jest.Mock;
    search: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const currentUser = { sub: 'user-1', email: 'test@example.com' };

  const safeUser = {
    id: 'user-1',
    email: 'test@example.com',
    pseudo: 'tester',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    usersService = {
      findAll: jest.fn(),
      search: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('search delegates to UsersService.search with the pseudo', async () => {
    usersService.search.mockResolvedValue([]);

    await expect(controller.search({ pseudo: 'bru' })).resolves.toEqual([]);
    expect(usersService.search).toHaveBeenCalledWith('bru');
  });

  it('findAll delegates to UsersService.findAll', async () => {
    usersService.findAll.mockResolvedValue([safeUser]);

    const result = await controller.findAll();

    expect(usersService.findAll).toHaveBeenCalled();
    expect(result).toEqual([safeUser]);
  });

  it('findOne delegates to UsersService.findOne with the current user id', async () => {
    usersService.findOne.mockResolvedValue(safeUser);

    const result = await controller.findOne(currentUser);

    expect(usersService.findOne).toHaveBeenCalledWith(currentUser.sub);
    expect(result).toBe(safeUser);
  });

  it('update delegates to UsersService.update with the current user id', async () => {
    const dto = { pseudo: 'renamed' };
    usersService.update.mockResolvedValue({ ...safeUser, ...dto });

    const result = await controller.update(currentUser, dto);

    expect(usersService.update).toHaveBeenCalledWith(currentUser.sub, dto);
    expect(result).toEqual({ ...safeUser, ...dto });
  });

  it('remove delegates to UsersService.remove with the current user id', async () => {
    usersService.remove.mockResolvedValue(undefined);

    await controller.remove(currentUser);

    expect(usersService.remove).toHaveBeenCalledWith(currentUser.sub);
  });
});
