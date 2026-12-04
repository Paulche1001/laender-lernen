export const CARD_FIELDS = ["country", "flag", "capital", "languages"] as const;
export type CardField = (typeof CARD_FIELDS)[number];
export type CardFieldSide = "front" | "back" | "hidden";
export type CardLayout = {
  front: CardField[];
  back: CardField[];
};

export const CARD_FIELD_LABELS: Record<CardField, string> = {
  country: "Land",
  flag: "Flagge",
  capital: "Hauptstadt",
  languages: "Sprache",
};

export const DEFAULT_CARD_LAYOUT: CardLayout = {
  front: ["country"],
  back: ["flag", "capital", "languages"],
};

export function normalizeCardLayout(value: unknown): CardLayout {
  if (typeof value === "object" && value !== null && "front" in value && "back" in value &&
      Array.isArray(value.front) && Array.isArray(value.back)) {
    const frontValues = value.front;
    const backValues = value.back;
    const front = CARD_FIELDS.filter((field) => frontValues.includes(field));
    const back = CARD_FIELDS.filter((field) => backValues.includes(field) && !front.includes(field));
    if (front.length > 0 && back.length > 0) {
      return { front, back };
    }
  }
  return { front: [...DEFAULT_CARD_LAYOUT.front], back: [...DEFAULT_CARD_LAYOUT.back] };
}

export function getCardFieldSide(layout: CardLayout, field: CardField): CardFieldSide {
  return layout.front.includes(field) ? "front" : layout.back.includes(field) ? "back" : "hidden";
}

export function moveCardField(layout: CardLayout, field: CardField, side: CardFieldSide): CardLayout | null {
  const front = CARD_FIELDS.filter((candidate) => candidate === field
    ? side === "front"
    : layout.front.includes(candidate));
  const back = CARD_FIELDS.filter((candidate) => candidate === field
    ? side === "back"
    : layout.back.includes(candidate));
  return front.length && back.length ? { front, back } : null;
}
