import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SessionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { FindAvailabilitiesQueryDto } from './dto/find-availabilities-query.dto';
import { overlaps, overlapsWhere, TimeRange } from './time-range';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RANGE_DAYS = 30;
const MAX_RANGE_DAYS = 90;

export function resolvePeriod(
  query: FindAvailabilitiesQueryDto,
  now = new Date(),
): TimeRange {
  const startsAt = query.from ?? now;
  const endsAt =
    query.to ?? new Date(startsAt.getTime() + DEFAULT_RANGE_DAYS * DAY_MS);

  if (endsAt <= startsAt) {
    throw new BadRequestException('to must be after from');
  }
  if (endsAt.getTime() - startsAt.getTime() > MAX_RANGE_DAYS * DAY_MS) {
    throw new BadRequestException(
      `The period cannot exceed ${MAX_RANGE_DAYS} days`,
    );
  }

  return { startsAt, endsAt };
}

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.location.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const location = await this.prisma.location.findUnique({
      where: { id },
      include: {
        availabilities: { orderBy: { startsAt: 'asc' } },
      },
    });

    if (!location) {
      throw new NotFoundException(`Location with id ${id} not found`);
    }

    return location;
  }

  /**
   * Slots of a location overlapping [from, to], each with the time ranges
   * already taken by non-cancelled sessions (no session details exposed).
   */
  async findAvailabilities(id: string, query: FindAvailabilitiesQueryDto) {
    const period = resolvePeriod(query);

    const location = await this.prisma.location.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!location) {
      throw new NotFoundException(`Location with id ${id} not found`);
    }

    const slots = await this.prisma.locationAvailability.findMany({
      where: { locationId: id, ...overlapsWhere(period) },
      select: { id: true, startsAt: true, endsAt: true },
      orderBy: { startsAt: 'asc' },
    });
    if (slots.length === 0) return [];

    // Un créneau peut déborder de la période : les réservations sont cherchées
    // sur l'étendue des créneaux trouvés, pas seulement sur la période
    const span: TimeRange = {
      startsAt: slots[0].startsAt,
      endsAt: new Date(Math.max(...slots.map((s) => s.endsAt.getTime()))),
    };
    const sessions = await this.prisma.session.findMany({
      where: {
        locationId: id,
        status: { not: SessionStatus.CANCELLED },
        ...overlapsWhere(span),
      },
      select: { startsAt: true, endsAt: true },
      orderBy: { startsAt: 'asc' },
    });

    return slots.map((slot) => ({
      ...slot,
      bookings: sessions.filter((session) => overlaps(session, slot)),
    }));
  }
}
