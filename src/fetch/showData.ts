import type { TmdbClient } from "../tmdb/client.js";
import type {
  EpisodeRecord,
  FetchStats,
  TmdbCreditPerson,
  TmdbEpisodeCredits,
  TmdbSeasonDetails,
  TmdbTvDetails,
} from "../tmdb/types.js";
import type { ShowConfig } from "../config.js";
import {
  episodeCachePath,
  readCache,
  writeCache,
} from "../storage/cache.js";

interface FetchOptions {
  maxSeasons?: number;
  onProgress?: (message: string) => void;
}

export async function fetchShowEpisodes(
  client: TmdbClient,
  show: ShowConfig,
  stats: FetchStats,
  options: FetchOptions = {},
): Promise<EpisodeRecord[]> {
  const tvDetails = await client.get<TmdbTvDetails>(`/tv/${show.tmdbId}`);
  const regularSeasons = tvDetails.seasons
    .filter((season) => season.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);

  const seasonsToFetch = options.maxSeasons
    ? regularSeasons.slice(0, options.maxSeasons)
    : regularSeasons;

  const records: EpisodeRecord[] = [];

  for (const season of seasonsToFetch) {
    const seasonDetails = await client.get<TmdbSeasonDetails>(
      `/tv/${show.tmdbId}/season/${season.season_number}`,
    );

    for (const episode of seasonDetails.episodes) {
      const cachePath = episodeCachePath(
        show.tmdbId,
        episode.season_number,
        episode.episode_number,
      );

      const cached = await readCache<EpisodeRecord>(cachePath);
      if (cached) {
        stats.cacheHits += 1;
        records.push(cached);
        options.onProgress?.(
          `[cache] ${show.name} S${episode.season_number}E${episode.episode_number}`,
        );
        continue;
      }

      const credits = await client.get<TmdbEpisodeCredits>(
        `/tv/${show.tmdbId}/season/${episode.season_number}/episode/${episode.episode_number}/credits`,
      );

      const record: EpisodeRecord = {
        showName: show.name,
        showTmdbId: show.tmdbId,
        seasonNumber: episode.season_number,
        episodeNumber: episode.episode_number,
        episodeTitle: episode.name,
        episodeDescription: episode.overview ?? "",
        credits,
      };

      await writeCache(cachePath, record);
      records.push(record);
      stats.episodesProcessed += 1;

      options.onProgress?.(
        `[fetch] ${show.name} S${episode.season_number}E${episode.episode_number} (${stats.episodesProcessed} new)`,
      );
    }
  }

  return records;
}

export function extractPeopleFromCredits(
  credits: TmdbEpisodeCredits,
): Array<TmdbCreditPerson & { roleType: "cast" | "guest_star" | "crew" }> {
  return [
    ...credits.cast.map((person) => ({ ...person, roleType: "cast" as const })),
    ...credits.guest_stars.map((person) => ({
      ...person,
      roleType: "guest_star" as const,
    })),
    ...credits.crew.map((person) => ({ ...person, roleType: "crew" as const })),
  ];
}

export function resolveCharacterName(
  person: TmdbCreditPerson & { roleType: "cast" | "guest_star" | "crew" },
): string {
  if (person.character?.trim()) {
    return person.character.trim();
  }

  if (person.roleType === "crew") {
    const job = person.job?.trim();
    if (job) {
      return job;
    }
    return "Uncredited Extra";
  }

  return "Uncredited Extra";
}
