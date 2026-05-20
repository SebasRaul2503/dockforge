export type VolumeMode = 'rw' | 'ro';

export interface VolumeMapping {
  readonly id: string;
  hostPath: string;
  containerPath: string;
  mode: VolumeMode;
}
