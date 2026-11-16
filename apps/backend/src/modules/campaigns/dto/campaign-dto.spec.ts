import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CampaignStatus } from '@prisma/client';
import { CreateCampaignDto } from './create-campaign.dto';
import { UpdateCampaignDto } from './update-campaign.dto';

const maxPlayersErrors = (
  dtoClass: typeof CreateCampaignDto | typeof UpdateCampaignDto,
  plain: object,
) =>
  validateSync(plainToInstance(dtoClass, plain)).filter(
    (error) => error.property === 'maxPlayers',
  );

describe('maxPlayers validation', () => {
  const create = {
    name: 'Strahd',
    status: CampaignStatus.OPEN,
    gameSystemId: 'system-1',
  };

  it.each([0, -1, 2.5])('CreateCampaignDto rejects %p', (maxPlayers) => {
    expect(
      maxPlayersErrors(CreateCampaignDto, { ...create, maxPlayers }),
    ).toHaveLength(1);
  });

  it.each([0, -1, 2.5])('UpdateCampaignDto rejects %p', (maxPlayers) => {
    expect(maxPlayersErrors(UpdateCampaignDto, { maxPlayers })).toHaveLength(1);
  });

  it('UpdateCampaignDto accepts a positive integer or null', () => {
    expect(maxPlayersErrors(UpdateCampaignDto, { maxPlayers: 4 })).toEqual([]);
    expect(maxPlayersErrors(UpdateCampaignDto, { maxPlayers: null })).toEqual(
      [],
    );
  });
});
