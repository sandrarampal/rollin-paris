import {
  CampaignRole,
  CampaignStatus,
  ExperienceLevel,
  PrismaClient,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Same cost as UsersService so seeded accounts can log in normally.
const SALT_ROUNDS = 10;
const DEFAULT_PASSWORD = 'Password123!';

const users = [
  { email: 'alice@rollin.paris', pseudo: 'Alice_MJ' },
  { email: 'bruno@rollin.paris', pseudo: 'BrunoLeBarde' },
  { email: 'chloe@rollin.paris', pseudo: 'ChloeDés' },
  { email: 'damien@rollin.paris', pseudo: 'DamienRoll' },
  { email: 'emma@rollin.paris', pseudo: 'EmmaElfe' },
];

const gameSystems = [
  {
    name: 'Donjons & Dragons 5e',
    description:
      'Le jeu de rôle de fantasy le plus joué au monde : aventuriers, donjons et dragons.',
  },
  {
    name: "L'Appel de Cthulhu",
    description:
      "Enquêtes horrifiques dans l'univers de H.P. Lovecraft, où la santé mentale est aussi précieuse que la vie.",
  },
  {
    name: 'Pathfinder 2e',
    description:
      'Fantasy héroïque avec un système de personnalisation riche et tactique.',
  },
  {
    name: 'Vampire : la Mascarade',
    description:
      'Intrigues politiques et horreur personnelle dans le monde des Ténèbres.',
  },
  {
    name: 'Chroniques Oubliées',
    description:
      "Jeu de rôle français accessible, idéal pour débuter dans l'heroic fantasy.",
  },
];

// Campaigns have no unique field besides their id, so fixed ids keep the
// seed idempotent.
const campaigns = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'La Mine Perdue de Phandelver',
    description:
      'Une campagne d’initiation : escorter un convoi vers Phandaline et découvrir les secrets d’une mine oubliée.',
    status: CampaignStatus.OPEN,
    maxPlayers: 5,
    averageSessionDuration: 240,
    experienceLevel: ExperienceLevel.BEGINNER,
    gameSystem: 'Donjons & Dragons 5e',
    gameMaster: 'alice@rollin.paris',
    players: ['bruno@rollin.paris', 'damien@rollin.paris', 'emma@rollin.paris'],
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    name: 'Les Masques de Nyarlathotep',
    description:
      'Une enquête aux quatre coins du monde des années 1920 pour déjouer un complot cosmique.',
    status: CampaignStatus.OPEN,
    maxPlayers: 4,
    averageSessionDuration: 180,
    experienceLevel: ExperienceLevel.EXPERT,
    gameSystem: "L'Appel de Cthulhu",
    gameMaster: 'bruno@rollin.paris',
    players: ['chloe@rollin.paris', 'damien@rollin.paris'],
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    name: 'Paris by Night',
    description:
      'Les Camarilla et les Anarchs se disputent les arrondissements de la capitale.',
    status: CampaignStatus.PAUSED,
    maxPlayers: 6,
    averageSessionDuration: 210,
    experienceLevel: ExperienceLevel.INTERMEDIATE,
    gameSystem: 'Vampire : la Mascarade',
    gameMaster: 'alice@rollin.paris',
    players: [
      'bruno@rollin.paris',
      'chloe@rollin.paris',
      'damien@rollin.paris',
      'emma@rollin.paris',
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    name: "L'Éveil des Seigneurs des Runes",
    description:
      'Des héros sans prétention deviennent les défenseurs de la ville de Pointesable.',
    status: CampaignStatus.COMPLETED,
    maxPlayers: 4,
    averageSessionDuration: 240,
    experienceLevel: ExperienceLevel.ALL_LEVELS,
    gameSystem: 'Pathfinder 2e',
    gameMaster: 'chloe@rollin.paris',
    players: ['alice@rollin.paris', 'emma@rollin.paris'],
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);

  const userIds = new Map<string, string>();
  for (const user of users) {
    const { id } = await prisma.user.upsert({
      where: { email: user.email },
      update: { pseudo: user.pseudo },
      create: { ...user, passwordHash },
    });
    userIds.set(user.email, id);
  }

  const gameSystemIds = new Map<string, string>();
  for (const gameSystem of gameSystems) {
    const { id } = await prisma.gameSystem.upsert({
      where: { name: gameSystem.name },
      update: { description: gameSystem.description },
      create: gameSystem,
    });
    gameSystemIds.set(gameSystem.name, id);
  }

  let membershipCount = 0;
  for (const { gameSystem, gameMaster, players, ...campaign } of campaigns) {
    const gameMasterId = userIds.get(gameMaster)!;
    const data = {
      ...campaign,
      gameSystemId: gameSystemIds.get(gameSystem)!,
      gameMasterId,
    };
    await prisma.campaign.upsert({
      where: { id: campaign.id },
      update: data,
      create: data,
    });

    const members = [
      { userId: gameMasterId, role: CampaignRole.GAME_MASTER },
      ...players.map((email) => ({
        userId: userIds.get(email)!,
        role: CampaignRole.PLAYER,
      })),
    ];
    for (const { userId, role } of members) {
      await prisma.campaignMembership.upsert({
        where: { campaignId_userId: { campaignId: campaign.id, userId } },
        update: { role },
        create: { campaignId: campaign.id, userId, role },
      });
    }
    membershipCount += members.length;
  }

  console.log(
    `Seed terminé : ${users.length} users, ${gameSystems.length} game systems, ${campaigns.length} campaigns, ${membershipCount} memberships (mot de passe : ${DEFAULT_PASSWORD})`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
