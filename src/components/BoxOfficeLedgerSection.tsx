import React, { useMemo, useState } from 'react';
import { MediaWork } from '../types/cinema';

interface BoxOfficeLedgerSectionProps {
  works: MediaWork[];
  onSelectWork: (work: MediaWork) => void;
}

export const BoxOfficeLedgerSection: React.FC<BoxOfficeLedgerSectionProps> = ({
  works,
  onSelectWork,
}) => {
  const [viewMode, setViewMode] = useState<'films' | 'series'>('films');
  const [sortBy, setSortBy] = useState<'gross' | 'roi' | 'critic'>('gross');
  const [hoveredDotId, setHoveredDotId] = useState<string | null>(null);

  const filmWorks = useMemo(
    () => works.filter((w) => w.format === 'Film' && w.financials.worldwideGrossMillions > 0),
    [works]
  );
  const seriesWorks = useMemo(
    () => works.filter((w) => w.format === 'Series'),
    [works]
  );

  const activeItems = useMemo(() => {
    const base = viewMode === 'films' ? filmWorks : seriesWorks;
    return [...base].sort((a, b) => {
      if (sortBy === 'critic') return b.criticScore - a.criticScore;
      if (sortBy === 'roi') return b.financials.roiMultiple - a.financials.roiMultiple;
      if (viewMode === 'films') {
        return b.financials.worldwideGrossMillions - a.financials.worldwideGrossMillions;
      }
      return (b.financials.peakViewersMillions ?? 0) - (a.financials.peakViewersMillions ?? 0);
    });
  }, [filmWorks, seriesWorks, viewMode, sortBy]);

  // Scatter dimensions
  const width = 680;
  const height = 340;
  const padL = 62;
  const padR = 28;
  const padT = 24;
  const padB = 46;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxBudget = viewMode === 'films' ? 260 : 25;
  const maxY = viewMode === 'films' ? 1500 : 28;

  const hoveredWork = activeItems.find((w) => w.id === hoveredDotId) ?? null;

  return (
    <section id="box-office" className="border-b border-stone-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c0d] transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200 dark:border-neutral-800">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-400 font-medium">
              Financial &amp; Reception Analytics
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              The Economics of Cinema &amp; Television
            </h2>
            <p className="mt-2 text-sm text-stone-600 dark:text-neutral-400 max-w-2xl">
              Compare production budgets against worldwide box office earnings or peak viewership, colored by critical acclaim. Click any data point or ledger row to open its full dossier.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-stone-100 dark:bg-[#1a1a1e] rounded-md">
              <button
                type="button"
                onClick={() => setViewMode('films')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  viewMode === 'films'
                    ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-neutral-400'
                }`}
              >
                Feature Films ({filmWorks.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('series')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  viewMode === 'series'
                    ? 'bg-white dark:bg-[#27272a] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-neutral-400'
                }`}
              >
                Television ({seriesWorks.length})
              </button>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'gross' | 'roi' | 'critic')}
              aria-label="Sort financial ledger"
              className="px-3 py-2 bg-[#FAFAFA] dark:bg-[#17171a] border border-stone-300 dark:border-neutral-700 rounded-md text-xs font-medium text-stone-900 dark:text-stone-100 cursor-pointer"
            >
              <option value="gross">
                Sort: {viewMode === 'films' ? 'Worldwide Gross' : 'Peak Viewers'}
              </option>
              <option value="roi">Sort: Return Multiple</option>
              <option value="critic">Sort: Critic Score</option>
            </select>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive SVG Scatter Plot */}
          <div className="lg:col-span-6 bg-[#FAFAFA] dark:bg-[#141416] border border-stone-200 dark:border-neutral-800 rounded-md p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                {viewMode === 'films' ? 'Production Budget vs. Worldwide Gross' : 'Cost per Episode vs. Peak Audience'}
              </h3>
              <span className="text-xs text-stone-500 dark:text-neutral-400">
                {hoveredWork ? hoveredWork.title : 'Hover or click a point'}
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto text-stone-700 dark:text-neutral-300">
                {/* Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = padT + plotH - t * plotH;
                  const yLabel = Math.round(t * maxY);
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        y1={yPos}
                        x2={width - padR}
                        y2={yPos}
                        className="stroke-stone-200 dark:stroke-neutral-800"
                        strokeDasharray={t === 0 ? 'none' : '3 3'}
                      />
                      <text
                        x={padL - 8}
                        y={yPos + 4}
                        textAnchor="end"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        className="fill-stone-500 dark:fill-neutral-400"
                      >
                        {viewMode === 'films' ? `$${yLabel}M` : `${yLabel}M`}
                      </text>
                    </g>
                  );
                })}

                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const xPos = padL + t * plotW;
                  const xLabel = Math.round(t * maxBudget);
                  return (
                    <g key={t}>
                      <line
                        x1={xPos}
                        y1={padT}
                        x2={xPos}
                        y2={padT + plotH}
                        className="stroke-stone-100 dark:stroke-neutral-900"
                      />
                      <text
                        x={xPos}
                        y={height - 14}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        className="fill-stone-500 dark:fill-neutral-400"
                      >
                        ${xLabel}M
                      </text>
                    </g>
                  );
                })}

                {/* Axis labels */}
                <text
                  x={padL + plotW / 2}
                  y={height - 1}
                  textAnchor="middle"
                  fontSize="10"
                  className="fill-stone-600 dark:fill-neutral-400"
                >
                  {viewMode === 'films' ? 'Production Budget ($ Millions)' : 'Budget Per Episode ($ Millions)'}
                </text>

                {/* Data Points */}
                {activeItems.map((work) => {
                  const xVal =
                    viewMode === 'films'
                      ? work.financials.budgetMillions
                      : work.financials.budgetPerEpisodeMillions ?? 5;
                  const yVal =
                    viewMode === 'films'
                      ? work.financials.worldwideGrossMillions
                      : work.financials.peakViewersMillions ?? 10;

                  const cx = padL + Math.min(1, xVal / maxBudget) * plotW;
                  const cy = padT + plotH - Math.min(1, yVal / maxY) * plotH;
                  const isHighCritic = work.criticScore >= 92;
                  const isHot = hoveredDotId === work.id;

                  return (
                    <g
                      key={work.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDotId(work.id)}
                      onMouseLeave={() => setHoveredDotId(null)}
                      onClick={() => onSelectWork(work)}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHot ? 9 : 6}
                        className={`${
                          isHighCritic
                            ? 'fill-[#BE123C] dark:fill-[#FB7185]'
                            : 'fill-[#1C1917] dark:fill-[#e7e5e4]'
                        } stroke-white dark:stroke-[#141416]`}
                        fillOpacity={isHot ? 1 : 0.82}
                        strokeWidth="1.5"
                      />
                      {(isHot || yVal > (viewMode === 'films' ? 750 : 16)) && (
                        <text
                          x={cx}
                          y={cy - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          className="fill-stone-900 dark:fill-stone-100"
                        >
                          {work.title}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-3 pt-3 border-t border-stone-200 dark:border-neutral-800 flex items-center justify-between text-xs text-stone-600 dark:text-neutral-400">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#BE123C] dark:bg-[#FB7185]" />
                  Critics ≥ 92%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-stone-900 dark:bg-stone-200" />
                  Critics &lt; 92%
                </span>
              </div>
              {hoveredWork && (
                <span className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                  {viewMode === 'films'
                    ? `$${hoveredWork.financials.budgetMillions}M → $${hoveredWork.financials.worldwideGrossMillions.toFixed(0)}M`
                    : `$${hoveredWork.financials.budgetPerEpisodeMillions ?? 5}M/ep · ${hoveredWork.financials.peakViewersMillions ?? 10}M viewers`}
                </span>
              )}
            </div>
          </div>

          {/* Sortable Tabular Financial Ledger */}
          <div className="lg:col-span-6 border border-stone-200 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-[#141416]">
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#FAFAFA] dark:bg-[#1a1a1e] border-b border-stone-200 dark:border-neutral-800 sticky top-0 text-[11px] uppercase tracking-wider text-stone-500 dark:text-neutral-400">
                  <tr>
                    <th className="py-3 px-4 font-medium">Title</th>
                    <th className="py-3 px-3 font-medium text-right">
                      {viewMode === 'films' ? 'Budget' : 'Cost / Ep'}
                    </th>
                    <th className="py-3 px-3 font-medium text-right">
                      {viewMode === 'films' ? 'Worldwide' : 'Peak Viewers'}
                    </th>
                    <th className="py-3 px-3 font-medium text-right">ROI</th>
                    <th className="py-3 px-4 font-medium text-right">Critics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-neutral-800 text-sm">
                  {activeItems.map((work) => (
                    <tr
                      key={work.id}
                      onClick={() => onSelectWork(work)}
                      onMouseEnter={() => setHoveredDotId(work.id)}
                      onMouseLeave={() => setHoveredDotId(null)}
                      className="hover:bg-[#FAFAFA] dark:hover:bg-[#1d1d21] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-stone-900 dark:text-stone-100">{work.title}</p>
                        <p className="text-xs text-stone-500 dark:text-neutral-400">
                          {work.year} · {work.directorName}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-stone-600 dark:text-neutral-400 tabular-nums">
                        {viewMode === 'films'
                          ? `$${work.financials.budgetMillions}M`
                          : `$${work.financials.budgetPerEpisodeMillions ?? 5}M`}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-medium text-stone-900 dark:text-stone-100 tabular-nums">
                        {viewMode === 'films'
                          ? `$${work.financials.worldwideGrossMillions.toFixed(0)}M`
                          : `${(work.financials.peakViewersMillions ?? 10).toFixed(1)}M`}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-stone-700 dark:text-neutral-300 tabular-nums">
                        {work.financials.roiMultiple.toFixed(1)}×
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-[#BE123C] dark:text-[#FB7185] tabular-nums">
                        {work.criticScore}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
