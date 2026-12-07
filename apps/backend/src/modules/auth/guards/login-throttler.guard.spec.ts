import { LoginThrottlerGuard } from './login-throttler.guard';

// Expose la méthode protégée pour la tester
class TestableGuard extends LoginThrottlerGuard {
  tracker(req: { body?: { email?: unknown } }) {
    return this.getTracker(req);
  }
}

describe('LoginThrottlerGuard', () => {
  const guard = new TestableGuard([], {} as never, {} as never);

  it('compte les tentatives par email, sans tenir compte de la casse', async () => {
    await expect(
      guard.tracker({ body: { email: ' Alice@Mail.FR ' } }),
    ).resolves.toBe('alice@mail.fr');
  });

  it('regroupe les requêtes sans email valide', async () => {
    await expect(guard.tracker({ body: {} })).resolves.toBe('');
    await expect(guard.tracker({})).resolves.toBe('');
  });
});
