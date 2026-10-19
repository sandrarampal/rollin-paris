import { Test, TestingModule } from '@nestjs/testing';
import { CharactersController } from './characters.controller';
import { CharactersService } from './characters.service';

describe('CharactersController', () => {
  let controller: CharactersController;
  let charactersService: {
    findOne: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const character = {
    id: 'character-1',
    name: 'Onyx Brasswick',
    class: 'wizard',
    race: 'gnome',
    level: 2,
    bio: null,
    stats: { force: 8, intelligence: 17 },
    createdAt: new Date(),
    updatedAt: new Date(),
    campaignId: 'campaign-1',
    playerId: 'player-1',
  };

  beforeEach(async () => {
    charactersService = {
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CharactersController],
      providers: [{ provide: CharactersService, useValue: charactersService }],
    }).compile();

    controller = module.get<CharactersController>(CharactersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findOne delegates to CharactersService.findOne with the current user', async () => {
    charactersService.findOne.mockResolvedValue(character);

    const result = await controller.findOne(character.id, 'player-1');

    expect(charactersService.findOne).toHaveBeenCalledWith(
      character.id,
      'player-1',
    );
    expect(result).toBe(character);
  });

  it('create delegates to CharactersService.create with the current user', async () => {
    const dto = {
      name: character.name,
      class: character.class,
      campaignId: character.campaignId,
    };
    charactersService.create.mockResolvedValue(character);

    const result = await controller.create(dto, 'player-1');

    expect(charactersService.create).toHaveBeenCalledWith(dto, 'player-1');
    expect(result).toBe(character);
  });

  it('update delegates to CharactersService.update with the current user', async () => {
    const dto = { level: 3 };
    const updated = { ...character, ...dto };
    charactersService.update.mockResolvedValue(updated);

    const result = await controller.update(character.id, dto, 'player-1');

    expect(charactersService.update).toHaveBeenCalledWith(
      character.id,
      dto,
      'player-1',
    );
    expect(result).toEqual(updated);
  });

  it('remove delegates to CharactersService.remove with the current user', async () => {
    charactersService.remove.mockResolvedValue(character);

    const result = await controller.remove(character.id, 'player-1');

    expect(charactersService.remove).toHaveBeenCalledWith(
      character.id,
      'player-1',
    );
    expect(result).toBe(character);
  });
});
