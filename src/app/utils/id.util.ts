let counter = 0;

/**
 * Returns a short, collision-resistant identifier scoped to the running tab.
 * crypto.randomUUID is used when available; otherwise a monotonic fallback runs.
 */
export function createId(prefix = 'id'): string {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return `${prefix}_${cryptoApi.randomUUID()}`;
  }
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}`;
}
