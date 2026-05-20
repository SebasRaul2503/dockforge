import { parseComposeYaml } from './compose-yaml.parser';

describe('parseComposeYaml', () => {
  it('parses a minimal compose document', () => {
    const result = parseComposeYaml(`
version: "3.9"
services:
  web:
    image: nginx
    ports:
      - "80:80"
`);
    expect(result.errors).toEqual([]);
    expect(result.stack?.services.length).toBe(1);
    const service = result.stack?.services[0];
    expect(service?.name).toBe('web');
    expect(service?.image).toBe('nginx');
    expect(service?.ports.length).toBe(1);
    expect(service?.ports[0]?.hostPort).toBe(80);
    expect(service?.ports[0]?.containerPort).toBe(80);
  });

  it('accepts environment as both map and list', () => {
    const fromMap = parseComposeYaml(`
services:
  api:
    image: node:20
    environment:
      NODE_ENV: production
      PORT: "3000"
`);
    expect(fromMap.stack?.services[0]?.environment.map((e) => e.key)).toEqual([
      'NODE_ENV',
      'PORT',
    ]);

    const fromList = parseComposeYaml(`
services:
  api:
    image: node:20
    environment:
      - NODE_ENV=production
      - PORT=3000
`);
    expect(fromList.stack?.services[0]?.environment).toEqual(
      jasmine.arrayContaining([
        jasmine.objectContaining({ key: 'NODE_ENV', value: 'production' }),
        jasmine.objectContaining({ key: 'PORT', value: '3000' }),
      ]),
    );
  });

  it('parses udp port suffix and long-form ports', () => {
    const result = parseComposeYaml(`
services:
  dns:
    image: coredns/coredns
    ports:
      - "53:53/udp"
      - target: 80
        published: 8080
        protocol: tcp
`);
    const ports = result.stack?.services[0]?.ports ?? [];
    expect(ports.length).toBe(2);
    expect(ports[0]?.protocol).toBe('udp');
    expect(ports[1]?.hostPort).toBe(8080);
    expect(ports[1]?.containerPort).toBe(80);
  });

  it('reports an error when services are missing', () => {
    const result = parseComposeYaml('version: "3.9"');
    expect(result.stack).toBeNull();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('reports an error for malformed yaml without crashing', () => {
    const result = parseComposeYaml('services:\n  web:\n    image: nginx\n   bad-indent: 1');
    expect(result.stack).toBeNull();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('warns about unsupported service fields but still imports', () => {
    const result = parseComposeYaml(`
services:
  api:
    image: node:20
    build: ./api
    networks:
      - default
`);
    expect(result.stack?.services.length).toBe(1);
    expect(result.warnings.some((w) => w.includes('build'))).toBeTrue();
    expect(result.warnings.some((w) => w.includes('networks'))).toBeTrue();
  });

  it('skips services without an image', () => {
    const result = parseComposeYaml(`
services:
  api:
    build: ./api
  web:
    image: nginx
`);
    expect(result.stack?.services.length).toBe(1);
    expect(result.stack?.services[0]?.name).toBe('web');
    expect(result.warnings.some((w) => w.includes('api'))).toBeTrue();
  });
});
