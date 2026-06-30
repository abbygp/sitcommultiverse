import { ALL_SHOWS } from "../config.js";

/** Spreadsheet column headers mapped to canonical show names */
export const SPREADSHEET_SHOW_ALIASES: Record<string, string> = {
  "The Office": "The Office",
  "Parks and Rec": "Parks and Recreation",
  "New Girl": "New Girl",
  "Brooklyn 99": "Brooklyn Nine-Nine",
  "Modern Family": "Modern Family",
  "It's Always Sunny": "It's Always Sunny in Philadelphia",
};

export function resolveShowName(columnHeader: string): string | null {
  const trimmed = columnHeader.trim();
  return SPREADSHEET_SHOW_ALIASES[trimmed] ?? null;
}

export function showTmdbId(showName: string): number {
  const show = ALL_SHOWS.find((entry) => entry.name === showName);
  return show?.tmdbId ?? 0;
}

export function normalizeActorName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}
