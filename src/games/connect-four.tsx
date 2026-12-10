'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Player=1|2;
type Cell=0|Player;
const width=7,height=6;
const empty=():Cell[]=>Array(width*height).fill(0);
const order=[3,2,4,1,5,0,6];
const lines:number[][]=[];
for(let row=0;row<height;row++) for(let col=0;col<width;col++) {
  for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    const lastRow=row+3*dr,lastCol=col+3*dc;
    if(lastRow>=height||lastCol<0||lastCol>=width) continue;
    lines.push(Array.from({length:4},(_,i)=>(row+i*dr)*width+col+i*dc));
  }
}
function winningLine(board:Cell[]) {
  return lines.find(line=>board[line[0]] && line.every(i=>board[i]===board[line[0]]));
}
function dropIndex(board:Cell[],col:number) {
  for(let row=height-1;row>=0;row--) if(!board[row*width+col]) return row*width+col;
  return -1;
}
function drop(board:Cell[],col:number,player:Player) {
  const next=[...board];
  const index=dropIndex(board,col);
  if(index>=0) next[index]=player;
  return next;
}
function evaluate(board:Cell[],player:Player,depth:number):number {
  const win=winningLine(board);
  if(win) return board[win[0]]===2?10000+depth:-10000-depth;
  const moves=order.filter(col=>!board[col]);
  if(!moves.length) return 0;
  if(depth===0) {
    return lines.reduce((score,line)=>{
      const one=line.filter(i=>board[i]===1).length;
      const two=line.filter(i=>board[i]===2).length;
      return score+(one&&two?0:two?[0,2,9,36][two]:-[0,2,9,40][one]);
    },0);
  }
  const scores=moves.map(col=>evaluate(drop(board,col,player),player===1?2:1,depth-1));
  return player===2?Math.max(...scores):Math.min(...scores);
}
function choose(board:Cell[]) {
  const moves=order.filter(col=>!board[col]);
  const scored=moves.map(col=>({col,value:evaluate(drop(board,col,2),1,3)}));
  return scored.reduce((best,move)=>move.value>best.value?move:best,scored[0]).col;
}
const initialTally={one:0,two:0,draws:0};

export default function ConnectFour({actions,round}:BoardProps) {
  const [board,setBoard]=useState(empty);
  const [player,setPlayer]=useState<Player>(1);
  const [mode,setMode]=useState('local');
  const [tally,setTally]=useState(initialTally);
  const [preview,setPreview]=useState<number>();
  const line=winningLine(board);
  const winner=line && board[line[0]];
  const draw=!winner && board.every(Boolean);
  const aiTurn=mode==='ai' && player===2;
  const locked=Boolean(winner || draw || aiTurn);

  function resetBoard() {setBoard(empty());setPlayer(1);setPreview(undefined);}
  useRoundResult(actions,Boolean(winner||draw),resetBoard);
  useEffect(()=>{resetBoard();setTally(initialTally);},[round]);

  function move(col:number,cpu=false) {
    if(winner||draw||(aiTurn&&!cpu)||board[col]) return;
    if(!cpu) actions.play();
    const next=drop(board,col,player);
    setBoard(next);
    const line=winningLine(next);
    actions.beep(line?760:player===1?365:510);
    if(line) {
      const result=player===1?{...tally,one:tally.one+1}:{...tally,two:tally.two+1};
      setTally(result);
      actions.score(mode==='local'?Math.max(result.one,result.two):result.one);
    } else if(next.every(Boolean)) setTally({...tally,draws:tally.draws+1});
    else setPlayer(player===1?2:1);
  }
  const playAi=useEffectEvent(()=>move(choose(board),true));
  useEffect(()=>{
    if(!aiTurn||winner||draw) return;
    const timer=setTimeout(()=>playAi(),260);
    return ()=>clearTimeout(timer);
  },[aiTurn,winner,draw,board,round]);
  const keyboard=useEffectEvent((e:KeyboardEvent)=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLElement && e.target.isContentEditable)) return;
    if(/^[1-7]$/.test(e.key)) {e.preventDefault();move(Number(e.key)-1);}
  });
  useEffect(()=>{
    const listener=(e:KeyboardEvent)=>keyboard(e);
    window.addEventListener('keydown',listener);
    return ()=>window.removeEventListener('keydown',listener);
  },[]);

  return <div className="game-content">
    <div className="game-options"><label>Mode <select value={mode} onChange={e=>{setMode(e.target.value);resetBoard();setTally(initialTally);actions.resetScore();}}><option value="local">Pass &amp; Play</option><option value="ai">Smart AI</option></select></label><button className="button" onClick={resetBoard}>New round</button></div>
    <div className="connect-board" aria-label="Connect 4 board" onPointerLeave={()=>setPreview(undefined)}>
      {Array.from({length:width},(_,col)=><button key={col} aria-label={'Drop in column '+(col+1)+(board[col]?', full':'')} aria-disabled={locked||Boolean(board[col])} onClick={()=>move(col)}
        onPointerEnter={()=>setPreview(col)} onFocus={()=>setPreview(col)} onBlur={()=>setPreview(undefined)}>
        {Array.from({length:height},(_,row)=>{
          const index=row*width+col;
          const ghost=!locked && preview===col && dropIndex(board,col)===index;
          return <span key={index} className={'connect-disc '+(line?.includes(index)?'winning-disc':'')} data-player={board[index]|| (ghost?player:undefined)} data-preview={ghost} aria-hidden/>;
        })}
      </button>)}
    </div>
    <p className="game-status" role="status">{winner?(mode==='ai'&&winner===2?'Smart AI':'Player '+winner)+' wins!':draw?'Draw!':aiTurn?'AI is thinking…':'Player '+player+' to play'}</p>
    <div className="session">P1 {tally.one}<span>Draws {tally.draws}</span>{mode==='ai'?'AI':'P2'} {tally.two}</div>
  </div>;
}
