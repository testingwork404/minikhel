'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { BoardModes, PointBoard, sideNames, useBoardSession, type BoardMode } from '@/components/board-match';
import { alignEdges, alignMoves, alignPoints, chooseAlignMove, newAlignGame, playAlignMove, type AlignDifficulty, type AlignMove } from '@/lib/char-bhar';
import type { BoardProps } from './types';

type RecordEntry = { wins: [number, number]; best: number };
type Records = Record<BoardMode, RecordEntry>;
const storageKey = 'minikhel-char-bhar-scores';
const emptyRecords = (): Records => ({ local: { wins: [0,0], best: 0 }, computer: { wins: [0,0], best: 0 } });
const normalizedCount = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;

function loadRecords(): Records {
  const records = emptyRecords();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    for (const mode of ['local','computer'] as const) {
      const wins: [number, number] = [normalizedCount(saved?.[mode]?.wins?.[0]), normalizedCount(saved?.[mode]?.wins?.[1])];
      records[mode] = { wins, best: Math.max(normalizedCount(saved?.[mode]?.best), wins[0], mode === 'local' ? wins[1] : 0) };
    }
  } catch {}
  return records;
}

function saveRecords(records: Records) {
  try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch {}
}

export default function CharBhar({ actions }: BoardProps) {
  const [mode, setMode] = useState<BoardMode>('local');
  const [difficulty, setDifficulty] = useState<AlignDifficulty>('Easy');
  const [game, setGame] = useState(newAlignGame);
  const [records, setRecords] = useState(emptyRecords);
  const [selected, setSelected] = useState<number | null>(null);
  const session = useBoardSession(actions);
  const bot = mode === 'computer' && game.turn === 2;
  const placing = game.placed < 8;
  const moves = alignMoves(game);
  const record = records[mode];

  useEffect(() => { setRecords(loadRecords()); }, []);

  function restart(nextMode = mode) {
    setMode(nextMode);
    setGame(newAlignGame());
    setSelected(null);
    session.reset();
  }

  function updateRecord(entry: RecordEntry) {
    const next = { ...records, [mode]: entry };
    setRecords(next);
    saveRecords(next);
  }

  function commit(move: AlignMove) {
    session.start();
    const next = playAlignMove(game, move);
    const playedMode = mode === 'computer' ? `vs. AI (${difficulty})` : 'Pass & Play';
    let description = next.placed < 8 ? 'Placement phase' : 'Movement phase';
    let score = 0;
    if (next.result === 'draw') description = 'Draw by repetition';
    else if (next.result) {
      const wins: [number, number] = [...record.wins];
      wins[next.result - 1]++;
      if (mode === 'local' || next.result === 1) score = wins[next.result - 1];
      updateRecord({ wins, best: Math.max(record.best, score) });
      description = `${sideNames[next.result]} wins · ${wins[0]}–${wins[1]} session score`;
    }
    session.update(`${playedMode} · ${description}`, next.winningLine ? 880 : next.result ? 420 : placing ? 470 : 570,
      next.result ? { score, replay: () => restart() } : undefined);
    setGame(next);
    setSelected(null);
  }

  const playBot = useEffectEvent(() => {
    if (!bot || game.result) return;
    const move = chooseAlignMove(game, difficulty);
    if (move) commit(move);
  });
  useEffect(() => {
    if (!bot || game.result) return;
    const timer = window.setTimeout(playBot, 390);
    return () => window.clearTimeout(timer);
  }, [bot, game]);

  function tap(index: number) {
    if (bot || game.result) return;
    const move = moves.find(item => item.to === index && (placing || item.from === selected));
    if (move) commit(move);
    else if (!placing) setSelected(selected !== index && moves.some(item => item.from === index) ? index : null);
  }

  return <section className="classic-board align-game" aria-label="Align It game">
    <BoardModes mode={mode} change={next => { if (next !== mode) restart(next); }}>
      {mode === 'computer' && <label className="board-setting">
        AI difficulty <select className="button" value={difficulty} onChange={event =>
          setDifficulty(event.target.value === 'Smart' ? 'Smart' : 'Easy')}>
          <option>Easy</option><option>Smart</option>
        </select>
      </label>}
    </BoardModes>
    <div className="board-counters" aria-label="Session wins and best score">
      <span>Amber wins <strong>{record.wins[0]}</strong></span>
      <span>Teal{mode === 'computer' ? ' AI' : ''} wins <strong>{record.wins[1]}</strong></span>
      <span>Best score <strong>{record.best}</strong></span>
      <button className="button" type="button" disabled={!record.wins.some(Boolean)}
        onClick={() => { updateRecord({ ...record, wins: [0,0] }); restart(); }}>Reset session</button>
    </div>
    <p role="status">{game.result === 'draw' ? 'Draw by repetition.' : game.result ? `${sideNames[game.result]} wins!`
      : `${sideNames[game.turn]}${bot ? ' (AI)' : ''} · ${placing ? `Place a bead (${game.placed}/8 placed)` : 'Move a bead'}`}</p>
    <PointBoard points={alignPoints} edges={alignEdges} name="Char Bhar board" width={3} height={3}
      highlight={game.winningLine ? [game.winningLine[0], game.winningLine[2]] : undefined}
      render={(index, left, top) => {
        const piece = game.pieces[index];
        const legal = !bot && moves.some(move => move.to === index && (placing || move.from === selected));
        return <button type="button" key={index} className="board-point" style={{left, top}}
          data-side={piece || undefined} data-legal={legal || undefined}
          data-winning={game.winningLine?.some(point => point === index) || undefined}
          aria-label={`Point ${index + 1}, ${piece ? sideNames[piece] : 'empty'}${legal ? ', legal move' : ''}`}
          aria-pressed={selected === index} aria-disabled={bot || !!game.result} onClick={() => tap(index)}/>;
      }}/>
  </section>;
}
