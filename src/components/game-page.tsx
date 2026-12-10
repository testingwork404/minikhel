'use client';

import dynamic from 'next/dynamic';
import type { Game } from '@/data/games';
import GameShell from './game-shell';

const boards = {
  '2048':dynamic(()=>import('@/games/tile-merge')),
  snake:dynamic(()=>import('@/games/snake')),
  'tic-tac-toe':dynamic(()=>import('@/games/tic-tac-toe')),
  'memory-flip':dynamic(()=>import('@/games/memory-flip')),
  'brick-breaker':dynamic(()=>import('@/games/brick-breaker')),
  'dots-and-boxes':dynamic(()=>import('@/games/dots-and-boxes')),
  sudoku:dynamic(()=>import('@/games/sudoku')),
  wordle:dynamic(()=>import('@/games/wordle')),
  'flappy-bird':dynamic(()=>import('@/games/flappy-bird')),
  'connect-4':dynamic(()=>import('@/games/connect-four')),
  'speed-tap':dynamic(()=>import('@/games/speed-tap')),
  minesweeper:dynamic(()=>import('@/games/minesweeper')),
  'word-scramble':dynamic(()=>import('@/games/word-scramble')),
  'rock-paper-scissors':dynamic(()=>import('@/games/rock-paper-scissors')),
  'high-low':dynamic(()=>import('@/games/high-low')),
  'call-break':dynamic(()=>import('@/games/call-break')),
  'teen-patti-practice':dynamic(()=>import('@/games/teen-patti-practice')),
  chess:dynamic(()=>import('@/games/chess')),
  'bead-16':dynamic(()=>import('@/games/bead-16')),
  ludo:dynamic(()=>import('@/games/ludo')),
  'nine-mens-morris':dynamic(()=>import('@/games/nine-mens-morris')),
  'char-bhar':dynamic(()=>import('@/games/char-bhar')),
};

const SolitaireBoard = dynamic(()=>import('@/games/solitaire-board'));
const solitaireVariants = { solitaire:'klondike', 'spider-solitaire':'spider', freecell:'freecell' } as const;

export default function GamePage({game}: {game:Game}) {
  if (game.slug === 'solitaire' || game.slug === 'spider-solitaire' || game.slug === 'freecell') {
    const variant = solitaireVariants[game.slug];
    return <GameShell game={game}>{(actions,round)=><SolitaireBoard key={round} actions={actions} round={round} variant={variant}/>}</GameShell>;
  }
  const Board = boards[game.slug];
  return <GameShell game={game}>{(actions,round)=><Board key={game.category === 'Cards' || game.slug === 'chess' || 'icon' in game ? round : undefined} actions={actions} round={round}/>}</GameShell>;
}
