import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { TokenRevocationService } from './token-revocation.service';

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let prisma: { user: { findUnique: jest.Mock } };
  let usersService: { create: jest.Mock; findOne: jest.Mock };
  let jwtService: { signAsync: jest.Mock };
  let tokenRevocationService: { revoke: jest.Mock };

  const safeUser = {
    id: 'user-1',
    email: 'test@example.com',
    pseudo: 'tester',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = { user: { findUnique: jest.fn() } };
    usersService = { create: jest.fn(), findOne: jest.fn() };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed-token') };
    tokenRevocationService = { revoke: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: TokenRevocationService, useValue: tokenRevocationService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('creates the user via UsersService and returns a signed token', async () => {
      usersService.create.mockResolvedValue(safeUser);
      const dto = {
        email: safeUser.email,
        pseudo: safeUser.pseudo,
        password: 'password123',
      };

      const result = await service.register(dto);

      expect(usersService.create).toHaveBeenCalledWith(dto);
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        { sub: safeUser.id, email: safeUser.email },
        { jwtid: expect.any(String) as string },
      );
      expect(result).toEqual({ accessToken: 'signed-token', user: safeUser });
    });
  });

  describe('login', () => {
    const loginDto = { email: safeUser.email, password: 'password123' };

    it('throws UnauthorizedException when no user matches the email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(usersService.findOne).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when the password is invalid', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...safeUser,
        passwordHash: 'hashed',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(usersService.findOne).not.toHaveBeenCalled();
    });

    it('returns a signed token and the safe user on valid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...safeUser,
        passwordHash: 'hashed',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      usersService.findOne.mockResolvedValue(safeUser);

      const result = await service.login(loginDto);

      expect(bcrypt.compare).toHaveBeenCalledWith(loginDto.password, 'hashed');
      expect(usersService.findOne).toHaveBeenCalledWith(safeUser.id);
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        { sub: safeUser.id, email: safeUser.email },
        { jwtid: expect.any(String) as string },
      );
      expect(result).toEqual({ accessToken: 'signed-token', user: safeUser });
    });
  });

  describe('logout', () => {
    it('revokes the token until its JWT expiration date', async () => {
      const exp = Math.floor(Date.now() / 1000) + 3600;

      await service.logout('signed-token', {
        sub: safeUser.id,
        email: safeUser.email,
        exp,
      });

      expect(tokenRevocationService.revoke).toHaveBeenCalledWith(
        'signed-token',
        new Date(exp * 1000),
      );
    });
  });
});
