import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { LocationsService } from './locations.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('LocationsService', () => {
  let service: LocationsService;
  let prisma: {
    location: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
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
    prisma = {
      location: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<LocationsService>(LocationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns the locations sorted by name', async () => {
      prisma.location.findMany.mockResolvedValue([location]);

      const result = await service.findAll();

      expect(prisma.location.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
      expect(result).toEqual([location]);
    });
  });

  describe('findOne', () => {
    it('returns the location with its availabilities', async () => {
      const withAvailabilities = { ...location, availabilities: [] };
      prisma.location.findUnique.mockResolvedValue(withAvailabilities);

      const result = await service.findOne(location.id);

      expect(prisma.location.findUnique).toHaveBeenCalledWith({
        where: { id: location.id },
        include: {
          availabilities: {
            orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
          },
        },
      });
      expect(result).toBe(withAvailabilities);
    });

    it('throws NotFoundException when the location does not exist', async () => {
      prisma.location.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
