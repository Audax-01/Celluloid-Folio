import React from 'react';
import { SoundMode } from '../types/cinema';

interface MusicWaveToggleProps {
  soundMode: SoundMode;
  isPlaying?: boolean;
  onToggle: () => void;
  showLabel?: boolean;
}

/**
 * Clean music-wave icon button that toggles hover soundtrack playback
 * between active wave motion and muted flat state.
 */
export const MusicWaveToggle: React.FC<MusicWaveToggleProps> = ({
  soundMode,
  isPlaying = false,
  onToggle,
  showLabel = true,
}) => {
  const active = soundMode === 'on';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={active ? 'Mute soundtrack playback' : 'Activate soundtrack playback'}
      title={active ? 'Sound Active — Click to Mute' : 'Muted — Click to Activate Sound'}
      className={`inline-flex items-center gap-2 px-2.5 py-1.5 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-[#f5f5f4] ${
        active
          ? 'bg-white dark:bg-[#17171a] text-[#171717] dark:text-[#f5f5f4] border-neutral-300 dark:border-neutral-700 hover:border-[#171717] dark:hover:border-[#f5f5f4]'
          : 'bg-[#FAFAFA] dark:bg-[#141416] text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:text-[#171717] dark:hover:text-[#f5f5f4]'
      }`}
    >
      <span
        className="relative inline-flex items-end gap-[2.5px] h-3.5 w-4 justify-center"
        aria-hidden="true"
      >
        {active ? (
          <>
            <span
              className={`w-[2px] h-full rounded-full ${
                isPlaying ? 'bg-[#BE123C] dark:bg-[#FB7185] eq-bar' : 'bg-[#171717] dark:bg-[#f5f5f4] eq-bar'
              }`}
              style={{ animationDelay: '0ms', animationDuration: isPlaying ? '0.6s' : '1.4s' }}
            />
            <span
              className={`w-[2px] h-full rounded-full ${
                isPlaying ? 'bg-[#BE123C] dark:bg-[#FB7185] eq-bar' : 'bg-[#171717] dark:bg-[#f5f5f4] eq-bar'
              }`}
              style={{ animationDelay: '160ms', animationDuration: isPlaying ? '0.6s' : '1.4s' }}
            />
            <span
              className={`w-[2px] h-full rounded-full ${
                isPlaying ? 'bg-[#BE123C] dark:bg-[#FB7185] eq-bar' : 'bg-[#171717] dark:bg-[#f5f5f4] eq-bar'
              }`}
              style={{ animationDelay: '320ms', animationDuration: isPlaying ? '0.6s' : '1.4s' }}
            />
            <span
              className={`w-[2px] h-full rounded-full ${
                isPlaying ? 'bg-[#BE123C] dark:bg-[#FB7185] eq-bar' : 'bg-[#171717] dark:bg-[#f5f5f4] eq-bar'
              }`}
              style={{ animationDelay: '100ms', animationDuration: isPlaying ? '0.6s' : '1.4s' }}
            />
          </>
        ) : (
          <>
            <span className="w-[2px] h-1 bg-neutral-400 dark:bg-neutral-500 rounded-full" />
            <span className="w-[2px] h-1 bg-neutral-400 dark:bg-neutral-500 rounded-full" />
            <span className="w-[2px] h-1 bg-neutral-400 dark:bg-neutral-500 rounded-full" />
            <span className="w-[2px] h-1 bg-neutral-400 dark:bg-neutral-500 rounded-full" />
            <span className="absolute inset-x-0 top-1/2 h-[1.5px] bg-neutral-500 dark:bg-neutral-400 -rotate-18" />
          </>
        )}
      </span>

      {showLabel && (
        <span className="hidden md:inline uppercase tracking-wider text-[11px]">
          {active ? 'Sound On' : 'Muted'}
        </span>
      )}
    </button>
  );
};
