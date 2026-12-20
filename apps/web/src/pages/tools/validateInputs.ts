import type { ZodType } from 'zod';

// Live calculators must derive output and field errors from the same snapshot.
// Leave untouched blanks quiet while the other fields are being entered.
export function validateInputs<T extends Record<string, string>>(schema: ZodType<T>, values: T) {
  const result = schema.safeParse(values);
  return {
    isValid: result.success,
    errorFor: (name: keyof T) =>
      values[name]
        ? result.error?.issues.find((issue) => issue.path[0] === name)?.message
        : undefined,
  };
}
