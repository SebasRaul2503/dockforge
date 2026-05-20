import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';

import { ComposeStateService } from '@services/compose-state.service';
import { WorkspaceUiService } from '@services/workspace-ui.service';
import { parseComposeYaml } from '@utils/compose-yaml.parser';

interface ParseFeedback {
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly serviceCount: number;
}

@Component({
  selector: 'app-import-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './import-dialog.component.html',
})
export class ImportDialogComponent {
  private readonly ui = inject(WorkspaceUiService);
  private readonly state = inject(ComposeStateService);

  readonly open = this.ui.importOpen;

  protected readonly source = signal('');
  protected readonly feedback = signal<ParseFeedback | null>(null);
  protected readonly fileName = signal<string | null>(null);
  protected readonly isDragging = signal(false);

  protected close(): void {
    this.ui.closeImport();
    this.reset();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close();
    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  protected onSourceChange(value: string): void {
    this.source.set(value);
    if (this.feedback() !== null) {
      this.feedback.set(null);
    }
  }

  protected onTextareaInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.onSourceChange(target.value);
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      await this.loadFile(file);
    }
    input.value = '';
  }

  protected async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.loadFile(file);
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  protected onDragLeave(): void {
    this.isDragging.set(false);
  }

  protected parse(): void {
    const result = parseComposeYaml(this.source());
    this.feedback.set({
      errors: result.errors,
      warnings: result.warnings,
      serviceCount: result.stack?.services.length ?? 0,
    });
  }

  protected applyImport(): void {
    const result = parseComposeYaml(this.source());
    this.feedback.set({
      errors: result.errors,
      warnings: result.warnings,
      serviceCount: result.stack?.services.length ?? 0,
    });
    if (result.stack) {
      this.state.loadStack(result.stack);
      this.close();
    }
  }

  protected canApply(): boolean {
    return this.source().trim().length > 0;
  }

  private async loadFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      this.source.set(text);
      this.fileName.set(file.name);
      this.feedback.set(null);
    } catch {
      this.feedback.set({
        errors: ['Could not read the selected file.'],
        warnings: [],
        serviceCount: 0,
      });
    }
  }

  private reset(): void {
    this.source.set('');
    this.feedback.set(null);
    this.fileName.set(null);
    this.isDragging.set(false);
  }
}
