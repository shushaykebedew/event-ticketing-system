import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Toast } from '../../../components/ui/Toast';
import { applyServerErrors } from '../../../lib/formErrors';
import type { PublicEvent } from '../../events/types';
import {
  eventFormSchema,
  slugifyTitle,
  toDateTimeLocalValue,
  type EventFormValues,
} from '../schemas/eventSchemas';
import type { EventWritePayload } from '../types';
import { CoverImageField } from './CoverImageField';

const EVENT_FIELDS = [
  'title',
  'slug',
  'description',
  'cover_image',
  'venue_name',
  'venue_address',
  'starts_at',
  'ends_at',
  'ticket_price',
  'currency',
  'ticket_quantity',
] as const;

interface EventFormProps {
  initialEvent?: PublicEvent;
  submitLabel: string;
  isSubmitting: boolean;
  disabled?: boolean;
  onSubmitPayload: (payload: EventWritePayload) => Promise<void>;
}

export function EventForm({
  initialEvent,
  submitLabel,
  isSubmitting,
  disabled = false,
  onSubmitPayload,
}: EventFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<File | null | undefined>();
  const [coverError, setCoverError] = useState<string>();
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initialEvent),
  );

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: initialEvent?.title ?? '',
      slug: initialEvent?.slug ?? '',
      description: initialEvent?.description ?? '',
      venue_name: initialEvent?.venue_name ?? '',
      venue_address: initialEvent?.venue_address ?? '',
      starts_at: initialEvent ? toDateTimeLocalValue(initialEvent.starts_at) : '',
      ends_at: initialEvent ? toDateTimeLocalValue(initialEvent.ends_at) : '',
      ticket_price: initialEvent?.ticket_price ?? '0.00',
      currency: initialEvent?.currency ?? 'ETB',
      ticket_quantity: initialEvent
        ? String(initialEvent.ticket_quantity)
        : '100',
    },
  });

  async function onSubmit(values: EventFormValues) {
    setFormError(null);
    setCoverError(undefined);

    const payload: EventWritePayload = {
      title: values.title,
      slug: values.slug,
      description: values.description,
      venue_name: values.venue_name,
      venue_address: values.venue_address,
      starts_at: new Date(values.starts_at).toISOString(),
      ends_at: new Date(values.ends_at).toISOString(),
      ticket_price: Number(values.ticket_price).toFixed(2),
      currency: values.currency,
      ticket_quantity: Number.parseInt(values.ticket_quantity, 10),
    };

    if (coverImage !== undefined) {
      payload.cover_image = coverImage;
    }

    try {
      await onSubmitPayload(payload);
    } catch (error) {
      setFormError(
        applyServerErrors(
          error,
          EVENT_FIELDS,
          (field, fieldError) => {
            // The photo is not a react-hook-form field.
            if (field === 'cover_image') setCoverError(fieldError.message);
            else setError(field as keyof EventFormValues, fieldError);
          },
          'Unable to save event. Please try again.',
        ),
      );
    }
  }

  const isDisabled = disabled || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError ? <Toast variant="danger" message={formError} /> : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Event title"
          placeholder="Addis Acoustic & Jazz Evening"
          disabled={isDisabled}
          error={errors.title?.message}
          {...register('title', {
            onChange: (event) => {
              if (!slugManuallyEdited && !initialEvent) {
                setValue('slug', slugifyTitle(event.target.value), {
                  shouldValidate: false,
                });
              }
            },
          })}
        />

        <Input
          label="URL slug"
          placeholder="addis-acoustic-jazz-evening"
          disabled={isDisabled}
          error={errors.slug?.message}
          hint="Used in the public URL (/events/your-slug)"
          {...register('slug', {
            onChange: () => setSlugManuallyEdited(true),
          })}
        />
      </div>

      <CoverImageField
        currentUrl={initialEvent?.cover_image}
        value={coverImage}
        onChange={(value) => {
          setCoverError(undefined);
          setCoverImage(value);
        }}
        disabled={isDisabled}
        error={coverError}
      />

      <Textarea
        label="Description"
        rows={4}
        placeholder="Describe the event, schedule, and venue details..."
        disabled={isDisabled}
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Venue name"
          placeholder="Millennium Hall"
          disabled={isDisabled}
          error={errors.venue_name?.message}
          {...register('venue_name')}
        />

        <Input
          label="Venue address"
          placeholder="Bole Road, Addis Ababa, Ethiopia"
          disabled={isDisabled}
          error={errors.venue_address?.message}
          {...register('venue_address')}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Start date & time"
          type="datetime-local"
          disabled={isDisabled}
          error={errors.starts_at?.message}
          {...register('starts_at')}
        />

        <Input
          label="End date & time"
          type="datetime-local"
          disabled={isDisabled}
          error={errors.ends_at?.message}
          {...register('ends_at')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label="Ticket price"
          type="number"
          step="0.01"
          min="0"
          disabled={isDisabled}
          error={errors.ticket_price?.message}
          {...register('ticket_price')}
        />

        <Input
          label="Currency (ISO 3-letter)"
          maxLength={3}
          placeholder="ETB"
          disabled={isDisabled}
          error={errors.currency?.message}
          {...register('currency')}
        />

        <Input
          label="Ticket capacity"
          type="number"
          min="1"
          step="1"
          disabled={isDisabled}
          error={errors.ticket_quantity?.message}
          {...register('ticket_quantity')}
        />
      </div>

      {!disabled ? (
        <div className="pt-2 flex justify-end">
          <Button type="submit" size="lg" isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
