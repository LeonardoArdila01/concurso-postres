export type CriterionKey =
  | "sabor"
  | "textura"
  | "presentacion"
  | "originalidad"
  | "repetir";

export interface CriterionDefinition {
  key: CriterionKey;
  label: string;
  description: string;
  weight: number;
  weightLabel: string;
}

export interface Dessert {
  id: string;
  dayNumber: number;
  dayLabel: string;
  name: string;
  author: string;
  active: boolean;
}

export interface VoteInput {
  dessertId: string;
  voterRaw: string;
  sabor: number;
  textura: number;
  presentacion: number;
  originalidad: number;
  repetir: number;
  comment?: string;
}

export interface VoteRecord extends VoteInput {
  id: string;
  voterIdentifier: string;
  comment: string;
  createdAt: string;
}

export interface DessertRanking {
  dessert: Dessert;
  voteCount: number;
  weightedScore: number;
  averages: Record<CriterionKey, number>;
  tieBrokenBySabor: boolean;
  rank: number;
}

export interface AnonymousComment {
  id: string;
  dessertId: string;
  dayLabel: string;
  dessertName: string;
  comment: string;
  createdAt: string;
}
