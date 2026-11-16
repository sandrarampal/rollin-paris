import { Test, TestingModule } from '@nestjs/testing';
import { CampaignStatus } from '@prisma/client';
import { CampaignsController } from './campaigns.controller';
import { CampaignsService } from './campaigns.service';

describe('CampaignsController', () => {
  let controller: CampaignsController;
  let campaignsService: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
    removeMember: jest.Mock;
  };

  const campaign = {
    id: 'campaign-1',
    name: 'The Lost Mine',
    description: 'A classic starter adventure',
    status: CampaignStatus.OPEN,
    maxPlayers: 5,
    averageSessionDuration: 180,
    experienceLevel: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    gameSystem: { name: 'Dungeons & Dragons' },
    gameSystemId: 'gs-1',
    gameMaster: { pseudo: 'gm' },
    gameMasterId: 'gm-1',
  };

  beforeEach(async () => {
    campaignsService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      removeMember: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CampaignsController],
      providers: [{ provide: CampaignsService, useValue: campaignsService }],
    }).compile();

    controller = module.get<CampaignsController>(CampaignsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll delegates to CampaignsService.findAll', async () => {
    campaignsService.findAll.mockResolvedValue([campaign]);

    const query = { name: 'lost', gameSystemId: 'gs-1' };
    const result = await controller.findAll(query);

    expect(campaignsService.findAll).toHaveBeenCalledWith(query);
    expect(result).toEqual([campaign]);
  });

  it('findOne delegates to CampaignsService.findOne', async () => {
    campaignsService.findOne.mockResolvedValue(campaign);

    const result = await controller.findOne(campaign.id);

    expect(campaignsService.findOne).toHaveBeenCalledWith(campaign.id);
    expect(result).toBe(campaign);
  });

  it('create delegates to CampaignsService.create', async () => {
    const dto = {
      name: campaign.name,
      status: CampaignStatus.OPEN,
      gameMasterId: campaign.gameMasterId,
      gameSystemId: campaign.gameSystemId,
    };
    campaignsService.create.mockResolvedValue(campaign);

    const result = await controller.create(dto, 'gm-1');

    expect(campaignsService.create).toHaveBeenCalledWith(dto, 'gm-1');
    expect(result).toBe(campaign);
  });

  it('update delegates to CampaignsService.update', async () => {
    const dto = { name: 'Renamed campaign' };
    const updated = { ...campaign, ...dto };
    campaignsService.update.mockResolvedValue(updated);

    const result = await controller.update(campaign.id, dto, 'user-1');

    expect(campaignsService.update).toHaveBeenCalledWith(
      campaign.id,
      dto,
      'user-1',
    );
    expect(result).toEqual(updated);
  });

  it('remove delegates to CampaignsService.remove', async () => {
    campaignsService.remove.mockResolvedValue(campaign);

    const result = await controller.remove(campaign.id, 'user-1');

    expect(campaignsService.remove).toHaveBeenCalledWith(campaign.id, 'user-1');
    expect(result).toBe(campaign);
  });

  it('removeMember delegates to CampaignsService.removeMember', async () => {
    campaignsService.removeMember.mockResolvedValue(undefined);

    await controller.removeMember(campaign.id, 'player-1', 'gm-1');

    expect(campaignsService.removeMember).toHaveBeenCalledWith(
      campaign.id,
      'player-1',
      'gm-1',
    );
  });
});
