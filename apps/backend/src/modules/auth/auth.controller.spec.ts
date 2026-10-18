import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    logout: jest.Mock;
  };
  let usersService: { findOne: jest.Mock };

  beforeEach(async () => {
    authService = { register: jest.fn(), login: jest.fn(), logout: jest.fn() };
    usersService = { findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('delegates to AuthService.register', async () => {
      const dto = {
        email: 'test@example.com',
        pseudo: 'tester',
        password: 'password123',
      };
      const expected = { accessToken: 'token', user: { id: 'user-1' } };
      authService.register.mockResolvedValue(expected);

      const result = await controller.register(dto);

      expect(authService.register).toHaveBeenCalledWith(dto);
      expect(result).toBe(expected);
    });
  });

  describe('login', () => {
    it('delegates to AuthService.login', async () => {
      const dto = { email: 'test@example.com', password: 'password123' };
      const expected = { accessToken: 'token', user: { id: 'user-1' } };
      authService.login.mockResolvedValue(expected);

      const result = await controller.login(dto);

      expect(authService.login).toHaveBeenCalledWith(dto);
      expect(result).toBe(expected);
    });
  });

  describe('logout', () => {
    it('extracts the Bearer token and delegates to AuthService.logout', async () => {
      const jwtPayload = { sub: 'user-1', email: 'test@example.com', exp: 1 };
      const request = { headers: { authorization: 'Bearer my-token' } };

      await controller.logout(request as never, jwtPayload);

      expect(authService.logout).toHaveBeenCalledWith('my-token', jwtPayload);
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
