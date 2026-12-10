'use client';
import { useEffect, useRef, useState } from 'react';
import { useDirections, type Direction } from '@/components/game-shell';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Tile = { id:number; pos:number; value:number; fresh?:boolean };
type State = { tiles:Tile[]; score:number };
let id = 0;
function spawn(tiles: Tile[]) {
  const spaces = Array.from({length:16},(_,i)=>i).filter(i=>!tiles.some(t=>t.pos===i));
  if (!spaces.length) return tiles;
  return [...tiles,{id:++id,pos:spaces[Math.floor(Math.random()*spaces.length)],value:Math.random()<0.9?2:4,fresh:true}];
}
function line(direction:Direction,n:number) {
  return Array.from({length:4},(_,i)=> {
    if (direction==='up') return i*4+n;
    if (direction==='down') return (3-i)*4+n;
    if (direction==='left') return n*4+i;
    return n*4+3-i;
  });
}
function slide(state:State,direction:Direction) {
  let score = state.score;
  let moved = false;
  const ghosts:Tile[] = [];
  const tiles:Tile[] = [];
  for(let n=0;n<4;n++) {
    const cells = line(direction,n);
    const occupied = cells.flatMap(pos=>state.tiles.filter(t=>t.pos===pos));
    let target = 0;
    for(let i=0;i<occupied.length;i++) {
      const tile = occupied[i];
      const pos = cells[target++];
      const next = occupied[i+1];
      if (next?.value===tile.value) {
        ghosts.push({...next,pos,fresh:false});
        tiles.push({...tile,pos,value:tile.value*2,fresh:false});
        score += tile.value*2;
        moved = true;
        i++;
      } else {
        tiles.push({...tile,pos,fresh:false});
        moved ||= pos!==tile.pos;
      }
    }
  }
  return moved ? {next:{tiles:spawn(tiles),score},ghosts} : null;
}
function stuck(tiles:Tile[]) {
  if (tiles.length<16) return false;
  const byPos = new Map(tiles.map(t=>[t.pos,t.value]));
  return !tiles.some(t=>(t.pos%4<3 && byPos.get(t.pos+1)===t.value) || byPos.get(t.pos+4)===t.value);
}

export default function TileMerge({actions,round}:BoardProps) {
  const [state,setState] = useState<State>({tiles:[],score:0});
  const [ghosts,setGhosts] = useState<Tile[]>([]);
  const [canUndo,setCanUndo] = useState(false);
  const previous = useRef<State|null>(null);
  const finished = stuck(state.tiles);
  useRoundResult(actions,finished);
  const used = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const start = useRef<{x:number;y:number}|null>(null);
  useEffect(()=>{
    previous.current=null;
    used.current=false;
    setState({tiles:spawn(spawn([])),score:0});
    setGhosts([]);
    setCanUndo(false);
    return ()=>clearTimeout(timer.current);
  },[round]);
  function move(direction:Direction) {
    if (!state.tiles.length) return;
    const result = slide(state,direction);
    if (!result) return;
    actions.play();
    previous.current=state;
    setCanUndo(!used.current);
    setState(result.next);
    setGhosts(result.ghosts);
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>setGhosts([]),135);
    actions.score(result.next.score);
    actions.beep(result.next.score>state.score?620:270);
  }
  useDirections(move);
  function undo() {
    if (!previous.current || used.current) return;
    setState(previous.current);
    actions.score(previous.current.score);
    setGhosts([]);
    used.current=true;
    setCanUndo(false);
  }
  return <div className="game-content"><div className="game-options"><button className="button" disabled={!canUndo} onClick={undo}>Undo move</button></div>
    <div className="tile-board" aria-label="2048 board" onPointerDown={e=>{start.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{
      if (!start.current) return;
      const x=e.clientX-start.current.x;
      const y=e.clientY-start.current.y;
      start.current=null;
      if (Math.max(Math.abs(x),Math.abs(y))<24) return;
      move(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');
    }}>
      {Array.from({length:16},(_,i)=><div key={i} className="tile-cell"/>)}
      <div className="tile-layer">{[...state.tiles,...ghosts].map(tile=><div key={tile.id} aria-hidden={ghosts.includes(tile)} className={'tile '+(tile.fresh?'fresh ':'')+(ghosts.includes(tile)?'ghost':'')} style={{transform:'translate('+((tile.pos%4)*110)+'%, '+(Math.floor(tile.pos/4)*110)+'%)'}}><span data-value={tile.value}>{tile.value}</span></div>)}</div>
    </div><p className="game-status" role="status">{finished?'No moves left. Undo or restart to play again.':state.tiles.some(t=>t.value>=2048)?'2048 reached! Keep merging.':'Merge matching tiles.'}</p></div>;
}
