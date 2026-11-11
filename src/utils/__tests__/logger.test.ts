/// <reference types="vitest" />
import 'vitest';
import { logger } from '../logger';

describe('Logger', () => {
  beforeEach(() => {
    logger.clearLogs();
  });

  describe('error', () => {
    it('should log error message', () => {
      const error = new Error('Test error');
      logger.error('Something went wrong', error);
      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].level).toBe('error');
    });

    it('should log error with context', () => {
      logger.error('API failed', new Error('Network error'), { endpoint: '/api/test' });
      const logs = logger.getLogs();
      expect(logs[0].context).toEqual({ endpoint: '/api/test' });
    });
  });

  describe('warn', () => {
    it('should log warning message', () => {
      logger.warn('This is a warning');
      const logs = logger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].level).toBe('warn');
    });
  });

  describe('info', () => {
    it('should log info message', () => {
      logger.info('Application started');
      const logs = logger.getLogs();
      expect(logs[0].level).toBe('info');
    });
  });

  describe('debug', () => {
    it('should log debug message', () => {
      logger.debug('Debug information');
      const logs = logger.getLogs();
      expect(logs[0].level).toBe('debug');
    });
  });

  describe('getLogs', () => {
    it('should return array of log entries', () => {
      logger.info('Test 1');
      logger.warn('Test 2');
      logger.error('Test 3', new Error('Error'));
      const logs = logger.getLogs();
      expect(logs).toHaveLength(3);
    });
  });

  describe('clearLogs', () => {
    it('should clear all logs', () => {
      logger.info('Test 1');
      logger.clearLogs();
      expect(logger.getLogs()).toHaveLength(0);
    });
  });
});
