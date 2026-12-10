'use client';

import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react';
import { BoardModes, useBoardSession, type BoardMode } from '@/components/board-match';
import { chooseLudoToken, legalLudoTokens, ludoCell, ludoColors, ludoFinish, ludoLanes, ludoTrack,
  moveLudoToken, newLudoGame, rollLudo, safeLudoIndex, type LudoGame } from '@/lib/ludo';
import type { BoardProps } from './types';

const squares = Array.from({length: 225}, (_, index) => [index % 15, Math.floor(index / 15)] as const);
const gridIndex = (x: number, y: number) => x + y * 15;
const track = new Map(ludoTrack.map(([x,y], index) => [gridIndex(x,y), index]));
const lanes = new Map(ludoLanes.flatMap((lane, color) => lane.map(([x,y]) => [gridIndex(x,y), color] as const)));
const dice = ['⚀','⚁','⚂','⚃','⚄','⚅'];

function yard(x: number, y: number) {
  if (y < 6) return x < 6 ? 0 : x > 8 ? 1 : undefined;
  if (y > 8) return x < 6 ? 3 : x > 8 ? 2 : undefined;
}

export default function Ludo({ actions }: BoardProps) {
  const [mode, setMode] = useState<BoardMode>('local');
  const [players, setPlayers] = useState(2);
  const [tokenCount, setTokenCount] = useState(4);
  const [game, setGame] = useState(() => newLudoGame(2,4));
  const session = useBoardSession(actions);
  const bot = mode === 'computer' && game.turn !== 0;
  const legal = legalLudoTokens(game);

  function restart(nextMode = mode, count = players, tokens = tokenCount) {
    setMode(nextMode);
    setPlayers(count);
    setTokenCount(tokens);
    setGame(newLudoGame(count, tokens));
    session.reset();
  }

  function roll() {
    if (game.ready || game.winner !== null) return;
    session.start();
    const next = rollLudo(game, 1 + Math.floor(Math.random() * 6));
    session.update(next.message, 420);
    setGame(next);
  }

  function move(token: LudoGame['tokens'][number]) {
    if (!legal.includes(token)) return;
    const next = moveLudoToken(game, token);
    const winner = next.game.winner;
    const home = next.game.tokens.filter(item => item.color === game.turn && item.progress === ludoFinish).length;
    session.update(`${next.game.message} · ${home}/${tokenCount} ${ludoColors[game.turn]} tokens home`,
      winner !== null ? 840 : next.capture ? 290 : next.home ? 620 : 460,
      winner !== null ? { score: Number(mode === 'local' || winner === 0), replay: () => restart() } : undefined);
    setGame(next.game);
  }

  const playBot = useEffectEvent(() => {
    if (!game.ready) roll();
    else {
      const token = chooseLudoToken(game);
      if (token) move(token);
    }
  });
  useEffect(() => {
    if (!bot || game.winner !== null) return;
    const timer = window.setTimeout(playBot, game.ready ? 440 : 390);
    return () => window.clearTimeout(timer);
  }, [bot, game]);

  const tokensByCell = new Map<number, LudoGame['tokens']>();
  for (const token of game.tokens) {
    if (token.progress === ludoFinish) continue;
    const cell = gridIndex(...ludoCell(token));
    const stack = tokensByCell.get(cell) ?? [];
    stack.push(token);
    tokensByCell.set(cell, stack);
  }

  return <section className="classic-board ludo-game">
    <BoardModes mode={mode} change={next => { if (next !== mode) restart(next); }}>
      <label className="board-setting">Players <select className="button" value={players}
        onChange={event => restart(mode, Number(event.target.value))}>
        {[2,3,4].map(count => <option key={count}>{count}</option>)}
      </select></label>
      <label className="board-setting">Match <select className="button" value={tokenCount}
        onChange={event => restart(mode, players, Number(event.target.value))}>
        <option value={4}>Classic · 4 tokens</option><option value={2}>Quick · 2 tokens</option>
      </select></label>
    </BoardModes>
    <div className="board-counters" aria-label="Finished tokens">{game.players.map(color => <span key={color} className="ludo-player" data-color={color}>
      <i aria-hidden/>{ludoColors[color]} <strong>{game.tokens.filter(token => token.color === color && token.progress === ludoFinish).length}/{tokenCount}</strong> home
    </span>)}</div>
    <div className="ludo-controls">
      <button type="button" className="primary" disabled={bot || game.ready || game.winner !== null} onClick={roll}>Roll dice</button>
      <span className="ludo-die" aria-label={game.die ? `Rolled ${game.die}` : 'Dice not rolled'}>{game.die ? dice[game.die - 1] : '—'}</span>
      {game.winner === null && <strong>{ludoColors[game.turn]}{bot ? ' (AI)' : ''}’s turn</strong>}
    </div>
    <p role="status">{game.message}</p>
    <div className="ludo-board" role="group" aria-label="Ludo board">
      {squares.map(([x,y], index) => {
        const ring = track.get(index);
        const safe = ring !== undefined && safeLudoIndex(ring);
        const color = yard(x,y) ?? lanes.get(index) ?? (ring !== undefined && ring % 13 === 0 ? ring / 13 : undefined);
        const stack = tokensByCell.get(index);
        return <div key={index} className="ludo-cell" data-color={color}
          data-track={ring !== undefined || lanes.has(index) || undefined} data-safe={safe || undefined}
          data-center={x === 7 && y === 7 || undefined}>
          {safe && <span aria-hidden>✦</span>}
          {stack?.map(token => <button type="button" key={`${token.color}-${token.index}`} className="ludo-token"
            data-color={token.color} data-legal={!bot && legal.includes(token) || undefined}
            style={{ '--stack': Math.ceil(Math.sqrt(stack.length)) } as CSSProperties}
            aria-label={`${ludoColors[token.color]} token ${token.index + 1}`}
            disabled={bot || !legal.includes(token)} onClick={() => move(token)}>{token.index + 1}</button>)}
        </div>;
      })}
    </div>
    {!bot && legal.length > 0 && <div className="ludo-controls" role="group" aria-label="Legal token moves">
      {legal.map(token => <button className="button" type="button" key={token.index} onClick={() => move(token)}>
        {token.progress < 0 ? 'Enter with' : 'Move'} token {token.index + 1}
      </button>)}
    </div>}
  </section>;
}
