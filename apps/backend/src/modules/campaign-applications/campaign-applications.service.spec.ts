import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CampaignStatus, Prisma } from '@prisma/client';
import { CampaignApplicationsService } from './campaign-applications.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('CampaignApplicationsService', () => {
  let service: CampaignApplicationsService;
  let prisma: {
    campaign: { findUnique: jest.Mock };
    campaignMembership: { findUnique: jest.Mock };
    campaignApplication: { create: jest.Mock };
  };

  const applicantId = 'applicant-1';
  const gameMasterId = 'gm-1';
  const campaignId = 'campaign-1';
  const dto = { message: 'Je veux jouer !' };

  beforeEach(async () => {
    prisma = {
      campaign: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ status: CampaignStatus.OPEN, gameMasterId }),
      },
      campaignMembership: { findUnique: jest.fn().mockResolvedValue(null) },
      campaignApplication: { create: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignApplicationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(CampaignApplicationsService);
  });

  it('creates an application', async () => {
    const application = { id: 'app-1', campaignId, applicantId, ...dto };
    prisma.campaignApplication.create.mockResolvedValue(application);

    await expect(service.create(campaignId, dto, applicantId)).resolves.toBe(
      application,
    );
    expect(prisma.campaignApplication.create).toHaveBeenCalledWith({
      data: {
        message: dto.message,
        campaign: { connect: { id: campaignId } },
        applicant: { connect: { id: applicantId } },
      },
    });
  });

  it('throws NotFoundException when the campaign does not exist', async () => {
    prisma.campaign.findUnique.mockResolvedValue(null);
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws ForbiddenException when the campaign is not open', async () => {
    prisma.campaign.findUnique.mockResolvedValue({
      status: CampaignStatus.CLOSED,
      gameMasterId,
    });
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('throws ForbiddenException when the game master applies', async () => {
    await expect(
      service.create(campaignId, dto, gameMasterId),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('throws ConflictException when the user is already a member', async () => {
    prisma.campaignMembership.findUnique.mockResolvedValue({ id: 'm-1' });
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.campaignApplication.create).not.toHaveBeenCalled();
  });

  it('throws ConflictException when the user already applied', async () => {
    prisma.campaignApplication.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.2.1',
      }),
    );
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
