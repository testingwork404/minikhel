'use client';

import { useEffect, useState } from 'react';
import { useProfile } from '@/components/profile';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Size = 4|6;
const numbers = (n:number) => Array.from({length:n},(_,i)=>i+1);
function shuffle<T>(list:T[]) {
  const result = [...list];
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function solveCount(board:number[], size:Size):number {
  const cols=size/2;
  let target=-1;
  let candidates:number[]=[];
  for (let i=0;i<board.length;i++) {
    if (board[i]) continue;
    const r=Math.floor(i/size),c=i%size;
    const options=numbers(size).filter(n=>!board.some((value,j)=>{
      const row=Math.floor(j/size),col=j%size;
      return value===n && (r===row || c===col || (Math.floor(r/2)===Math.floor(row/2) && Math.floor(c/cols)===Math.floor(col/cols)));
    }));
    if (!options.length) return 0;
    if (target<0 || options.length<candidates.length) {target=i;candidates=options;}
    if (options.length===1) break;
  }
  if (target<0) return 1;
  let count=0;
  for (const value of candidates) {
    board[target]=value;
    count+=solveCount(board,size);
    if (count>=2) break;
  }
  board[target]=0;
  return count;
}
function makePuzzle(size:Size) {
  const cols=size/2;
  const values=shuffle(numbers(size));
  const rows=shuffle(numbers(size/2)).flatMap(band=>shuffle([0,1]).map(r=>(band-1)*2+r));
  const columns=shuffle([0,1]).flatMap(stack=>shuffle(numbers(cols)).map(c=>stack*cols+c-1));
  const solved=rows.flatMap(r=>columns.map(c=>values[(c+r%2*cols+Math.floor(r/2))%size]));
  const clues=[...solved];
  let remove=size===4?9:20;
  for (const i of shuffle(numbers(solved.length).map(n=>n-1))) {
    clues[i]=0;
    if (solveCount(clues,size)!==1) clues[i]=solved[i];
    else if (--remove===0) break;
  }
  return {solved,clues};
}
function format(seconds:number) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
export default function Sudoku({actions,round}:BoardProps) {
  const {profile,update}=useProfile();
  const [size,setSize]=useState<Size>(4);
  const [puzzle,setPuzzle]=useState<ReturnType<typeof makePuzzle>>();
  const [values,setValues]=useState<number[]>([]);
  const [notes,setNotes]=useState<Record<number,number[]>>({});
  const [selected,setSelected]=useState(0);
  const [pencil,setPencil]=useState(false);
  const [hints,setHints]=useState(0);
  const [checked,setChecked]=useState(false);
  const [start,setStart]=useState<number>();
  const [seconds,setSeconds]=useState(0);
  const [done,setDone]=useState(false);
  useRoundResult(actions,done);
  useEffect(()=>{
    const next=makePuzzle(size);
    setPuzzle(next);setValues([...next.clues]);setSelected(next.clues.indexOf(0));setNotes({});
    setPencil(false);setHints(0);setChecked(false);setStart(undefined);setSeconds(0);setDone(false);
  },[size,round]);
  useEffect(()=>{
    if (!start || done) return;
    const timer=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),250);
    return ()=>clearInterval(timer);
  },[start,done]);
  const mistakes=puzzle ? values.filter((v,i)=>v && v!==puzzle.solved[i]).length : 0;

  function edit(index:number,value:number,hint=false) {
    if (!puzzle || done || puzzle.clues[index] || index<0) return;
    const now=Date.now();
    actions.play();
    if (!start) setStart(now);
    setChecked(false);
    if (pencil && value && !hint) {
      if (values[index]) return;
      const prior=notes[index]||[];
      setNotes({...notes,[index]:prior.includes(value)?prior.filter(n=>n!==value):[...prior,value].sort()});
      actions.beep(330);
      return;
    }
    const next=values.map((n,i)=>i===index?value:n);
    const totalHints=hints+Number(hint);
    setValues(next);
    setNotes({...notes,[index]:[]});
    if (hint) setHints(totalHints);
    const complete=next.every((n,i)=>n===puzzle.solved[i]);
    if (!complete) {actions.beep(400);return;}
    const elapsed=Math.max(1,Math.floor((now-(start??now))/1000));
    setSeconds(elapsed);
    setDone(true);
    actions.score(Math.max(10,(size===4?1000:2000)-elapsed-totalHints*125));
    if (!totalHints) update(p=>p.sudokuTimes[size] && p.sudokuTimes[size]<=elapsed ? p : {...p,sudokuTimes:{...p.sudokuTimes,[size]:elapsed}});
    actions.beep(790);
  }
  function hint() {
    if (!puzzle || done) return;
    const index=values[selected]!==puzzle.solved[selected] ? selected : values.findIndex((v,i)=>v!==puzzle.solved[i]);
    if (index>=0) {setSelected(index);edit(index,puzzle.solved[index],true);}
  }

  return <div className="game-content sudoku-game"><div className="game-options">
    <label>Grid <select value={size} onChange={e=>{setSize(Number(e.target.value) as Size);actions.resetScore();}}><option value="4">4 × 4</option><option value="6">6 × 6</option></select></label>
    <span>Time {format(seconds)}</span><span>Best time {profile.sudokuTimes[size] ? format(profile.sudokuTimes[size]) : '—'}</span>
  </div>
    <div className="sudoku-board" style={{gridTemplateColumns:'repeat('+size+',1fr)'}} aria-label="Sudoku board">
      {values.map((value,i)=>{
        const row=Math.floor(i/size),col=i%size;
        const clue=puzzle?.clues[i];
        const wrong=checked && Boolean(value) && value!==puzzle?.solved[i];
        return <button key={i} aria-label={'Row '+(row+1)+', column '+(col+1)+', '+(value || ((notes[i]?.length ? 'notes '+notes[i].join(', ') : 'empty')))+(clue?', given':'')+(wrong?', incorrect':'')}
          aria-pressed={i===selected} data-clue={Boolean(clue)} data-wrong={wrong} data-box-right={col% (size/2)===size/2-1 && col!==size-1} data-box-bottom={row%2===1 && row!==size-1}
          onFocus={()=>setSelected(i)} onClick={()=>setSelected(i)}
          onKeyDown={e=>{
            const offsets:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-size,ArrowDown:size};
            if (e.key in offsets) {
              e.preventDefault();
              const next=(i+offsets[e.key]+values.length)%values.length;
              e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
            } else if (/^[1-6]$/.test(e.key) && Number(e.key)<=size) edit(i,Number(e.key));
            else if (e.key==='Backspace'||e.key==='Delete'||e.key==='0') {e.preventDefault();edit(i,0);}
          }}>
          {value || (notes[i]?.length ? <small>{notes[i].join(' ')}</small> : '')}
        </button>;
      })}
    </div>
    <div className="number-pad" aria-label="Number pad">{numbers(size).map(n=><button className="button" key={n} disabled={done} onClick={()=>edit(selected,n)}>{n}</button>)}<button className="button" disabled={done} onClick={()=>edit(selected,0)}>Clear</button></div>
    <div className="game-options"><button className="button" aria-pressed={pencil} onClick={()=>setPencil(!pencil)}>Pencil {pencil?'on':'off'}</button><button className="button" disabled={done} onClick={()=>setChecked(true)}>Check</button><button className="button" disabled={done} onClick={hint}>Hint{hints>0?' ('+hints+')':''}</button></div>
    <p className="game-status" role="status">{done?'Puzzle solved!':checked?mistakes?mistakes+' incorrect '+(mistakes===1?'entry':'entries')+'.':'All filled entries are correct.':'Fill each row, column, and box.'}</p>
  </div>;
}
