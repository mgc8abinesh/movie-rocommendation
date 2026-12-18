import { Heart } from 'lucide-react';
import { useState } from 'react';
import type { Movie } from '../types/movie.ts';

interface RegisterPageProps {
  starterMovies: Movie[];
  onRegister: (payload: {
    username: string;
    email: string;
    password: string;
    starterFavorites: number[];
  }) => Promise<void>;
  onNavigateLogin: () => void;
}

export function RegisterPage({
  starterMovies,
  onRegister,
  onNavigateLogin,
}: RegisterPageProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleStarter = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onRegister({
        username: username.trim(),
        email: email.trim(),
        password,
        starterFavorites: selectedIds,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12">
      <div className="max-w-2xl mx-auto bg-[#141417] border border-zinc-800 rounded-lg p-7 sm:p-8">
        <h1 className="font-display text-3xl font-bold text-white uppercase tracking-wide">
          Create Account
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Register to save favorites, rate films, and receive personalized TF-IDF recommendations.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded bg-[#E50914]/15 border border-[#E50914]/60 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-username" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Username
              </label>
              <input
                id="reg-username"
                type="text"
                required
                minLength={2}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="CinemaFan"
                className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Password (minimum 6 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Choose a password"
              className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          {/* Optional Starter Favorites */}
          <div className="pt-2 border-t border-zinc-800/80">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-zinc-300">
                Optional: Pick up to 3 favorite movies to seed your AI recommendations
              </p>
              <span className="font-mono-nums text-xs text-zinc-400">
                {selectedIds.length}/3 selected
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {starterMovies.slice(0, 9).map((movie) => {
                const picked = selectedIds.includes(movie.id);
                return (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => toggleStarter(movie.id)}
                    className={`p-2.5 rounded border text-left transition-colors cursor-pointer ${
                      picked
                        ? 'bg-[#E50914]/15 border-[#E50914] text-white'
                        : 'bg-[#0A0A0B] border-zinc-800 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold truncate">{movie.title}</span>
                      <Heart
                        className={`w-3.5 h-3.5 shrink-0 ${
                          picked ? 'text-[#E50914] fill-[#E50914]' : 'text-zinc-600'
                        }`}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                      {movie.genres.slice(0, 2).join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onNavigateLogin}
            className="text-white font-semibold hover:text-[#E50914] underline underline-offset-4 cursor-pointer"
          >
            Sign in instead
          </button>
        </p>
      </div>
    </div>
  );
}
