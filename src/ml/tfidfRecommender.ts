import type { Movie, RecommendedMovie } from '../types/movie.ts';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'his', 'her', 'their', 'its', 'he', 'she', 'they', 'who', 'whom', 'that',
  'this', 'these', 'those', 'into', 'across', 'through', 'against', 'while',
  'after', 'before', 'when', 'where', 'only', 'must', 'other', 'another',
  'film', 'movie', 'young', 'man', 'woman', 'two', 'one', 'new', 'own',
  'becomes', 'finds', 'leads', 'takes', 'uses', 'must', 'life', 'world',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function buildMovieDocumentTokens(movie: Movie): string[] {
  // Repeat genres 3x and director 2x to mirror weighted TF-IDF content features
  const genreTokens = movie.genres.flatMap((g) => {
    const clean = `genre_${g.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    return [clean, clean, clean, g.toLowerCase()];
  });
  const directorTokens = tokenize(movie.director).flatMap((t) => [t, t]);
  const descTokens = tokenize(movie.description);
  const titleTokens = tokenize(movie.title);
  return [...genreTokens, ...directorTokens, ...titleTokens, ...descTokens];
}

export interface TfidfModel {
  movieIds: number[];
  vectors: Map<number, Map<string, number>>;
  idf: Map<string, number>;
}

export function buildTfidfModel(movies: Movie[]): TfidfModel {
  const N = movies.length;
  const docTermFreqs = new Map<number, Map<string, number>>();
  const docFreq = new Map<string, number>();

  for (const movie of movies) {
    const tokens = buildMovieDocumentTokens(movie);
    const tf = new Map<string, number>();
    const seen = new Set<string>();

    for (const token of tokens) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
      if (!seen.has(token)) {
        seen.add(token);
        docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
      }
    }
    docTermFreqs.set(movie.id, tf);
  }

  // Smooth IDF: ln((N + 1) / (df + 1)) + 1 (matches scikit-learn TfidfVectorizer)
  const idf = new Map<string, number>();
  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
  }

  // Compute L2-normalized TF-IDF vector per movie
  const vectors = new Map<number, Map<string, number>>();
  for (const movie of movies) {
    const tf = docTermFreqs.get(movie.id)!;
    const vec = new Map<string, number>();
    let normSq = 0;

    for (const [term, count] of tf.entries()) {
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? 1);
      vec.set(term, weight);
      normSq += weight * weight;
    }

    const norm = Math.sqrt(normSq) || 1;
    for (const [term, val] of vec.entries()) {
      vec.set(term, val / norm);
    }
    vectors.set(movie.id, vec);
  }

  return {
    movieIds: movies.map((m) => m.id),
    vectors,
    idf,
  };
}

function cosineSimilarity(
  vecA: Map<string, number>,
  vecB: Map<string, number>
): { score: number; matchedTerms: string[] } {
  let dot = 0;
  const contributions: Array<{ term: string; val: number }> = [];

  for (const [term, valA] of vecA.entries()) {
    const valB = vecB.get(term);
    if (valB !== undefined) {
      const prod = valA * valB;
      dot += prod;
      if (!term.startsWith('genre_') && prod > 0) {
        contributions.push({ term, val: prod });
      }
    }
  }

  contributions.sort((a, b) => b.val - a.val);
  const matchedTerms = contributions.slice(0, 4).map((c) => c.term);
  return { score: Math.max(0, Math.min(1, dot)), matchedTerms };
}

export function getSimilarMovies(
  targetMovieId: number,
  movies: Movie[],
  model: TfidfModel,
  topN = 10
): RecommendedMovie[] {
  const targetVec = model.vectors.get(targetMovieId);
  if (!targetVec) return [];

  const scored: RecommendedMovie[] = [];
  for (const movie of movies) {
    if (movie.id === targetMovieId) continue;
    const candidateVec = model.vectors.get(movie.id);
    if (!candidateVec) continue;

    const { score, matchedTerms } = cosineSimilarity(targetVec, candidateVec);
    scored.push({
      ...movie,
      similarityScore: score,
      matchPercentage: Math.round(Math.min(99, Math.max(35, 42 + score * 135))),
      matchedTerms,
    });
  }

  scored.sort((a, b) => b.similarityScore - a.similarityScore || b.avgRating - a.avgRating);
  return scored.slice(0, topN);
}

export interface UserPreferenceInput {
  favoriteIds: number[];
  ratings: Array<{ movieId: number; rating: number }>;
}

export function getPersonalizedRecommendations(
  prefs: UserPreferenceInput,
  movies: Movie[],
  model: TfidfModel,
  topN = 10
): { recommendations: RecommendedMovie[]; topKeywords: string[] } {
  const excludedIds = new Set<number>([
    ...prefs.favoriteIds,
    ...prefs.ratings.map((r) => r.movieId),
  ]);

  // Weight per seed movie
  const movieWeights = new Map<number, number>();
  for (const favId of prefs.favoriteIds) {
    movieWeights.set(favId, (movieWeights.get(favId) ?? 0) + 1.6);
  }
  for (const { movieId, rating } of prefs.ratings) {
    if (rating >= 4) {
      movieWeights.set(movieId, (movieWeights.get(movieId) ?? 0) + (rating - 2.5));
    } else if (rating === 3) {
      movieWeights.set(movieId, (movieWeights.get(movieId) ?? 0) + 0.35);
    } else {
      // Low ratings nudge profile slightly away from disliked themes
      movieWeights.set(movieId, (movieWeights.get(movieId) ?? 0) - 0.45);
    }
  }

  if (movieWeights.size === 0) {
    return { recommendations: [], topKeywords: [] };
  }

  // Build weighted user profile vector
  const userVec = new Map<string, number>();
  for (const [movieId, weight] of movieWeights.entries()) {
    const vec = model.vectors.get(movieId);
    if (!vec) continue;
    for (const [term, val] of vec.entries()) {
      userVec.set(term, (userVec.get(term) ?? 0) + val * weight);
    }
  }

  // Clamp negative weights to 0 and L2 normalize
  let normSq = 0;
  for (const [term, val] of userVec.entries()) {
    if (val <= 0) {
      userVec.delete(term);
    } else {
      normSq += val * val;
    }
  }

  const norm = Math.sqrt(normSq);
  if (norm === 0) {
    return { recommendations: [], topKeywords: [] };
  }

  for (const [term, val] of userVec.entries()) {
    userVec.set(term, val / norm);
  }

  const topKeywords = Array.from(userVec.entries())
    .filter(([term]) => !term.startsWith('genre_'))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([term]) => term);

  // Score all unseen movies (strictly excluding rated or favorited movies)
  const recommendations: RecommendedMovie[] = [];
  for (const movie of movies) {
    if (excludedIds.has(movie.id)) continue;
    const candidateVec = model.vectors.get(movie.id);
    if (!candidateVec) continue;

    const { score, matchedTerms } = cosineSimilarity(userVec, candidateVec);
    recommendations.push({
      ...movie,
      similarityScore: score,
      matchPercentage: Math.round(Math.min(99, Math.max(35, 42 + score * 135))),
      matchedTerms,
    });
  }

  recommendations.sort(
    (a, b) => b.similarityScore - a.similarityScore || b.avgRating - a.avgRating
  );

  return {
    recommendations: recommendations.slice(0, topN),
    topKeywords,
  };
}
