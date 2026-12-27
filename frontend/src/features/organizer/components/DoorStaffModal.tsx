import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';
import { ErrorState } from '../../../components/ui/ErrorState';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { getErrorMessage } from '../../../lib/api/errors';
import {
  useEventDoorStaff,
  useSetEventDoorStaff,
} from '../hooks/useOrganizerEvents';
import type { PublicEvent } from '../../events/types';

interface DoorStaffModalProps {
  event: PublicEvent;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function DoorStaffModal({ event, onClose, onSaved }: DoorStaffModalProps) {
  const { data: staff, isLoading, error, refetch } = useEventDoorStaff(
    event.slug,
  );
  const save = useSetEventDoorStaff();
  // Null until the user touches a box, so the saved assignment shows through.
  const [edited, setEdited] = useState<number[] | null>(null);
  const selected =
    edited ?? staff?.filter((p) => p.assigned).map((p) => p.id) ?? [];

  function toggle(id: number) {
    setEdited(
      selected.includes(id)
        ? selected.filter((other) => other !== id)
        : [...selected, id],
    );
  }

  async function handleSave() {
    try {
      await save.mutateAsync({ slug: event.slug, staffIds: selected });
      onSaved(`Door staff for "${event.title}" updated.`);
    } catch {
      // Shown in the dialog from save.error.
    }
  }

  return (
    <Modal
      onClose={onClose}
      title="Assign door staff"
      description={`Only the people ticked here can check tickets in for "${event.title}".`}
    >
      <div className="space-y-4">
        {save.isError ? (
          <Toast
            variant="danger"
            message={getErrorMessage(save.error, 'Unable to save door staff.')}
          />
        ) : null}

        {isLoading ? (
          <LoadingSpinner className="py-8" />
        ) : error ? (
          <ErrorState
            title="Unable to load door staff"
            message={error.message}
            onRetry={() => void refetch()}
          />
        ) : !staff || staff.length === 0 ? (
          <p className="text-sm text-ink-muted">
            There are no door staff accounts yet.{' '}
            <Link to="/organizer/users" className="text-brand hover:underline">
              Create one
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-3">
            {staff.map((person) => (
              <Checkbox
                key={person.id}
                label={
                  [person.first_name, person.last_name]
                    .filter(Boolean)
                    .join(' ')
                    .concat(` (@${person.username})`)
                    .trim()
                }
                checked={selected.includes(person.id)}
                disabled={save.isPending}
                onChange={() => toggle(person.id)}
              />
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={save.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            isLoading={save.isPending}
            disabled={!staff || staff.length === 0}
            onClick={() => void handleSave()}
          >
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}
