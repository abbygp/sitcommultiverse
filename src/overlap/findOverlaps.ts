import { TMDB_IMAGE_BASE } from "../config.js";
import {
  extractPeopleFromCredits,
  resolveCharacterName,
} from "../fetch/showData.js";
import type {
  Appearance,
  EpisodeRecord,
  FetchStats,
  OverlapResult,
  OverlappingActor,
} from "../tmdb/types.js";

interface ActorAccumulator {
  id: number;
  name: string;
  profilePath: string | null;
  appearances: Appearance[];
  showNames: Set<string>;
}

export function findOverlappingActors(
  episodeRecords: EpisodeRecord[],
): OverlappingActor[] {
  const actors = new Map<number, ActorAccumulator>();

  for (const episode of episodeRecords) {
    const people = extractPeopleFromCredits(episode.credits);

    for (const person of people) {
      if (!person.id || !person.name) {
        continue;
      }

      let actor = actors.get(person.id);
      if (!actor) {
        actor = {
          id: person.id,
          name: person.name,
          profilePath: person.profile_path,
          appearances: [],
          showNames: new Set<string>(),
        };
        actors.set(person.id, actor);
      }

      if (!actor.profilePath && person.profile_path) {
        actor.profilePath = person.profile_path;
      }

      actor.showNames.add(episode.showName);
      actor.appearances.push({
        showName: episode.showName,
        showTmdbId: episode.showTmdbId,
        seasonNumber: episode.seasonNumber,
        episodeNumber: episode.episodeNumber,
        episodeTitle: episode.episodeTitle,
        characterName: resolveCharacterName(person),
        episodeDescription: episode.episodeDescription,
        roleType: person.roleType,
      });
    }
  }

  return [...actors.values()]
    .filter((actor) => actor.showNames.size >= 2)
    .map((actor) => ({
      id: actor.id,
      name: actor.name,
      profileImageUrl: actor.profilePath
        ? `${TMDB_IMAGE_BASE}${actor.profilePath}`
        : null,
      showCount: actor.showNames.size,
      appearances: sortAppearances(actor.appearances),
    }))
    .sort((a, b) => {
      if (b.showCount !== a.showCount) {
        return b.showCount - a.showCount;
      }
      return a.name.localeCompare(b.name);
    });
}

function sortAppearances(appearances: Appearance[]): Appearance[] {
  return [...appearances].sort((a, b) => {
    if (a.showName !== b.showName) {
      return a.showName.localeCompare(b.showName);
    }
    if (a.seasonNumber !== b.seasonNumber) {
      return a.seasonNumber - b.seasonNumber;
    }
    return a.episodeNumber - b.episodeNumber;
  });
}

export function buildOverlapResult(
  episodeRecords: EpisodeRecord[],
  overlappingActors: OverlappingActor[],
  stats: FetchStats,
): OverlapResult {
  const episodesByShow = new Map<number, number>();
  for (const record of episodeRecords) {
    episodesByShow.set(
      record.showTmdbId,
      (episodesByShow.get(record.showTmdbId) ?? 0) + 1,
    );
  }

  const uniqueActorIds = new Set<number>();
  for (const record of episodeRecords) {
    for (const person of extractPeopleFromCredits(record.credits)) {
      if (person.id) {
        uniqueActorIds.add(person.id);
      }
    }
  }

  const showSummaries = [...episodesByShow.entries()].map(([tmdbId, count]) => {
    const showName =
      episodeRecords.find((record) => record.showTmdbId === tmdbId)?.showName ??
      String(tmdbId);
    return { name: showName, tmdbId, episodeCount: count };
  });

  return {
    generatedAt: new Date().toISOString(),
    shows: showSummaries.sort((a, b) => a.name.localeCompare(b.name)),
    stats: {
      ...stats,
      uniqueActors: uniqueActorIds.size,
      overlappingActors: overlappingActors.length,
    },
    overlappingActors,
  };
}
