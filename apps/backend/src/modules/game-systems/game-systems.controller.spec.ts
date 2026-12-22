import { Test, TestingModule } from '@nestjs/testing';
import { GameSystemsController } from './game-systems.controller';
import { GameSystemsService } from './game-systems.service';

describe('GameSystemsController', () => {
  let controller: GameSystemsController;
  let gameSystemsService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
  };

  const gameSystem = {
    id: 'gs-1',
    name: 'Dungeons & Dragons',
    description: 'Fantasy TTRPG',
    createdAt: new Date(),
  };

  beforeEach(async () => {
    gameSystemsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [GameSystemsController],
      providers: [
        { provide: GameSystemsService, useValue: gameSystemsService },
      ],
    }).compile();

    controller = module.get<GameSystemsController>(GameSystemsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create delegates to GameSystemsService.create', async () => {
    const dto = { name: gameSystem.name, description: gameSystem.description };
    gameSystemsService.create.mockResolvedValue(gameSystem);

    const result = await controller.create(dto);

    expect(gameSystemsService.create).toHaveBeenCalledWith(dto);
    expect(result).toBe(gameSystem);
  });

  it('findAll delegates to GameSystemsService.findAll', async () => {
    gameSystemsService.findAll.mockResolvedValue([gameSystem]);

    const result = await controller.findAll();

    expect(gameSystemsService.findAll).toHaveBeenCalled();
    expect(result).toEqual([gameSystem]);
  });

  it('findOne delegates to GameSystemsService.findOne', async () => {
    gameSystemsService.findOne.mockResolvedValue(gameSystem);

    const result = await controller.findOne(gameSystem.id);

    expect(gameSystemsService.findOne).toHaveBeenCalledWith(gameSystem.id);
    expect(result).toBe(gameSystem);
  });
});
