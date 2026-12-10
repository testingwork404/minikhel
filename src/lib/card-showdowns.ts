import { aceHigh, type Card } from './cards';

export function legalCallBreakCards(hand: Card[], trick: Card[]) {
  if (!trick.length) return hand;
  const lead = trick[0].suit;
  const matching = hand.filter(card => card.suit === lead);
  const trumps = hand.filter(card => card.suit === 'spades');
  const choices = matching.length ? matching : trumps.length ? trumps : hand;
  const winner = trick[trickWinner(trick)];
  const beating = choices.filter(card => beats(card, winner));
  return beating.length ? beating : choices;
}

function beats(card: Card, incumbent: Card) {
  return card.suit === incumbent.suit ? aceHigh(card) > aceHigh(incumbent) : card.suit === 'spades';
}

export function trickWinner(trick: Card[]) {
  return trick.reduce((winner, card, index) => beats(card, trick[winner]) ? index : winner, 0);
}

export const handCategories = ['High Card', 'Pair', 'Color', 'Sequence', 'Pure Sequence', 'Trail / Set'];

export function teenPattiRank(hand: Card[]) {
  const values = hand.map(aceHigh).sort((a, b) => b - a);
  const [high, middle, low] = values;
  const color = hand.every(card => card.suit === hand[0].suit);
  const sequence = high === 14 && middle === 3 && low === 2 ? 13.5
    : high === middle + 1 && middle === low + 1 ? high : 0;
  if (high === low) return [5, high];
  if (sequence) return [color ? 4 : 3, sequence];
  if (color) return [2, ...values];
  if (high === middle || middle === low) return [1, middle, high === middle ? low : high];
  return [0, ...values];
}

export function compareHands(left: number[], right: number[]) {
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return 0;
}
