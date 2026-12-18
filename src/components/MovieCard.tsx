import { Heart, Star } from 'lucide-react';
import type { Movie } from '../types/movie.ts';
import { MoviePoster } from './MoviePoster.tsx';

interface MovieCardProps {
  movie: Movie;
  isFavorite: boolean;
  userRating?: number;
  matchPercentage?: number;
  matchedTerms?: string[];
  onSelectMovie: (movieId: number) => void;
  onToggleFavorite: (movieId: number) => void;
}

export function MovieCard({
  movie,
  isFavorite,
  userRating,
  matchPercentage,
  matchedTerms,
  onSelectMovie,
  onToggleFavorite,
}: MovieCardProps) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative">
        <button
          type="button"
          onClick={() => onSelectMovie(movie.id)}
          className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-lg"
          aria-label={`View details for ${movie.title}`}
        >
          <div className="transform transition-transform duration-200 ease-out group-hover:-translate-y-1">
            <MoviePoster movie={movie} />
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(movie.id);
          }}
          aria-label={isFavorite ? `Remove ${movie.title} from favorites` : `Add ${movie.title} to favorites`}
          className={`absolute top-2.5 right-2.5 z-20 p-2 rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
            isFavorite
              ? 'bg-[#E50914] border-[#E50914] text-white'
              : 'bg-black/75 border-zinc-700/80 text-zinc-200 hover:bg-[#E50914] hover:border-[#E50914] hover:text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="mt-2.5 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectMovie(movie.id)}
            className="text-left text-sm font-semibold text-zinc-100 hover:text-[#E50914] transition-colors line-clamp-1 cursor-pointer"
          >
            {movie.title}
          </button>
          {typeof matchPercentage === 'number' && (
            <span className="font-mono-nums text-xs font-semibold text-[#E50914] whitespace-nowrap shrink-0">
              {matchPercentage}% Match
            </span>
          )}
        </div>

        {/* Clean unboxed metadata with typographic separators */}
        <div className="flex items-center flex-wrap gap-x-1.5 text-xs text-zinc-400">
          <span className="font-mono-nums">{movie.year}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[130px]">{movie.genres.slice(0, 2).join(', ')}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-0.5 font-mono-nums text-zinc-200">
            <Star className="w-3 h-3 text-[#E50914] fill-[#E50914]" />
            {movie.avgRating.toFixed(1)}
          </span>
          {typeof userRating === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums text-zinc-300">Yours {userRating}/5</span>
            </>
          )}
        </div>

        {matchedTerms && matchedTerms.length > 0 && (
          <p className="text-[11px] text-zinc-500 truncate">
            Themes: {matchedTerms.join(' · ')}
          </p>
        )}
      </div>
    </article>
  );
}
