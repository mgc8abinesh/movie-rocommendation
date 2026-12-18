import type {
  Movie,
  RecommendationProfileSummary,
  RecommendedMovie,
  UserProfile,
  UserRatingEntry,
} from '../types/movie.ts';

export interface AuthResponse {
  token: string;
  user: UserProfile;
  favoriteIds: number[];
  ratings: UserRatingEntry[];
}

export interface ProfileDetailsResponse {
  user: UserProfile;
  favoriteMovies: Movie[];
  ratedMovies: Array<UserRatingEntry & { movie: Movie }>;
  topGenres: Array<{ genre: string; score: number }>;
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : 'Request failed.');
  }
  return data as T;
}

export const api = {
  register(payload: {
    username: string;
    email: string;
    password: string;
    starterFavorites: number[];
  }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  demoLogin(): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/demo', { method: 'POST' });
  },

  logout(token: string | null): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token);
  },

  getMovies(params?: {
    q?: string;
    genre?: string;
    sort?: string;
  }): Promise<{ movies: Movie[] }> {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.genre) sp.set('genre', params.genre);
    if (params?.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return request<{ movies: Movie[] }>(`/api/movies${qs ? `?${qs}` : ''}`);
  },

  getMovieDetails(
    id: number
  ): Promise<{ movie: Movie; similarMovies: RecommendedMovie[] }> {
    return request<{ movie: Movie; similarMovies: RecommendedMovie[] }>(
      `/api/movies/${id}`
    );
  },

  toggleFavorite(
    movieId: number,
    token: string
  ): Promise<{ isFavorite: boolean; favoriteIds: number[] }> {
    return request<{ isFavorite: boolean; favoriteIds: number[] }>(
      '/api/favorites/toggle',
      {
        method: 'POST',
        body: JSON.stringify({ movieId }),
      },
      token
    );
  },

  rateMovie(
    movieId: number,
    rating: number,
    token: string
  ): Promise<{ ok: boolean; ratings: UserRatingEntry[] }> {
    return request<{ ok: boolean; ratings: UserRatingEntry[] }>(
      '/api/ratings',
      {
        method: 'POST',
        body: JSON.stringify({ movieId, rating }),
      },
      token
    );
  },

  deleteRating(
    movieId: number,
    token: string
  ): Promise<{ ok: boolean; ratings: UserRatingEntry[] }> {
    return request<{ ok: boolean; ratings: UserRatingEntry[] }>(
      `/api/ratings/${movieId}`,
      { method: 'DELETE' },
      token
    );
  },

  getRecommendations(token: string): Promise<RecommendationProfileSummary> {
    return request<RecommendationProfileSummary>(
      '/api/recommendations',
      { method: 'GET' },
      token
    );
  },

  getProfile(token: string): Promise<ProfileDetailsResponse> {
    return request<ProfileDetailsResponse>('/api/profile', { method: 'GET' }, token);
  },
};
