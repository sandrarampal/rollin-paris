import { Test, TestingModule } from '@nestjs/testing';
import { MyApplicationsController } from './my-applications.controller';
import { CampaignApplicationsService } from './campaign-applications.service';

describe('MyApplicationsController', () => {
  let controller: MyApplicationsController;
  const campaignApplicationsService = { findPendingForGameMaster: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MyApplicationsController],
      providers: [
        {
          provide: CampaignApplicationsService,
          useValue: campaignApplicationsService,
        },
      ],
    }).compile();

    controller = module.get(MyApplicationsController);
  });

  it('lists the pending applications received by the current user', async () => {
    const applications = [{ id: 'app-1' }];
    campaignApplicationsService.findPendingForGameMaster.mockResolvedValue(
      applications,
    );

    await expect(controller.findAll('user-1')).resolves.toBe(applications);
    expect(
      campaignApplicationsService.findPendingForGameMaster,
    ).toHaveBeenCalledWith('user-1');
  });
});
