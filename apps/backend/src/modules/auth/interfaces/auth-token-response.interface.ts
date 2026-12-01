import { User } from '../../users/user.interface';

// Retour interne d'AuthService : le token part ensuite dans un cookie httpOnly
export interface AuthTokenResponse {
  accessToken: string;
  user: User;
}

// Corps renvoyé au client : le token n'y figure pas, pour rester hors de
// portée du JavaScript du navigateur
export interface AuthResponse {
  user: User;
}
