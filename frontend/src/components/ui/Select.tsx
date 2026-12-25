import { Check, ChevronDown } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: string;
  options: readonly SelectOption[];
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  leftIcon?: ReactNode;
  className?: string;
  menuClassName?: string;
  onChange: (value: string) => void;
}

export function Select({
  id,
  label,
  ariaLabel,
  value,
  options,
  placeholder = 'Select an option',
  error,
  disabled = false,
  leftIcon,
  className = '',
  menuClassName = '',
  onChange,
}: SelectProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const labelId = `${controlId}-label`;

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value) ?? null;

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  function openMenu() {
    if (disabled) {
      return;
    }
    const selectedIdx = options.findIndex((opt) => opt.value === value);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setOpen(true);
  }

  function handleSelect(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) {
      return;
    }

    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        setOpen(false);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      setHighlightedIndex((prev) =>
        options.length === 0 ? -1 : (prev + 1) % options.length,
      );
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      setHighlightedIndex((prev) =>
        options.length === 0
          ? -1
          : (prev - 1 + options.length) % options.length,
      );
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      const target = options[highlightedIndex];
      if (target) {
        handleSelect(target.value);
      }
    }
  }

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label ? (
        <label
          id={labelId}
          htmlFor={controlId}
          className="text-xs font-medium tracking-wide text-ink"
        >
          {label}
        </label>
      ) : null}

      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? ariaLabel : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border bg-surface-card text-sm text-left transition-colors duration-120 focus:outline-none focus:ring-1 cursor-pointer disabled:bg-surface-low disabled:cursor-not-allowed ${error
          ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]'
          : 'border-outline-variant hover:border-slate-400 focus:border-brand focus:ring-brand'
          }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {leftIcon ? (
            <span className="text-ink-muted shrink-0">{leftIcon}</span>
          ) : null}
          <span
            className={`truncate ${selectedOption ? 'text-ink' : 'text-slate-400'
              }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''
            }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-labelledby={label ? labelId : undefined}
          aria-label={!label ? ariaLabel : undefined}
          className={`absolute left-0 top-full z-40 mt-1.5 w-full min-w-[200px] max-h-60 overflow-y-auto rounded-xl border border-outline-variant bg-surface-card py-1.5 shadow-md ${menuClassName}`}
        >
          {options.length === 0 ? (
            <li className="px-3.5 py-2.5 text-sm text-ink-muted">
              No options available
            </li>
          ) : (
            options.map((option, index) => {
              const isSelected = option.value === value;
              const isHighlighted = index === highlightedIndex;
              return (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelect(option.value)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors duration-100 cursor-pointer ${isSelected
                      ? 'bg-brand-soft text-brand font-medium'
                      : isHighlighted
                        ? 'bg-surface-low text-ink'
                        : 'text-ink hover:bg-surface-low'
                      }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected ? (
                      <Check
                        className="w-4 h-4 text-brand shrink-0"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}

      {error ? <p className="text-[13px] text-[#B91C1C]">{error}</p> : null}
    </div>
  );
}
