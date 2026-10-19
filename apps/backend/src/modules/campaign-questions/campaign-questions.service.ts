import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CampaignStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCampaignQuestionDto } from './dto/create-campaign-question.dto';
import { UpdateCampaignQuestionDto } from './dto/update-campaign-question.dto';
import { AnswerCampaignQuestionDto } from './dto/answer-campaign-question.dto';

// Les questions sont publiques : on expose seulement le pseudo de l'auteur
const authorSelect = { author: { select: { id: true, pseudo: true } } };

@Injectable()
export class CampaignQuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllInCampaign(campaignId: string) {
    await this.findCampaignOrThrow(campaignId);
    return this.prisma.campaignQuestion.findMany({
      where: { campaignId },
      include: authorSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    campaignId: string,
    createCampaignQuestionDto: CreateCampaignQuestionDto,
    authorId: string,
  ) {
    const campaign = await this.findCampaignOrThrow(campaignId);

    if (campaign.status !== CampaignStatus.OPEN) {
      throw new ForbiddenException(
        'Questions can only be asked on open campaigns',
      );
    }

    if (campaign.gameMasterId === authorId) {
      throw new ForbiddenException(
        'The game master cannot ask questions on their own campaign',
      );
    }

    return this.prisma.campaignQuestion.create({
      data: {
        question: createCampaignQuestionDto.question,
        campaign: { connect: { id: campaignId } },
        author: { connect: { id: authorId } },
      },
      include: authorSelect,
    });
  }

  async update(
    id: string,
    updateCampaignQuestionDto: UpdateCampaignQuestionDto,
    userId: string,
  ) {
    const question = await this.findQuestionOrThrow(id);

    if (question.authorId !== userId) {
      throw new ForbiddenException('Only the author can modify this question');
    }

    // Une fois répondue, la question ne doit plus changer : la réponse
    // publique ne correspondrait plus à ce qui a été demandé.
    if (question.answer !== null) {
      throw new ForbiddenException(
        'An answered question can no longer be modified',
      );
    }

    return this.prisma.campaignQuestion.update({
      where: { id },
      data: { question: updateCampaignQuestionDto.question },
      include: authorSelect,
    });
  }

  async answer(
    id: string,
    answerCampaignQuestionDto: AnswerCampaignQuestionDto,
    userId: string,
  ) {
    const question = await this.findQuestionOrThrow(id);

    if (question.campaign.gameMasterId !== userId) {
      throw new ForbiddenException(
        'Only the game master can answer this question',
      );
    }

    return this.prisma.campaignQuestion.update({
      where: { id },
      data: {
        answer: answerCampaignQuestionDto.answer,
        answeredAt: new Date(),
      },
      include: authorSelect,
    });
  }

  async remove(id: string, userId: string) {
    const question = await this.findQuestionOrThrow(id);

    if (
      question.authorId !== userId &&
      question.campaign.gameMasterId !== userId
    ) {
      throw new ForbiddenException(
        'Only the author or the game master can delete this question',
      );
    }

    return this.prisma.campaignQuestion.delete({ where: { id } });
  }

  private async findCampaignOrThrow(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { status: true, gameMasterId: true },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign with id ${campaignId} not found`);
    }

    return campaign;
  }

  private async findQuestionOrThrow(id: string) {
    const question = await this.prisma.campaignQuestion.findUnique({
      where: { id },
      select: {
        authorId: true,
        answer: true,
        campaign: { select: { gameMasterId: true } },
      },
    });

    if (!question) {
      throw new NotFoundException(`Question with id ${id} not found`);
    }

    return question;
  }
}
