/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

const rootDir = fs.realpathSync.native(__dirname);
if (process.cwd() !== rootDir) {
  process.chdir(rootDir);
}

export default defineConfig({
  root: rootDir,
  plugins: [react(), tailwindcss()],
  test: {
    // Environment & Setup
    environment: 'jsdom',
    globals: true,
    setupFiles: [path.resolve(rootDir, './src/test/setup.ts')],
    
    // Test File Patterns
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    exclude: ['node_modules', 'dist', 'src-tauri', '.git', '.cache'],
    
    // Performance
    css: false,
    pool: 'threads',
    poolOptions: {
      threads: {
        minThreads: 2,
        maxThreads: 4,
      },
    },
    
    // Coverage Configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'clover'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'src/test/',
        'src/__mocks__/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mocks.ts',
        '**/*.test.{ts,tsx}',
        '**/*.spec.{ts,tsx}',
        '**/types/**',
        '**/constants.ts',
        'vite.config.ts',
        'vitest.config.ts',
      ],
      // Coverage thresholds - target minimal
      thresholds: {
        global: {
          lines: 5,
          functions: 5,
          branches: 5,
          statements: 5,
        },
      },
    },
    
    // Test Output
    reporters: ['default'],
    outputFile: {
      junit: './test-results/junit.xml',
      json: './test-results/json/results.json',
    },
    
    // Test Behavior
    passWithNoTests: true,
    testTimeout: 10000, // 10 seconds
    hookTimeout: 10000, // 10 seconds
    
    // Mock Configuration
    mockReset: true,
    clearMocks: true,
    
    // Server Configuration (for tests that need it)
    server: {
      deps: {
        inline: [
          // Add packages that need to be transformed here
          // Example: 'some-esm-only-package'
        ],
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
});
