import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-yaml-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './yaml-preview.component.html',
})
export class YamlPreviewComponent {}
