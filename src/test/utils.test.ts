/// <reference types="vitest" />
import 'vitest';

// Test tanpa import eksplisit - hanya menggunakan globals
describe('Simple Utils Test', () => {
  it('1 + 1 should equal 2', () => {
    expect(1 + 1).toBe(2);
  });

  it('should work in src/test folder', () => {
    const value = 'test';
    expect(value).toBe('test');
  });
});
