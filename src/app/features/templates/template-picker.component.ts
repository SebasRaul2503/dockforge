import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';

import { STACK_TEMPLATES } from '@core/templates/stack-templates';
import type { StackTemplate } from '@models/stack-template.model';
import { ComposeStateService } from '@services/compose-state.service';
import { WorkspaceUiService } from '@services/workspace-ui.service';

@Component({
  selector: 'app-template-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './template-picker.component.html',
})
export class TemplatePickerComponent {
  private readonly ui = inject(WorkspaceUiService);
  private readonly state = inject(ComposeStateService);

  readonly open = this.ui.templatesOpen;
  readonly templates = STACK_TEMPLATES;

  protected close(): void {
    this.ui.closeTemplates();
  }

  protected applyTemplate(template: StackTemplate): void {
    this.state.loadStack(template.create());
    this.ui.closeTemplates();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close();
    }
  }
}
