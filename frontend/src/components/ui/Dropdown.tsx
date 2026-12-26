import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface DropdownItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  variant?: 'default' | 'danger';
}

interface DropdownProps {
  trigger: ReactNode;
  items: readonly DropdownItem[];
  align?: 'left' | 'right';
}

export function Dropdown({ trigger, items, align = 'right' }: DropdownProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content data-slot="dropdown-menu-content" align={align === 'right' ? 'end' : 'start'} sideOffset={8} className="z-[60] w-56 rounded-lg border border-outline-variant bg-surface-card p-1 shadow-md outline-none">
          {items.map((item) => (
            <DropdownMenu.Item key={item.label} onSelect={item.onSelect} className={cn('flex cursor-pointer select-none items-center gap-2.5 rounded-md px-3 py-2 text-sm outline-none transition-colors data-highlighted:bg-surface-low', item.variant === 'danger' ? 'text-red-700 data-highlighted:bg-red-50' : 'text-ink')}>
              {item.icon}<span>{item.label}</span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
