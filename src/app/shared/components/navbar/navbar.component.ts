import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { ComposeStateService } from '@services/compose-state.service';
import { WorkspaceUiService } from '@services/workspace-ui.service';
import { YamlExportService } from '@services/yaml-export.service';
import { generateComposeYaml } from '@utils/compose-yaml.generator';

@Component({
  selector: 'app-navbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  private readonly ui = inject(WorkspaceUiService);
  private readonly state = inject(ComposeStateService);
  private readonly exporter = inject(YamlExportService);

  protected readonly appName = 'DockForge';
  protected readonly version = '0.1.0';
  protected readonly serviceCount = this.state.serviceCount;
  protected readonly isEmpty = this.state.isEmpty;
  protected readonly exportDisabled = computed(() => this.isEmpty());

  openTemplates(): void {
    this.ui.openTemplates();
  }

  openImport(): void {
    this.ui.openImport();
  }

  exportYaml(): void {
    const stack = this.state.state();
    if (stack.services.length === 0) {
      return;
    }
    const yaml = generateComposeYaml(stack);
    this.exporter.download(yaml, `${stack.name || 'docker-compose'}.yaml`);
  }
}
