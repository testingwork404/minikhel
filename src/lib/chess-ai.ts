import type { Chess, Move, PieceSymbol } from 'chess.js';

export const difficulties = ['Beginner', 'Medium', 'Hard'] as const;
export type Difficulty = typeof difficulties[number];

const material: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const mate = 100_000;

function movePriority(move: Move) {
  return (move.captured ? 10 * material[move.captured] - material[move.piece] : 0)
    + (move.promotion ? material[move.promotion] : 0);
}

function evaluate(game: Chess) {
  let value = 0;
  for (const [row, rank] of game.board().entries()) {
    for (const [file, piece] of rank.entries()) {
      if (!piece) continue;
      const centrality = 7 - Math.abs(3.5 - file) - Math.abs(3.5 - row);
      const advance = piece.color === 'w' ? 6 - row : row - 1;
      const position = piece.type === 'p' ? advance * 7 + centrality * 3
        : piece.type === 'n' || piece.type === 'b' ? centrality * 8 : 0;
      value += (piece.color === game.turn() ? 1 : -1) * (material[piece.type] + position);
    }
  }
  return value;
}

function search(game: Chess, depth: number, ply: number, alpha: number, beta: number, deadline: number): number | null {
  if (performance.now() >= deadline) return null;
  if (game.isCheckmate()) return -mate + ply;
  if (game.isDraw()) return 0;
  if (depth === 0) return evaluate(game);

  const moves = game.moves({ verbose: true }).sort((a, b) => movePriority(b) - movePriority(a));
  let best = -Infinity;
  for (const move of moves) {
    const score = afterMove(game, move, depth - 1, ply + 1, alpha, beta, deadline);
    if (score === null) return null;
    best = Math.max(best, score);
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}

function afterMove(game: Chess, move: Move, depth: number, ply: number, alpha: number, beta: number, deadline: number) {
  game.move(move);
  try {
    const score = search(game, depth, ply, -beta, -alpha, deadline);
    return score === null ? null : -score;
  } finally {
    game.undo();
  }
}

export function chooseComputerMove(game: Chess, difficulty: Difficulty): Move | undefined {
  const moves = game.moves({ verbose: true });
  if (difficulty === 'Beginner') {
    // Material preferences with enough variation to leave tactical opportunities.
    const choices = moves.map(move => ({
      move,
      score: Math.random() * 500 + (move.captured ? material[move.captured] : 0)
        + (move.promotion ? material[move.promotion] : 0),
    }));
    return choices.sort((a, b) => b.score - a.score)[0]?.move;
  }

  const maxDepth = difficulty === 'Hard' ? 3 : 2;
  const deadline = performance.now() + (difficulty === 'Hard' ? 220 : 110);
  moves.sort((a, b) => movePriority(b) - movePriority(a));
  let best = moves[0];
  // Keep the last fully searched move when the time budget runs out.
  for (let depth = 1; depth <= maxDepth; depth++) {
    let bestScore = -Infinity;
    let candidate = best;
    for (const move of moves) {
      const score = afterMove(game, move, depth - 1, 1, bestScore, Infinity, deadline);
      if (score === null) return best;
      if (score > bestScore) {
        bestScore = score;
        candidate = move;
      }
    }
    best = candidate;
    moves.sort((a, b) => Number(b === best) - Number(a === best));
    if (bestScore >= mate - depth) break;
  }
  return best;
}
