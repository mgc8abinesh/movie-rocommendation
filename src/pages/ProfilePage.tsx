import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type ProfileDetailsResponse } from '../api/client.ts';
import { MovieCard } from '../components/MovieCard.tsx';
import { StarRating } from '../components/StarRating.tsx';
import type { UserProfile } from '../types/movie.ts';

interface ProfilePageProps {
  user: UserProfile | null;
  token: string | null;
  favoriteIds: number[];
  ratingsMap: Map<number, number>;
  onSelectMovie: (movieId: number) => void;
  onToggleFavorite: (movieId: number) => Promise<void>;
  onRateMovie: (movieId: number, rating: number) => Promise<void>;
  onDeleteRating: (movieId: number) => Promise<void>;
  onNavigateLogin: () => void;
  onNavigateRecommendations: () => void;
}

export function ProfilePage({
  user,
  token,
  favoriteIds,
  ratingsMap,
  onSelectMovie,
  onToggleFavorite,
  onRateMovie,
  onDeleteRating,
  onNavigateLogin,
  onNavigateRecommendations,
}: ProfilePageProps) {
  const [profileData, setProfileData] = useState<ProfileDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const loadProfile = () => {
    if (!token) return;
    setLoading(true);
    api
      .getProfile(token)
      .then((res) => setProfileData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProfile();
  }, [token, favoriteIds.length, ratingsMap.size]);

  if (!user || !token) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16">
        <div className="max-w-xl mx-auto bg-[#141417] border border-zinc-800 rounded-lg p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-white uppercase tracking-wide">
            Your Cinema Profile
          </h1>
          <p className="text-sm text-zinc-400">
            Sign in to view your saved favorite movies, rating history, and genre affinity breakdown.
          </p>
          <button
            type="button"
            onClick={onNavigateLogin}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const favoriteMovies = profileData?.favoriteMovies ?? [];
  const ratedMovies = profileData?.ratedMovies ?? [];
  const topGenres = profileData?.topGenres ?? [];
  const maxGenreScore = topGenres[0]?.score ?? 1;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 pb-16 space-y-10">
      {/* User Summary Header */}
      <section className="bg-[#141417] border border-zinc-800 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-wide">
            {user.username}
          </h1>
          <div className="mt-1.5 flex items-center flex-wrap gap-x-2 text-sm text-zinc-400">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              Member since {new Date(user.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs text-zinc-400">Favorites</p>
            <p className="font-mono-nums text-2xl font-bold text-white">
              {favoriteIds.length}
            </p>
          </div>
          <div className="h-8 w-px bg-zinc-800" />
          <div>
            <p className="text-xs text-zinc-400">Ratings</p>
            <p className="font-mono-nums text-2xl font-bold text-white">
              {ratingsMap.size}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateRecommendations}
            className="ml-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded whitespace-nowrap shrink-0 cursor-pointer"
          >
            View AI Picks
          </button>
        </div>
      </section>

      {/* Top Genre Affinities */}
      {topGenres.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wide mb-4">
            Genre Affinity
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {topGenres.map((item) => {
              const pct = Math.round((item.score / maxGenreScore) * 100);
              return (
                <div
                  key={item.genre}
                  className="bg-[#141417] border border-zinc-800 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-white">{item.genre}</span>
                    <span className="font-mono-nums text-xs text-zinc-400">{pct}%</span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E50914]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Favorite Movies */}
      <section>
        <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wide mb-4">
          Favorite Movies ({favoriteMovies.length})
        </h2>
        {loading && favoriteMovies.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-5">
            <div className="aspect-[3/4] bg-zinc-900 rounded-lg animate-pulse" />
          </div>
        ) : favoriteMovies.length === 0 ? (
          <div className="bg-[#141417] border border-zinc-800 rounded-lg p-6 text-sm text-zinc-400">
            You have not added any favorite movies yet. Click the heart button on any movie poster to save it here.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {favoriteMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                isFavorite={true}
                userRating={ratingsMap.get(movie.id)}
                onSelectMovie={onSelectMovie}
                onToggleFavorite={(id) => {
                  void onToggleFavorite(id);
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Rated Movies */}
      <section>
        <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wide mb-4">
          Your Rated Movies ({ratedMovies.length})
        </h2>
        {ratedMovies.length === 0 ? (
          <div className="bg-[#141417] border border-zinc-800 rounded-lg p-6 text-sm text-zinc-400">
            You have not rated any movies yet. Open any movie details page to submit a 1–5 star rating.
          </div>
        ) : (
          <div className="bg-[#141417] border border-zinc-800 rounded-lg divide-y divide-zinc-800/80">
            {ratedMovies.map((entry) => (
              <div
                key={entry.movieId}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectMovie(entry.movieId)}
                    className="text-base font-semibold text-white hover:text-[#E50914] transition-colors cursor-pointer text-left"
                  >
                    {entry.movie.title}
                  </button>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    <span className="font-mono-nums">{entry.movie.year}</span> ·{' '}
                    {entry.movie.genres.join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <StarRating
                    size="sm"
                    value={entry.rating}
                    onChange={(newRating) => {
                      void onRateMovie(entry.movieId, newRating).then(() => loadProfile());
                    }}
                  />
                  <span className="font-mono-nums text-xs text-zinc-300 w-8">
                    {entry.rating}/5
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void onDeleteRating(entry.movieId).then(() => loadProfile());
                    }}
                    aria-label={`Remove rating for ${entry.movie.title}`}
                    className="p-2 text-zinc-500 hover:text-[#E50914] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
