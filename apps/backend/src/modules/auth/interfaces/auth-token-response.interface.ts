import { User } from '../../users/user.interface';

export interface AuthTokenResponse {
  accessToken: string;
  user: User;
}
