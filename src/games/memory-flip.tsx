'use client';
import { useEffect, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

const symbols=['✦','◆','☀','●','☘','☾','▲','♥','✿','⬟','☁','♫','■','⚑','⚡','♜','✚','♞'];
function shuffle(size:number) {
  const pairs=symbols.slice(0,size*size/2);
  const cards=[...pairs,...pairs];
  for(let i=cards.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}
export default function MemoryFlip({actions,round}:BoardProps) {
  const [size,setSize]=useState(4);
  const [cards,setCards]=useState<string[]>([]);
  const [open,setOpen]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [moves,setMoves]=useState(0);
  const [start,setStart]=useState(0);
  const [seconds,setSeconds]=useState(0);
  const done=cards.length>0 && matched.length===cards.length;
  useRoundResult(actions,done);
  useEffect(()=>{
    setCards(shuffle(size));setOpen([]);setMatched([]);setMoves(0);setStart(0);setSeconds(0);
  },[size,round]);
  useEffect(()=>{
    if (!start||done) return;
    const tick=()=>setSeconds(Math.floor((Date.now()-start)/1000));
    const timer=setInterval(tick,250);
    return ()=>clearInterval(timer);
  },[start,done]);
  useEffect(()=>{
    if (open.length!==2) return;
    const timer=setTimeout(()=>setOpen([]),720);
    return ()=>clearTimeout(timer);
  },[open]);
  function flip(i:number) {
    if (matched.includes(i)||open.includes(i)||open.length===2) return;
    if (!start) {setStart(Date.now());actions.play();}
    if (!open.length) {setOpen([i]);actions.beep(410);return;}
    setMoves(moves+1);
    if (cards[i]===cards[open[0]]) {
      const next=[...matched,open[0],i];
      setMatched(next);
      setOpen([]);
      actions.score(next.length*50);
      actions.beep(740);
      if(next.length===cards.length) setSeconds(Math.floor((Date.now()-start)/1000));
    } else {setOpen([open[0],i]);actions.beep(220);}
  }
  return <div className="game-content"><div className="game-options"><label>Grid <select value={size} onChange={e=>{setSize(Number(e.target.value));actions.resetScore();}}><option value="4">4 × 4</option><option value="6">6 × 6</option></select></label><span>Moves {moves}</span><span>Time {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</span></div>
    <div className="memory-board" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{cards.map((symbol,i)=>{
      const found=matched.includes(i);
      const flipped=found||open.includes(i);
      return <button key={i} className={'memory-card '+(flipped?'flipped ':'')+(found?'matched':'')} aria-label={'Card '+(i+1)+(flipped?' '+symbol:' hidden')+(found?' matched':'')} aria-disabled={found||open.includes(i)||open.length===2} onClick={()=>flip(i)}><span aria-hidden><i>?</i><b>{symbol}</b></span></button>;
    })}</div><p className="game-status" role="status">{done?'All pairs found!':matched.length/2+' of '+size*size/2+' pairs matched'}</p></div>;
}
