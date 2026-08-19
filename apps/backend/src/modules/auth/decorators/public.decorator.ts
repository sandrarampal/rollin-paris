import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Pose une métadonnée lue par JwtAuthGuard (via Reflector) pour exempter
// une route ou un controller entier de l'authentification JWT globale.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
