import { findCatalogEntry } from '@core/catalog/service-catalog';
import type { ComposeStack } from '@models/compose-stack.model';
import type { DockerService } from '@models/docker-service.model';
import type { StackTemplate } from '@models/stack-template.model';
import { createBlankService, createServiceFromCatalog } from '@utils/service-factory';
import { createId } from '@utils/id.util';

function fromCatalog(catalogId: string, overrides?: Partial<DockerService>): DockerService {
  const entry = findCatalogEntry(catalogId);
  if (!entry) {
    return createBlankService(catalogId);
  }
  const service = createServiceFromCatalog(entry);
  return { ...service, ...overrides };
}

function rename(service: DockerService, name: string): DockerService {
  return { ...service, name };
}

function withEnv(
  service: DockerService,
  envs: readonly { key: string; value: string }[],
): DockerService {
  const merged = [...service.environment];
  for (const next of envs) {
    const existing = merged.findIndex((e) => e.key === next.key);
    if (existing >= 0) {
      merged[existing] = { ...merged[existing]!, value: next.value };
    } else {
      merged.push({ id: createId('env'), key: next.key, value: next.value });
    }
  }
  return { ...service, environment: merged };
}

function withDependsOn(service: DockerService, names: readonly string[]): DockerService {
  return { ...service, dependsOn: Array.from(new Set([...service.dependsOn, ...names])) };
}

function stack(name: string, services: readonly DockerService[]): ComposeStack {
  return { name, version: '3.9', services: [...services] };
}

export const STACK_TEMPLATES: readonly StackTemplate[] = [
  {
    id: 'nestjs-postgres',
    name: 'NestJS + PostgreSQL',
    description: 'TypeScript-first API powered by NestJS, backed by PostgreSQL.',
    accentColor: '#e0234e',
    tags: ['api', 'database'],
    create: (): ComposeStack => {
      const api = withDependsOn(
        withEnv(rename(fromCatalog('nestjs'), 'api'), [
          { key: 'DATABASE_HOST', value: 'postgres' },
          { key: 'DATABASE_PORT', value: '5432' },
          { key: 'DATABASE_USER', value: 'postgres' },
          { key: 'DATABASE_PASSWORD', value: 'postgres' },
          { key: 'DATABASE_NAME', value: 'app' },
        ]),
        ['postgres'],
      );
      const db = rename(fromCatalog('postgres'), 'postgres');
      return stack('nestjs-postgres', [api, db]);
    },
  },
  {
    id: 'angular-api',
    name: 'Angular + API',
    description: 'Production Angular frontend served by Nginx with a Node API.',
    accentColor: '#dd0031',
    tags: ['frontend', 'api'],
    create: (): ComposeStack => {
      const web = rename(fromCatalog('angular'), 'web');
      const api = withEnv(rename(fromCatalog('node'), 'api'), [
        { key: 'NODE_ENV', value: 'production' },
        { key: 'PORT', value: '3000' },
      ]);
      const linkedWeb = withDependsOn(web, ['api']);
      return stack('angular-api', [linkedWeb, api]);
    },
  },
  {
    id: 'mern',
    name: 'MERN stack',
    description: 'MongoDB, Express on Node, served behind an Angular frontend.',
    accentColor: '#47a248',
    tags: ['frontend', 'api', 'database'],
    create: (): ComposeStack => {
      const web = rename(fromCatalog('angular'), 'web');
      const api = withDependsOn(
        withEnv(rename(fromCatalog('node'), 'api'), [
          { key: 'NODE_ENV', value: 'production' },
          { key: 'MONGO_URL', value: 'mongodb://root:example@mongo:27017/app?authSource=admin' },
          { key: 'PORT', value: '3000' },
        ]),
        ['mongo'],
      );
      const db = rename(fromCatalog('mongo'), 'mongo');
      const linkedWeb = withDependsOn(web, ['api']);
      return stack('mern-stack', [linkedWeb, api, db]);
    },
  },
  {
    id: 'redis-cache',
    name: 'Redis cache stack',
    description: 'Node API with a Redis cache for sessions and queues.',
    accentColor: '#dc382d',
    tags: ['api', 'cache'],
    create: (): ComposeStack => {
      const cache = rename(fromCatalog('redis'), 'cache');
      const api = withDependsOn(
        withEnv(rename(fromCatalog('node'), 'api'), [
          { key: 'NODE_ENV', value: 'production' },
          { key: 'REDIS_URL', value: 'redis://cache:6379' },
        ]),
        ['cache'],
      );
      return stack('redis-cache', [api, cache]);
    },
  },
  {
    id: 'reverse-proxy',
    name: 'Reverse proxy setup',
    description: 'Nginx reverse proxy fronting an internal Node application.',
    accentColor: '#009639',
    tags: ['proxy', 'api'],
    create: (): ComposeStack => {
      const proxy = withDependsOn(rename(fromCatalog('nginx'), 'proxy'), ['app']);
      const app = withEnv(rename(fromCatalog('node'), 'app'), [
        { key: 'NODE_ENV', value: 'production' },
        { key: 'PORT', value: '3000' },
      ]);
      return stack('reverse-proxy', [proxy, app]);
    },
  },
] as const;

export function findTemplate(id: string): StackTemplate | undefined {
  return STACK_TEMPLATES.find((template) => template.id === id);
}
