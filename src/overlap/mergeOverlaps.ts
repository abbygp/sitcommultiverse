import { normalizeActorName, showTmdbId } from "../manual/showAliases.js";
import type { Appearance, OverlappingActor } from "../tmdb/types.js";

function pickBestTmdbAppearance(
  appearances: Appearance[],
): Appearance | undefined {
  if (appearances.length === 0) {
    return undefined;
  }

  const ranked = [...appearances].sort((a, b) => {
    const aNamed =
      a.characterName.trim() &&
      a.characterName !== "Uncredited Extra" &&
      a.roleType !== "crew";
    const bNamed =
      b.characterName.trim() &&
      b.characterName !== "Uncredited Extra" &&
      b.roleType !== "crew";

    if (aNamed !== bNamed) {
      return aNamed ? -1 : 1;
    }

    if (a.roleType === "cast" && b.roleType !== "cast") {
      return -1;
    }
    if (b.roleType === "cast" && a.roleType !== "cast") {
      return 1;
    }

    return 0;
  });

  return ranked[0];
}

function buildShowAppearance(
  showName: string,
  manual?: Appearance,
  tmdb?: Appearance,
): Appearance {
  const characterName =
    manual?.characterName?.trim() ||
    tmdb?.characterName?.trim() ||
    "Unknown role";

  return {
    showName,
    showTmdbId:
      manual?.showTmdbId || tmdb?.showTmdbId || showTmdbId(showName),
    seasonNumber: tmdb?.seasonNumber ?? 0,
    episodeNumber: tmdb?.episodeNumber ?? 0,
    episodeTitle: tmdb?.episodeTitle ?? "",
    characterName,
    episodeDescription: tmdb?.episodeDescription ?? "",
    roleType: tmdb?.roleType ?? manual?.roleType ?? "manual",
    source: manual && tmdb ? "tmdb" : manual ? "manual" : "tmdb",
  };
}

export function collapseActorByShow(actor: OverlappingActor): OverlappingActor {
  const manualByShow = new Map<string, Appearance>();
  const tmdbByShow = new Map<string, Appearance[]>();

  for (const appearance of actor.appearances) {
    if (appearance.source === "manual" || appearance.seasonNumber === 0) {
      manualByShow.set(appearance.showName, appearance);
      continue;
    }

    const existing = tmdbByShow.get(appearance.showName) ?? [];
    existing.push(appearance);
    tmdbByShow.set(appearance.showName, existing);
  }

  const showNames = new Set([
    ...manualByShow.keys(),
    ...tmdbByShow.keys(),
  ]);

  const appearances = [...showNames]
    .map((showName) =>
      buildShowAppearance(
        showName,
        manualByShow.get(showName),
        pickBestTmdbAppearance(tmdbByShow.get(showName) ?? []),
      ),
    )
    .sort((a, b) => a.showName.localeCompare(b.showName));

  return {
    ...actor,
    showCount: appearances.length,
    appearances,
  };
}

function mergeActorPair(
  manual: OverlappingActor,
  tmdb: OverlappingActor,
): OverlappingActor {
  const manualByShow = new Map(
    manual.appearances.map((appearance) => [appearance.showName, appearance]),
  );
  const tmdbByShow = new Map<string, Appearance[]>();

  for (const appearance of tmdb.appearances) {
    const existing = tmdbByShow.get(appearance.showName) ?? [];
    existing.push(appearance);
    tmdbByShow.set(appearance.showName, existing);
  }

  const showNames = new Set([
    ...manualByShow.keys(),
    ...tmdbByShow.keys(),
  ]);

  const appearances = [...showNames]
    .map((showName) =>
      buildShowAppearance(
        showName,
        manualByShow.get(showName),
        pickBestTmdbAppearance(tmdbByShow.get(showName) ?? []),
      ),
    )
    .sort((a, b) => a.showName.localeCompare(b.showName));

  return {
    id: tmdb.id,
    name: tmdb.name,
    profileImageUrl: tmdb.profileImageUrl ?? manual.profileImageUrl,
    showCount: appearances.length,
    sources: ["tmdb"],
    appearances,
  };
}

export function mergeOverlappingActors(
  tmdbActors: OverlappingActor[],
  manualActors: OverlappingActor[],
): OverlappingActor[] {
  const tmdbByName = new Map(
    tmdbActors.map((actor) => [normalizeActorName(actor.name), actor]),
  );
  const manualByName = new Map(
    manualActors.map((actor) => [normalizeActorName(actor.name), actor]),
  );

  const merged: OverlappingActor[] = [];
  const handled = new Set<string>();

  for (const [nameKey, tmdbActor] of tmdbByName) {
    const manualActor = manualByName.get(nameKey);
    if (manualActor) {
      merged.push(mergeActorPair(manualActor, collapseActorByShow(tmdbActor)));
    } else {
      merged.push(collapseActorByShow(tmdbActor));
    }
    handled.add(nameKey);
  }

  for (const [nameKey, manualActor] of manualByName) {
    if (!handled.has(nameKey)) {
      merged.push(manualActor);
    }
  }

  return merged.sort((a, b) => {
    if (b.showCount !== a.showCount) {
      return b.showCount - a.showCount;
    }
    return a.name.localeCompare(b.name);
  });
}
