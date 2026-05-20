import { TestBed } from '@angular/core/testing';

import type { ComposeStack } from '@models/compose-stack.model';

import { PersistenceService } from './persistence.service';

const STORAGE_KEY = 'dockforge:workspace:v1';

const STACK: ComposeStack = {
  name: 'test-stack',
  version: '3.9',
  services: [
    {
      id: 'svc_1',
      name: 'api',
      image: 'node:20',
      catalogId: 'node',
      ports: [{ id: 'p1', hostPort: 3000, containerPort: 3000, protocol: 'tcp' }],
      environment: [{ id: 'e1', key: 'NODE_ENV', value: 'production' }],
      volumes: [],
      dependsOn: ['db'],
      restart: 'unless-stopped',
      command: 'node index.js',
    },
  ],
};

describe('PersistenceService', () => {
  let service: PersistenceService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(PersistenceService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('round-trips a stack through save and load', () => {
    service.save(STACK);
    const loaded = service.load();
    expect(loaded?.name).toBe('test-stack');
    expect(loaded?.services.length).toBe(1);
    expect(loaded?.services[0]?.environment[0]?.key).toBe('NODE_ENV');
    expect(loaded?.services[0]?.dependsOn).toEqual(['db']);
  });

  it('returns null when no value has been stored', () => {
    expect(service.load()).toBeNull();
  });

  it('returns null and clears storage when the payload is unparseable', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(service.load()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('skips malformed service entries instead of throwing', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        stack: {
          name: 'partial',
          version: '3.9',
          services: [
            { name: 'ok', image: 'nginx' },
            { name: 'broken' },
            'not-a-service',
            null,
          ],
        },
      }),
    );
    const loaded = service.load();
    expect(loaded?.services.length).toBe(1);
    expect(loaded?.services[0]?.name).toBe('ok');
  });

  it('clear() removes the stored stack', () => {
    service.save(STACK);
    service.clear();
    expect(service.load()).toBeNull();
  });
});
