import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

interface ModalProps { isOpen: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; }

export function Modal({ isOpen, onClose, title, description, children }: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) { if (event.key === 'Escape') onClose(); }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-[#17152b]/55 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-md rounded-[24px] border border-outline-variant bg-white p-6 shadow-[0_24px_80px_rgba(15,12,38,.24)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div><h2 id="modal-title" className="font-display text-xl font-extrabold tracking-tight text-ink">{title}</h2>{description ? <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p> : null}</div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-low text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
