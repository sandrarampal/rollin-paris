import { Test, TestingModule } from '@nestjs/testing';
import { createHash } from 'crypto';
import { TokenRevocationService } from './token-revocation.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('TokenRevocationService', () => {
  let service: TokenRevocationService;
  let prisma: {
    revokedToken: {
      upsert: jest.Mock;
      findUnique: jest.Mock;
      deleteMany: jest.Mock;
    };
  };

  const token = 'some.jwt.token';
  const tokenHash = createHash('sha256').update(token).digest('hex');

  beforeEach(async () => {
    prisma = {
      revokedToken: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenRevocationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TokenRevocationService>(TokenRevocationService);
  });

  describe('revoke', () => {
    it('stores the token hash (not the raw token) without purging in the request path', async () => {
      const expiresAt = new Date(Date.now() + 60_000);

      await service.revoke(token, expiresAt);

      expect(prisma.revokedToken.upsert).toHaveBeenCalledWith({
        where: { tokenHash },
        update: {},
        create: { tokenHash, expiresAt },
      });
      expect(prisma.revokedToken.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('isRevoked', () => {
    it('returns true when the token hash is in the denylist', async () => {
      prisma.revokedToken.findUnique.mockResolvedValue({ tokenHash });

      await expect(service.isRevoked(token)).resolves.toBe(true);
      expect(prisma.revokedToken.findUnique).toHaveBeenCalledWith({
        where: { tokenHash },
      });
    });

    it('returns false when the token has not been revoked', async () => {
      prisma.revokedToken.findUnique.mockResolvedValue(null);

      await expect(service.isRevoked(token)).resolves.toBe(false);
    });
  });
});
