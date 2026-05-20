export interface ValidationResult {
  readonly valid: boolean;
  readonly error?: string;
}

export const ok: ValidationResult = { valid: true };

export function fail(error: string): ValidationResult {
  return { valid: false, error };
}
