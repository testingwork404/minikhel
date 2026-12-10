'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

const colors = ['Coral', 'Ocean', 'Mint', 'Gold'];
const roundLength = 30_000;
const maxStrikes = 3;
const promptLength = (hits: number) => Math.max(360, 1450 - hits * 75);
type Run = { target: number; hits: number; strikes: number; end: number; deadline: number };
type Feedback = 'Match!' | 'Wrong target.' | 'Too slow.' | '';

function pickTarget(previous: number) {
  return (previous + 1 + Math.floor(Math.random() * (colors.length - 1))) % colors.length;
}

export default function SpeedTap({ actions, round }: BoardProps) {
  const current = useRef<Run | null>(null);
  const resultRef = useRef(false);
  const [run, setRun] = useState<Run | null>(null);
  const [mode, setMode] = useState('number');
  const [now, setNow] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>('');
  const [finished, setFinished] = useState(false);

  useRoundResult(actions, finished);

  useEffect(() => {
    current.current = null;
    resultRef.current = false;
    setRun(null);
    setFinished(false);
    setFeedback('');
  }, [round]);

  function start() {
    const time = performance.now();
    const next = {
      target: Math.floor(Math.random() * colors.length),
      hits: 0, strikes: 0, end: time + roundLength, deadline: time + promptLength(0),
    };
    resultRef.current = false;
    current.current = next;
    setRun(next);
    setFinished(false);
    setNow(time);
    setFeedback('');
    actions.resetScore();
    actions.play();
    actions.beep(470);
  }

  function finish(time: number) {
    resultRef.current = true;
    setFinished(true);
    setNow(time);
    actions.beep(190);
  }

  function advance(pick?: number) {
    const game = current.current;
    if (!game || resultRef.current) return;
    const time = performance.now();
    if (time >= game.end) {
      finish(time);
      return;
    }
    const expired = time >= game.deadline;
    if (pick === undefined && !expired) return;
    const hit = !expired && pick === game.target;
    const hits = game.hits + Number(hit);
    const strikes = game.strikes + Number(!hit);
    const next = {
      ...game, target: pickTarget(game.target), hits, strikes, deadline: time + promptLength(hits),
    };
    current.current = next;
    setRun(next);
    setNow(time);
    setFeedback(hit ? 'Match!' : expired ? 'Too slow.' : 'Wrong target.');
    if (hit) actions.score(hits);
    if (strikes >= maxStrikes) finish(time);
    else actions.beep(hit ? 640 : 245);
  }

  const tick = useEffectEvent(() => {
    setNow(performance.now());
    advance();
  });
  const active = Boolean(run && !finished);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => tick(), 40);
    return () => window.clearInterval(timer);
  }, [active]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLInputElement || !/^[1-4]$/.test(event.key)) return;
    if (!active) return;
    event.preventDefault();
    advance(Number(event.key) - 1);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const remaining = run ? Math.max(0, Math.ceil((run.end - now) / 1000)) : 30;
  const target = run?.target ?? 0;
  const progress = run ? Math.min(1, Math.max(0, (Math.min(run.deadline, run.end) - now) / promptLength(run.hits))) : 1;
  return <div className="game-content reflex-game">
    <div className="game-options">
      <label>Match <select value={mode} disabled={active} onChange={event => setMode(event.target.value)}>
        <option value="number">Numbers</option><option value="color">Colors</option>
      </select></label>
      <span>Time {remaining}s</span><span>Strikes {run?.strikes ?? 0} / {maxStrikes}</span>
      {!run && <button className="primary" onClick={start}>Start round</button>}
    </div>
    <div className="reflex-prompt">
      <div aria-live="polite">{active ? <>Match <strong>{mode === 'color' ? colors[target] : target + 1}</strong></> : finished ? 'Round finished' : 'Get ready'}</div>
      <progress max={1} value={active ? progress : 0} aria-label="Time remaining for this target"/>
    </div>
    <div className="reflex-targets" aria-label="Reflex targets">
      {colors.map((color, index) => <button key={color} data-tone={index} disabled={!active} onClick={() => advance(index)}>
        {mode === 'color' ? <><strong>{color}</strong><span>Key {index + 1}</span></> : <strong>{index + 1}</strong>}
      </button>)}
    </div>
    <p className="game-status" role="status">{finished ? (run?.strikes === maxStrikes ? 'Three strikes.' : 'Time is up.') : feedback || 'Tap the matching target or press 1–4.'}</p>
  </div>;
}
