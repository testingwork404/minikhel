'use client';

import { useEffect, useRef, useState } from 'react';
import { useProfile } from '@/components/profile';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Size = 8 | 10;
type Cell = { mine: boolean; neighbors: number };
type Status = 'ready' | 'playing' | 'won' | 'lost';

function adjacent(index: number, size: Size) {
  const nearby: number[] = [];
  const row = Math.floor(index / size);
  const col = index % size;
  for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
    for (let x = Math.max(0, col - 1); x <= Math.min(size - 1, col + 1); x++) {
      if (y !== row || x !== col) nearby.push(y * size + x);
    }
  }
  return nearby;
}

function makeField(size: Size, first: number, count: number): Cell[] {
  const safe = new Set([first, ...adjacent(first, size)]);
  const available = Array.from({length: size * size}, (_, index) => index).filter(index => !safe.has(index));
  const mines = new Set<number>();
  for (let i = 0; i < count; i++) {
    const pick = Math.floor(Math.random() * available.length);
    mines.add(available[pick]);
    available[pick] = available[available.length - 1];
    available.pop();
  }
  return Array.from({length: size * size}, (_, index) => ({
    mine: mines.has(index),
    neighbors: adjacent(index, size).filter(cell => mines.has(cell)).length,
  }));
}

function uncover(field: Cell[], size: Size, first: number, opened: Set<number>, flags: Set<number>) {
  const next = new Set(opened);
  const pending = [first];
  while (pending.length) {
    const index = pending.pop()!;
    if (next.has(index) || flags.has(index) || field[index].mine) continue;
    next.add(index);
    if (field[index].neighbors === 0) pending.push(...adjacent(index, size));
  }
  return next;
}

export default function Minesweeper({ actions, round }: BoardProps) {
  const {profile,update} = useProfile();
  const [size, setSize] = useState<Size>(8);
  const [field, setField] = useState<Cell[]>();
  const [opened, setOpened] = useState(new Set<number>());
  const [flags, setFlags] = useState(new Set<number>());
  const [flagMode, setFlagMode] = useState(false);
  const [focus, setFocus] = useState(0);
  const [exploded, setExploded] = useState<number>();
  const [status, setStatus] = useState<Status>('ready');
  const [seconds, setSeconds] = useState(0);
  const started = useRef<number | null>(null);
  const mineCount = size === 8 ? 10 : 16;
  const finished = status === 'won' || status === 'lost';
  const {wins,losses} = profile.minesResults;

  useRoundResult(actions, finished);

  useEffect(() => {
    setField(undefined); setOpened(new Set()); setFlags(new Set()); setFlagMode(false);
    setFocus(0); setExploded(undefined); setStatus('ready'); setSeconds(0);
    started.current = null;
  }, [round, size]);

  useEffect(() => {
    if (status !== 'playing') return;
    const timer = window.setInterval(() => {
      if (started.current !== null) setSeconds(Math.floor((performance.now() - started.current) / 1000));
    }, 250);
    return () => window.clearInterval(timer);
  }, [status]);

  const { shareDetails } = actions;
  useEffect(() => {
    shareDetails(finished ? size + '×' + size + ' · ' + (status === 'won' ? 'Cleared' : 'Mine hit') + ' · ' + seconds + 's' : '');
    return () => shareDetails('');
  }, [finished, status, seconds, size, shareDetails]);

  function flag(index: number) {
    if (finished || opened.has(index)) return;
    if (!flags.has(index) && flags.size >= mineCount) return;
    const next = new Set(flags);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    actions.play();
    setFlags(next);
    actions.beep(320);
  }

  function reveal(index: number) {
    if (finished || flags.has(index) || opened.has(index)) return;
    actions.play();
    const now = performance.now();
    const board = field ?? makeField(size, index, mineCount);
    if (!field) {
      setField(board);
      started.current = now;
      setStatus('playing');
    }
    const elapsed = Math.floor((now - (started.current ?? now)) / 1000);
    if (board[index].mine) {
      setExploded(index);
      update(p => ({...p,minesResults:{...p.minesResults,losses:p.minesResults.losses + 1}}));
      setSeconds(elapsed);
      setStatus('lost');
      actions.beep(150);
      return;
    }
    const next = uncover(board, size, index, opened, flags);
    setOpened(next);
    if (next.size === size * size - mineCount) {
      update(p => ({...p,minesResults:{...p.minesResults,wins:p.minesResults.wins + 1}}));
      setSeconds(elapsed);
      setStatus('won');
      actions.score(size * size * 10 + Math.max(0, 300 - elapsed));
      actions.beep(820);
    } else actions.beep(410);
  }

  return <div className="game-content mines-game">
    <div className="game-options">
      <label>Grid <select value={size} onChange={event => {setSize(Number(event.target.value) as Size);actions.resetScore();}}>
        <option value="8">8 × 8</option><option value="10">10 × 10</option>
      </select></label>
      <button className="button" aria-pressed={flagMode} disabled={finished} onClick={() => setFlagMode(value => !value)}>Flag mode {flagMode ? 'on' : 'off'}</button>
      <span>Flags {flags.size} / {mineCount}</span><span>Time {seconds}s</span>
    </div>
    <div className="mine-grid" aria-label="Minefield" style={{gridTemplateColumns:'repeat('+size+', minmax(0,1fr))'}}>
      {Array.from({length: size * size}, (_, index) => {
        const cell = field?.[index];
        const revealed = opened.has(index);
        const marked = flags.has(index);
        const visibleMine = Boolean(finished && cell?.mine);
        const wrongFlag = status === 'lost' && marked && !cell?.mine;
        const state = index === exploded ? 'Mine hit' : wrongFlag ? 'Incorrect flag' : visibleMine ? 'Mine' :
          marked ? 'Flagged' : revealed ? cell?.neighbors ? cell.neighbors + ' nearby mines' : 'Clear' : 'Hidden';
        return <button key={index} type="button" tabIndex={focus === index ? 0 : -1}
          aria-label={'Row '+(Math.floor(index / size) + 1)+', column '+(index % size + 1)+' · '+state}
          data-open={revealed} data-mine={visibleMine} data-exploded={index === exploded} data-wrong={wrongFlag}
          onFocus={() => setFocus(index)} onClick={() => flagMode ? flag(index) : reveal(index)}
          onContextMenu={event => {event.preventDefault();flag(index);}}
          onKeyDown={event => {
            if (event.key.toLowerCase() === 'f') {event.preventDefault();flag(index);return;}
            const offsets: Record<string, number> = {
              ArrowLeft:index % size > 0 ? -1 : 0,
              ArrowRight:index % size < size - 1 ? 1 : 0,
              ArrowUp:index >= size ? -size : 0,
              ArrowDown:index < size * (size - 1) ? size : 0,
            };
            if (!(event.key in offsets)) return;
            event.preventDefault();
            event.currentTarget.parentElement?.querySelectorAll('button')[index + offsets[event.key]]?.focus();
          }}>
          <span aria-hidden>{wrongFlag ? '×' : visibleMine ? '✹' : marked ? '⚑' : revealed ? cell?.neighbors || '' : ''}</span>
        </button>;
      })}
    </div>
    <p className="game-status" role="status">{status === 'won' ? 'Minefield cleared!' : status === 'lost' ? 'You hit a mine.' : status === 'ready' ? 'Your first reveal is safe.' : (size * size - mineCount - opened.size) + ' safe cells left.'}</p>
    <div className="session"><span>Wins {wins}</span><span>Losses {losses}</span></div>
  </div>;
}
