import { validateVolumeMapping } from './volume.validator';

describe('validateVolumeMapping', () => {
  it('accepts an absolute container path with rw mode', () => {
    expect(
      validateVolumeMapping({
        id: '1',
        hostPath: './data',
        containerPath: '/data',
        mode: 'rw',
      }).valid,
    ).toBeTrue();
  });

  it('requires the container path to be absolute', () => {
    expect(
      validateVolumeMapping({ id: '1', hostPath: 'data', containerPath: 'data', mode: 'rw' })
        .valid,
    ).toBeFalse();
  });

  it('rejects empty host paths', () => {
    expect(
      validateVolumeMapping({ id: '1', hostPath: '', containerPath: '/data', mode: 'rw' }).valid,
    ).toBeFalse();
  });

  it('rejects unsupported modes', () => {
    expect(
      validateVolumeMapping({
        id: '1',
        hostPath: 'vol',
        containerPath: '/data',
        mode: 'rwx' as 'rw',
      }).valid,
    ).toBeFalse();
  });
});
