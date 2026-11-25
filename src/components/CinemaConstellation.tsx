import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Compass,
  Disc3,
  ExternalLink,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MediaWork, SoundMode } from '../types/cinema';
import { REAL_MEDIA } from '../data/realMedia';
import { PosterArtwork } from './PosterArtwork';

interface CinemaConstellationProps {
  works: MediaWork[];
  watchlistIds: string[];
  soundMode: SoundMode;
  hoveredWorkId: string | null;
  onSelectWork: (work: MediaWork) => void;
  onToggleSave: (workId: string) => void;
  onHoverStart: (work: MediaWork) => void;
  onHoverEnd: () => void;
}

type ConstellationId =
  | 'all'
  | 'time-memory'
  | 'crime-shadow'
  | 'power-dynasty'
  | 'poetic-solitude'
  | 'myth-odyssey';

interface ConstellationDef {
  id: ConstellationId;
  label: string;
  subtitle: string;
  centerX: number;
  centerY: number;
  starColor: string;
  match: (w: MediaWork) => boolean;
}

const CONSTELLATIONS: ConstellationDef[] = [
  {
    id: 'all',
    label: 'All Constellations',
    subtitle: 'Full orbital map of every indexed title and cross-auteur filament.',
    centerX: 50,
    centerY: 50,
    starColor: '#FDA4AF',
    match: () => true,
  },
  {
    id: 'time-memory',
    label: 'Time & Memory',
    subtitle: 'Relativistic sci-fi, speculative enigmas, and fractured chronology.',
    centerX: 24,
    centerY: 30,
    starColor: '#93C5FD',
    match: (w) =>
      w.genres.some((g) => ['Sci-Fi', 'Mystery', 'Psychological Drama', 'Ecological Epic'].includes(g)),
  },
  {
    id: 'crime-shadow',
    label: 'Crime & Shadow',
    subtitle: 'Neo-noir labyrinths, moral reckonings, and midnight tension.',
    centerX: 76,
    centerY: 28,
    starColor: '#FB7185',
    match: (w) =>
      w.genres.some((g) =>
        ['Crime', 'Thriller', 'Neo-Noir', 'Southern Gothic', 'Gangster', 'Psychological Thriller', 'Horror', 'Espionage'].includes(g)
      ),
  },
  {
    id: 'power-dynasty',
    label: 'Power & Dynasty',
    subtitle: 'Institutional satires, empires, historical tragedies, and ambition.',
    centerX: 74,
    centerY: 72,
    starColor: '#FCD34D',
    match: (w) =>
      w.genres.some((g) =>
        ['Political Tragedy', 'Historical Drama', 'Biography', 'Satire', 'War', 'Tragedy', 'Period Drama', 'Media Power'].includes(g)
      ),
  },
  {
    id: 'poetic-solitude',
    label: 'Poetic Solitude',
    subtitle: 'Intimate character portraits, unspoken longing, and musical craft.',
    centerX: 25,
    centerY: 72,
    starColor: '#C4B5FD',
    match: (w) =>
      w.genres.some((g) =>
        ['Romance', 'Drama', 'Art House', 'Gothic Romance', 'Literary', 'Comedy', 'Capers', 'Coming of Age'].includes(g)
      ),
  },
  {
    id: 'myth-odyssey',
    label: 'Myth & Odyssey',
    subtitle: 'Monumental journeys, hand-drawn realms, and mythic scale.',
    centerX: 50,
    centerY: 50,
    starColor: '#6EE7B7',
    match: (w) =>
      w.genres.some((g) => ['Epic', 'Animation', 'Fantasy', 'Adventure', 'Action', 'Family', 'Western'].includes(g)),
  },
];

