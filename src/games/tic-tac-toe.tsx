'use client';
import { useEffect, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Mark = 'X'|'O';
type Cell = Mark|null;
const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const blank = ():Cell[] => Array(9).fill(null);
const win = (board:Cell[]) => lines.find(([a,b,c])=>board[a] && board[a]===board[b] && board[b]===board[c]);
const available = (board:Cell[]) => board.flatMap((cell,i)=>cell?[]:[i]);
const place = (board:Cell[],i:number,mark:Mark) => board.map((cell,j)=>i===j?mark:cell);
function minimax(board:Cell[],mark:Mark,depth:number):number {
  const line = win(board);
  if (line) return board[line[0]]==='O'?10-depth:depth-10;
  const empty=available(board);
  if (!empty.length) return 0;
  const scores=empty.map(i=>minimax(place(board,i,mark),mark==='O'?'X':'O',depth+1));
  return mark==='O'?Math.max(...scores):Math.min(...scores);
}
export default function TicTacToe({actions,round}:BoardProps) {
  const [board,setBoard]=useState(blank);
  const [turn,setTurn]=useState<Mark>('X');
  const [mode,setMode]=useState('smart');
  const [scores,setScores]=useState({X:0,O:0,draw:0});
  const line=win(board);
  const draw=!line && board.every(Boolean);
  const winner=line && board[line[0]];
  useRoundResult(actions,Boolean(winner||draw),()=>{setBoard(blank());setTurn('X');});
  useEffect(()=>{setBoard(blank());setTurn('X');setScores({X:0,O:0,draw:0});},[round]);
  function move(i:number) {
    if (board[i] || winner || draw) return;
    const next=place(board,i,turn);
    setBoard(next);
    actions.beep(turn==='X'?480:360);
    if (win(next)) {
      const tally={...scores,[turn]:scores[turn]+1};
      setScores(tally);
      actions.score(mode==='local'?Math.max(tally.X,tally.O):tally.X);
    } else if (next.every(Boolean)) setScores({...scores,draw:scores.draw+1});
    else setTurn(turn==='X'?'O':'X');
  }
  useEffect(()=>{
    if (turn!=='O'||mode==='local'||winner||draw) return;
    const timer=setTimeout(()=>{
      const empty=available(board);
      const selected=mode==='easy'?empty[Math.floor(Math.random()*empty.length)]:empty.reduce((best,i)=>minimax(place(board,i,'O'),'X',0)>minimax(place(board,best,'O'),'X',0)?i:best,empty[0]);
      move(selected);
    },260);
    return ()=>clearTimeout(timer);
    // Recalculate when the board or mode changes, keeping the AI delay stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[board,turn,mode,winner,draw]);
  return <div className="game-content"><div className="game-options"><label>Mode <select value={mode} onChange={e=>{setMode(e.target.value);setBoard(blank());setTurn('X');setScores({X:0,O:0,draw:0});actions.resetScore();}}><option value="smart">Smart AI</option><option value="easy">Casual AI</option><option value="local">Pass &amp; Play</option></select></label><button className="button" onClick={()=>{setBoard(blank());setTurn('X');}}>New round</button></div>
    <div className="tic-board">{board.map((cell,i)=><button key={i} className={(line?.includes(i)?'winner ':'')+(cell==='O'?'o-mark':'')} aria-label={'Square '+(i+1)+(cell?', '+cell:', empty')} aria-disabled={Boolean(cell||winner||draw||(turn==='O'&&mode!=='local'))} onClick={()=>{if(turn==='O'&&mode!=='local')return;if(!cell&&!winner&&!draw)actions.play();move(i);}}>{cell}</button>)}</div>
    <p role="status" className="game-status">{winner?winner+' wins!':draw?'Draw':turn==='O'&&mode!=='local'?'AI is thinking…':turn+' to play'}</p><div className="session">X {scores.X} <span>Draws {scores.draw}</span> O {scores.O}</div></div>;
}
