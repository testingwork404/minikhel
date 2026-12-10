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
};

export default function GamePage({game}: {game:Game}) {
  const Board = boards[game.slug];
  return <GameShell game={game}>{(actions,round)=><Board actions={actions} round={round}/>}</GameShell>;
}
