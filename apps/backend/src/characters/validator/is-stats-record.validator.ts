import { registerDecorator, ValidationOptions } from 'class-validator';

export function IsStatsRecord(options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'isStatsRecord',
      target: object.constructor,
      propertyName,
      options: {
        message: `${propertyName} doit être un objet { nomStat: nombre }`,
        ...options,
      },
      validator: {
        validate(value: unknown) {
          return (
            typeof value === 'object' &&
            value !== null &&
            !Array.isArray(value) &&
            Object.values(value).every(
              (v) => typeof v === 'number' && Number.isFinite(v),
            )
          );
        },
      },
    });
}
