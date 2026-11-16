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

// Fixed ids keep the seed idempotent (no unique field besides the id).
const locations = [
  {
    id: '00000000-0000-4000-8001-000000000001',
    name: 'La Taverne du Dé Pipé',
    address: '14 rue Oberkampf',
    city: 'Paris',
    postalCode: '75011',
    description:
      'Bar à jeux chaleureux avec une arrière-salle réservée aux parties de jeu de rôle.',
    capacity: 6,
  },
  {
    id: '00000000-0000-4000-8001-000000000002',
    name: 'Le Grimoire',
    address: '3 rue de la Montagne Sainte-Geneviève',
    city: 'Paris',
    postalCode: '75005',
    description:
      'Boutique de jeux avec deux tables de jeu à l’étage, ambiance feutrée.',
    capacity: 8,
  },
  {
    id: '00000000-0000-4000-8001-000000000003',
    name: 'L’Antre du Dragon',
    address: '27 avenue Jean Jaurès',
    city: 'Paris',
    postalCode: '75019',
    description: 'Grande salle associative, idéale pour les tables nombreuses.',
    capacity: 12,
  },
  {
    id: '00000000-0000-4000-8001-000000000004',
    name: 'Café Cthulhu',
    address: '8 rue des Martyrs',
    city: 'Paris',
    postalCode: '75009',
    description: null,
    capacity: 4,
  },
];

// dayOffset is relative to the seed date so the slots are always upcoming.
const availabilities = [
  { location: 0, dayOffset: 2, startTime: '19:00', endTime: '23:00' },
  { location: 0, dayOffset: 5, startTime: '14:00', endTime: '18:00' },
  { location: 0, dayOffset: 5, startTime: '19:00', endTime: '23:30' },
  { location: 1, dayOffset: 3, startTime: '18:30', endTime: '22:30' },
  { location: 1, dayOffset: 10, startTime: '14:00', endTime: '19:00' },
  { location: 2, dayOffset: 6, startTime: '10:00', endTime: '18:00' },
  { location: 2, dayOffset: 13, startTime: '10:00', endTime: '18:00' },
  { location: 3, dayOffset: 4, startTime: '19:00', endTime: '22:00' },
].map((availability, index) => ({
  ...availability,
  id: `00000000-0000-4000-8002-${String(index + 1).padStart(12, '0')}`,
}));

// Builds the instant matching a Paris wall-clock time ("HH:MM"), `dayOffset`
// days after `from`, whatever the server's own timezone and DST.
function parisDateTime(from: Date, dayOffset: number, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const wallClockAsUtc = Date.UTC(
    from.getUTCFullYear(),
    from.getUTCMonth(),
    from.getUTCDate() + dayOffset,
    hours,
    minutes,
  );
  // The offset is first measured at the wall-clock time read as UTC, then again
  // at the resulting instant: the two differ when a DST change falls between.
  const firstGuess = wallClockAsUtc - parisOffsetAt(wallClockAsUtc);
  return new Date(wallClockAsUtc - parisOffsetAt(firstGuess));
}

const parisFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Paris',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
});

// Paris offset from UTC (ms) at the given instant.
function parisOffsetAt(instant: number): number {
  const parts = parisFormat.formatToParts(new Date(instant));
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);
  const parisAsUtc = Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
  );
  return parisAsUtc - Math.floor(instant / 60000) * 60000;
}

