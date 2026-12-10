'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { gamePath, type Game } from '@/data/games';
import { nextGames, rememberGame } from '@/lib/discovery';
import { activeStreak, recordRecentPlay, recordRecentScore, recordPlay, useProfile } from './profile';
import AdSlot from './ad-slot';
import GameJump from './game-jump';

export type Direction = 'up' | 'down' | 'left' | 'right';
type RoundResult = {replay?: () => void};
export type GameActions = { score: (value: number) => void; resetScore: (value?: number) => void; play: () => void; beep: (note?: number) => void; shareDetails: (text: string) => void; result: (result: RoundResult | null) => void };
export const directions = ['up','left','down','right'] as const;
const keys: Record<string,Direction> = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
const arrows = {up:'↑', down:'↓', left:'←', right:'→'};

let audio: AudioContext | undefined;
function unlockAudio() {
  if (!window.AudioContext) return;
  try { audio ??= new AudioContext(); if (audio.state === 'suspended') void audio.resume().catch(() => {}); } catch {}
}

export function useDirections(action: (direction: Direction) => void) {
  const latest = useRef(action);
  useEffect(() => { latest.current = action; }, [action]);
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable)) return;
      const direction = keys[event.key] || keys[event.key.toLowerCase()];
      if (!direction) return;
      event.preventDefault();
      latest.current(direction);
    }
    function pad(event: Event) { latest.current((event as CustomEvent<Direction>).detail); }
    window.addEventListener('keydown',keyboard);
    window.addEventListener('minikhel-direction',pad);
    return () => {
      window.removeEventListener('keydown',keyboard);
      window.removeEventListener('minikhel-direction',pad);
    };
  }, []);
}

