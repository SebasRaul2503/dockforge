import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { YamlPreviewComponent } from '@shared/components/yaml-preview/yaml-preview.component';

@Component({
  selector: 'app-builder-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SidebarComponent, YamlPreviewComponent],
  templateUrl: './builder.page.html',
})
export class BuilderPage {}
