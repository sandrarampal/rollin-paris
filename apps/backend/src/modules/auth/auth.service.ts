import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { AuthTokenResponse } from './interfaces/auth-token-response.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(createUserDto: CreateUserDto): Promise<AuthTokenResponse> {
    // Réutilisation de la route createUser pour la création de compte
    const user = await this.usersService.create(createUserDto);
    const accessToken = await this.signToken(user.id, user.email);

    return { accessToken, user };
  }

  async login(loginDto: LoginDto): Promise<AuthTokenResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.signToken(user.id, user.email);
    const safeUser = await this.usersService.findOne(user.id);

    return { accessToken, user: safeUser };
  }

  private signToken(sub: string, email: string): Promise<string> {
    return this.jwtService.signAsync({ sub, email });
  }
}
