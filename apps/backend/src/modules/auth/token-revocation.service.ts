import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';

// Les JWT sont stateless : pour qu'un logout invalide réellement un token
// avant son expiration, on le garde en base dans une liste de révocation
// consultée par le JwtAuthGuard à chaque requête.
// La purge des tokens expirés tourne en tâche de fond plutôt que pendant
// le logout, pour ne pas allonger la requête.
const PURGE_INTERVAL_MS = 60 * 60 * 1000;

@Injectable()
export class TokenRevocationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TokenRevocationService.name);
  private purgeTimer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.purgeTimer = setInterval(() => {
      this.purgeExpired().catch((error: unknown) =>
        this.logger.warn(
          `Purge des tokens révoqués échouée : ${String(error)}`,
        ),
      );
    }, PURGE_INTERVAL_MS);
    // N'empêche pas le process de s'arrêter (tests, shutdown)
    this.purgeTimer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.purgeTimer);
  }

  async revoke(token: string, expiresAt: Date): Promise<void> {
    const tokenHash = this.hash(token);

    // upsert : un double logout avec le même token ne lève pas d'erreur.
    await this.prisma.revokedToken.upsert({
      where: { tokenHash },
      update: {},
      create: { tokenHash, expiresAt },
    });
  }

  async isRevoked(token: string): Promise<boolean> {
    const revoked = await this.prisma.revokedToken.findUnique({
      where: { tokenHash: this.hash(token) },
    });
    return revoked !== null;
  }

  // Vrai quand le token a été émis avant un changement de mot de passe, ou
  // que le compte n'existe plus : toutes les sessions ouvertes sont coupées
  async isInvalidatedForUser(
    userId: string,
    issuedAt?: number,
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { tokensValidAfter: true },
    });
    if (!user) return true;
    if (!user.tokensValidAfter || issuedAt === undefined) return false;
    return issuedAt * 1000 < user.tokensValidAfter.getTime();
  }

  // Un token expiré est déjà rejeté par verifyAsync, inutile de le conserver.
  purgeExpired() {
    return this.prisma.revokedToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }

  // On ne stocke jamais le token brut en base.
  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
