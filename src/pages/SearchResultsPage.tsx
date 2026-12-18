import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client.ts';
import { MovieCard } from '../components/MovieCard.tsx';
import type { Movie } from '../types/movie.ts';

interface SearchResultsPageProps {
  initialQuery: string;
  initialGenre: string;
  genres: string[];
  favoriteIds: number[];
  ratingsMap: Map<number, number>;
  onSelectMovie: (movieId: number) => void;
  onToggleFavorite: (movieId: number) => void;
}

export function SearchResultsPage({
  initialQuery,
  initialGenre,
  genres,
  favoriteIds,
  ratingsMap,
  onSelectMovie,
  onToggleFavorite,
}: SearchResultsPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre || 'All');
  const [sort, setSort] = useState<'popular' | 'rating' | 'year'>('popular');
  const [results, setResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (initialGenre) setGenre(initialGenre);
  }, [initialGenre]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .getMovies({ q: query, genre, sort })
        .then((res) => {
          if (!cancelled) setResults(res.movies);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, genre, sort]);

  const handleReset = () => {
    setQuery('');
    setGenre('All');
    setSort('popular');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 pb-16">
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-wide">
          Search Movies
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Find films by title, director, synopsis keywords, or genre.
        </p>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-[#141417] border border-zinc-800 rounded-lg p-4 mb-8 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative flex items-center">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by movie title or keyword..."
            autoFocus
            className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute right-2.5 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="md:col-span-3">
          <label htmlFor="search-genre" className="sr-only">
            Filter by genre
          </label>
          <select
            id="search-genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3 py-2.5 text-sm text-white focus:outline-none"
          >
            <option value="All">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="search-sort" className="sr-only">
            Sort movies
          </label>
          <select
            id="search-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'popular' | 'rating' | 'year')}
            className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3 py-2.5 text-sm text-white focus:outline-none"
          >
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="year">Newest Release</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between mb-5 text-xs text-zinc-400">
        <span className="font-mono-nums">
          {loading ? 'Searching catalog...' : `${results.length} matching titles`}
        </span>
        {(query || genre !== 'All') && (
          <button
            type="button"
            onClick={handleReset}
            className="text-[#E50914] hover:text-[#F41B26] font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Results Grid or Empty State */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="aspect-[3/4] bg-zinc-900 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="bg-[#141417] border border-zinc-800 rounded-lg p-12 text-center space-y-3">
          <h2 className="text-lg font-semibold text-white">No movies matched your search</h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Try another title, remove the genre filter, or browse popular MovieLens titles.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded cursor-pointer"
          >
            Show All Movies
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {results.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              isFavorite={favoriteIds.includes(movie.id)}
              userRating={ratingsMap.get(movie.id)}
              onSelectMovie={onSelectMovie}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
