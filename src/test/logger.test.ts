/// <reference types="vitest" />
import 'vitest';
import { logger } from '../utils/logger';

describe('Logger Test', () => {
  it('should have logger instance', () => {
    expect(logger).toBeDefined();
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.info).toBe('function');
  });

  it('should log and retrieve logs', () => {
    logger.info('Test message');
    const logs = logger.getLogs();
    expect(logs.length).toBeGreaterThan(0);
  });
});
