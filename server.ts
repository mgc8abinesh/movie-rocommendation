import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  buildTfidfModel,
  getPersonalizedRecommendations,
  getSimilarMovies,
} from './src/ml/tfidfRecommender.ts';
import {
  createSessionForUser,
  db,
  getAllMoviesFromDb,
  getMovieByIdFromDb,
  getUserBySessionToken,
  getUserPreferencesFromDb,
  hashPassword,
  initDatabase,
  verifyPassword,
} from './src/server/db.ts';
import type { UserProfile } from './src/types/movie.ts';

initDatabase();

const app = express();
app.use(express.json({ limit: '256kb' }));

function getCachedCatalogAndModel() {
  const movies = getAllMoviesFromDb();
  const model = buildTfidfModel(movies);
  return { movies, model };
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getAuthenticatedUser(req: express.Request): UserProfile | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  return getUserBySessionToken(token);
}

// --- Auth Routes ---
app.post('/api/auth/register', (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const starterFavorites = Array.isArray(req.body?.starterFavorites)
    ? req.body.starterFavorites.filter((id: unknown): id is number => typeof id === 'number')
    : [];

  if (username.length < 2 || username.length > 40) {
    res.status(400).json({ error: 'Username must be between 2 and 40 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingEmail) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existingUser) {
    res.status(409).json({ error: 'That username is already taken.' });
    return;
  }

  const now = new Date().toISOString();
  const passHash = hashPassword(password);
  const result = db
    .prepare(
      'INSERT INTO users (username, email, password_hash, is_demo, created_at) VALUES (?, ?, ?, 0, ?)'
    )
    .run(username, email, passHash, now);

  const userId = Number(result.lastInsertRowid);
  const insertFav = db.prepare(
    'INSERT OR IGNORE INTO favorites (user_id, movie_id, created_at) VALUES (?, ?, ?)'
  );
  for (const movieId of starterFavorites.slice(0, 5)) {
    const exists = db.prepare('SELECT id FROM movies WHERE id = ?').get(movieId);
    if (exists) {
      insertFav.run(userId, movieId, now);
    }
  }

  const token = createSessionForUser(userId);
  const prefs = getUserPreferencesFromDb(userId);

  res.status(201).json({
    token,
    user: { id: userId, username, email, createdAt: now },
    favoriteIds: prefs.favoriteIds,
    ratings: prefs.ratings,
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare(
      'SELECT id, username, email, password_hash, created_at FROM users WHERE email = ?'
    )
    .get(email) as
    | { id: number; username: string; email: string; password_hash: string; created_at: string }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = createSessionForUser(row.id);
  const prefs = getUserPreferencesFromDb(row.id);

  res.json({
    token,
    user: {
      id: row.id,
      username: row.username,
      email: row.email,
      createdAt: row.created_at,
    },
    favoriteIds: prefs.favoriteIds,
    ratings: prefs.ratings,
  });
});

app.post('/api/auth/demo', (_req, res) => {
  const demo = db
    .prepare('SELECT id, username, email, created_at FROM users WHERE is_demo = 1 LIMIT 1')
    .get() as { id: number; username: string; email: string; created_at: string } | undefined;

  if (!demo) {
    res.status(404).json({ error: 'Demo profile unavailable.' });
    return;
  }

  const token = createSessionForUser(demo.id);
  const prefs = getUserPreferencesFromDb(demo.id);

  res.json({
    token,
    user: {
      id: demo.id,
      username: demo.username,
      email: demo.email,
      createdAt: demo.created_at,
    },
    favoriteIds: prefs.favoriteIds,
    ratings: prefs.ratings,
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }
  const prefs = getUserPreferencesFromDb(user.id);
  res.json({
    user,
    favoriteIds: prefs.favoriteIds,
    ratings: prefs.ratings,
  });
});

// --- Movies & Search Routes ---
app.get('/api/movies', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popular';

  let movies = getAllMoviesFromDb();

  if (q) {
    movies = movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q))
    );
  }

  if (genre && genre.toLowerCase() !== 'all') {
    movies = movies.filter((m) =>
      m.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
    );
  }

  if (sort === 'rating') {
    movies.sort((a, b) => b.avgRating - a.avgRating || b.ratingCount - a.ratingCount);
  } else if (sort === 'year') {
    movies.sort((a, b) => b.year - a.year || b.avgRating - a.avgRating);
  } else {
    movies.sort((a, b) => b.ratingCount - a.ratingCount || b.avgRating - a.avgRating);
  }

  res.json({ movies });
});

app.get('/api/movies/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid movie id.' });
    return;
  }

  const movie = getMovieByIdFromDb(id);
  if (!movie) {
    res.status(404).json({ error: 'Movie not found.' });
    return;
  }

  const { movies, model } = getCachedCatalogAndModel();
  const similarMovies = getSimilarMovies(id, movies, model, 10);

  res.json({
    movie,
    similarMovies,
  });
});

