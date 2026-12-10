'use client';

import { useEffect, useState } from 'react';
import PlayingCard from '@/components/cards/playing-card';
import { aceHigh, createDeck, readCardRecord, saveCardRecord, shuffle, suits, type Card } from '@/lib/cards';
import { legalCallBreakCards, trickWinner } from '@/lib/card-showdowns';
import type { BoardProps } from './types';

const players = ['You', 'Bot 1', 'Bot 2', 'Bot 3'];
const rounds = 5;
type Play = { player: number; card: Card };
type RoundScore = { bids: number[]; tricks: number[]; points: number[] };

function deal() {
  const deck = shuffle(createDeck());
  return players.map((_, index) => deck.slice(index * 13, index * 13 + 13)
    .sort((a, b) => suits.indexOf(a.suit) - suits.indexOf(b.suit) || aceHigh(a) - aceHigh(b)));
}

function botBid(hand: Card[]) {
  const strong = hand.filter(card => card.suit === 'spades' && card.rank >= 10 || aceHigh(card) === 14).length;
  return Math.max(1, strong + Math.floor(hand.filter(card => card.suit === 'spades' && card.rank > 1 && card.rank < 10).length / 3));
}

function botPlay(hand: Card[], trick: Card[], needsTricks: boolean) {
  const choices = legalCallBreakCards(hand, trick);
  const byStrength = [...choices].sort((a, b) =>
    (Number(a.suit === 'spades') - Number(b.suit === 'spades')) * 14 + aceHigh(a) - aceHigh(b));
  return !trick.length && needsTricks ? byStrength.at(-1)! : byStrength[0];
}

