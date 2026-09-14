import { Test, TestingModule } from '@nestjs/testing';
import { GameSystemsService } from './game-systems.service';

describe('GameSystemsService', () => {
  let service: GameSystemsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GameSystemsService],
    }).compile();

    service = module.get<GameSystemsService>(GameSystemsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
