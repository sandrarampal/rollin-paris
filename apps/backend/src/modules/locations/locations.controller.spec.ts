import { Test, TestingModule } from '@nestjs/testing';
import { LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';

describe('LocationsController', () => {
  let controller: LocationsController;
  let locationsService: {
    findAll: jest.Mock;
    findOne: jest.Mock;
  };

  const location = {
    id: 'location-1',
    name: 'Le Dé à 20 Faces',
    address: '12 rue des Dragons',
    city: 'Paris',
    postalCode: '75011',
    description: null,
    capacity: 6,
  };

  beforeEach(async () => {
    locationsService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [LocationsController],
      providers: [{ provide: LocationsService, useValue: locationsService }],
    }).compile();

    controller = module.get<LocationsController>(LocationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll delegates to LocationsService.findAll', async () => {
    locationsService.findAll.mockResolvedValue([location]);

    const result = await controller.findAll();

    expect(locationsService.findAll).toHaveBeenCalled();
    expect(result).toEqual([location]);
  });

  it('findOne delegates to LocationsService.findOne', async () => {
    locationsService.findOne.mockResolvedValue(location);

    const result = await controller.findOne(location.id);

    expect(locationsService.findOne).toHaveBeenCalledWith(location.id);
    expect(result).toBe(location);
  });
});
