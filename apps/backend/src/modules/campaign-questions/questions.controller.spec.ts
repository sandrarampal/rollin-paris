import { Test, TestingModule } from '@nestjs/testing';
import { QuestionsController } from './questions.controller';
import { CampaignQuestionsService } from './campaign-questions.service';

describe('QuestionsController', () => {
  let controller: QuestionsController;
  let campaignQuestionsService: {
    update: jest.Mock;
    answer: jest.Mock;
    remove: jest.Mock;
  };

  const question = {
    id: 'question-1',
    question: 'Faut-il apporter ses propres dés ?',
    answer: 'Non, des dés sont prêtés sur place.',
    campaignId: 'campaign-1',
    authorId: 'author-1',
  };

  beforeEach(async () => {
    campaignQuestionsService = {
      update: jest.fn(),
      answer: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionsController],
      providers: [
        {
          provide: CampaignQuestionsService,
          useValue: campaignQuestionsService,
        },
      ],
    }).compile();

    controller = module.get<QuestionsController>(QuestionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('update delegates to CampaignQuestionsService.update with the current user', async () => {
    const dto = { question: question.question };
    campaignQuestionsService.update.mockResolvedValue(question);

    const result = await controller.update('question-1', dto, 'author-1');

    expect(campaignQuestionsService.update).toHaveBeenCalledWith(
      'question-1',
      dto,
      'author-1',
    );
    expect(result).toBe(question);
  });

  it('answer delegates to CampaignQuestionsService.answer with the current user', async () => {
    const dto = { answer: question.answer };
    campaignQuestionsService.answer.mockResolvedValue(question);

    const result = await controller.answer('question-1', dto, 'gm-1');

    expect(campaignQuestionsService.answer).toHaveBeenCalledWith(
      'question-1',
      dto,
      'gm-1',
    );
    expect(result).toBe(question);
  });

  it('remove delegates to CampaignQuestionsService.remove with the current user', async () => {
    campaignQuestionsService.remove.mockResolvedValue(question);

    await controller.remove('question-1', 'author-1');

    expect(campaignQuestionsService.remove).toHaveBeenCalledWith(
      'question-1',
      'author-1',
    );
  });
});
