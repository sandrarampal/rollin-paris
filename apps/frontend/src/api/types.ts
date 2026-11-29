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
  // null quand le MJ a supprimé son compte
  gameMasterId: string | null;
  gameSystemId: string;
  updatedAt: string;
  gameSystem?: { name: string };
  gameMaster?: { pseudo: string } | null;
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

// Campagne menée ou rejointe (GET /users/me/campaigns)
export interface MyCampaign extends Campaign {
  myRole: "GAME_MASTER" | "PLAYER";
}

// Candidature envoyée par l'utilisateur (GET /users/me/applications/sent)
export interface SentApplication {
  id: string;
  message: string | null;
  status: CampaignApplication["status"];
  createdAt: string;
  campaign: { id: string; name: string; status: Campaign["status"] };
}

// Candidature reçue par le MJ, avec sa campagne (GET /users/me/applications)
export interface ReceivedApplication extends CampaignApplicationWithApplicant {
  campaign: { id: string; name: string };
}

// Personnage d'une campagne, avec son joueur (GET /campaigns/:id/characters)
export interface Character {
  id: string;
  name: string;
  class: string | null;
  race: string | null;
  level: number | null;
  bio: string | null;
  stats: Record<string, number> | null;
  campaignId: string;
  playerId: string;
  player: { id: string; pseudo: string };
}

export interface Tag {
  id: string;
  name: string;
}

export interface GameSystem {
  id: string;
  name: string;
  description?: string;
  // Présents seulement sur les routes /game-systems
  tags?: Tag[];
}

export interface Location {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string | null;
  description: string | null;
  capacity: number | null;
}

// Créneau d'ouverture d'un lieu (dates ISO 8601) ; `bookings` : plages prises
// par des séances non annulées, sans leur détail
export interface LocationAvailability {
  id: string;
  startsAt: string;
  endsAt: string;
  bookings: { startsAt: string; endsAt: string }[];
}

export type SessionStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";

export interface SessionParticipation {
  role: "GAME_MASTER" | "PLAYER";
  status: "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "REMOVED";
}

// Réponse d'un joueur à une séance (PUT /sessions/:id/participation)
export type ParticipationResponse = Extract<
  SessionParticipation["status"],
  "CONFIRMED" | "DECLINED"
>;

// Séance telle que renvoyée par la liste (GET /sessions)
export interface SessionSummary {
  id: string;
  title: string;
  theme: string | null;
  // Dates ISO 8601
  startsAt: string;
  endsAt: string;
  maxPlayers: number | null;
  status: SessionStatus;
  locationNote: string | null;
  gameSystem: { id: string; name: string };
  location: { id: string; name: string; city: string };
  // null quand le MJ a supprimé son compte
  gameMaster: { id: string; pseudo: string } | null;
  // null pour un one-shot
  campaign: { id: string; name: string } | null;
  seats: {
    max: number | null;
    confirmed: number;
    pending: number;
    // null si pas de limite de joueurs
    remaining: number | null;
  };
  // null si l'utilisateur ne participe pas à la séance
  myParticipation: SessionParticipation | null;
}

// Séance détaillée (GET /sessions/:id)
export interface SessionDetail extends Omit<SessionSummary, "location"> {
  location: {
    id: string;
    name: string;
    address: string;
    city: string;
    postalCode: string | null;
  };
  // Participants actifs ; le MJ voit aussi les joueurs retirés
  participants: (SessionParticipation & {
    user: { id: string; pseudo: string; avatarUrl: string | null };
  })[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  take: number;
  skip: number;
}

// Question publique posée au MJ sur une campagne (GET /campaigns/:id/questions)
export interface CampaignQuestion {
  id: string;
  question: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  updatedAt: string;
  campaignId: string;
  authorId: string;
  author: { id: string; pseudo: string };
}
