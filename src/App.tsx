import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Search, Shuffle, X } from 'lucide-react';
import { WORKS } from './data/works';
import { DIRECTORS } from './data/directors';
import { ACTORS } from './data/actors';
import { REAL_MEDIA } from './data/realMedia';
import { MediaWork, SoundMode, UserReviewEntry } from './types/cinema';
import { AuditionStatus, soundEngine } from './audio/soundEngine';
import {
  fetchPersistedAlerts,
  fetchPersistedReviews,
  persistReviewToBackend,
  toggleAlertInBackend,
} from './api/folioApi';
import { ArchiveRoom, Header } from './components/Header';
import { MusicWaveToggle } from './components/MusicWaveToggle';
import { InfiniteDraggableGrid } from './components/InfiniteDraggableGrid';
import { CinemaConstellation } from './components/CinemaConstellation';
import { PosterArtwork } from './components/PosterArtwork';
import { HeroExhibition } from './components/HeroExhibition';
import { UpcomingReleasesSection } from './components/UpcomingReleasesSection';
import { DirectorsAndCastSection } from './components/DirectorsAndCastSection';
import { BoxOfficeLedgerSection } from './components/BoxOfficeLedgerSection';
import { DoubleFeatureCurator } from './components/DoubleFeatureCurator';
import { WorkDossierModal } from './components/WorkDossierModal';
import { WatchGuideDrawer } from './components/WatchGuideDrawer';
import { CinemaCameraLanding } from './components/CinemaCameraLanding';

const STORAGE_WATCHLIST = 'celluloid_folio_watchlist_v1';
const STORAGE_NOTIFIED = 'celluloid_folio_notified_v1';
const STORAGE_REVIEWS = 'celluloid_folio_reviews_v1';
const STORAGE_SOUND_MODE = 'celluloid_folio_sound_mode_v2';
const STORAGE_THEME = 'celluloid_folio_theme_v2';

type CatalogSortOrder = 'curated' | 'director' | 'genre' | 'year' | 'gross' | 'critic';
type EraFilter = 'all' | 'classic' | '70s80s' | '90s00s' | '2010s' | '2020s';

interface MoodPreset {
  id: 'all' | 'intense' | 'melancholic' | 'whimsical' | 'cerebral' | 'noir';
  label: string;
  description: string;
  genres: string[];
  minCriticScore: number;
}

const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'all',
    label: 'All Vibes',
    description: 'Complete archive across all genres and critical scores.',
    genres: [],
    minCriticScore: 0,
  },
  {
    id: 'intense',
    label: 'Intense',
    description: 'Thrillers, crime tragedies & survival dramas rated 88%+ by critics.',
    genres: ['Thriller', 'Psychological Thriller', 'Crime', 'Tragedy', 'Historical Thriller', 'Espionage', 'Horror', 'Gangster', 'Action'],
    minCriticScore: 88,
  },
  {
    id: 'melancholic',
    label: 'Melancholic',
    description: 'Romance, period portraits & lyrical dramas rated 84%+ by critics.',
    genres: ['Romance', 'Drama', 'Period Drama', 'Art House', 'Gothic Romance', 'Literary'],
    minCriticScore: 84,
  },
  {
    id: 'whimsical',
    label: 'Whimsical',
    description: 'Animation, capers, fantasy & playful satires rated 85%+ by critics.',
    genres: ['Comedy', 'Capers', 'Fantasy', 'Animation', 'Adventure', 'Satire', 'Family'],
    minCriticScore: 85,
  },
  {
    id: 'cerebral',
    label: 'Cerebral Epic',
    description: 'Speculative sci-fi, mysteries & monumental epics rated 73%+ by critics.',
    genres: ['Sci-Fi', 'Epic', 'Mystery', 'Political Tragedy', 'Ecological Epic'],
    minCriticScore: 73,
  },
  {
    id: 'noir',
    label: 'Noir & Shadow',
    description: 'Neo-noir, Southern Gothic & midnight character studies rated 88%+ by critics.',
    genres: ['Neo-Noir', 'Southern Gothic', 'Crime', 'Mystery', 'Psychological Drama'],
    minCriticScore: 88,
  },
];

