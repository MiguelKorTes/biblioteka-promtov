// Подключает матчеры jest-dom (toBeInTheDocument, toHaveValue…) к expect vitest
// и чистит DOM между тестами. Указан в vite.config.ts → test.setupFiles.
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});
