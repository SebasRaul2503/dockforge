import { Injectable } from '@angular/core';

import type { ComposeStack } from '@models/compose-stack.model';
import type { DockerService, RestartPolicy } from '@models/docker-service.model';
import { RESTART_POLICIES } from '@models/docker-service.model';
import type { EnvironmentVariable } from '@models/environment-variable.model';
import type { Healthcheck } from '@models/healthcheck.model';
import type { PortMapping, PortProtocol } from '@models/port-mapping.model';
import type { VolumeMapping, VolumeMode } from '@models/volume-mapping.model';

import { createId } from '@utils/id.util';

const STORAGE_KEY = 'dockforge:workspace:v1';
const SCHEMA_VERSION = 1;

interface PersistedWorkspace {
  readonly schemaVersion: number;
  readonly stack: ComposeStack;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function pickString(value: unknown, fallback: string): string {
  return isString(value) ? value : fallback;
}

function pickRestart(value: unknown): RestartPolicy {
  if (typeof value === 'string' && (RESTART_POLICIES as readonly string[]).includes(value)) {
    return value as RestartPolicy;
  }
  return 'unless-stopped';
}

function pickProtocol(value: unknown): PortProtocol {
  return value === 'udp' ? 'udp' : 'tcp';
}

function pickVolumeMode(value: unknown): VolumeMode {
  return value === 'ro' ? 'ro' : 'rw';
}

function safeStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const storage = window.localStorage;
    const testKey = '__dockforge_probe__';
    storage.setItem(testKey, '1');
    storage.removeItem(testKey);
    return storage;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class PersistenceService {
  private readonly storage = safeStorage();

  load(): ComposeStack | null {
    if (!this.storage) {
      return null;
    }
    const raw = this.storage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return this.parseWorkspace(parsed);
    } catch {
      this.clear();
      return null;
    }
  }

  save(stack: ComposeStack): void {
    if (!this.storage) {
      return;
    }
    const payload: PersistedWorkspace = { schemaVersion: SCHEMA_VERSION, stack };
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Best-effort: ignore quota / privacy-mode failures.
    }
  }

  clear(): void {
    if (!this.storage) {
      return;
    }
    try {
      this.storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore.
    }
  }

  private parseWorkspace(value: unknown): ComposeStack | null {
    if (!isRecord(value)) {
      return null;
    }
    const stackCandidate = isRecord(value['stack']) ? value['stack'] : value;
    return this.parseStack(stackCandidate);
  }

  private parseStack(value: unknown): ComposeStack | null {
    if (!isRecord(value)) {
      return null;
    }
    const services = Array.isArray(value['services'])
      ? this.parseServices(value['services'])
      : [];
    return {
      name: pickString(value['name'], 'untitled-stack'),
      version: pickString(value['version'], '3.9'),
      services,
    };
  }

  private parseServices(values: readonly unknown[]): DockerService[] {
    const services: DockerService[] = [];
    for (const item of values) {
      const parsed = this.parseService(item);
      if (parsed) {
        services.push(parsed);
      }
    }
    return services;
  }

  private parseService(value: unknown): DockerService | null {
    if (!isRecord(value)) {
      return null;
    }
    const name = pickString(value['name'], '');
    const image = pickString(value['image'], '');
    if (name.length === 0 || image.length === 0) {
      return null;
    }
    return {
      id: pickString(value['id'], createId('svc')),
      name,
      image,
      catalogId: isString(value['catalogId']) ? value['catalogId'] : undefined,
      ports: Array.isArray(value['ports']) ? this.parsePorts(value['ports']) : [],
      environment: Array.isArray(value['environment'])
        ? this.parseEnvs(value['environment'])
        : [],
      volumes: Array.isArray(value['volumes']) ? this.parseVolumes(value['volumes']) : [],
      dependsOn: Array.isArray(value['dependsOn'])
        ? (value['dependsOn'] as unknown[]).filter(isString)
        : [],
      restart: pickRestart(value['restart']),
      command: isString(value['command']) ? value['command'] : undefined,
      healthcheck: this.parseHealthcheck(value['healthcheck']),
    };
  }

  private parsePorts(values: readonly unknown[]): PortMapping[] {
    const ports: PortMapping[] = [];
    for (const item of values) {
      if (!isRecord(item)) continue;
      const hostPort = item['hostPort'];
      const containerPort = item['containerPort'];
      if (!isFiniteNumber(hostPort) || !isFiniteNumber(containerPort)) {
        continue;
      }
      ports.push({
        id: pickString(item['id'], createId('port')),
        hostPort,
        containerPort,
        protocol: pickProtocol(item['protocol']),
      });
    }
    return ports;
  }

  private parseEnvs(values: readonly unknown[]): EnvironmentVariable[] {
    const envs: EnvironmentVariable[] = [];
    for (const item of values) {
      if (!isRecord(item)) continue;
      envs.push({
        id: pickString(item['id'], createId('env')),
        key: pickString(item['key'], ''),
        value: pickString(item['value'], ''),
      });
    }
    return envs;
  }

  private parseVolumes(values: readonly unknown[]): VolumeMapping[] {
    const volumes: VolumeMapping[] = [];
    for (const item of values) {
      if (!isRecord(item)) continue;
      const hostPath = pickString(item['hostPath'], '');
      const containerPath = pickString(item['containerPath'], '');
      if (hostPath.length === 0 || containerPath.length === 0) continue;
      volumes.push({
        id: pickString(item['id'], createId('vol')),
        hostPath,
        containerPath,
        mode: pickVolumeMode(item['mode']),
      });
    }
    return volumes;
  }

  private parseHealthcheck(value: unknown): Healthcheck | undefined {
    if (!isRecord(value)) {
      return undefined;
    }
    const test = pickString(value['test'], '');
    if (test.length === 0) {
      return undefined;
    }
    const result: Healthcheck = { test };
    if (isString(value['interval'])) result.interval = value['interval'];
    if (isString(value['timeout'])) result.timeout = value['timeout'];
    if (isFiniteNumber(value['retries'])) result.retries = value['retries'];
    if (isString(value['startPeriod'])) result.startPeriod = value['startPeriod'];
    return result;
  }
}
