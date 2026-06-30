import { readCache, writeCache } from "../storage/cache.js";
import { TMDB_IMAGE_BASE } from "../config.js";
import { normalizeActorName } from "../manual/showAliases.js";
import type { TmdbClient } from "./client.js";
import type { OverlappingActor } from "./types.js";

interface TmdbPersonSearchResponse {
  results: Array<{
    id: number;
    name: string;
    profile_path: string | null;
    popularity?: number;
  }>;
}

export interface PersonProfile {
  id: number;
  name: string;
  profileImageUrl: string | null;
}

function personCachePath(name: string): string {
  const slug = normalizeActorName(name).replace(/[^a-z0-9]+/g, "-");
  return `data/cache/person-search/${slug}.json`;
}

interface PersonSearchCache {
  profile: PersonProfile | null;
}

function pickBestSearchMatch(
  query: string,
  results: TmdbPersonSearchResponse["results"],
): TmdbPersonSearchResponse["results"][number] | null {
  if (results.length === 0) {
    return null;
  }

  const normalizedQuery = normalizeActorName(query);
  const exact = results.find(
    (person) => normalizeActorName(person.name) === normalizedQuery,
  );
  if (exact) {
    return exact;
  }

  return [...results].sort(
    (a, b) => (b.popularity ?? 0) - (a.popularity ?? 0),
  )[0];
}

export async function lookupPersonProfile(
  client: TmdbClient,
  name: string,
): Promise<PersonProfile | null> {
  const cachePath = personCachePath(name);
  const cached = await readCache<PersonSearchCache>(cachePath);
  if (cached) {
    return cached.profile;
  }

  const response = await client.get<TmdbPersonSearchResponse>("/search/person", {
    query: name,
    include_adult: "false",
  });

  const match = pickBestSearchMatch(name, response.results);
  const profile = match
    ? {
        id: match.id,
        name: match.name,
        profileImageUrl: match.profile_path
          ? `${TMDB_IMAGE_BASE}${match.profile_path}`
          : null,
      }
    : null;

  await writeCache(cachePath, { profile } satisfies PersonSearchCache);
  return profile;
}

export async function enrichOverlappingActorProfiles(
  actors: OverlappingActor[],
  client: TmdbClient,
): Promise<OverlappingActor[]> {
  const enriched: OverlappingActor[] = [];

  for (const actor of actors) {
    if (actor.profileImageUrl) {
      enriched.push(actor);
      continue;
    }

    const profile = await lookupPersonProfile(client, actor.name);
    enriched.push({
      ...actor,
      id: profile?.id ?? actor.id,
      profileImageUrl: profile?.profileImageUrl ?? null,
    });
  }

  return enriched;
}