export default function App() {
  const [activeRoom, setActiveRoom] = useState<ArchiveRoom>('grid');
  const [formatFilter, setFormatFilter] = useState<'all' | 'Film' | 'Series' | 'upcoming'>('all');
  const [genreFilter, setGenreFilter] = useState<string>('All Genres');
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [activeMoodId, setActiveMoodId] = useState<MoodPreset['id']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<CatalogSortOrder>('curated');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [soundMode, setSoundMode] = useState<SoundMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SOUND_MODE);
      return saved === 'off' ? 'off' : 'on';
    } catch {
      return 'on';
    }
  });

  const [audition, setAudition] = useState<AuditionStatus>({
    isAudioUnlocked: false,
    activeWorkId: null,
    activeWorkTitle: null,
    activeThemeTitle: null,
    activeComposer: null,
    isPlayingMusic: false,
    usingRealTrack: false,
    levels: new Array(12).fill(0.12),
  });
  const [hoveredWorkId, setHoveredWorkId] = useState<string | null>(null);

  const [selectedWork, setSelectedWork] = useState<MediaWork | null>(null);
  const [isWatchGuideOpen, setIsWatchGuideOpen] = useState(false);
  const [selectedDirectorId, setSelectedDirectorId] = useState(DIRECTORS[0].id);
  const [selectedActorId, setSelectedActorId] = useState(ACTORS[0].id);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_WATCHLIST);
      return raw ? (JSON.parse(raw) as string[]) : ['interstellar', 'parasite', 'severance'];
    } catch {
      return ['interstellar', 'parasite', 'severance'];
    }
  });

  const [notifiedIds, setNotifiedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_NOTIFIED);
      return raw ? (JSON.parse(raw) as string[]) : ['dune-messiah-2026'];
    } catch {
      return ['dune-messiah-2026'];
    }
  });

  const [userReviews, setUserReviews] = useState<Record<string, UserReviewEntry>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_REVIEWS);
      return raw ? (JSON.parse(raw) as Record<string, UserReviewEntry>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    return soundEngine.subscribe(setAudition);
  }, []);

  useEffect(() => {
    if (soundMode === 'off' || audition.isAudioUnlocked) return;
    const handleFirstGesture = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [soundMode, audition.isAudioUnlocked]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [remoteReviews, remoteAlerts] = await Promise.all([
        fetchPersistedReviews(),
        fetchPersistedAlerts(),
      ]);
      if (!active) return;
      if (remoteReviews && Object.keys(remoteReviews).length > 0) {
        setUserReviews((prev) => ({ ...prev, ...remoteReviews }));
      }
      if (remoteAlerts && remoteAlerts.length > 0) {
        setNotifiedIds((prev) => Array.from(new Set([...prev, ...remoteAlerts])));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WATCHLIST, JSON.stringify(watchlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [watchlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTIFIED, JSON.stringify(notifiedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [notifiedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REVIEWS, JSON.stringify(userReviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [userReviews]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SOUND_MODE, soundMode);
    } catch {
      // Ignore storage quota errors
    }
    if (soundMode === 'off') {
      soundEngine.stopAudition(true);
    }
  }, [soundMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // Ignore storage quota errors
    }
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    soundEngine.stopAudition(true);
    setHoveredWorkId(null);
  }, [activeRoom]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    WORKS.forEach((w) => w.genres.forEach((g) => set.add(g)));
    return ['All Genres', ...Array.from(set).sort()];
  }, []);

  const activeMood = useMemo(
    () => MOOD_PRESETS.find((m) => m.id === activeMoodId) ?? MOOD_PRESETS[0],
    [activeMoodId]
  );

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = WORKS.filter((w) => {
      const formatOk =
        formatFilter === 'all'
          ? true
          : formatFilter === 'upcoming'
          ? w.status === 'Upcoming 2026–2027' || w.status === 'New Release 2026'
          : w.format === formatFilter;

      const genreOk = genreFilter === 'All Genres' || w.genres.includes(genreFilter);

      const eraOk =
        eraFilter === 'all'
          ? true
          : eraFilter === 'classic'
          ? w.year < 1970
          : eraFilter === '70s80s'
          ? w.year >= 1970 && w.year <= 1989
          : eraFilter === '90s00s'
          ? w.year >= 1990 && w.year <= 2009
          : eraFilter === '2010s'
          ? w.year >= 2010 && w.year <= 2019
          : w.year >= 2020;

      const moodOk =
        activeMood.id === 'all'
          ? true
          : w.criticScore >= activeMood.minCriticScore &&
            w.genres.some((g) => activeMood.genres.includes(g));

      const searchOk =
        q === '' ||
        w.title.toLowerCase().includes(q) ||
        w.directorName.toLowerCase().includes(q) ||
        w.motif.composer.toLowerCase().includes(q) ||
        w.cast.some((c) => c.actor.toLowerCase().includes(q) || c.role.toLowerCase().includes(q));

      return formatOk && genreOk && eraOk && moodOk && searchOk;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'director') {
        return a.directorName.localeCompare(b.directorName) || a.title.localeCompare(b.title);
      }
      if (sortBy === 'genre') {
        return (a.genres[0] ?? '').localeCompare(b.genres[0] ?? '') || a.title.localeCompare(b.title);
      }
      if (sortBy === 'year') return b.year - a.year;
      if (sortBy === 'critic') return b.criticScore - a.criticScore;
      if (sortBy === 'gross') {
        return b.financials.worldwideGrossMillions - a.financials.worldwideGrossMillions;
      }
      return 0;
    });
  }, [formatFilter, genreFilter, eraFilter, activeMood, searchQuery, sortBy]);

  const startWorkAudition = (work: MediaWork, modeOverride?: SoundMode, forceUnlock = false) => {
    const media = REAL_MEDIA[work.id];
    soundEngine.startAudition({
      workId: work.id,
      title: work.title,
      motif: work.motif,
      mode: modeOverride ?? soundMode,
      audioPreviewUrl: media?.audioPreviewUrl,
      realTrackTitle: media?.trackTitle,
      realArtistName: media?.artistName,
      forceUnlock,
    });
  };

  const handleHoverStart = (work: MediaWork) => {
    setHoveredWorkId(work.id);
    startWorkAudition(work);
  };

  const handleHoverEnd = () => {
    setHoveredWorkId(null);
    soundEngine.stopAudition(true);
  };

  const handleToggleSound = () => {
    if (soundMode === 'off') {
      soundEngine.unlock();
      setSoundMode('on');
    } else {
      setSoundMode('off');
    }
  };

  const handleUnlockAndPlay = (work?: MediaWork) => {
    soundEngine.unlock();
    setSoundMode('on');
    if (work) {
      startWorkAudition(work, 'on', true);
    }
  };

  const handleToggleSave = (workId: string) => {
    setWatchlistIds((prev) => {
      const exists = prev.includes(workId);
      const next = exists ? prev.filter((id) => id !== workId) : [...prev, workId];
      const title = WORKS.find((w) => w.id === workId)?.title ?? 'Title';
      showToast(exists ? `Removed "${title}" from Watchlist` : `Added "${title}" to Watchlist`);
      return next;
    });
  };

  const handleToggleNotify = (workId: string) => {
    setNotifiedIds((prev) => {
      const exists = prev.includes(workId);
      const next = exists ? prev.filter((id) => id !== workId) : [...prev, workId];
      const work = WORKS.find((w) => w.id === workId);
      showToast(
        exists
          ? `Muted release alert for ${work?.title ?? 'title'}`
          : `Release alert scheduled for ${work?.title ?? 'title'} (${work?.releaseDateLabel ?? ''})`
      );
      return next;
    });
    void toggleAlertInBackend(workId);
  };

  const handleSaveUserReview = (workId: string, rating: number, note: string) => {
    const entry: UserReviewEntry = {
      workId,
      rating,
      note,
      updatedAt: new Date().toISOString(),
    };
    setUserReviews((prev) => ({
      ...prev,
      [workId]: entry,
    }));
    void persistReviewToBackend(entry);
  };

  const handleOpenWorkById = (workId: string, fallbackTitle?: string) => {
    const found = WORKS.find((w) => w.id === workId);
    if (found) {
      setSelectedWork(found);
    } else if (fallbackTitle) {
      showToast(`"${fallbackTitle}" is indexed as a career credit.`);
    }
  };

  const handleJumpToDirector = (directorId: string) => {
    const hasMonograph = DIRECTORS.some((d) => d.id === directorId);
    if (hasMonograph) {
      setSelectedDirectorId(directorId);
    } else {
      showToast('Showing featured auteur monographs — this filmmaker is indexed in the catalog grid.');
    }
    setSelectedWork(null);
    setActiveRoom('filmographies');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToActor = (actorId: string) => {
    setSelectedActorId(actorId);
    setSelectedWork(null);
    setActiveRoom('filmographies');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setFormatFilter('all');
    setGenreFilter('All Genres');
    setEraFilter('all');
    setActiveMoodId('all');
    setSearchQuery('');
    setSortBy('curated');
  };

  const handleSurprisePick = () => {
    const pool = filteredWorks.length > 0 ? filteredWorks : WORKS;
    const candidates = selectedWork ? pool.filter((w) => w.id !== selectedWork.id) : pool;
    const pick = (candidates.length > 0 ? candidates : pool)[
      Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : pool.length))
    ];
    if (!pick) return;
    setSelectedWork(pick);
    handleUnlockAndPlay(pick);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showLanding) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (showShortcutsModal) {
          setShowShortcutsModal(false);
        } else if (selectedWork) {
          soundEngine.stopAudition(true);
          setSelectedWork(null);
        } else if (isWatchGuideOpen) {
          setIsWatchGuideOpen(false);
        } else if (showSearchInput) {
          setShowSearchInput(false);
          setSearchQuery('');
        }
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        setShowSearchInput(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
      } else if (e.key.toLowerCase() === 'm') {
        setSoundMode((prev) => {
          if (prev === 'off') {
            soundEngine.unlock();
            return 'on';
          }
          return 'off';
        });
      } else if (e.key.toLowerCase() === 'r') {
        const pool = filteredWorks.length > 0 ? filteredWorks : WORKS;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) {
          setSelectedWork(pick);
          soundEngine.unlock();
          setSoundMode('on');
          startWorkAudition(pick, 'on', true);
        }
      } else if (e.key === '1') {
        setActiveRoom('grid');
      } else if (e.key === '2') {
        setActiveRoom('list');
      } else if (e.key === '3') {
        setActiveRoom('constellation');
      } else if (e.key === '4') {
        setActiveRoom('filmographies');
      } else if (e.key === '5') {
        setActiveRoom('ledger');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLanding, selectedWork, isWatchGuideOpen, showSearchInput, showShortcutsModal, filteredWorks]);

  const savedWorks = useMemo(
    () => WORKS.filter((w) => watchlistIds.includes(w.id)),
    [watchlistIds]
  );

  const notifiedWorks = useMemo(
    () => WORKS.filter((w) => notifiedIds.includes(w.id)),
    [notifiedIds]
  );

  const upcomingCount = useMemo(
    () => WORKS.filter((w) => w.status === 'Upcoming 2026–2027').length,
    []
  );

  const totalBoxOfficeBillions = useMemo(
    () => WORKS.reduce((acc, w) => acc + (w.financials.worldwideGrossMillions || 0), 0) / 1000,
    []
  );

  const hoveredListIndex = useMemo(
    () => (activeRoom === 'list' && hoveredWorkId ? filteredWorks.findIndex((w) => w.id === hoveredWorkId) : -1),
    [activeRoom, hoveredWorkId, filteredWorks]
  );
  const hoveredListWork = hoveredListIndex >= 0 ? filteredWorks[hoveredListIndex] : null;
  const hoveredListMedia = hoveredListWork ? REAL_MEDIA[hoveredListWork.id] : undefined;

  const isCatalogRoom = activeRoom === 'grid' || activeRoom === 'list' || activeRoom === 'constellation';

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#050507] text-[#171717] dark:text-[#f5f5f4] transition-colors">
      {showLanding && (
        <CinemaCameraLanding
          totalWorks={WORKS.length}
          featuredWorks={WORKS}
          theme={theme}
          soundMode={soundMode}
          playingWorkId={audition.isPlayingMusic ? audition.activeWorkId : null}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onToggleSound={handleToggleSound}
          onPreviewTheme={(w) => {
            soundEngine.unlock();
            setSoundMode('on');
            startWorkAudition(w, 'on', true);
          }}
          onStopAudio={() => soundEngine.stopAudition(true)}
          onStartRoll={() => soundEngine.playCameraRoll(soundMode)}
          onEntered={(openWork) => {
            setShowLanding(false);
            if (openWork) {
              setSelectedWork(openWork);
            }
          }}
        />
      )}

      <Header
        totalWorks={WORKS.length}
        activeRoom={activeRoom}
        watchlistCount={watchlistIds.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSelectRoom={(room) => {
          setActiveRoom(room);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onOpenWatchGuide={() => setIsWatchGuideOpen(true)}
      />

      {/* Mobile Room Switcher */}
      <div className="md:hidden border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#050507] px-4 py-2 flex items-center gap-3 overflow-x-auto text-[11px] uppercase tracking-wider font-medium">
        {(
          [
            { id: 'grid', label: '[ Grid ]' },
            { id: 'list', label: '[ List ]' },
            { id: 'constellation', label: '[ Constellation ]' },
            { id: 'filmographies', label: 'Filmographies' },
            { id: 'ledger', label: 'Slate & Ledger' },
          ] as { id: ArchiveRoom; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveRoom(item.id)}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoom === item.id
                ? 'text-[#BE123C] dark:text-[#FB7185] underline underline-offset-4'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Minimal Control, Mood Curator, Sorting, Search & Music Wave Strip */}
      {isCatalogRoom && (
        <div className="relative z-30 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#050507] transition-colors">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-13 flex items-center justify-between gap-4 overflow-x-auto">
            {/* Left: Filters [+], Accession Count & Inline Mood Curator */}
            <div className="flex items-center gap-4 lg:gap-5 shrink-0">
              <button
                type="button"
                onClick={() => setShowFiltersPanel((v) => !v)}
                aria-expanded={showFiltersPanel}
                className="text-xs uppercase tracking-wider font-medium text-[#171717] dark:text-[#f5f5f4] cursor-pointer whitespace-nowrap shrink-0"
              >
                Filters [{showFiltersPanel ? '-' : '+'}]
              </button>

              <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400 tabular-nums whitespace-nowrap shrink-0">
                {String(filteredWorks.length).padStart(3, '0')} / {String(WORKS.length).padStart(3, '0')}
              </span>

              <div className="hidden xl:flex items-center gap-3.5 pl-4 border-l border-neutral-200 dark:border-neutral-800">
                {MOOD_PRESETS.map((mood) => {
                  const active = mood.id === activeMoodId;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      title={mood.description}
                      onClick={() => setActiveMoodId(mood.id)}
                      className={`inline-flex items-center gap-1 text-[11px] uppercase tracking-wider font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#171717] dark:text-[#f5f5f4]'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-[#171717] dark:hover:text-[#f5f5f4]'
                      }`}
                    >
                      <span className="font-mono inline-flex items-center">
                        [
                        <span
                          className={`inline-block mx-1 w-1.5 h-1.5 bg-[#171717] dark:bg-[#f5f5f4] transition-transform duration-150 ${
                            active ? 'scale-100' : 'scale-0'
                          }`}
                        />
                        ]
                      </span>
                      <span>{mood.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Sort Dropdown, Expanding Search, Real/Illustrated Plate Switch & Music Wave Toggle */}
            <div className="flex items-center gap-2.5 shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogSortOrder)}
                aria-label="Sort catalog"
                className="px-2.5 py-1 bg-[#FAFAFA] dark:bg-[#17171a] border border-neutral-300 dark:border-neutral-700 text-[11px] font-medium text-[#171717] dark:text-[#f5f5f4] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#BE123C]"
              >
                <option value="curated">Sort: Curated Order</option>
                <option value="director">Sort: Director Name (A–Z)</option>
                <option value="genre">Sort: Genre (A–Z)</option>
                <option value="year">Sort: Release Year</option>
                <option value="gross">Sort: Box Office Gross</option>
                <option value="critic">Sort: Critical Acclaim</option>
              </select>

              <div className="flex items-center gap-2">
                {showSearchInput && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Title, cast, director... (/)"
                      aria-label="Search cinema archive"
                      autoFocus
                      className="pl-7 pr-2 py-1 w-40 sm:w-48 bg-[#FAFAFA] dark:bg-[#17171a] border-b border-[#171717] dark:border-[#f5f5f4] text-xs text-[#171717] dark:text-[#f5f5f4] placeholder:text-neutral-400 focus:outline-none"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowSearchInput((s) => !s)}
                  aria-expanded={showSearchInput}
                  title="Search archive (/)"
                  className="sweep-btn text-xs uppercase tracking-wider font-medium text-[#171717] dark:text-[#f5f5f4] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{showSearchInput ? 'Close Search' : 'Search'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSurprisePick}
                title="Surprise Pick — Open a random title & play its theme"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-[#FAFAFA] dark:bg-[#17171a] text-[#171717] dark:text-[#f5f5f4] hover:border-[#BE123C] dark:hover:border-[#FB7185] text-[11px] uppercase tracking-wider font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="w-3 h-3 text-[#BE123C] dark:text-[#FB7185]" />
                <span className="hidden sm:inline">Surprise</span>
              </button>

              <MusicWaveToggle
                soundMode={soundMode}
                isPlaying={audition.isPlayingMusic}
                onToggle={handleToggleSound}
              />
            </div>
          </div>

          {/* Compact Mood Curator Bar for < xl screens */}
          <div className="xl:hidden border-t border-neutral-100 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#141416] px-6 py-2 flex items-center gap-4 overflow-x-auto">
            <span className="text-[10px] uppercase tracking-widest text-[#BE123C] dark:text-[#FB7185] font-medium whitespace-nowrap shrink-0">
              Mood Curator
            </span>
            {MOOD_PRESETS.map((mood) => {
              const active = mood.id === activeMoodId;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => setActiveMoodId(mood.id)}
                  className={`inline-flex items-center gap-1 text-[11px] uppercase tracking-wider font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#171717] dark:text-[#f5f5f4]' : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  <span className="font-mono">
                    [
                    <span
                      className={`inline-block mx-0.5 w-1.5 h-1.5 bg-[#171717] dark:bg-[#f5f5f4] ${
                        active ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    ]
                  </span>
                  <span>{mood.label}</span>
                </button>
              );
            })}
          </div>

          {/* Expandable Filters Drawer */}
          {showFiltersPanel && (
            <div className="border-t border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#141416] px-6 lg:px-10 py-4">
              <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `All Works (${WORKS.length})` },
                      { id: 'Film', label: 'Feature Films' },
                      { id: 'Series', label: 'Television Series' },
                      { id: 'upcoming', label: '2026–2027 Slate' },
                    ] as const
                  ).map((tab) => {
                    const active = formatFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFormatFilter(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs uppercase tracking-wider font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717]'
                            : 'bg-white dark:bg-[#1c1c20] border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-[#171717] dark:hover:border-[#f5f5f4]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 hidden md:inline">
                    {activeMood.label}: {activeMood.description}
                  </span>

                  <select
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    aria-label="Filter by genre"
                    className="px-2.5 py-1.5 bg-white dark:bg-[#1c1c20] border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-[#171717] dark:text-[#f5f5f4] cursor-pointer"
                  >
                    {allGenres.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>

                  <select
                    value={eraFilter}
                    onChange={(e) => setEraFilter(e.target.value as EraFilter)}
                    aria-label="Filter by cinema era"
                    className="px-2.5 py-1.5 bg-white dark:bg-[#1c1c20] border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-[#171717] dark:text-[#f5f5f4] cursor-pointer"
                  >
                    <option value="all">All Eras</option>
                    <option value="classic">Pre-1970 Classics</option>
                    <option value="70s80s">1970s–1980s</option>
                    <option value="90s00s">1990s–2000s</option>
                    <option value="2010s">2010s</option>
                    <option value="2020s">2020s &amp; Upcoming</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as CatalogSortOrder)}
                    aria-label="Sort works"
                    className="px-2.5 py-1.5 bg-white dark:bg-[#1c1c20] border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-[#171717] dark:text-[#f5f5f4] cursor-pointer"
                  >
                    <option value="curated">Order: Curated Archive</option>
                    <option value="director">Order: Director Name (A–Z)</option>
                    <option value="genre">Order: Genre (A–Z)</option>
                    <option value="year">Order: Release Year</option>
                    <option value="gross">Order: Box Office Gross</option>
                    <option value="critic">Order: Critical Acclaim</option>
                  </select>

                  {(formatFilter !== 'all' || genreFilter !== 'All Genres' || eraFilter !== 'all' || activeMoodId !== 'all' || searchQuery !== '' || sortBy !== 'curated') && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs uppercase tracking-wider font-medium text-[#BE123C] dark:text-[#FB7185] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <main className="flex-1 flex flex-col">
        <div key={activeRoom} className="room-enter flex-1 flex flex-col">
        {/* ROOM 1: [ Grid ] — Full-Viewport Infinite Draggable Grid */}
        {activeRoom === 'grid' && (
          filteredWorks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-24 px-6 text-center space-y-4">
              <p className="font-serif text-2xl text-neutral-700 dark:text-neutral-300">
                No works match your current mood and archive filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs uppercase tracking-wider font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] cursor-pointer"
              >
                Reset Catalog Filters
              </button>
            </div>
          ) : (
            <InfiniteDraggableGrid
              works={filteredWorks}
              hoveredWorkId={hoveredWorkId}
              watchlistIds={watchlistIds}
              soundMode={soundMode}
              isAudioUnlocked={audition.isAudioUnlocked}
              onHoverStart={handleHoverStart}
              onHoverEnd={handleHoverEnd}
              onSelectWork={(w) => {
                soundEngine.stopAudition(true);
                setSelectedWork(w);
              }}
              onToggleSave={handleToggleSave}
              onUnlockAudio={handleUnlockAndPlay}
            />
          )
        )}

        {/* ROOM 2: [ List ] — Hover-Inversion Index + Sticky Preview */}
        {activeRoom === 'list' && (
          <section className="flex-1 bg-white dark:bg-[#050507] transition-colors">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10">
              {filteredWorks.length === 0 ? (
                <div className="py-20 text-center space-y-4">
                  <p className="font-serif text-2xl text-neutral-700 dark:text-neutral-300">
                    No works match your current mood and archive filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 text-xs uppercase tracking-wider font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] cursor-pointer"
                  >
                    Reset Catalog Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-8 divide-y divide-neutral-200 dark:divide-neutral-800 border-t border-b border-neutral-200 dark:border-neutral-800">
                    {filteredWorks.map((work, idx) => {
                      const isHot = hoveredWorkId === work.id;
                      const songTitle = REAL_MEDIA[work.id]?.trackTitle || work.motif.themeTitle;
                      return (
                        <div
                          key={work.id}
                          onMouseEnter={() => handleHoverStart(work)}
                          onMouseLeave={handleHoverEnd}
                          onClick={() => {
                            soundEngine.stopAudition(true);
                            setSelectedWork(work);
                          }}
                          className={`group/row relative py-3.5 px-3 flex items-center justify-between gap-4 cursor-pointer transition-colors duration-150 ${
                            isHot
                              ? 'bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717]'
                              : 'bg-white dark:bg-[#050507] text-[#171717] dark:text-[#f5f5f4] hover:bg-[#171717] dark:hover:bg-[#f5f5f4] hover:text-white dark:hover:text-[#171717]'
                          }`}
                        >
                          <div className="flex items-baseline gap-5 min-w-0">
                            <span
                              className={`font-mono text-xs tabular-nums shrink-0 transition-colors ${
                                isHot
                                  ? 'text-neutral-300 dark:text-neutral-600'
                                  : 'text-neutral-400 dark:text-neutral-500 group-hover/row:text-neutral-300 dark:group-hover/row:text-neutral-600'
                              }`}
                            >
                              {String(idx + 1).padStart(3, '0')}
                            </span>
                            <div className="min-w-0 transition-transform duration-300 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover/row:translate-x-2">
                              <p className="font-serif text-2xl font-semibold leading-tight truncate">
                                {work.title}
                              </p>
                              <p
                                className={`text-xs truncate ${
                                  isHot
                                    ? 'text-neutral-300 dark:text-neutral-600'
                                    : 'text-neutral-500 dark:text-neutral-400 group-hover/row:text-neutral-300 dark:group-hover/row:text-neutral-600'
                                }`}
                              >
                                {work.directorName} · {work.genres.slice(0, 2).join(' / ')} · {songTitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-6 shrink-0 text-xs font-mono tabular-nums">
                            <span
                              className={`hidden sm:inline ${
                                isHot
                                  ? 'text-neutral-300 dark:text-neutral-600'
                                  : 'text-neutral-500 dark:text-neutral-400 group-hover/row:text-neutral-300 dark:group-hover/row:text-neutral-600'
                              }`}
                            >
                              {work.year}
                            </span>
                            <span className="hidden md:inline">
                              {work.format === 'Film' && work.financials.worldwideGrossMillions > 0
                                ? `$${work.financials.worldwideGrossMillions.toFixed(0)}M`
                                : work.format}
                            </span>
                            <span
                              className={
                                isHot
                                  ? 'text-[#FDA4AF] dark:text-[#BE123C]'
                                  : 'text-[#BE123C] dark:text-[#FB7185] group-hover/row:text-[#FDA4AF] dark:group-hover/row:text-[#BE123C]'
                              }
                            >
                              {work.criticScore}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Sticky Hover Preview Plate in List Mode */}
                  <div className="hidden lg:block lg:col-span-4 sticky top-20">
                    <div className="bg-[#FAFAFA] dark:bg-[#17171a] border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
                      {hoveredListWork ? (
                        <>
                          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                            <span>
                              {String(hoveredListIndex + 1).padStart(3, '0')} / {String(filteredWorks.length).padStart(3, '0')}
                            </span>
                            <span>{hoveredListWork.artSpec.plateCode}</span>
                          </div>
                          <div className="aspect-[3/4] w-full overflow-hidden bg-white dark:bg-[#0c0c0d]">
                            <PosterArtwork
                              workId={hoveredListWork.id}
                              title={hoveredListWork.title}
                              artSpec={hoveredListWork.artSpec}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-xs text-neutral-700 dark:text-neutral-300">
                            <div className="min-w-0">
                              <p className="font-serif text-base font-semibold text-[#171717] dark:text-[#f5f5f4] truncate">
                                {hoveredListMedia?.trackTitle || hoveredListWork.motif.themeTitle}
                              </p>
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                                {hoveredListMedia?.artistName || hoveredListWork.motif.composer}
                              </p>
                            </div>
                            {soundMode === 'on' && (
                              <span className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                                <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '0ms' }} />
                                <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '150ms' }} />
                                <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '300ms' }} />
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="aspect-[3/4] w-full flex flex-col items-center justify-center text-center p-6 bg-white dark:bg-[#111113] text-neutral-500 dark:text-neutral-400">
                          <p className="font-serif text-xl text-[#171717] dark:text-[#f5f5f4]">Archival Index Preview</p>
                          <p className="mt-2 text-xs leading-relaxed">
                            Hover any row in the index to inspect its poster plate and play its theme song.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ROOM 3: [ Constellation ] — Deep-Space Auteur Orbit Map */}
        {activeRoom === 'constellation' && (
          filteredWorks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-24 px-6 text-center space-y-4">
              <p className="font-serif text-2xl text-neutral-700 dark:text-neutral-300">
                No works match your current mood and archive filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs uppercase tracking-wider font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] cursor-pointer"
              >
                Reset Catalog Filters
              </button>
            </div>
          ) : (
            <CinemaConstellation
              works={filteredWorks}
              watchlistIds={watchlistIds}
              soundMode={soundMode}
              hoveredWorkId={hoveredWorkId}
              onSelectWork={(w) => {
                soundEngine.stopAudition(true);
                setSelectedWork(w);
              }}
              onToggleSave={handleToggleSave}
              onHoverStart={handleHoverStart}
              onHoverEnd={handleHoverEnd}
            />
          )
        )}

        {/* ROOM 4: Filmographies — Directors & Main Cast Clickable Filmographies */}
        {activeRoom === 'filmographies' && (
          <DirectorsAndCastSection
            directors={DIRECTORS}
            actors={ACTORS}
            selectedDirectorId={selectedDirectorId}
            onSelectDirector={setSelectedDirectorId}
            selectedActorId={selectedActorId}
            onSelectActor={setSelectedActorId}
            onOpenWorkById={handleOpenWorkById}
          />
        )}

        {/* ROOM 5: Slate & Ledger — Monograph, Upcoming Calendar, Box Office Scatter & Double Feature Salon */}
        {activeRoom === 'ledger' && (
          <>
            <HeroExhibition
              totalWorks={WORKS.length}
              totalBoxOfficeBillions={totalBoxOfficeBillions}
              soundMode={soundMode}
              onToggleSound={handleToggleSound}
              audition={audition}
              upcomingCount={upcomingCount}
              onBrowseCatalog={() => {
                setActiveRoom('grid');
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }}
            />

            <UpcomingReleasesSection
              works={WORKS}
              notifiedIds={notifiedIds}
              onToggleNotify={handleToggleNotify}
              onSelectWork={setSelectedWork}
              onHoverStart={handleHoverStart}
              onHoverEnd={handleHoverEnd}
            />

            <BoxOfficeLedgerSection works={WORKS} onSelectWork={setSelectedWork} />

            <DoubleFeatureCurator
              works={WORKS}
              onSelectWork={setSelectedWork}
              onPlayTheme={(w) => handleUnlockAndPlay(w)}
            />
          </>
        )}
        </div>
      </main>

      {/* Footer rendered on scrollable rooms so full-bleed Grid stays pure 100dvh */}
      {(activeRoom === 'list' || activeRoom === 'constellation' || activeRoom === 'filmographies' || activeRoom === 'ledger') && (
        <footer className="bg-white dark:bg-[#050507] border-t border-neutral-200 dark:border-neutral-800 py-10 transition-colors">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#171717] dark:text-[#f5f5f4] tabular-nums">
                {String(WORKS.length).padStart(3, '0')}
              </span>
              <span className="font-serif text-base font-semibold text-[#171717] dark:text-[#f5f5f4]">
                Celluloid Folio
              </span>
              <span aria-hidden="true">·</span>
              <span>Cinema &amp; Television Monograph</span>
            </div>
            <div className="flex flex-wrap items-center gap-5 uppercase tracking-wider">
              <button
                type="button"
                onClick={() => setActiveRoom('grid')}
                className="sweep-btn cursor-pointer"
              >
                <span>[ Grid ]</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRoom('list')}
                className="sweep-btn cursor-pointer"
              >
                <span>[ List ]</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRoom('constellation')}
                className="sweep-btn cursor-pointer"
              >
                <span>[ Constellation ]</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRoom('filmographies')}
                className="sweep-btn cursor-pointer"
              >
                <span>Filmographies</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRoom('ledger')}
                className="sweep-btn cursor-pointer"
              >
                <span>Slate &amp; Ledger</span>
              </button>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(true)}
                className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 hover:text-[#171717] dark:hover:text-[#f5f5f4] transition-colors cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Shortcuts (?)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.stopAudition(true);
                  setShowLanding(true);
                }}
                className="text-neutral-500 dark:text-neutral-400 hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors cursor-pointer"
              >
                Camera Intro
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Dossier Modal */}
      <WorkDossierModal
        work={selectedWork}
        isSaved={selectedWork ? watchlistIds.includes(selectedWork.id) : false}
        isNotified={selectedWork ? notifiedIds.includes(selectedWork.id) : false}
        userReview={selectedWork ? userReviews[selectedWork.id] : undefined}
        isAuditionPlaying={
          Boolean(
            selectedWork &&
              audition.activeWorkId === selectedWork.id &&
              audition.isPlayingMusic
          )
        }
        onClose={() => {
          soundEngine.stopAudition(true);
          setSelectedWork(null);
        }}
        onToggleSave={handleToggleSave}
        onToggleNotify={handleToggleNotify}
        onSaveUserReview={handleSaveUserReview}
        onPlayTheme={(w) => {
          soundEngine.unlock();
          setSoundMode('on');
          startWorkAudition(w, 'on', true);
        }}
        onStopAudio={() => soundEngine.stopAudition(true)}
        onJumpToDirector={handleJumpToDirector}
        onJumpToActor={handleJumpToActor}
      />

      {/* Watch Picker & Watchlist Drawer */}
      <WatchGuideDrawer
        isOpen={isWatchGuideOpen}
        onClose={() => setIsWatchGuideOpen(false)}
        allWorks={WORKS}
        savedWorks={savedWorks}
        notifiedWorks={notifiedWorks}
        watchlistIds={watchlistIds}
        userReviews={userReviews}
        playingWorkId={audition.isPlayingMusic ? audition.activeWorkId : null}
        onSelectWork={setSelectedWork}
        onToggleSave={handleToggleSave}
        onToggleNotify={handleToggleNotify}
        onPlayTheme={(w) => {
          soundEngine.unlock();
          setSoundMode('on');
          startWorkAudition(w, 'on', true);
        }}
        onStopAudio={() => soundEngine.stopAudition(true)}
      />

      {/* Live Soundtrack Now-Playing Strip */}
      {audition.isPlayingMusic && audition.activeWorkTitle && !selectedWork && (
        <div
          aria-live="polite"
          className="fixed bottom-12 left-6 z-40 pointer-events-none hidden sm:flex items-center gap-3 px-3.5 py-2 bg-white/95 dark:bg-[#0c0c10]/95 border border-neutral-200 dark:border-neutral-800 shadow-lg max-w-xs"
        >
          <span className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
            <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '0ms' }} />
            <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '120ms' }} />
            <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '240ms' }} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#171717] dark:text-[#f5f5f4] truncate">
              {audition.activeThemeTitle}
            </p>
            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
              {audition.activeWorkTitle} · {audition.activeComposer}
            </p>
          </div>
        </div>
      )}

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#171717] text-xs font-medium shadow-lg pointer-events-none"
        >
          {toastMessage}
        </div>
      )}

      {/* Keyboard Shortcuts Reference Modal */}
      {showShortcutsModal && (
        <div
          className="backdrop-enter fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard Shortcuts"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="modal-panel-enter w-full max-w-md bg-white dark:bg-[#141416] border border-neutral-300 dark:border-neutral-800 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                  Archive Navigation
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#171717] dark:text-[#f5f5f4]">
                  Keyboard Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                aria-label="Close shortcuts guide"
                className="p-1.5 text-neutral-500 hover:text-[#171717] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { key: '1 – 5', desc: 'Switch between Grid, List, Constellation, Filmographies & Ledger' },
                { key: '/', desc: 'Open and focus archive search bar' },
                { key: 'M', desc: 'Mute or unmute hover soundtrack previews' },
                { key: 'R', desc: 'Surprise Pick — open a random title and play its theme' },
                { key: '?', desc: 'Toggle this shortcuts reference' },
                { key: 'Esc', desc: 'Close active dossier, drawer, or search' },
              ].map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-4 py-1.5 border-b border-neutral-100 dark:border-neutral-800/70 last:border-b-0">
                  <span className="text-neutral-600 dark:text-neutral-300">{row.desc}</span>
                  <kbd className="font-mono text-[11px] px-2 py-0.5 bg-[#FAFAFA] dark:bg-[#1c1c20] border border-neutral-300 dark:border-neutral-700 text-[#171717] dark:text-[#f5f5f4] shrink-0">
                    {row.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
