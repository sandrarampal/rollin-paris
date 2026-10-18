import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { AuthTokenResponse } from './interfaces/auth-token-response.interface';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { TokenRevocationService } from './token-revocation.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly tokenRevocationService: TokenRevocationService,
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

  async logout(token: string, payload: JwtPayload): Promise<void> {
    // Le token reste révoqué jusqu'à son expiration naturelle ; au-delà,
    // verifyAsync le rejette de toute façon.
    const expiresAt = payload.exp
      ? new Date(payload.exp * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.tokenRevocationService.revoke(token, expiresAt);
  }

  private signToken(sub: string, email: string): Promise<string> {
    // jti unique : deux logins dans la même seconde donneraient sinon le même
    // token, et révoquer l'un déconnecterait aussi l'autre session.
    return this.jwtService.signAsync({ sub, email }, { jwtid: randomUUID() });
  }
}
