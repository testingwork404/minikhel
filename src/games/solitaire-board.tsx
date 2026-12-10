'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import PlayingCard from '@/components/cards/playing-card';
import { cardName, readCardRecord, saveCardRecord, suitMark, suits } from '@/lib/cards';
import { dealStock, moveCards, movable, newSolitaire, type Board, type Destination, type Mode, type Source, type Variant } from '@/lib/solitaire';
import type { BoardProps } from './types';

export default function SolitaireBoard({ actions, variant }: BoardProps & { variant: Variant }) {
  const [mode, setMode] = useState<Mode>(1);
  const [board, setBoard] = useState<Board | null>(null);
  const [history, setHistory] = useState<Board[]>([]);
  const [selected, setSelected] = useState<Source | null>(null);
  const [status, setStatus] = useState('');
  const [started, setStarted] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [best, setBest] = useState(0);
  const [won, setWon] = useState(false);
  const [autoMove, setAutoMove] = useState(true);
  const freecell = variant === 'freecell';
  const spider = variant === 'spider';
  const recordKey = variant + (spider ? '-' + mode : '');
  const placement = (value: Board) => Object.values(value.foundations).reduce((sum, pile) => sum + pile.length, 0);
  const score = (value: Board) => spider ? Math.max(0, value.runs * 100 - value.moves)
    : freecell ? placement(value) : placement(value) * 10;

  useEffect(() => { setBoard(newSolitaire(variant, 1)); }, [variant]);
  useEffect(() => { setBest(readCardRecord(recordKey)); }, [recordKey]);
  useEffect(() => {
    if (started === null || won) return;
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [started, won]);

  function restart(nextMode = mode) {
    setMode(nextMode);
    setBoard(newSolitaire(variant, nextMode));
    setHistory([]);
    setSelected(null);
    setStarted(null);
    setSeconds(0);
    setStatus('');
    setWon(false);
    actions.resetScore();
    actions.shareDetails('');
    actions.result(null);
  }

  function commit(next: Board, message = '') {
    if (!board || won) return;
    const now = Date.now();
    if (started === null) {
      actions.play();
      setStarted(now);
    }
    setHistory([...history, board]);
    setBoard(next);
    setSelected(null);
    const complete = spider ? next.runs === 8 : placement(next) === 52;
    const elapsed = Math.max(1, Math.floor((now - (started ?? now)) / 1000));
    const points = score(next);
    actions.score(points);
    actions.beep(complete ? 880 : 420);
    if ((!freecell && points > best) || (freecell && complete && (!best || elapsed < best))) {
      saveCardRecord(recordKey, freecell ? elapsed : points);
      setBest(freecell ? elapsed : points);
    }
    setStatus(complete ? 'You won!' : message);
    actions.shareDetails(`${next.moves} moves · ${formatTime(elapsed)}${spider ? ' · ' + mode + '-suit' : ''}${complete ? ' · Completed' : ''}`);
    if (complete) {
      setSeconds(elapsed);
      setWon(true);
      actions.result({ replay: () => restart() });
    }
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous || won) return;
    setBoard(previous);
    setHistory(history.slice(0, -1));
    setSelected(null);
    setStatus('Move undone.');
    actions.score(score(previous));
    actions.shareDetails(`${previous.moves} moves · ${formatTime(seconds)}${spider ? ' · ' + mode + '-suit' : ''}`);
    actions.beep(310);
  }

  function tap(source: Source | null, destination?: Destination) {
    if (!board || won) return;
    if (selected && destination) {
      const next = moveCards(board, variant, selected, destination);
      if (next) { commit(next); return; }
    }
    if (!source) { setStatus('Choose a movable card, then a legal destination.'); return; }
    if (JSON.stringify(selected) === JSON.stringify(source)) { setSelected(null); setStatus(''); return; }
    const [first] = movable(board, source, variant);
    if (!first) { setStatus('Choose a movable card or sequence.'); return; }

    if (variant === 'klondike' && autoMove && !selected && source.pile !== 'foundation') {
      const foundation = moveCards(board, variant, source, { pile: 'foundation', suit: first.suit });
      if (foundation) { commit(foundation); return; }
      const targets = board.columns.map((_, column) => column)
        .sort((a, b) => Number(!board.columns[a].length) - Number(!board.columns[b].length));
      for (const column of targets) {
        if (!board.columns[column].length && source.pile === 'tableau' && source.index === 0) continue;
        const next = moveCards(board, variant, source, { pile: 'tableau', column });
        if (next) { commit(next); return; }
      }
    }
    setSelected(source);
    setStatus(`${cardName(first)} selected. Choose a destination.`);
  }

  function deal() {
    if (!board) return;
    const next = dealStock(board, variant, mode);
    if (next) commit(next, spider ? 'Dealt one card to each column.' : board.stock.length ? 'Cards drawn.' : 'Stock recycled.');
    else setStatus(spider && board.stock.length ? 'Fill every empty column before dealing a row.' : 'The stock is empty.');
  }

  if (!board) return <div className="card-board">Dealing cards…</div>;
  return <div className="card-board">
    <div className="card-stats">
      <span>Moves <strong>{board.moves}</strong></span>
      {spider ? <span>Runs <strong>{board.runs}/8</strong></span> : <span>Time <strong>{formatTime(seconds)}</strong></span>}
      <span>{freecell ? 'Best time' : 'Personal best'} <strong>{best ? freecell ? formatTime(best) : best : '—'}</strong></span>
    </div>
    <div className="card-row">
      {!freecell && (spider ? [1, 2] as const : [1, 3] as const).map(option =>
        <button key={option} className="button" aria-pressed={mode === option}
          onClick={() => {
            if (mode === option) return;
            if (spider) restart(option);
            else setMode(option);
          }}>
          {spider ? option === 1 ? '1 Suit · Easy' : '2 Suits · Medium' : `Draw ${option}`}
        </button>)}
      {variant === 'klondike' && <button className="button" aria-pressed={autoMove}
        onClick={() => { setAutoMove(!autoMove); setSelected(null); }}>Auto-move {autoMove ? 'on' : 'off'}</button>}
      <button className="button" disabled={!history.length || won} onClick={undo}>Undo</button>
      {spider && <button className="button" disabled={!board.stock.length || won} onClick={deal}>
        Deal row ({board.stock.length / 10} left)
      </button>}
    </div>
    {!spider && <div className="card-row">
      {freecell ? board.cells.map((card, index) => <div className="card-slot" key={index}>
        <PlayingCard card={card ?? undefined} label={card ? `Free cell ${index + 1}, ${cardName(card)}` : `Free cell ${index + 1}, empty`}
          selected={selected?.pile === 'cell' && selected.index === index} onClick={() => tap(card ? { pile: 'cell', index } : null, { pile: 'cell', index })}/>
        <span>Cell {index + 1}</span>
      </div>) : <>
        <div className="card-slot"><PlayingCard back={!!board.stock.length} placeholder="↻"
          label={board.stock.length ? 'Draw from stock' : 'Recycle stock'} disabled={won || !board.stock.length && !board.waste.length} onClick={deal}/>
          <span>Stock {board.stock.length}</span></div>
        <div className="card-slot"><div className="card-waste">
          {mode === 3 && board.waste.slice(-3, -1).map(card => <PlayingCard key={card.id} card={card}/>)}
          <PlayingCard card={board.waste.at(-1)} selected={selected?.pile === 'waste'}
            onClick={board.waste.length ? () => tap({ pile: 'waste' }) : undefined}/>
        </div><span>Waste</span></div>
      </>}
      {suits.map(suit => <div className="card-slot" key={suit}>
        <PlayingCard card={board.foundations[suit].at(-1)} placeholder={suitMark[suit]}
          label={`${suit} foundation, ${board.foundations[suit].length} of 13`}
          selected={selected?.pile === 'foundation' && selected.suit === suit}
          onClick={() => tap(!freecell && board.foundations[suit].length ? { pile: 'foundation', suit } : null, { pile: 'foundation', suit })}/>
        <span>Foundation</span>
      </div>)}
    </div>}
    <div className="card-scroll">
      <div className="card-tableau" style={{ '--columns': board.columns.length } as CSSProperties}>
        {board.columns.map((cards, column) => <div className="card-stack" key={column} role="group" aria-label={`Column ${column + 1}`}>
          {!cards.length && <PlayingCard label={`Empty column ${column + 1}`} placeholder="·" onClick={() => tap(null, { pile: 'tableau', column })}/>}
          {cards.map((card, index) => <PlayingCard key={card.id} card={card} back={!card.up}
            selected={card.up && selected?.pile === 'tableau' && selected.column === column && selected.index === index}
            onClick={card.up ? () => tap({ pile: 'tableau', column, index }, { pile: 'tableau', column }) : undefined}/>)}
        </div>)}
      </div>
    </div>
    <p className="card-status" role="status">{status}</p>
  </div>;
}

function formatTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
