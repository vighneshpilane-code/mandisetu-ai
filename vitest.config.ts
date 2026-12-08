import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: [
      'tests/unit/**/*.test.ts',
      'tests/integration/**/*.test.ts',
      'tests/ai-eval/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: [
        'src/lib/domain/**/*.ts',
        'src/lib/data/**/*.ts',
        'src/lib/ai/**/*.ts',
        'src/lib/auth/otp-helpers.ts',
        'src/lib/auth/sms-otp.ts',
        'src/lib/security/sanitize.ts',
        'src/lib/i18n/index.ts',
      ],
      exclude: ['src/lib/ai/client.ts'],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 85,
        statements: 90,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
