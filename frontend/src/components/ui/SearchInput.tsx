import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
}

export function SearchInput({
  value,
  onChange,
  label,
  placeholder,
}: SearchInputProps) {
  return (
    <div className="flex-1 bg-surface-card border border-outline-variant rounded-lg px-3 py-1.5 flex items-center gap-2 focus-within:border-brand">
      <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full py-1 bg-transparent text-sm text-ink placeholder:text-slate-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="text-ink-muted hover:text-ink cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
