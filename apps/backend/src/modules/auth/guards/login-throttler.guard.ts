import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Limite les tentatives de connexion par compte (email) plutôt que par IP :
// derrière le proxy du front, toutes les requêtes arrivent des mêmes IP.
// Bloque le brute-force d'un mot de passe sans gêner les autres utilisateurs.
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: { body?: { email?: unknown } }): Promise<string> {
    const email = req.body?.email;
    return Promise.resolve(
      typeof email === 'string' ? email.trim().toLowerCase() : '',
    );
  }
}
