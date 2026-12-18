import { Heart, RefreshCw } from 'lucide-react';
import { MovieCard } from '../components/MovieCard.tsx';
import type {
  Movie,
  RecommendationProfileSummary,
  UserProfile,
} from '../types/movie.ts';

interface RecommendationsPageProps {
  user: UserProfile | null;
  allMovies: Movie[];
  favoriteIds: number[];
  ratingsMap: Map<number, number>;
  summary: RecommendationProfileSummary | null;
  loading: boolean;
  onSelectMovie: (movieId: number) => void;
  onToggleFavorite: (movieId: number) => void;
  onRefresh: () => void;
  onNavigateLogin: () => void;
}

export function RecommendationsPage({
  user,
  allMovies,
  favoriteIds,
  ratingsMap,
  summary,
  loading,
  onSelectMovie,
  onToggleFavorite,
  onRefresh,
  onNavigateLogin,
}: RecommendationsPageProps) {
  if (!user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16">
        <div className="max-w-xl mx-auto bg-[#141417] border border-zinc-800 rounded-lg p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-white uppercase tracking-wide">
            Personalized AI Recommendations
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Sign in or launch the instant demo profile to compute your Top 10 unseen film recommendations via TF-IDF Vectorization and Cosine Similarity.
          </p>
          <button
            type="button"
            onClick={onNavigateLogin}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded transition-colors cursor-pointer"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  const recommendations = summary?.recommendations ?? [];
  const seedMovies = summary?.seedMovies ?? [];
  const topKeywords = summary?.topKeywords ?? [];

  // Quick-tune starter favorites for brand new users or taste adjustment
  const quickTuneCandidates = allMovies.slice(0, 12);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-wide">
            Recommended For {user.username}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Top 10 unseen films ranked by Cosine Similarity against your TF-IDF taste profile.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Recalculate Matches
        </button>
      </div>

      {/* Taste Vector Summary */}
      <div className="bg-[#141417] border border-zinc-800 rounded-lg p-5 mb-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Movies Shaping Your Profile ({seedMovies.length})
          </p>
          {seedMovies.length > 0 ? (
            <p className="mt-2 text-sm text-zinc-200 leading-relaxed">
              {seedMovies
                .map((s) =>
                  s.reason === 'rated' && s.rating
                    ? `${s.title} (${s.rating}/5)`
                    : s.title
                )
                .join(' · ')}
            </p>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">
              No favorites or high ratings recorded yet. Select movies below to initialize your vector.
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Highest Weighted TF-IDF Themes
          </p>
          {topKeywords.length > 0 ? (
            <p className="mt-2 text-sm font-mono-nums text-zinc-200">
              {topKeywords.join(' · ')}
            </p>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">
              Themes appear automatically once you favorite or rate at least one movie.
            </p>
          )}
          <p className="mt-2 text-xs text-zinc-500">
            Movies you have already favorited or rated are strictly excluded from these results.
          </p>
        </div>
      </div>

      {/* Top 10 Recommendations Grid */}
      {loading && recommendations.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-zinc-900 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : recommendations.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {recommendations.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              isFavorite={favoriteIds.includes(movie.id)}
              userRating={ratingsMap.get(movie.id)}
              matchPercentage={movie.matchPercentage}
              matchedTerms={movie.matchedTerms}
              onSelectMovie={onSelectMovie}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="bg-[#141417] border border-zinc-800 rounded-lg p-6 mb-10">
          <h2 className="text-base font-semibold text-white">
            Pick your favorite films to generate recommendations
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Toggle at least one favorite film below and our TF-IDF engine will immediately compute your Top 10 personalized matches.
          </p>
        </div>
      )}

      {/* Quick Preference Tuner */}
      <section className="mt-14 pt-8 border-t border-zinc-800/80">
        <div className="mb-4">
          <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wide">
            Quick-Tune Your Favorites
          </h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            Toggle favorites below to immediately reshape your personalized recommendation queue.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {quickTuneCandidates.map((movie) => {
            const active = favoriteIds.includes(movie.id);
            return (
              <button
                key={movie.id}
                type="button"
                onClick={() => onToggleFavorite(movie.id)}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E50914]/15 border-[#E50914] text-white'
                    : 'bg-[#141417] border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold line-clamp-1">{movie.title}</span>
                  <Heart
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? 'text-[#E50914] fill-[#E50914]' : 'text-zinc-500'
                    }`}
                  />
                </div>
                <p className="mt-1 text-[11px] text-zinc-400 truncate">
                  {movie.genres.slice(0, 2).join(' · ')}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
