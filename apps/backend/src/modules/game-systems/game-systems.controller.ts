import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { GameSystemsService } from './game-systems.service';
import { CreateGameSystemDto } from './dto/create-game-system.dto';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('game-systems')
@ApiCookieAuth()
@Controller('game-systems')
export class GameSystemsController {
  constructor(private readonly gameSystemsService: GameSystemsService) {}

  @Post()
  create(@Body() createGameSystemDto: CreateGameSystemDto) {
    return this.gameSystemsService.create(createGameSystemDto);
  }

  @Get()
  findAll() {
    return this.gameSystemsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gameSystemsService.findOne(id);
  }
}
