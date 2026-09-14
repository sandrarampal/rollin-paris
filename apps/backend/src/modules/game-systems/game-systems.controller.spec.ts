import { Test, TestingModule } from '@nestjs/testing';
import { GameSystemsController } from './game-systems.controller';
import { GameSystemsService } from './game-systems.service';

describe('GameSystemsController', () => {
  let controller: GameSystemsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GameSystemsController],
      providers: [GameSystemsService],
    }).compile();

    controller = module.get<GameSystemsController>(GameSystemsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
