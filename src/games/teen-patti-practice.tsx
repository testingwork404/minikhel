'use client';

import { useEffect, useState } from 'react';
import PlayingCard from '@/components/cards/playing-card';
import { createDeck, shuffle } from '@/lib/cards';
import { compareHands, handCategories, teenPattiRank } from '@/lib/card-showdowns';
import type { BoardProps } from './types';

const players = ['You', 'Bot 1', 'Bot 2', 'Bot 3'];

export default function TeenPattiPractice({ actions }: BoardProps) {
  const [hands, setHands] = useState(() => [] as ReturnType<typeof createDeck>[]);
  const [seen, setSeen] = useState(false);
  const [result, setResult] = useState('');
  const [packed, setPacked] = useState(false);
  const [played, setPlayed] = useState(0);
  const [wins, setWins] = useState(0);
  const [ties, setTies] = useState(0);

  function deal() {
    const deck = shuffle(createDeck());
    setHands(players.map((_, index) => deck.slice(index * 3, index * 3 + 3)));
    setSeen(false);
    setPacked(false);
    setResult('');
  }
  useEffect(deal, []);

  function see() {
    actions.play();
    actions.beep(440);
    setSeen(true);
  }

  function finish(fold: boolean) {
    if (result || !hands.length) return;
    if (!seen) actions.play();
    const rankings = hands.map(teenPattiRank);
    const eligible = players.map((_, index) => index).slice(fold ? 1 : 0);
    const best = eligible.reduce((top, index) => compareHands(rankings[index], rankings[top]) > 0 ? index : top);
    const winners = eligible.filter(index => compareHands(rankings[index], rankings[best]) === 0);
    const won = winners.length === 1 && winners[0] === 0;
    const tied = winners.length > 1 && winners.includes(0);
    const nextWins = wins + Number(won);
    const nextTies = ties + Number(tied);
    setPacked(fold);
    setPlayed(played + 1);
    setWins(nextWins);
    setTies(nextTies);
    setResult((fold ? 'You packed. ' : '') + (winners.length === 1
      ? `${players[best]} ${won ? 'win' : 'wins'} with ${handCategories[rankings[best][0]]}.`
      : `${winners.map(index => players[index]).join(' and ')} tie with ${handCategories[rankings[best][0]]}.`));
    actions.score(nextWins);
    actions.shareDetails(`${nextWins} won · ${nextTies} tied · ${played + 1} rounds · Free practice`);
    actions.beep(won ? 880 : 330);
    actions.result({ replay: deal });
  }

  return <div className="card-board">
    <div className="card-stats"><span>Free practice</span><span>Rounds <strong>{played}</strong></span>
      <span>Wins <strong>{wins}</strong></span><span>Ties <strong>{ties}</strong></span></div>
    <div className="card-showdown">{hands.map((hand, index) => {
      const revealed = !!result || (index === 0 && seen);
      return <section key={players[index]} aria-label={players[index]}>
        <strong>{players[index]}{index === 0 && packed ? ' · Packed' : ''}</strong>
        <div className="card-hand">{hand.map(card => <PlayingCard key={card.id} card={card} back={!revealed}/>)}</div>
        {revealed && <span>{handCategories[teenPattiRank(hand)[0]]}</span>}
      </section>;
    })}</div>
    {result ? <button className="primary" onClick={() => { actions.result(null); deal(); }}>Next round</button>
      : <div className="card-row">
        <button className="button" disabled={seen || !hands.length} onClick={see}>See your cards</button>
        <button className="primary" disabled={!hands.length} onClick={() => finish(false)}>{seen ? 'Show' : 'Blind show'}</button>
        <button className="button" disabled={!hands.length} onClick={() => finish(true)}>Pack</button>
      </div>}
    <p className="card-status" role="status">{result}</p>
  </div>;
}
