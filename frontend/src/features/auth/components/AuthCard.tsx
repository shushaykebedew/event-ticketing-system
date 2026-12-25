import { Ticket } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthCardProps {
  title: string;
  description: string;
  footnote: string;
  children: ReactNode;
}

/** Page frame shared by sign in and registration. */
export function AuthCard({
  title,
  description,
  footnote,
  children,
}: AuthCardProps) {
  return (
    <div className="min-h-screen bg-surface text-ink flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 text-ink">
          <span className="w-8 h-8 rounded-lg bg-navy text-white flex items-center justify-center">
            <Ticket className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Eventra</span>
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-8">
        <section className="bg-surface-card border border-outline-variant rounded-xl p-6 sm:p-8 shadow-xs flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[22px] leading-7 font-semibold tracking-tight text-ink">
              {title}
            </h1>
            <p className="text-sm text-ink-muted">{description}</p>
          </div>
          {children}
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center">
        <span className="text-[13px] text-ink-muted">{footnote}</span>
      </footer>
    </div>
  );
}
