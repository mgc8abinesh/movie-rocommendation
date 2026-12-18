export type PosterPattern =
  | 'monolith'
  | 'grid'
  | 'aperture'
  | 'waves'
  | 'horizon'
  | 'prism';

export interface PosterPalette {
  bg: string;
  accent: string;
  pattern: PosterPattern;
}

export interface Movie {
  id: number;
  title: string;
  year: number;
  genres: string[];
  director: string;
  runtime: number;
  avgRating: number;
  ratingCount: number;
  description: string;
  posterImage?: string;
  palette: PosterPalette;
}

export interface RecommendedMovie extends Movie {
  similarityScore: number; // 0..1
  matchPercentage: number; // 0..100
  matchedTerms: string[];
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  createdAt: string;
}

export interface UserRatingEntry {
  movieId: number;
  rating: number;
  createdAt: string;
  movie?: Movie;
}

export interface RecommendationProfileSummary {
  seedMovies: Array<{ id: number; title: string; reason: 'favorite' | 'rated'; rating?: number }>;
  topKeywords: string[];
  recommendations: RecommendedMovie[];
}
