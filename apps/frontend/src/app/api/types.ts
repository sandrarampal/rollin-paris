export interface User {
  id: string;
  email: string;
  pseudo: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  user: User;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  status: "OPEN" | "CLOSED" | "PAUSED" | "COMPLETED";
  maxPlayers?: number;
  averageSessionDuration?: number;
  experienceLevel?: "BEGINNER" | "INTERMEDIATE" | "EXPERT" | "ALL_LEVELS";
  gameMasterId: string;
  gameSystemId: string;
}

export interface GameSystem {
  id: string;
  name: string;
  description?: string;
}
