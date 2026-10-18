import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';

// Les JWT sont stateless : pour qu'un logout invalide réellement un token
// avant son expiration, on le garde en base dans une liste de révocation
// consultée par le JwtAuthGuard à chaque requête.
@Injectable()
export class TokenRevocationService {
  constructor(private readonly prisma: PrismaService) {}

  async revoke(token: string, expiresAt: Date): Promise<void> {
    const tokenHash = this.hash(token);

    // upsert : un double logout avec le même token ne lève pas d'erreur.
    await this.prisma.revokedToken.upsert({
      where: { tokenHash },
      update: {},
      create: { tokenHash, expiresAt },
    });

    // Nettoyage opportuniste : un token expiré est déjà rejeté par
    // verifyAsync, inutile de le conserver.
    await this.purgeExpired();
  }

  async isRevoked(token: string): Promise<boolean> {
    const revoked = await this.prisma.revokedToken.findUnique({
      where: { tokenHash: this.hash(token) },
    });
    return revoked !== null;
  }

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
