import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, QrCode } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface QrScannerPanelProps {
  isVerifying: boolean;
  disabled: boolean;
  onDetectedTicketCode: (ticketCode: string) => void;
  resetSignal: number;
}

export function QrScannerPanel({
  isVerifying,
  disabled,
  onDetectedTicketCode,
  resetSignal,
}: QrScannerPanelProps) {
  const rawId = useId();
  const scannerElementId = `qr-reader-${rawId.replace(/:/g, '')}`;

  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isVerifyingRef = useRef(isVerifying);
  const lastScannedCodeRef = useRef<string | null>(null);
  const onDetectedRef = useRef(onDetectedTicketCode);

  useEffect(() => {
    isVerifyingRef.current = isVerifying;
  }, [isVerifying]);

  useEffect(() => {
    onDetectedRef.current = onDetectedTicketCode;
  }, [onDetectedTicketCode]);

  useEffect(() => {
    lastScannedCodeRef.current = null;
  }, [resetSignal]);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (scanner) {
      try {
        await scanner.stop();
      } catch {
        // Ignore stop errors if scanner was already stopped.
      }
      try {
        scanner.clear();
      } catch {
        // Ignore DOM clear errors on unmount.
      }
    }
    setIsScanning(false);
    setIsStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, [stopScanner]);

  async function startScanner() {
    setCameraError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        'Camera scanning is not supported in this browser. Use manual ticket entry below.',
      );
      return;
    }

    setIsStarting(true);

    try {
      const scanner = new Html5Qrcode(scannerElementId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          // Sized from the video so it also fits small phone viewfinders.
          qrbox: (width, height) => {
            const side = Math.max(50, Math.floor(Math.min(width, height) * 0.7));
            return { width: side, height: side };
          },
        },
        (decodedText) => {
          const candidate = decodedText.trim();
          if (
            isVerifyingRef.current ||
            !UUID_REGEX.test(candidate) ||
            lastScannedCodeRef.current === candidate
          ) {
            return;
          }

          lastScannedCodeRef.current = candidate;
          onDetectedRef.current(candidate);
        },
        () => {
          // Ignore per-frame decode misses while scanning.
        },
      );

      setIsScanning(true);
    } catch (error) {
      await stopScanner();
      const message =
        error instanceof Error ? error.message.toLowerCase() : '';
      if (message.includes('permission') || message.includes('denied')) {
        setCameraError(
          'Camera permission was denied. Enable camera access or use manual ticket entry below.',
        );
      } else if (
        message.includes('notfound') ||
        message.includes('no camera') ||
        message.includes('requested device not found')
      ) {
        setCameraError(
          'No camera device was found. Use manual ticket entry below.',
        );
      } else {
        setCameraError(
          'Unable to start camera scanner. Use manual ticket entry below.',
        );
      }
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <section className="rounded-xl bg-navy text-white border border-navy-soft p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">
              Camera QR Scanner
            </h2>
            <p className="text-xs text-slate-300">
              {isScanning
                ? 'Camera active · Align attendee QR code inside the frame'
                : 'Start camera only when ready to scan attendee passes'}
            </p>
          </div>
        </div>

        {isScanning ? (
          <Button
            variant="outline"
            size="md"
            onClick={() => void stopScanner()}
            leftIcon={<CameraOff className="w-4 h-4" aria-hidden="true" />}
            className="bg-navy-soft text-white border-slate-600 hover:bg-slate-700"
          >
            Stop Camera
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            isLoading={isStarting}
            disabled={disabled}
            onClick={() => void startScanner()}
            leftIcon={<Camera className="w-4 h-4" aria-hidden="true" />}
          >
            Start Camera Scan
          </Button>
        )}
      </div>

      {cameraError ? <Toast variant="warning" message={cameraError} /> : null}

      <div
        className={`rounded-lg border border-dashed border-slate-600 bg-[#090E1A] overflow-hidden ${
          isScanning ? 'min-h-[260px]' : 'py-10 px-4'
        }`}
      >
        {/* Must stay laid out: the library sizes the video from its width. */}
        <div id={scannerElementId} className="w-full max-w-sm mx-auto" />
        {!isScanning ? (
          <div className="flex flex-col items-center justify-center text-center gap-2 text-slate-300">
            <QrCode className="w-8 h-8 text-slate-400" aria-hidden="true" />
            <p className="text-xs max-w-xs">
              Camera is off. Click &ldquo;Start Camera Scan&rdquo; or enter a
              ticket UUID manually below.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