export default function CallBreak({ actions }: BoardProps) {
  const [hands, setHands] = useState<Card[][]>([]);
  const [trick, setTrick] = useState<Play[]>([]);
  const [taken, setTaken] = useState([0, 0, 0, 0]);
  const [bids, setBids] = useState<number[]>([]);
  const [bid, setBid] = useState(2);
  const [leader, setLeader] = useState(0);
  const [history, setHistory] = useState<RoundScore[]>([]);
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState('Choose your bid for this round.');
  const [wins, setWins] = useState(0);
  const [best, setBest] = useState(0);
  const total = players.map((_, index) => history.reduce((sum, round) => sum + round.points[index], 0));
  const turn = (leader + trick.length) % players.length;
  const trickCards = trick.map(play => play.card);
  const legal = hands.length && bids.length && !complete && trick.length < 4 && turn === 0
    ? legalCallBreakCards(hands[0], trickCards) : [];

  useEffect(() => {
    setHands(deal());
    setWins(readCardRecord('call-break-wins'));
    setBest(readCardRecord('call-break-best') / 10);
  }, []);

  function playCard(player: number, card: Card) {
    setHands(hands.map((hand, index) => index === player ? hand.filter(item => item.id !== card.id) : hand));
    setTrick([...trick, { player, card }]);
    setMessage('');
    actions.beep(390);
  }

  useEffect(() => {
    if (!bids.length || complete) return;
    if (trick.length === 4) {
      const timer = window.setTimeout(() => {
        const winner = trick[trickWinner(trickCards)].player;
        const counts = taken.map((count, index) => count + Number(index === winner));
        setTaken(counts);
        setMessage(winner === 0 ? 'You won the trick.' : `${players[winner]} won the trick.`);
        if (winner === 0) actions.beep(680);
        if (hands[0].length) {
          setLeader(winner);
          setTrick([]);
          return;
        }
        const points = bids.map((value, index) => counts[index] < value ? -10 * value : 10 * value + counts[index] - value);
        const totals = total.map((value, index) => value + points[index]);
        setHistory([...history, { bids, tricks: counts, points }]);
        setComplete(true);
        actions.score(totals[0] / 10);
        if (history.length + 1 !== rounds) return;
        const top = Math.max(...totals);
        const winners = totals.flatMap((value, index) => value === top ? [index] : []);
        const won = winners.length === 1 && winners[0] === 0;
        if (totals[0] > best * 10) {
          saveCardRecord('call-break-best', totals[0]);
          setBest(totals[0] / 10);
        }
        if (won) {
          saveCardRecord('call-break-wins', wins + 1);
          setWins(wins + 1);
          actions.beep(880);
        }
        setMessage(won ? 'You won the match!' : winners.includes(0) ? 'You tied for first place.'
          : `${winners.map(index => players[index]).join(' and ')} ${winners.length === 1 ? 'wins' : 'tie for first place'}.`);
        actions.shareDetails(`${formatScore(totals[0])} points over five rounds${won ? ' · Match won' : ''}`);
        actions.result({});
      }, 750);
      return () => window.clearTimeout(timer);
    }
    if (turn === 0) return;
    const timer = window.setTimeout(() => playCard(turn, botPlay(hands[turn], trickCards, taken[turn] < bids[turn])), 300);
    return () => window.clearTimeout(timer);
    // Turn progression follows the current trick. Shell and profile renders must not restart the turn timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bids, complete, trick, turn]);

  function startRound() {
    if (!history.length) actions.play();
    setBids([bid, ...hands.slice(1).map(botBid)]);
    setMessage('');
    actions.beep(440);
  }

  function nextRound() {
    setHands(deal());
    setTaken([0, 0, 0, 0]);
    setTrick([]);
    setBids([]);
    setLeader(history.length % players.length);
    setComplete(false);
    setMessage('Choose your bid for this round.');
  }

  return <div className="card-board">
    <div className="card-stats">
      <span>Round <strong>{Math.min(rounds, history.length + Number(!complete))}/{rounds}</strong></span>
      <span>Trump <strong>♠ Spades</strong></span>
      <span>Best match <strong>{best || '—'}</strong></span>
      <span>Match wins <strong>{wins}</strong></span>
    </div>
    {!bids.length && <div className="card-row">
      <label htmlFor="call-break-bid">Tricks to bid</label>
      <select id="call-break-bid" className="button" value={bid} onChange={event => setBid(Number(event.target.value))}>
        {Array.from({ length: 13 }, (_, index) => <option key={index}>{index + 1}</option>)}
      </select>
      <button className="primary" disabled={!hands.length} onClick={startRound}>Confirm bid</button>
    </div>}
    <div className="card-row" aria-label="Current trick">
      {players.map((player, index) => <div className="card-slot" key={player}>
        <PlayingCard card={trick.find(play => play.player === index)?.card} placeholder="·"/>
        <strong>{player}</strong>
        {bids.length > 0 && <span>{taken[index]} / {bids[index]} tricks</span>}
      </div>)}
    </div>
    <div className="card-hand" aria-label="Your hand">
      {hands[0]?.map(card => bids.length ? <PlayingCard key={card.id} card={card}
        disabled={!legal.includes(card)} onClick={() => { if (legal.includes(card)) playCard(0, card); }}/>
        : <PlayingCard key={card.id} card={card}/>)}
    </div>
    <p className="card-status" role="status">{message}{!complete && bids.length > 0 && trick.length < 4 &&
      (turn === 0 ? ' Your turn.' : ` ${players[turn]} is playing.`)}</p>
    {complete && history.length < rounds && <button className="primary" onClick={nextRound}>Next round</button>}
    {!!history.length && <div className="card-scroll">
      <table className="card-score-table">
        <caption>Scorecard · points (tricks / bid)</caption>
        <thead><tr><th scope="col">Round</th>{players.map(player => <th scope="col" key={player}>{player}</th>)}</tr></thead>
        <tbody>{history.map((row, index) => <tr key={index}><th scope="row">{index + 1}</th>
          {row.points.map((points, player) => <td key={player}>{formatScore(points)} ({row.tricks[player]}/{row.bids[player]})</td>)}</tr>)}</tbody>
        <tfoot><tr><th scope="row">Total</th>{total.map((points, index) => <td key={index}>{formatScore(points)}</td>)}</tr></tfoot>
      </table>
    </div>}
  </div>;
}

function formatScore(tenths: number) {
  return (tenths / 10).toFixed(1);
}
