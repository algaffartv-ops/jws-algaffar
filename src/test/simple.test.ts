/// <reference types="vitest" />
import 'vitest';

describe('Simple Test Suite', () => {
  it('1 + 1 should equal 2', () => {
    expect(1 + 1).toBe(2);
  });

  it('hello should equal hello', () => {
    expect('hello').toBe('hello');
  });

  it('should work with objects', () => {
    const obj = { name: 'test', value: 42 };
    expect(obj).toEqual({ name: 'test', value: 42 });
  });

  it('should work with arrays', () => {
    const arr = [1, 2, 3];
    expect(arr).toContain(2);
    expect(arr).toHaveLength(3);
  });

  describe('Nested describe', () => {
    it('should work in nested describe', () => {
      expect(true).toBe(true);
    });
  });
});
