import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface DropdownItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  variant?: 'default' | 'danger';
}
interface DropdownProps { trigger: ReactNode; items: readonly DropdownItem[]; align?: 'left' | 'right'; }

export function Dropdown({ trigger, items, align = 'right' }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <div onClick={() => setOpen((prev) => !prev)}>{trigger}</div>
      {open ? (
        <div role="menu" className={\`absolute z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-outline-variant bg-white p-1.5 shadow-[0_18px_50px_rgba(25,23,42,.14)] \${align === 'right' ? 'right-0' : 'left-0'}\`}>
          {items.map((item) => (
            <button key={item.label} type="button" role="menuitem" onClick={() => { setOpen(false); item.onSelect(); }} className={\`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3 text-left text-[13px] font-semibold transition-colors \${item.variant === 'danger' ? 'text-[#b8324b] hover:bg-[#fff0f1]' : 'text-ink hover:bg-surface-low'}\`}>
              <span className="text-ink-muted">{item.icon}</span><span>{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
