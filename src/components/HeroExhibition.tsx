import React from 'react';
import { ArrowDown } from 'lucide-react';
import { SoundMode } from '../types/cinema';
import { AuditionStatus } from '../audio/soundEngine';
import { MusicWaveToggle } from './MusicWaveToggle';

interface HeroExhibitionProps {
  totalWorks: number;
  totalBoxOfficeBillions: number;
  soundMode: SoundMode;
  onToggleSound: () => void;
  audition: AuditionStatus;
  upcomingCount: number;
  onBrowseCatalog?: () => void;
}

export const HeroExhibition: React.FC<HeroExhibitionProps> = ({
  totalWorks,
  totalBoxOfficeBillions,
  soundMode,
  onToggleSound,
  audition,
  upcomingCount,
  onBrowseCatalog,
}) => {
  return (
    <section id="top" className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#050507] transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Typographic Column */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs tracking-widest uppercase text-neutral-500 dark:text-neutral-400 font-medium">
                <span className="font-mono text-[#171717] dark:text-[#f5f5f4] tabular-nums">001 — {String(totalWorks).padStart(3, '0')}</span>
                <span aria-hidden="true"> · </span>
                Illustrated Cinema &amp; Television Monograph
              </p>
              <h1 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] font-semibold text-[#171717] dark:text-[#f5f5f4] tracking-tight">
                An illustrated archive of cinema, craft, and score.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-neutral-600 dark:text-neutral-400 max-w-xl">
                Explore {totalWorks} curated feature films, acclaimed television series, and upcoming 2026–2027 releases—complete with full cast filmographies, box office ledgers, director studies, and live soundtrack hover playback.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-wider font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Browse the Archive
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>

                <MusicWaveToggle
                  soundMode={soundMode}
                  isPlaying={audition.isPlayingMusic}
                  onToggle={onToggleSound}
                />
              </div>
            </div>

            {/* Live Soundtrack Status Strip */}
            <div className="mt-8 pt-5 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
              <div className="min-w-0">
                {audition.activeWorkTitle ? (
                  <p className="truncate text-[#171717] dark:text-[#f5f5f4]">
                    <span className="font-medium">Playing:</span> {audition.activeWorkTitle} —{' '}
                    <span className="italic">{audition.activeThemeTitle}</span> ({audition.activeComposer})
                  </p>
                ) : (
                  <p>
                    Hover any film or series poster to play its theme or signature song.
                  </p>
                )}
              </div>
              <div className="flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
                {audition.levels.slice(0, 8).map((lvl, idx) => (
                  <span
                    key={idx}
                    className="w-0.5 bg-[#171717] dark:bg-[#f5f5f4] transition-transform duration-100"
                    style={{
                      height: '100%',
                      transform: `scaleY(${audition.isPlayingMusic ? lvl : 0.2})`,
                      transformOrigin: 'bottom',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Exhibition Plate */}
          <div className="lg:col-span-6 flex">
            <div className="w-full bg-[#FAFAFA] dark:bg-[#17171a] border border-neutral-200 dark:border-neutral-800 p-3 flex flex-col">
              <div className="relative flex-1 min-h-[300px] overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                <img
                  src="/src/assets/images/hero_cinema_exhibition_1795454003852.jpg"
                  alt="Editorial screenprint illustration of a 35mm cinema projection beam inside a quiet architectural theater hall"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                <span className="font-serif italic">
                  Fig. 01 — Projection Hall Study, 35mm Archival Print
                </span>
                <span className="font-mono">PLATE 00</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Archive Strip */}
        <div className="mt-10 pt-8 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Curated Works</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-[#171717] dark:text-[#f5f5f4] tabular-nums">
              {totalWorks} Titles
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">Films, prestige series &amp; premieres</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Global Box Office</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-[#171717] dark:text-[#f5f5f4] tabular-nums">
              ${totalBoxOfficeBillions.toFixed(1)}B+
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">Combined theatrical gross &amp; ROI</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Creators &amp; Cast</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-[#171717] dark:text-[#f5f5f4] tabular-nums">
              26 Profiles
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">Clickable full filmographies</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Release Calendar</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-[#171717] dark:text-[#f5f5f4] tabular-nums">
              {upcomingCount} Upcoming
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">2026–2027 slate with alerts</p>
          </div>
        </div>
      </div>
    </section>
  );
};
