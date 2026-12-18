import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type AuthResponse } from './api/client.ts';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { ALL_GENRES } from './data/movielensCatalog.ts';
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { MovieDetailsPage } from './pages/MovieDetailsPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { RecommendationsPage } from './pages/RecommendationsPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { SearchResultsPage } from './pages/SearchResultsPage.tsx';
import type {
  Movie,
  RecommendationProfileSummary,
  UserProfile,
  UserRatingEntry,
} from './types/movie.ts';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedMovieId, setSelectedMovieId] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchGenre, setSearchGenre] = useState<string>('All');

  const [movies, setMovies] = useState<Movie[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);

  // Auth token kept strictly in React memory
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [ratings, setRatings] = useState<UserRatingEntry[]>([]);

  const [recSummary, setRecSummary] = useState<RecommendationProfileSummary | null>(null);
  const [recLoading, setRecLoading] = useState<boolean>(false);

  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    api
      .getMovies({ sort: 'popular' })
      .then((res) => setMovies(res.movies))
      .catch(() => {})
      .finally(() => setCatalogLoading(false));
  }, []);

  const refreshRecommendations = useCallback(async (authToken: string | null) => {
    if (!authToken) {
      setRecSummary(null);
      return;
    }
    setRecLoading(true);
    try {
      const summary = await api.getRecommendations(authToken);
      setRecSummary(summary);
    } catch {
      setRecSummary(null);
    } finally {
      setRecLoading(false);
    }
  }, []);

  const applyAuthSession = useCallback(
    (auth: AuthResponse) => {
      setToken(auth.token);
      setUser(auth.user);
      setFavoriteIds(auth.favoriteIds);
      setRatings(auth.ratings);
      void refreshRecommendations(auth.token);
    },
    [refreshRecommendations]
  );

  const navigateTo = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectMovie = useCallback(
    (movieId: number) => {
      setSelectedMovieId(movieId);
      navigateTo('movie');
    },
    [navigateTo]
  );

  const handleSearchSubmit = useCallback(
    (query: string, genre: string) => {
      setSearchQuery(query);
      setSearchGenre(genre || 'All');
      navigateTo('search');
    },
    [navigateTo]
  );

  const handleLogin = async (email: string, password: string) => {
    const auth = await api.login({ email, password });
    applyAuthSession(auth);
    showNotice(`Welcome back, ${auth.user.username}.`);
    navigateTo('home');
  };

  const handleDemoLogin = async () => {
    const auth = await api.demoLogin();
    applyAuthSession(auth);
    showNotice(`Signed in as ${auth.user.username}.`);
    navigateTo('recommendations');
  };

  const handleRegister = async (payload: {
    username: string;
    email: string;
    password: string;
    starterFavorites: number[];
  }) => {
    const auth = await api.register(payload);
    applyAuthSession(auth);
    showNotice(`Account created. Welcome, ${auth.user.username}.`);
    navigateTo(payload.starterFavorites.length > 0 ? 'recommendations' : 'home');
  };

  const handleLogout = async () => {
    await api.logout(token).catch(() => {});
    setToken(null);
    setUser(null);
    setFavoriteIds([]);
    setRatings([]);
    setRecSummary(null);
    showNotice('You have signed out.');
    navigateTo('home');
  };

  const handleToggleFavorite = async (movieId: number) => {
    if (!token || !user) {
      showNotice('Sign in or use the Demo Account to save favorite movies.');
      navigateTo('login');
      return;
    }
    try {
      const res = await api.toggleFavorite(movieId, token);
      setFavoriteIds(res.favoriteIds);
      showNotice(res.isFavorite ? 'Added to favorites.' : 'Removed from favorites.');
      void refreshRecommendations(token);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not update favorites.');
    }
  };

  const handleRateMovie = async (movieId: number, rating: number) => {
    if (!token || !user) {
      showNotice('Sign in to rate movies.');
      navigateTo('login');
      return;
    }
    const res = await api.rateMovie(movieId, rating, token);
    setRatings(res.ratings);
    showNotice(`Saved ${rating}/5 rating.`);
    void refreshRecommendations(token);
  };

  const handleDeleteRating = async (movieId: number) => {
    if (!token) return;
    const res = await api.deleteRating(movieId, token);
    setRatings(res.ratings);
    showNotice('Rating removed.');
    void refreshRecommendations(token);
  };

  const ratingsMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const r of ratings) {
      map.set(r.movieId, r.rating);
    }
    return map;
  }, [ratings]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0B] text-zinc-100">
      <Navbar
        currentRoute={route}
        user={user}
        onNavigate={navigateTo}
        onLogout={() => {
          void handleLogout();
        }}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#141417] border border-[#E50914] text-white px-4 py-3 rounded-lg shadow-2xl text-sm font-medium"
        >
          {notice}
        </div>
      )}

      <main className="flex-1">
        {catalogLoading && movies.length === 0 ? (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-6">
            <div className="h-[420px] bg-zinc-900 rounded-lg animate-pulse" />
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] bg-zinc-900 rounded-lg animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {(route === 'home' || route === 'browse') && (
              <HomePage
                movies={movies}
                genres={ALL_GENRES}
                favoriteIds={favoriteIds}
                ratingsMap={ratingsMap}
                recommendations={recSummary?.recommendations ?? []}
                user={user}
                focusBrowse={route === 'browse'}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={(id) => {
                  void handleToggleFavorite(id);
                }}
                onSearchSubmit={handleSearchSubmit}
                onNavigateRecommendations={() => navigateTo('recommendations')}
                onNavigateLogin={() => navigateTo('login')}
              />
            )}

            {route === 'movie' && (
              <MovieDetailsPage
                movieId={selectedMovieId}
                favoriteIds={favoriteIds}
                ratingsMap={ratingsMap}
                user={user}
                onBack={() => navigateTo('home')}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={(id) => {
                  void handleToggleFavorite(id);
                }}
                onRateMovie={handleRateMovie}
                onRequireAuth={() => {
                  showNotice('Sign in to rate movies.');
                  navigateTo('login');
                }}
              />
            )}

            {route === 'search' && (
              <SearchResultsPage
                initialQuery={searchQuery}
                initialGenre={searchGenre}
                genres={ALL_GENRES}
                favoriteIds={favoriteIds}
                ratingsMap={ratingsMap}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={(id) => {
                  void handleToggleFavorite(id);
                }}
              />
            )}

            {route === 'recommendations' && (
              <RecommendationsPage
                user={user}
                allMovies={movies}
                favoriteIds={favoriteIds}
                ratingsMap={ratingsMap}
                summary={recSummary}
                loading={recLoading}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={(id) => {
                  void handleToggleFavorite(id);
                }}
                onRefresh={() => {
                  void refreshRecommendations(token);
                }}
                onNavigateLogin={() => navigateTo('login')}
              />
            )}

            {route === 'profile' && (
              <ProfilePage
                user={user}
                token={token}
                favoriteIds={favoriteIds}
                ratingsMap={ratingsMap}
                onSelectMovie={handleSelectMovie}
                onToggleFavorite={handleToggleFavorite}
                onRateMovie={handleRateMovie}
                onDeleteRating={handleDeleteRating}
                onNavigateLogin={() => navigateTo('login')}
                onNavigateRecommendations={() => navigateTo('recommendations')}
              />
            )}

            {route === 'login' && (
              <LoginPage
                onLogin={handleLogin}
                onDemoLogin={handleDemoLogin}
                onNavigateRegister={() => navigateTo('register')}
              />
            )}

            {route === 'register' && (
              <RegisterPage
                starterMovies={movies}
                onRegister={handleRegister}
                onNavigateLogin={() => navigateTo('login')}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-zinc-800/80 bg-[#0A0A0B] py-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>CinePulse · Content-Based Movie Recommendations with TF-IDF & Cosine Similarity</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateTo('browse')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Genres
            </button>
            <button
              type="button"
              onClick={() => navigateTo('recommendations')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              For You
            </button>
            <button
              type="button"
              onClick={() => navigateTo('search')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
