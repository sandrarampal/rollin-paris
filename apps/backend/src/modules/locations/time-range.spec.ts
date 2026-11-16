import { coversRange, overlaps } from './time-range';

const range = (from: string, to: string) => ({
  startsAt: new Date(`2030-01-10T${from}:00.000Z`),
  endsAt: new Date(`2030-01-10T${to}:00.000Z`),
});

describe('overlaps', () => {
  it('is false for ranges that only touch', () => {
    expect(overlaps(range('18:00', '20:00'), range('20:00', '22:00'))).toBe(
      false,
    );
  });

  it('is true for ranges sharing some time', () => {
    expect(overlaps(range('18:00', '20:00'), range('19:00', '22:00'))).toBe(
      true,
    );
  });
});

describe('coversRange', () => {
  const session = range('17:00', '20:00');

  it('accepts a single slot containing the range', () => {
    expect(coversRange([range('14:00', '23:00')], session)).toBe(true);
  });

  it('accepts contiguous or overlapping slots', () => {
    expect(
      coversRange([range('14:00', '18:00'), range('18:00', '23:00')], session),
    ).toBe(true);
    expect(
      coversRange([range('14:00', '19:00'), range('18:00', '23:00')], session),
    ).toBe(true);
  });

  it('rejects a gap between slots', () => {
    expect(
      coversRange([range('14:00', '18:00'), range('18:30', '23:00')], session),
    ).toBe(false);
  });

  it('rejects slots starting after or ending before the range', () => {
    expect(coversRange([range('17:30', '23:00')], session)).toBe(false);
    expect(coversRange([range('14:00', '19:00')], session)).toBe(false);
    expect(coversRange([], session)).toBe(false);
  });
});
