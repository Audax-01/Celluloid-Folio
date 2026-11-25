import React, { useMemo, useState } from 'react';
import { Bell, BellRing, Calendar } from 'lucide-react';
import { MediaWork } from '../types/cinema';
import { PosterArtwork } from './PosterArtwork';

interface UpcomingReleasesSectionProps {
  works: MediaWork[];
  notifiedIds: string[];
  onToggleNotify: (workId: string) => void;
  onSelectWork: (work: MediaWork) => void;
  onHoverStart: (work: MediaWork) => void;
  onHoverEnd: () => void;
}

export const UpcomingReleasesSection: React.FC<UpcomingReleasesSectionProps> = ({
  works,
  notifiedIds,
  onToggleNotify,
  onSelectWork,
  onHoverStart,
  onHoverEnd,
}) => {
  const upcomingWorks = useMemo(
    () => works.filter((w) => w.status === 'Upcoming 2026–2027' || w.status === 'New Release 2026'),
    [works]
  );

  const months = useMemo(() => {
    const set = new Set<string>();
    upcomingWorks.forEach((w) => {
      if (w.releaseMonth) set.add(w.releaseMonth);
    });
    return ['All Months', ...Array.from(set)];
  }, [upcomingWorks]);

  const genres = useMemo(() => {
    const set = new Set<string>();
    upcomingWorks.forEach((w) => w.genres.forEach((g) => set.add(g)));
    return ['All Genres', ...Array.from(set)];
  }, [upcomingWorks]);

  const [selectedMonth, setSelectedMonth] = useState('All Months');
  const [selectedGenre, setSelectedGenre] = useState('All Genres');

  const filtered = useMemo(() => {
    return upcomingWorks.filter((w) => {
      const monthMatch = selectedMonth === 'All Months' || w.releaseMonth === selectedMonth;
      const genreMatch = selectedGenre === 'All Genres' || w.genres.includes(selectedGenre);
      return monthMatch && genreMatch;
    });
  }, [upcomingWorks, selectedMonth, selectedGenre]);

  return (
    <section id="upcoming" className="border-b border-stone-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0d] transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-stone-200 dark:border-neutral-800">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
              2026–2027 Slate · Release Calendar
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              Upcoming &amp; New Releases
            </h2>
            <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400 max-w-2xl">
              Scheduled theatrical IMAX premieres and prestige series returns. Filter by release month or genre, hover to audition preview themes, or schedule a release alert.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-stone-600 dark:text-neutral-400 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-stone-400 dark:text-neutral-500" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Filter upcoming releases by month"
                className="px-3 py-2 bg-[#FAFAFA] dark:bg-[#17171a] border border-stone-300 dark:border-neutral-700 rounded-md text-xs font-medium text-stone-900 dark:text-stone-100 focus-visible:outline-2 focus-visible:outline-[#BE123C] cursor-pointer"
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              aria-label="Filter upcoming releases by genre"
              className="px-3 py-2 bg-[#FAFAFA] dark:bg-[#17171a] border border-stone-300 dark:border-neutral-700 rounded-md text-xs font-medium text-stone-900 dark:text-stone-100 focus-visible:outline-2 focus-visible:outline-[#BE123C] cursor-pointer"
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-stone-500 dark:text-neutral-400">
            No scheduled releases match both {selectedMonth} and {selectedGenre}.{' '}
            <button
              type="button"
              onClick={() => {
                setSelectedMonth('All Months');
                setSelectedGenre('All Genres');
              }}
              className="text-[#BE123C] dark:text-[#FB7185] underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((work) => {
              const isNotified = notifiedIds.includes(work.id);
              const isFuture = work.status === 'Upcoming 2026–2027';

              return (
                <div
                  key={work.id}
                  onMouseEnter={() => onHoverStart(work)}
                  onMouseLeave={onHoverEnd}
                  className="group flex flex-col sm:flex-row gap-4 p-4 bg-[#FAFAFA] dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 rounded-md"
                >
                  <button
                    type="button"
                    onClick={() => onSelectWork(work)}
                    className="w-full sm:w-28 aspect-[3/4] shrink-0 overflow-hidden rounded-sm border border-stone-200 dark:border-neutral-800 cursor-pointer"
                  >
                    <PosterArtwork workId={work.id} title={work.title} artSpec={work.artSpec} />
                  </button>

                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <p className="text-xs text-[#BE123C] dark:text-[#FB7185] font-medium">
                        {work.releaseDateLabel}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectWork(work)}
                          className="text-left hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors cursor-pointer"
                        >
                          {work.title}
                        </button>
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500 dark:text-neutral-400">
                        {work.format} · {work.genres.slice(0, 2).join(' / ')} · {work.directorName}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-neutral-400 line-clamp-3">
                        {work.synopsis}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-200/80 dark:border-neutral-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectWork(work)}
                        className="text-xs font-medium text-stone-800 dark:text-stone-200 hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Read Dossier
                      </button>

                      {isFuture ? (
                        <button
                          type="button"
                          onClick={() => onToggleNotify(work.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isNotified
                              ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                              : 'bg-white dark:bg-[#1c1c20] border border-stone-300 dark:border-neutral-700 text-stone-800 dark:text-stone-200 hover:border-[#BE123C] hover:text-[#BE123C] dark:hover:text-[#FB7185]'
                          }`}
                        >
                          {isNotified ? (
                            <>
                              <BellRing className="w-3.5 h-3.5" />
                              Alert Scheduled
                            </>
                          ) : (
                            <>
                              <Bell className="w-3.5 h-3.5" />
                              Notify Me
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs font-mono text-stone-600 dark:text-neutral-400 tabular-nums">
                          ${work.financials.worldwideGrossMillions.toFixed(0)}M Gross
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
