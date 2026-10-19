import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CampaignStatus } from '@prisma/client';
import { CampaignQuestionsService } from './campaign-questions.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('CampaignQuestionsService', () => {
  let service: CampaignQuestionsService;
  let prisma: {
    campaignQuestion: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    campaign: {
      findUnique: jest.Mock;
    };
  };

  const authorId = 'author-1';
  const gameMasterId = 'gm-1';
  const otherUserId = 'other-1';
  const campaignId = 'campaign-1';

  const authorSelect = { author: { select: { id: true, pseudo: true } } };

  const question = {
    id: 'question-1',
    question: 'Faut-il apporter ses propres dés ?',
    answer: null,
    answeredAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    campaignId,
    authorId,
    author: { id: authorId, pseudo: 'BrunoLeBarde' },
  };

  // Ce que renvoie la requête de vérification des droits
  const ownership = { authorId, answer: null, campaign: { gameMasterId } };

  beforeEach(async () => {
    prisma = {
      campaignQuestion: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      campaign: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignQuestionsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CampaignQuestionsService>(CampaignQuestionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllInCampaign', () => {
    it('returns the questions of the campaign, newest first', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        status: CampaignStatus.OPEN,
        gameMasterId,
      });
      prisma.campaignQuestion.findMany.mockResolvedValue([question]);

      const result = await service.findAllInCampaign(campaignId);

      expect(prisma.campaignQuestion.findMany).toHaveBeenCalledWith({
        where: { campaignId },
        include: authorSelect,
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual([question]);
    });

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(service.findAllInCampaign(campaignId)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.campaignQuestion.findMany).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    const dto = { question: question.question };

    it('creates the question on an open campaign', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        status: CampaignStatus.OPEN,
        gameMasterId,
      });
      prisma.campaignQuestion.create.mockResolvedValue(question);

      const result = await service.create(campaignId, dto, authorId);

      expect(prisma.campaignQuestion.create).toHaveBeenCalledWith({
        data: {
          question: dto.question,
          campaign: { connect: { id: campaignId } },
          author: { connect: { id: authorId } },
        },
        include: authorSelect,
      });
      expect(result).toBe(question);
    });

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);

      await expect(service.create(campaignId, dto, authorId)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.campaignQuestion.create).not.toHaveBeenCalled();
    });

    it.each([
      CampaignStatus.CLOSED,
      CampaignStatus.PAUSED,
      CampaignStatus.COMPLETED,
    ])('throws ForbiddenException when the campaign is %s', async (status) => {
      prisma.campaign.findUnique.mockResolvedValue({ status, gameMasterId });

      await expect(service.create(campaignId, dto, authorId)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.campaignQuestion.create).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when the game master asks on their own campaign', async () => {
      prisma.campaign.findUnique.mockResolvedValue({
        status: CampaignStatus.OPEN,
        gameMasterId,
      });

      await expect(
        service.create(campaignId, dto, gameMasterId),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.campaignQuestion.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const dto = { question: 'Faut-il apporter ses propres dés à 20 faces ?' };

    it('lets the author modify an unanswered question', async () => {
      const updated = { ...question, ...dto };
      prisma.campaignQuestion.findUnique.mockResolvedValue(ownership);
      prisma.campaignQuestion.update.mockResolvedValue(updated);

      const result = await service.update(question.id, dto, authorId);

      expect(prisma.campaignQuestion.update).toHaveBeenCalledWith({
        where: { id: question.id },
        data: { question: dto.question },
        include: authorSelect,
      });
      expect(result).toBe(updated);
    });

    it('throws NotFoundException when the question does not exist', async () => {
      prisma.campaignQuestion.findUnique.mockResolvedValue(null);

      await expect(service.update(question.id, dto, authorId)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.campaignQuestion.update).not.toHaveBeenCalled();
    });

    it.each([gameMasterId, otherUserId])(
      'throws ForbiddenException when %s is not the author',
      async (userId) => {
        prisma.campaignQuestion.findUnique.mockResolvedValue(ownership);

        await expect(service.update(question.id, dto, userId)).rejects.toThrow(
          ForbiddenException,
        );
        expect(prisma.campaignQuestion.update).not.toHaveBeenCalled();
      },
    );

    it('throws ForbiddenException when the question is already answered', async () => {
      prisma.campaignQuestion.findUnique.mockResolvedValue({
        ...ownership,
        answer: 'Non, des dés sont prêtés sur place.',
      });

      await expect(service.update(question.id, dto, authorId)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.campaignQuestion.update).not.toHaveBeenCalled();
    });
  });

  describe('answer', () => {
    const dto = { answer: 'Non, des dés sont prêtés sur place.' };

    afterEach(() => {
      jest.useRealTimers();
    });

    it('lets the game master answer and sets answeredAt', async () => {
      const now = new Date('2026-10-19T12:00:00Z');
      jest.useFakeTimers().setSystemTime(now);
      const answered = { ...question, ...dto, answeredAt: now };
      prisma.campaignQuestion.findUnique.mockResolvedValue(ownership);
      prisma.campaignQuestion.update.mockResolvedValue(answered);

      const result = await service.answer(question.id, dto, gameMasterId);

      expect(prisma.campaignQuestion.update).toHaveBeenCalledWith({
        where: { id: question.id },
        data: { answer: dto.answer, answeredAt: now },
        include: authorSelect,
      });
      expect(result).toBe(answered);
    });

    it('throws NotFoundException when the question does not exist', async () => {
      prisma.campaignQuestion.findUnique.mockResolvedValue(null);

      await expect(
        service.answer(question.id, dto, gameMasterId),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.campaignQuestion.update).not.toHaveBeenCalled();
    });

    it.each([authorId, otherUserId])(
      'throws ForbiddenException when %s is not the game master',
      async (userId) => {
        prisma.campaignQuestion.findUnique.mockResolvedValue(ownership);

        await expect(service.answer(question.id, dto, userId)).rejects.toThrow(
          ForbiddenException,
        );
        expect(prisma.campaignQuestion.update).not.toHaveBeenCalled();
      },
    );
  });

  describe('remove', () => {
    it.each([authorId, gameMasterId])(
      'lets %s delete the question',
      async (userId) => {
        prisma.campaignQuestion.findUnique.mockResolvedValue(ownership);
        prisma.campaignQuestion.delete.mockResolvedValue(question);

        await service.remove(question.id, userId);

        expect(prisma.campaignQuestion.delete).toHaveBeenCalledWith({
          where: { id: question.id },
        });
      },
    );

    it('throws NotFoundException when the question does not exist', async () => {
      prisma.campaignQuestion.findUnique.mockResolvedValue(null);

      await expect(service.remove(question.id, authorId)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.campaignQuestion.delete).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException for another user', async () => {
      prisma.campaignQuestion.findUnique.mockResolvedValue(ownership);

      await expect(service.remove(question.id, otherUserId)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.campaignQuestion.delete).not.toHaveBeenCalled();
    });
  });
});
