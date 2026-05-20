import type { PortMapping } from '@models/port-mapping.model';

import { fail, ok, type ValidationResult } from './validation-result';

const MIN_PORT = 1;
const MAX_PORT = 65535;

export function validatePort(port: number): ValidationResult {
  if (!Number.isInteger(port)) {
    return fail('Port must be an integer.');
  }
  if (port < MIN_PORT || port > MAX_PORT) {
    return fail(`Port must be between ${MIN_PORT} and ${MAX_PORT}.`);
  }
  return ok;
}

export function validatePortMapping(mapping: PortMapping): ValidationResult {
  const host = validatePort(mapping.hostPort);
  if (!host.valid) {
    return host;
  }
  const container = validatePort(mapping.containerPort);
  if (!container.valid) {
    return container;
  }
  if (mapping.protocol !== 'tcp' && mapping.protocol !== 'udp') {
    return fail('Protocol must be tcp or udp.');
  }
  return ok;
}

export function findDuplicateHostPorts(mappings: readonly PortMapping[]): readonly number[] {
  const counts = new Map<string, number>();
  for (const mapping of mappings) {
    const key = `${mapping.hostPort}/${mapping.protocol}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const duplicates: number[] = [];
  for (const mapping of mappings) {
    const key = `${mapping.hostPort}/${mapping.protocol}`;
    const count = counts.get(key) ?? 0;
    if (count > 1 && !duplicates.includes(mapping.hostPort)) {
      duplicates.push(mapping.hostPort);
    }
  }
  return duplicates;
}
