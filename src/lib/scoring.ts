import { CRITERIA } from "./constants";
import type {
  AnonymousComment,
  CriterionKey,
  Dessert,
  DessertRanking,
  VoteRecord,
} from "./types";

export function normalizeVoterIdentifier(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

export function computeVoteWeightedScore(
  vote: Pick<VoteRecord, CriterionKey>
): number {
  return CRITERIA.reduce((acc, c) => acc + vote[c.key] * c.weight, 0);
}

export function computeRankings(
  desserts: Dessert[],
  votes: VoteRecord[]
): DessertRanking[] {
  const votesByDessert = new Map<string, VoteRecord[]>();
  for (const vote of votes) {
    const list = votesByDessert.get(vote.dessertId) ?? [];
    list.push(vote);
    votesByDessert.set(vote.dessertId, list);
  }

  const rawRankings: DessertRanking[] = desserts.map((dessert) => {
    const dessertVotes = votesByDessert.get(dessert.id) ?? [];
    const voteCount = dessertVotes.length;

    const averages: Record<CriterionKey, number> = {
      sabor: 0,
      textura: 0,
      presentacion: 0,
      originalidad: 0,
      repetir: 0,
    };

    if (voteCount > 0) {
      for (const criterion of CRITERIA) {
        const sum = dessertVotes.reduce((s, v) => s + v[criterion.key], 0);
        averages[criterion.key] = sum / voteCount;
      }
    }

    const weightedScore =
      voteCount > 0
        ? dessertVotes.reduce(
            (sum, v) => sum + computeVoteWeightedScore(v),
            0
          ) / voteCount
        : 0;

    return {
      dessert,
      voteCount,
      weightedScore,
      averages,
      tieBrokenBySabor: false,
      rank: 0,
    };
  });

  // Ordenar de mayor a menor por promedio ponderado.
  // Regla de desempate automática: si empatan en el puntaje final, gana el de mayor promedio en "Sabor".
  rawRankings.sort((a, b) => {
    const scoreA = Math.round(a.weightedScore * 10000);
    const scoreB = Math.round(b.weightedScore * 10000);
    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }
    const saborA = Math.round(a.averages.sabor * 10000);
    const saborB = Math.round(b.averages.sabor * 10000);
    if (saborB !== saborA) {
      return saborB - saborA;
    }
    if (b.voteCount !== a.voteCount) {
      return b.voteCount - a.voteCount;
    }
    return a.dessert.dayNumber - b.dessert.dayNumber;
  });

  // Marcar cuándo se aplicó desempate por Sabor
  const scoreCounts = new Map<number, number>();
  for (const item of rawRankings) {
    if (item.voteCount > 0) {
      const key = Math.round(item.weightedScore * 10000);
      scoreCounts.set(key, (scoreCounts.get(key) ?? 0) + 1);
    }
  }

  return rawRankings.map((item, idx) => {
    const key = Math.round(item.weightedScore * 10000);
    const hasScoreTie = item.voteCount > 0 && (scoreCounts.get(key) ?? 0) > 1;
    return {
      ...item,
      tieBrokenBySabor: hasScoreTie,
      rank: idx + 1,
    };
  });
}

export function extractAnonymousComments(
  desserts: Dessert[],
  votes: VoteRecord[]
): AnonymousComment[] {
  const dessertMap = new Map(desserts.map((d) => [d.id, d]));
  return votes
    .filter((v) => v.comment && v.comment.trim().length > 0)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map((v) => {
      const dessert = dessertMap.get(v.dessertId);
      return {
        id: v.id,
        dessertId: v.dessertId,
        dayLabel: dessert?.dayLabel ?? v.dessertId,
        dessertName: dessert?.name ?? v.dessertId,
        comment: v.comment.trim(),
        createdAt: v.createdAt,
      };
    });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateResultsCsv(
  rankings: DessertRanking[],
  comments: AnonymousComment[]
): string {
  const headers = [
    "Puesto",
    "Día",
    "Postre",
    "Equipo / Autor",
    "Cantidad de Votos",
    "Promedio Ponderado",
    "Sabor (40%)",
    "Textura y punto (20%)",
    "Presentación (15%)",
    "Originalidad (15%)",
    "Factor Quiero Repetir (10%)",
    "Desempate por Sabor",
  ];

  const rows = rankings.map((r) => [
    r.rank,
    r.dessert.dayLabel,
    r.dessert.name,
    r.dessert.author || "-",
    r.voteCount,
    r.weightedScore.toFixed(2),
    r.averages.sabor.toFixed(2),
    r.averages.textura.toFixed(2),
    r.averages.presentacion.toFixed(2),
    r.averages.originalidad.toFixed(2),
    r.averages.repetir.toFixed(2),
    r.tieBrokenBySabor ? "Sí" : "No",
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];

  if (comments.length > 0) {
    lines.push("");
    lines.push("COMENTARIOS Y MENCIONES ESPECIALES (ANÓNIMOS)");
    lines.push(["Día", "Postre", "Comentario"].map(escapeCsvCell).join(","));
    for (const c of comments) {
      lines.push(
        [c.dayLabel, c.dessertName, c.comment].map(escapeCsvCell).join(",")
      );
    }
  }

  // BOM UTF-8 para compatibilidad directa con Excel
  return "\uFEFF" + lines.join("\r\n");
}
