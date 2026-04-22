import type { CardModel } from "./types";

const STORAGE_KEY = "trellodevero.cards.v1";

export function loadCards(): CardModel[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed as CardModel[];
  } catch {
    return null;
  }
}

export function saveCards(cards: CardModel[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch {
    /* espacio lleno o modo privado: ignoramos sin romper la UI */
  }
}
