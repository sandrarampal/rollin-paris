import {
  Controller,
  Body,
  Delete,
  Get,
  HttpCode,
  Put,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { SearchUsersQueryDto } from './dto/search-users-query.dto';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('users')
@ApiCookieAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get('search')
  search(@Query() { pseudo }: SearchUsersQueryDto) {
    return this.usersService.search(pseudo);
  }

  @Get('me')
  findOne(@CurrentUser() user: JwtPayload) {
    return this.usersService.findOne(user.sub);
  }

  @Put('me')
  update(
    @CurrentUser() user: JwtPayload,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(user.sub, updateUserDto);
  }

  @Delete('me')
  @HttpCode(204)
  async remove(@CurrentUser() user: JwtPayload): Promise<void> {
    await this.usersService.remove(user.sub);
  }
}
