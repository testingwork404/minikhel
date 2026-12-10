import { neighbors, opponent, type Edge, type Point, type Side, type Spot } from './board-graph';

export type BeadMove = { from: number; to: number; capture?: number };
export type BeadGame = { pieces: Spot[]; turn: Side; chain: number | null; winner: Side | null };

export const beadPoints: Point[] = [
  [0,-2],[2,-2],[4,-2],[1,-1],[2,-1],[3,-1],
  ...Array.from({length: 25}, (_, index) => [index % 5, Math.floor(index / 5)] as const),
  [1,5],[2,5],[3,5],[0,6],[2,6],[4,6],
];

const upper: Edge[] = [[0,1],[1,2],[3,4],[4,5],[0,3],[2,5],[1,4],[3,8],[4,8],[5,8]];
export const beadEdges: Edge[] = [...upper, ...upper.map(([a,b]): Edge => [
  mirror(a), mirror(b),
])];
function mirror(index: number) {
  const [x,y] = beadPoints[index];
  return beadPoints.findIndex(([px,py]) => x === px && py === 4 - y);
}
for (let row = 0; row < 5; row++) {
  for (let col = 0; col < 5; col++) {
    const i = 6 + row * 5 + col;
    if (col < 4) beadEdges.push([i, i + 1]);
    if (row === 4) continue;
    beadEdges.push([i, i + 5]);
    if ((row + col) % 2 === 0) {
      if (col > 0) beadEdges.push([i, i + 4]);
      if (col < 4) beadEdges.push([i, i + 6]);
    }
  }
}

const adjacent = neighbors(beadPoints, beadEdges);

export function newBeadGame(): BeadGame {
  return { pieces: beadPoints.map(([,y]) => y > 2 ? 1 : y < 2 ? 2 : 0), turn: 1, chain: null, winner: null };
}

function jumps(pieces: Spot[], from: number, side: Side): BeadMove[] {
  const [x,y] = beadPoints[from];
  return adjacent[from].flatMap(capture => {
    if (pieces[capture] !== opponent(side)) return [];
    const [cx,cy] = beadPoints[capture];
    const to = adjacent[capture].find(index => !pieces[index] &&
      beadPoints[index][0] === 2 * cx - x && beadPoints[index][1] === 2 * cy - y);
    return to === undefined ? [] : [{ from, to, capture }];
  });
}

export function beadMoves(game: BeadGame): BeadMove[] {
  if (game.winner) return [];
  if (game.chain !== null) return jumps(game.pieces, game.chain, game.turn);
  const own = game.pieces.flatMap((side, index) => side === game.turn ? [index] : []);
  const captures = own.flatMap(from => jumps(game.pieces, from, game.turn));
  if (captures.length) return captures;
  return own.flatMap(from => adjacent[from].filter(to => !game.pieces[to]).map(to => ({ from, to })));
}

export function playBeadMove(game: BeadGame, move: BeadMove): BeadGame {
  const pieces = [...game.pieces];
  pieces[move.from] = 0;
  pieces[move.to] = game.turn;
  if (move.capture !== undefined) {
    pieces[move.capture] = 0;
    if (jumps(pieces, move.to, game.turn).length) return { ...game, pieces, chain: move.to };
  }
  const next: BeadGame = { pieces, turn: opponent(game.turn), chain: null, winner: null };
  return beadMoves(next).length ? next : { ...next, winner: game.turn };
}

export function chooseBeadMove(game: BeadGame, moves: BeadMove[]) {
  return moves.map(move => {
    const next = playBeadMove(game, move);
    const threatened = next.chain === null && beadMoves(next).some(reply => reply.capture === move.to);
    return { move, value: (next.winner ? 100 : 0) + (next.chain !== null ? 4 : 0)
      - (threatened ? 3 : 0) + Math.random() };
  }).sort((a,b) => b.value - a.value)[0]?.move;
}
