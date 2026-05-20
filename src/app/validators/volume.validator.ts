import type { VolumeMapping } from '@models/volume-mapping.model';

import { fail, ok, type ValidationResult } from './validation-result';

export function validateVolumeMapping(volume: VolumeMapping): ValidationResult {
  if (typeof volume.hostPath !== 'string' || volume.hostPath.trim().length === 0) {
    return fail('Host path (or named volume) is required.');
  }
  if (typeof volume.containerPath !== 'string' || volume.containerPath.trim().length === 0) {
    return fail('Container path is required.');
  }
  if (!volume.containerPath.startsWith('/')) {
    return fail('Container path must be absolute (start with "/").');
  }
  if (volume.mode !== 'rw' && volume.mode !== 'ro') {
    return fail('Volume mode must be rw or ro.');
  }
  return ok;
}
