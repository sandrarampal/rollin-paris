import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { TokenRevocationService } from '../token-revocation.service';

// Enregistré comme APP_GUARD global dans auth.module.ts : s'exécute donc
// sur toutes les routes de l'app.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly tokenRevocationService: TokenRevocationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Lit la métadonnée posée par @Public() (handler puis classe, avec
    // priorité au handler) pour savoir si cette route doit sauter l'auth.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();
    const token = JwtAuthGuard.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('Missing authentication token');
    }

    try {
      // Le payload décodé est attaché à request.user : c'est ce que lit
      // ensuite le décorateur @CurrentUser().
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Un token valide cryptographiquement peut avoir été invalidé par un logout.
    if (await this.tokenRevocationService.isRevoked(token)) {
      throw new UnauthorizedException('Token has been revoked');
    }

    if (
      await this.tokenRevocationService.isInvalidatedForUser(
        request.user.sub,
        request.user.iat,
      )
    ) {
      throw new UnauthorizedException('Token has been revoked');
    }

    return true;
  }

  static extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
