'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { BoardModes, PointBoard, sideNames, useBoardSession, type BoardMode } from '@/components/board-match';
import { chooseMorrisMove, morrisEdges, morrisMoves, morrisPhase, morrisPoints, newMorrisGame, playMorrisMove, type MorrisMove } from '@/lib/morris';
import type { BoardProps } from './types';

export default function NineMensMorris({ actions }: BoardProps) {
  const [mode, setMode] = useState<BoardMode>('local');
  const [game, setGame] = useState(() => newMorrisGame(true));
  const [selected, setSelected] = useState<number | null>(null);
  const session = useBoardSession(actions);
  const moves = morrisMoves(game);
  const phase = morrisPhase(game);
  const bot = mode === 'computer' && game.turn === 2;

  function restart(nextMode = mode) {
    setMode(nextMode);
    setGame(newMorrisGame(game.flying));
    setSelected(null);
    session.reset();
  }

  function commit(move: MorrisMove) {
    session.start();
    const next = playMorrisMove(game, move);
    const summary = next.result === 'draw' ? 'Draw' : next.result ? `${sideNames[next.result]} wins`
      : next.removing ? `${sideNames[next.turn]} formed a mill` : `${sideNames[next.turn]} to play · ${morrisPhase(next)}`;
    session.update(summary, next.result ? 840 : move.kind === 'remove' ? 310 : next.removing ? 630 : 460,
      next.result ? { score: Number(next.result !== 'draw' && (mode === 'local' || next.result === 1)), replay: () => restart() } : undefined);
    setGame(next);
    setSelected(null);
  }

  const playBot = useEffectEvent(() => {
    const move = chooseMorrisMove(game, moves);
    if (move) commit(move);
  });
  useEffect(() => {
    if (!bot || game.result) return;
    const timer = window.setTimeout(playBot, 420);
    return () => window.clearTimeout(timer);
  }, [bot, game]);

  function tap(index: number) {
    if (bot || game.result) return;
    const move = moves.find(item => item.to === index && (item.kind !== 'move' || item.from === selected));
    if (move) commit(move);
    else if (!game.removing) setSelected(index !== selected && moves.some(item => item.from === index) ? index : null);
  }

  return <section className="classic-board">
    <BoardModes mode={mode} change={next => { if (next !== mode) restart(next); }}>
      <label className="board-setting"><input type="checkbox" checked={game.flying}
        onChange={event => setGame({ ...game, flying: event.target.checked, positions: [], quietTurns: 0 })}
        disabled={game.reserve[0] !== 9 || game.reserve[1] !== 9}/> Allow flying at three pieces</label>
    </BoardModes>
    <div className="board-counters">{([1,2] as const).map(side => <span key={side}>
      {sideNames[side]} <strong>{game.pieces.filter(piece => piece === side).length}</strong> on board · {game.reserve[side - 1]} to place
    </span>)}</div>
    <p role="status">{game.result === 'draw' ? 'Draw.' : game.result ? `${sideNames[game.result]} wins!`
      : `${sideNames[game.turn]}${bot ? ' (AI)' : ''} · ${game.removing ? 'Mill! Remove an opponent piece' : phase}`}</p>
    <PointBoard points={morrisPoints} edges={morrisEdges} name="Nine Men’s Morris board" width={7} height={7}
      render={(index, left, top) => {
        const piece = game.pieces[index];
        const allowed = !bot && moves.some(move => move.to === index && (move.kind !== 'move' || move.from === selected));
        return <button type="button" key={index} className="board-point" style={{left, top}}
          data-side={piece || undefined} data-legal={allowed || undefined} data-remove={game.removing && allowed || undefined}
          aria-pressed={selected === index} aria-disabled={bot || !!game.result}
          aria-label={`Point ${index + 1}, ${piece ? sideNames[piece] : 'empty'}${allowed ? game.removing ? ', removable' : ', legal move' : ''}`}
          onClick={() => tap(index)}/>;
      }}/>
  </section>;
}
