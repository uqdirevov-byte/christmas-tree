import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { loadEnv, defineConfig } from 'vite';
import { normalizeAccessKey } from './src/access/key.js';

function createAccessConfig(key) {
  const normalized = normalizeAccessKey(key);
  if (!normalized) return null;
  const salt = randomBytes(16);
  const iterations = 210_000;
  return {
    salt: salt.toString('base64'),
    iterations,
    digest: pbkdf2Sync(normalized, salt, iterations, 32, 'sha256').toString('base64'),
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  define: {
    __HOME_ACCESS__: JSON.stringify(createAccessConfig(loadEnv(mode, process.cwd(), '').HOME_ACCESS_KEY)),
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          mediapipe: ['@mediapipe/tasks-vision'],
        },
      },
    },
  },
}));
