import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Campaign } from './campaign.interface';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      include: {
        gameSystem: { select: { name: true } },
        gameMaster: { select: { pseudo: true } },
      },
    });
  }

  findOne(id: string): Promise<Campaign | null> {
    return this.prisma.campaign.findUnique({
      where: { id },
      include: {
        gameSystem: { select: { name: true } },
        gameMaster: { select: { pseudo: true } },
      },
    });
  }

  async create(createCampaignDto: CreateCampaignDto, gameMasterId: string) {
    const gameMaster = await this.prisma.user.findUnique({
      where: { id: gameMasterId },
    });

    if (!gameMaster) {
      throw new NotFoundException(
        `Game Master with id ${gameMasterId} not found`,
      );
    }

    const gameSystem = await this.prisma.gameSystem.findUnique({
      where: { id: createCampaignDto.gameSystemId },
    });

    if (!gameSystem) {
      throw new NotFoundException(
        `Game System with id ${createCampaignDto.gameSystemId} not found`,
      );
    }

    return this.prisma.campaign.create({
      data: { ...createCampaignDto, gameMasterId },
    });
  }

  update(id: string, updateCampaignDto: UpdateCampaignDto) {
    return this.prisma.campaign.update({
      where: { id },
      data: updateCampaignDto,
    });
  }

  remove(id: string) {
    return this.prisma.campaign.delete({ where: { id } });
  }
}
