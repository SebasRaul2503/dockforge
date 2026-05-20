import type { ComposeStack } from '@models/compose-stack.model';

import { formatYamlScalar, generateComposeYaml } from './compose-yaml.generator';

function stack(partial: Partial<ComposeStack>): ComposeStack {
  return {
    name: 'test',
    version: '3.9',
    services: [],
    ...partial,
  };
}

describe('formatYamlScalar', () => {
  it('returns plain strings unquoted', () => {
    expect(formatYamlScalar('nginx')).toBe('nginx');
  });

  it('quotes numeric-looking strings to preserve type', () => {
    expect(formatYamlScalar('3000')).toBe('"3000"');
  });

  it('quotes reserved scalars', () => {
    expect(formatYamlScalar('yes')).toBe('"yes"');
    expect(formatYamlScalar('no')).toBe('"no"');
    expect(formatYamlScalar('null')).toBe('"null"');
  });

  it('quotes strings containing control characters', () => {
    expect(formatYamlScalar('a: b')).toBe('"a: b"');
  });
});

describe('generateComposeYaml', () => {
  it('emits only the version when there are no services', () => {
    expect(generateComposeYaml(stack({}))).toBe('version: "3.9"\n');
  });

  it('emits a service with image, ports and env in stable order', () => {
    const out = generateComposeYaml(
      stack({
        services: [
          {
            id: 's1',
            name: 'api',
            image: 'node:20',
            ports: [{ id: 'p1', hostPort: 3000, containerPort: 3000, protocol: 'tcp' }],
            environment: [{ id: 'e1', key: 'NODE_ENV', value: 'production' }],
            volumes: [],
            dependsOn: [],
            restart: 'unless-stopped',
          },
        ],
      }),
    );
    expect(out).toContain('services:');
    expect(out).toContain('  api:');
    expect(out).toContain('    image: "node:20"');
    expect(out).toContain('    ports:');
    expect(out).toContain('      - "3000:3000"');
    expect(out).toContain('    environment:');
    expect(out).toContain('      NODE_ENV: production');
    expect(out).toContain('    restart: unless-stopped');
  });

  it('collects named volumes at the top level', () => {
    const out = generateComposeYaml(
      stack({
        services: [
          {
            id: 's1',
            name: 'db',
            image: 'postgres',
            ports: [],
            environment: [],
            volumes: [
              { id: 'v1', hostPath: 'postgres-data', containerPath: '/data', mode: 'rw' },
            ],
            dependsOn: [],
            restart: 'unless-stopped',
          },
        ],
      }),
    );
    expect(out).toContain('volumes:\n  postgres-data:');
  });

  it('does not collect bind mounts as named volumes', () => {
    const out = generateComposeYaml(
      stack({
        services: [
          {
            id: 's1',
            name: 'web',
            image: 'nginx',
            ports: [],
            environment: [],
            volumes: [{ id: 'v1', hostPath: './conf', containerPath: '/etc', mode: 'ro' }],
            dependsOn: [],
            restart: 'unless-stopped',
          },
        ],
      }),
    );
    expect(out).not.toContain('\nvolumes:\n');
  });

  it('emits healthcheck as CMD-SHELL array form', () => {
    const out = generateComposeYaml(
      stack({
        services: [
          {
            id: 's1',
            name: 'db',
            image: 'postgres',
            ports: [],
            environment: [],
            volumes: [],
            dependsOn: [],
            restart: 'unless-stopped',
            healthcheck: { test: 'CMD-SHELL pg_isready', interval: '10s', retries: 3 },
          },
        ],
      }),
    );
    expect(out).toContain('healthcheck:');
    expect(out).toContain('test: ["CMD-SHELL", "pg_isready"]');
    expect(out).toContain('interval: 10s');
    expect(out).toContain('retries: 3');
  });

  it('emits udp ports with the protocol suffix', () => {
    const out = generateComposeYaml(
      stack({
        services: [
          {
            id: 's1',
            name: 'dns',
            image: 'coredns/coredns',
            ports: [{ id: 'p1', hostPort: 53, containerPort: 53, protocol: 'udp' }],
            environment: [],
            volumes: [],
            dependsOn: [],
            restart: 'unless-stopped',
          },
        ],
      }),
    );
    expect(out).toContain('      - "53:53/udp"');
  });
});
