import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class WorkspaceUiService {
  private readonly templatesOpenState = signal(false);
  private readonly importOpenState = signal(false);

  readonly templatesOpen = this.templatesOpenState.asReadonly();
  readonly importOpen = this.importOpenState.asReadonly();

  openTemplates(): void {
    this.templatesOpenState.set(true);
  }

  closeTemplates(): void {
    this.templatesOpenState.set(false);
  }

  openImport(): void {
    this.importOpenState.set(true);
  }

  closeImport(): void {
    this.importOpenState.set(false);
  }
}
