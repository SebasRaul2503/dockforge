import * as yaml from 'js-yaml';

import type { ComposeStack } from '@models/compose-stack.model';
import type { DockerService, RestartPolicy } from '@models/docker-service.model';
import { RESTART_POLICIES } from '@models/docker-service.model';
import type { EnvironmentVariable } from '@models/environment-variable.model';
import type { Healthcheck } from '@models/healthcheck.model';
import type { PortMapping, PortProtocol } from '@models/port-mapping.model';
import type { VolumeMapping, VolumeMode } from '@models/volume-mapping.model';

import { createId } from './id.util';

export interface ImportResult {
  readonly stack: ComposeStack | null;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return null;
}

function asStringList(value: unknown): readonly string[] {
  if (Array.isArray(value)) {
    return value
      .map(asString)
      .filter((item): item is string => item !== null);
  }
  if (isRecord(value)) {
    return Object.keys(value);
  }
  return [];
}

function parsePortString(raw: string): Omit<PortMapping, 'id'> | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const [portPart, protocolPart] = trimmed.split('/');
  const protocol: PortProtocol = protocolPart === 'udp' ? 'udp' : 'tcp';
  const parts = (portPart ?? '').split(':');
  let hostPortStr = '';
  let containerPortStr = '';
  if (parts.length === 1) {
    hostPortStr = parts[0]!;
    containerPortStr = parts[0]!;
  } else if (parts.length === 2) {
    hostPortStr = parts[0]!;
    containerPortStr = parts[1]!;
  } else {
    hostPortStr = parts[parts.length - 2]!;
    containerPortStr = parts[parts.length - 1]!;
  }
  const hostPort = Number.parseInt(hostPortStr, 10);
  const containerPort = Number.parseInt(containerPortStr, 10);
  if (!Number.isFinite(hostPort) || !Number.isFinite(containerPort)) {
    return null;
  }
  return { hostPort, containerPort, protocol };
}

function parsePortEntry(value: unknown): Omit<PortMapping, 'id'> | null {
  if (typeof value === 'string') {
    return parsePortString(value);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { hostPort: value, containerPort: value, protocol: 'tcp' };
  }
  if (isRecord(value)) {
    const published = value['published'];
    const target = value['target'];
    const protocol = value['protocol'];
    const hostPort = typeof published === 'number' ? published : Number.parseInt(asString(published) ?? '', 10);
    const containerPort = typeof target === 'number' ? target : Number.parseInt(asString(target) ?? '', 10);
    if (!Number.isFinite(hostPort) || !Number.isFinite(containerPort)) {
      return null;
    }
    return {
      hostPort,
      containerPort,
      protocol: protocol === 'udp' ? 'udp' : 'tcp',
    };
  }
  return null;
}

function parseEnvironment(value: unknown): readonly Omit<EnvironmentVariable, 'id'>[] {
  const out: Omit<EnvironmentVariable, 'id'>[] = [];
  if (isRecord(value)) {
    for (const [key, raw] of Object.entries(value)) {
      out.push({ key, value: asString(raw) ?? '' });
    }
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const str = asString(item);
      if (!str) continue;
      const eq = str.indexOf('=');
      if (eq === -1) {
        out.push({ key: str, value: '' });
      } else {
        out.push({ key: str.slice(0, eq), value: str.slice(eq + 1) });
      }
    }
  }
  return out;
}

function parseVolumeString(raw: string): Omit<VolumeMapping, 'id'> | null {
  const parts = raw.split(':');
  if (parts.length < 2) {
    return null;
  }
  const hostPath = parts[0]!.trim();
  const containerPath = parts[1]!.trim();
  const mode = parts[2]?.trim();
  const finalMode: VolumeMode = mode === 'ro' ? 'ro' : 'rw';
  if (hostPath.length === 0 || containerPath.length === 0) {
    return null;
  }
  return { hostPath, containerPath, mode: finalMode };
}

function parseVolumeEntry(value: unknown): Omit<VolumeMapping, 'id'> | null {
  if (typeof value === 'string') {
    return parseVolumeString(value);
  }
  if (isRecord(value)) {
    const source = asString(value['source']);
    const target = asString(value['target']);
    const readOnly = value['read_only'];
    if (!source || !target) {
      return null;
    }
    return {
      hostPath: source,
      containerPath: target,
      mode: readOnly === true ? 'ro' : 'rw',
    };
  }
  return null;
}

