import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Bookmark, Music, Play, Square, X, ArrowUpRight } from 'lucide-react';
import { MediaWork, UserReviewEntry } from '../types/cinema';
import { REAL_MEDIA } from '../data/realMedia';
import { PosterArtwork } from './PosterArtwork';
import { ACTORS } from '../data/actors';

interface WorkDossierModalProps {
  work: MediaWork | null;
  isSaved: boolean;
  isNotified: boolean;
  userReview?: UserReviewEntry;
  isAuditionPlaying: boolean;
  onClose: () => void;
  onToggleSave: (workId: string) => void;
  onToggleNotify: (workId: string) => void;
  onSaveUserReview: (workId: string, rating: number, note: string) => void;
  onPlayTheme: (work: MediaWork) => void;
  onStopAudio: () => void;
  onJumpToDirector: (directorId: string) => void;
  onJumpToActor: (actorId: string) => void;
}

export const WorkDossierModal: React.FC<WorkDossierModalProps> = ({
  work,
  isSaved,
  isNotified,
  userReview,
  isAuditionPlaying,
  onClose,
  onToggleSave,
  onToggleNotify,
  onSaveUserReview,
  onPlayTheme,
  onStopAudio,
  onJumpToDirector,
  onJumpToActor,
}) => {
  const [rating, setRating] = useState<number>(userReview?.rating ?? 9);
  const [note, setNote] = useState<string>(userReview?.note ?? '');
  const [savedNotice, setSavedNotice] = useState(false);
  const [storyOpen, setStoryOpen] = useState(true);

  useEffect(() => {
    setStoryOpen(true);
  }, [work?.id]);

  useEffect(() => {
    if (work) {
      setRating(userReview?.rating ?? 9);
      setNote(userReview?.note ?? '');
      setSavedNotice(false);
    }
  }, [work, userReview]);

  useEffect(() => {
    if (!work) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [work, onClose]);

  if (!work) return null;

  const isUpcoming = work.status === 'Upcoming 2026–2027';
  const media = REAL_MEDIA[work.id];
  const songTitle = media?.trackTitle || work.motif.themeTitle;
  const artistName = media?.artistName || work.motif.composer;

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUserReview(work.id, rating, note.trim());
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-title"
      onClick={onClose}
    >
      <div
        className="modal-panel-enter w-full max-w-5xl bg-white dark:bg-[#141416] border border-neutral-300 dark:border-neutral-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Dossier Bar */}
        <div className="px-6 py-4 bg-white dark:bg-[#141416] border-b border-stone-200 dark:border-neutral-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-neutral-400 min-w-0">
            <span className="font-mono text-stone-800 dark:text-stone-200">{work.accessionNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {work.format} · {work.releaseDateLabel} · {work.runtimeOrSeasons}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isUpcoming && (
              <button
                type="button"
                onClick={() => onToggleNotify(work.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                  isNotified
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                    : 'bg-white dark:bg-[#1c1c20] text-stone-800 dark:text-stone-200 border-stone-300 dark:border-neutral-700 hover:border-[#BE123C]'
                }`}
              >
                {isNotified ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                <span>{isNotified ? 'Alert Set' : 'Notify Me'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(work.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#BE123C] text-white border-[#BE123C]'
                  : 'bg-white dark:bg-[#1c1c20] text-stone-800 dark:text-stone-200 border-stone-300 dark:border-neutral-700 hover:border-stone-900 dark:hover:border-stone-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'In Watchlist' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dossier"
              className="p-2 text-stone-500 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Two-Column Dossier Body */}
        <div className="overflow-y-auto p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Poster + Soundtrack Song Deck */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <div className="aspect-[3/4] w-full bg-white dark:bg-[#0c0c0d] border border-stone-200 dark:border-neutral-800 p-2 rounded-sm">
                <PosterArtwork
                  workId={work.id}
                  title={work.title}
                  artSpec={work.artSpec}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-neutral-400">
                <span className="font-mono">{work.artSpec.plateCode}</span>
                <span>{work.year} · {work.format}</span>
              </div>
            </div>

            {/* Interactive Soundtrack Song Deck */}
            <div className="p-4 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-md space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
                  Signature Theme &amp; Song
                </p>
                <span className="font-mono text-[11px] text-stone-500 dark:text-neutral-400">
                  {work.motif.musicalKey} · {work.motif.bpm} BPM
                </span>
              </div>

              <div>
                <p className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {songTitle}
                </p>
                <p className="text-xs text-stone-600 dark:text-neutral-400">
                  {artistName}
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400 leading-relaxed">
                  {work.motif.instrumentNote}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isAuditionPlaying ? (
                  <button
                    type="button"
                    onClick={onStopAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded hover:bg-stone-800 dark:hover:bg-stone-200 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Stop Song
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPlayTheme(work)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#BE123C] text-white rounded hover:bg-[#9F1239] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Play Theme Song
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-neutral-800">
                <p className="font-serif italic text-base text-stone-900 dark:text-stone-100 leading-snug">
                  “{work.dialogue.quote}”
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">
                  — {work.dialogue.speaker} · {work.dialogue.sceneContext}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Monograph, Cast, Box Office & Reviews */}
          <div className="lg:col-span-7 space-y-7">
            <div>
              <p className="text-xs text-[#BE123C] dark:text-[#FB7185] font-medium">
                {work.status} · {work.genres.join(' / ')}
              </p>
              <h2 id="dossier-title" className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
                {work.title}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-neutral-400">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToDirector(work.directorId);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-stone-900 dark:text-stone-100 hover:text-[#BE123C] dark:hover:text-[#FB7185] underline underline-offset-2 cursor-pointer"
                >
                  <span>Directed / Created by {work.directorName}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <span aria-hidden="true">·</span>
                <span>Cinematography: {work.cinematographer}</span>
              </div>

              {/* Collapsible Story & Curatorial Essay Accordion */}
              <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setStoryOpen((o) => !o)}
                  aria-expanded={storyOpen}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs uppercase tracking-widest font-medium text-[#171717] dark:text-[#f5f5f4]"
                >
                  <span>Story &amp; Curatorial Monograph</span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">[</span>
                    <span>{storyOpen ? '-' : '+'}</span>
                    <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1">]</span>
                  </span>
                </button>
                <div
                  className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    storyOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300 max-w-prose">
                      {work.synopsis}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 bg-[#FAFAFA] dark:bg-[#1a1a1e] border border-neutral-200 dark:border-neutral-800 p-3.5">
                      <span className="font-semibold text-[#171717] dark:text-[#f5f5f4]">Curatorial Note:</span> {work.curatorialNote}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Financial & Reception Ledger */}
            <div className="pt-5 border-t border-stone-200 dark:border-neutral-800">
              <h3 className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
                Box Office &amp; Reception Ledger
              </h3>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 p-4 rounded-md tabular-nums">
                <div>
                  <p className="text-[11px] text-stone-500 dark:text-neutral-400">
                    {work.format === 'Film' ? 'Prod. Budget' : 'Total Budget'}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-stone-900 dark:text-stone-100">
                    ${work.financials.budgetMillions}M
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-500 dark:text-neutral-400">
                    {work.format === 'Film' ? 'Worldwide Gross' : 'Peak Viewers'}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-stone-900 dark:text-stone-100">
                    {work.format === 'Film'
                      ? work.financials.worldwideGrossMillions > 0
                        ? `$${work.financials.worldwideGrossMillions.toFixed(1)}M`
                        : 'Upcoming'
                      : `${work.financials.peakViewersMillions ?? 12}M`}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-500 dark:text-neutral-400">Critics Score</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#BE123C] dark:text-[#FB7185]">
                    {work.criticScore}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-500 dark:text-neutral-400">Audience Score</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-stone-900 dark:text-stone-100">
                    {work.audienceScore}%
                  </p>
                </div>
              </div>
              <p className="mt-2 text-xs text-stone-600 dark:text-neutral-400">
                <span className="font-medium text-stone-900 dark:text-stone-100">Honors &amp; Milestones:</span>{' '}
                {work.financials.awardsSummary}
                {work.financials.openingWeekendMillions
                  ? ` · Opening Weekend: $${work.financials.openingWeekendMillions}M`
                  : ''}
                {work.financials.domesticGrossMillions
                  ? ` · Domestic: $${work.financials.domesticGrossMillions}M`
                  : ''}
              </p>
            </div>

            {/* Principal Cast (Clickable to Actor Filmographies) */}
            <div className="pt-5 border-t border-stone-200 dark:border-neutral-800">
              <h3 className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
                Principal Cast &amp; Characters
              </h3>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {work.cast.map((member) => {
                  const matchedActor = ACTORS.find(
                    (a) => a.name.toLowerCase() === member.actor.toLowerCase()
                  );
                  return (
                    <div
                      key={member.actor}
                      className="p-3.5 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {matchedActor ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToActor(matchedActor.id);
                            }}
                            className="font-medium text-sm text-stone-900 dark:text-stone-100 hover:text-[#BE123C] dark:hover:text-[#FB7185] underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer text-left"
                          >
                            <span>{member.actor}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="font-medium text-sm text-stone-900 dark:text-stone-100">
                            {member.actor}
                          </span>
                        )}
                        <span className="text-xs text-[#BE123C] dark:text-[#FB7185] font-medium truncate">
                          {member.role}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600 dark:text-neutral-400 leading-snug">{member.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Critical Reviews & User Review Submission */}
            <div className="pt-5 border-t border-stone-200 dark:border-neutral-800 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
                Critical Consensus &amp; Reviews
              </h3>
              <p className="text-sm text-stone-800 dark:text-stone-200 italic">“{work.consensus}”</p>

              <div className="space-y-3">
                {work.reviews.map((rev) => (
                  <div
                    key={rev.publication}
                    className="p-3.5 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-sm flex flex-col gap-1"
                  >
                    <p className="text-xs text-stone-700 dark:text-neutral-300 leading-relaxed">“{rev.quote}”</p>
                    <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-neutral-400">
                      <span>
                        {rev.critic} · <span className="font-medium text-stone-800 dark:text-stone-200">{rev.publication}</span>
                      </span>
                      <span className="font-mono font-medium text-stone-900 dark:text-stone-100">{rev.score}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Personal Archival Review Form */}
              <form
                onSubmit={handleSubmitReview}
                className="p-4 bg-white dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-md space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="user-rating" className="text-xs font-medium text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FB7185]" />
                    Your Screening Note &amp; Rating
                  </label>
                  <span className="font-mono text-xs text-stone-700 dark:text-neutral-300 tabular-nums">
                    {rating} / 10
                  </span>
                </div>

                <input
                  id="user-rating"
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full accent-[#BE123C] cursor-pointer"
                />

                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Record your reflection on direction, cast, or score..."
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#0c0c0d] border border-stone-300 dark:border-neutral-700 rounded-sm text-stone-900 dark:text-stone-100 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-[#BE123C]"
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-emerald-700 dark:text-emerald-400">
                    {savedNotice ? 'Note saved to your Watchlist.' : ''}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded hover:bg-[#BE123C] dark:hover:bg-[#FB7185] transition-colors cursor-pointer"
                  >
                    Save Review Note
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
