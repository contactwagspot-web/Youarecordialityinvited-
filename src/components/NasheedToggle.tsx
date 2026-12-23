import { Volume2, VolumeX } from 'lucide-react';

interface NasheedToggleProps {
  isPlaying: boolean;
  trackLabel?: string | null;
  onToggle: () => void;
}

/**
 * Small, refined Quran Surah / nasheed audio toggle anchored softly at the
 * bottom-right corner. Easy to reach on mobile without blocking content.
 */
export function NasheedToggle({ isPlaying, trackLabel, onToggle }: NasheedToggleProps) {
  const shortLabel = isPlaying
    ? trackLabel
      ? trackLabel.replace('Surah ', '')
      : 'Surah On'
    : 'Surah';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={
        isPlaying
          ? `Pause ${trackLabel ?? 'Quran Surah recitation'}`
          : 'Play Quran Surah recitation'
      }
      aria-pressed={isPlaying}
      data-testid="nasheed-toggle"
      className="fixed right-4 bottom-5 z-40 inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-full border border-[#c9a356]/75 bg-[#2a060f]/92 px-3.5 text-[#f7e6b8] shadow-[0_10px_28px_rgba(24,3,8,0.34)] transition-transform duration-200 hover:scale-105 hover:bg-[#3d0914] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a356] sm:right-6 sm:bottom-6"
    >
      {isPlaying ? (
        <Volume2 className="h-4 w-4 shrink-0 text-[#f3db9e]" strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4 shrink-0 text-[#e2c276]" strokeWidth={1.8} aria-hidden="true" />
      )}
      <span
        className="hidden text-[10px] font-medium tracking-[0.18em] uppercase whitespace-nowrap sm:inline"
        style={{ fontFamily: 'var(--font-engraved)' }}
      >
        {shortLabel}
      </span>
    </button>
  );
}
