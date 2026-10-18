import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  // @Public() exempte ces routes du JwtAuthGuard globa
  @Public()
  @Post('register')
  @HttpCode(201)
  register(@Body() createUserDto: CreateUserDto) {
    return this.authService.register(createUserDto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  // Route protégée : le guard a déjà validé le Bearer token, on le relit
  // depuis le header pour l'ajouter à la liste de révocation.
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(204)
  logout(@Req() request: Request, @CurrentUser() user: JwtPayload) {
    const token = JwtAuthGuard.extractTokenFromHeader(request) as string;
    return this.authService.logout(token, user);
  }

  // Pas de @Public() ici : le guard global exige un Bearer token valide.
  // @CurrentUser() récupère le payload JWT posé par le guard sur request.user.
  @ApiBearerAuth()
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.usersService.findOne(user.sub);
  }
}
