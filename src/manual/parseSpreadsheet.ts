import { readFile } from "node:fs/promises";
import path from "node:path";
import * as XLSX from "xlsx";
import {
  normalizeActorName,
  resolveShowName,
  showTmdbId,
} from "./showAliases.js";
import type { OverlappingActor } from "../tmdb/types.js";

export interface ManualActorRow {
  name: string;
  rolesByShow: Map<string, string>;
}

export const DEFAULT_MANUAL_SPREADSHEET = path.join(
  "data/manual/sitcom-multiverse.xlsx",
);

export function parseSpreadsheetBuffer(buffer: Buffer): ManualActorRow[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: "",
  });

  if (rows.length === 0) {
    return [];
  }

  const headerRow = rows[0].map((cell) => String(cell ?? "").trim());
  const showColumns: Array<{ index: number; showName: string }> = [];

  for (let index = 1; index < headerRow.length; index += 1) {
    const showName = resolveShowName(headerRow[index]);
    if (showName) {
      showColumns.push({ index, showName });
    }
  }

  const actors: ManualActorRow[] = [];

  for (const row of rows.slice(1)) {
    const name = String(row[0] ?? "").trim();
    if (!name) {
      continue;
    }

    const rolesByShow = new Map<string, string>();
    for (const column of showColumns) {
      const character = String(row[column.index] ?? "").trim();
      if (character) {
        rolesByShow.set(column.showName, character);
      }
    }

    if (rolesByShow.size >= 2) {
      actors.push({ name, rolesByShow });
    }
  }

  return actors;
}

export async function loadManualSpreadsheet(
  filePath = DEFAULT_MANUAL_SPREADSHEET,
): Promise<ManualActorRow[]> {
  const buffer = await readFile(filePath);
  return parseSpreadsheetBuffer(buffer);
}

function manualActorId(name: string): number {
  let hash = 0;
  for (const char of normalizeActorName(name)) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return -Math.abs(hash || 1);
}

export function manualRowsToOverlappingActors(
  rows: ManualActorRow[],
): OverlappingActor[] {
  return rows.map((row) => {
    const appearances = [...row.rolesByShow.entries()].map(
      ([showName, characterName]) => ({
        showName,
        showTmdbId: showTmdbId(showName),
        seasonNumber: 0,
        episodeNumber: 0,
        episodeTitle: "",
        characterName,
        episodeDescription: "",
        roleType: "manual" as const,
        source: "manual" as const,
      }),
    );

    return {
      id: manualActorId(row.name),
      name: row.name,
      profileImageUrl: null,
      showCount: appearances.length,
      sources: ["manual" as const],
      appearances,
    };
  });
}

export async function loadManualOverlappingActors(
  filePath = DEFAULT_MANUAL_SPREADSHEET,
): Promise<OverlappingActor[]> {
  const rows = await loadManualSpreadsheet(filePath);
  return manualRowsToOverlappingActors(rows);
}