function classifyConstellation(work: MediaWork): ConstellationDef {
  for (let i = 1; i < CONSTELLATIONS.length; i++) {
    if (CONSTELLATIONS[i].match(work)) {
      return CONSTELLATIONS[i];
    }
  }
  return CONSTELLATIONS[4];
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface StarNode {
  work: MediaWork;
  cluster: ConstellationDef;
  x: number;
  y: number;
  radius: number;
}

type FilamentReason = 'Same Director' | 'Same Composer' | 'Shared Genre';

interface FilamentLink {
  target: MediaWork;
  reason: FilamentReason;
  strength: number;
}

/** Finds shortest Director/Composer/Genre path between two works across the visible constellation. */
function findOrbitBridge(
  startId: string,
  goalId: string,
  pool: MediaWork[],
  enabledReasons: { director: boolean; composer: boolean; genre: boolean }
): { pathIds: string[]; edges: { from: string; to: string; reason: FilamentReason }[] } | null {
  if (startId === goalId) return { pathIds: [startId], edges: [] };
  const byId = new Map(pool.map((w) => [w.id, w]));
  if (!byId.has(startId) || !byId.has(goalId)) return null;

  const getNeighbors = (w: MediaWork): { id: string; reason: FilamentReason }[] => {
    const out: { id: string; reason: FilamentReason }[] = [];
    for (const cand of pool) {
      if (cand.id === w.id) continue;
      if (enabledReasons.director && cand.directorId === w.directorId) {
        out.push({ id: cand.id, reason: 'Same Director' });
      } else if (
        enabledReasons.composer &&
        cand.motif.composer === w.motif.composer &&
        cand.motif.composer !== 'Various Artists'
      ) {
        out.push({ id: cand.id, reason: 'Same Composer' });
      } else if (enabledReasons.genre && cand.genres[0] && cand.genres[0] === w.genres[0]) {
        out.push({ id: cand.id, reason: 'Shared Genre' });
      }
    }
    return out;
  };

  const queue: string[] = [startId];
  const parent = new Map<string, { prev: string; reason: FilamentReason } | null>();
  parent.set(startId, null);

  while (queue.length > 0) {
    const currId = queue.shift()!;
    const currWork = byId.get(currId);
    if (!currWork) continue;

    for (const next of getNeighbors(currWork)) {
      if (!parent.has(next.id)) {
        parent.set(next.id, { prev: currId, reason: next.reason });
        if (next.id === goalId) {
          const pathIds: string[] = [goalId];
          const edges: { from: string; to: string; reason: FilamentReason }[] = [];
          let cursor: string = goalId;
          while (cursor !== startId) {
            const info = parent.get(cursor);
            if (!info) break;
            edges.unshift({ from: info.prev, to: cursor, reason: info.reason });
            pathIds.unshift(info.prev);
            cursor = info.prev;
          }
          return { pathIds, edges };
        }
        queue.push(next.id);
      }
    }
  }
  return null;
}

export const CinemaConstellation: React.FC<CinemaConstellationProps> = ({
  works,
  watchlistIds,
  soundMode,
  hoveredWorkId,
  onSelectWork,
  onToggleSave,
  onHoverStart,
  onHoverEnd,
}) => {
  const [activeCluster, setActiveCluster] = useState<ConstellationId>('all');
  const [lockedWorkId, setLockedWorkId] = useState<string | null>(works[0]?.id ?? null);
  const [blindDrawCount, setBlindDrawCount] = useState(0);

  // Interactive Zoom & Pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  // Kinship layer toggles
  const [showDirectorLinks, setShowDirectorLinks] = useState(true);
  const [showComposerLinks, setShowComposerLinks] = useState(true);
  const [showGenreLinks, setShowGenreLinks] = useState(true);

  // Celestial Drift auto-tour
  const [isDrifting, setIsDrifting] = useState(false);

  // Two-work Orbit Bridge finder
  const [bridgeTargetId, setBridgeTargetId] = useState<string>('');

  // Organic Sky Seed for constellation randomness
  const [skySeed, setSkySeed] = useState(17);

  const visibleWorks = useMemo(() => {
    const def = CONSTELLATIONS.find((c) => c.id === activeCluster) ?? CONSTELLATIONS[0];
    if (def.id === 'all') return works;
    return works.filter((w) => def.match(w));
  }, [works, activeCluster]);

  // Subtle ambient deep-sky background stars (non-interactive)
  const backgroundStars = useMemo(() => {
    const rng = createRng(skySeed * 997 + 41);
    return Array.from({ length: 130 }, () => ({
      x: rng() * 980 + 10,
      y: rng() * 620 + 10,
      r: 0.55 + rng() * 1.15,
      opacity: 0.14 + rng() * 0.42,
    }));
  }, [skySeed]);

  const { nodes, skeletonEdges } = useMemo(() => {
    const placed: StarNode[] = [];

    if (activeCluster === 'all') {
      const grouped = new Map<ConstellationId, MediaWork[]>();
      visibleWorks.forEach((w) => {
        const cls = classifyConstellation(w);
        const list = grouped.get(cls.id) ?? [];
        list.push(w);
        grouped.set(cls.id, list);
      });

      grouped.forEach((items, clusterId) => {
        const def = CONSTELLATIONS.find((c) => c.id === clusterId) ?? CONSTELLATIONS[1];
        const cx = (def.centerX / 100) * 1000;
        const cy = (def.centerY / 100) * 640;

        items.forEach((work) => {
          const rng = createRng(hashString(`${work.id}:${skySeed}:${clusterId}`));
          // Organic two-arm celestial drift rather than a rigid uniform circle
          const arm = rng() < 0.5 ? 0 : Math.PI * (0.85 + rng() * 0.35);
          const angle = arm + (rng() - 0.5) * 2.35;
          const radial = Math.pow(rng(), 0.62) * 158;
          const jitterX = (rng() - 0.5) * 48;
          const jitterY = (rng() - 0.5) * 42;
          const x = Math.max(40, Math.min(960, cx + Math.cos(angle) * radial * 1.15 + jitterX));
          const y = Math.max(40, Math.min(600, cy + Math.sin(angle) * radial * 0.84 + jitterY));
          const radius = work.criticScore >= 94 ? 6.0 : work.criticScore >= 88 ? 4.6 : 3.5;
          placed.push({ work, cluster: def, x, y, radius });
        });
      });
    } else {
      const def = CONSTELLATIONS.find((c) => c.id === activeCluster) ?? CONSTELLATIONS[1];
      visibleWorks.forEach((work) => {
        const rng = createRng(hashString(`${work.id}:${skySeed}:${activeCluster}`));
        const angle = rng() * Math.PI * 2;
        const radial = 36 + Math.pow(rng(), 0.58) * 255;
        const x = Math.max(52, Math.min(948, 500 + Math.cos(angle) * radial * 1.48 + (rng() - 0.5) * 65));
        const y = Math.max(52, Math.min(588, 320 + Math.sin(angle) * radial * 0.88 + (rng() - 0.5) * 55));
        const radius = work.criticScore >= 94 ? 6.6 : work.criticScore >= 88 ? 5.2 : 4.1;
        placed.push({ work, cluster: def, x, y, radius });
      });
    }

    // Gentle pairwise repulsion pass so organic random stars stay legible and never overlap completely
    const minDist = activeCluster === 'all' ? 19 : 28;
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const dx = placed[j].x - placed[i].x;
          const dy = placed[j].y - placed[i].y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < minDist * minDist) {
            const d = Math.sqrt(d2);
            const push = (minDist - d) * 0.5;
            const nx = dx / d;
            const ny = dy / d;
            placed[i].x = Math.max(38, Math.min(962, placed[i].x - nx * push));
            placed[i].y = Math.max(38, Math.min(602, placed[i].y - ny * push));
            placed[j].x = Math.max(38, Math.min(962, placed[j].x + nx * push));
            placed[j].y = Math.max(38, Math.min(602, placed[j].y + ny * push));
          }
        }
      }
    }

    // Build faint skeletal constellation lines between nearest top stars in each cluster (star-chart aesthetic)
    const edges: { x1: number; y1: number; x2: number; y2: number; color: string }[] = [];
    const byCluster = new Map<ConstellationId, StarNode[]>();
    placed.forEach((n) => {
      const arr = byCluster.get(n.cluster.id) ?? [];
      arr.push(n);
      byCluster.set(n.cluster.id, arr);
    });

    byCluster.forEach((clusterNodes) => {
      const anchors = [...clusterNodes]
        .sort((a, b) => b.work.criticScore - a.work.criticScore)
        .slice(0, Math.min(9, clusterNodes.length));
      if (anchors.length < 2) return;
      const connected = new Set<number>([0]);
      while (connected.size < anchors.length) {
        let bestFrom = 0;
        let bestTo = -1;
        let bestDist = Infinity;
        connected.forEach((i) => {
          for (let j = 0; j < anchors.length; j++) {
            if (connected.has(j)) continue;
            const dx = anchors[i].x - anchors[j].x;
            const dy = anchors[i].y - anchors[j].y;
            const dist = dx * dx + dy * dy;
            if (dist < bestDist) {
              bestDist = dist;
              bestFrom = i;
              bestTo = j;
            }
          }
        });
        if (bestTo === -1) break;
        connected.add(bestTo);
        edges.push({
          x1: anchors[bestFrom].x,
          y1: anchors[bestFrom].y,
          x2: anchors[bestTo].x,
          y2: anchors[bestTo].y,
          color: anchors[bestFrom].cluster.starColor,
        });
      }
    });

    return { nodes: placed, skeletonEdges: edges };
  }, [visibleWorks, activeCluster, skySeed]);

  const activeWork = useMemo(() => {
    if (hoveredWorkId) {
      const hovered = visibleWorks.find((w) => w.id === hoveredWorkId);
      if (hovered) return hovered;
    }
    if (lockedWorkId) {
      const locked = visibleWorks.find((w) => w.id === lockedWorkId);
      if (locked) return locked;
    }
    return visibleWorks[0] ?? null;
  }, [hoveredWorkId, lockedWorkId, visibleWorks]);

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.work.id, n])), [nodes]);
  const activeNode = activeWork ? nodeById.get(activeWork.id) ?? null : null;

  const kinshipLinks: FilamentLink[] = useMemo(() => {
    if (!activeWork) return [];
    const links: FilamentLink[] = [];
    for (const candidate of visibleWorks) {
      if (candidate.id === activeWork.id) continue;
      if (showDirectorLinks && candidate.directorId === activeWork.directorId) {
        links.push({ target: candidate, reason: 'Same Director', strength: 3 });
      } else if (
        showComposerLinks &&
        candidate.motif.composer === activeWork.motif.composer &&
        candidate.motif.composer !== 'Various Artists'
      ) {
        links.push({ target: candidate, reason: 'Same Composer', strength: 2 });
      } else if (showGenreLinks && candidate.genres[0] && candidate.genres[0] === activeWork.genres[0]) {
        links.push({ target: candidate, reason: 'Shared Genre', strength: 1 });
      }
    }
    return links
      .sort((a, b) => b.strength - a.strength || b.target.criticScore - a.target.criticScore)
      .slice(0, 10);
  }, [activeWork, visibleWorks, showDirectorLinks, showComposerLinks, showGenreLinks]);

  const kinshipNodeMap = useMemo(() => {
    const map = new Map<string, { node: StarNode; link: FilamentLink }>();
    kinshipLinks.forEach((link) => {
      const targetNode = nodeById.get(link.target.id);
      if (targetNode) {
        map.set(link.target.id, { node: targetNode, link });
      }
    });
    return map;
  }, [kinshipLinks, nodeById]);

  const orbitBridge = useMemo(() => {
    if (!activeWork || !bridgeTargetId || bridgeTargetId === activeWork.id) return null;
    return findOrbitBridge(activeWork.id, bridgeTargetId, visibleWorks, {
      director: showDirectorLinks,
      composer: showComposerLinks,
      genre: showGenreLinks,
    });
  }, [activeWork, bridgeTargetId, visibleWorks, showDirectorLinks, showComposerLinks, showGenreLinks]);

  // Celestial Drift guided soundtrack tour
  useEffect(() => {
    if (!isDrifting || visibleWorks.length === 0) return;
    const timer = window.setInterval(() => {
      const pool = kinshipLinks.length > 0 ? kinshipLinks.map((l) => l.target) : visibleWorks;
      const next = pool[Math.floor(Math.random() * pool.length)];
      if (next) {
        setLockedWorkId(next.id);
        onHoverStart(next);
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [isDrifting, kinshipLinks, visibleWorks, onHoverStart]);

  const handleBlindDraw = () => {
    if (visibleWorks.length === 0) return;
    const pool = visibleWorks.filter((w) => w.id !== activeWork?.id);
    const source = pool.length > 0 ? pool : visibleWorks;
    const pick = source[Math.floor(Math.random() * source.length)];
    setLockedWorkId(pick.id);
    setBlindDrawCount((c) => c + 1);
    onHoverStart(pick);
  };

  const resetCamera = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const activeDef = CONSTELLATIONS.find((c) => c.id === activeCluster) ?? CONSTELLATIONS[0];
  const activeMedia = activeWork ? REAL_MEDIA[activeWork.id] : undefined;
  const isSaved = activeWork ? watchlistIds.includes(activeWork.id) : false;

  const sortedForBridge = useMemo(
    () => [...visibleWorks].sort((a, b) => a.title.localeCompare(b.title)),
    [visibleWorks]
  );

  return (
    <section className="flex-1 bg-white dark:bg-[#050507] text-[#171717] dark:text-[#f5f5f4] transition-colors">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-8 space-y-5">
        {/* Constellation Controls Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-neutral-200 dark:border-neutral-800/90">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-medium">
              Celestial Auteur Map · {visibleWorks.length} Indexed Stars
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#171717] dark:text-[#f5f5f4] leading-tight">
              {activeDef.label}
            </h1>
            <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
              {activeDef.subtitle} Drag to pan, zoom to inspect dense clusters, or trace connection paths between any two films.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSkySeed((s) => s + 1 + Math.floor(Math.random() * 97))}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs uppercase tracking-wider font-medium border bg-[#FAFAFA] dark:bg-[#0e0e12] text-[#171717] dark:text-[#f5f5f4] border-neutral-300 dark:border-neutral-700 hover:border-[#171717] dark:hover:border-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle Sky
            </button>

            <button
              type="button"
              onClick={() => setIsDrifting((d) => !d)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs uppercase tracking-wider font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isDrifting
                  ? 'bg-[#BE123C] text-white border-[#BE123C]'
                  : 'bg-[#FAFAFA] dark:bg-[#0e0e12] text-[#171717] dark:text-[#f5f5f4] border-neutral-300 dark:border-neutral-700 hover:border-[#171717] dark:hover:border-white'
              }`}
            >
              {isDrifting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isDrifting ? 'Pause Drift' : 'Celestial Drift'}
            </button>

            <button
              type="button"
              onClick={handleBlindDraw}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#050507] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Blind Draw
            </button>
          </div>
        </div>

        {/* Cluster Tabs + Filament Layer Controls + Bridge Finder */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CONSTELLATIONS.map((c) => {
              const isActive = c.id === activeCluster;
              const count = c.id === 'all' ? works.length : works.filter((w) => c.match(w)).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveCluster(c.id);
                    resetCamera();
                    const nextList = c.id === 'all' ? works : works.filter((w) => c.match(w));
                    if (nextList.length > 0 && !nextList.some((w) => w.id === lockedWorkId)) {
                      setLockedWorkId(nextList[0].id);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs uppercase tracking-wider font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#050507] border-[#171717] dark:border-[#f5f5f4]'
                      : 'bg-[#FAFAFA] dark:bg-[#0e0e12] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-[#171717] dark:hover:border-neutral-500'
                  }`}
                >
                  <span>{c.label}</span>
                  <span className="font-mono text-[10px] opacity-70 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Trace Orbit Bridge Selector */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
            <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 uppercase tracking-wider text-[11px] font-medium">
              <GitBranch className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FB7185]" />
              Orbit Bridge:
            </span>
            <select
              value={bridgeTargetId}
              onChange={(e) => setBridgeTargetId(e.target.value)}
              aria-label="Trace orbit connection path to target work"
              className="px-2.5 py-1.5 bg-[#FAFAFA] dark:bg-[#0e0e12] border border-neutral-300 dark:border-neutral-700 text-xs text-[#171717] dark:text-[#f5f5f4] max-w-[220px] cursor-pointer"
            >
              <option value="">Select destination title...</option>
              {sortedForBridge.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title} ({w.year})
                </option>
              ))}
            </select>
            {bridgeTargetId && (
              <button
                type="button"
                onClick={() => setBridgeTargetId('')}
                className="text-[11px] uppercase tracking-wider text-[#BE123C] dark:text-[#FB7185] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Interactive Star Map & Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 8 Cols: Deep-Space Celestial Astrolabe */}
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              dragRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = (e.clientX - dragRef.current.startX) / zoom;
              const dy = (e.clientY - dragRef.current.startY) / zoom;
              setPan({
                x: Math.max(-350, Math.min(350, dragRef.current.origX + dx)),
                y: Math.max(-240, Math.min(240, dragRef.current.origY + dy)),
              });
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
            className="lg:col-span-8 relative overflow-hidden border border-neutral-200 dark:border-neutral-800/90 bg-[#F7F6F3] dark:bg-[#050507] min-h-[540px] lg:min-h-[650px] cursor-grab active:cursor-grabbing select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 dark:bg-[radial-gradient(circle_at_50%_45%,rgba(190,18,60,0.09)_0%,rgba(59,130,246,0.04)_38%,rgba(5,5,7,0)_74%)]"
            />

            {/* Top-Right Zoom & Reset Camera Controls */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-white/90 dark:bg-[#0c0c10]/90 border border-neutral-200 dark:border-neutral-800 p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.3).toFixed(2))))}
                aria-label="Zoom in constellation"
                className="p-1.5 text-[#171717] dark:text-[#f5f5f4] hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[10px] px-1.5 text-neutral-500 dark:text-neutral-400 tabular-nums">
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.3).toFixed(2))))}
                aria-label="Zoom out constellation"
                className="p-1.5 text-[#171717] dark:text-[#f5f5f4] hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={resetCamera}
                aria-label="Reset camera"
                className="p-1.5 text-[#171717] dark:text-[#f5f5f4] hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <svg
              viewBox="0 0 1000 640"
              className="w-full h-full min-h-[540px] lg:min-h-[650px]"
              role="img"
              aria-label="Interactive cinema constellation map linking films and series by director, composer, and genre"
            >
              <g
                transform={`translate(500 320) scale(${zoom}) translate(${-500 + pan.x} ${-320 + pan.y})`}
              >
                {/* Deep-Space Ambient Starfield Dust */}
                <g className="pointer-events-none">
                  {backgroundStars.map((st, idx) => (
                    <circle
                      key={`bg-${idx}`}
                      cx={st.x}
                      cy={st.y}
                      r={st.r / zoom}
                      className="fill-neutral-400 dark:fill-white"
                      fillOpacity={st.opacity}
                    />
                  ))}
                </g>

                {/* Faint Celestial Constellation Skeletal Lines */}
                <g className="pointer-events-none">
                  {skeletonEdges.map((edge, idx) => (
                    <line
                      key={`skel-${idx}`}
                      x1={edge.x1}
                      y1={edge.y1}
                      x2={edge.x2}
                      y2={edge.y2}
                      stroke={edge.color}
                      strokeOpacity={0.18}
                      strokeWidth={0.9 / zoom}
                    />
                  ))}
                </g>

                {/* Subtle Meridian & Orbit Rings */}
                <g className="stroke-neutral-300/70 dark:stroke-white/[0.05]" fill="none" strokeWidth={1 / zoom}>
                  <circle cx="500" cy="320" r="120" />
                  <circle cx="500" cy="320" r="230" strokeDasharray="3 6" />
                  <circle cx="500" cy="320" r="340" />
                  <line x1="0" y1="320" x2="1000" y2="320" />
                  <line x1="500" y1="0" x2="500" y2="640" />
                </g>

                {/* Cluster Labels */}
                {activeCluster === 'all' &&
                  CONSTELLATIONS.slice(1).map((c) => (
                    <text
                      key={c.id}
                      x={(c.centerX / 100) * 1000}
                      y={(c.centerY / 100) * 640 - 115}
                      textAnchor="middle"
                      className="fill-neutral-400 dark:fill-white/25 text-[10px] uppercase tracking-[0.22em] font-mono pointer-events-none"
                    >
                      {c.label}
                    </text>
                  ))}

                {/* Illuminated Kinship Filaments from Active Star */}
                {activeNode &&
                  Array.from(kinshipNodeMap.values()).map(({ node: targetNode, link }) => {
                    const midX = (activeNode.x + targetNode.x) / 2;
                    const midY = (activeNode.y + targetNode.y) / 2 - 24;
                    const strokeColor =
                      link.reason === 'Same Director'
                        ? '#FB7185'
                        : link.reason === 'Same Composer'
                        ? '#FCD34D'
                        : '#93C5FD';
                    return (
                      <path
                        key={`link-${targetNode.work.id}`}
                        d={`M ${activeNode.x} ${activeNode.y} Q ${midX} ${midY} ${targetNode.x} ${targetNode.y}`}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={(link.reason === 'Same Director' ? 1.6 : 1.1) / zoom}
                        strokeOpacity={0.72}
                        strokeDasharray={link.reason === 'Shared Genre' ? '4 4' : undefined}
                      />
                    );
                  })}

                {/* Highlighted Orbit Bridge Path between Active Star and Selected Target */}
                {orbitBridge &&
                  orbitBridge.edges.map((edge, idx) => {
                    const fromN = nodeById.get(edge.from);
                    const toN = nodeById.get(edge.to);
                    if (!fromN || !toN) return null;
                    return (
                      <g key={`bridge-${idx}`}>
                        <line
                          x1={fromN.x}
                          y1={fromN.y}
                          x2={toN.x}
                          y2={toN.y}
                          stroke="#34D399"
                          strokeWidth={2.6 / zoom}
                          strokeOpacity={0.95}
                        />
                      </g>
                    );
                  })}

                {/* Star Nodes */}
                {nodes.map((node) => {
                  const isSelected = activeWork?.id === node.work.id;
                  const kinship = kinshipNodeMap.get(node.work.id);
                  const isConnected = Boolean(kinship);
                  const isOnBridge = orbitBridge?.pathIds.includes(node.work.id) ?? false;
                  const showLabel =
                    isSelected || isConnected || isOnBridge || zoom >= 1.55 || activeCluster !== 'all';

                  return (
                    <g
                      key={node.work.id}
                      transform={`translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`}
                      className="cursor-pointer group"
                      tabIndex={0}
                      role="button"
                      aria-label={`${node.work.title} (${node.work.year}) directed by ${node.work.directorName}`}
                      onMouseEnter={() => {
                        if (!isDrifting) {
                          setLockedWorkId(node.work.id);
                          onHoverStart(node.work);
                        }
                      }}
                      onMouseLeave={() => {
                        if (!isDrifting) onHoverEnd();
                      }}
                      onFocus={() => setLockedWorkId(node.work.id)}
                      onClick={() => {
                        setIsDrifting(false);
                        setLockedWorkId(node.work.id);
                      }}
                      onDoubleClick={() => onSelectWork(node.work)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectWork(node.work);
                        }
                      }}
                    >
                      <circle r={15 / zoom} fill="transparent" />

                      {(isSelected || isConnected || isOnBridge) && (
                        <circle
                          r={(isSelected ? node.radius + 9 : isOnBridge ? node.radius + 7 : node.radius + 5) / zoom}
                          fill="none"
                          stroke={isOnBridge && !isSelected ? '#34D399' : isSelected ? '#FB7185' : node.cluster.starColor}
                          strokeWidth={(isSelected || isOnBridge ? 1.6 : 1) / zoom}
                          strokeOpacity={0.95}
                        />
                      )}

                      <circle
                        r={(isSelected ? node.radius + 2 : isConnected || isOnBridge ? node.radius + 1 : node.radius) / zoom}
                        fill={
                          isSelected
                            ? '#FB7185'
                            : isOnBridge
                            ? '#34D399'
                            : isConnected
                            ? '#F5F5F4'
                            : node.cluster.starColor
                        }
                        fillOpacity={isSelected || isConnected || isOnBridge ? 1 : 0.78}
                      />

                      {showLabel && (
                        <text
                          x={0}
                          y={-((node.radius + 11) / zoom)}
                          textAnchor="middle"
                          style={{ fontSize: `${(isSelected ? 13 : isConnected || isOnBridge ? 11 : 9.5) / zoom}px` }}
                          className={`pointer-events-none font-serif transition-opacity ${
                            isSelected
                              ? 'fill-[#171717] dark:fill-white font-semibold'
                              : isOnBridge
                              ? 'fill-emerald-700 dark:fill-emerald-300 font-semibold'
                              : isConnected
                              ? 'fill-neutral-700 dark:fill-neutral-200 font-medium'
                              : 'fill-neutral-500 dark:fill-neutral-400'
                          }`}
                        >
                          {node.work.title}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Bottom Interactive Kinship Layer Toggles & Bridge Telemetry */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600 dark:text-neutral-400 pointer-events-none">
              <div className="pointer-events-auto inline-flex flex-wrap items-center gap-3 px-3 py-1.5 bg-white/95 dark:bg-[#0c0c10]/95 border border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowDirectorLinks((v) => !v)}
                  className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                    showDirectorLinks ? 'opacity-100' : 'opacity-40 line-through'
                  }`}
                >
                  <span className="w-3 h-[1.5px] bg-[#FB7185]" aria-hidden="true" />
                  Director
                </button>
                <button
                  type="button"
                  onClick={() => setShowComposerLinks((v) => !v)}
                  className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                    showComposerLinks ? 'opacity-100' : 'opacity-40 line-through'
                  }`}
                >
                  <span className="w-3 h-[1.5px] bg-[#FCD34D]" aria-hidden="true" />
                  Composer
                </button>
                <button
                  type="button"
                  onClick={() => setShowGenreLinks((v) => !v)}
                  className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                    showGenreLinks ? 'opacity-100' : 'opacity-40 line-through'
                  }`}
                >
                  <span className="w-3 h-[1.5px] border-t border-dashed border-[#93C5FD]" aria-hidden="true" />
                  Genre
                </button>
              </div>

              <div className="flex items-center gap-2">
                {orbitBridge && (
                  <span className="px-2.5 py-1 bg-white/95 dark:bg-[#0c0c10]/95 border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                    Bridge: {orbitBridge.edges.length} {orbitBridge.edges.length === 1 ? 'degree' : 'degrees'}
                  </span>
                )}
                {blindDrawCount > 0 && (
                  <span className="px-2.5 py-1 bg-white/95 dark:bg-[#0c0c10]/95 border border-neutral-200 dark:border-neutral-800 font-mono tabular-nums">
                    Draw #{blindDrawCount}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Celestial Inspector Plate */}
          <aside className="lg:col-span-4 border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#0c0c10] p-5 flex flex-col justify-between gap-4">
            {activeWork ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                    <span>{activeWork.accessionNumber}</span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(activeWork.id)}
                      className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        isSaved
                          ? 'text-[#BE123C] dark:text-[#FB7185]'
                          : 'text-neutral-500 hover:text-[#171717] dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-12 gap-4 items-start">
                    <div
                      onClick={() => onSelectWork(activeWork)}
                      className="col-span-5 aspect-[3/4] overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#050507] cursor-pointer"
                    >
                      <PosterArtwork
                        workId={activeWork.id}
                        title={activeWork.title}
                        artSpec={activeWork.artSpec}
                      />
                    </div>

                    <div className="col-span-7 min-w-0 space-y-2">
                      <h2 className="font-serif text-2xl font-semibold text-[#171717] dark:text-[#f5f5f4] leading-tight">
                        {activeWork.title}
                      </h2>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        {activeWork.directorName} · {activeWork.year}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {activeWork.genres.join(' · ')}
                      </p>
                      <div className="pt-1 flex items-center gap-4 text-xs font-mono tabular-nums">
                        <span className="text-[#BE123C] dark:text-[#FB7185] font-medium">
                          {activeWork.criticScore}% Critics
                        </span>
                        <span className="text-neutral-500 dark:text-neutral-400">
                          {activeWork.financials.worldwideGrossMillions > 0
                            ? `$${activeWork.financials.worldwideGrossMillions.toFixed(0)}M`
                            : activeWork.format}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 line-clamp-3">
                    {activeWork.synopsis}
                  </p>

                  {/* Soundtrack Telemetry */}
                  <div className="p-3 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Disc3 className="w-4 h-4 text-[#BE123C] dark:text-[#FB7185] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#171717] dark:text-[#f5f5f4] truncate">
                          {activeMedia?.trackTitle || activeWork.motif.themeTitle}
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {activeMedia?.artistName || activeWork.motif.composer}
                        </p>
                      </div>
                    </div>
                    {soundMode === 'on' && hoveredWorkId === activeWork.id && (
                      <span className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                        <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '0ms' }} />
                        <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '150ms' }} />
                        <span className="w-0.5 h-full bg-[#BE123C] dark:bg-[#FB7185] eq-bar" style={{ animationDelay: '300ms' }} />
                      </span>
                    )}
                  </div>

                  {/* Orbit Bridge Summary if Active */}
                  {bridgeTargetId && (
                    <div className="p-3 border border-emerald-500/30 bg-emerald-500/[0.06] text-xs space-y-1">
                      <p className="text-[10px] uppercase tracking-widest text-emerald-700 dark:text-emerald-300 font-medium">
                        Orbit Bridge Path
                      </p>
                      {orbitBridge ? (
                        <p className="text-neutral-700 dark:text-neutral-200 leading-relaxed">
                          {orbitBridge.edges.map((e, i) => {
                            const fromW = visibleWorks.find((w) => w.id === e.from)?.title;
                            const toW = visibleWorks.find((w) => w.id === e.to)?.title;
                            return (
                              <span key={i}>
                                {i === 0 ? fromW : ''} → <span className="text-emerald-600 dark:text-emerald-300 font-mono text-[10px]">[{e.reason}]</span> → {toW}{' '}
                              </span>
                            );
                          })}
                        </p>
                      ) : (
                        <p className="text-neutral-500 dark:text-neutral-400">
                          No direct link found with current layer filters. Try enabling Genre links or All Constellations.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Connected Constellation Filaments */}
                  <div className="space-y-2">
                    <p className="text-[11px] uppercase tracking-widest text-neutral-500 dark:text-neutral-400 font-medium flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5" />
                      Orbiting Connections ({kinshipLinks.length})
                    </p>
                    {kinshipLinks.length === 0 ? (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Enable kinship layers or switch to All Constellations to trace connections.
                      </p>
                    ) : (
                      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border-t border-b border-neutral-200 dark:border-neutral-800 max-h-36 overflow-y-auto">
                        {kinshipLinks.map((link) => (
                          <button
                            key={link.target.id}
                            type="button"
                            onMouseEnter={() => onHoverStart(link.target)}
                            onMouseLeave={onHoverEnd}
                            onClick={() => setLockedWorkId(link.target.id)}
                            className="w-full py-1.5 px-1 flex items-center justify-between gap-2 text-left hover:bg-neutral-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                          >
                            <span className="font-serif text-sm font-medium text-[#171717] dark:text-[#f5f5f4] truncate">
                              {link.target.title}
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 shrink-0">
                              {link.reason}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectWork(activeWork)}
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs uppercase tracking-wider font-medium bg-[#171717] dark:bg-[#f5f5f4] text-white dark:text-[#050507] hover:bg-[#BE123C] dark:hover:bg-[#FB7185] transition-colors cursor-pointer"
                >
                  Open Full Dossier
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center text-sm text-neutral-500 dark:text-neutral-400">
                Select or hover any star to inspect its archive plate.
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
};
