import { useState } from 'react';

import { getErrorMessage } from '../../lib/api/errors';
import { Button } from './Button';
import { Modal } from './Modal';
import type { Feedback } from './Toast';

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  successMessage: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
  onResult: (feedback: Feedback) => void;
}

/** Runs an action after confirmation, then closes and reports the outcome. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  successMessage,
  onConfirm,
  onClose,
  onResult,
}: ConfirmDialogProps) {
  const [isPending, setIsPending] = useState(false);

  function handleClose() {
    if (!isPending) {
      onClose();
    }
  }

  async function handleConfirm() {
    setIsPending(true);
    try {
      await onConfirm();
      onResult({ variant: 'success', message: successMessage });
    } catch (error) {
      onResult({
        variant: 'danger',
        message: getErrorMessage(error, 'Something went wrong. Please retry.'),
      });
    }
    onClose();
  }

  return (
    <Modal onClose={handleClose} title={title} description={description}>
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={isPending} onClick={handleClose}>
          {cancelLabel}
        </Button>
        <Button
          variant={confirmVariant}
          isLoading={isPending}
          onClick={() => void handleConfirm()}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
