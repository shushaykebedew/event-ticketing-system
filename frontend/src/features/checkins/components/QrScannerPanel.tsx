import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, QrCode, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
interface QrScannerPanelProps { isVerifying: boolean; onDetectedTicketCode: (ticketCode: string) => void; resetSignal: number; }

export function QrScannerPanel({ isVerifying, onDetectedTicketCode, resetSignal }: QrScannerPanelProps) {
  const rawId = useId();
  const scannerElementId = \`qr-reader-\${rawId.replace(/:/g, '')}\`;
  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isVerifyingRef = useRef(isVerifying);
  const lastScannedCodeRef = useRef<string | null>(null);
  const onDetectedRef = useRef(onDetectedTicketCode);

  useEffect(() => { isVerifyingRef.current = isVerifying; }, [isVerifying]);
  useEffect(() => { onDetectedRef.current = onDetectedTicketCode; }, [onDetectedTicketCode]);
  useEffect(() => { lastScannedCodeRef.current = null; }, [resetSignal]);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (scanner) {
      try { await scanner.stop(); } catch { /* Scanner may already be stopped. */ }
      try { scanner.clear(); } catch { /* Ignore cleanup errors after unmount. */ }
    }
    setIsScanning(false);
    setIsStarting(false);
  }, []);

  useEffect(() => () => { void stopScanner(); }, [stopScanner]);

  async function startScanner() {
    setCameraError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera scanning is not supported in this browser. Use manual ticket entry below.');
      return;
    }
    setIsStarting(true);
    try {
      const scanner = new Html5Qrcode(scannerElementId);
      scannerRef.current = scanner;
      await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 220, height: 220 } }, (decodedText) => {
        const candidate = decodedText.trim();
        if (isVerifyingRef.current || !UUID_REGEX.test(candidate) || lastScannedCodeRef.current === candidate) return;
        lastScannedCodeRef.current = candidate;
        onDetectedRef.current(candidate);
      }, () => { /* Ignore per-frame decode misses. */ });
      setIsScanning(true);
    } catch (error) {
      await stopScanner();
      const message = error instanceof Error ? error.message.toLowerCase() : '';
      if (message.includes('permission') || message.includes('denied')) setCameraError('Camera permission was denied. Enable camera access or use manual ticket entry below.');
      else if (message.includes('notfound') || message.includes('no camera') || message.includes('requested device not found')) setCameraError('No camera device was found. Use manual ticket entry below.');
      else setCameraError('Unable to start camera scanner. Use manual ticket entry below.');
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#3a345e] bg-[radial-gradient(ellipse_at_90%_0%,rgba(117,87,255,.28),transparent_36%),linear-gradient(145deg,#211d3b,#17152b)] p-5 text-white shadow-[0_16px_42px_rgba(25,21,55,.16)] sm:p-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-white/10 bg-white/10 text-[#c7baff]"><QrCode className="h-5 w-5" aria-hidden="true" /></span>
          <div><h2 className="font-display text-lg font-extrabold tracking-tight text-white">Live QR scanner</h2><p className="mt-1 text-xs text-white/55">{isScanning ? 'Camera active · Align the ticket code inside the frame' : 'Start the camera when you are ready to verify admission'}</p></div>
        </div>
        {isScanning ? <Button variant="outline" size="md" onClick={() => void stopScanner()} leftIcon={<CameraOff className="h-4 w-4" aria-hidden="true" />} className="border-white/20 bg-white/10 text-white hover:bg-white/15">Stop camera</Button> : <Button variant="primary" size="md" isLoading={isStarting} onClick={() => void startScanner()} leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}>Start camera</Button>}
      </div>

      {cameraError ? <div className="mt-4"><Toast variant="warning" message={cameraError} /></div> : null}
      <div className={\`mt-5 overflow-hidden rounded-[20px] border border-dashed border-white/20 bg-[#100e20] \${isScanning ? 'min-h-[280px] p-3' : 'px-4 py-12'}\`}>
        <div id={scannerElementId} className={isScanning ? 'mx-auto w-full max-w-sm overflow-hidden rounded-xl' : 'hidden'} />
        {!isScanning ? <div className="flex flex-col items-center justify-center gap-3 text-center text-white/55"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/5 text-[#b8a7ff]"><QrCode className="h-7 w-7" aria-hidden="true" /></span><p className="max-w-xs text-xs leading-6">Your camera preview will appear here. You can also enter a ticket UUID manually.</p></div> : null}
      </div>
      <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-white/40"><ShieldCheck className="h-3.5 w-3.5 text-[#9ce4c8]" aria-hidden="true" />Every scan is verified by the server before admission is confirmed.</div>
    </section>
  );
}
