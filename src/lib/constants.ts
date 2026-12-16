import type { CriterionDefinition, Dessert } from "./types";

export const CRITERIA: CriterionDefinition[] = [
  {
    key: "sabor",
    label: "Sabor",
    description: "Equilibrio, dulzor y qué tan delicioso está",
    weight: 0.4,
    weightLabel: "40%",
  },
  {
    key: "textura",
    label: "Textura y punto",
    description: "Cremosidad, esponjosidad o crocancia en su punto",
    weight: 0.2,
    weightLabel: "20%",
  },
  {
    key: "presentacion",
    label: "Presentación",
    description: "Decoración, emplatado y atractivo visual",
    weight: 0.15,
    weightLabel: "15%",
  },
  {
    key: "originalidad",
    label: "Originalidad / Toque navideño",
    description: "Creatividad y espíritu decembrino",
    weight: 0.15,
    weightLabel: "15%",
  },
  {
    key: "repetir",
    label: 'Factor "¡Quiero repetir!"',
    description: "Esas ganas irresistibles de pedir otra porción",
    weight: 0.1,
    weightLabel: "10%",
  },
];

export const RATING_LABELS: Record<number, string> = {
  1: "Mejorable",
  2: "Regular",
  3: "Bueno",
  4: "Muy bueno",
  5: "¡Espectacular!",
};

/**
 * Opciones iniciales para los 4 días de novenas.
 * Puedes editarlas aquí o directamente desde el panel /admin.
 */
export const DEFAULT_DESSERTS: Dessert[] = [
  {
    id: "dia-1",
    dayNumber: 1,
    dayLabel: "Día 1",
    name: "Postre Día 1 — Tres Leches Navideño",
    author: "Equipo Día 1",
    active: true,
  },
  {
    id: "dia-2",
    dayNumber: 2,
    dayLabel: "Día 2",
    name: "Postre Día 2 — Cheesecake de Frutos Rojos",
    author: "Equipo Día 2",
    active: true,
  },
  {
    id: "dia-3",
    dayNumber: 3,
    dayLabel: "Día 3",
    name: "Postre Día 3 — Tiramisú de Especias",
    author: "Equipo Día 3",
    active: true,
  },
  {
    id: "dia-4",
    dayNumber: 4,
    dayLabel: "Día 4",
    name: "Postre Día 4 — Natilla & Buñuelo Gourmet",
    author: "Equipo Día 4",
    active: true,
  },
];

export const MAX_COMMENT_LENGTH = 150;
export const DEFAULT_ADMIN_PIN = "1224";
