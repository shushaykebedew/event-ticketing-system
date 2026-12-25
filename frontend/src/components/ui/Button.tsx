import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white shadow-[0_7px_18px_rgba(109,74,255,.18)] hover:bg-brand-hover hover:shadow-[0_10px_24px_rgba(109,74,255,.24)] focus-visible:ring-brand',
  secondary: 'bg-navy text-white hover:bg-navy-soft focus-visible:ring-navy',
  outline: 'border border-outline-variant bg-white text-ink hover:border-brand/30 hover:bg-brand-soft/50 focus-visible:ring-brand',
  ghost: 'text-ink-muted hover:bg-surface-low hover:text-ink focus-visible:ring-brand',
  danger: 'bg-[#c63d55] text-white hover:bg-[#a92d43] focus-visible:ring-[#c63d55]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 rounded-[10px] px-3.5 py-2 text-xs',
  md: 'min-h-10 rounded-xl px-4 py-2.5 text-[13px]',
  lg: 'min-h-12 rounded-xl px-5 py-3 text-[13px]',
};

export function Button({ variant = 'primary', size = 'md', isLoading = false, leftIcon, rightIcon, disabled, className = '', children, type = 'button', ...props }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || isLoading} className={\`inline-flex items-center justify-center gap-2 font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 \${VARIANT_CLASSES[variant]} \${SIZE_CLASSES[size]} \${className}\`} {...props}>
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!isLoading ? rightIcon : null}
    </button>
  );
}
