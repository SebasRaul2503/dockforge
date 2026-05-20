import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { ComposeStateService } from '@services/compose-state.service';
import { YamlExportService } from '@services/yaml-export.service';
import { generateComposeYaml } from '@utils/compose-yaml.generator';
import { highlightYaml } from '@utils/yaml-highlight.util';

@Component({
  selector: 'app-yaml-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './yaml-preview.component.html',
})
export class YamlPreviewComponent {
  private readonly state = inject(ComposeStateService);
  private readonly exporter = inject(YamlExportService);

  readonly yaml = computed(() => generateComposeYaml(this.state.state()));
  readonly highlightedYaml = computed(() => highlightYaml(this.yaml()));
  readonly isEmpty = this.state.isEmpty;

  readonly copyStatus = signal<'idle' | 'copied' | 'error'>('idle');

  async copy(): Promise<void> {
    const ok = await this.exporter.copyToClipboard(this.yaml());
    this.copyStatus.set(ok ? 'copied' : 'error');
    setTimeout(() => this.copyStatus.set('idle'), 1500);
  }

  download(): void {
    const name = this.state.state().name || 'docker-compose';
    this.exporter.download(this.yaml(), `${name}.yaml`);
  }
}
