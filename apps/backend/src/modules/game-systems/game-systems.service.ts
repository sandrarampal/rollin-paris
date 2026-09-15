import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGameSystemDto } from './dto/create-game-system.dto';
import { UpdateGameSystemDto } from './dto/update-game-system.dto';

@Injectable()
export class GameSystemsService {
  constructor(private readonly prisma: PrismaService) {}

  create(createGameSystemDto: CreateGameSystemDto) {
    return this.prisma.gameSystem.create({
      data: createGameSystemDto,
    });
  }

  findAll() {
    return this.prisma.gameSystem.findMany();
  }

  findOne(id: string) {
    return this.prisma.gameSystem.findUnique({
      where: { id },
    });
  }

  update(id: string, updateGameSystemDto: UpdateGameSystemDto) {
    return this.prisma.gameSystem.update({
      where: { id },
      data: updateGameSystemDto,
    });
  }

  remove(id: string) {
    return this.prisma.gameSystem.delete({ where: { id } });
  }
}
