'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { scrambleBank } from '@/data/scramble-words';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Category = keyof typeof scrambleBank;
type Puzzle = {category: Category; answer: string; hint: string; scrambled: string};
const categories = Object.keys(scrambleBank) as Category[];
const roundSize = 10;

function shuffle<T>(items: readonly T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [result[i], result[other]] = [result[other], result[i]];
  }
  return result;
}

function makeRound(selection: Category | 'Mixed'): Puzzle[] {
  const selected = selection === 'Mixed' ? categories : [selection];
  const entries = selected.flatMap(category => scrambleBank[category].map(([answer, hint]) => ({category, answer, hint})));
  return shuffle(entries).slice(0, roundSize).map(entry => {
    const mixed = shuffle([...entry.answer]).join('');
    const shift = [...entry.answer].findIndex(letter => letter !== entry.answer[0]);
    return {...entry, scrambled: mixed === entry.answer ? mixed.slice(shift) + mixed.slice(0, shift) : mixed};
  });
}

export default function WordScramble({ actions, round }: BoardProps) {
  const [selection, setSelection] = useState<Category | 'Mixed'>('Mixed');
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState('');
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [hint, setHint] = useState(false);
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const puzzle = puzzles[index];
  const finished = puzzles.length > 0 && index === puzzles.length;

  useRoundResult(actions, finished);

  useEffect(() => {
    setPuzzles(makeRound(selection));
    setIndex(0); setGuess(''); setPoints(0); setStreak(0); setBestStreak(0);
    setSolved(0); setHint(false); setMessage('');
  }, [round, selection]);

  const { shareDetails } = actions;
  useEffect(() => {
    shareDetails(finished ? '🧩 '+solved+'/'+roundSize+' solved · Best streak '+bestStreak : '');
    return () => shareDetails('');
  }, [finished, solved, bestStreak, shareDetails]);

  function advance() {
    setIndex(index + 1);
    setGuess('');
    setHint(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!puzzle || !guess.trim()) return;
    actions.play();
    if (guess.trim().toLowerCase() !== puzzle.answer) {
      setStreak(0);
      setMessage('Not quite. Try another arrangement.');
      actions.beep(250);
      input.current?.select();
      return;
    }
    const nextStreak = streak + 1;
    const nextScore = points + (hint ? 50 : 100) + Math.min(streak, 5) * 20;
    setStreak(nextStreak);
    setBestStreak(Math.max(nextStreak, bestStreak));
    setPoints(nextScore);
    setSolved(solved + 1);
    setMessage('Correct. The word was ' + puzzle.answer.toUpperCase() + '.');
    actions.score(nextScore);
    actions.beep(700);
    advance();
  }

  function skip() {
    if (!puzzle) return;
    actions.play();
    setStreak(0);
    setMessage('Skipped. The word was ' + puzzle.answer.toUpperCase() + '.');
    actions.beep(270);
    advance();
  }

  return <div className="game-content scramble-game">
    <div className="game-options">
      <label>Word set <select value={selection} onChange={event => {setSelection(event.target.value as Category | 'Mixed');actions.resetScore();}}>
        <option>Mixed</option>{categories.map(category => <option key={category}>{category}</option>)}
      </select></label>
      <span>Word {Math.min(index + 1, roundSize)} / {roundSize}</span>
      <span>Streak {streak} · Best {bestStreak}</span>
    </div>
    {puzzle && <>
      <p className="scramble-category">{puzzle.category}</p>
      <div className="scramble-letters" aria-label={'Scrambled letters: '+[...puzzle.scrambled].join(', ')}>
        {[...puzzle.scrambled].map((letter, position) => <span key={position} aria-hidden>{letter}</span>)}
      </div>
      <form className="scramble-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="scramble-answer">Your answer</label>
        <input id="scramble-answer" ref={input} value={guess} onChange={event => setGuess(event.target.value)} autoComplete="off"
          autoCapitalize="off" spellCheck={false} maxLength={puzzle.answer.length} enterKeyHint="go" placeholder="Type the word"/>
        <button className="primary" type="submit" disabled={!guess.trim()}>Check word</button>
      </form>
      <div className="game-options">
        <button className="button" disabled={hint} onClick={() => {setHint(true);actions.play();actions.beep(360);}}>Show hint</button>
        <button className="button" onClick={skip}>Skip word</button>
      </div>
      {hint && <p className="scramble-hint" role="status">{puzzle.hint}</p>}
    </>}
    <p className="game-status" role="status">{finished ? 'Round complete · '+solved+' of '+roundSize+' solved. '+message : message || 'Use every letter once.'}</p>
  </div>;
}
