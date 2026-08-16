import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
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

    return this.prisma.user.create({
      data: {
        email: createUserDto.email,
        pseudo: createUserDto.pseudo,
        avatarUrl: createUserDto.avatarUrl,
        passwordHash,
      },
      select: SAFE_SELECT,
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    await this.findOne(id);

    const { password, ...rest } = updateUserDto;

    return this.prisma.user.update({
      where: { id },
      data: {
        ...rest,
        ...(password
          ? { passwordHash: await bcrypt.hash(password, SALT_ROUNDS) }
          : {}),
      },
      select: SAFE_SELECT,
    });
  }

  async remove(id: string): Promise<User> {
    await this.findOne(id);
    return this.prisma.user.delete({ where: { id }, select: SAFE_SELECT });
  }
}
