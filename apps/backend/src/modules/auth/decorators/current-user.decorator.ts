import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

// Lit request.user, rempli par JwtAuthGuard une fois le token vérifié.
// Ne fonctionne donc que sur une route protégée (non @Public()).
// Usage : @CurrentUser() pour tout le payload, @CurrentUser('sub') pour un champ.
export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: JwtPayload }>();

    return data ? request.user?.[data] : request.user;
  },
);
