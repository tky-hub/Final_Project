import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';

export function MatchesProperty(
  property: string,
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'matchesProperty',
      target: target.constructor,
      propertyName: propertyName.toString(),
      constraints: [property],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments): boolean {
          const [relatedProperty] = args.constraints as [string];
          const object = args.object as Record<string, unknown>;
          return value === object[relatedProperty];
        },
      },
    });
  };
}
