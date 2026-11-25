import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Music, RotateCcw } from 'lucide-react';
import { MediaWork, SoundMode } from '../types/cinema';
import { REAL_MEDIA } from '../data/realMedia';
import { PosterArtwork } from './PosterArtwork';

interface InfiniteDraggableGridProps {
  works: MediaWork[];
  hoveredWorkId: string | null;
  watchlistIds: string[];
  soundMode: SoundMode;
  isAudioUnlocked: boolean;
  onHoverStart: (work: MediaWork) => void;
  onHoverEnd: () => void;
  onSelectWork: (work: MediaWork) => void;
  onToggleSave: (workId: string) => void;
  onUnlockAudio: (work: MediaWork) => void;
}

interface ItemBox {
  baseX: number;
  baseY: number;
  extraX: number;
  extraY: number;
  w: number;
  h: number;
}

/**
 * Infinite-wrap 2D draggable grid canvas.
 * Supports pointer drag, touch drag, trackpad/wheel panning, subtle mouse parallax,
 * gentle scale-down during active drag, and smooth toroidal wrapping across the viewport.
 */
export const InfiniteDraggableGrid: React.FC<InfiniteDraggableGridProps> = ({
  works,
  hoveredWorkId,
  watchlistIds,
  soundMode,
  isAudioUnlocked,
  onHoverStart,
  onHoverEnd,
  onSelectWork,
  onToggleSave,
  onUnlockAudio,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const stateRef = useRef({
    targetX: 0,
    targetY: 0,
    currX: 0,
    currY: 0,
    mouseNormX: 0.5,
    mouseNormY: 0.5,
    smoothMouseX: 0.5,
    smoothMouseY: 0.5,
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    origTargetX: 0,
    origTargetY: 0,
    boxes: [] as ItemBox[],
    tileW: 1800,
    tileH: 1400,
    wrapEnabled: true,
    rafId: 0,
  });

  useEffect(() => {
    const computeLayout = () => {
      const container = containerRef.current;
      if (!container) return;
      const vw = container.clientWidth;
      const isMobile = vw < 768;

      const cardW = isMobile ? 164 : 210;
      const cardH = isMobile ? 255 : 320;
      const gapX = isMobile ? 32 : 68;
      const gapY = isMobile ? 36 : 64;
      const rowOffset = isMobile ? 70 : 130;
      const shiftY = isMobile ? 24 : 52;

      const perRow = isMobile ? Math.min(4, Math.max(2, works.length)) : Math.min(14, Math.max(3, Math.ceil(Math.sqrt(works.length * 1.35))));
      const rows = Math.max(1, Math.ceil(works.length / perRow));

      const boxes: ItemBox[] = works.map((_, idx) => {
        const col = idx % perRow;
        const row = Math.floor(idx / perRow);
        const offsetX = row % 2 === 1 ? rowOffset : 0;
        const offsetY = col % 2 === 1 ? shiftY : 0;
        return {
          baseX: 64 + col * (cardW + gapX) + offsetX,
          baseY: 42 + row * (cardH + gapY) + offsetY,
          extraX: 0,
          extraY: 0,
          w: cardW,
          h: cardH,
        };
      });

      const s = stateRef.current;
      s.boxes = boxes;
      s.tileW = perRow * (cardW + gapX) + rowOffset + 80;
      s.tileH = rows * (cardH + gapY) + shiftY + 80;
      s.wrapEnabled = works.length >= 12;
      s.targetX = 0;
      s.targetY = 0;
      s.currX = 0;
      s.currY = 0;
    };

    computeLayout();
    window.addEventListener('resize', computeLayout);
    return () => window.removeEventListener('resize', computeLayout);
  }, [works]);

  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active) return;
      const s = stateRef.current;
      const container = containerRef.current;
      if (container && s.boxes.length > 0) {
        const vw = container.clientWidth;
        const vh = container.clientHeight;

        s.currX += (s.targetX - s.currX) * 0.11;
        s.currY += (s.targetY - s.currY) * 0.11;
        s.smoothMouseX += (s.mouseNormX - s.smoothMouseX) * 0.07;
        s.smoothMouseY += (s.mouseNormY - s.smoothMouseY) * 0.07;

        const padX = vw * 0.45;
        const padY = vh * 0.45;

        for (let i = 0; i < s.boxes.length; i++) {
          const box = s.boxes[i];
          const el = itemRefs.current[i];
          if (!el) continue;

          const parallaxX = s.dragging ? 0 : -((s.smoothMouseX - 0.5) * box.w * 0.85);
          const parallaxY = s.dragging ? 0 : -((s.smoothMouseY - 0.5) * box.h * 0.65);

          let x = box.baseX + s.currX + box.extraX + parallaxX;
          let y = box.baseY + s.currY + box.extraY + parallaxY;

          if (s.wrapEnabled) {
            if (x > vw + padX) {
              box.extraX -= s.tileW;
              x -= s.tileW;
            } else if (x + box.w < -padX) {
              box.extraX += s.tileW;
              x += s.tileW;
            }
            if (y > vh + padY) {
              box.extraY -= s.tileH;
              y -= s.tileH;
            } else if (y + box.h < -padY) {
              box.extraY += s.tileH;
              y += s.tileH;
            }
          }

          el.style.width = `${box.w}px`;
          el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        }
      }
      s.rafId = requestAnimationFrame(tick);
    };

    stateRef.current.rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(stateRef.current.rafId);
    };
  }, [works]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stateRef.current.dragging) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const centeredX = normX - 0.5;
    const centeredY = normY - 0.5;

    const tiltX = (-centeredY * 22).toFixed(2);
    const tiltY = (centeredX * 22).toFixed(2);
    const shiftX = (-centeredX * 16).toFixed(2);
    const shiftY = (-centeredY * 18).toFixed(2);

    card.setAttribute('data-tilting', 'true');
    card.style.setProperty('--tilt-x', `${tiltX}deg`);
    card.style.setProperty('--tilt-y', `${tiltY}deg`);
    card.style.setProperty('--px', `${shiftX}px`);
    card.style.setProperty('--py', `${shiftY}px`);
    card.style.setProperty('--gx', `${(normX * 100).toFixed(1)}%`);
    card.style.setProperty('--gy', `${(normY * 100).toFixed(1)}%`);
    card.style.setProperty('--card-scale', '1.045');
    card.style.setProperty('--sheen-opacity', '1');
  };

  const resetCardTilt = (card: HTMLDivElement | null) => {
    if (!card) return;
    card.removeAttribute('data-tilting');
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
    card.style.setProperty('--px', '0px');
    card.style.setProperty('--py', '0px');
    card.style.setProperty('--card-scale', '1');
    card.style.setProperty('--sheen-opacity', '0');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const activeTilted = containerRef.current?.querySelectorAll<HTMLDivElement>('[data-tilting="true"]');
    activeTilted?.forEach((card) => resetCardTilt(card));
    const s = stateRef.current;
    s.dragging = true;
    s.moved = false;
    s.startX = e.clientX;
    s.startY = e.clientY;
    s.origTargetX = s.targetX;
    s.origTargetY = s.targetY;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    const s = stateRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      s.mouseNormX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      s.mouseNormY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    }
    if (!s.dragging) return;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      s.moved = true;
    }
    s.targetX = s.origTargetX + dx * 1.15;
    s.targetY = s.origTargetY + dy * 1.15;
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
    setIsDragging(false);
    window.setTimeout(() => {
      stateRef.current.moved = false;
    }, 40);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    s.targetX -= e.deltaX * 0.85;
    s.targetY -= e.deltaY * 0.85;
  };

  const resetCenter = () => {
    const s = stateRef.current;
    s.targetX = 0;
    s.targetY = 0;
    s.boxes.forEach((b) => {
      b.extraX = 0;
      b.extraY = 0;
    });
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        handlePointerUp();
        onHoverEnd();
      }}
      onWheel={handleWheel}
      data-dragging={isDragging}
      className="relative w-full h-[calc(100dvh-6.75rem)] min-h-[520px] overflow-hidden bg-white dark:bg-[#050507] select-none touch-none cursor-grab data-[dragging=true]:cursor-grabbing transition-colors"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.035)_0%,rgba(5,5,7,0)_72%)]"
      />
      <div
        ref={stageRef}
        className={`relative w-full h-full transition-transform duration-300 ease-out origin-center ${
          isDragging ? 'scale-[0.90]' : 'scale-100'
        }`}
      >
        {works.map((work, idx) => {
          const isHovered = hoveredWorkId === work.id;
          const isSaved = watchlistIds.includes(work.id);
          const paddedIndex = String(idx + 1).padStart(3, '0');
          const paddedTotal = String(works.length).padStart(3, '0');
          const media = REAL_MEDIA[work.id];
          const songTitle = media?.trackTitle || work.motif.themeTitle;
          const artistName = media?.artistName || work.motif.composer;

          return (
            <article
              key={work.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              data-grid-item="true"
              onMouseEnter={() => onHoverStart(work)}
              onMouseLeave={onHoverEnd}
              className={`group absolute top-0 left-0 will-change-transform ${
                isHovered && !isDragging ? 'z-30' : 'z-0'
              }`}
              style={{ width: '210px' }}
            >
              {/* Minimalist Archival Index Above Plate */}
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                <span>
                  {paddedIndex} / {paddedTotal}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSave(work.id);
                  }}
                  aria-label={isSaved ? `Remove ${work.title} from Watchlist` : `Save ${work.title} to Watchlist`}
                  className={`p-0.5 transition-colors cursor-pointer ${
                    isSaved
                      ? 'text-[#BE123C] dark:text-[#FB7185]'
                      : 'text-neutral-400 dark:text-neutral-500 hover:text-[#171717] dark:hover:text-[#f5f5f4]'
                  }`}
                >
                  <Bookmark className="w-3 h-3" fill={isSaved ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* 3D Parallax Poster Stage */}
              <div className="grid-3d-stage">
                <div
                  role="button"
                  tabIndex={0}
                  onPointerMove={handleCardPointerMove}
                  onPointerLeave={(e) => resetCardTilt(e.currentTarget)}
                  onClick={() => {
                    if (stateRef.current.moved) return;
                    onSelectWork(work);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectWork(work);
                    }
                  }}
                  className="grid-3d-card relative aspect-[3/4] w-full overflow-hidden bg-[#FAFAFA] dark:bg-[#0e0e12] p-1 border border-neutral-200 dark:border-neutral-800/90 hover:border-neutral-400 dark:hover:border-neutral-500/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-[#f5f5f4]"
                >
                  <div className="relative w-full h-full overflow-hidden">
                    <div className="grid-3d-poster w-full h-full">
                      <PosterArtwork
                        workId={work.id}
                        title={work.title}
                        artSpec={work.artSpec}
                      />
                    </div>

                    {/* Cursor-tracking Optical Museum Glass Sheen */}
                    <div
                      aria-hidden="true"
                      className="grid-3d-sheen pointer-events-none absolute inset-0"
                    />

                    <div
                      className={`grid-3d-caption absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15 flex flex-col justify-between p-3 ${
                        isHovered && !isDragging ? 'opacity-100' : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-white/90">
                        <span className="font-mono tracking-wider uppercase truncate">
                          {work.motif.musicalKey} · {work.motif.bpm} BPM
                        </span>
                        {soundMode === 'on' && (
                          <span className="flex items-end gap-0.5 h-2.5 shrink-0" aria-hidden="true">
                            <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '0ms' }} />
                            <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '150ms' }} />
                            <span className="w-0.5 h-full bg-[#FDA4AF] eq-bar" style={{ animationDelay: '300ms' }} />
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="font-serif text-sm font-semibold leading-snug text-white line-clamp-2">
                          {songTitle}
                        </p>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-neutral-300">
                          <span className="truncate">{artistName}</span>
                          {!isAudioUnlocked && soundMode === 'on' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUnlockAudio(work);
                              }}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#BE123C] text-white text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Music className="w-2.5 h-2.5" />
                              Play
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Caption Below */}
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (stateRef.current.moved) return;
                    onSelectWork(work);
                  }}
                  className="font-serif text-base font-semibold text-[#171717] dark:text-[#f5f5f4] hover:text-[#BE123C] dark:hover:text-[#FB7185] transition-colors text-left truncate cursor-pointer"
                >
                  {work.title}
                </button>
                <span className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                  {work.year}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {work.directorName}
              </p>
            </article>
          );
        })}
      </div>

      {/* Subtle Floating Drag Hint & Recenter Control */}
      <div className="pointer-events-none absolute bottom-3 left-6 right-6 flex items-center justify-between text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
        <span className="bg-white/90 dark:bg-[#17171a]/90 px-2.5 py-1 border border-neutral-200 dark:border-neutral-800">
          Drag or scroll to explore · Hover to play soundtrack theme · Click to open dossier
        </span>
        <button
          type="button"
          onClick={resetCenter}
          className="pointer-events-auto inline-flex items-center gap-1.5 bg-white/95 dark:bg-[#17171a]/95 border border-neutral-200 dark:border-neutral-800 px-2.5 py-1 text-[#171717] dark:text-[#f5f5f4] hover:bg-[#171717] dark:hover:bg-[#f5f5f4] hover:text-white dark:hover:text-[#171717] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Recenter
        </button>
      </div>
    </div>
  );
};
