import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Bookmark,
  Check,
  Clock,
  Copy,
  Shuffle,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { MediaWork, UserReviewEntry } from '../types/cinema';
import { PosterArtwork } from './PosterArtwork';

type RuntimeBucket = 'all' | 'short' | 'feature' | 'series';
type VibeFilter = 'all' | 'tension' | 'cosmic' | 'emotion' | 'whimsy' | 'acclaimed';

interface WatchGuideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  allWorks: MediaWork[];
  savedWorks: MediaWork[];
  notifiedWorks: MediaWork[];
  watchlistIds: string[];
  userReviews: Record<string, UserReviewEntry>;
  playingWorkId: string | null;
  onSelectWork: (work: MediaWork) => void;
  onToggleSave: (workId: string) => void;
  onToggleNotify: (workId: string) => void;
  onPlayTheme: (work: MediaWork) => void;
  onStopAudio: () => void;
}

function formatCreditsTime(runtimeMinutes: number): string {
  const safeMins = runtimeMinutes > 0 ? runtimeMinutes : 120;
  const end = new Date(Date.now() + safeMins * 60_000);
  return end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export const WatchGuideDrawer: React.FC<WatchGuideDrawerProps> = ({
  isOpen,
  onClose,
  allWorks,
  savedWorks,
  notifiedWorks,
  watchlistIds,
  userReviews,
  playingWorkId,
  onSelectWork,
  onToggleSave,
  onToggleNotify,
  onPlayTheme,
  onStopAudio,
}) => {
  const [activeTab, setActiveTab] = useState<'picker' | 'watchlist'>('picker');
  const [runtimeBucket, setRuntimeBucket] = useState<RuntimeBucket>('all');
  const [vibe, setVibe] = useState<VibeFilter>('all');
  const [hideRated, setHideRated] = useState(false);
  const [pickSeed, setPickSeed] = useState(0);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const matchingPool = useMemo(() => {
    return allWorks.filter((w) => {
      if (w.status === 'Upcoming 2026–2027') return false;
      if (hideRated && userReviews[w.id]) return false;

      if (runtimeBucket === 'series' && w.format !== 'Series') return false;
      if (runtimeBucket === 'short' && (w.format !== 'Film' || w.runtimeMinutes > 119)) return false;
      if (runtimeBucket === 'feature' && (w.format !== 'Film' || w.runtimeMinutes < 120)) return false;

      const genresLower = w.genres.map((g) => g.toLowerCase());
      if (vibe === 'tension') {
        return genresLower.some((g) =>
          ['thriller', 'psychological thriller', 'crime', 'neo-noir', 'mystery', 'horror', 'folk horror', 'espionage'].includes(g)
        );
      }
      if (vibe === 'cosmic') {
        return genresLower.some((g) => ['sci-fi', 'epic', 'adventure', 'fantasy'].includes(g));
      }
      if (vibe === 'emotion') {
        return genresLower.some((g) => ['drama', 'romance', 'period drama', 'art house', 'coming of age', 'family'].includes(g));
      }
      if (vibe === 'whimsy') {
        return genresLower.some((g) => ['comedy', 'animation', 'music', 'capers', 'satire', 'musical'].includes(g));
      }
      if (vibe === 'acclaimed') {
        return w.criticScore >= 90;
      }
      return true;
    });
  }, [allWorks, runtimeBucket, vibe, hideRated, userReviews]);

  const recommendedWork = useMemo(() => {
    if (matchingPool.length === 0) return null;
    const idx = Math.abs(pickSeed * 37 + runtimeBucket.length * 11 + vibe.length * 7) % matchingPool.length;
    return matchingPool[idx] ?? matchingPool[0];
  }, [matchingPool, pickSeed, runtimeBucket, vibe]);

  const ratingEntries = useMemo(() => Object.values(userReviews), [userReviews]);
  const averagePersonalRating = useMemo(() => {
    if (ratingEntries.length === 0) return null;
    const sum = ratingEntries.reduce((acc, r) => acc + r.rating, 0);
    return (sum / ratingEntries.length).toFixed(1);
  }, [ratingEntries]);

  const totalHours = (savedWorks.reduce((acc, w) => acc + w.runtimeMinutes, 0) / 60).toFixed(1);

  if (!isOpen) return null;

  const handleShuffle = () => {
    setPickSeed((s) => s + 1);
  };

  const handlePickFromSaved = () => {
    if (savedWorks.length === 0) return;
    const pick = savedWorks[Math.floor(Math.random() * savedWorks.length)];
    if (pick) {
      onClose();
      onSelectWork(pick);
    }
  };

  const buildPlainTextSchedule = () => {
    const lines = [
      `CELLULOID FOLIO — PERSONAL WATCHLIST (${new Date().toLocaleDateString()})`,
      '',
      `SAVED QUEUE (${savedWorks.length} titles · ${totalHours} hrs):`,
      ...savedWorks.map((w, i) => {
        const rev = userReviews[w.id];
        const ratingPart = rev ? ` | Your Rating: ${rev.rating}/10` : '';
        return `${i + 1}. ${w.title} (${w.year}) — Dir. ${w.directorName} · ${w.runtimeOrSeasons}${ratingPart}`;
      }),
    ];
    if (notifiedWorks.length > 0) {
      lines.push('', `UPCOMING RELEASE ALERTS (${notifiedWorks.length}):`);
      notifiedWorks.forEach((w) => {
        lines.push(`- ${w.title} — ${w.releaseDateLabel}`);
      });
    }
    return lines.join('\n');
  };

  const handleCopyWatchlist = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSchedule());
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      setCopiedNotice(false);
    }
  };

  const isRecommendedSaved = recommendedWork ? watchlistIds.includes(recommendedWork.id) : false;
  const isRecommendedPlaying = Boolean(recommendedWork && playingWorkId === recommendedWork.id);

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Tonight's Watch Picker and Watchlist"
      onClick={onClose}
    >
      <aside
        className="drawer-slide-enter w-full max-w-lg bg-white dark:bg-[#141416] h-full border-l border-stone-200 dark:border-neutral-800 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-white dark:bg-[#141416] border-b border-stone-200 dark:border-neutral-800 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-stone-500 dark:text-neutral-400">
              {allWorks.length}-Title Archive Concierge
            </p>
            <h2 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
              Watch Picker &amp; Watchlist
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Watch Picker"
            className="p-2 text-stone-500 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 py-3 border-b border-stone-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#18181b]">
          <div className="grid grid-cols-2 gap-1 p-1 bg-stone-200/70 dark:bg-[#111113] rounded-md">
            <button
              type="button"
              onClick={() => setActiveTab('picker')}
              className={`px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'picker'
                  ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              What to Watch
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('watchlist')}
              className={`px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'watchlist'
                  ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              My Watchlist ({savedWorks.length})
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'picker' ? (
            <>
              {/* Runtime Filter */}
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider font-medium text-stone-500 dark:text-neutral-400">
                  1. How much time do you have?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Any Length' },
                      { id: 'short', label: 'Under 2 hrs' },
                      { id: 'feature', label: '2–3+ hrs' },
                      { id: 'series', label: 'Series' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setRuntimeBucket(opt.id);
                        setPickSeed(0);
                      }}
                      className={`px-3 py-2 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        runtimeBucket === opt.id
                          ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                          : 'bg-white dark:bg-[#1a1a1e] text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-neutral-800 hover:border-stone-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mood Filter */}
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider font-medium text-stone-500 dark:text-neutral-400">
                  2. What mood fits tonight?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Moods' },
                      { id: 'tension', label: 'Tension & Noir' },
                      { id: 'cosmic', label: 'Sci-Fi & Epic' },
                      { id: 'emotion', label: 'Drama & Romance' },
                      { id: 'whimsy', label: 'Comedy & Anim.' },
                      { id: 'acclaimed', label: '90%+ Critics' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setVibe(opt.id);
                        setPickSeed(0);
                      }}
                      className={`px-3 py-2 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        vibe === opt.id
                          ? 'bg-[#BE123C] dark:bg-[#FB7185] text-white dark:text-stone-950 border-[#BE123C] dark:border-[#FB7185]'
                          : 'bg-white dark:bg-[#1a1a1e] text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-neutral-800 hover:border-stone-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="pt-1 inline-flex items-center gap-2 text-xs text-stone-600 dark:text-neutral-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hideRated}
                    onChange={(e) => {
                      setHideRated(e.target.checked);
                      setPickSeed(0);
                    }}
                    className="accent-[#BE123C] cursor-pointer"
                  />
                  <span>Skip titles I already rated ({ratingEntries.length})</span>
                </label>
              </div>

              {/* Recommended Match */}
              <div className="pt-4 border-t border-stone-200 dark:border-neutral-800">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-neutral-400 mb-3">
                  <span className="uppercase tracking-wider font-medium">Recommended Screening</span>
                  <span className="font-mono tabular-nums">{matchingPool.length} matches</span>
                </div>

                {!recommendedWork ? (
                  <div className="p-6 border border-dashed border-stone-300 dark:border-neutral-700 rounded-md text-center space-y-2">
                    <p className="text-sm text-stone-700 dark:text-neutral-300">
                      No films match that exact combination.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRuntimeBucket('all');
                        setVibe('all');
                        setHideRated(false);
                      }}
                      className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185] underline underline-offset-2 cursor-pointer"
                    >
                      Reset picker filters
                    </button>
                  </div>
                ) : (
                  <div className="border border-stone-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#1a1a1e] rounded-md p-4 space-y-4">
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectWork(recommendedWork);
                        }}
                        className="w-24 aspect-[3/4] shrink-0 overflow-hidden rounded-xs border border-stone-200 dark:border-neutral-800 cursor-pointer"
                      >
                        <PosterArtwork
                          workId={recommendedWork.id}
                          title={recommendedWork.title}
                          artSpec={recommendedWork.artSpec}
                        />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-[11px] font-mono text-stone-500 dark:text-neutral-400 tabular-nums">
                          {recommendedWork.year} · {recommendedWork.format} · {recommendedWork.criticScore}% Critics
                        </p>
                        <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
                          {recommendedWork.title}
                        </h3>
                        <p className="text-xs text-stone-600 dark:text-neutral-400">
                          Dir. {recommendedWork.directorName} · {recommendedWork.genres.slice(0, 3).join(' / ')}
                        </p>
                        <p className="text-xs text-stone-700 dark:text-neutral-300 leading-relaxed line-clamp-3 pt-1">
                          {recommendedWork.synopsis}
                        </p>
                      </div>
                    </div>

                    {/* Credits Roll Time Calculator */}
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 rounded text-xs">
                      <span className="inline-flex items-center gap-1.5 text-stone-600 dark:text-neutral-400">
                        <Clock className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FB7185]" />
                        {recommendedWork.runtimeOrSeasons}
                      </span>
                      <span className="font-mono text-stone-900 dark:text-stone-100 tabular-nums">
                        {recommendedWork.format === 'Film'
                          ? `Press play now · Ends ${formatCreditsTime(recommendedWork.runtimeMinutes)}`
                          : 'First Episode ~55m'}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          isRecommendedPlaying ? onStopAudio() : onPlayTheme(recommendedWork)
                        }
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-[#141416] border border-stone-300 dark:border-neutral-700 text-stone-800 dark:text-stone-200 rounded hover:border-stone-900 dark:hover:border-stone-200 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FB7185]" />
                        <span>{isRecommendedPlaying ? 'Stop Theme' : 'Play Theme'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSave(recommendedWork.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border rounded transition-colors cursor-pointer ${
                          isRecommendedSaved
                            ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                            : 'bg-white dark:bg-[#141416] border-stone-300 dark:border-neutral-700 text-stone-800 dark:text-stone-200 hover:border-stone-900 dark:hover:border-stone-200'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{isRecommendedSaved ? 'In Watchlist' : 'Save to Watchlist'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleShuffle}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-white dark:bg-[#141416] border border-stone-300 dark:border-neutral-700 text-stone-900 dark:text-stone-100 rounded hover:border-[#BE123C] transition-colors cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Shuffle Another</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectWork(recommendedWork);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717] rounded hover:bg-[#BE123C] dark:hover:bg-[#FB7185] transition-colors cursor-pointer"
                      >
                        <span>Open Dossier</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Personal Taste Summary */}
              <div className="grid grid-cols-3 gap-3 p-3.5 bg-[#FAFAFA] dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-md tabular-nums">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Saved</p>
                  <p className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {savedWorks.length}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Watch Time</p>
                  <p className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {totalHours}h
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Your Avg</p>
                  <p className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {averagePersonalRating ? `${averagePersonalRating}/10` : '—'}
                  </p>
                </div>
              </div>

              {/* Saved Queue */}
              <div>
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-neutral-400 pb-3 border-b border-stone-200 dark:border-neutral-800">
                  <span className="uppercase tracking-wider font-medium">
                    Saved Watchlist ({savedWorks.length})
                  </span>
                  {savedWorks.length > 1 && (
                    <button
                      type="button"
                      onClick={handlePickFromSaved}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#BE123C] dark:text-[#FB7185] hover:underline cursor-pointer"
                    >
                      <Shuffle className="w-3 h-3" />
                      Pick from Queue
                    </button>
                  )}
                </div>

                {savedWorks.length === 0 ? (
                  <p className="mt-4 text-xs text-stone-500 dark:text-neutral-400 leading-relaxed">
                    Your watchlist is empty. Bookmark any film or use the Watch Picker tab to queue titles for tonight.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {savedWorks.map((work) => {
                      const review = userReviews[work.id];
                      return (
                        <div
                          key={work.id}
                          className="flex gap-3 p-3 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-sm"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectWork(work);
                            }}
                            className="w-14 aspect-[3/4] shrink-0 overflow-hidden rounded-xs cursor-pointer"
                          >
                            <PosterArtwork workId={work.id} title={work.title} artSpec={work.artSpec} />
                          </button>

                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectWork(work);
                              }}
                              className="font-serif text-base font-semibold text-stone-900 dark:text-stone-100 hover:text-[#BE123C] dark:hover:text-[#FB7185] text-left truncate block w-full cursor-pointer"
                            >
                              {work.title}
                            </button>
                            <p className="text-xs text-stone-500 dark:text-neutral-400 truncate">
                              {work.year} · {work.directorName} · {work.runtimeOrSeasons}
                            </p>
                            {review && (
                              <p className="mt-1 text-xs text-stone-700 dark:text-neutral-300 line-clamp-2">
                                Your Rating ({review.rating}/10): {review.note || 'Logged'}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleSave(work.id)}
                            aria-label={`Remove ${work.title}`}
                            className="p-1.5 text-stone-400 dark:text-neutral-500 hover:text-[#BE123C] dark:hover:text-[#FB7185] self-start cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Release Alerts */}
              <div>
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-neutral-400 pb-3 border-b border-stone-200 dark:border-neutral-800">
                  <span className="uppercase tracking-wider font-medium flex items-center gap-1.5">
                    <BellRing className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FB7185]" />
                    Upcoming Release Alerts ({notifiedWorks.length})
                  </span>
                </div>

                {notifiedWorks.length === 0 ? (
                  <p className="mt-4 text-xs text-stone-500 dark:text-neutral-400">
                    No 2026–2027 release reminders active yet. Enable reminders in Slate &amp; Ledger.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {notifiedWorks.map((work) => (
                      <div
                        key={work.id}
                        className="p-3 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-sm flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">{work.title}</p>
                          <p className="text-xs text-[#BE123C] dark:text-[#FB7185]">{work.releaseDateLabel}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleNotify(work.id)}
                          className="text-xs text-stone-500 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Action */}
        <div className="p-4 bg-white dark:bg-[#141416] border-t border-stone-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={handleCopyWatchlist}
            disabled={savedWorks.length === 0 && notifiedWorks.length === 0}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded hover:bg-[#BE123C] dark:hover:bg-[#FB7185] disabled:opacity-40 transition-colors cursor-pointer"
          >
            {copiedNotice ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedNotice ? 'Copied Watchlist' : 'Copy Watchlist'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
