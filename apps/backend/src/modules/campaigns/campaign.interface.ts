import { CampaignStatus, ExperienceLevel } from '@prisma/client';

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  maxPlayers: number | null;
  averageSessionDuration: number | null;
  experienceLevel: ExperienceLevel | null;
  createdAt: Date;
  updatedAt: Date;
  gameSystem: {
    name: string;
  };
  gameSystemId: string;
  // null : le MJ a supprimé son compte
  gameMaster: {
    pseudo: string;
  } | null;
  gameMasterId: string | null;
  _count: { memberships: number };
  memberships?: { user: { id: string; pseudo: string } }[];
}
