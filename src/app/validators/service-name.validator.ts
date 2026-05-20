import { fail, ok, type ValidationResult } from './validation-result';

const SERVICE_NAME_PATTERN = /^[a-z0-9][a-z0-9_.-]*$/;
const MAX_LENGTH = 63;

export function validateServiceName(name: string): ValidationResult {
  if (typeof name !== 'string' || name.trim().length === 0) {
    return fail('Service name is required.');
  }
  if (name.length > MAX_LENGTH) {
    return fail(`Service name must be ${MAX_LENGTH} characters or fewer.`);
  }
  if (!SERVICE_NAME_PATTERN.test(name)) {
    return fail(
      'Service name must start with a lowercase letter or digit and may contain lowercase letters, digits, dots, dashes and underscores.',
    );
  }
  return ok;
}

export function isUniqueServiceName(
  name: string,
  existingNames: readonly string[],
): ValidationResult {
  const occurrences = existingNames.filter((candidate) => candidate === name).length;
  if (occurrences > 1) {
    return fail(`Service name "${name}" is already used.`);
  }
  return ok;
}
