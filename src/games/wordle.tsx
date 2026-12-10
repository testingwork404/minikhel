'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { answers, validWords } from '@/data/word-list';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Mark = 0|1|2;
const colors=['absent','present','correct'];
const emoji=['⬛','🟨','🟩'];
const keys=['qwertyuiop','asdfghjkl','zxcvbnm'];
const attemptLimit=6;
const storageKey='minikhel-wordle-daily-v1';
const utcDay=()=>Math.floor(Date.now()/86400000);
function answerFor(day:number) {
  return answers[((day*97)%answers.length+answers.length)%answers.length];
}
function evaluate(guess:string,answer:string) {
  const marks:Mark[]=[0,0,0,0,0];
  const remaining:Record<string,number>={};
  for(let i=0;i<5;i++){
    if (guess[i]===answer[i]) marks[i]=2;
    else remaining[answer[i]]=(remaining[answer[i]]??0)+1;
  }
  for(let i=0;i<5;i++){
    if(marks[i]===2 || !remaining[guess[i]]) continue;
    marks[i]=1;
    remaining[guess[i]]--;
  }
  return marks;
}
function savedGuesses(day:number):string[] {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved?.day===day && Array.isArray(saved.guesses)) return saved.guesses.filter((word:unknown)=>typeof word==='string' && validWords.has(word)).slice(0,attemptLimit);
  } catch {}
  return [];
}
export default function Wordle({actions,round}:BoardProps) {
  const [mode,setMode]=useState('daily');
  const [day,setDay]=useState<number>();
  const [answer,setAnswer]=useState('');
  const [guesses,setGuesses]=useState<string[]>([]);
  const [entry,setEntry]=useState('');
  const [message,setMessage]=useState('');
  const won=Boolean(answer && guesses.includes(answer));
  const ended=won||guesses.length===attemptLimit;
  const [randomRound,setRandomRound]=useState(0);
  useRoundResult(actions,ended,()=>{
    if (mode==='daily') setMode('random');
    else setRandomRound(n=>n+1);
  });
  const rows=answer ? guesses.map(word=>evaluate(word,answer)) : [];

  useEffect(()=>{
    const check=()=>setDay(utcDay());
    check();
    const interval=setInterval(check,1000);
    return ()=>clearInterval(interval);
  },[]);
  const syncRound=useEffectEvent(()=>{
    if (day===undefined) return;
    const previous=mode==='daily' ? savedGuesses(day) : [];
    const choices=answers.filter(item=>item!==answer);
    const word=mode==='daily' ? answerFor(day) : choices[Math.floor(Math.random()*choices.length)];
    setAnswer(word);setGuesses(previous);setEntry('');setMessage('');
    actions.resetScore(previous.includes(word)?(7-previous.length)*100:0);
  });
  useEffect(()=>{syncRound();},[mode,round,day,randomRound]);

  const details=guesses.length && answer ? [ (mode==='daily'?'Daily '+new Date((day??0)*86400000).toISOString().slice(0,10):'Random')+' · '+(won?guesses.length:ended?'X':guesses.length)+'/6', ...rows.map(row=>row.map(mark=>emoji[mark]).join('')) ].join('\n') : '';
  const {shareDetails}=actions;
  useEffect(()=>{shareDetails(details);return ()=>shareDetails('');},[details,shareDetails,round]);

  function press(key:string) {
    if (!answer || ended) return;
    if (key==='Backspace') {setEntry(entry.slice(0,-1));setMessage('');return;}
    if (key==='Enter') {
      if (entry.length!==5) {setMessage('Enter five letters.');return;}
      if (!validWords.has(entry)) {setMessage('That word is outside the MiniKhel dictionary.');return;}
      const next=[...guesses,entry];
      actions.play();
      setGuesses(next);setEntry('');setMessage('');
      if (mode==='daily') try {localStorage.setItem(storageKey,JSON.stringify({day,guesses:next}));} catch {}
      if (entry===answer) actions.score((7-next.length)*100);
      actions.beep(entry===answer?780:430);
      return;
    }
    if (/^[a-z]$/.test(key) && entry.length<5) {
      actions.play();setEntry(entry+key);setMessage('');
    }
  }
  const keyboard=useEffectEvent((e:KeyboardEvent)=>{
    if (e.altKey||e.ctrlKey||e.metaKey||e.isComposing || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLElement && e.target.isContentEditable)) return;
    if (e.key==='Enter' && e.target instanceof HTMLButtonElement) return;
    const key=e.key.length===1 ? e.key.toLowerCase() : e.key;
    if (key==='Backspace'||key==='Enter'||/^[a-z]$/.test(key)) {e.preventDefault();press(key);}
  });
  useEffect(()=>{
    const listener=(e:KeyboardEvent)=>keyboard(e);
    window.addEventListener('keydown',listener);
    return ()=>window.removeEventListener('keydown',listener);
  },[]);

  const ranked:Record<string,Mark>={};
  rows.forEach((row,i)=>row.forEach((mark,j)=>{
    const letter=guesses[i][j];
    if (ranked[letter]===undefined || ranked[letter]<mark) ranked[letter]=mark;
  }));
  const renderKey=(key:string,label=key)=> <button key={key} className="word-key" data-mark={colors[ranked[key]]} aria-label={ranked[key]===undefined?label:label+', '+colors[ranked[key]]} onClick={()=>press(key)}>{label}</button>;
  return <div className="game-content">
    <div className="game-options"><label>Mode <select value={mode} onChange={e=>setMode(e.target.value)}><option value="daily">Daily word</option><option value="random">Random word</option></select></label><span>{guesses.length} / 6 guesses</span></div>
    <div className="word-board" aria-label="Wordle grid">{Array.from({length:attemptLimit},(_,i)=>{
      const word=guesses[i] ?? (i===guesses.length?entry:'');
      return Array.from({length:5},(_,j)=>{
        const mark=rows[i]?.[j];
        return <span key={i*5+j} className="word-tile" data-mark={mark===undefined?undefined:colors[mark]} aria-label={word[j]?word[j]+(mark===undefined?'':', '+colors[mark]):'Empty'}>{word[j]}</span>;
      });
    })}</div>
    <p className="game-status" role="status">{message || (won?'Solved in '+guesses.length+(guesses.length===1?' guess!':' guesses!'):ended?'The word was '+answer.toUpperCase()+'.':'Enter a five-letter word.')}</p>
    <div className="word-keys" aria-label="Wordle keyboard">{keys.map((row,i)=><div key={row}>{i===2&&renderKey('Enter','Enter')}{Array.from(row).map(letter=>renderKey(letter))}{i===2&&renderKey('Backspace','Delete')}</div>)}</div>
  </div>;
}
