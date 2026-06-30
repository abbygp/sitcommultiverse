export interface ShowConfig {
  name: string;
  tmdbId: number;
}

/** Starting lineup with stable TMDB TV series IDs */
export const SHOWS: ShowConfig[] = [
  { name: "Brooklyn Nine-Nine", tmdbId: 48891 },
  { name: "New Girl", tmdbId: 1420 },
  { name: "The Office", tmdbId: 2316 },
  { name: "Parks and Recreation", tmdbId: 8592 },
  { name: "Modern Family", tmdbId: 1421 },
];

export const TMDB_BASE_URL = "https://api.themoviedb.org/3";
export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w185";

/** TMDB free tier: stay under ~40 requests / 10 seconds */
export const REQUESTS_PER_WINDOW = 35;
export const RATE_LIMIT_WINDOW_MS = 10_000;

export const CACHE_DIR = "data/cache";
export const OUTPUT_DIR = "data/output";
