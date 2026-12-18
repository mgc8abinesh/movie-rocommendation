import { useState } from 'react';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onDemoLogin: () => Promise<void>;
  onNavigateRegister: () => void;
}

export function LoginPage({
  onLogin,
  onDemoLogin,
  onNavigateRegister,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onDemoLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14">
      <div className="max-w-md mx-auto bg-[#141417] border border-zinc-800 rounded-lg p-7 sm:p-8">
        <h1 className="font-display text-3xl font-bold text-white uppercase tracking-wide">
          Sign In
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Access your saved favorites, star ratings, and AI movie recommendations.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded bg-[#E50914]/15 border border-[#E50914]/60 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-[#0A0A0B] border border-zinc-800 focus:border-[#E50914] rounded px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#E50914] hover:bg-[#F41B26] rounded transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-zinc-800" />
          <span className="text-xs text-zinc-500">or</span>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleDemo}
          className="w-full py-2.5 px-4 text-sm font-semibold text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded transition-colors cursor-pointer disabled:opacity-50"
        >
          Continue with Demo Account
        </button>

        <p className="mt-6 text-center text-xs text-zinc-400">
          New to CinePulse?{' '}
          <button
            type="button"
            onClick={onNavigateRegister}
            className="text-white font-semibold hover:text-[#E50914] underline underline-offset-4 cursor-pointer"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}
