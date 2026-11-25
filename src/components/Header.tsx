import React from 'react';
import { Moon, Sun } from 'lucide-react';

export type ArchiveRoom = 'grid' | 'list' | 'constellation' | 'filmographies' | 'ledger';

interface HeaderProps {
  totalWorks: number;
  activeRoom: ArchiveRoom;
  watchlistCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectRoom: (room: ArchiveRoom) => void;
  onOpenWatchGuide: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  totalWorks,
  activeRoom,
  watchlistCount,
  theme,
  onToggleTheme,
  onSelectRoom,
  onOpenWatchGuide,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#050507]/95 backdrop-blur-sm border-b border-neutral-200 dark:border-neutral-800/90 transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Single-element Wordmark */}
        <button
          type="button"
          onClick={() => onSelectRoom('grid')}
          className="text-sm uppercase tracking-wider font-medium text-[#171717] dark:text-[#f5f5f4] whitespace-nowrap shrink-0 hover:opacity-70 transition-opacity cursor-pointer"
        >
          <span className="font-mono tabular-nums mr-2">{String(totalWorks).padStart(3, '0')}</span>
          <span>Celluloid Folio</span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-5 text-xs uppercase tracking-wider font-medium text-[#171717] dark:text-[#f5f5f4]">
          <button
            type="button"
            onClick={() => onSelectRoom('grid')}
            className="inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>[</span>
            <span className="sweep-btn" data-active={activeRoom === 'grid'}>
              <span>Grid</span>
            </span>
            <span>]</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectRoom('list')}
            className="inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>[</span>
            <span className="sweep-btn" data-active={activeRoom === 'list'}>
              <span>List</span>
            </span>
            <span>]</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectRoom('constellation')}
            className="inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>[</span>
            <span className="sweep-btn" data-active={activeRoom === 'constellation'}>
              <span>Constellation</span>
            </span>
            <span>]</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectRoom('filmographies')}
            className="sweep-btn cursor-pointer whitespace-nowrap shrink-0"
            data-active={activeRoom === 'filmographies'}
          >
            <span>Filmographies</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectRoom('ledger')}
            className="sweep-btn cursor-pointer whitespace-nowrap shrink-0"
            data-active={activeRoom === 'ledger'}
          >
            <span>Slate &amp; Ledger</span>
          </button>
        </nav>

        {/* Zone 3: Theme Toggle + Primary Screening Room Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Daylight Gallery theme' : 'Switch to Screening Noir theme'}
            title={theme === 'dark' ? 'Daylight Gallery Mode' : 'Screening Noir Mode'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#17171a] text-[#171717] dark:text-[#f5f5f4] hover:border-[#171717] dark:hover:border-[#f5f5f4] text-[11px] uppercase tracking-wider font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#FDA4AF]" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">{theme === 'dark' ? 'Daylight' : 'Noir'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWatchGuide}
            className="px-4 py-1.5 text-xs uppercase tracking-wider font-medium text-white dark:text-[#171717] bg-[#171717] dark:bg-[#f5f5f4] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-[#f5f5f4]"
          >
            Watch Picker ({watchlistCount})
          </button>
        </div>
      </div>
    </header>
  );
};
