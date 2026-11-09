import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CampaignStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { isUniqueConstraintError } from '../../prisma/prisma-error.util';
import { CreateCampaignApplicationDto } from './dto/create-campaign-application.dto';

@Injectable()
export class CampaignApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    campaignId: string,
    createCampaignApplicationDto: CreateCampaignApplicationDto,
    applicantId: string,
  ) {
    const campaign = await this.findCampaignOrThrow(campaignId);

    if (campaign.status !== CampaignStatus.OPEN) {
      throw new ForbiddenException(
        'Applications are only accepted on open campaigns',
      );
    }

    if (campaign.gameMasterId === applicantId) {
      throw new ForbiddenException(
        'The game master cannot apply to their own campaign',
      );
    }

    const membership = await this.prisma.campaignMembership.findUnique({
      where: { campaignId_userId: { campaignId, userId: applicantId } },
      select: { id: true },
    });

    if (membership) {
      throw new ConflictException('You are already a member of this campaign');
    }

    try {
      return await this.prisma.campaignApplication.create({
        data: {
          message: createCampaignApplicationDto.message,
          campaign: { connect: { id: campaignId } },
          applicant: { connect: { id: applicantId } },
        },
      });
    } catch (error) {
      // @@unique([campaignId, applicantId]) : une seule candidature par campagne
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'You have already applied to this campaign',
        );
      }
      throw error;
    }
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
}
