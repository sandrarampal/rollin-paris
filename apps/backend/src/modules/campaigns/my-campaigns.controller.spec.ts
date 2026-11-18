import { Test, TestingModule } from '@nestjs/testing';
import { CampaignStatus } from '@prisma/client';
import { MyCampaignsController } from './my-campaigns.controller';
import { CampaignsService } from './campaigns.service';

describe('MyCampaignsController', () => {
  let controller: MyCampaignsController;
  const campaignsService = { findMine: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MyCampaignsController],
      providers: [{ provide: CampaignsService, useValue: campaignsService }],
    }).compile();

    controller = module.get(MyCampaignsController);
  });

  it('lists the campaigns of the current user with the given status', async () => {
    const campaigns = [{ id: 'campaign-1' }];
    campaignsService.findMine.mockResolvedValue(campaigns);

    await expect(
      controller.findAll({ status: CampaignStatus.OPEN }, 'user-1'),
    ).resolves.toBe(campaigns);
    expect(campaignsService.findMine).toHaveBeenCalledWith(
      'user-1',
      CampaignStatus.OPEN,
    );
  });
});
