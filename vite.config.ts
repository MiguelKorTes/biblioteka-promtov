/// <reference types="vitest/config" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Локальное приложение: собирается в статические файлы, работает без сервера и сети.
// singlefile инлайнит скрипт и стили в index.html. Это не оптимизация размера, а
// условие офлайн-запуска: по file:// origin=null, и внешний ES-модуль браузер
// блокирует по CORS (страница остаётся пустой). Inline-модуль исполняется.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
  // jsdom даёт тестам DOM и localStorage; setup подключает матчеры jest-dom и чистит DOM
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
});
