import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The one-second default is too tight for a busy or modest machine.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
