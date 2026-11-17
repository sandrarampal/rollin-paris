import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
}));

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const uniqueConstraintError = new Prisma.PrismaClientKnownRequestError(
    'Unique constraint failed',
    { code: 'P2002', clientVersion: '6.2.1' },
  );

  const recordNotFoundError = new Prisma.PrismaClientKnownRequestError(
    'Record not found',
    { code: 'P2025', clientVersion: '6.2.1' },
  );

  const safeUser = {
    id: 'user-1',
    email: 'test@example.com',
    pseudo: 'tester',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns the list of users', async () => {
      prisma.user.findMany.mockResolvedValue([safeUser]);

      const result = await service.findAll();

      expect(result).toEqual([safeUser]);
    });
  });

  describe('search', () => {
    it('searches pseudos without exposing emails', async () => {
      prisma.user.findMany.mockResolvedValue([]);

      await service.search('bru');

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { pseudo: { contains: 'bru', mode: 'insensitive' } },
        select: { id: true, pseudo: true, avatarUrl: true },
        orderBy: { pseudo: 'asc' },
        take: 10,
      });
    });
  });

  describe('findOne', () => {
    it('returns the user when found', async () => {
      prisma.user.findUnique.mockResolvedValue(safeUser);

      const result = await service.findOne(safeUser.id);

      expect(result).toEqual(safeUser);
    });

    it('throws NotFoundException when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    const dto = {
      email: safeUser.email,
      pseudo: safeUser.pseudo,
      password: 'password123',
    };

    it('throws ConflictException when the email is already taken', async () => {
      prisma.user.findUnique.mockResolvedValue(safeUser);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it('hashes the password and creates the user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(safeUser);

      const result = await service.create(dto);

      expect(bcrypt.hash).toHaveBeenCalledWith(dto.password, 10);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: dto.email,
          pseudo: dto.pseudo,
          avatarUrl: undefined,
          passwordHash: 'hashed-password',
        },
        select: expect.any(Object),
      });
      expect(result).toEqual(safeUser);
    });

    it('translates a unique constraint race into ConflictException', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockRejectedValue(uniqueConstraintError);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('rethrows unexpected errors from create', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      const unexpected = new Error('boom');
      prisma.user.create.mockRejectedValue(unexpected);

      await expect(service.create(dto)).rejects.toBe(unexpected);
    });
  });

  describe('update', () => {
    it('throws ConflictException when the new email belongs to another user', async () => {
      prisma.user.findUnique.mockResolvedValueOnce({
        ...safeUser,
        id: 'other-user',
      });

      await expect(
        service.update(safeUser.id, { email: 'taken@example.com' }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('allows keeping the same email for the same user', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(safeUser);
      prisma.user.update.mockResolvedValue(safeUser);

      const result = await service.update(safeUser.id, {
        email: safeUser.email,
      });

      expect(result).toEqual(safeUser);
    });

    it('hashes the new password when provided', async () => {
      prisma.user.update.mockResolvedValue(safeUser);

      await service.update(safeUser.id, { password: 'new-password123' });

      expect(bcrypt.hash).toHaveBeenCalledWith('new-password123', 10);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: safeUser.id },
        data: { passwordHash: 'hashed-password' },
        select: expect.any(Object),
      });
    });

    it('translates a unique constraint race into ConflictException', async () => {
      prisma.user.update.mockRejectedValue(uniqueConstraintError);

      await expect(
        service.update(safeUser.id, { pseudo: 'renamed' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException when the user no longer exists', async () => {
      prisma.user.update.mockRejectedValue(recordNotFoundError);

      await expect(
        service.update('missing-id', { pseudo: 'renamed' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes the user', async () => {
      prisma.user.delete.mockResolvedValue(undefined);

      await service.remove(safeUser.id);

      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: safeUser.id },
      });
    });

    it('throws NotFoundException when the user no longer exists', async () => {
      prisma.user.delete.mockRejectedValue(recordNotFoundError);

      await expect(service.remove('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
