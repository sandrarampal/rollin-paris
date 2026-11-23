import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CampaignStatus, SessionStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import {
  isRecordNotFoundError,
  isUniqueConstraintError,
} from '../../prisma/prisma-error.util';
import { User } from './user.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const SAFE_SELECT = {
  id: true,
  email: true,
  pseudo: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

const SALT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<User[]> {
    return this.prisma.user.findMany({ select: SAFE_SELECT });
  }

  // Profil public uniquement (sans email) : la recherche est ouverte à tout connecté
  search(pseudo: string) {
    return this.prisma.user.findMany({
      where: { pseudo: { contains: pseudo, mode: 'insensitive' } },
      select: { id: true, pseudo: true, avatarUrl: true },
      orderBy: { pseudo: 'asc' },
      take: 10,
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_SELECT,
    });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return user;
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (existing) {
      throw new ConflictException(
        `A user with email ${createUserDto.email} already exists`,
      );
    }

    const passwordHash = await bcrypt.hash(createUserDto.password, SALT_ROUNDS);

    try {
      return await this.prisma.user.create({
        data: {
          email: createUserDto.email,
          pseudo: createUserDto.pseudo,
          avatarUrl: createUserDto.avatarUrl,
          passwordHash,
        },
        select: SAFE_SELECT,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          `A user with email ${createUserDto.email} already exists`,
        );
      }
      throw error;
    }
  }

  // L'id provient du JWT (routes /me) : pas de pré-vérification d'existence,
  // un compte supprimé entre-temps est géré par le catch P2025 ci-dessous.
  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, email, currentPassword, ...rest } = updateUserDto;

    await this.assertCurrentPassword(id, updateUserDto);

    try {
      return await this.prisma.user.update({
        where: { id },
        data: {
          ...rest,
          ...(email ? { email } : {}),
          ...(password
            ? {
                passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
                // Coupe les autres sessions ; arrondi à la seconde (précision
                // de l'iat) pour que le token obtenu juste après reste valide
                tokensValidAfter: new Date(
                  Math.floor(Date.now() / 1000) * 1000,
                ),
              }
            : {}),
        },
        select: SAFE_SELECT,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException({
          message: `A user with email ${email} already exists`,
          code: 'EMAIL_TAKEN',
        });
      }
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException(`User with id ${id} not found`);
      }
      throw error;
    }
  }

  // 403 et non 401 : le front traite un 401 comme une session expirée
  private async assertCurrentPassword(
    id: string,
    { email, password, currentPassword }: UpdateUserDto,
  ): Promise<void> {
    if (!email && !password) return;

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Renvoyer son email actuel ne demande pas de vérification
    if (!password && email === user.email) return;

    if (
      !currentPassword ||
      !(await bcrypt.compare(currentPassword, user.passwordHash))
    ) {
      throw new ForbiddenException({
        message: 'Current password is invalid',
        code: 'INVALID_CURRENT_PASSWORD',
      });
    }
  }

  // Les données de l'utilisateur partent en cascade (schéma) ; ses campagnes
  // terminées et séances passées restent, sans MJ, pour leurs joueurs. On
  // refuse seulement si la suppression casserait une campagne en cours ou une
  // séance pas encore terminée.
  async remove(id: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const activeCampaign = await tx.campaign.findFirst({
          where: {
            gameMasterId: id,
            status: { not: CampaignStatus.COMPLETED },
          },
          select: { id: true },
        });
        if (activeCampaign) {
          throw new ConflictException({
            message: 'You still run a campaign that is not completed',
            code: 'HAS_ACTIVE_CAMPAIGNS',
          });
        }

        const upcomingSession = await tx.session.findFirst({
          where: {
            gameMasterId: id,
            // Une séance en cours compte aussi ; une séance annulée ne bloque pas
            endsAt: { gte: new Date() },
            status: { not: SessionStatus.CANCELLED },
          },
          select: { id: true },
        });
        if (upcomingSession) {
          throw new ConflictException({
            message: 'You still run an upcoming session',
            code: 'HAS_UPCOMING_SESSIONS',
          });
        }

        await tx.user.delete({ where: { id } });
      });
    } catch (error) {
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException(`User with id ${id} not found`);
      }
      throw error;
    }
  }
}