// Each player belongs to the campaign; stats follow the campaign's game system.
const characters = [
  {
    id: '00000000-0000-4000-8003-000000000001',
    name: 'Onyx Brasswick',
    class: 'Magicien',
    race: 'Gnome',
    level: 3,
    bio: 'Onyx a quitté son atelier pour rejoindre une école de magie et rêve de percer les secrets des runes naines.',
    stats: {
      force: 8,
      dextérité: 14,
      constitution: 12,
      intelligence: 17,
      sagesse: 10,
      charisme: 11,
    },
    campaign: '00000000-0000-4000-8000-000000000001',
    player: 'bruno@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8003-000000000002',
    name: 'Thorgar Poing-de-Fer',
    class: 'Guerrier',
    race: 'Nain',
    level: 3,
    bio: 'Ancien garde de caravane, il cherche la mine où son grand-père a disparu.',
    stats: {
      force: 17,
      dextérité: 10,
      constitution: 16,
      intelligence: 9,
      sagesse: 12,
      charisme: 8,
    },
    campaign: '00000000-0000-4000-8000-000000000001',
    player: 'damien@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8003-000000000003',
    name: 'Lyra Feuillevent',
    class: 'Rôdeuse',
    race: 'Elfe',
    level: 2,
    bio: null,
    stats: {
      force: 10,
      dextérité: 17,
      constitution: 12,
      intelligence: 11,
      sagesse: 15,
      charisme: 10,
    },
    campaign: '00000000-0000-4000-8000-000000000001',
    player: 'emma@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8003-000000000004',
    name: 'Margaret Ellsworth',
    class: 'Archéologue',
    race: null,
    level: null,
    bio: 'Professeure à l’université de Miskatonic, elle enquête sur la disparition de l’expédition Carlyle.',
    stats: {
      for: 45,
      con: 50,
      tai: 55,
      dex: 60,
      app: 65,
      int: 80,
      pou: 70,
      édu: 85,
      santéMentale: 70,
    },
    campaign: '00000000-0000-4000-8000-000000000002',
    player: 'chloe@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8003-000000000005',
    name: 'Jack « Lucky » Moran',
    class: 'Détective privé',
    race: null,
    level: null,
    bio: null,
    stats: {
      for: 60,
      con: 65,
      tai: 70,
      dex: 55,
      app: 50,
      int: 65,
      pou: 45,
      édu: 60,
      santéMentale: 45,
    },
    campaign: '00000000-0000-4000-8000-000000000002',
    player: 'damien@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8003-000000000006',
    name: 'Séraphine de Valois',
    class: 'Toréador',
    race: 'Vampire',
    level: null,
    bio: 'Artiste étreinte en 1889, elle règne sur les salons du Marais.',
    stats: {
      force: 2,
      dextérité: 3,
      vigueur: 2,
      charisme: 4,
      manipulation: 3,
      sangFroid: 3,
      intelligence: 2,
      astuce: 3,
      résolution: 2,
    },
    campaign: '00000000-0000-4000-8000-000000000003',
    player: 'emma@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8003-000000000007',
    name: 'Valeros',
    class: 'Guerrier',
    race: 'Humain',
    level: 10,
    bio: null,
    stats: {
      force: 4,
      dextérité: 2,
      constitution: 3,
      intelligence: 0,
      sagesse: 1,
      charisme: 1,
    },
    campaign: '00000000-0000-4000-8000-000000000004',
    player: 'alice@rollin.paris',
  },
];

// Public questions on open campaigns, asked by anyone except the GM.
const campaignQuestions = [
  {
    id: '00000000-0000-4000-8004-000000000001',
    question:
      'Je n’ai jamais joué à D&D, est-ce que je peux quand même rejoindre ?',
    answer:
      'Bien sûr, la campagne est pensée pour débuter : on crée les personnages ensemble à la première séance.',
    campaign: '00000000-0000-4000-8000-000000000001',
    author: 'chloe@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8004-000000000002',
    question: 'Faut-il apporter ses propres dés ?',
    answer: 'Non, des dés sont prêtés sur place.',
    campaign: '00000000-0000-4000-8000-000000000001',
    author: 'emma@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8004-000000000003',
    question: 'À quelle fréquence ont lieu les séances ?',
    answer: null,
    campaign: '00000000-0000-4000-8000-000000000001',
    author: 'damien@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8004-000000000004',
    question:
      'La campagne contient-elle des thèmes sensibles (horreur graphique, folie) ?',
    answer:
      'Oui, c’est de l’horreur lovecraftienne. On fait une séance zéro pour fixer les limites de chacun.',
    campaign: '00000000-0000-4000-8000-000000000002',
    author: 'emma@rollin.paris',
  },
  {
    id: '00000000-0000-4000-8004-000000000005',
    question: 'Peut-on rejoindre en cours de route ?',
    answer: null,
    campaign: '00000000-0000-4000-8000-000000000002',
    author: 'alice@rollin.paris',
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

  for (const location of locations) {
    await prisma.location.upsert({
      where: { id: location.id },
      update: location,
      create: location,
    });
  }

  const today = new Date();
  for (const {
    location,
    dayOffset,
    startTime,
    endTime,
    id,
  } of availabilities) {
    const startsAt = parisDateTime(today, dayOffset, startTime);
    let endsAt = parisDateTime(today, dayOffset, endTime);
    // A slot ending at or before its start runs past midnight.
    if (endsAt <= startsAt)
      endsAt = parisDateTime(today, dayOffset + 1, endTime);
    const data = { startsAt, endsAt, locationId: locations[location].id };
    await prisma.locationAvailability.upsert({
      where: { id },
      update: data,
      create: data,
    });
  }

  for (const { campaign, player, ...character } of characters) {
    const data = {
      ...character,
      campaignId: campaign,
      playerId: userIds.get(player)!,
    };
    await prisma.character.upsert({
      where: { id: character.id },
      update: data,
      create: data,
    });
  }

  for (const { campaign, author, ...question } of campaignQuestions) {
    const data = {
      ...question,
      answeredAt: question.answer ? new Date() : null,
      campaignId: campaign,
      authorId: userIds.get(author)!,
    };
    await prisma.campaignQuestion.upsert({
      where: { id: question.id },
      update: data,
      create: data,
    });
  }

  console.log(
    `Seed terminé : ${users.length} users, ${gameSystems.length} game systems, ${campaigns.length} campaigns, ${membershipCount} memberships, ${locations.length} locations, ${availabilities.length} availabilities, ${characters.length} characters, ${campaignQuestions.length} campaign questions (mot de passe : ${DEFAULT_PASSWORD})`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
