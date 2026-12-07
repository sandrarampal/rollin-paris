import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import type {
  AuthResponse,
  AuthTokenResponse,
} from './interfaces/auth-token-response.interface';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LoginThrottlerGuard } from './guards/login-throttler.guard';
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from './auth-cookie';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // @Public() exempte ces routes du JwtAuthGuard global
  // passthrough : on pose le cookie via `res` tout en laissant Nest
  // sérialiser la valeur retournée
  @Public()
  @Post('register')
  @HttpCode(201)
  async register(
    @Body() createUserDto: CreateUserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    return this.startSession(
      await this.authService.register(createUserDto),
      res,
    );
  }

  @Public()
  @UseGuards(LoginThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    return this.startSession(await this.authService.login(loginDto), res);
  }

  // Route protégée : le guard a déjà validé le token, on le relit depuis le
  // cookie pour l'ajouter à la liste de révocation.
  @ApiCookieAuth()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    const token = JwtAuthGuard.extractToken(request) as string;
    await this.authService.logout(token, user);
    res.clearCookie(ACCESS_TOKEN_COOKIE, accessTokenCookieOptions);
  }

  // Pas de @Public() ici : le guard global exige un token valide.
  // @CurrentUser() récupère le payload JWT posé par le guard sur request.user.
  @ApiCookieAuth()
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.usersService.findOne(user.sub);
  }

  // Le cookie expire en même temps que le JWT qu'il contient
  private startSession(
    { accessToken, user }: AuthTokenResponse,
    res: Response,
  ): AuthResponse {
    const { exp } = this.jwtService.decode<JwtPayload>(accessToken);
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...accessTokenCookieOptions,
      expires: exp ? new Date(exp * 1000) : undefined,
    });
    return { user };
  }
}
