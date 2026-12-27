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
      <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-outline-variant bg-surface-low/40 p-4 sm:flex-row sm:items-center">
        <EventCover
          src={shown}
          className="aspect-video w-full shrink-0 rounded-xl shadow-2xs ring-1 ring-outline-variant/60 sm:w-56"
        />
        <div className="space-y-2.5">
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
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
            {!disabled && (
              <label
                htmlFor={id}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-brand-soft px-4 text-sm font-semibold text-brand shadow-2xs transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <ImagePlus className="size-4" aria-hidden="true" />
                <span>{shown ? 'Change photo' : 'Add photo'}</span>
              </label>
            )}
            {!disabled && shown && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Trash2 className="size-3.5" aria-hidden="true" />}
                onClick={() => {
                  setFileError(null);
                  onChange(currentUrl ? null : undefined);
                }}
                className="h-10 text-red-700 border-red-200 hover:bg-red-50"
              >
                Remove
              </Button>
            )}
          </div>
          <p
            id={`${id}-message`}
            className={message ? 'text-[13px] text-red-700' : 'text-xs text-ink-muted'}
          >
            {message ?? 'JPG, PNG or WebP · Up to 5 MB · 16:9 wide photos work best.'}
          </p>
        </div>
      </div>
    </div>
  );
}
