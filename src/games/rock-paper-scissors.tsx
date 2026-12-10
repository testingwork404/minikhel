'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

const choices = ['Rock', 'Paper', 'Scissors'] as const;
const icons = ['✊', '✋', '✌️'];
type Choice = typeof choices[number];
type Mode = 'ai' | 'local';
type Phase = 'first' | 'handoff' | 'second' | 'reveal';
type Outcome = 'first' | 'second' | 'tie';
type Hand = {first: Choice; second: Choice; winner: Outcome; round: number};
const emptyScore = {first:0, second:0};
const winningCount = 3;

function outcome(first: Choice, second: Choice): Outcome {
  const difference = (choices.indexOf(first) - choices.indexOf(second) + choices.length) % choices.length;
  return difference === 0 ? 'tie' : difference === 1 ? 'first' : 'second';
}

export default function RockPaperScissors({ actions, round }: BoardProps) {
  const [mode, setMode] = useState<Mode>('ai');
  const [phase, setPhase] = useState<Phase>('first');
  const [totals, setTotals] = useState(emptyScore);
  const [streak, setStreak] = useState(emptyScore);
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<Hand>();
  const [history, setHistory] = useState<Hand[]>([]);
  const firstPick = useRef<Choice | null>(null);
  const handNumber = useRef(0);
  const finished = totals.first === winningCount || totals.second === winningCount;
  const firstName = mode === 'ai' ? 'You' : 'Player 1';
  const secondName = mode === 'ai' ? 'AI' : 'Player 2';

  function resetMatch() {
    setPhase('first'); setTotals(emptyScore); setStreak(emptyScore); setBest(0); setLast(undefined);
    firstPick.current = null;
  }
  function rematch() {
    resetMatch();
    actions.resetScore();
  }
  useRoundResult(actions, finished, rematch);

  useEffect(() => {
    resetMatch();
    setHistory([]);
    handNumber.current = 0;
  }, [round, mode]);

  const { shareDetails } = actions;
  useEffect(() => {
    shareDetails(last ? '✊ '+firstName+' '+totals.first+' · '+secondName+' '+totals.second+' · Best streak '+best : '');
    return () => shareDetails('');
  }, [last, totals, best, firstName, secondName, shareDetails]);

  function resolve(first: Choice, second: Choice) {
    const winner = outcome(first,second);
    const hand = {first,second,winner,round:++handNumber.current};
    const nextTotals = {
      first:totals.first + Number(winner === 'first'),
      second:totals.second + Number(winner === 'second'),
    };
    const nextStreak = winner === 'tie' ? streak : {
      first:winner === 'first' ? streak.first + 1 : 0,
      second:winner === 'second' ? streak.second + 1 : 0,
    };
    const nextBest = Math.max(best, nextStreak.first, mode === 'local' ? nextStreak.second : 0);
    firstPick.current = null;
    setLast(hand);
    setHistory(previous => [hand, ...previous].slice(0, 8));
    setTotals(nextTotals);
    setStreak(nextStreak);
    setBest(nextBest);
    setPhase('reveal');
    actions.score(nextBest);
    actions.beep(winner === 'tie' ? 420 : mode === 'ai' && winner === 'second' ? 260 : 710);
  }

  function pick(choice: Choice) {
    if (finished || (phase !== 'first' && phase !== 'second')) return;
    actions.play();
    if (mode === 'ai') {
      resolve(choice, choices[Math.floor(Math.random() * choices.length)]);
    } else if (phase === 'first') {
      firstPick.current = choice;
      setPhase('handoff');
      actions.beep(390);
    } else if (firstPick.current) resolve(firstPick.current, choice);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement ||
      event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable)) return;
    const index = ['1','2','3'].includes(event.key) ? Number(event.key) - 1 : ['r','p','s'].indexOf(event.key.toLowerCase());
    if (index < 0 || (phase !== 'first' && phase !== 'second')) return;
    event.preventDefault();
    pick(choices[index]);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  function handResult(winner: Outcome) {
    if (winner === 'tie') return 'Draw';
    if (mode === 'ai') return winner === 'first' ? 'You win' : 'AI wins';
    return (winner === 'first' ? firstName : secondName)+' wins';
  }

  const choosing = phase === 'first' || phase === 'second';
  return <div className="game-content hands-game">
    <div className="game-options">
      <label>Mode <select value={mode} onChange={event => {setMode(event.target.value as Mode);actions.resetScore();}}>
        <option value="ai">Vs. AI</option><option value="local">Pass &amp; Play</option>
      </select></label>
      <span>First to {winningCount} wins</span>
    </div>
    <div className="hands-score" aria-label="Match score">
      <div><span>{firstName}</span><strong>{totals.first}</strong><small>Streak {streak.first}</small></div>
      <div><span>{secondName}</span><strong>{totals.second}</strong><small>Streak {streak.second}</small></div>
    </div>
    <div className="hands-stage">
      <p className="game-status" role="status">{finished ? handResult(totals.first === winningCount ? 'first' : 'second')+' the match!' :
        phase === 'handoff' ? 'Choice locked. Pass the device to Player 2.' : phase === 'second' ? 'Player 2, choose your move.' :
        phase === 'reveal' && last ? handResult(last.winner)+'.' : mode === 'ai' ? 'Choose your move.' : 'Player 1, choose your move.'}</p>
      {choosing && <div className="hand-choices">{choices.map((choice,index) => <button className="button" key={choice} onClick={() => pick(choice)}>
        <span aria-hidden>{icons[index]}</span><strong>{choice}</strong><small>{index + 1}</small>
      </button>)}</div>}
      {phase === 'handoff' && <button className="primary" onClick={() => setPhase('second')}>Player 2 ready</button>}
      {phase === 'reveal' && last && <>
        <p className="hands-reveal">{firstName} <strong>{last.first}</strong> <span>vs.</span> {secondName} <strong>{last.second}</strong></p>
        {!finished && <button className="primary" onClick={() => setPhase('first')}>Next round</button>}
      </>}
    </div>
    {history.length > 0 && <details className="hands-history" open>
      <summary>Round history</summary>
      <ol>{history.map(hand => <li key={hand.round}><span>#{hand.round} · {hand.first} vs. {hand.second}</span><strong>{handResult(hand.winner)}</strong></li>)}</ol>
    </details>}
  </div>;
}
