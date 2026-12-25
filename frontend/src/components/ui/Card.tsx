import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ children, className = '', ...props }: CardProps) {
  return <div className={\`overflow-hidden rounded-[20px] border border-outline-variant/80 bg-white shadow-[0_5px_24px_rgba(25,23,42,0.045)] transition-shadow duration-200 \${className}\`} {...props}>{children}</div>;
}

export function CardHeader({ children, className = '', ...props }: CardProps) {
  return <div className={\`flex items-center justify-between gap-4 border-b border-outline-variant/80 px-6 py-5 \${className}\`} {...props}>{children}</div>;
}

export function CardContent({ children, className = '', ...props }: CardProps) {
  return <div className={\`p-6 \${className}\`} {...props}>{children}</div>;
}

export function CardFooter({ children, className = '', ...props }: CardProps) {
  return <div className={\`border-t border-outline-variant/80 bg-surface/70 px-6 py-4 \${className}\`} {...props}>{children}</div>;
}
