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
  // Champs optionnels renvoyés à null par l'API lorsqu'ils ne sont pas renseignés
  description: string | null;
  status: "OPEN" | "CLOSED" | "PAUSED" | "COMPLETED";
  maxPlayers: number | null;
  averageSessionDuration: number | null;
  experienceLevel: "BEGINNER" | "INTERMEDIATE" | "EXPERT" | "ALL_LEVELS" | null;
  gameMasterId: string;
  gameSystemId: string;
  gameSystem?: { name: string };
  gameMaster?: { pseudo: string };
  // Nombre de joueurs acceptés
  _count?: { memberships: number };
  // Joueurs acceptés, renvoyés seulement par le détail d'une campagne
  memberships?: { user: { id: string; pseudo: string } }[];
}

export interface CampaignApplication {
  id: string;
  message: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  campaignId: string;
  applicantId: string;
}

export type ApplicationDecision = Exclude<
  CampaignApplication["status"],
  "PENDING"
>;

// Renvoyée par la liste et la décision du MJ (pas par la création)
export interface CampaignApplicationWithApplicant extends CampaignApplication {
  applicant: { id: string; pseudo: string; avatarUrl: string | null };
}

export interface GameSystem {
  id: string;
  name: string;
  description?: string;
}
