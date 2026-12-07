import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from './auth-cookie';
import { LoginThrottlerGuard } from './guards/login-throttler.guard';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    logout: jest.Mock;
  };
  let usersService: { findOne: jest.Mock };
  let jwtService: { decode: jest.Mock };
  let res: { cookie: jest.Mock; clearCookie: jest.Mock };

  // exp du JWT (secondes) et date d'expiration attendue du cookie
  const exp = 1_900_000_000;
  const expectedCookieOptions = {
    ...accessTokenCookieOptions,
    expires: new Date(exp * 1000),
  };

  beforeEach(async () => {
    authService = { register: jest.fn(), login: jest.fn(), logout: jest.fn() };
    usersService = { findOne: jest.fn() };
    jwtService = { decode: jest.fn().mockReturnValue({ exp }) };
    res = { cookie: jest.fn(), clearCookie: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    })
      // La limite de tentatives est testée dans login-throttler.guard.spec.ts
      .overrideGuard(LoginThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('sets the token in an httpOnly cookie and returns only the user', async () => {
      const dto = {
        email: 'test@example.com',
        pseudo: 'tester',
        password: 'password123',
      };
      const user = { id: 'user-1' };
      authService.register.mockResolvedValue({ accessToken: 'token', user });

      const result = await controller.register(dto, res as unknown as Response);

      expect(authService.register).toHaveBeenCalledWith(dto);
      expect(res.cookie).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE,
        'token',
        expectedCookieOptions,
      );
      expect(result).toEqual({ user });
    });
  });

  describe('login', () => {
    it('sets the token in an httpOnly cookie and returns only the user', async () => {
      const dto = { email: 'test@example.com', password: 'password123' };
      const user = { id: 'user-1' };
      authService.login.mockResolvedValue({ accessToken: 'token', user });

      const result = await controller.login(dto, res as unknown as Response);

      expect(authService.login).toHaveBeenCalledWith(dto);
      expect(jwtService.decode).toHaveBeenCalledWith('token');
      expect(res.cookie).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE,
        'token',
        expectedCookieOptions,
      );
      expect(result).toEqual({ user });
    });
  });

  describe('logout', () => {
    it('revokes the token read from the cookie, then clears the cookie', async () => {
      const jwtPayload = { sub: 'user-1', email: 'test@example.com', exp: 1 };
      const request = { cookies: { [ACCESS_TOKEN_COOKIE]: 'my-token' } };

      await controller.logout(
        request as never,
        res as unknown as Response,
        jwtPayload,
      );

      expect(authService.logout).toHaveBeenCalledWith('my-token', jwtPayload);
      expect(res.clearCookie).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE,
        accessTokenCookieOptions,
      );
    });
  });

  describe('me', () => {
    it('returns the current user resolved via UsersService.findOne', async () => {
      const jwtPayload = { sub: 'user-1', email: 'test@example.com' };
      const expected = { id: 'user-1', email: 'test@example.com' };
      usersService.findOne.mockResolvedValue(expected);

      const result = await controller.me(jwtPayload);

      expect(usersService.findOne).toHaveBeenCalledWith(jwtPayload.sub);
      expect(result).toBe(expected);
    });
  });
});
