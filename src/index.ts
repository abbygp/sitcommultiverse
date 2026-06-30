import "dotenv/config";
import path from "node:path";
import { SHOWS, OUTPUT_DIR } from "./config.js";
import { fetchShowEpisodes } from "./fetch/showData.js";
import {
  buildOverlapResult,
  findOverlappingActors,
} from "./overlap/findOverlaps.js";
import { writeJsonOutput } from "./storage/cache.js";
import { TmdbClient } from "./tmdb/client.js";
import type { FetchStats } from "./tmdb/types.js";

interface CliOptions {
  maxSeasons?: number;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--max-seasons" && argv[i + 1]) {
      options.maxSeasons = Number(argv[i + 1]);
      i += 1;
    }
  }
  return options;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const apiKey = process.env.TMDB_API_KEY;
  const accessToken = process.env.TMDB_ACCESS_TOKEN;

  const client = new TmdbClient(apiKey, accessToken);

  const stats: FetchStats = {
    showsProcessed: 0,
    episodesProcessed: 0,
    apiRequests: 0,
    cacheHits: 0,
  };

  const allEpisodeRecords = [];

  console.log("Sitcom Multiverse Tracker — TMDB fetch starting");
  if (options.maxSeasons) {
    console.log(`Limiting to first ${options.maxSeasons} season(s) per show`);
  }

  for (const show of SHOWS) {
    console.log(`\n=== ${show.name} (TMDB ID ${show.tmdbId}) ===`);
    const records = await fetchShowEpisodes(client, show, stats, {
      maxSeasons: options.maxSeasons,
      onProgress: (message) => console.log(message),
    });
    allEpisodeRecords.push(...records);
    stats.showsProcessed += 1;
  }

  stats.apiRequests = client.apiRequests;

  console.log("\n=== Finding overlapping actors ===");
  const overlappingActors = findOverlappingActors(allEpisodeRecords);
  const result = buildOverlapResult(allEpisodeRecords, overlappingActors, stats);

  const outputPath = path.join(OUTPUT_DIR, "overlapping-actors.json");
  await writeJsonOutput(outputPath, result);

  console.log("\nDone.");
  console.log(`Episodes processed (new fetches): ${stats.episodesProcessed}`);
  console.log(`Cache hits: ${stats.cacheHits}`);
  console.log(`API requests: ${stats.apiRequests}`);
  console.log(`Unique actors: ${result.stats.uniqueActors}`);
  console.log(`Overlapping actors (2+ shows): ${result.stats.overlappingActors}`);
  console.log(`Output written to ${outputPath}`);

  if (overlappingActors.length > 0) {
    console.log("\nTop overlaps:");
    for (const actor of overlappingActors.slice(0, 5)) {
      const shows = [...new Set(actor.appearances.map((a) => a.showName))].join(
        ", ",
      );
      console.log(`- ${actor.name} (${actor.showCount} shows): ${shows}`);
    }
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
