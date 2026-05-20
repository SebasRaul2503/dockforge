import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { SERVICE_CATALOG } from '@core/catalog/service-catalog';
import { ComposeStateService } from '@services/compose-state.service';
import { buildDependencyGraph } from '@utils/dependency-graph.util';

interface NodeView {
  readonly name: string;
  readonly accentColor: string;
  readonly dependsOn: readonly string[];
}

@Component({
  selector: 'app-dependency-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dependency-map.component.html',
})
export class DependencyMapComponent {
  private readonly state = inject(ComposeStateService);

  readonly graph = computed(() => buildDependencyGraph(this.state.services()));

  readonly nodes = computed<readonly NodeView[]>(() =>
    this.state.services().map((service) => {
      const catalog = SERVICE_CATALOG.find((entry) => entry.id === service.catalogId);
      return {
        name: service.name,
        accentColor: catalog?.accentColor ?? '#6366f1',
        dependsOn: service.dependsOn,
      };
    }),
  );

  readonly hasEdges = computed(() => this.graph().edges.length > 0);
  readonly cycles = computed(() => this.graph().cycles);
  readonly missing = computed(() => this.graph().missing);

  protected colorFor(name: string): string {
    const match = this.nodes().find((node) => node.name === name);
    return match?.accentColor ?? '#6366f1';
  }

  protected formatCycle(cycle: readonly string[]): string {
    return `${cycle.join(' → ')} → ${cycle[0] ?? ''}`;
  }
}
