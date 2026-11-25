import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Play, Sparkles } from 'lucide-react';
import { MediaWork } from '../types/cinema';
import { PosterArtwork } from './PosterArtwork';

interface DoubleFeatureCuratorProps {
  works: MediaWork[];
  onSelectWork: (work: MediaWork) => void;
  onPlayTheme: (work: MediaWork) => void;
}

const CURATED_PAIRINGS = [
  {
    id: 'class-architecture',
    theme: 'Architecture of Class & Envy',
    note: 'Staircases, glass penthouses, and ruthless social climbing seen through razor-sharp satire.',
    firstId: 'parasite',
    secondId: 'succession',
  },
  {
    id: 'gravity-time',
    theme: 'Time as Gravity & Memory',
    note: 'Two modern sci-fi touchstones where cosmic physics unlocks deeply personal human grief.',
    firstId: 'interstellar',
    secondId: 'arrival',
  },
  {
    id: 'velvet-restraint',
    theme: 'Velvet Longing & Unspoken Words',
    note: 'Lush romantic tragedies sculpted by costume, music, and glances across thresholds.',
    firstId: 'in-the-mood-for-love',
    secondId: 'little-women',
  },
  {
    id: 'desert-hubris',
    theme: 'Moral Erosion Under Desert Skies',
    note: 'Two intertwined Albuquerque masterpieces tracing how tiny compromises build empires and ruin.',
    firstId: 'breaking-bad',
    secondId: 'better-call-saul',
  },
];

