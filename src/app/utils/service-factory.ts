import type { DockerService, RestartPolicy } from '@models/docker-service.model';
import type { ServiceCatalogEntry } from '@models/service-catalog.model';

import { createId } from './id.util';

const DEFAULT_RESTART: RestartPolicy = 'unless-stopped';

export interface CreateServiceOptions {
  /** Override service name; defaults to the catalog entry name. */
  readonly name?: string;
}

export function createServiceFromCatalog(
  entry: ServiceCatalogEntry,
  options: CreateServiceOptions = {},
): DockerService {
  const defaults = entry.defaults;
  return {
    id: createId('svc'),
    name: options.name ?? entry.name,
    image: entry.defaultImage,
    catalogId: entry.id,
    ports: (defaults.ports ?? []).map((port) => ({ ...port, id: createId('port') })),
    environment: (defaults.environment ?? []).map((env) => ({ ...env, id: createId('env') })),
    volumes: (defaults.volumes ?? []).map((volume) => ({ ...volume, id: createId('vol') })),
    dependsOn: [],
    restart: defaults.restart ?? DEFAULT_RESTART,
    command: defaults.command,
    healthcheck: defaults.healthcheck ? { ...defaults.healthcheck } : undefined,
  };
}

export function createBlankService(name = 'service'): DockerService {
  return {
    id: createId('svc'),
    name,
    image: 'alpine:3.20',
    ports: [],
    environment: [],
    volumes: [],
    dependsOn: [],
    restart: DEFAULT_RESTART,
  };
}
