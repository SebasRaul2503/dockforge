import type { DockerService } from '@models/docker-service.model';

export interface DependencyEdge {
  readonly from: string;
  readonly to: string;
}

export interface DependencyGraph {
  readonly nodes: readonly string[];
  readonly edges: readonly DependencyEdge[];
  readonly cycles: readonly (readonly string[])[];
  readonly missing: readonly DependencyEdge[];
}

export function buildDependencyGraph(services: readonly DockerService[]): DependencyGraph {
  const nodes = services.map((service) => service.name);
  const nodeSet = new Set(nodes);
  const edges: DependencyEdge[] = [];
  const missing: DependencyEdge[] = [];

  for (const service of services) {
    for (const dep of service.dependsOn) {
      const edge: DependencyEdge = { from: service.name, to: dep };
      if (nodeSet.has(dep)) {
        edges.push(edge);
      } else {
        missing.push(edge);
      }
    }
  }

  return {
    nodes,
    edges,
    cycles: detectCycles(nodes, edges),
    missing,
  };
}

function detectCycles(
  nodes: readonly string[],
  edges: readonly DependencyEdge[],
): readonly (readonly string[])[] {
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) {
    adjacency.set(node, []);
  }
  for (const edge of edges) {
    adjacency.get(edge.from)?.push(edge.to);
  }

  const cycles: string[][] = [];
  const seenCycles = new Set<string>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const visited = new Set<string>();

  function dfs(node: string): void {
    visited.add(node);
    stack.push(node);
    onStack.add(node);

    const neighbors = adjacency.get(node) ?? [];
    for (const next of neighbors) {
      if (onStack.has(next)) {
        const startIndex = stack.indexOf(next);
        if (startIndex >= 0) {
          const cycle = stack.slice(startIndex);
          const key = normalizeCycleKey(cycle);
          if (!seenCycles.has(key)) {
            seenCycles.add(key);
            cycles.push(cycle);
          }
        }
      } else if (!visited.has(next)) {
        dfs(next);
      }
    }

    stack.pop();
    onStack.delete(node);
  }

  for (const node of nodes) {
    if (!visited.has(node)) {
      dfs(node);
    }
  }

  return cycles;
}

function normalizeCycleKey(cycle: readonly string[]): string {
  if (cycle.length === 0) {
    return '';
  }
  let minIndex = 0;
  for (let i = 1; i < cycle.length; i += 1) {
    if (cycle[i]! < cycle[minIndex]!) {
      minIndex = i;
    }
  }
  const rotated = [...cycle.slice(minIndex), ...cycle.slice(0, minIndex)];
  return rotated.join(' -> ');
}
