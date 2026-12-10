import { neighbors, opponent, type Edge, type Point, type Side, type Spot } from './board-graph';

export const morrisPoints: Point[] = [0,1,2].flatMap(inset => {
  const far = 6 - inset;
  return [[inset,inset],[3,inset],[far,inset],[far,3],[far,far],[3,far],[inset,far],[inset,3]] as const;
});
const mills = [
  ...[0,8,16].flatMap(base => [0,2,4,6].map(i => [base + i, base + i + 1, base + (i + 2) % 8])),
  ...[1,3,5,7].map(i => [i, i + 8, i + 16]),
];
export const morrisEdges: Edge[] = mills.flatMap(([a,b,c]) => [[a,b],[b,c]] as const);
const adjacent = neighbors(morrisPoints, morrisEdges);

export type MorrisGame = {
  pieces: Spot[];
  reserve: [number, number];
  turn: Side;
  removing: boolean;
  flying: boolean;
  result: Side | 'draw' | null;
  positions: string[];
  quietTurns: number;
};
export type MorrisMove = { kind: 'place' | 'move' | 'remove'; from?: number; to: number };

export function newMorrisGame(flying: boolean): MorrisGame {
  return { pieces: Array(24).fill(0), reserve: [9,9], turn: 1, removing: false, flying, result: null, positions: [], quietTurns: 0 };
}

export function morrisPhase(game: MorrisGame) {
  if (game.reserve[game.turn - 1]) return 'Placing';
  const own = game.pieces.filter(side => side === game.turn).length;
  return game.flying && own === 3 ? 'Flying' : 'Moving';
}

const formsMill = (pieces: Spot[], point: number, side: Side) =>
  mills.some(line => line.includes(point) && line.every(index => pieces[index] === side));

export function morrisMoves(game: MorrisGame): MorrisMove[] {
  if (game.result) return [];
  if (game.removing) {
    const enemy = opponent(game.turn);
    const targets = game.pieces.flatMap((side, index) => side === enemy ? [index] : []);
    const exposed = targets.filter(index => !formsMill(game.pieces, index, enemy));
    return (exposed.length ? exposed : targets).map(to => ({ kind: 'remove', to }));
  }
  const empty = game.pieces.flatMap((side, index) => side === 0 ? [index] : []);
  const phase = morrisPhase(game);
  if (phase === 'Placing') return empty.map(to => ({ kind: 'place', to }));
  return game.pieces.flatMap((side, from) => {
    if (side !== game.turn) return [];
    const destinations = phase === 'Flying' ? empty : adjacent[from].filter(to => !game.pieces[to]);
    return destinations.map(to => ({ kind: 'move', from, to }));
  });
}

export function playMorrisMove(game: MorrisGame, move: MorrisMove): MorrisGame {
  const pieces = [...game.pieces];
  const reserve: MorrisGame['reserve'] = [...game.reserve];
  const enemy = opponent(game.turn);
  const placing = move.kind === 'place';
  if (placing) reserve[game.turn - 1]--;
  if (move.from !== undefined) pieces[move.from] = 0;
  pieces[move.to] = move.kind === 'remove' ? 0 : game.turn;
  if (move.kind !== 'remove' && pieces.includes(enemy) && formsMill(pieces, move.to, game.turn)) {
    return { ...game, pieces, reserve, removing: true };
  }
  const quietTurns = move.kind === 'move' ? game.quietTurns + 1 : 0;
  const next: MorrisGame = { ...game, pieces, reserve, turn: enemy, removing: false, quietTurns };
  if (reserve[enemy - 1] === 0 && (pieces.filter(side => side === enemy).length < 3 || !morrisMoves(next).length)) {
    return { ...next, result: game.turn };
  }
  if (reserve.some(Boolean)) return next;
  const key = enemy + ':' + pieces.join('');
  const positions = quietTurns ? [...game.positions, key] : [key];
  const draw = quietTurns >= 100 || positions.filter(value => value === key).length >= 3;
  return { ...next, positions, result: draw ? 'draw' : null };
}

export function chooseMorrisMove(game: MorrisGame, moves: MorrisMove[]) {
  const enemy = opponent(game.turn);
  return moves.map(move => {
    const next = playMorrisMove(game, move);
    const threatensMill = next.turn === enemy && morrisMoves(next).some(reply => playMorrisMove(next, reply).removing);
    const potential = mills.filter(line => line.includes(move.to) &&
      line.filter(index => next.pieces[index] === game.turn).length === 2 &&
      line.every(index => next.pieces[index] !== enemy)).length;
    return { move, value: (next.result === game.turn ? 100 : 0) + (next.removing ? 10 : 0)
      + potential * 2 - (threatensMill ? 5 : 0) + Math.random() };
  }).sort((a,b) => b.value - a.value)[0]?.move;
}
