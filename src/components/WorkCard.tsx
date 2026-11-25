import React from 'react';
import { Bookmark, Music } from 'lucide-react';
import { MediaWork, SoundMode } from '../types/cinema';
import { REAL_MEDIA } from '../data/realMedia';
import { PosterArtwork } from './PosterArtwork';

interface WorkCardProps {
  work: MediaWork;
  indexNumber: number;
  totalCount: number;
  isHovered: boolean;
  isSaved: boolean;
  soundMode: SoundMode;
  isAudioUnlocked: boolean;
  variantClass?: string;
  aspectClass?: string;
  onHoverStart: (work: MediaWork) => void;
  onHoverEnd: () => void;
  onSelectWork: (work: MediaWork) => void;
  onToggleSave: (workId: string) => void;
  onUnlockAudio: (work: MediaWork) => void;
}

export const WorkCard: React.FC<WorkCardProps> = ({
  work,
  indexNumber,
  totalCount,
  isHovered,
  isSaved,
  soundMode,
  isAudioUnlocked,
  variantClass = '',
  aspectClass = 'aspect-[3/4]',
  onHoverStart,
  onHoverEnd,
  onSelectWork,
  onToggleSave,
  onUnlockAudio,
}) => {
  const paddedIndex = String(indexNumber).padStart(3, '0');
  const paddedTotal = String(totalCount).padStart(3, '0');
  const media = REAL_MEDIA[work.id];
  const songTitle = media?.trackTitle || work.motif.themeTitle;
  const artistName = media?.artistName || work.motif.composer;

  const financialHeadline =
    work.format === 'Film'
      ? work.financials.worldwideGrossMillions > 0
        ? `$${work.financials.worldwideGrossMillions.toFixed(0)}M`
        : `$${work.financials.budgetMillions}M Est.`
      : work.financials.peakViewersMillions
      ? `${work.financials.peakViewersMillions.toFixed(1)}M Viewers`
      : `$${work.financials.budgetPerEpisodeMillions ?? 8}M/ep`;

  return (
    <article
      className={`group flex flex-col transition-transform duration-300 ease-out hover:-translate-y-1 ${variantClass}`}
      onMouseEnter={() => onHoverStart(work)}
      onMouseLeave={onHoverEnd}
    >
      {/* Minimalist Archival Numbering Header */}
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
        <span>
          {paddedIndex} / {paddedTotal}
        </span>
        <div className="flex items-center gap-2">
          <span>Critics {work.criticScore}%</span>
          <button
            type="button"
            onClick={() => onToggleSave(work.id)}
            aria-label={isSaved ? `Remove ${work.title} from Watchlist` : `Save ${work.title} to Watchlist`}
            className={`p-1 transition-colors cursor-pointer ${
              isSaved
                ? 'text-[#BE123C] dark:text-[#FB7185]'
                : 'text-neutral-400 dark:text-neutral-500 hover:text-[#171717] dark:hover:text-[#f5f5f4]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      {/* Organic Poster Mat */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelectWork(work)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectWork(work);
          }
        }}
        className={`relative ${aspectClass} w-full overflow-hidden bg-[#FAFAFA] dark:bg-[#17171a] p-1.5 border border-neutral-200 dark:border-neutral-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-[#f5f5f4]`}
      >
        <div className="relative w-full h-full overflow-hidden">
          <PosterArtwork
            workId={work.id}
            title={work.title}
            artSpec={work.artSpec}
          />

          {/* Measured Hover Scrim revealing Theme Track & Composer */}
          <div
            className={`absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-black/15 flex flex-col justify-between p-4 transition-opacity duration-200 ${
              isHovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-white/90">
              <span className="font-mono tracking-wider uppercase truncate">
                {work.motif.musicalKey} · {work.motif.bpm} BPM
              </span>
              {soundMode === 'on' && (
                <span className="flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
                  <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '0ms' }} />
                  <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '150ms' }} />
                  <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '300ms' }} />
                  <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '90ms' }} />
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-serif text-base font-semibold leading-snug text-white line-clamp-2">
                {songTitle}
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] text-stone-300">
                <span className="truncate">{artistName}</span>
                {!isAudioUnlocked && soundMode === 'on' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUnlockAudio(work);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-[#BE123C] text-white rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Music className="w-3 h-3" />
                    Play Song
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Editorial Typography Caption Below */}
      <div className="mt-3 space-y-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-xl xl:text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
            <button
              type="button"
              onClick={() => onSelectWork(work)}
              className="text-left hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              {work.title}
            </button>
          </h3>
          <span className="font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums shrink-0">
            {work.year}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span className="truncate">
            {work.directorName} · {work.genres[0]}
          </span>
          <span className="font-mono text-[11px] text-stone-700 dark:text-stone-300 tabular-nums shrink-0">
            {financialHeadline}
          </span>
        </div>
      </div>
    </article>
  );
};
