import { DEFAULT_ADMIN_PIN } from "./constants";
import {
  addLocalVote,
  getLocalDesserts,
  getLocalVotes,
  updateLocalDessert,
} from "./local-store";
import { ensureNeonSchema, getNeonSql, isNeonConfigured } from "./neon";
import { normalizeVoterIdentifier } from "./scoring";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import type { Dessert, VoteInput, VoteRecord } from "./types";

export type StorageMode = "neon" | "supabase" | "local";

interface DbDessertRow {
  id: string;
  day_number: number;
  day_label: string;
  name: string;
  author: string | null;
  active: boolean;
}

interface DbVoteRow {
  id: string;
  dessert_id: string;
  voter_raw: string;
  voter_identifier: string;
  sabor: number;
  textura: number;
  presentacion: number;
  originalidad: number;
  repetir: number;
  comment: string | null;
  created_at: string;
}

function mapDessert(row: DbDessertRow): Dessert {
  return {
    id: row.id,
    dayNumber: Number(row.day_number),
    dayLabel: row.day_label,
    name: row.name,
    author: row.author ?? "",
    active: Boolean(row.active),
  };
}

export function mapVoteRow(row: DbVoteRow): VoteRecord {
  return {
    id: row.id,
    dessertId: row.dessert_id,
    voterRaw: row.voter_raw,
    voterIdentifier: row.voter_identifier,
    sabor: Number(row.sabor),
    textura: Number(row.textura),
    presentacion: Number(row.presentacion),
    originalidad: Number(row.originalidad),
    repetir: Number(row.repetir),
    comment: row.comment ?? "",
    createdAt:
      typeof row.created_at === "string"
        ? row.created_at
        : new Date(row.created_at).toISOString(),
  };
}

export function verifyAdminPin(pin: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PIN?.trim() || DEFAULT_ADMIN_PIN;
  return Boolean(pin && pin.trim() === expected);
}

export async function fetchDesserts(): Promise<{
  desserts: Dessert[];
  mode: StorageMode;
}> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getNeonSql()!;
    const rows = (await sql`
      SELECT id, day_number, day_label, name, author, active
      FROM desserts
      ORDER BY day_number ASC
    `) as DbDessertRow[];
    return { desserts: rows.map(mapDessert), mode: "neon" };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("desserts")
      .select("id, day_number, day_label, name, author, active")
      .order("day_number", { ascending: true });

    if (error) {
      throw new Error(`Error al cargar postres: ${error.message}`);
    }

    return {
      desserts: (data as DbDessertRow[]).map(mapDessert),
      mode: "supabase",
    };
  }

  return { desserts: await getLocalDesserts(), mode: "local" };
}

export async function updateDessert(
  id: string,
  updates: Partial<Pick<Dessert, "name" | "author" | "active" | "dayLabel">>
): Promise<Dessert | null> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getNeonSql()!;
    const existingRows = (await sql`
      SELECT id, day_number, day_label, name, author, active
      FROM desserts
      WHERE id = ${id}
      LIMIT 1
    `) as DbDessertRow[];

    if (existingRows.length === 0) return null;
    const current = existingRows[0];

    const nextName = updates.name ?? current.name;
    const nextAuthor = updates.author ?? current.author ?? "";
    const nextActive = updates.active ?? current.active;
    const nextDayLabel = updates.dayLabel ?? current.day_label;

    const updatedRows = (await sql`
      UPDATE desserts
      SET name = ${nextName},
          author = ${nextAuthor},
          active = ${nextActive},
          day_label = ${nextDayLabel}
      WHERE id = ${id}
      RETURNING id, day_number, day_label, name, author, active
    `) as DbDessertRow[];

    return updatedRows[0] ? mapDessert(updatedRows[0]) : null;
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const payload: Record<string, unknown> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.author !== undefined) payload.author = updates.author;
    if (updates.active !== undefined) payload.active = updates.active;
    if (updates.dayLabel !== undefined) payload.day_label = updates.dayLabel;

    const { data, error } = await supabase
      .from("desserts")
      .update(payload)
      .eq("id", id)
      .select("id, day_number, day_label, name, author, active")
      .single();

    if (error) {
      throw new Error(`Error al actualizar postre: ${error.message}`);
    }

    return data ? mapDessert(data as DbDessertRow) : null;
  }

  return updateLocalDessert(id, updates);
}

export async function fetchVotes(): Promise<{
  votes: VoteRecord[];
  mode: StorageMode;
}> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getNeonSql()!;
    const rows = (await sql`
      SELECT id, dessert_id, voter_raw, voter_identifier, sabor, textura, presentacion, originalidad, repetir, comment, created_at
      FROM votes
      ORDER BY created_at DESC
    `) as DbVoteRow[];
    return { votes: rows.map(mapVoteRow), mode: "neon" };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("votes")
      .select(
        "id, dessert_id, voter_raw, voter_identifier, sabor, textura, presentacion, originalidad, repetir, comment, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Error al cargar votos: ${error.message}`);
    }

    return {
      votes: (data as DbVoteRow[]).map(mapVoteRow),
      mode: "supabase",
    };
  }

  return { votes: await getLocalVotes(), mode: "local" };
}

export async function submitVote(
  input: VoteInput
): Promise<{ vote?: VoteRecord; duplicate?: boolean; mode: StorageMode }> {
  const voterIdentifier = normalizeVoterIdentifier(input.voterRaw);
  const cleanComment = (input.comment ?? "").trim().slice(0, 150);

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getNeonSql()!;
    try {
      const rows = (await sql`
        INSERT INTO votes (
          dessert_id, voter_raw, voter_identifier,
          sabor, textura, presentacion, originalidad, repetir, comment
        )
        VALUES (
          ${input.dessertId},
          ${input.voterRaw.trim()},
          ${voterIdentifier},
          ${input.sabor},
          ${input.textura},
          ${input.presentacion},
          ${input.originalidad},
          ${input.repetir},
          ${cleanComment}
        )
        RETURNING id, dessert_id, voter_raw, voter_identifier, sabor, textura, presentacion, originalidad, repetir, comment, created_at
      `) as DbVoteRow[];

      return { vote: mapVoteRow(rows[0]), mode: "neon" };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr?.code === "23505") {
        return { duplicate: true, mode: "neon" };
      }
      throw err;
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient()!;
    const { data, error } = await supabase
      .from("votes")
      .insert({
        dessert_id: input.dessertId,
        voter_raw: input.voterRaw.trim(),
        voter_identifier: voterIdentifier,
        sabor: input.sabor,
        textura: input.textura,
        presentacion: input.presentacion,
        originalidad: input.originalidad,
        repetir: input.repetir,
        comment: cleanComment,
      })
      .select(
        "id, dessert_id, voter_raw, voter_identifier, sabor, textura, presentacion, originalidad, repetir, comment, created_at"
      )
      .single();

    if (error) {
      if (error.code === "23505") {
        return { duplicate: true, mode: "supabase" };
      }
      throw new Error(`Error al guardar voto: ${error.message}`);
    }

    return { vote: mapVoteRow(data as DbVoteRow), mode: "supabase" };
  }

  const res = await addLocalVote({
    dessertId: input.dessertId,
    voterRaw: input.voterRaw.trim(),
    voterIdentifier,
    sabor: input.sabor,
    textura: input.textura,
    presentacion: input.presentacion,
    originalidad: input.originalidad,
    repetir: input.repetir,
    comment: cleanComment,
  });
  return { ...res, mode: "local" };
}
