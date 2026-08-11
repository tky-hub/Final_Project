import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';

export function IsNotFutureDate(validationOptions?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isNotFutureDate',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') {
            return false;
          }

          const timestamp = Date.parse(value);
          return Number.isFinite(timestamp) && timestamp <= Date.now();
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} must not be in the future`;
        },
      },
    });
  };
}
