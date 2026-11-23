import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { TokenRevocationService } from '../token-revocation.service';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: { verifyAsync: jest.Mock };
  let reflector: { getAllAndOverride: jest.Mock };
  let tokenRevocationService: {
    isRevoked: jest.Mock;
    isInvalidatedForUser: jest.Mock;
  };

  const createContext = (authorization?: string): ExecutionContext => {
    const request: { headers: Record<string, string>; user?: unknown } = {
      headers: authorization ? { authorization } : {},
    };

    return {
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn() };
    reflector = { getAllAndOverride: jest.fn() };
    tokenRevocationService = {
      isRevoked: jest.fn().mockResolvedValue(false),
      isInvalidatedForUser: jest.fn().mockResolvedValue(false),
    };
    guard = new JwtAuthGuard(
      jwtService as unknown as JwtService,
      reflector as unknown as Reflector,
      tokenRevocationService as unknown as TokenRevocationService,
    );
  });

  it('allows the request through when the route is marked @Public()', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const context = createContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when no Bearer token is present', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const context = createContext();

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when the authorization header is not a Bearer token', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const context = createContext('Basic abc123');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when the token fails verification', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid token'));
    const context = createContext('Bearer bad-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when the token has been revoked by a logout', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    jwtService.verifyAsync.mockResolvedValue({ sub: 'user-1' });
    tokenRevocationService.isRevoked.mockResolvedValue(true);
    const context = createContext('Bearer revoked-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(tokenRevocationService.isRevoked).toHaveBeenCalledWith(
      'revoked-token',
    );
  });

  it('throws UnauthorizedException when the token predates a password change', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    jwtService.verifyAsync.mockResolvedValue({ sub: 'user-1', iat: 100 });
    tokenRevocationService.isInvalidatedForUser.mockResolvedValue(true);
    const context = createContext('Bearer old-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(tokenRevocationService.isInvalidatedForUser).toHaveBeenCalledWith(
      'user-1',
      100,
    );
  });

  it('attaches the decoded payload to the request and returns true on a valid token', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const payload = { sub: 'user-1', email: 'test@example.com' };
    jwtService.verifyAsync.mockResolvedValue(payload);
    const context = createContext('Bearer good-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('good-token');
    const request = context.switchToHttp().getRequest<{ user?: unknown }>();
    expect(request.user).toEqual(payload);
  });
});