export const DoubleFeatureCurator: React.FC<DoubleFeatureCuratorProps> = ({
  works,
  onSelectWork,
  onPlayTheme,
}) => {
  const [selectedPairingId, setSelectedPairingId] = useState(CURATED_PAIRINGS[0].id);
  const [customFirstId, setCustomFirstId] = useState('oppenheimer');
  const [customSecondId, setCustomSecondId] = useState('barbie');
  const [mode, setMode] = useState<'curated' | 'compare'>('curated');

  const activePairing =
    CURATED_PAIRINGS.find((p) => p.id === selectedPairingId) ?? CURATED_PAIRINGS[0];

  const firstWork = useMemo(() => {
    const id = mode === 'curated' ? activePairing.firstId : customFirstId;
    return works.find((w) => w.id === id) ?? works[0];
  }, [works, mode, activePairing, customFirstId]);

  const secondWork = useMemo(() => {
    const id = mode === 'curated' ? activePairing.secondId : customSecondId;
    return works.find((w) => w.id === id) ?? works[1];
  }, [works, mode, activePairing, customSecondId]);

  const combinedRuntimeHours = ((firstWork.runtimeMinutes + secondWork.runtimeMinutes) / 60).toFixed(1);
  const combinedGross =
    firstWork.financials.worldwideGrossMillions + secondWork.financials.worldwideGrossMillions;

  return (
    <section id="salon" className="border-b border-stone-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#111113] transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200 dark:border-neutral-800">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
              Programming &amp; Comparison Salon
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              Double Feature &amp; Side-by-Side Comparison
            </h2>
            <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400 max-w-2xl">
              Pair two complementary works by thematic resonance—or place any two films and series side-by-side to contrast runtime, box office scale, score keys, and critical acclaim.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-[#1a1a1e] rounded-md self-start">
            <button
              type="button"
              onClick={() => setMode('curated')}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                mode === 'curated'
                  ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-neutral-400'
              }`}
            >
              Curated Double Features
            </button>
            <button
              type="button"
              onClick={() => setMode('compare')}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                mode === 'compare'
                  ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-neutral-400'
              }`}
            >
              Custom Compare
            </button>
          </div>
        </div>

        {/* Selector Controls */}
        {mode === 'curated' ? (
          <div className="mt-6 flex flex-wrap gap-2">
            {CURATED_PAIRINGS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPairingId(p.id)}
                className={`px-4 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  p.id === activePairing.id
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                    : 'bg-white dark:bg-[#17171a] text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-neutral-800 hover:border-stone-900 dark:hover:border-stone-200'
                }`}
              >
                {p.theme}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 p-4 rounded-md">
            <label className="text-xs text-stone-600 dark:text-neutral-400 space-y-1 block">
              <span className="font-medium text-stone-900 dark:text-stone-100">First Feature / Series</span>
              <select
                value={customFirstId}
                onChange={(e) => setCustomFirstId(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAFAFA] dark:bg-[#1a1a1e] border border-stone-300 dark:border-neutral-700 rounded text-sm text-stone-900 dark:text-stone-100"
              >
                {works.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title} ({w.year})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-stone-600 dark:text-neutral-400 space-y-1 block">
              <span className="font-medium text-stone-900 dark:text-stone-100">Second Feature / Series</span>
              <select
                value={customSecondId}
                onChange={(e) => setCustomSecondId(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAFAFA] dark:bg-[#1a1a1e] border border-stone-300 dark:border-neutral-700 rounded text-sm text-stone-900 dark:text-stone-100"
              >
                {works.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title} ({w.year})
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* Pairing Showcase */}
        <div className="mt-8 bg-white dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 rounded-md p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-neutral-800">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#BE123C] dark:text-[#FB7185] font-medium flex items-center gap-1.5">
                {mode === 'curated' ? <Sparkles className="w-3.5 h-3.5" /> : <ArrowLeftRight className="w-3.5 h-3.5" />}
                {mode === 'curated' ? activePairing.theme : 'Side-by-Side Comparison'}
              </p>
              <p className="mt-1 text-sm text-stone-600 dark:text-neutral-400">
                {mode === 'curated'
                  ? activePairing.note
                  : `Comparing ${firstWork.title} (${firstWork.year}) and ${secondWork.title} (${secondWork.year}).`}
              </p>
            </div>

            <div className="flex items-center gap-6 text-right tabular-nums shrink-0">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Combined Span</p>
                <p className="font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {combinedRuntimeHours} hrs
                </p>
              </div>
              {combinedGross > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">Combined Gross</p>
                  <p className="font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
                    ${combinedGross.toFixed(0)}M
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            {[firstWork, secondWork].map((item, idx) => (
              <div key={`${item.id}-${idx}`} className="flex flex-col sm:flex-row gap-5">
                <button
                  type="button"
                  onClick={() => onSelectWork(item)}
                  className="w-36 aspect-[3/4] shrink-0 overflow-hidden rounded-sm border border-stone-200 dark:border-neutral-800 cursor-pointer self-start"
                >
                  <PosterArtwork workId={item.id} title={item.title} artSpec={item.artSpec} />
                </button>
                <div className="flex-1 space-y-2 min-w-0">
                  <p className="text-xs text-stone-500 dark:text-neutral-400">
                    Part 0{idx + 1} · {item.year} · {item.format}
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
                    <button
                      type="button"
                      onClick={() => onSelectWork(item)}
                      className="hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors text-left cursor-pointer"
                    >
                      {item.title}
                    </button>
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-neutral-400">{item.directorName}</p>
                  <p className="text-xs text-stone-600 dark:text-neutral-400 leading-relaxed line-clamp-3">
                    {item.curatorialNote}
                  </p>
                  <div className="pt-2 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-stone-700 dark:text-neutral-300">
                    <span>Critics: {item.criticScore}%</span>
                    <span>Key: {item.motif.musicalKey}</span>
                    <span>
                      {item.format === 'Film' && item.financials.worldwideGrossMillions > 0
                        ? `Gross: $${item.financials.worldwideGrossMillions.toFixed(0)}M`
                        : `Budget: $${item.financials.budgetMillions}M`}
                    </span>
                    <span>{item.motif.bpm} BPM</span>
                  </div>
                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onPlayTheme(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FAFAFA] dark:bg-[#1a1a1e] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-neutral-700 rounded hover:border-[#BE123C] hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      Audition Theme
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectWork(item)}
                      className="text-xs font-medium text-stone-800 dark:text-stone-200 hover:text-[#BE123C] dark:hover:text-[#FB7185] cursor-pointer"
                    >
                      Open Dossier
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
