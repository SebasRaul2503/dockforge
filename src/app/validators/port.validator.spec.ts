import { findDuplicateHostPorts, validatePort, validatePortMapping } from './port.validator';

describe('validatePort', () => {
  it('accepts integer ports in the valid range', () => {
    expect(validatePort(1).valid).toBeTrue();
    expect(validatePort(8080).valid).toBeTrue();
    expect(validatePort(65535).valid).toBeTrue();
  });

  it('rejects out-of-range ports', () => {
    expect(validatePort(0).valid).toBeFalse();
    expect(validatePort(65536).valid).toBeFalse();
  });

  it('rejects non-integer values', () => {
    expect(validatePort(80.5).valid).toBeFalse();
    expect(validatePort(Number.NaN).valid).toBeFalse();
  });
});

describe('validatePortMapping', () => {
  it('accepts a well-formed mapping', () => {
    expect(
      validatePortMapping({ id: '1', hostPort: 8080, containerPort: 80, protocol: 'tcp' }).valid,
    ).toBeTrue();
  });

  it('rejects an unknown protocol', () => {
    expect(
      validatePortMapping({
        id: '1',
        hostPort: 8080,
        containerPort: 80,
        protocol: 'sctp' as 'tcp',
      }).valid,
    ).toBeFalse();
  });
});

describe('findDuplicateHostPorts', () => {
  it('returns an empty list when host ports are unique', () => {
    expect(
      findDuplicateHostPorts([
        { id: '1', hostPort: 80, containerPort: 80, protocol: 'tcp' },
        { id: '2', hostPort: 81, containerPort: 81, protocol: 'tcp' },
      ]),
    ).toEqual([]);
  });

  it('reports each duplicated host port once per protocol bucket', () => {
    expect(
      findDuplicateHostPorts([
        { id: '1', hostPort: 80, containerPort: 80, protocol: 'tcp' },
        { id: '2', hostPort: 80, containerPort: 8080, protocol: 'tcp' },
      ]),
    ).toEqual([80]);
  });

  it('does not flag same host port across different protocols', () => {
    expect(
      findDuplicateHostPorts([
        { id: '1', hostPort: 53, containerPort: 53, protocol: 'tcp' },
        { id: '2', hostPort: 53, containerPort: 53, protocol: 'udp' },
      ]),
    ).toEqual([]);
  });
});
