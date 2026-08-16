export interface User {
  id: string;
  email: string;
  pseudo: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}
