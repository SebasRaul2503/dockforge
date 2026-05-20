import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ComposeStateService } from '@services/compose-state.service';
import { DependencyMapComponent } from '@features/dependency/dependency-map.component';
import { ServiceConfigCardComponent } from '@features/service-config/service-config-card.component';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { YamlPreviewComponent } from '@shared/components/yaml-preview/yaml-preview.component';

@Component({
  selector: 'app-builder-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SidebarComponent,
    YamlPreviewComponent,
    ServiceConfigCardComponent,
    DependencyMapComponent,
  ],
  templateUrl: './builder.page.html',
})
export class BuilderPage {
  private readonly state = inject(ComposeStateService);

  readonly stack = this.state.state;
  readonly services = this.state.services;
  readonly serviceCount = this.state.serviceCount;
  readonly isEmpty = this.state.isEmpty;

  resetWorkspace(): void {
    this.state.reset();
  }
}
