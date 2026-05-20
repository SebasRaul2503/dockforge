import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { SERVICE_CATALOG } from '@core/catalog/service-catalog';
import { ComposeStateService } from '@services/compose-state.service';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { ServiceIconComponent } from '@shared/components/service-icon/service-icon.component';
import { YamlPreviewComponent } from '@shared/components/yaml-preview/yaml-preview.component';

interface ServiceRow {
  readonly id: string;
  readonly name: string;
  readonly image: string;
  readonly accentColor: string;
  readonly displayName: string;
  readonly portCount: number;
  readonly envCount: number;
  readonly volumeCount: number;
}

@Component({
  selector: 'app-builder-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SidebarComponent, YamlPreviewComponent, ServiceIconComponent],
  templateUrl: './builder.page.html',
})
export class BuilderPage {
  private readonly state = inject(ComposeStateService);

  readonly stack = this.state.state;
  readonly serviceCount = this.state.serviceCount;
  readonly isEmpty = this.state.isEmpty;

  readonly rows = computed<readonly ServiceRow[]>(() =>
    this.state.services().map((service) => {
      const catalog = SERVICE_CATALOG.find((entry) => entry.id === service.catalogId);
      return {
        id: service.id,
        name: service.name,
        image: service.image,
        accentColor: catalog?.accentColor ?? '#6366f1',
        displayName: catalog?.displayName ?? service.name,
        portCount: service.ports.length,
        envCount: service.environment.length,
        volumeCount: service.volumes.length,
      };
    }),
  );

  removeService(serviceId: string): void {
    this.state.removeService(serviceId);
  }

  resetWorkspace(): void {
    this.state.reset();
  }
}
