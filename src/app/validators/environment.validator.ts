import type { EnvironmentVariable } from '@models/environment-variable.model';

import { fail, ok, type ValidationResult } from './validation-result';

const ENV_KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function validateEnvironmentVariable(env: EnvironmentVariable): ValidationResult {
  if (typeof env.key !== 'string' || env.key.length === 0) {
    return fail('Environment variable key is required.');
  }
  if (!ENV_KEY_PATTERN.test(env.key)) {
    return fail(
      'Environment variable key must start with a letter or underscore and contain only letters, digits, and underscores.',
    );
  }
  if (typeof env.value !== 'string') {
    return fail('Environment variable value must be a string.');
  }
  return ok;
}

export function findDuplicateEnvironmentKeys(
  envs: readonly EnvironmentVariable[],
): readonly string[] {
  const counts = new Map<string, number>();
  for (const env of envs) {
    counts.set(env.key, (counts.get(env.key) ?? 0) + 1);
  }
  const duplicates: string[] = [];
  for (const [key, count] of counts) {
    if (count > 1 && key.length > 0) {
      duplicates.push(key);
    }
  }
  return duplicates;
}
