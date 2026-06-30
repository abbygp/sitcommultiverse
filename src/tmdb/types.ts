export interface TmdbSeasonSummary {
  season_number: number;
  episode_count: number;
  name: string;
}

export interface TmdbTvDetails {
  id: number;
  name: string;
  number_of_seasons: number;
  seasons: TmdbSeasonSummary[];
}

export interface TmdbEpisodeSummary {
  season_number: number;
  episode_number: number;
  name: string;
  overview: string;
}

export interface TmdbSeasonDetails {
  season_number: number;
  episodes: TmdbEpisodeSummary[];
}

export interface TmdbCreditPerson {
  id: number;
  name: string;
  character?: string;
  profile_path: string | null;
  order?: number;
  job?: string;
  department?: string;
  credit_id?: string;
}

export interface TmdbEpisodeCredits {
  id: number;
  cast: TmdbCreditPerson[];
  guest_stars: TmdbCreditPerson[];
  crew: TmdbCreditPerson[];
}

export type RoleType = "cast" | "guest_star" | "crew";

export interface Appearance {
  showName: string;
  showTmdbId: number;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  characterName: string;
  episodeDescription: string;
  roleType: RoleType;
}

export interface OverlappingActor {
  id: number;
  name: string;
  profileImageUrl: string | null;
  showCount: number;
  appearances: Appearance[];
}

export interface FetchStats {
  showsProcessed: number;
  episodesProcessed: number;
  apiRequests: number;
  cacheHits: number;
}

export interface OverlapResult {
  generatedAt: string;
  shows: Array<{ name: string; tmdbId: number; episodeCount: number }>;
  stats: FetchStats & {
    uniqueActors: number;
    overlappingActors: number;
  };
  overlappingActors: OverlappingActor[];
}

export interface EpisodeRecord {
  showName: string;
  showTmdbId: number;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  episodeDescription: string;
  credits: TmdbEpisodeCredits;
}
