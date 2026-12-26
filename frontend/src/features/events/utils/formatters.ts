export function formatEventDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatEventShortDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);

  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return `${datePart} · ${timePart}`;
}

export function formatEventTimeRange(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return '';
  }

  const timeFmt = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return `${timeFmt.format(start)} – ${timeFmt.format(end)}`;
}

export function hasEventEnded(endsAt: string): boolean {
  return new Date(endsAt).getTime() <= Date.now();
}

export function formatTicketPrice(
  price: string | number,
  currency: string,
): string {
  const numeric = typeof price === 'number' ? price : Number.parseFloat(price);
  if (Number.isNaN(numeric)) {
    return `${price} ${currency}`;
  }

  if (numeric === 0) {
    return 'Free';
  }

  return `${numeric.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

/** Month, day and weekday for the date block on cards and tickets. */
export function getDateParts(isoDate: string) {
  const date = new Date(isoDate);
  const part = (options: Intl.DateTimeFormatOptions) =>
    Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-US', options).format(date);
  return { month: part({ month: 'short' }), day: part({ day: 'numeric' }), weekday: part({ weekday: 'short' }) };
}
