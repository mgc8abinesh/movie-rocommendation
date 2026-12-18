import { ArrowLeft, Heart, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client.ts';
import { MovieCard } from '../components/MovieCard.tsx';
import { MoviePoster } from '../components/MoviePoster.tsx';
import { StarRating } from '../components/StarRating.tsx';
import type { Movie, RecommendedMovie, UserProfile } from '../types/movie.ts';

interface MovieDetailsPageProps {
  movieId: number;
  favoriteIds: number[];
  ratingsMap: Map<number, number>;
  user: UserProfile | null;
  onBack: () => void;
  onSelectMovie: (movieId: number) => void;
  onToggleFavorite: (movieId: number) => void;
  onRateMovie: (movieId: number, rating: number) => Promise<void>;
  onRequireAuth: () => void;
}

export function MovieDetailsPage({
  movieId,
  favoriteIds,
  ratingsMap,
  user,
  onBack,
  onSelectMovie,
  onToggleFavorite,
  onRateMovie,
  onRequireAuth,
}: MovieDetailsPageProps) {
  const [movie, setMovie] = useState<Movie | null>(null);
  const [similarMovies, setSimilarMovies] = useState<RecommendedMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingRating, setSavingRating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .getMovieDetails(movieId)
      .then((res) => {
        if (!cancelled) {
          setMovie(res.movie);
          setSimilarMovies(res.similarMovies);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load film details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [movieId]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12">
        <div className="animate-pulse grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 aspect-[3/4] bg-zinc-900 rounded-lg" />
          <div className="md:col-span-8 space-y-4 py-4">
            <div className="h-10 w-2/3 bg-zinc-900 rounded" />
            <div className="h-4 w-1/2 bg-zinc-900 rounded" />
            <div className="h-24 w-full bg-zinc-900 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 text-center space-y-4">
        <p className="text-zinc-300">{error ?? 'Movie not found.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#E50914] rounded cursor-pointer"
        >
          Return Home
        </button>
      </div>
    );
  }

  const isFavorite = favoriteIds.includes(movie.id);
  const currentRating = ratingsMap.get(movie.id) ?? 0;

  const handleStarChange = async (value: number) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSavingRating(true);
    try {
      await onRateMovie(movie.id, value);
    } finally {
      setSavingRating(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 pb-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Catalog
      </button>

      {/* Main Details Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="md:col-span-4 lg:col-span-3">
          <MoviePoster movie={movie} />
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-6">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white uppercase tracking-tight leading-none text-balance">
              {movie.title}
            </h1>

            <div className="mt-3 flex items-center flex-wrap gap-x-2.5 gap-y-1 text-sm text-zinc-300">
              <span>Directed by {movie.director}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{movie.year}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{movie.runtime} min</span>
              <span aria-hidden="true">·</span>
              <span>{movie.genres.join(' · ')}</span>
            </div>
          </div>

          <p className="text-base text-zinc-300 leading-relaxed max-w-3xl">
            {movie.description}
          </p>

          {/* Metrics & Interactive Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-zinc-800/80">
            <div className="bg-[#141417] border border-zinc-800 rounded-lg p-4">
              <p className="text-xs text-zinc-400">Community Rating</p>
              <div className="mt-1.5 flex items-center gap-2">
                <Star className="w-5 h-5 text-[#E50914] fill-[#E50914]" />
                <span className="font-mono-nums text-2xl font-bold text-white">
                  {movie.avgRating.toFixed(1)}
                </span>
                <span className="text-xs text-zinc-500 font-mono-nums">
                  / 5.0 ({movie.ratingCount.toLocaleString()} votes)
                </span>
              </div>
            </div>

            <div className="bg-[#141417] border border-zinc-800 rounded-lg p-4">
              <p className="text-xs text-zinc-400">Your Rating</p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <StarRating
                  value={currentRating}
                  onChange={handleStarChange}
                  disabled={savingRating}
                />
                <span className="font-mono-nums text-xs text-zinc-400">
                  {currentRating > 0 ? `${currentRating}/5` : user ? 'Unrated' : 'Sign in'}
                </span>
              </div>
            </div>

            <div className="bg-[#141417] border border-zinc-800 rounded-lg p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-400">Watchlist</p>
                <p className="text-sm font-medium text-white mt-1">
                  {isFavorite ? 'In Your Favorites' : 'Save for AI Tuning'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(movie.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isFavorite
                    ? 'bg-[#E50914] border-[#E50914] text-white'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-[#E50914]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                {isFavorite ? 'Favorited' : 'Favorite'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Top 10 Similar Movies (Content-Based Filtering via TF-IDF + Cosine Similarity) */}
      <section className="mt-14 pt-10 border-t border-zinc-800/80">
        <div className="mb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-wide">
            Top 10 Similar Movies
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Ranked by TF-IDF vector cosine similarity on plot descriptions, genres, and director features.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {similarMovies.map((sim) => (
            <MovieCard
              key={sim.id}
              movie={sim}
              isFavorite={favoriteIds.includes(sim.id)}
              userRating={ratingsMap.get(sim.id)}
              matchPercentage={sim.matchPercentage}
              matchedTerms={sim.matchedTerms}
              onSelectMovie={onSelectMovie}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
