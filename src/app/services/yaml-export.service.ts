import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class YamlExportService {
  async copyToClipboard(content: string): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      return this.legacyCopy(content);
    }
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      return this.legacyCopy(content);
    }
  }

  download(content: string, filename = 'docker-compose.yaml'): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      return;
    }
    const blob = new Blob([content], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  private legacyCopy(content: string): boolean {
    if (typeof document === 'undefined') {
      return false;
    }
    const textarea = document.createElement('textarea');
    textarea.value = content;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let succeeded = false;
    try {
      succeeded = document.execCommand('copy');
    } catch {
      succeeded = false;
    }
    document.body.removeChild(textarea);
    return succeeded;
  }
}
