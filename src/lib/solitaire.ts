import { alternating, createDeck, shuffle, type Card, type Suit } from './cards';

export type Variant = 'klondike' | 'spider' | 'freecell';
export type Mode = 1 | 2 | 3;
type TableauCard = Card & { up: boolean };
export type Source =
  | { pile: 'tableau'; column: number; index: number }
  | { pile: 'waste' }
  | { pile: 'cell'; index: number }
  | { pile: 'foundation'; suit: Suit };
export type Destination = Exclude<Source, { pile: 'waste' } | { pile: 'tableau' }> | { pile: 'tableau'; column: number };
export type Board = {
  columns: TableauCard[][];
  stock: Card[];
  waste: Card[];
  foundations: Record<Suit, Card[]>;
  cells: (Card | null)[];
  moves: number;
  runs: number;
};

export function newSolitaire(variant: Variant, mode: Mode): Board {
  const deck = variant === 'spider'
    ? [0, 1].flatMap(copy => createDeck(copy)).map(card => ({
      ...card, suit: mode === 1 || card.suit === 'spades' || card.suit === 'clubs' ? 'spades' as const : 'hearts' as const,
    }))
    : createDeck();
  const stock = shuffle(deck);
  const count = { klondike: 7, spider: 10, freecell: 8 }[variant];
  const columns: TableauCard[][] = Array.from({ length: count }, () => []);
  if (variant === 'freecell') {
    stock.forEach((card, index) => columns[index % count].push({ ...card, up: true }));
    stock.length = 0;
  } else {
    columns.forEach((column, index) => {
      const size = variant === 'klondike' ? index + 1 : index < 4 ? 6 : 5;
      column.push(...stock.splice(0, size).map((card, row) => ({ ...card, up: row === size - 1 })));
    });
  }
  return { columns, stock, waste: [], foundations: { spades: [], hearts: [], diamonds: [], clubs: [] },
    cells: [null, null, null, null], moves: 0, runs: 0 };
}

const sameSuitRun = (lower: Card, upper: Card) => lower.suit === upper.suit && lower.rank + 1 === upper.rank;
const reveal = (column: TableauCard[]) => {
  const top = column.at(-1);
  if (top) top.up = true;
};
const nextMove = (board: Board): Board => ({ ...structuredClone(board), moves: board.moves + 1 });

export function movable(board: Board, source: Source, variant: Variant): Card[] {
  if (source.pile === 'tableau') {
    const run = board.columns[source.column].slice(source.index);
    const follows = variant === 'spider' ? sameSuitRun : alternating;
    return run.every((card, index) => card.up && (!index || follows(card, run[index - 1]))) ? run : [];
  }
  const card = source.pile === 'waste' ? board.waste.at(-1)
    : source.pile === 'cell' ? board.cells[source.index] : board.foundations[source.suit].at(-1);
  return card ? [card] : [];
}

export function moveCards(board: Board, variant: Variant, from: Source, to: Destination): Board | null {
  const run = movable(board, from, variant);
  const first = run[0];
  if (!first || (from.pile === 'tableau' && to.pile === 'tableau' && from.column === to.column)) return null;
  if (to.pile === 'tableau') {
    const top = board.columns[to.column].at(-1);
    if (top && (variant === 'spider' ? top.rank !== first.rank + 1 : !alternating(first, top))) return null;
    if (!top && variant === 'klondike' && first.rank !== 13) return null;
    if (variant === 'freecell') {
      const cells = board.cells.filter(cell => !cell).length;
      const columns = board.columns.filter((column, index) => !column.length && index !== to.column).length;
      if (run.length > (cells + 1) * 2 ** columns) return null;
    }
  } else if (to.pile === 'cell') {
    if (variant !== 'freecell' || run.length !== 1 || board.cells[to.index]) return null;
  } else if (variant === 'spider' || from.pile === 'foundation' || run.length !== 1 ||
    first.suit !== to.suit || first.rank !== board.foundations[to.suit].length + 1) return null;

  const next = nextMove(board);
  if (from.pile === 'tableau') {
    next.columns[from.column].splice(from.index);
    reveal(next.columns[from.column]);
  } else if (from.pile === 'cell') next.cells[from.index] = null;
  else if (from.pile === 'waste') next.waste.pop();
  else next.foundations[from.suit].pop();

  if (to.pile === 'tableau') next.columns[to.column].push(...run.map(card => ({ ...card, up: true })));
  else if (to.pile === 'cell') next.cells[to.index] = first;
  else next.foundations[to.suit].push(first);
  if (variant === 'spider') clearRuns(next);
  return next;
}

function clearRuns(board: Board) {
  for (const column of board.columns) {
    while (column.length >= 13) {
      const run = column.slice(-13);
      if (!run.every((card, index) => card.up && card.rank === 13 - index && card.suit === run[0].suit)) break;
      column.splice(-13);
      board.runs++;
      reveal(column);
    }
  }
}

export function dealStock(board: Board, variant: Variant, mode: Mode): Board | null {
  if (variant === 'spider') {
    if (!board.stock.length || board.columns.some(column => !column.length)) return null;
    const next = nextMove(board);
    next.columns.forEach(column => column.push({ ...next.stock.pop()!, up: true }));
    clearRuns(next);
    return next;
  }
  if (!board.stock.length && !board.waste.length) return null;
  const next = nextMove(board);
  if (next.stock.length) next.waste.push(...next.stock.splice(0, mode));
  else next.stock = next.waste.splice(0);
  return next;
}