// --- Favorites & Ratings Routes (Auth Required) ---
app.post('/api/favorites/toggle', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to save favorite movies.' });
    return;
  }

  const movieId = Number(req.body?.movieId);
  if (!Number.isInteger(movieId) || !getMovieByIdFromDb(movieId)) {
    res.status(400).json({ error: 'Invalid movie selection.' });
    return;
  }

  const existing = db
    .prepare('SELECT 1 FROM favorites WHERE user_id = ? AND movie_id = ?')
    .get(user.id, movieId);

  let isFavorite = false;
  if (existing) {
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND movie_id = ?').run(
      user.id,
      movieId
    );
    isFavorite = false;
  } else {
    db.prepare(
      'INSERT INTO favorites (user_id, movie_id, created_at) VALUES (?, ?, ?)'
    ).run(user.id, movieId, new Date().toISOString());
    isFavorite = true;
  }

  const prefs = getUserPreferencesFromDb(user.id);
  res.json({ isFavorite, favoriteIds: prefs.favoriteIds });
});

app.post('/api/ratings', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to rate movies.' });
    return;
  }

  const movieId = Number(req.body?.movieId);
  const rating = Number(req.body?.rating);

  if (!Number.isInteger(movieId) || !getMovieByIdFromDb(movieId)) {
    res.status(400).json({ error: 'Invalid movie.' });
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO ratings (user_id, movie_id, rating, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, movie_id) DO UPDATE SET
       rating = excluded.rating,
       created_at = excluded.created_at`
  ).run(user.id, movieId, rating, now);

  const prefs = getUserPreferencesFromDb(user.id);
  res.json({ ok: true, ratings: prefs.ratings });
});

app.delete('/api/ratings/:movieId', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const movieId = Number(req.params.movieId);
  if (!Number.isInteger(movieId)) {
    res.status(400).json({ error: 'Invalid movie id.' });
    return;
  }
  db.prepare('DELETE FROM ratings WHERE user_id = ? AND movie_id = ?').run(user.id, movieId);
  const prefs = getUserPreferencesFromDb(user.id);
  res.json({ ok: true, ratings: prefs.ratings });
});

// --- Personalized AI Recommendation Route ---
app.get('/api/recommendations', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Sign in to receive personalized recommendations.' });
    return;
  }

  const prefs = getUserPreferencesFromDb(user.id);
  const { movies, model } = getCachedCatalogAndModel();
  const movieMap = new Map(movies.map((m) => [m.id, m]));

  const { recommendations, topKeywords } = getPersonalizedRecommendations(
    {
      favoriteIds: prefs.favoriteIds,
      ratings: prefs.ratings.map((r) => ({ movieId: r.movieId, rating: r.rating })),
    },
    movies,
    model,
    10
  );

  const seedMovies: Array<{
    id: number;
    title: string;
    reason: 'favorite' | 'rated';
    rating?: number;
  }> = [];
  const seenSeed = new Set<number>();

  for (const favId of prefs.favoriteIds) {
    const m = movieMap.get(favId);
    if (m && !seenSeed.has(favId)) {
      seenSeed.add(favId);
      seedMovies.push({ id: m.id, title: m.title, reason: 'favorite' });
    }
  }
  for (const r of prefs.ratings) {
    if (r.rating >= 4 && !seenSeed.has(r.movieId)) {
      const m = movieMap.get(r.movieId);
      if (m) {
        seenSeed.add(r.movieId);
        seedMovies.push({ id: m.id, title: m.title, reason: 'rated', rating: r.rating });
      }
    }
  }

  res.json({
    seedMovies,
    topKeywords,
    recommendations,
  });
});

// --- User Profile Route ---
app.get('/api/profile', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const prefs = getUserPreferencesFromDb(user.id);
  const movies = getAllMoviesFromDb();
  const movieMap = new Map(movies.map((m) => [m.id, m]));

  const favoriteMovies = prefs.favoriteIds
    .map((id) => movieMap.get(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const ratedMovies = prefs.ratings
    .map((r) => ({
      ...r,
      movie: movieMap.get(r.movieId),
    }))
    .filter((r) => Boolean(r.movie));

  const genreCounts = new Map<string, number>();
  for (const m of favoriteMovies) {
    for (const g of m.genres) {
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + 2);
    }
  }
  for (const r of ratedMovies) {
    if (r.movie && r.rating >= 4) {
      for (const g of r.movie.genres) {
        genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
      }
    }
  }

  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([genre, score]) => ({ genre, score }));

  res.json({
    user,
    favoriteMovies,
    ratedMovies,
    topGenres,
  });
});

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CinePulse server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
