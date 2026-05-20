import type { ServiceCatalogEntry } from '@models/service-catalog.model';

export const SERVICE_CATALOG: readonly ServiceCatalogEntry[] = [
  {
    id: 'node',
    name: 'node',
    displayName: 'Node.js',
    description: 'JavaScript runtime built on Chrome’s V8 engine.',
    category: 'runtime',
    defaultImage: 'node:20-alpine',
    accentColor: '#3c873a',
    iconKey: 'node',
    defaults: {
      ports: [{ hostPort: 3000, containerPort: 3000, protocol: 'tcp' }],
      environment: [{ key: 'NODE_ENV', value: 'production' }],
      restart: 'unless-stopped',
      command: 'node index.js',
    },
  },
  {
    id: 'nestjs',
    name: 'nestjs',
    displayName: 'NestJS',
    description: 'Progressive Node.js framework for building scalable server-side applications.',
    category: 'framework',
    defaultImage: 'node:20-alpine',
    accentColor: '#e0234e',
    iconKey: 'nestjs',
    defaults: {
      ports: [{ hostPort: 3000, containerPort: 3000, protocol: 'tcp' }],
      environment: [
        { key: 'NODE_ENV', value: 'production' },
        { key: 'PORT', value: '3000' },
      ],
      restart: 'unless-stopped',
      command: 'node dist/main.js',
    },
    suggestedDependencies: ['postgres'],
  },
  {
    id: 'angular',
    name: 'angular',
    displayName: 'Angular',
    description: 'Production-ready Angular web app served behind an HTTP server.',
    category: 'framework',
    defaultImage: 'nginx:1.27-alpine',
    accentColor: '#dd0031',
    iconKey: 'angular',
    defaults: {
      ports: [{ hostPort: 4200, containerPort: 80, protocol: 'tcp' }],
      restart: 'unless-stopped',
    },
  },
  {
    id: 'postgres',
    name: 'postgres',
    displayName: 'PostgreSQL',
    description: 'Powerful open-source object-relational database system.',
    category: 'database',
    defaultImage: 'postgres:16-alpine',
    accentColor: '#336791',
    iconKey: 'postgres',
    defaults: {
      ports: [{ hostPort: 5432, containerPort: 5432, protocol: 'tcp' }],
      environment: [
        { key: 'POSTGRES_USER', value: 'postgres' },
        { key: 'POSTGRES_PASSWORD', value: 'postgres' },
        { key: 'POSTGRES_DB', value: 'app' },
      ],
      volumes: [
        { hostPath: 'postgres-data', containerPath: '/var/lib/postgresql/data', mode: 'rw' },
      ],
      restart: 'unless-stopped',
      healthcheck: {
        test: 'CMD-SHELL pg_isready -U postgres',
        interval: '10s',
        timeout: '5s',
        retries: 5,
      },
    },
  },
  {
    id: 'redis',
    name: 'redis',
    displayName: 'Redis',
    description: 'In-memory data structure store, used as a database, cache and message broker.',
    category: 'cache',
    defaultImage: 'redis:7-alpine',
    accentColor: '#dc382d',
    iconKey: 'redis',
    defaults: {
      ports: [{ hostPort: 6379, containerPort: 6379, protocol: 'tcp' }],
      volumes: [{ hostPath: 'redis-data', containerPath: '/data', mode: 'rw' }],
      restart: 'unless-stopped',
      healthcheck: {
        test: 'CMD redis-cli ping',
        interval: '10s',
        timeout: '5s',
        retries: 5,
      },
    },
  },
  {
    id: 'mongo',
    name: 'mongo',
    displayName: 'MongoDB',
    description: 'NoSQL document-oriented database for modern applications.',
    category: 'database',
    defaultImage: 'mongo:7',
    accentColor: '#47a248',
    iconKey: 'mongo',
    defaults: {
      ports: [{ hostPort: 27017, containerPort: 27017, protocol: 'tcp' }],
      environment: [
        { key: 'MONGO_INITDB_ROOT_USERNAME', value: 'root' },
        { key: 'MONGO_INITDB_ROOT_PASSWORD', value: 'example' },
      ],
      volumes: [{ hostPath: 'mongo-data', containerPath: '/data/db', mode: 'rw' }],
      restart: 'unless-stopped',
    },
  },
  {
    id: 'nginx',
    name: 'nginx',
    displayName: 'Nginx',
    description: 'High-performance HTTP server and reverse proxy.',
    category: 'proxy',
    defaultImage: 'nginx:1.27-alpine',
    accentColor: '#009639',
    iconKey: 'nginx',
    defaults: {
      ports: [
        { hostPort: 80, containerPort: 80, protocol: 'tcp' },
        { hostPort: 443, containerPort: 443, protocol: 'tcp' },
      ],
      volumes: [{ hostPath: './nginx.conf', containerPath: '/etc/nginx/nginx.conf', mode: 'ro' }],
      restart: 'unless-stopped',
    },
  },
] as const;

export function findCatalogEntry(id: string): ServiceCatalogEntry | undefined {
  return SERVICE_CATALOG.find((entry) => entry.id === id);
}
