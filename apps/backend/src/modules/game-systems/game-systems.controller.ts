import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { GameSystemsService } from './game-systems.service';
import { CreateGameSystemDto } from './dto/create-game-system.dto';
import { UpdateGameSystemDto } from './dto/update-game-system.dto';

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

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateGameSystemDto: UpdateGameSystemDto,
  ) {
    return this.gameSystemsService.update(id, updateGameSystemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.gameSystemsService.remove(id);
  }
}
