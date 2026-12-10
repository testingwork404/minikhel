'use client';

import { useEffect, useState } from 'react';
import PlayingCard from '@/components/cards/playing-card';
import { aceHigh, createDeck, shuffle, type Card } from '@/lib/cards';
import type { BoardProps } from './types';

export default function HighLow({ actions }: BoardProps) {
  const [deck, setDeck] = useState<Card[]>([]);
  const [current, setCurrent] = useState<Card>();
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [message, setMessage] = useState('');
  const multiplier = Math.min(5, 1 + Math.floor(streak / 3));

  function initialize() {
    const [first, ...rest] = shuffle(createDeck());
    setCurrent(first);
    setDeck(rest);
    setStreak(0);
    setScore(0);
    setFinished(false);
    setMessage('');
  }

  useEffect(initialize, []);

  function guess(direction: 1 | -1) {
    const [next, ...remaining] = deck;
    if (!current || !next || finished) return;
    if (deck.length === 51) actions.play();
    const difference = aceHigh(next) - aceHigh(current);
    const correct = Math.sign(difference) === direction;
    const nextStreak = streak + Number(correct);
    const points = score + (correct ? 10 * multiplier : 0);
    const done = (difference !== 0 && !correct) || !remaining.length;
    setCurrent(next);
    setDeck(remaining);
    setStreak(nextStreak);
    setScore(points);
    setFinished(done);
    setMessage(!remaining.length && (correct || difference === 0) ? 'Deck complete!'
      : !difference ? 'Tie. Your streak carries over.' : correct ? 'Correct!' : 'Wrong guess. Streak finished.');
    actions.score(points);
    actions.beep(!remaining.length && (correct || !difference) ? 880 : correct ? 620 : difference ? 220 : 420);
    actions.shareDetails(`${nextStreak} correct guesses · ${remaining.length} cards left`);
    if (done) actions.result({});
  }

  return <div className="card-board">
    <div className="card-stats"><span>Cards left <strong>{deck.length}</strong></span>
      <span>Streak <strong>{streak}</strong></span><span>Multiplier <strong>×{multiplier}</strong></span></div>
    <div className="card-row"><PlayingCard card={current}/><PlayingCard back={!!deck.length} label={deck.length ? 'Next card' : 'Deck empty'}/></div>
    <p>Aces are high. Ties use a card and preserve your streak, with no points awarded.</p>
    <div className="card-row">
      <button className="primary" disabled={!current || finished} onClick={() => guess(1)}>Higher ↑</button>
      <button className="button" disabled={!current || finished} onClick={() => guess(-1)}>Lower ↓</button>
    </div>
    <p className="card-status" role="status">{message}</p>
  </div>;
}
