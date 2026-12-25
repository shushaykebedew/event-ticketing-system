import { ArrowUpRight, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';

export function EventsFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#17152b] text-white">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-10 px-5 py-14 sm:px-8 md:grid-cols-12">
        <div className="flex flex-col gap-4 md:col-span-6">
          <Link to="/" className="inline-flex items-center gap-3 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-gradient-to-br from-[#896dff] to-[#5d3ce8]"><Ticket className="h-5 w-5" aria-hidden="true" /></span>
            <span className="font-display text-[21px] font-extrabold tracking-[-.06em]">Eventra<span className="text-[#b8a7ff]">.</span></span>
          </Link>
          <p className="max-w-sm text-sm leading-7 text-white/55">Find experiences worth showing up for. Discover events, keep your tickets close, and make every arrival count.</p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[.16em] text-white/30">Discover · Book · Experience</p>
        </div>
        <div className="flex flex-col gap-3 md:col-span-3">
          <span className="mb-1 text-[10px] font-extrabold uppercase tracking-[.16em] text-white/40">Explore</span>
          <Link to="/" className="text-sm font-medium text-white/65 transition-colors hover:text-white">Discover</Link>
          <Link to="/events" className="text-sm font-medium text-white/65 transition-colors hover:text-white">Browse events</Link>
        </div>
        <div className="flex flex-col gap-3 md:col-span-3">
          <span className="mb-1 text-[10px] font-extrabold uppercase tracking-[.16em] text-white/40">Your account</span>
          <Link to="/login" className="text-sm font-medium text-white/65 transition-colors hover:text-white">Sign in</Link>
          <Link to="/register" className="inline-flex items-center gap-2 text-sm font-medium text-white/65 transition-colors hover:text-white">Create an account <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-5 text-[11px] text-white/35 sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>© {new Date().getFullYear()} Eventra. All rights reserved.</span><span>Thoughtful ticketing for memorable experiences.</span></div>
      </div>
    </footer>
  );
}