function parseHealthcheck(value: unknown): Healthcheck | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const test = value['test'];
  let testString = '';
  if (Array.isArray(test)) {
    testString = test.map((part) => asString(part) ?? '').join(' ').trim();
  } else if (typeof test === 'string') {
    testString = test;
  }
  if (testString.length === 0) {
    return undefined;
  }
  const result: Healthcheck = { test: testString };
  const interval = asString(value['interval']);
  const timeout = asString(value['timeout']);
  const retries = value['retries'];
  const startPeriod = asString(value['start_period']);
  if (interval) result.interval = interval;
  if (timeout) result.timeout = timeout;
  if (typeof retries === 'number' && Number.isFinite(retries)) result.retries = retries;
  if (startPeriod) result.startPeriod = startPeriod;
  return result;
}

function parseRestart(value: unknown): RestartPolicy {
  const str = asString(value);
  if (str && (RESTART_POLICIES as readonly string[]).includes(str)) {
    return str as RestartPolicy;
  }
  return 'unless-stopped';
}

function parseService(
  name: string,
  raw: unknown,
  warnings: string[],
): DockerService | null {
  if (!isRecord(raw)) {
    warnings.push(`Service "${name}" is not a mapping and was skipped.`);
    return null;
  }
  const image = asString(raw['image']);
  if (!image) {
    warnings.push(`Service "${name}" has no image and was skipped (build: not yet supported).`);
    return null;
  }

  const ports: PortMapping[] = [];
  if (Array.isArray(raw['ports'])) {
    for (const entry of raw['ports']) {
      const parsed = parsePortEntry(entry);
      if (parsed) {
        ports.push({ ...parsed, id: createId('port') });
      } else {
        warnings.push(`Service "${name}" had a port entry that could not be parsed.`);
      }
    }
  }

  const environment: EnvironmentVariable[] = parseEnvironment(raw['environment']).map((env) => ({
    ...env,
    id: createId('env'),
  }));

  const volumes: VolumeMapping[] = [];
  if (Array.isArray(raw['volumes'])) {
    for (const entry of raw['volumes']) {
      const parsed = parseVolumeEntry(entry);
      if (parsed) {
        volumes.push({ ...parsed, id: createId('vol') });
      } else {
        warnings.push(`Service "${name}" had a volume entry that could not be parsed.`);
      }
    }
  }

  const dependsOn = asStringList(raw['depends_on']);
  const command = asString(raw['command']) ?? undefined;
  const healthcheck = parseHealthcheck(raw['healthcheck']);

  const knownKeys = new Set([
    'image',
    'ports',
    'environment',
    'volumes',
    'depends_on',
    'restart',
    'command',
    'healthcheck',
    'container_name',
  ]);
  for (const key of Object.keys(raw)) {
    if (!knownKeys.has(key)) {
      warnings.push(`Service "${name}": unsupported field "${key}" was ignored.`);
    }
  }

  return {
    id: createId('svc'),
    name,
    image,
    ports,
    environment,
    volumes,
    dependsOn: [...dependsOn],
    restart: parseRestart(raw['restart']),
    command,
    healthcheck,
  };
}

export function parseComposeYaml(source: string): ImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let document: unknown;
  try {
    document = yaml.load(source, { json: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown YAML parsing error.';
    return { stack: null, errors: [message], warnings };
  }

  if (!isRecord(document)) {
    return {
      stack: null,
      errors: ['Top-level YAML must be a mapping (with version, services, …).'],
      warnings,
    };
  }

  const version = asString(document['version']) ?? '3.9';

  const services: DockerService[] = [];
  const servicesNode = document['services'];
  if (!isRecord(servicesNode)) {
    return {
      stack: null,
      errors: ['Document is missing a "services:" mapping.'],
      warnings,
    };
  }

  for (const [name, raw] of Object.entries(servicesNode)) {
    const service = parseService(name, raw, warnings);
    if (service) {
      services.push(service);
    }
  }

  if (services.length === 0) {
    errors.push('No usable services were found in the document.');
    return { stack: null, errors, warnings };
  }

  return {
    stack: {
      name: 'imported-stack',
      version,
      services,
    },
    errors,
    warnings,
  };
}
