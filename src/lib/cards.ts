export const suits = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export type Suit = typeof suits[number];
export type Card = { id: number; suit: Suit; rank: number };
export const suitMark = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
const ranks = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const rankLabel = (rank: number) => ranks[rank];
export const cardName = (card: Card) => `${rankLabel(card.rank)} of ${card.suit}`;
export const isRed = (suit: Suit) => suit === 'hearts' || suit === 'diamonds';
export const aceHigh = (card: Card) => card.rank === 1 ? 14 : card.rank;

export function createDeck(deckNumber = 0): Card[] {
  return suits.flatMap((suit, index) => Array.from({ length: 13 }, (_, offset) => ({
    id: deckNumber * 52 + index * 13 + offset, rank: offset + 1, suit,
  })));
}

export function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export const alternating = (lower: Card, upper: Card) =>
  lower.rank + 1 === upper.rank && isRed(lower.suit) !== isRed(upper.suit);

export function readCardRecord(key: string): number {
  try {
    const value = Number(localStorage.getItem('minikhel-cards-' + key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch { return 0; }
}

export function saveCardRecord(key: string, value: number) {
  try { localStorage.setItem('minikhel-cards-' + key, String(value)); } catch {}
}
