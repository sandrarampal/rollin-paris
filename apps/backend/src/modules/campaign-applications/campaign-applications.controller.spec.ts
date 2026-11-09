import { Test, TestingModule } from '@nestjs/testing';
import { CampaignApplicationsController } from './campaign-applications.controller';
import { CampaignApplicationsService } from './campaign-applications.service';

describe('CampaignApplicationsController', () => {
  let controller: CampaignApplicationsController;
  let campaignApplicationsService: {
    create: jest.Mock;
    findAllInCampaign: jest.Mock;
  };

  const application = {
    id: 'application-1',
    message: 'Je veux jouer !',
    campaignId: 'campaign-1',
    applicantId: 'applicant-1',
  };

  beforeEach(async () => {
    campaignApplicationsService = {
      create: jest.fn(),
      findAllInCampaign: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CampaignApplicationsController],
      providers: [
        {
          provide: CampaignApplicationsService,
          useValue: campaignApplicationsService,
        },
      ],
    }).compile();

    controller = module.get<CampaignApplicationsController>(
      CampaignApplicationsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create delegates to CampaignApplicationsService.create with the current user', async () => {
    const dto = { message: application.message };
    campaignApplicationsService.create.mockResolvedValue(application);

    const result = await controller.create('campaign-1', dto, 'applicant-1');

    expect(campaignApplicationsService.create).toHaveBeenCalledWith(
      'campaign-1',
      dto,
      'applicant-1',
    );
    expect(result).toBe(application);
  });

  it('findAll delegates to CampaignApplicationsService.findAllInCampaign with the current user', async () => {
    campaignApplicationsService.findAllInCampaign.mockResolvedValue([
      application,
    ]);

    const result = await controller.findAll('campaign-1', 'gm-1');

    expect(campaignApplicationsService.findAllInCampaign).toHaveBeenCalledWith(
      'campaign-1',
      'gm-1',
    );
    expect(result).toEqual([application]);
  });
});
