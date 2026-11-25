import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  CampaignRole,
  CampaignStatus,
  Prisma,
} from '@prisma/client';
import { CampaignApplicationsService } from './campaign-applications.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('CampaignApplicationsService', () => {
  let service: CampaignApplicationsService;
  let prisma: {
    campaign: { findUnique: jest.Mock };
    campaignMembership: {
      findUnique: jest.Mock;
      create: jest.Mock;
      count: jest.Mock;
    };
    campaignApplication: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
    $queryRaw: jest.Mock;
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
      campaignMembership: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      campaignApplication: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      // Transaction interactive : le callback reçoit le client mocké
      $transaction: jest.fn((callback: (tx: unknown) => Promise<unknown>) =>
        callback(prisma),
      ),
      // lockCampaign : état de la campagne relu sous verrou
      $queryRaw: jest
        .fn()
        .mockResolvedValue([{ status: CampaignStatus.OPEN, maxPlayers: null }]),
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
    prisma.$queryRaw.mockResolvedValue([
      { status: CampaignStatus.CLOSED, maxPlayers: null },
    ]);
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.campaignApplication.create).not.toHaveBeenCalled();
  });

  it('reads the status under the campaign lock, not from the earlier read', async () => {
    // Le MJ ferme la campagne entre la première lecture et le verrou
    prisma.campaign.findUnique.mockResolvedValue({
      status: CampaignStatus.OPEN,
      gameMasterId,
    });
    prisma.$queryRaw.mockResolvedValue([
      { status: CampaignStatus.CLOSED, maxPlayers: null },
    ]);

    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.campaignApplication.create).not.toHaveBeenCalled();
  });

  it('creates the application inside a transaction, after locking the campaign', async () => {
    await service.create(campaignId, dto, applicantId);
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(prisma.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.campaignApplication.create.mock.invocationCallOrder[0],
    );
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
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toMatchObject({ response: { code: 'ALREADY_MEMBER' } });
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
    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toMatchObject({ response: { code: 'ALREADY_APPLIED' } });
  });

  it('throws ConflictException when the campaign is full', async () => {
    prisma.$queryRaw.mockResolvedValue([
      { status: CampaignStatus.OPEN, maxPlayers: 4 },
    ]);
    prisma.campaignMembership.count.mockResolvedValue(4);

    await expect(
      service.create(campaignId, dto, applicantId),
    ).rejects.toMatchObject({
      response: { code: 'CAMPAIGN_FULL' },
    });
    expect(prisma.campaignMembership.count).toHaveBeenCalledWith({
      where: { campaignId, role: CampaignRole.PLAYER },
    });
    expect(prisma.campaignApplication.create).not.toHaveBeenCalled();
  });

  it('creates the application when there is a seat left', async () => {
    prisma.$queryRaw.mockResolvedValue([
      { status: CampaignStatus.OPEN, maxPlayers: 4 },
    ]);
    prisma.campaignMembership.count.mockResolvedValue(3);

    await service.create(campaignId, dto, applicantId);
    expect(prisma.campaignApplication.create).toHaveBeenCalled();
  });

  describe('findSentByApplicant', () => {
    it('returns every application sent by the user, newest first', async () => {
      const applications = [{ id: 'app-1' }];
      prisma.campaignApplication.findMany.mockResolvedValue(applications);

      await expect(service.findSentByApplicant(applicantId)).resolves.toBe(
        applications,
      );
      expect(prisma.campaignApplication.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { applicantId },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });
  });

  describe('findPendingForGameMaster', () => {
    it('returns the pending applications on the campaigns the user runs', async () => {
      const applications = [{ id: 'app-1' }];
      prisma.campaignApplication.findMany.mockResolvedValue(applications);

      await expect(
        service.findPendingForGameMaster(gameMasterId),
      ).resolves.toBe(applications);
      expect(prisma.campaignApplication.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            status: ApplicationStatus.PENDING,
            campaign: { gameMasterId },
          },
        }),
      );
    });
  });

  describe('findAllInCampaign', () => {
    it('returns the applications to the game master', async () => {
      const applications = [{ id: 'app-1' }];
      prisma.campaignApplication.findMany.mockResolvedValue(applications);

      await expect(
        service.findAllInCampaign(campaignId, gameMasterId),
      ).resolves.toBe(applications);
      expect(prisma.campaignApplication.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { campaignId } }),
      );
    });

    it('throws ForbiddenException for anyone but the game master', async () => {
      await expect(
        service.findAllInCampaign(campaignId, applicantId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.campaignApplication.findMany).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the campaign does not exist', async () => {
      prisma.campaign.findUnique.mockResolvedValue(null);
      await expect(
        service.findAllInCampaign(campaignId, gameMasterId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    const applicationId = 'app-1';
    const pending = {
      status: ApplicationStatus.PENDING,
      campaignId,
      applicantId,
      campaign: { gameMasterId },
    };
    const accept = { status: ApplicationStatus.ACCEPTED };
    const reject = { status: ApplicationStatus.REJECTED };

    beforeEach(() => {
      prisma.campaignApplication.findUnique.mockResolvedValue(pending);
    });

    it('accepts the application and adds the applicant as a member', async () => {
      const updated = { id: applicationId, ...accept };
      prisma.campaignApplication.update.mockResolvedValue(updated);

      await expect(
        service.updateStatus(applicationId, accept, gameMasterId),
      ).resolves.toBe(updated);
      expect(prisma.$transaction).toHaveBeenCalled();
      expect(prisma.campaignMembership.create).toHaveBeenCalledWith({
        data: {
          campaign: { connect: { id: campaignId } },
          user: { connect: { id: applicantId } },
        },
      });
    });

    it('rejects the application without creating a membership', async () => {
      const updated = { id: applicationId, ...reject };
      prisma.campaignApplication.update.mockResolvedValue(updated);

      await expect(
        service.updateStatus(applicationId, reject, gameMasterId),
      ).resolves.toBe(updated);
      expect(prisma.campaignMembership.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the application does not exist', async () => {
      prisma.campaignApplication.findUnique.mockResolvedValue(null);
      await expect(
        service.updateStatus(applicationId, accept, gameMasterId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ForbiddenException for anyone but the game master', async () => {
      await expect(
        service.updateStatus(applicationId, accept, applicantId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.campaignApplication.update).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the application is already decided', async () => {
      prisma.campaignApplication.findUnique.mockResolvedValue({
        ...pending,
        status: ApplicationStatus.REJECTED,
      });
      await expect(
        service.updateStatus(applicationId, accept, gameMasterId),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    const lockedWith = (maxPlayers: number | null) =>
      prisma.$queryRaw.mockResolvedValue([
        { status: CampaignStatus.OPEN, maxPlayers },
      ]);

    it('throws ConflictException when the campaign is full', async () => {
      lockedWith(4);
      prisma.campaignMembership.count.mockResolvedValue(4);

      await expect(
        service.updateStatus(applicationId, accept, gameMasterId),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.campaignMembership.count).toHaveBeenCalledWith({
        where: { campaignId, role: CampaignRole.PLAYER },
      });
      expect(prisma.campaignApplication.update).not.toHaveBeenCalled();
      expect(prisma.campaignMembership.create).not.toHaveBeenCalled();
    });

    it('uses the maxPlayers read under the lock, not a stale one', async () => {
      // Le MJ abaisse la limite à 3 entre la lecture de la candidature et le verrou
      lockedWith(3);
      prisma.campaignMembership.count.mockResolvedValue(3);

      await expect(
        service.updateStatus(applicationId, accept, gameMasterId),
      ).rejects.toMatchObject({ response: { code: 'CAMPAIGN_FULL' } });
      expect(prisma.campaignMembership.create).not.toHaveBeenCalled();
    });

    it('accepts when there is a seat left, counting under a campaign lock', async () => {
      lockedWith(4);
      prisma.campaignMembership.count.mockResolvedValue(3);

      await service.updateStatus(applicationId, accept, gameMasterId);
      expect(prisma.$queryRaw).toHaveBeenCalled();
      expect(prisma.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        prisma.campaignMembership.count.mock.invocationCallOrder[0],
      );
      expect(prisma.campaignMembership.create).toHaveBeenCalled();
    });

    it.each([null, 0])(
      'does not limit seats when maxPlayers is %p',
      async (maxPlayers) => {
        lockedWith(maxPlayers);

        await service.updateStatus(applicationId, accept, gameMasterId);
        expect(prisma.campaignMembership.count).not.toHaveBeenCalled();
        // Le verrou est toujours pris : la limite a pu être ajoutée entre-temps
        expect(prisma.$queryRaw).toHaveBeenCalled();
        expect(prisma.$transaction).toHaveBeenCalled();
      },
    );

    it('filters the update on PENDING so a concurrent decision cannot overwrite it', async () => {
      await service.updateStatus(applicationId, reject, gameMasterId);
      expect(prisma.campaignApplication.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: applicationId, status: ApplicationStatus.PENDING },
        }),
      );
    });

    describe('when another decision lands first', () => {
      const notFound = new Prisma.PrismaClientKnownRequestError(
        'Record to update not found',
        { code: 'P2025', clientVersion: '6.2.1' },
      );

      it('throws ConflictException on reject', async () => {
        prisma.campaignApplication.update.mockRejectedValue(notFound);
        await expect(
          service.updateStatus(applicationId, reject, gameMasterId),
        ).rejects.toBeInstanceOf(ConflictException);
      });

      it('throws ConflictException on accept', async () => {
        prisma.$transaction.mockRejectedValue(notFound);
        await expect(
          service.updateStatus(applicationId, accept, gameMasterId),
        ).rejects.toBeInstanceOf(ConflictException);
      });
    });

    it('throws ConflictException when the applicant is already a member', async () => {
      prisma.$transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '6.2.1',
        }),
      );
      await expect(
        service.updateStatus(applicationId, accept, gameMasterId),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
