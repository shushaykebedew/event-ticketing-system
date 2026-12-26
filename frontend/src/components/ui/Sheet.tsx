import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useRef, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactElement;
  title: string;
  closeLabel?: string;
  header?: ReactNode;
  children: ReactNode;
  desktopBreakpoint?: number;
  onCloseAutoFocus?: ComponentProps<typeof Dialog.Content>['onCloseAutoFocus'];
  className?: string;
}

export function Sheet({ open, onOpenChange, trigger, title, closeLabel = 'Close menu', header, children, desktopBreakpoint, onCloseAutoFocus, className }: SheetProps) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || desktopBreakpoint === undefined) return;
    const media = window.matchMedia(`(min-width: ${desktopBreakpoint}px)`);
    const closeOnDesktop = () => { if (media.matches) onOpenChange(false); };
    closeOnDesktop();
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, [open, desktopBreakpoint, onOpenChange]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay data-slot="sheet-overlay" className="fixed inset-0 z-40 bg-navy/45" />
        <Dialog.Content
          ref={panel}
          data-slot="sheet-content"
          aria-describedby={undefined}
          tabIndex={-1}
          onOpenAutoFocus={(event) => { event.preventDefault(); panel.current?.focus(); }}
          onCloseAutoFocus={onCloseAutoFocus}
          className={cn('fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(88vw,360px)] flex-col bg-surface-card shadow-xl outline-none', className)}
        >
          <div className="flex shrink-0 items-center justify-between gap-4 px-5 py-4">
            <Dialog.Title className={header ? 'sr-only' : 'text-lg font-semibold text-ink'}>{title}</Dialog.Title>
            {header}
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label={closeLabel} className="ml-auto size-11"><X className="size-5" aria-hidden="true" /></Button>
            </Dialog.Close>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
