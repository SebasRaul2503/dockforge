import { isUniqueServiceName, validateServiceName } from './service-name.validator';

describe('validateServiceName', () => {
  it('accepts lowercase names with allowed characters', () => {
    expect(validateServiceName('api').valid).toBeTrue();
    expect(validateServiceName('web-frontend').valid).toBeTrue();
    expect(validateServiceName('db.primary_01').valid).toBeTrue();
  });

  it('rejects empty or whitespace names', () => {
    expect(validateServiceName('').valid).toBeFalse();
    expect(validateServiceName('   ').valid).toBeFalse();
  });

  it('rejects names that start with an invalid character', () => {
    expect(validateServiceName('-api').valid).toBeFalse();
    expect(validateServiceName('.db').valid).toBeFalse();
    expect(validateServiceName('_cache').valid).toBeFalse();
  });

  it('rejects uppercase characters and spaces', () => {
    expect(validateServiceName('API').valid).toBeFalse();
    expect(validateServiceName('my service').valid).toBeFalse();
  });

  it('rejects names longer than 63 characters', () => {
    expect(validateServiceName('a'.repeat(64)).valid).toBeFalse();
    expect(validateServiceName('a'.repeat(63)).valid).toBeTrue();
  });
});

describe('isUniqueServiceName', () => {
  it('treats a single occurrence as unique', () => {
    expect(isUniqueServiceName('api', ['api', 'web']).valid).toBeTrue();
  });

  it('flags a name used by multiple services', () => {
    expect(isUniqueServiceName('api', ['api', 'api', 'web']).valid).toBeFalse();
  });
});
