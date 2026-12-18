import { ArrowRight, Heart, Play, Search, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { MovieCard } from '../components/MovieCard.tsx';
import type { Movie, RecommendedMovie, UserProfile } from '../types/movie.ts';

interface HomePageProps {
  movies: Movie[];
  genres: string[];
  favoriteIds: number[];
  ratingsMap: Map<number, number>;
  recommendations: RecommendedMovie[];
  user: UserProfile | null;
  focusBrowse?: boolean;
  onSelectMovie: (movieId: number) => void;
  onToggleFavorite: (movieId: number) => void;
  onSearchSubmit: (query: string, genre: string) => void;
  onNavigateRecommendations: () => void;
  onNavigateLogin: () => void;
}

export function HomePage({
  movies,
  genres,
  favoriteIds,
  ratingsMap,
  recommendations,
  user,
  focusBrowse = false,
  onSelectMovie,
  onToggleFavorite,
  onSearchSubmit,
  onNavigateRecommendations,
  onNavigateLogin,
}: HomePageProps) {
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [quickQuery, setQuickQuery] = useState('');
  const [heroImgError, setHeroImgError] = useState(false);

  // Featured Spotlight film (Blade Runner 2049 matches our hero widescreen neo-noir still)
  const heroMovie =
    movies.find((m) => m.id === 4) ?? movies.find((m) => m.id === 1) ?? movies[0];

  const popularMovies = [...movies]
    .sort((a, b) => b.ratingCount - a.ratingCount)
    .slice(0, 10);

  const genreMovies =
    selectedGenre === 'All'
      ? movies
      : movies.filter((m) => m.genres.includes(selectedGenre));

  const isHeroFav = heroMovie ? favoriteIds.includes(heroMovie.id) : false;

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(quickQuery.trim(), selectedGenre);
  };

  return (
    <div className="pb-16">
      {/* Hero Spotlight (omitted when user jumps directly to Browse view) */}
      {!focusBrowse && heroMovie && (
        <section className="relative w-full min-h-[460px] lg:min-h-[540px] flex items-end border-b border-zinc-800/80 overflow-hidden bg-[#0A0A0B]">
          {!heroImgError ? (
            <img
              src="/src/assets/images/hero_cinema_spotlight_1797571979862.jpg"
              alt={`${heroMovie.title} widescreen cinema still`}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#28090C] via-[#120A0D] to-[#0A0A0B]"
            />
          )}

          {/* Measured contrast scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/70 to-black/25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0A0A0B]/95 via-[#0A0A0B]/55 to-transparent"
          />

          <div className="relative z-10 max-w-[1440px] mx-auto w-full px-4 sm:px-8 py-12 lg:py-16">
            <div className="max-w-2xl space-y-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#E50914]">
                Featured Spotlight
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white uppercase leading-[0.98] text-balance">
                {heroMovie.title}
              </h1>

              <div className="flex items-center flex-wrap gap-x-2 text-sm text-zinc-300">
                <span className="font-mono-nums">{heroMovie.year}</span>
                <span aria-hidden="true">·</span>
                <span>{heroMovie.genres.join(' / ')}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">{heroMovie.runtime}m</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums text-white font-semibold">
                  {heroMovie.avgRating.toFixed(1)} / 5
                </span>
              </div>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">
                {heroMovie.description}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectMovie(heroMovie.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Explore Film
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(heroMovie.id)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
                    isHeroFav
                      ? 'bg-zinc-900 border-[#E50914] text-white'
                      : 'bg-black/60 border-zinc-700 text-zinc-200 hover:border-zinc-400 hover:text-white'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${isHeroFav ? 'text-[#E50914] fill-[#E50914]' : ''}`}
                  />
                  {isHeroFav ? 'Saved to Favorites' : 'Add to Favorites'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search Bar & Browse Controls */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-8">
        <form
          onSubmit={handleQuickSearch}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-[#141417] border border-zinc-800 rounded-lg p-3"
        >
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search movies by title, director, or theme..."
              className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search Catalog
            </button>
          </div>
        </form>
      </section>

      {/* Personalized AI Recommendations Section (on Home) */}
      {!focusBrowse && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 mt-12">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white uppercase">
                Personalized Recommendations
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                Content-based filtering powered by TF-IDF vectorization and cosine similarity.
              </p>
            </div>
            {user && (
              <button
                type="button"
                onClick={onNavigateRecommendations}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E50914] hover:text-[#F41B26] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Full Top 10
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {user ? (
            recommendations.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {recommendations.slice(0, 5).map((movie) => (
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
              <div className="bg-[#141417] border border-zinc-800 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Select or rate a few movies to unlock AI picks
                  </h3>
                  <p className="text-sm text-zinc-400 mt-1">
                    Tap the heart icon on any film or rate movies from 1 to 5 stars so our model can compute your top 10 unseen recommendations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNavigateRecommendations}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Pick Starter Favorites
                </button>
              </div>
            )
          ) : (
            <div className="bg-[#141417] border border-zinc-800 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Sign in for tailored TF-IDF recommendations
                </h3>
                <p className="text-sm text-zinc-400 mt-1">
                  Save your favorite films and rate titles to receive 10 personalized movie matches excluding titles you have already seen.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In or Try Demo
              </button>
            </div>
          )}
        </section>
      )}

      {/* Popular Movies Section */}
      {!focusBrowse && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 mt-12">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white uppercase">
                Popular Movies
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                Most rated films across the MovieLens catalog.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {popularMovies.map((movie) => (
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
        </section>
      )}

      {/* Browse by Genre Section */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white uppercase">
              {focusBrowse ? 'Browse Catalog by Genre' : 'Explore by Genre'}
            </h2>
            <p className="text-sm text-zinc-400 mt-0.5">
              Filter {movies.length} curated titles by genre classification.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-zinc-400 font-mono-nums">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#E50914]" />
            <span>{genreMovies.length} titles</span>
          </div>
        </div>

        {/* Interactive genre filter tabs */}
        <div
          role="tablist"
          aria-label="Filter movies by genre"
          className="flex items-center gap-1.5 overflow-x-auto cinema-scroll pb-3 mb-6"
        >
          {['All', ...genres].map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E50914] text-white'
                    : 'bg-[#141417] text-zinc-400 border border-zinc-800 hover:text-white hover:border-zinc-700'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {genreMovies.map((movie) => (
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
      </section>
    </div>
  );
}
