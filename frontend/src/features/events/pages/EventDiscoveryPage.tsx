import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../../auth/hooks/useAuth';
import { getRoleHomeRoute } from '../../auth/utils/roles';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { usePublishedEvents } from '../hooks/usePublishedEvents';
import { formatEventShortDateTime, formatTicketPrice } from '../utils/formatters';

export function EventDiscoveryPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const { data: events, isLoading, isError, error, refetch } = usePublishedEvents();
  const featuredEvent = events && events.length > 0 ? events[0] : null;
  const upcomingEvents = events ? events.slice(1, 7) : [];

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? \`/events?q=\${encodeURIComponent(trimmed)}\` : '/events');
  }

  return (
    <main className="flex-1">
      <section className="mx-auto max-w-[1320px] px-5 pb-12 pt-9 sm:px-8 sm:pt-14">
        <div className="public-hero px-6 py-9 sm:px-10 sm:py-14 lg:px-14 lg:py-[76px]">
          <div className="public-hero-grid">
            <div className="max-w-[690px]">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[.14em] text-white/85 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-[#c8baff]" aria-hidden="true" />
                Discover more. Experience more.
              </div>
              <h1 className="font-display text-[clamp(42px,6vw,76px)] font-extrabold leading-[.99] tracking-[-.075em] text-white">
                Make room for <span className="text-[#c8baff]">something</span> unforgettable.
              </h1>
              <p className="mt-7 max-w-[540px] text-sm leading-7 text-white/70 sm:text-base sm:leading-8">
                Find your next concert, conference, cultural gathering, or community experience. Your next great memory starts here.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link to="/events" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 text-[13px] font-extrabold text-[#211a43] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#f0edff]">
                  Explore events <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {isAuthenticated && user ? (
                  <Link to={getRoleHomeRoute(user.role)} className="inline-flex h-12 items-center rounded-xl border border-white/25 bg-white/10 px-5 text-[13px] font-bold text-white backdrop-blur transition-colors hover:bg-white/15">Open workspace</Link>
                ) : (
                  <Link to="/register" className="inline-flex h-12 items-center rounded-xl border border-white/25 bg-white/10 px-5 text-[13px] font-bold text-white backdrop-blur transition-colors hover:bg-white/15">Join Eventra</Link>
                )}
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] font-semibold text-white/60">
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#a9f0d4]" aria-hidden="true" /> Secure digital tickets</span>
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#c8baff]" aria-hidden="true" /> Verified one-time entry</span>
              </div>
            </div>

            <div className="relative hidden min-h-[360px] items-center justify-center lg:flex">
              <div className="hero-orbit" />
              <div className="hero-feature-card relative z-10 w-full max-w-[360px] rotate-[3deg]">
                <div className="event-art min-h-[210px] rounded-[16px]">
                  <span className="event-art-label">Live the moment.</span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-5 text-white">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-white/55">Your next experience</p><p className="mt-1 text-sm font-bold">One ticket. A thousand memories.</p></div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-brand"><Ticket className="h-5 w-5" aria-hidden="true" /></span>
                </div>
              </div>
              <div className="absolute bottom-2 left-0 z-20 rounded-2xl border border-white/20 bg-[#292344]/90 px-4 py-3 text-white shadow-xl backdrop-blur-xl">
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-white/55">Discover what's next</p>
                <p className="mt-1 text-sm font-bold">Experiences worth showing up for.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative z-10 mt-12 flex flex-col gap-2 rounded-2xl border border-white/20 bg-white p-2 shadow-[0_20px_60px_rgba(9,6,30,.22)] sm:flex-row sm:items-center">
            <div className="flex min-h-12 flex-1 items-center gap-3 px-3">
              <Search className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by event name or venue..." aria-label="Search published events" className="h-12 w-full border-0 bg-transparent text-sm text-ink outline-none placeholder:text-[#aaa8b8] focus:ring-0" />
            </div>
            <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-7 text-[13px] font-extrabold text-white transition-colors hover:bg-brand-hover">Find events <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          </form>
        </div>
      </section>

      {isLoading ? (
        <section className="mx-auto max-w-[1320px] space-y-5 px-5 pb-20 sm:px-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <EventCardSkeleton key={index} />)}</div>
        </section>
      ) : isError ? (
        <section className="mx-auto max-w-[1320px] px-5 pb-20 sm:px-8">
          <div role="alert" className="flex flex-col justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 sm:flex-row sm:items-center">
            <div><h2 className="font-bold">We couldn't load events</h2><p className="mt-1 text-sm">{error.message}</p></div>
            <button type="button" onClick={() => void refetch()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-xs font-bold"><RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again</button>
          </div>
        </section>
      ) : !featuredEvent ? (
        <section className="mx-auto max-w-[1320px] px-5 pb-20 sm:px-8">
          <div className="rounded-[24px] border border-outline-variant bg-white px-6 py-16 text-center shadow-sm">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><CalendarDays className="h-6 w-6" aria-hidden="true" /></span>
            <h2 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">The next great event is on its way.</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">There are no published events right now. Check back soon to discover what's coming up.</p>
          </div>
        </section>
      ) : (
        <>
          <section className="mx-auto max-w-[1320px] px-5 pb-16 sm:px-8">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-brand">Handpicked for you</p><h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-.045em] text-ink sm:text-3xl">Featured experience</h2></div>
              <Link to="/events" className="hidden items-center gap-2 text-xs font-bold text-brand transition-colors hover:text-brand-hover sm:inline-flex">All events <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            <Link to={\`/events/\${featuredEvent.slug}\`} className="group grid overflow-hidden rounded-[24px] bg-[#1d1938] text-white shadow-[0_18px_50px_rgba(34,26,77,.14)] transition-transform hover:-translate-y-0.5 lg:grid-cols-[1.1fr_.9fr]">
              <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden p-7 sm:p-10">
                <div className="absolute -right-16 -top-24 h-80 w-80 rounded-full border border-white/10 shadow-[0_0_0_35px_rgba(255,255,255,.025),0_0_0_70px_rgba(255,255,255,.02)]" />
                <div className="relative"><span className="inline-flex rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.14em] text-[#c8baff]">Featured event</span><p className="mt-6 text-xs font-semibold text-white/55">Presented by {featuredEvent.organizer_username}</p><h3 className="mt-3 max-w-xl font-display text-3xl font-extrabold leading-tight tracking-[-.055em] sm:text-4xl">{featuredEvent.title}</h3><p className="mt-4 line-clamp-3 max-w-xl text-sm leading-7 text-white/65">{featuredEvent.description}</p></div>
                <span className="mt-8 inline-flex items-center gap-2 text-xs font-extrabold text-white transition-colors group-hover:text-[#c8baff]">Explore event <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
              </div>
              <div className="relative flex flex-col justify-end overflow-hidden bg-[radial-gradient(ellipse_at_80%_20%,rgba(174,151,255,.65),transparent_32%),linear-gradient(145deg,#3c2d83,#795ce2_60%,#bd78b4)] p-7 sm:p-10">
                <div className="absolute -right-12 top-[-80px] h-80 w-80 rounded-full border border-white/25 shadow-[0_0_0_28px_rgba(255,255,255,.07),0_0_0_58px_rgba(255,255,255,.04)]" />
                <div className="relative grid grid-cols-2 gap-5 border-b border-white/20 pb-6">
                  <div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-white/55">Date & time</p><p className="mt-2 text-sm font-bold">{formatEventShortDateTime(featuredEvent.starts_at)}</p></div>
                  <div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-white/55">Venue</p><p className="mt-2 flex items-center gap-1.5 text-sm font-bold"><MapPin className="h-4 w-4" aria-hidden="true" />{featuredEvent.venue_name}</p></div>
                </div>
                <div className="relative flex items-end justify-between gap-4 pt-6"><div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-white/55">Tickets from</p><p className="mt-1 text-2xl font-extrabold tracking-tight">{formatTicketPrice(featuredEvent.ticket_price, featuredEvent.currency)}</p></div><span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand transition-transform group-hover:rotate-45"><ArrowRight className="h-5 w-5" aria-hidden="true" /></span></div>
              </div>
            </Link>
          </section>

          <section className="mx-auto max-w-[1320px] px-5 pb-20 sm:px-8">
            <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-brand">Don't miss out</p><h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-.045em] text-ink sm:text-3xl">Coming up next</h2><p className="mt-2 text-sm text-ink-muted">Explore the latest published experiences.</p></div>
              <Link to="/events" className="inline-flex items-center gap-2 text-xs font-bold text-brand hover:text-brand-hover">Explore all {events?.length ?? 0} events <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            {upcomingEvents.length > 0 ? <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{upcomingEvents.map((event) => <EventCard key={event.id} event={event} />)}</div> : <div className="rounded-2xl border border-outline-variant bg-white p-6 text-sm text-ink-muted">The featured event is currently the only published event. <Link to="/events" className="font-bold text-brand">Browse the directory</Link>.</div>}
          </section>
        </>
      )}

      <section className="border-y border-outline-variant bg-white">
        <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8">
          <div className="mx-auto mb-10 max-w-xl text-center"><span className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.16em] text-brand"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> The Eventra difference</span><h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-.05em] text-ink">Every detail, thoughtfully handled.</h2><p className="mt-3 text-sm leading-7 text-ink-muted">From finding the right experience to arriving at the door, your ticket journey stays simple and secure.</p></div>
          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-[20px] border border-outline-variant bg-surface p-6 transition-transform hover:-translate-y-1"><span className="grid h-11 w-11 place-items-center rounded-[14px] bg-brand-soft text-brand"><Compass className="h-5 w-5" aria-hidden="true" /></span><h3 className="mt-5 text-base font-extrabold tracking-tight text-ink">Find your next thing</h3><p className="mt-2 text-[13px] leading-6 text-ink-muted">Explore published events with clear schedules, venues, and ticket pricing.</p></article>
            <article className="rounded-[20px] border border-outline-variant bg-surface p-6 transition-transform hover:-translate-y-1"><span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#e8f7f3] text-[#16866e]"><Ticket className="h-5 w-5" aria-hidden="true" /></span><h3 className="mt-5 text-base font-extrabold tracking-tight text-ink">Tickets made simple</h3><p className="mt-2 text-[13px] leading-6 text-ink-muted">Complete a purchase and receive individual digital tickets after successful payment.</p></article>
            <article className="rounded-[20px] border border-outline-variant bg-surface p-6 transition-transform hover:-translate-y-1"><span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#fff2e9] text-[#d56b32]"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span><h3 className="mt-5 text-base font-extrabold tracking-tight text-ink">Confident entry</h3><p className="mt-2 text-[13px] leading-6 text-ink-muted">Unique QR tickets and single-use check-in help keep admission reliable.</p></article>
          </div>
        </div>
      </section>
    </main>
  );
}