export default function GameShell({game, children}: {game:Game; children:(actions:GameActions, round:number)=>ReactNode}) {
  const { profile, update } = useProfile();
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const [pad, setPad] = useState<boolean | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState('');
  const [shareText, setShareText] = useState('');
  const [details, setDetails] = useState('');
  const [result, setResult] = useState<RoundResult | null>(null);
  const [hasFinished, setHasFinished] = useState(false);
  const arena = useRef<HTMLDivElement>(null);
  const playedAt = useRef<number | null>(null);
  const scoreValue = useRef(0);
  const ended = useRef(false);
  const best = profile.best[game.slug] ?? 0;
  const streak = activeStreak(profile);
  const muted = useRef(profile.muted);
  useEffect(() => { muted.current = profile.muted; }, [profile.muted]);
  useEffect(() => {rememberGame(game.slug);},[game.slug]);

  const play = useCallback(() => {
    unlockAudio();
    if (playedAt.current !== null && !ended.current) {
      update(recordPlay);
      return;
    }
    const started = Date.now();
    playedAt.current = started;
    ended.current = false;
    update(p=>recordRecentPlay(recordPlay(p),{slug:game.slug,playedAt:started,score:scoreValue.current}));
  },[game.slug,update]);
  const showResult = useCallback((next: RoundResult | null) => {
    setResult(next);
    if (next) {
      ended.current = true;
      setHasFinished(true);
    }
  },[]);
  const updateScore = useCallback((value:number) => {
    scoreValue.current = value;
    setScore(value);
    const started = playedAt.current;
    update(p => {
      const next = started===null ? p : recordRecentScore(p,game.slug,started,value);
      if (value <= (next.best[game.slug] ?? 0)) return next;
      return {...next,best:{...next.best,[game.slug]:value},badges:[...new Set([...next.badges,'High Scorer'])]};
    });
  },[game.slug,update]);
  const resetScore = useCallback((value=0) => {
    playedAt.current = null;
    ended.current = false;
    updateScore(value);
  },[updateScore]);
  const beep = useCallback((note = 440) => {
    if (!audio || muted.current || audio.state === 'closed') return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    osc.type = 'triangle';
    osc.frequency.value = note;
    gain.gain.setValueAtTime(0.13,now);
    gain.gain.exponentialRampToValueAtTime(0.001,now+0.13);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now+0.14);
  },[]);

  useEffect(() => {
    function change() { setFullscreen(document.fullscreenElement === arena.current); }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setExpanded(false); }
    document.addEventListener('fullscreenchange',change);
    window.addEventListener('keydown',escape);
    return () => { document.removeEventListener('fullscreenchange',change); window.removeEventListener('keydown',escape); };
  },[]);
  async function toggleFullscreen() {
    if (expanded) { setExpanded(false); return; }
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    try {
      if (!arena.current?.requestFullscreen) { setExpanded(true); return; }
      await arena.current.requestFullscreen();
    } catch { setExpanded(true); }
  }
  function scoreMessage(origin: string) {
    return [
      '🕹️ '+game.title+' · MiniKhel',
      '🎯 Score: '+score+' · 🏆 Best: '+best,
      streak ? '🔥 Daily streak: '+streak+' '+(streak===1?'day':'days') : '',
      details,
      'Play on MiniKhel: '+origin+gamePath(game.slug),
    ].filter(Boolean).join('\n');
  }
  async function share() {
    const message = scoreMessage(location.origin);
    try {
      await navigator.clipboard.writeText(message);
      setShareText('');
      setNotice('Score copied. Paste it into WhatsApp or any chat.');
    } catch {
      setShareText(message);
      setNotice('Select and copy your score below.');
    }
  }
  function clearShare() {
    setNotice('');
    setShareText('');
  }
  function restart() {
    setRound(n=>n+1);
    resetScore();
    if (game.category === 'Cards' || game.slug === 'chess' || 'icon' in game) {
      setResult(null);
      setDetails('');
    }
    clearShare();
  }
  function playAgain() {
    setResult(null);
    if (!result?.replay) {restart();return;}
    clearShare();
    result.replay();
  }
  const padType = 'pad' in game ? game.pad : undefined;
  const recommendations = result ? nextGames(game,profile.recent) : [];
  const shareButton = <>
    <button className={result ? 'button' : 'primary'} onClick={share}>Share Score ↗</button>
    {(game.category === 'Cards' || game.slug === 'chess' || 'icon' in game) && <button className="button" onClick={() => {
      window.open('https://wa.me/?text=' + encodeURIComponent(scoreMessage(location.origin)), '_blank', 'noopener,noreferrer');
    }}>Share on WhatsApp ↗</button>}
  </>;
  return <main className="frame game-page">
    <a className="back" href="/#games">← Game library</a>
    <div className="game-heading"><div><span className={'badge badge-'+game.color}>{game.category}</span><h1>{game.title}</h1><p>{game.description}</p></div><div className="scores tabular-nums"><div><span>Score</span><strong>{score}</strong></div><div><span>High Score</span><strong>{best}</strong></div></div></div>
    <div ref={arena} className={'arena'+(expanded?' expanded':'')}>
      <div className="toolbar">
        <button className="button" aria-pressed={!profile.muted} onClick={()=>{unlockAudio(); update(p=>({...p,muted:!p.muted}));}}>Sound {profile.muted ? 'off' : 'on'}</button>
        <button className="button" onClick={restart}>↻ Restart</button>
        {padType && <button className="button" onClick={()=>setPad(v=>!(v ?? window.matchMedia('(any-pointer: coarse)').matches))}>Touch controls</button>}
        <button className="button" aria-pressed={expanded || fullscreen} onClick={toggleFullscreen}>{expanded || fullscreen ? 'Exit fullscreen' : '⛶ Fullscreen'}</button>
      </div>
      {children({score:updateScore,resetScore,play,beep,shareDetails:setDetails,result:showResult},round)}
      {padType && <div className={'dpad '+(pad === null ? 'auto-pad' : pad ? 'show-pad' : 'hide-pad')} aria-label="Directional controls">{directions.filter(d=>padType!=='horizontal'||d==='left'||d==='right').map(d=><button className={'button pad-'+d} key={d} aria-label={d} onClick={()=>window.dispatchEvent(new CustomEvent('minikhel-direction',{detail:d}))}>{arrows[d]}</button>)}</div>}
      <div className={'share'+(result?' has-result':'')}>
        {result ? <section className="game-result" aria-labelledby="game-results">
          <h2 id="game-results">Game results</h2>
          <dl className="result-stats tabular-nums">
            <div><dt>Final score</dt><dd>{score}</dd></div>
            <div><dt>Best score</dt><dd>{best}</dd></div>
            <div><dt>Daily streak</dt><dd>{streak} {streak===1?'day':'days'}</dd></div>
          </dl>
          {profile.badges.length>0 && <p className="result-badges">Badges · {profile.badges.join(' · ')}</p>}
          <div className="result-actions"><button className="primary" onClick={playAgain}>Play Again</button>{shareButton}</div>
          {recommendations.length>0 && <nav className="play-next" aria-labelledby="play-next">
            <h3 id="play-next">Play Next</h3>
            <ul className="game-jump-list">{recommendations.map(next=><li key={next.slug}><GameJump game={next}/></li>)}</ul>
          </nav>}
        </section> : shareButton}
        <p role="status">{notice}</p>
        {shareText && <textarea aria-label="Score to copy" readOnly value={shareText} onFocus={e=>e.target.select()}/>}
      </div>
    </div>
    <article className="instructions" aria-labelledby="how-to-play"><h2 id="how-to-play">How to Play</h2><p>{game.rules}</p><h3>Controls</h3><p>{game.controls}</p><h3>Tips</h3><p>{game.tip}</p></article>
    <AdSlot placement="below-game"/>
    {hasFinished && <AdSlot placement="game-over-modal"/>}
  </main>;
}
