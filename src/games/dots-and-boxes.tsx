'use client';
import { useEffect, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

type Player = 1|2;
const edge = (vertical:boolean,row:number,col:number)=> (vertical?'v':'h')+'-'+row+'-'+col;
export default function DotsAndBoxes({actions,round}:BoardProps) {
  const [size,setSize]=useState(4);
  const [edges,setEdges]=useState<Record<string,Player>>({});
  const [boxes,setBoxes]=useState<Record<string,Player>>({});
  const [player,setPlayer]=useState<Player>(1);
  const points=Object.values(boxes);
  const p1=points.filter(p=>p===1).length;
  const p2=points.length-p1;
  const done=points.length===(size-1)**2;
  useRoundResult(actions,done);
  useEffect(()=>{setEdges({});setBoxes({});setPlayer(1);},[size,round]);
  function draw(key:string) {
    if(edges[key]||done) return;
    actions.play();
    const nextEdges={...edges,[key]:player};
    const nextBoxes={...boxes};
    let captured=0;
    for(let r=0;r<size-1;r++) for(let c=0;c<size-1;c++) {
      const box=r+'-'+c;
      if (!nextBoxes[box] && [edge(false,r,c),edge(false,r+1,c),edge(true,r,c),edge(true,r,c+1)].every(k=>nextEdges[k])) {
        nextBoxes[box]=player;
        captured++;
      }
    }
    setEdges(nextEdges);
    setBoxes(nextBoxes);
    if (captured) actions.score(Math.max(p1+(player===1?captured:0),p2+(player===2?captured:0)));
    else setPlayer(player===1?2:1);
    actions.beep(captured?700:320);
  }
  return <div className="game-content"><div className="game-options"><label>Dots <select value={size} onChange={e=>{setSize(Number(e.target.value));actions.resetScore();}}><option value="4">4 × 4</option><option value="6">6 × 6</option></select></label><span className="player-1">P1 · {p1}</span><span className="player-2">P2 · {p2}</span></div>
    <div className="dots-board" style={{gridTemplateColumns:'repeat('+(size-1)+', 12px 1fr) 12px',gridTemplateRows:'repeat('+(size-1)+', 12px 1fr) 12px'}}>
      {Array.from({length:(size*2-1)**2},(_,i)=>{
        const row=Math.floor(i/(size*2-1));
        const col=i%(size*2-1);
        const r=Math.floor(row/2);
        const c=Math.floor(col/2);
        if(row%2===0&&col%2===0) return <span key={i} className="dot"/>;
        if(row%2===1&&col%2===1) return <span key={i} className={'box p'+(boxes[r+'-'+c]||0)}>{boxes[r+'-'+c]?'P'+boxes[r+'-'+c]:''}</span>;
        const vertical=row%2===1;
        const key=edge(vertical,r,c);
        return <button key={i} className={'edge '+(vertical?'vertical ':'horizontal ')+'p'+(edges[key]||0)} aria-label={(vertical?'Vertical':'Horizontal')+' line, row '+(r+1)+', column '+(c+1)+(edges[key]?', player '+edges[key]:'')} aria-disabled={Boolean(edges[key])} onClick={()=>draw(key)}/>;
      })}
    </div><p className="game-status" role="status">{done?p1===p2?'Draw!':'Player '+(p1>p2?1:2)+' wins!':'Player '+player+' to play'}</p></div>;
}
