import { Search, X } from 'lucide-react';
import { useRef } from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';
import { InputControl } from './Input';

interface SearchInputProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
}

export function SearchInput({ value, onValueChange, placeholder, ariaLabel, className }: SearchInputProps) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={cn('relative min-w-0', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
      <InputControl
        ref={input}
        type="search"
        data-search-input
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="pl-10 pr-12"
      />
      {value && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => { onValueChange(''); input.current?.focus(); }}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
