import { Test, TestingModule } from '@nestjs/testing';
import { CampaignQuestionsController } from './campaign-questions.controller';
import { CampaignQuestionsService } from './campaign-questions.service';

describe('CampaignQuestionsController', () => {
  let controller: CampaignQuestionsController;
  let campaignQuestionsService: {
    findAllInCampaign: jest.Mock;
    create: jest.Mock;
  };

  const question = {
    id: 'question-1',
    question: 'Faut-il apporter ses propres dés ?',
    campaignId: 'campaign-1',
    authorId: 'author-1',
  };

  beforeEach(async () => {
    campaignQuestionsService = {
      findAllInCampaign: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CampaignQuestionsController],
      providers: [
        {
          provide: CampaignQuestionsService,
          useValue: campaignQuestionsService,
        },
      ],
    }).compile();

    controller = module.get<CampaignQuestionsController>(
      CampaignQuestionsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll delegates to CampaignQuestionsService.findAllInCampaign', async () => {
    campaignQuestionsService.findAllInCampaign.mockResolvedValue([question]);

    const result = await controller.findAll('campaign-1');

    expect(campaignQuestionsService.findAllInCampaign).toHaveBeenCalledWith(
      'campaign-1',
    );
    expect(result).toEqual([question]);
  });

  it('create delegates to CampaignQuestionsService.create with the current user', async () => {
    const dto = { question: question.question };
    campaignQuestionsService.create.mockResolvedValue(question);

    const result = await controller.create('campaign-1', dto, 'author-1');

    expect(campaignQuestionsService.create).toHaveBeenCalledWith(
      'campaign-1',
      dto,
      'author-1',
    );
    expect(result).toBe(question);
  });
});
