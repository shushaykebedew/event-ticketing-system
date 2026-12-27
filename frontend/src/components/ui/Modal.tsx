import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

interface ModalProps {
  /** Omit when the parent mounts the modal only while it is open. */
  isOpen?: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  mobileDrawer?: boolean;
  onCloseAutoFocus?: ComponentProps<typeof Dialog.Content>['onCloseAutoFocus'];
}

export function Modal({ isOpen = true, onClose, title, description, children, className, mobileDrawer = false, onCloseAutoFocus }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay data-slot="dialog-overlay" className="fixed inset-0 z-50 bg-navy/50" />
        <Dialog.Content ref={contentRef} tabIndex={-1} data-slot="dialog-content" data-mobile-drawer={mobileDrawer || undefined} onOpenAutoFocus={mobileDrawer ? (event) => {
          event.preventDefault();
          if (window.matchMedia('(max-width: 767px)').matches) contentRef.current?.focus();
          else (contentRef.current?.querySelector<HTMLElement>('input:not([disabled])') ?? contentRef.current)?.focus();
        } : undefined} {...(!description ? { 'aria-describedby': undefined } : {})} onCloseAutoFocus={onCloseAutoFocus} className={cn("fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl sm:rounded-3xl border border-outline-variant bg-surface-card p-5 sm:p-6 shadow-2xl outline-none", className, mobileDrawer && "max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:w-full max-md:max-w-none max-md:max-h-[88dvh] max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-t-3xl max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0 max-md:px-5 max-md:pt-3.5 max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]")}>
          {mobileDrawer && <div aria-hidden="true" className="mx-auto mb-3.5 h-1.5 w-11 rounded-full bg-outline-variant/80 md:hidden" />}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <Dialog.Title className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-xs sm:text-sm text-ink-muted">{description}</Dialog.Description>}
            </div>
            <Dialog.Close asChild>
              <Button size="icon" variant="ghost" aria-label="Close dialog" className="size-8 shrink-0"><X className="size-4" aria-hidden="true" /></Button>
            </Dialog.Close>
          </div>
          <div className="mt-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
