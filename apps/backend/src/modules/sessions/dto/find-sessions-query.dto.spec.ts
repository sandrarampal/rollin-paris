import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { FindSessionsQueryDto } from './find-sessions-query.dto';

const parse = (plain: object) => {
  const dto = plainToInstance(FindSessionsQueryDto, plain);
  return { dto, errors: validateSync(dto).map((error) => error.property) };
};

describe('FindSessionsQueryDto', () => {
  it('accepts an empty query', () => {
    expect(parse({}).errors).toEqual([]);
  });

  it.each([
    ['true', true],
    ['false', false],
  ])('turns participating=%s into %p', (value, expected) => {
    const { dto, errors } = parse({ participating: value });

    expect(errors).toEqual([]);
    expect(dto.participating).toBe(expected);
  });

  it('rejects other participating values', () => {
    expect(parse({ participating: 'yes' }).errors).toEqual(['participating']);
  });

  it('rejects an invalid date, uuid or status', () => {
    expect(
      parse({
        from: 'demain',
        startsFrom: 'bientôt',
        campaignId: 'abc',
        status: 'DONE',
      }).errors,
    ).toEqual(['from', 'startsFrom', 'campaignId', 'status']);
  });

  it('turns take and skip into numbers', () => {
    const { dto, errors } = parse({ take: '5', skip: '10' });

    expect(errors).toEqual([]);
    expect(dto).toMatchObject({ take: 5, skip: 10 });
  });

  it.each([
    [{ take: '0' }, 'take'],
    [{ take: '101' }, 'take'],
    [{ take: '2.5' }, 'take'],
    [{ skip: '-1' }, 'skip'],
  ])('rejects %p', (query, property) => {
    expect(parse(query).errors).toEqual([property]);
  });
});
