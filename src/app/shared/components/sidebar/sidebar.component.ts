import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SERVICE_CATALOG } from '@core/catalog/service-catalog';
import type { ServiceCatalogEntry } from '@models/service-catalog.model';

import { ComposeStateService } from '@services/compose-state.service';
import { ServiceIconComponent } from '../service-icon/service-icon.component';

interface CatalogGroup {
  readonly label: string;
  readonly entries: readonly ServiceCatalogEntry[];
}

const CATEGORY_LABELS: Record<ServiceCatalogEntry['category'], string> = {
  runtime: 'Runtimes',
  framework: 'Frameworks',
  database: 'Databases',
  cache: 'Caches',
  proxy: 'Proxies',
};

const GROUP_ORDER: readonly ServiceCatalogEntry['category'][] = [
  'runtime',
  'framework',
  'database',
  'cache',
  'proxy',
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ServiceIconComponent],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  private readonly state = inject(ComposeStateService);

  readonly searchTerm = signal('');

  readonly groups = computed<readonly CatalogGroup[]>(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const filtered = SERVICE_CATALOG.filter((entry) => {
      if (term.length === 0) {
        return true;
      }
      return (
        entry.displayName.toLowerCase().includes(term) ||
        entry.name.toLowerCase().includes(term) ||
        entry.description.toLowerCase().includes(term)
      );
    });

    return GROUP_ORDER.map<CatalogGroup>((category) => ({
      label: CATEGORY_LABELS[category],
      entries: filtered.filter((entry) => entry.category === category),
    })).filter((group) => group.entries.length > 0);
  });

  readonly hasResults = computed(() => this.groups().length > 0);

  protected addService(entry: ServiceCatalogEntry): void {
    this.state.addServiceFromCatalog(entry);
  }

  protected isAdded(entry: ServiceCatalogEntry): boolean {
    return this.state.hasCatalogService(entry.id);
  }

  protected isSingleInstance(entry: ServiceCatalogEntry): boolean {
    return entry.category === 'database' || entry.category === 'cache' || entry.category === 'proxy';
  }

  protected onSearchInput(value: string): void {
    this.searchTerm.set(value);
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
  }
}
