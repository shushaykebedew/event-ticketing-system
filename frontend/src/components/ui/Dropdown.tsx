import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface DropdownItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  variant?: 'default' | 'danger';
  separator?: boolean;
}

interface DropdownProps {
  trigger: ReactNode;
  items: readonly DropdownItem[];
  header?: ReactNode;
  align?: 'left' | 'right';
}

export function Dropdown({
  trigger,
  items,
  header,
  align = 'right',
}: DropdownProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          data-slot="dropdown-menu-content"
          align={align === 'right' ? 'end' : 'start'}
          sideOffset={10}
          className="z-[60] w-64 overflow-hidden rounded-2xl border border-outline-variant/80 bg-surface-card p-1.5 shadow-xl shadow-slate-900/10 outline-none"
        >
          {header ? (
            <div className="mb-1 border-b border-outline-variant/70 px-3 py-2.5">
              {header}
            </div>
          ) : null}

          <div className="space-y-0.5">
            {items.map((item) => (
              <div key={item.label}>
                {item.separator ? (
                  <DropdownMenu.Separator className="my-1.5 h-px bg-outline-variant/70" />
                ) : null}
                <DropdownMenu.Item
                  onSelect={item.onSelect}
                  className={cn(
                    'flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium outline-none transition-colors',
                    item.variant === 'danger'
                      ? 'text-red-600 data-highlighted:bg-red-50 data-highlighted:text-red-700'
                      : 'text-ink data-highlighted:bg-brand-soft/60 data-highlighted:text-brand',
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </DropdownMenu.Item>
              </div>
            ))}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
