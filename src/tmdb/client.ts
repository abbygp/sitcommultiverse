import {
  RATE_LIMIT_WINDOW_MS,
  REQUESTS_PER_WINDOW,
  TMDB_BASE_URL,
} from "../config.js";

export class TmdbClient {
  private readonly authHeaders: Record<string, string>;
  private readonly apiKeyQuery: string;
  private requestTimestamps: number[] = [];
  public apiRequests = 0;

  constructor(apiKey?: string, accessToken?: string) {
    if (accessToken) {
      this.authHeaders = { Authorization: `Bearer ${accessToken}` };
      this.apiKeyQuery = "";
    } else if (apiKey) {
      this.authHeaders = {};
      this.apiKeyQuery = `api_key=${encodeURIComponent(apiKey)}`;
    } else {
      throw new Error(
        "Set TMDB_API_KEY or TMDB_ACCESS_TOKEN in your .env file.",
      );
    }
  }

  async get<T>(path: string, query: Record<string, string | number> = {}): Promise<T> {
    await this.waitForRateLimit();

    const params = new URLSearchParams();
    if (this.apiKeyQuery) {
      const [key, value] = this.apiKeyQuery.split("=");
      params.set(key, value);
    }
    for (const [key, value] of Object.entries(query)) {
      params.set(key, String(value));
    }

    const url = `${TMDB_BASE_URL}${path}?${params.toString()}`;
    const response = await fetch(url, { headers: this.authHeaders });

    this.apiRequests += 1;

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `TMDB ${response.status} for ${path}: ${body.slice(0, 300)}`,
      );
    }

    return (await response.json()) as T;
  }

  private async waitForRateLimit(): Promise<void> {
    const now = Date.now();
    this.requestTimestamps = this.requestTimestamps.filter(
      (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
    );

    if (this.requestTimestamps.length >= REQUESTS_PER_WINDOW) {
      const oldest = this.requestTimestamps[0];
      const waitMs = RATE_LIMIT_WINDOW_MS - (now - oldest) + 50;
      await sleep(waitMs);
      return this.waitForRateLimit();
    }

    this.requestTimestamps.push(Date.now());
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
