import { useState } from 'react';
import type { Movie } from '../types/movie.ts';

interface MoviePosterProps {
  movie: Movie;
  className?: string;
}

function PosterSvgMotif({ movie }: { movie: Movie }) {
  const { accent, pattern } = movie.palette;
  switch (pattern) {
    case 'monolith':
      return (
        <svg viewBox="0 0 300 400" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id={`g-${movie.id}`} cx="50%" cy="38%" r="60%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill={`url(#g-${movie.id})`} />
          <rect
            x="114"
            y="74"
            width="72"
            height="210"
            fill="#0A0A0B"
            stroke={accent}
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <line x1="40" y1="284" x2="260" y2="284" stroke="#ffffff" strokeOpacity="0.14" />
          <circle cx="150" cy="118" r="28" fill="none" stroke={accent} strokeOpacity="0.45" />
        </svg>
      );
    case 'aperture':
      return (
        <svg viewBox="0 0 300 400" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id={`g-${movie.id}`} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
              <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill={`url(#g-${movie.id})`} />
          <circle cx="150" cy="180" r="88" fill="none" stroke="#ffffff" strokeOpacity="0.15" />
          <circle cx="150" cy="180" r="62" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="150" cy="180" r="28" fill="#0A0A0B" stroke="#ffffff" strokeOpacity="0.2" />
          <line x1="150" y1="60" x2="150" y2="300" stroke="#ffffff" strokeOpacity="0.08" />
          <line x1="40" y1="180" x2="260" y2="180" stroke="#ffffff" strokeOpacity="0.08" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 300 400" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id={`g-${movie.id}`} cx="50%" cy="35%" r="60%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill={`url(#g-${movie.id})`} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M 20 ${125 + i * 24} Q 150 ${95 + i * 18} 280 ${125 + i * 24}`}
              fill="none"
              stroke={i === 2 ? accent : '#ffffff'}
              strokeOpacity={i === 2 ? 0.65 : 0.14}
              strokeWidth={i === 2 ? '2' : '1'}
            />
          ))}
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 300 400" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={`g-${movie.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
              <stop offset="55%" stopColor="#0A0A0B" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect width="300" height="400" fill={`url(#g-${movie.id})`} />
          <circle cx="150" cy="175" r="56" fill={accent} fillOpacity="0.22" />
          <rect x="0" y="195" width="300" height="2" fill={accent} fillOpacity="0.7" />
          <rect x="0" y="212" width="300" height="1" fill="#ffffff" fillOpacity="0.14" />
          <rect x="0" y="232" width="300" height="1" fill="#ffffff" fillOpacity="0.08" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 300 400" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id={`g-${movie.id}`} cx="50%" cy="42%" r="58%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
              <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill={`url(#g-${movie.id})`} />
          <polygon
            points="150,78 242,248 58,248"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.2"
            strokeWidth="1.5"
          />
          <polygon
            points="150,114 214,232 86,232"
            fill="none"
            stroke={accent}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'grid':
    default:
      return (
        <svg viewBox="0 0 300 400" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id={`g-${movie.id}`} cx="60%" cy="35%" r="60%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.26" />
              <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill={`url(#g-${movie.id})`} />
          {[72, 124, 176, 228].map((x) => (
            <line
              key={x}
              x1={x}
              y1="64"
              x2={x}
              y2="286"
              stroke="#ffffff"
              strokeOpacity="0.09"
            />
          ))}
          {[95, 145, 195, 245].map((y) => (
            <line
              key={y}
              x1="44"
              y1={y}
              x2="256"
              y2={y}
              stroke="#ffffff"
              strokeOpacity="0.09"
            />
          ))}
          <rect
            x="98"
            y="120"
            width="104"
            height="104"
            fill="none"
            stroke={accent}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
        </svg>
      );
  }
}

export function MoviePoster({ movie, className = '' }: MoviePosterProps) {
  const [imgError, setImgError] = useState(false);
  const showRaster = Boolean(movie.posterImage) && !imgError;

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-zinc-800/80 ${className}`}
      style={{ backgroundColor: movie.palette.bg }}
    >
      {showRaster ? (
        <>
          <img
            src={movie.posterImage}
            alt={`${movie.title} (${movie.year}) poster`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-3.5">
            <p className="text-[11px] text-zinc-300 tracking-wide truncate">
              {movie.director}
            </p>
            <h3 className="font-display text-lg leading-tight text-white tracking-wide uppercase truncate">
              {movie.title}
            </h3>
          </div>
        </>
      ) : (
        <div className="relative w-full h-full flex flex-col justify-between p-4">
          <div className="absolute inset-0">
            <PosterSvgMotif movie={movie} />
          </div>
          <div className="relative z-10 flex items-center justify-between text-[11px] text-zinc-400">
            <span className="truncate max-w-[75%]">{movie.director}</span>
            <span className="font-mono-nums text-zinc-300">{movie.year}</span>
          </div>
          <div className="relative z-10 pt-8 border-t border-white/10">
            <h3 className="font-display text-xl leading-[1.05] text-white tracking-wide uppercase line-clamp-3">
              {movie.title}
            </h3>
            <p className="mt-1.5 text-[11px] text-zinc-400 truncate">
              {movie.genres.join(' · ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
