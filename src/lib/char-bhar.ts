import { neighbors, opponent, type Edge, type Point, type Side, type Spot } from './board-graph';

export const alignPoints: Point[] = Array.from({ length: 9 }, (_, index) => [index % 3, Math.floor(index / 3)]);
type WinningLine = readonly [number, number, number];
const lines: readonly WinningLine[] = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

export const alignEdges: Edge[] = lines.flatMap(([a,b,c]) => [[a,b],[b,c]] as const);
const adjacent = neighbors(alignPoints, alignEdges);

export type AlignMove = { from?: number; to: number };
export type AlignDifficulty = 'Easy' | 'Smart';
export type AlignGame = {
  pieces: Spot[];
  turn: Side;
  placed: number;
  winningLine: WinningLine | null;
  result: Side | 'draw' | null;
  positions: string[];
};

export function newAlignGame(): AlignGame {
  return { pieces: Array<Spot>(9).fill(0), turn: 1, placed: 0, winningLine: null, result: null, positions: [] };
}

export function alignMoves(game: AlignGame): AlignMove[] {
  if (game.result) return [];
  if (game.placed < 8) return game.pieces.flatMap((piece, to) => piece ? [] : [{ to }]);
  return game.pieces.flatMap((piece, from) => piece !== game.turn ? [] :
    adjacent[from].filter(to => game.pieces[to] === 0).map(to => ({ from, to })));
}

export function playAlignMove(game: AlignGame, move: AlignMove): AlignGame {
  const pieces = [...game.pieces];
  const placing = move.from === undefined;
  if (move.from !== undefined) pieces[move.from] = 0;
  pieces[move.to] = game.turn;
  const winningLine = placing ? null : lines.find(line => line.includes(move.to) &&
    line.every(index => pieces[index] === game.turn)) ?? null;
  const next: AlignGame = {
    pieces, turn: opponent(game.turn), placed: game.placed + Number(placing),
    winningLine, result: winningLine ? game.turn : null, positions: game.positions,
  };
  if (next.placed < 8 || winningLine) return next;
  if (!alignMoves(next).length) next.turn = game.turn;

  // Include the side to move because the player without a legal move passes.
  const key = next.turn + ':' + pieces.join('');
  next.positions = [...next.positions, key];
  if (next.positions.filter(position => position === key).length >= 3) next.result = 'draw';
  return next;
}

function estimate({ pieces }: AlignGame) {
  const linePotential = lines.reduce((score, line) => {
    const values = line.map(index => pieces[index]);
    if (values.includes(1) && values.includes(2)) return score;
    const occupied = values.filter(Boolean).length;
    return score + occupied * (values.includes(2) ? 1 : -1);
  }, 0);
  return linePotential + (pieces[4] === 2 ? 2 : pieces[4] === 1 ? -2 : 0);
}

function evaluate(game: AlignGame, depth: number, alpha: number, beta: number): number {
  if (game.result === 'draw') return 0;
  if (game.result) return game.result === 2 ? 100 + depth : -100 - depth;
  if (!depth) return estimate(game);
  const maximizing = game.turn === 2;
  let best = maximizing ? -Infinity : Infinity;
  for (const move of alignMoves(game)) {
    const score = evaluate(playAlignMove(game, move), depth - 1, alpha, beta);
    best = maximizing ? Math.max(best, score) : Math.min(best, score);
    if (maximizing) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseAlignMove(game: AlignGame, difficulty: AlignDifficulty) {
  const moves = alignMoves(game);
  if (difficulty === 'Easy') return moves[Math.floor(Math.random() * moves.length)];
  const maximizing = game.turn === 2;
  let best: AlignMove | undefined;
  let value = maximizing ? -Infinity : Infinity;
  for (const move of moves) {
    const score = evaluate(playAlignMove(game, move), 5, -Infinity, Infinity);
    if (!best || (maximizing ? score > value : score < value)) {
      best = move;
      value = score;
    }
  }
  return best;
}
