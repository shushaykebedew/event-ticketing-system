import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-linear-to-b from-[#6a50e8] to-[#5239cc] text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_8px_18px_-8px_rgb(91_67_214/0.75)] hover:from-[#5e45dc] hover:to-[#4730b8] focus-visible:ring-ring',
        secondary: 'bg-navy text-white hover:bg-navy-soft focus-visible:ring-navy',
        outline: 'border border-outline-variant bg-surface-card text-ink hover:bg-surface-low focus-visible:ring-brand',
        link: 'text-brand underline-offset-4 hover:underline focus-visible:ring-ring',
        ghost: 'text-ink-muted hover:text-ink hover:bg-surface-low focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:bg-brand-soft focus-visible:text-brand',
        subtle: 'bg-surface-low text-ink hover:bg-input focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:bg-brand-soft focus-visible:text-brand',
        danger: 'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-700',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-11 px-4 text-sm',
        lg: 'h-11 px-5 text-sm',
        icon: 'size-9',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, asChild = false, isLoading = false, leftIcon, rightIcon, disabled, className, children, type = 'button', ...props }, ref,
) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return <Slot ref={ref} data-slot="button" className={classes} {...props}>{children}</Slot>;
  }
  return (
    <button ref={ref} data-slot="button" type={type} disabled={disabled || isLoading} aria-busy={isLoading || undefined} className={classes} {...props}>
      {isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
});
