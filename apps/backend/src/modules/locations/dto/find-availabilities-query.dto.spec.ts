import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { FindAvailabilitiesQueryDto } from './find-availabilities-query.dto';

const parse = (plain: object) => {
  const dto = plainToInstance(FindAvailabilitiesQueryDto, plain);
  return { dto, errors: validateSync(dto) };
};

describe('FindAvailabilitiesQueryDto', () => {
  it('turns ISO 8601 strings into dates', () => {
    const { dto, errors } = parse({
      from: '2026-11-20T00:00:00.000Z',
      to: '2026-11-27',
    });

    expect(errors).toEqual([]);
    expect(dto.from).toEqual(new Date('2026-11-20T00:00:00.000Z'));
    expect(dto.to).toEqual(new Date('2026-11-27T00:00:00.000Z'));
  });

  it('accepts an empty query', () => {
    expect(parse({}).errors).toEqual([]);
  });

  it('rejects an invalid date', () => {
    const { errors } = parse({ from: 'demain' });

    expect(errors.map((error) => error.property)).toEqual(['from']);
  });
});
