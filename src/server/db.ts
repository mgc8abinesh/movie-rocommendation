import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { MOVIELENS_CATALOG } from '../data/movielensCatalog.ts';
import type { Movie, PosterPalette, UserProfile } from '../types/movie.ts';

const DB_DIR = path.resolve(process.cwd(), 'database');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, 'cinepulse.db');
export const db = new DatabaseSync(DB_PATH);

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function initDatabase(): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS movies (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      year INTEGER NOT NULL,
      genres TEXT NOT NULL,
      director TEXT NOT NULL,
      runtime INTEGER NOT NULL,
      avg_rating REAL NOT NULL,
      rating_count INTEGER NOT NULL,
      description TEXT NOT NULL,
      poster_image TEXT,
      palette_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL,
      movie_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, movie_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ratings (
      user_id INTEGER NOT NULL,
      movie_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, movie_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const upsertMovie = db.prepare(`
    INSERT INTO movies (
      id, title, year, genres, director, runtime, avg_rating, rating_count,
      description, poster_image, palette_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      year = excluded.year,
      genres = excluded.genres,
      director = excluded.director,
      runtime = excluded.runtime,
      description = excluded.description,
      poster_image = excluded.poster_image,
      palette_json = excluded.palette_json
  `);

  for (const movie of MOVIELENS_CATALOG) {
    upsertMovie.run(
      movie.id,
      movie.title,
      movie.year,
      JSON.stringify(movie.genres),
      movie.director,
      movie.runtime,
      movie.avgRating,
      movie.ratingCount,
      movie.description,
      movie.posterImage ?? null,
      JSON.stringify(movie.palette)
    );
  }

  // Ensure demo user exists for instant demo preview
  const existingDemo = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('demo@cinepulse.local') as { id: number } | undefined;

  if (!existingDemo) {
    const now = new Date().toISOString();
    const demoPassHash = hashPassword(crypto.randomBytes(24).toString('hex'));
    const info = db
      .prepare(
        'INSERT INTO users (username, email, password_hash, is_demo, created_at) VALUES (?, ?, ?, 1, ?)'
      )
      .run('Alex Mercer', 'demo@cinepulse.local', demoPassHash, now);

    const demoId = Number(info.lastInsertRowid);
    const insertFav = db.prepare(
      'INSERT OR IGNORE INTO favorites (user_id, movie_id, created_at) VALUES (?, ?, ?)'
    );
    const insertRating = db.prepare(
      'INSERT OR IGNORE INTO ratings (user_id, movie_id, rating, created_at) VALUES (?, ?, ?, ?)'
    );

    // Seed starter tastes (Inception, Interstellar, Blade Runner 2049)
    insertFav.run(demoId, 1, now);
    insertFav.run(demoId, 2, now);
    insertFav.run(demoId, 4, now);
    insertRating.run(demoId, 1, 5, now);
    insertRating.run(demoId, 2, 5, now);
    insertRating.run(demoId, 3, 4, now);
    insertRating.run(demoId, 5, 5, now);
  }
}

interface MovieRow {
  id: number;
  title: string;
  year: number;
  genres: string;
  director: string;
  runtime: number;
  avg_rating: number;
  rating_count: number;
  description: string;
  poster_image: string | null;
  palette_json: string;
}

function mapMovieRow(row: MovieRow): Movie {
  return {
    id: row.id,
    title: row.title,
    year: row.year,
    genres: JSON.parse(row.genres) as string[],
    director: row.director,
    runtime: row.runtime,
    avgRating: Number(row.avg_rating.toFixed(1)),
    ratingCount: row.rating_count,
    description: row.description,
    posterImage: row.poster_image ?? undefined,
    palette: JSON.parse(row.palette_json) as PosterPalette,
  };
}

export function getAllMoviesFromDb(): Movie[] {
  const rows = db
    .prepare('SELECT * FROM movies ORDER BY rating_count DESC, avg_rating DESC')
    .all() as unknown as MovieRow[];
  return rows.map(mapMovieRow);
}

export function getMovieByIdFromDb(id: number): Movie | null {
  const row = db
    .prepare('SELECT * FROM movies WHERE id = ?')
    .get(id) as unknown as MovieRow | undefined;
  return row ? mapMovieRow(row) : null;
}

export function createSessionForUser(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  return token;
}

export function getUserBySessionToken(token: string): UserProfile | null {
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.email, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as
    | { id: number; username: string; email: string; created_at: string; expires_at: string }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    createdAt: row.created_at,
  };
}

export function getUserPreferencesFromDb(userId: number): {
  favoriteIds: number[];
  ratings: Array<{ movieId: number; rating: number; createdAt: string }>;
} {
  const favRows = db
    .prepare('SELECT movie_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<{ movie_id: number }>;

  const ratingRows = db
    .prepare(
      'SELECT movie_id, rating, created_at FROM ratings WHERE user_id = ? ORDER BY created_at DESC'
    )
    .all(userId) as Array<{ movie_id: number; rating: number; created_at: string }>;

  return {
    favoriteIds: favRows.map((r) => r.movie_id),
    ratings: ratingRows.map((r) => ({
      movieId: r.movie_id,
      rating: r.rating,
      createdAt: r.created_at,
    })),
  };
}
