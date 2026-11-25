import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Award, Film, Search, X } from 'lucide-react';
import { ActorProfile, DirectorProfile } from '../types/cinema';

interface DirectorsAndCastSectionProps {
  directors: DirectorProfile[];
  actors: ActorProfile[];
  selectedDirectorId: string;
  onSelectDirector: (id: string) => void;
  selectedActorId: string;
  onSelectActor: (id: string) => void;
  onOpenWorkById: (workId: string, fallbackTitle?: string) => void;
}

export const DirectorsAndCastSection: React.FC<DirectorsAndCastSectionProps> = ({
  directors,
  actors,
  selectedDirectorId,
  onSelectDirector,
  selectedActorId,
  onSelectActor,
  onOpenWorkById,
}) => {
  const [activeTab, setActiveTab] = useState<'directors' | 'cast'>('directors');
  const [railQuery, setRailQuery] = useState('');

  const normalizedQuery = railQuery.trim().toLowerCase();

  const filteredDirectors = useMemo(() => {
    if (!normalizedQuery) return directors;
    return directors.filter(
      (d) =>
        d.name.toLowerCase().includes(normalizedQuery) ||
        d.nationality.toLowerCase().includes(normalizedQuery) ||
        d.signatureStyle.toLowerCase().includes(normalizedQuery) ||
        d.filmography.some((f) => f.title.toLowerCase().includes(normalizedQuery))
    );
  }, [directors, normalizedQuery]);

  const filteredActors = useMemo(() => {
    if (!normalizedQuery) return actors;
    return actors.filter(
      (a) =>
        a.name.toLowerCase().includes(normalizedQuery) ||
        a.nationality.toLowerCase().includes(normalizedQuery) ||
        a.filmography.some((f) => f.title.toLowerCase().includes(normalizedQuery))
    );
  }, [actors, normalizedQuery]);

  const activeDirector = directors.find((d) => d.id === selectedDirectorId) ?? directors[0];
  const activeActor = actors.find((a) => a.id === selectedActorId) ?? actors[0];

  const activeDirectorArchiveCount = activeDirector.filmography.filter((f) => Boolean(f.workId)).length;

  return (
    <section id="directors" className="border-b border-stone-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#111113] transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200 dark:border-neutral-800">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
              Auteur Monographs &amp; Ensemble Profiles
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              Directors, Cast &amp; Complete Filmographies
            </h2>
            <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400 max-w-2xl">
              Inspect visual signatures, recurring creative collaborators, and clickable career filmographies across {directors.length} auteurs and {actors.length} principal performers.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-[#1a1a1e] rounded-md self-start">
            <button
              type="button"
              onClick={() => setActiveTab('directors')}
              className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'directors'
                  ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Directors ({directors.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cast')}
              className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'cast'
                  ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Main Cast ({actors.length})
            </button>
          </div>
        </div>

        {activeTab === 'directors' ? (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-start">
            {/* Director Rail */}
            <div className="lg:col-span-4 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={railQuery}
                  onChange={(e) => setRailQuery(e.target.value)}
                  placeholder="Filter 25 directors or films..."
                  aria-label="Filter directors or films"
                  className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-[#161619] border border-stone-200 dark:border-neutral-800 rounded-md text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-stone-900 dark:focus:border-stone-300"
                />
                {railQuery && (
                  <button
                    type="button"
                    onClick={() => setRailQuery('')}
                    aria-label="Clear filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[340px] lg:max-h-[640px] overflow-y-auto pr-1">
                {filteredDirectors.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-stone-500 dark:text-neutral-400 border border-dashed border-stone-200 dark:border-neutral-800 rounded-md text-center">
                    No directors match “{railQuery}”.
                  </p>
                ) : (
                  filteredDirectors.map((dir) => {
                    const selected = dir.id === activeDirector.id;
                    return (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => onSelectDirector(dir.id)}
                        className={`w-full text-left px-4 py-3 rounded-md border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          selected
                            ? 'bg-white dark:bg-[#1a1a1e] border-stone-900 dark:border-stone-200 text-stone-900 dark:text-stone-100 shadow-xs'
                            : 'bg-transparent border-transparent hover:bg-white/70 dark:hover:bg-[#17171a] text-stone-700 dark:text-neutral-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-serif text-base sm:text-lg font-semibold leading-tight truncate">
                            {dir.name}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-neutral-400 truncate">
                            {dir.nationality} · {dir.filmography.length} Works
                          </p>
                        </div>
                        <span className="font-mono text-xs text-stone-500 dark:text-neutral-400 tabular-nums shrink-0">
                          {dir.averageCriticScore}% Avg
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Director Detail Monograph */}
            <div className="lg:col-span-8 bg-white dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 rounded-md p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-stone-200 dark:border-neutral-800">
                <div>
                  <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400">
                    {activeDirector.nationality} · {activeDirector.lifespanOrActive}
                  </p>
                  <h3 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
                    {activeDirector.name}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#BE123C] dark:text-[#FB7185]">
                      <Award className="w-3.5 h-3.5" />
                      Honors:
                    </span>
                    <span>{activeDirector.majorHonors.join(' · ')}</span>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-right tabular-nums">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Critic Avg</p>
                    <p className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
                      {activeDirector.averageCriticScore}%
                    </p>
                  </div>
                  {activeDirector.totalBoxOfficeBillions > 0 && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Box Office</p>
                      <p className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
                        ${activeDirector.totalBoxOfficeBillions.toFixed(2)}B
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#BE123C] dark:text-[#FB7185]">
                    Signature Craft
                  </p>
                  <p className="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
                    {activeDirector.signatureStyle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-neutral-400 max-w-prose">
                    {activeDirector.essay}
                  </p>
                </div>

                {/* Recurring Collaborators */}
                <div className="pt-5 border-t border-stone-100 dark:border-neutral-800">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">
                    Recurring Creative Unit
                  </h4>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {activeDirector.recurringCollaborators.map((col) => (
                      <div key={col.name} className="p-3 bg-[#FAFAFA] dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-sm">
                        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">{col.name}</p>
                        <p className="text-xs text-[#BE123C] dark:text-[#FB7185]">{col.craft}</p>
                        <p className="mt-1 text-xs text-stone-600 dark:text-neutral-400 leading-snug">
                          {col.collaborations}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual Chronological Timeline Trail */}
                {(() => {
                  const sortedTrail = [...activeDirector.filmography].sort((a, b) => a.year - b.year);
                  const earliest = sortedTrail[0];
                  const latest = sortedTrail[sortedTrail.length - 1];
                  const yearSpan = earliest && latest ? Math.max(1, latest.year - earliest.year) : 0;

                  return (
                    <div className="pt-5 border-t border-stone-100 dark:border-neutral-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">
                          Chronological Timeline Trail
                        </h4>
                        {earliest && latest && (
                          <span className="font-mono text-xs text-stone-500 dark:text-neutral-400 tabular-nums">
                            {earliest.year} — {latest.year} ({yearSpan} yr arc · {sortedTrail.length} milestones)
                          </span>
                        )}
                      </div>

                      <div className="mt-3 p-4 bg-[#FAFAFA] dark:bg-[#1a1a1e] border border-stone-200 dark:border-neutral-800 rounded-md overflow-x-auto">
                        <div className="min-w-[540px]">
                          {/* Trail Rail + Interactive Milestone Nodes */}
                          <div className="relative pt-2 pb-1">
                            {/* Continuous Connecting Line from Earliest to Latest */}
                            {sortedTrail.length > 1 && (
                              <div
                                aria-hidden="true"
                                className="absolute top-[38px] h-px bg-stone-300 dark:bg-neutral-700"
                                style={{
                                  left: `${50 / sortedTrail.length}%`,
                                  right: `${50 / sortedTrail.length}%`,
                                }}
                              />
                            )}

                            <div
                              className="relative grid gap-2"
                              style={{ gridTemplateColumns: `repeat(${sortedTrail.length}, minmax(0, 1fr))` }}
                            >
                              {sortedTrail.map((entry, idx) => {
                                const clickable = Boolean(entry.workId);
                                const isFirst = idx === 0;
                                const isLast = idx === sortedTrail.length - 1;
                                const prevYear = idx > 0 ? sortedTrail[idx - 1].year : entry.year;
                                const gapYears = idx > 0 ? entry.year - prevYear : 0;

                                return (
                                  <button
                                    key={`trail-${entry.year}-${entry.title}`}
                                    type="button"
                                    disabled={!clickable}
                                    onClick={() => {
                                      if (entry.workId) {
                                        onOpenWorkById(entry.workId, entry.title);
                                      }
                                    }}
                                    title={
                                      clickable
                                        ? `Inspect ${entry.title} (${entry.year})`
                                        : `${entry.title} (${entry.year}) — Reference credit`
                                    }
                                    className={`group flex flex-col items-center text-center px-1 transition-opacity ${
                                      clickable ? 'cursor-pointer' : 'cursor-default opacity-75'
                                    }`}
                                  >
                                    <span className="font-mono text-[11px] font-medium text-stone-700 dark:text-neutral-300 tabular-nums">
                                      {entry.year}
                                    </span>

                                    <span className="relative my-2 flex items-center justify-center">
                                      <span
                                        className={`w-3 h-3 rounded-full border-2 transition-transform ${
                                          clickable
                                            ? 'bg-[#BE123C] dark:bg-[#FB7185] border-[#FAFAFA] dark:border-[#1a1a1e] group-hover:scale-125'
                                            : 'bg-stone-300 dark:bg-neutral-700 border-[#FAFAFA] dark:border-[#1a1a1e]'
                                        }`}
                                      />
                                    </span>

                                    <span
                                      className={`font-serif text-xs font-semibold leading-snug line-clamp-2 transition-colors ${
                                        clickable
                                          ? 'text-stone-900 dark:text-stone-100 group-hover:text-[#BE123C] dark:group-hover:text-[#FB7185]'
                                          : 'text-stone-600 dark:text-neutral-400'
                                      }`}
                                    >
                                      {entry.title}
                                    </span>

                                    <span className="mt-1 font-mono text-[10px] text-stone-500 dark:text-neutral-400 tabular-nums">
                                      {entry.criticScore}%
                                      {isFirst ? ' · Debut' : isLast ? ' · Latest' : gapYears > 0 ? ` · +${gapYears}y` : ''}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Clickable Complete Filmography */}
                <div className="pt-5 border-t border-stone-100 dark:border-neutral-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400">
                      Selected Filmography (Click Entry to Inspect Dossier)
                    </h4>
                    <span className="font-mono text-xs text-stone-500 dark:text-neutral-400 tabular-nums">
                      {activeDirectorArchiveCount} / {activeDirector.filmography.length} Archived Dossiers
                    </span>
                  </div>
                  <div className="mt-3 divide-y divide-stone-100 dark:divide-neutral-800 border border-stone-200 dark:border-neutral-800 rounded-md overflow-hidden">
                    {activeDirector.filmography.map((entry) => {
                      const clickable = Boolean(entry.workId);
                      return (
                        <button
                          key={`${entry.year}-${entry.title}`}
                          type="button"
                          onClick={() => {
                            if (entry.workId) {
                              onOpenWorkById(entry.workId, entry.title);
                            }
                          }}
                          disabled={!clickable}
                          className={`w-full px-4 py-3 flex items-center justify-between gap-4 text-left text-sm transition-colors ${
                            clickable
                              ? 'hover:bg-[#FAFAFA] dark:hover:bg-[#1d1d21] cursor-pointer group'
                              : 'opacity-70 cursor-default'
                          }`}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <span className="font-mono text-xs text-stone-500 dark:text-neutral-400 tabular-nums shrink-0">
                              {entry.year}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-stone-900 dark:text-stone-100 group-hover:text-[#BE123C] dark:group-hover:text-[#FB7185] transition-colors truncate">
                                {entry.title}
                              </p>
                              <p className="text-xs text-stone-500 dark:text-neutral-400 truncate">
                                {entry.role} · {entry.format}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 shrink-0 tabular-nums">
                            {entry.worldwideMillions > 0 && (
                              <span className="hidden sm:inline font-mono text-xs text-stone-600 dark:text-neutral-400">
                                ${entry.worldwideMillions}M
                              </span>
                            )}
                            <span className="text-xs font-medium text-stone-800 dark:text-stone-200">
                              {entry.criticScore}%
                            </span>
                            {clickable ? (
                              <ArrowUpRight className="w-4 h-4 text-stone-400 dark:text-neutral-500 group-hover:text-[#BE123C] dark:group-hover:text-[#FB7185]" />
                            ) : (
                              <span className="text-[11px] text-stone-400 dark:text-neutral-500">Reference</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-start">
            {/* Actor Rail */}
            <div className="lg:col-span-4 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={railQuery}
                  onChange={(e) => setRailQuery(e.target.value)}
                  placeholder="Filter performers or credits..."
                  aria-label="Filter performers or credits"
                  className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-[#161619] border border-stone-200 dark:border-neutral-800 rounded-md text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-stone-900 dark:focus:border-stone-300"
                />
                {railQuery && (
                  <button
                    type="button"
                    onClick={() => setRailQuery('')}
                    aria-label="Clear filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[340px] lg:max-h-[540px] overflow-y-auto pr-1">
                {filteredActors.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-stone-500 dark:text-neutral-400 border border-dashed border-stone-200 dark:border-neutral-800 rounded-md text-center">
                    No cast members match “{railQuery}”.
                  </p>
                ) : (
                  filteredActors.map((actor) => {
                    const selected = actor.id === activeActor.id;
                    return (
                      <button
                        key={actor.id}
                        type="button"
                        onClick={() => onSelectActor(actor.id)}
                        className={`w-full text-left px-4 py-3 rounded-md border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          selected
                            ? 'bg-white dark:bg-[#1a1a1e] border-stone-900 dark:border-stone-200 text-stone-900 dark:text-stone-100 shadow-xs'
                            : 'bg-transparent border-transparent hover:bg-white/70 dark:hover:bg-[#17171a] text-stone-700 dark:text-neutral-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-serif text-base sm:text-lg font-semibold leading-tight truncate">
                            {actor.name}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-neutral-400 truncate">
                            {actor.nationality} · {actor.activeSpan}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-stone-500 dark:text-neutral-400 tabular-nums shrink-0">
                          {actor.filmography.length} Credits
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Main Cast Profile & Complete Clickable Filmography */}
            <div className="lg:col-span-8 bg-white dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 rounded-md p-6 sm:p-8">
              <div className="pb-6 border-b border-stone-200 dark:border-neutral-800">
                <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400">
                  Main Cast Profile · {activeActor.nationality} · Active {activeActor.activeSpan}
                </p>
                <h3 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
                  {activeActor.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-neutral-400 max-w-prose">
                  {activeActor.biography}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-700 dark:text-neutral-300">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#BE123C] dark:text-[#FB7185]">
                    <Award className="w-3.5 h-3.5" />
                    Honors:
                  </span>
                  <span>{activeActor.notableAwards.join(' · ')}</span>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="text-xs font-medium uppercase tracking-wider text-stone-500 dark:text-neutral-400 flex items-center gap-2">
                  <Film className="w-3.5 h-3.5" />
                  Complete Filmography (Title, Role &amp; Release Year)
                </h4>

                <div className="mt-3 divide-y divide-stone-100 dark:divide-neutral-800 border border-stone-200 dark:border-neutral-800 rounded-md overflow-hidden">
                  {activeActor.filmography.map((credit) => {
                    const clickable = Boolean(credit.workId);
                    return (
                      <button
                        key={`${credit.year}-${credit.title}`}
                        type="button"
                        onClick={() => {
                          if (credit.workId) {
                            onOpenWorkById(credit.workId, credit.title);
                          }
                        }}
                        disabled={!clickable}
                        className={`w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left text-sm transition-colors ${
                          clickable
                            ? 'hover:bg-[#FAFAFA] dark:hover:bg-[#1d1d21] cursor-pointer group'
                            : 'opacity-70 cursor-default'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="font-mono text-xs text-stone-500 dark:text-neutral-400 tabular-nums shrink-0">
                            {credit.year}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-stone-900 dark:text-stone-100 group-hover:text-[#BE123C] dark:group-hover:text-[#FB7185] transition-colors truncate">
                              {credit.title}
                            </p>
                            <p className="text-xs text-stone-500 dark:text-neutral-400 truncate">
                              Role: <span className="text-stone-700 dark:text-neutral-300 font-medium">{credit.role}</span> · {credit.format}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {clickable ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
                              Open Dossier
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span className="text-xs text-stone-400 dark:text-neutral-500">Archival Credit</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
