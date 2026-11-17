import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
    const { password, email, ...rest } = updateUserDto;

    // Vérification que l'email n'existe pas déjà
    if (email) {
      const existing = await this.prisma.user.findUnique({
        where: { email },
      });

      // Vérification que l'email existant n'est pas celui de l'utilisateur effectuant la requête
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `A user with email ${email} already exists`,
        );
      }
    }

    try {
      return await this.prisma.user.update({
        where: { id },
        data: {
          ...rest,
          ...(email ? { email } : {}),
          ...(password
            ? { passwordHash: await bcrypt.hash(password, SALT_ROUNDS) }
            : {}),
        },
        select: SAFE_SELECT,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          `A user with email ${email} already exists`,
        );
      }
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException(`User with id ${id} not found`);
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.user.delete({ where: { id } });
    } catch (error) {
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException(`User with id ${id} not found`);
      }
      throw error;
    }
  }
}
