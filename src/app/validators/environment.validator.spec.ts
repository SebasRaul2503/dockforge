import {
  findDuplicateEnvironmentKeys,
  validateEnvironmentVariable,
} from './environment.validator';

describe('validateEnvironmentVariable', () => {
  it('accepts valid keys with empty values', () => {
    expect(validateEnvironmentVariable({ id: '1', key: 'NODE_ENV', value: '' }).valid).toBeTrue();
  });

  it('rejects keys starting with a digit', () => {
    expect(validateEnvironmentVariable({ id: '1', key: '1FOO', value: 'x' }).valid).toBeFalse();
  });

  it('rejects keys containing hyphens', () => {
    expect(validateEnvironmentVariable({ id: '1', key: 'API-KEY', value: 'x' }).valid).toBeFalse();
  });

  it('rejects empty keys', () => {
    expect(validateEnvironmentVariable({ id: '1', key: '', value: 'x' }).valid).toBeFalse();
  });
});

describe('findDuplicateEnvironmentKeys', () => {
  it('returns duplicates without listing empty keys', () => {
    expect(
      findDuplicateEnvironmentKeys([
        { id: '1', key: 'NODE_ENV', value: 'dev' },
        { id: '2', key: 'NODE_ENV', value: 'prod' },
        { id: '3', key: '', value: '' },
        { id: '4', key: '', value: '' },
      ]),
    ).toEqual(['NODE_ENV']);
  });
});
