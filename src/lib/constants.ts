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
 * Opciones de los 5 postres participantes.
 * Puedes editarlas aquí o directamente desde el panel /admin.
 */
export const DEFAULT_DESSERTS: Dessert[] = [
  {
    id: "dia-1",
    dayNumber: 1,
    dayLabel: "Día 1",
    name: "Postre Doc David y Lili",
    author: "Doc David y Lili",
    active: true,
  },
  {
    id: "dia-2",
    dayNumber: 2,
    dayLabel: "Día 2",
    name: "Postre Jefe Natha y Brigith",
    author: "Jefe Natha y Brigith",
    active: true,
  },
  {
    id: "dia-3",
    dayNumber: 3,
    dayLabel: "Día 3",
    name: "Postre Doc Mirtza y Derly",
    author: "Doc Mirtza y Derly",
    active: true,
  },
  {
    id: "dia-4",
    dayNumber: 4,
    dayLabel: "Día 4",
    name: "Postre Doc Sergio y Alejandra",
    author: "Doc Sergio y Alejandra",
    active: true,
  },
  {
    id: "dia-5",
    dayNumber: 5,
    dayLabel: "Día 5",
    name: "Postre Doc Javier y Flor",
    author: "Doc Javier y Flor",
    active: true,
  },
];

export const MAX_COMMENT_LENGTH = 150;
export const DEFAULT_ADMIN_PIN = "2903";
