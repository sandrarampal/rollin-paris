import { Test, TestingModule } from '@nestjs/testing';
import { ApplicationStatus } from '@prisma/client';
import { ApplicationsController } from './applications.controller';
import { CampaignApplicationsService } from './campaign-applications.service';

describe('ApplicationsController', () => {
  let controller: ApplicationsController;
  let campaignApplicationsService: { updateStatus: jest.Mock };

  beforeEach(async () => {
    campaignApplicationsService = { updateStatus: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApplicationsController],
      providers: [
        {
          provide: CampaignApplicationsService,
          useValue: campaignApplicationsService,
        },
      ],
    }).compile();

    controller = module.get<ApplicationsController>(ApplicationsController);
  });

  it('updateStatus delegates to CampaignApplicationsService.updateStatus with the current user', async () => {
    const dto = { status: ApplicationStatus.ACCEPTED };
    const updated = { id: 'application-1', ...dto };
    campaignApplicationsService.updateStatus.mockResolvedValue(updated);

    const result = await controller.updateStatus('application-1', dto, 'gm-1');

    expect(campaignApplicationsService.updateStatus).toHaveBeenCalledWith(
      'application-1',
      dto,
      'gm-1',
    );
    expect(result).toBe(updated);
  });
});
