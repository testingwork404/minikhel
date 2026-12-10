'use client';

import { useState, type ReactNode } from 'react';
import { gamePath, games, type Game } from '@/data/games';
import { adUnit } from '@/lib/ads';
import { randomGame, rememberGame } from '@/lib/discovery';
import { activeStreak, useProfile } from './profile';
import AdSlot from './ad-slot';
import ChessPiece from './chess-piece';
import GameJump from './game-jump';

const filters = ['All', 'Puzzle', 'Arcade', '2-Player', 'Cards'] as const;

const artwork = {
  '2048': <div className="art-tiles">{[2,4,8,16].map(n => <b key={n}>{n}</b>)}</div>,
  snake: <div className="art-snake">{[0,1,2,7,12,13,14,15].map(n => <b key={n} style={{gridArea: (Math.floor(n/5)+1)+' / '+(n%5+1)}}/>)}<i/></div>,
  'tic-tac-toe': <div className="art-tic">{['×','','○','','×','','○','','×'].map((n,i) => <b key={i}>{n}</b>)}</div>,
  'memory-flip': <div className="art-memory"><b>✦</b><b>?</b><b>♦</b></div>,
  'brick-breaker': <div className="art-brick">{Array.from({length:12},(_,i) => <b key={i}/>)}<i/><em/></div>,
  'dots-and-boxes': <div className="art-dots"><b/><i/></div>,
  sudoku: <div className="art-sudoku">{['1','','','4','','3','2','','','1','4','','4','','','2'].map((n,i)=><b key={i}>{n}</b>)}</div>,
  wordle: <div className="art-word">{Array.from('WORDS').map((n,i)=><b key={i}>{n}</b>)}</div>,
  'flappy-bird': <div className="art-flight"><b/><i/><em/></div>,
  'connect-4': <div className="art-connect">{Array.from({length:20},(_,i)=><b key={i} data-disc={[1,7,13,19].includes(i)?1:[8,14,17,18].includes(i)?2:0}/>)}</div>,
  'speed-tap': <div className="art-reflex"><b>1</b><b>2</b><b>3</b><b>4</b></div>,
  minesweeper: <div className="art-minefield">{['1','2','⚑','1','✹','2','1','1','1'].map((cell,i)=><b key={i}>{cell}</b>)}</div>,
  'word-scramble': <div className="art-word art-scramble">{Array.from('MIXUP').map((letter,i)=><b key={i}>{letter}</b>)}</div>,
  'rock-paper-scissors': <div className="art-hands">{['✊','✋','✌️'].map(hand=><b key={hand}>{hand}</b>)}</div>,
  solitaire: <div className="art-playing art-klondike"><b>A<span>♦</span></b></div>,
  'spider-solitaire': <div className="art-playing art-spider"><b>K</b><b>Q</b><b>J<span>♣</span></b></div>,
  freecell: <div className="art-playing art-freecell"><b>♣</b><i/><i/><b>♦</b></div>,
  'high-low': <div className="art-playing art-high-low"><b>↑</b><b>↓</b></div>,
  'call-break': <div className="art-playing art-call-break"><i/><b>♠</b></div>,
  'teen-patti-practice': <div className="art-playing art-teen-patti"><b>7</b><b>7</b><b>7</b></div>,
  chess: <div className="art-chess"><ChessPiece type="n" color="w"/></div>,
} satisfies Record<Exclude<Game, {icon: string}>['slug'], ReactNode>;

const boardArtwork = {
  beads: <div className="art-board-beads"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>,
  dice: <div className="art-board-die">⚄</div>,
  mills: <div className="art-board-mills"><i/><i/><i/></div>,
  align: <div className="art-board-align"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>,
} satisfies Record<Extract<Game, {icon: string}>['icon'], ReactNode>;

export default function Dashboard() {
  const { profile } = useProfile();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof filters)[number]>('All');
  const visible = games.filter(game => (category === 'All' || category === game.category) && (game.title+' '+game.description).toLowerCase().includes(query.trim().toLowerCase()));
  const recent = profile.recent.flatMap(play=>{
    const game = games.find(candidate=>candidate.slug===play.slug);
    return game ? [{game,play}] : [];
  });

  function surprise() {
    const game = randomGame(recent[0]?.game.slug);
    rememberGame(game.slug);
    window.location.assign(gamePath(game.slug));
  }

  return <main className="frame dashboard">
    <section className="hero"><div><div className="eyebrow"><span/> THE MINI ARCADE</div><h1>Small games.<br/><em>Big fun.</em></h1><p>{games.length} games for a quick puzzle, an arcade run, or a match with a friend.</p><a href="#games" className="primary">Explore games <span aria-hidden>↘</span></a></div><div className="hero-art" aria-hidden><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="spark spark-one">✦</div><div className="spark spark-two">✧</div><div className="spark spark-three">✦</div><div className="controller"><div className="controller-cross"/><div className="controller-hole"/><div className="controller-buttons"><i/><i/></div><div className="controller-lines"/></div></div></section>
    <aside className="streak"><span className="streak-icon" aria-hidden>🔥</span><div><strong>Daily streak</strong><p>{profile.badges.length ? 'Badges · '+profile.badges.join(' · ') : 'Play a game today to start your streak.'}</p></div><b>{activeStreak(profile)} {activeStreak(profile) === 1 ? 'day' : 'days'}</b></aside>
    <AdSlot placement="top-banner"/>
    {recent.length>0 && <section className="recent-games" aria-labelledby="recently-played">
      <h2 id="recently-played">Recently Played</h2>
      <ul className="game-jump-list">{recent.map(({game,play})=><li key={game.slug}><GameJump game={game} score={play.score} playedAt={play.playedAt}/></li>)}</ul>
    </section>}
    <section id="games" className="catalog"><div className="catalog-head"><div><h2>Game library</h2><p>Pick a game and get playing.</p></div>
      <div className="discovery-tools">
        <label className="search"><span aria-hidden>⌕</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search games" aria-label="Search games"/></label>
        <button className="primary discover-random" onClick={surprise}>Random Game <span aria-hidden>↗</span></button>
      </div>
    </div>
      <div className="filters" aria-label="Filter games">{filters.map(f => <button key={f} aria-pressed={f===category} onClick={()=>setCategory(f)}>{f}</button>)}</div>
      {!visible.length && <p role="status" className="empty">No games match your search.</p>}
      <div className={adUnit('sidebar')?'catalog-ad-layout':undefined}>
        <div className="cards">{visible.map(game => <a key={game.slug} className="card" href={gamePath(game.slug)}><div className={'art art-'+game.color} aria-hidden>{'icon' in game ? boardArtwork[game.icon] : artwork[game.slug]}</div><div className="card-copy"><span className={'badge badge-'+game.color}>{game.category}</span><h3>{game.title}</h3><p>{game.description}</p><div className="card-bottom"><span>Best <strong>{profile.best[game.slug] ?? '—'}</strong></span><span className="card-arrow" aria-hidden>↗</span></div></div></a>)}</div>
        <AdSlot placement="sidebar"/>
      </div>
    </section>
  </main>;
}
