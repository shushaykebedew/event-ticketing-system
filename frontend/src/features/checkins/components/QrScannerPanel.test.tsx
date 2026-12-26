import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QrScannerPanel } from './QrScannerPanel';

const camera = vi.hoisted(() => ({ read: (() => {}) as (text: string) => void }));

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    start(
      _camera: unknown,
      _config: unknown,
      onRead: (text: string) => void,
    ) {
      camera.read = onRead;
      return Promise.resolve();
    }
    stop() {
      return Promise.resolve();
    }
    clear() {}
  },
}));

async function startCamera() {
  vi.useFakeTimers();
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn() } });
  render(
    <QrScannerPanel
      isVerifying={false}
      disabled={false}
      onDetectedTicketCode={() => {}}
      resetSignal={0}
    />,
  );
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: 'Start Camera Scan' }),
    );
  });
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('QrScannerPanel camera feedback', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('offers help when nothing can be read, until something is', async () => {
    await startCamera();

    wait(29_000);
    expect(screen.queryByText(/read a code/)).toBeNull();
    wait(1_000);
    expect(screen.getByText(/read a code/)).toBeTruthy();

    act(() => camera.read('https://example.com'));
    expect(screen.queryByText(/read a code/)).toBeNull();
    expect(screen.getByText(/not a ticket/)).toBeTruthy();
  });
});
