import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useState, type ChangeEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Label } from '../../../components/ui/Label';
import { EventCover } from '../../events/components/EventCover';

/** Must match the limits in the API's event serializer. */
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface CoverImageFieldProps {
  currentUrl?: string | null;
  /** A new file, null to remove the saved photo, undefined to leave it. */
  value: File | null | undefined;
  onChange: (value: File | null | undefined) => void;
  disabled?: boolean;
  error?: string;
}

export function CoverImageField({ currentUrl, value, onChange, disabled, error }: CoverImageFieldProps) {
  const id = useId();
  const [fileError, setFileError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const shown = value === undefined ? currentUrl : preview;
  const message = fileError ?? error;

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Lets the same file be picked again after removing it.
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setFileError('Choose a JPG, PNG or WebP image.');
    } else if (file.size > MAX_BYTES) {
      setFileError('Photo must be 5 MB or smaller.');
    } else {
      setFileError(null);
      // A data URL needs no cleanup, unlike an object URL.
      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
      onChange(file);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Event photo</Label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <EventCover src={shown} className="aspect-video w-full rounded-lg sm:w-60" />
        <div className="space-y-2">
          <input
            id={id}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            disabled={disabled}
            onChange={handleSelect}
            aria-invalid={Boolean(message)}
            aria-describedby={`${id}-message`}
            className="peer sr-only"
          />
          <div className="flex flex-wrap gap-2 rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
            {!disabled && (
              <label
                htmlFor={id}
                className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-outline-variant bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface-low"
              >
                <ImagePlus className="size-3.5" aria-hidden="true" />
                {shown ? 'Change photo' : 'Add photo'}
              </label>
            )}
            {!disabled && shown && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
                onClick={() => {
                  setFileError(null);
                  onChange(currentUrl ? null : undefined);
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <p id={`${id}-message`} className={message ? 'text-[13px] text-red-700' : 'text-xs text-ink-muted'}>
            {message ?? 'JPG, PNG or WebP, up to 5 MB. Wide photos work best.'}
          </p>
        </div>
      </div>
    </div>
  );
}
