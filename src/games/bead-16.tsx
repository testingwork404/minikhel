'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { BoardModes, PointBoard, sideNames, useBoardSession, type BoardMode } from '@/components/board-match';
import { beadEdges, beadMoves, beadPoints, chooseBeadMove, newBeadGame, playBeadMove, type BeadMove } from '@/lib/bead-16';
import type { BoardProps } from './types';

export default function Bead16({ actions }: BoardProps) {
  const [mode, setMode] = useState<BoardMode>('local');
  const [game, setGame] = useState(newBeadGame);
  const [selected, setSelected] = useState<number | null>(null);
  const session = useBoardSession(actions);
  const moves = beadMoves(game);
  const from = game.chain ?? selected;
  const bot = mode === 'computer' && game.turn === 2;
  const captured = (side: 1 | 2) => 16 - game.pieces.filter(piece => piece === side).length;

  function restart(nextMode = mode) {
    setMode(nextMode);
    setGame(newBeadGame());
    setSelected(null);
    session.reset();
  }

  function commit(move: BeadMove) {
    session.start();
    const next = playBeadMove(game, move);
    const result = next.winner ? `${sideNames[next.winner]} wins · ` : '';
    const left = next.pieces.filter(piece => piece === 2).length;
    const right = next.pieces.filter(piece => piece === 1).length;
    session.update(`${result}${16 - left} captured by Amber · ${16 - right} captured by Teal`,
      next.winner ? 840 : move.capture === undefined ? 460 : 310,
      next.winner ? { score: Number(mode === 'local' || next.winner === 1), replay: () => restart() } : undefined);
    setGame(next);
    setSelected(null);
  }

  const playBot = useEffectEvent(() => {
    const move = chooseBeadMove(game, moves);
    if (move) commit(move);
  });
  useEffect(() => {
    if (!bot || game.winner) return;
    const timer = window.setTimeout(playBot, 400);
    return () => window.clearTimeout(timer);
  }, [bot, game]);

  function tap(index: number) {
    if (bot || game.winner) return;
    const move = moves.find(item => item.from === from && item.to === index);
    if (move) commit(move);
    else if (game.chain === null) setSelected(index !== selected && moves.some(item => item.from === index) ? index : null);
  }

  return <section className="classic-board bead-game">
    <BoardModes mode={mode} change={next => { if (next !== mode) restart(next); }}/>
    <div className="board-counters"><span>Amber captured <strong>{captured(2)}/16</strong></span><span>Teal captured <strong>{captured(1)}/16</strong></span></div>
    <p role="status">{game.winner ? `${sideNames[game.winner]} wins!` :
      `${sideNames[game.turn]}${bot ? ' (AI)' : ''} to move${game.chain !== null ? ' · Continue jumping' :
        moves.some(move => move.capture !== undefined) ? ' · Capture required' : ''}`}</p>
    <PointBoard points={beadPoints} edges={beadEdges} name="Bead 16 board" width={5} height={9} top={-2}
      render={(index, left, top) => {
        const piece = game.pieces[index];
        const allowed = !bot && moves.some(move => move.from === from && move.to === index);
        return <button type="button" key={index} className="board-point" style={{left, top}}
          data-side={piece || undefined} data-legal={allowed || undefined}
          aria-pressed={from === index} aria-disabled={bot || !!game.winner}
          aria-label={`Point ${index + 1}, ${piece ? sideNames[piece] : 'empty'}${allowed ? ', legal move' : ''}`}
          onClick={() => tap(index)}/>;
      }}/>
  </section>;
}
