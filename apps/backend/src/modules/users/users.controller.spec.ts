import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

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
      findOne: jest.fn(),
      create: jest.fn(),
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

  it('findAll delegates to UsersService.findAll', async () => {
    usersService.findAll.mockResolvedValue([safeUser]);

    const result = await controller.findAll();

    expect(usersService.findAll).toHaveBeenCalled();
    expect(result).toEqual([safeUser]);
  });

  it('findOne delegates to UsersService.findOne', async () => {
    usersService.findOne.mockResolvedValue(safeUser);

    const result = await controller.findOne(safeUser.id);

    expect(usersService.findOne).toHaveBeenCalledWith(safeUser.id);
    expect(result).toBe(safeUser);
  });

  it('create delegates to UsersService.create', async () => {
    const dto = {
      email: safeUser.email,
      pseudo: safeUser.pseudo,
      password: 'password123',
    };
    usersService.create.mockResolvedValue(safeUser);

    const result = await controller.create(dto);

    expect(usersService.create).toHaveBeenCalledWith(dto);
    expect(result).toBe(safeUser);
  });

  it('update delegates to UsersService.update', async () => {
    const dto = { pseudo: 'renamed' };
    usersService.update.mockResolvedValue({ ...safeUser, ...dto });

    const result = await controller.update(safeUser.id, dto);

    expect(usersService.update).toHaveBeenCalledWith(safeUser.id, dto);
    expect(result).toEqual({ ...safeUser, ...dto });
  });

  it('remove delegates to UsersService.remove', async () => {
    usersService.remove.mockResolvedValue(undefined);

    await controller.remove(safeUser.id);

    expect(usersService.remove).toHaveBeenCalledWith(safeUser.id);
  });
});
