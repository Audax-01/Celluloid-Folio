import React, { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { ArtSpec } from '../types/cinema';
import { REAL_MEDIA } from '../data/realMedia';

interface PosterArtworkProps {
  workId?: string;
  title: string;
  artSpec: ArtSpec;
  className?: string;
}

/**
 * Renders the official theatrical or series poster with a clean
 * typographic archival fallback if an image fails to load.
 */
export const PosterArtwork: React.FC<PosterArtworkProps> = ({
  workId,
  title,
  artSpec,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  const basePosterUrl = workId ? REAL_MEDIA[workId]?.posterUrl : '';
  const realPosterUrl =
    basePosterUrl && retryCount > 0
      ? `${basePosterUrl}${basePosterUrl.includes('?') ? '&' : '?'}r=${retryCount}`
      : basePosterUrl;

  useEffect(() => {
    setImgFailed(false);
    setRetryCount(0);
    const el = imgRef.current;
    setIsLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [workId, basePosterUrl]);

  const archivalPlate = (
    <div className="absolute inset-0 select-none bg-[#111116] text-neutral-100 flex flex-col justify-between p-4 border border-white/10">
      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
        <span>{artSpec.plateCode}</span>
        <Film className="w-3.5 h-3.5 text-neutral-500" />
      </div>
      <div className="space-y-1.5">
        <p className="font-serif text-lg font-semibold leading-snug text-white">
          {title}
        </p>
        <p className="text-[10px] uppercase tracking-widest text-neutral-400">
          Official Archive Print
        </p>
      </div>
    </div>
  );

  if (realPosterUrl && !imgFailed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#111116] ${className}`}>
        {!isLoaded && archivalPlate}
        <img
          ref={imgRef}
          src={realPosterUrl}
          alt={`${title} official poster`}
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            if (retryCount < 1) {
              setRetryCount((c) => c + 1);
            } else {
              setImgFailed(true);
            }
          }}
          className={`relative w-full h-full object-cover transition-[opacity,transform] duration-300 ease-out group-hover:scale-[1.03] ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      {archivalPlate}
    </div>
  );
};
