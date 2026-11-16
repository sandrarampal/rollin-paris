import { Test, TestingModule } from '@nestjs/testing';
import { CampaignCharactersController } from './campaign-characters.controller';
import { CharactersService } from './characters.service';

describe('CampaignCharactersController', () => {
  let controller: CampaignCharactersController;
  let charactersService: {
    findAllInCampaign: jest.Mock;
  };

  const character = {
    id: 'character-1',
    name: 'Onyx Brasswick',
    campaignId: 'campaign-1',
    playerId: 'player-1',
  };

  beforeEach(async () => {
    charactersService = {
      findAllInCampaign: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CampaignCharactersController],
      providers: [{ provide: CharactersService, useValue: charactersService }],
    }).compile();

    controller = module.get<CampaignCharactersController>(
      CampaignCharactersController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll delegates to CharactersService.findAllInCampaign with the current user', async () => {
    charactersService.findAllInCampaign.mockResolvedValue([character]);

    const result = await controller.findAll('campaign-1', 'player-1');

    expect(charactersService.findAllInCampaign).toHaveBeenCalledWith(
      'campaign-1',
      'player-1',
    );
    expect(result).toEqual([character]);
  });
});
