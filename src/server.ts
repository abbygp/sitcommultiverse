import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const WEB_DIR = path.join(ROOT, "web");
const OUTPUT_FILE = path.join(ROOT, "data/output/overlapping-actors.json");
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function contentType(filePath: string): string {
  return MIME_TYPES[path.extname(filePath)] ?? "application/octet-stream";
}

async function serveStatic(urlPath: string, res: import("node:http").ServerResponse): Promise<boolean> {
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(WEB_DIR, safePath === "/" ? "index.html" : safePath);

  if (!filePath.startsWith(WEB_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return true;
  }

  try {
    const body = await readFile(filePath);
    res.writeHead(200, { "Content-Type": contentType(filePath) });
    res.end(body);
    return true;
  } catch {
    return false;
  }
}

const server = createServer(async (req, res) => {
  const url = req.url?.split("?")[0] ?? "/";

  if (url === "/api/overlapping-actors") {
    try {
      const body = await readFile(OUTPUT_FILE, "utf8");
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          error:
            "No overlap data yet. Add your TMDB API key to `.env`, then run `npm run fetch` (or `npm run fetch:test` for a quick sample).",
        }),
      );
    }
    return;
  }

  const served = await serveStatic(url, res);
  if (!served) {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`Sitcom Multiverse Tracker running at http://localhost:${PORT}`);
});
