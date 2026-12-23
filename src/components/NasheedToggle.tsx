import { Volume2, VolumeX } from 'lucide-react';

interface NasheedToggleProps {
  isPlaying: boolean;
  trackLabel?: string | null;
  onToggle: () => void;
}

/**
 * Refined floating sound switch anchored softly at the bottom-right corner.
 * Uses a generous 48px mobile touch target and clear On/Off feedback so guests
 * can immediately tell whether Quran recitation sound is active.
 */
export function NasheedToggle({ isPlaying, trackLabel, onToggle }: NasheedToggleProps) {
  const desktopLabel = isPlaying
    ? trackLabel
      ? trackLabel.replace('Surah ', '')
      : 'Sound On'
    : 'Sound Off';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={
        isPlaying
          ? `Mute ${trackLabel ?? 'Quran Surah recitation'}`
          : 'Play Quran Surah recitation'
      }
      aria-pressed={isPlaying}
      data-testid="nasheed-toggle"
      className={`fixed right-4 bottom-5 z-50 inline-flex h-12 min-w-[48px] touch-manipulation items-center justify-center gap-2 rounded-full border px-3.5 shadow-[0_10px_28px_rgba(24,3,8,0.34)] transition-all duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a356] sm:right-6 sm:bottom-6 ${
        isPlaying
          ? 'border-[#ecd18e] bg-[#4c0b19]/96 text-[#fdf2d0] hover:bg-[#5f0f21]'
          : 'border-[#c9a356]/75 bg-[#2a060f]/92 text-[#f7e6b8] hover:bg-[#3d0914]'
      }`}
    >
      {isPlaying ? (
        <Volume2 className="h-4 w-4 shrink-0 text-[#f9e8b8]" strokeWidth={2} aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4 shrink-0 text-[#e2c276]" strokeWidth={1.8} aria-hidden="true" />
      )}
      <span
        className="text-[10px] font-medium tracking-[0.16em] uppercase whitespace-nowrap sm:hidden"
        style={{ fontFamily: 'var(--font-engraved)' }}
      >
        {isPlaying ? 'On' : 'Sound'}
      </span>
      <span
        className="hidden text-[10px] font-medium tracking-[0.18em] uppercase whitespace-nowrap sm:inline"
        style={{ fontFamily: 'var(--font-engraved)' }}
      >
        {desktopLabel}
      </span>
    </button>
  );
}
