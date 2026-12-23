import { MapPin } from 'lucide-react';
import { WEDDING_DETAILS } from '../data/weddingDetails';
import { ClosingInshaAllah } from './ClosingInshaAllah';
import { GoldOrnamentDivider } from './WeddingDecorations';

export function VenueAndFooter() {
  return (
    <>
      {/* Clean white & ivory Google Maps Venue Section */}
      <section
        id="venue"
        aria-label="Wedding Venue"
        className="relative bg-[#fbf7f0] px-5 pt-4 pb-12 sm:px-6 sm:pb-16"
      >
        <div className="relative z-30 mx-auto flex max-w-lg flex-col items-center text-center">
          <div className="flex w-full flex-col items-center rounded-[4px] border border-[#d8bd86]/65 bg-white px-6 py-12 shadow-[0_14px_40px_rgba(74,15,28,0.06)] sm:px-12 sm:py-14">
            <MapPin
              className="mb-3 h-5 w-5 text-[#9f7531]"
              strokeWidth={1.6}
              aria-hidden="true"
            />

            <p
              className="text-[11px] font-medium tracking-[0.26em] uppercase text-[#8a6128]"
              style={{ fontFamily: 'var(--font-engraved)' }}
            >
              {WEDDING_DETAILS.venueSectionTitle}
            </p>

            <GoldOrnamentDivider dark className="my-4" />

            <h2
              className="text-[clamp(1.55rem,5vw,2.15rem)] font-semibold leading-[1.2] text-[#4c0b19]"
              style={{
                fontFamily: 'var(--font-display)',
                textWrap: 'balance',
              }}
            >
              {WEDDING_DETAILS.venueName}
            </h2>

            <p
              className="mt-2.5 text-xs tracking-[0.18em] text-[#7a5a44] tabular-nums sm:text-sm"
              style={{ fontFamily: 'var(--font-engraved)' }}
            >
              {WEDDING_DETAILS.date} &middot; {WEDDING_DETAILS.time}
            </p>

            <a
              href={WEDDING_DETAILS.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cta-gold-button mt-8 inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-[2px] border border-[#4c0b19] bg-[#4c0b19] px-8 py-3.5 text-xs font-semibold tracking-[0.22em] whitespace-nowrap text-[#fdf8ef] shadow-[0_10px_24px_rgba(76,11,25,0.18)] hover:-translate-y-0.5 hover:bg-[#621122] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9f7531]"
              style={{ fontFamily: 'var(--font-engraved)' }}
            >
              <MapPin className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{WEDDING_DETAILS.directionsLabel}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Closing Islamic Blessing before final footer */}
      <ClosingInshaAllah />

      {/* Minimal, clean ivory footer */}
      <footer className="relative bg-[#f4ede1] px-6 py-11 text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-8 h-px w-full max-w-sm bg-gradient-to-r from-transparent via-[#c9a356]/55 to-transparent"
        />
        <p
          className="text-[clamp(1.65rem,4.5vw,2.15rem)] font-medium tracking-[0.04em] text-[#4c0b19]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {WEDDING_DETAILS.coupleShort}
        </p>
        <p
          className="mt-2.5 text-[11px] tracking-[0.2em] text-[#8a6128]"
          style={{ fontFamily: 'var(--font-engraved)' }}
        >
          {WEDDING_DETAILS.footerCredit}
        </p>
      </footer>
    </>
  );
}
