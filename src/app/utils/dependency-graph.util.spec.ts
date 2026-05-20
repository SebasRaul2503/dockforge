import type { DockerService } from '@models/docker-service.model';

import { buildDependencyGraph } from './dependency-graph.util';

function svc(name: string, dependsOn: readonly string[] = []): DockerService {
  return {
    id: name,
    name,
    image: 'alpine',
    ports: [],
    environment: [],
    volumes: [],
    dependsOn: [...dependsOn],
    restart: 'unless-stopped',
  };
}

describe('buildDependencyGraph', () => {
  it('records existing edges as nodes and edges', () => {
    const graph = buildDependencyGraph([svc('api', ['db']), svc('db')]);
    expect(graph.nodes).toEqual(['api', 'db']);
    expect(graph.edges).toEqual([{ from: 'api', to: 'db' }]);
    expect(graph.cycles).toEqual([]);
    expect(graph.missing).toEqual([]);
  });

  it('flags edges that point to a missing service', () => {
    const graph = buildDependencyGraph([svc('api', ['missing-db'])]);
    expect(graph.edges).toEqual([]);
    expect(graph.missing).toEqual([{ from: 'api', to: 'missing-db' }]);
  });

  it('detects a simple two-node cycle once', () => {
    const graph = buildDependencyGraph([svc('a', ['b']), svc('b', ['a'])]);
    expect(graph.cycles.length).toBe(1);
    expect(graph.cycles[0]!.length).toBe(2);
  });

  it('detects a three-node cycle once across traversal orderings', () => {
    const graph = buildDependencyGraph([
      svc('a', ['b']),
      svc('b', ['c']),
      svc('c', ['a']),
    ]);
    expect(graph.cycles.length).toBe(1);
    expect(graph.cycles[0]!.length).toBe(3);
  });

  it('reports no cycles for a linear dependency chain', () => {
    const graph = buildDependencyGraph([
      svc('a', ['b']),
      svc('b', ['c']),
      svc('c'),
    ]);
    expect(graph.cycles).toEqual([]);
  });
});
