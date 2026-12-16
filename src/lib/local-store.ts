import { promises as fs } from "fs";
import path from "path";
import { DEFAULT_DESSERTS } from "./constants";
import type { Dessert, VoteRecord } from "./types";

interface LocalDb {
  desserts: Dessert[];
  votes: VoteRecord[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "local-db.json");

async function ensureDbFile(): Promise<LocalDb> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      desserts:
        Array.isArray(parsed.desserts) && parsed.desserts.length > 0
          ? parsed.desserts
          : DEFAULT_DESSERTS,
      votes: Array.isArray(parsed.votes) ? parsed.votes : [],
    };
  } catch {
    const initial: LocalDb = {
      desserts: DEFAULT_DESSERTS,
      votes: [],
    };
    await fs.mkdir(DB_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
}

async function writeDb(db: LocalDb): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export async function getLocalDesserts(): Promise<Dessert[]> {
  const db = await ensureDbFile();
  return [...db.desserts].sort((a, b) => a.dayNumber - b.dayNumber);
}

export async function updateLocalDessert(
  id: string,
  updates: Partial<Pick<Dessert, "name" | "author" | "active" | "dayLabel">>
): Promise<Dessert | null> {
  const db = await ensureDbFile();
  const idx = db.desserts.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  db.desserts[idx] = { ...db.desserts[idx], ...updates };
  await writeDb(db);
  return db.desserts[idx];
}

export async function getLocalVotes(): Promise<VoteRecord[]> {
  const db = await ensureDbFile();
  return db.votes;
}

export async function addLocalVote(
  vote: Omit<VoteRecord, "id" | "createdAt">
): Promise<{ vote?: VoteRecord; duplicate?: boolean }> {
  const db = await ensureDbFile();
  const exists = db.votes.some(
    (v) =>
      v.dessertId === vote.dessertId &&
      v.voterIdentifier === vote.voterIdentifier
  );
  if (exists) {
    return { duplicate: true };
  }

  const record: VoteRecord = {
    ...vote,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  db.votes.push(record);
  await writeDb(db);
  return { vote: record };
}
