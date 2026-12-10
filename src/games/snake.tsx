'use client';
import { useEffect, useRef, useState } from 'react';
import { useDirections, type Direction } from '@/components/game-shell';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

const side=20;
const step={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const opposite={up:'down',down:'up',left:'right',right:'left'};
type Point = {x:number;y:number};
type Status = 'ready'|'playing'|'lost'|'won';
const same=(a:Point,b:Point)=>a.x===b.x&&a.y===b.y;
function fruit(body:Point[]) {
  const spaces=Array.from({length:side*side},(_,i)=>({x:i%side,y:Math.floor(i/side)})).filter(p=>!body.some(b=>same(p,b)));
  return spaces[Math.floor(Math.random()*spaces.length)];
}
function reset() {
  const body=[{x:9,y:10},{x:8,y:10},{x:7,y:10}];
  return {body,food:fruit(body),direction:'right' as Direction,queued:[] as Direction[],score:0};
}

export default function Snake({actions,round}:BoardProps) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const model=useRef<ReturnType<typeof reset>|null>(null);
  const api=useRef(actions);
  const [mode,setMode]=useState('wrap');
  const [status,setStatus]=useState<Status>('ready');
  const [readyId,setReadyId]=useState(0);
  useRoundResult(actions,status==='lost'||status==='won');
  useEffect(()=>{api.current=actions;},[actions]);
  useEffect(()=>{model.current=reset();setStatus('ready');},[round,mode,readyId]);
  function begin() {
    if(status!=='ready') return;
    actions.play();
    setStatus('playing');
  }
  useDirections(direction=>{
    const game=model.current;
    if(!game||status==='lost'||status==='won') return;
    const prior=game.queued.at(-1)??game.direction;
    if(direction!==prior && direction!==opposite[prior] && game.queued.length<2) game.queued.push(direction);
    begin();
  });
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx) return;
    let frame=0;
    let last=0;
    let elapsed=0;
    let running=status==='playing';
    function tick(time:number) {
      const game=model.current;
      if(!ctx||!game) return;
      if(last) elapsed+=Math.min(50,time-last);
      last=time;
      const period=Math.max(54,162-game.score*1.3);
      if(running&&elapsed>=period) {
        elapsed-=period;
        game.direction=game.queued.shift()??game.direction;
        const [dx,dy]=step[game.direction];
        const head={x:game.body[0].x+dx,y:game.body[0].y+dy};
        const outside=head.x<0||head.y<0||head.x>=side||head.y>=side;
        if(mode==='wrap') {head.x=(head.x+side)%side;head.y=(head.y+side)%side;}
        const eat=Boolean(game.food&&same(head,game.food));
        if((mode==='walls'&&outside)||game.body.slice(0,eat?undefined:-1).some(p=>same(p,head))) {
          running=false;
          api.current.beep(135);
          setStatus('lost');
        } else {
          game.body.unshift(head);
          if(eat) {
            game.score+=10;
            api.current.score(game.score);
            api.current.beep(560);
            game.food=fruit(game.body);
            if(!game.food) {running=false;setStatus('won');}
          } else game.body.pop();
        }
      }
      ctx.fillStyle='#101922';
      ctx.fillRect(0,0,400,400);
      ctx.fillStyle='#263644';
      for(let y=0;y<side;y++) for(let x=0;x<side;x++) ctx.fillRect(x*20+9,y*20+9,2,2);
      game.body.forEach((p,i)=>{ctx.fillStyle=i?'#79cb81':'#ccfa83';ctx.fillRect(p.x*20+1,p.y*20+1,18,18);});
      if(game.food) {
        ctx.fillStyle='#fd818b';
        ctx.beginPath();ctx.arc(game.food.x*20+10,game.food.y*20+10,7,0,Math.PI*2);ctx.fill();
      }
      if(running) frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[status,mode,round,readyId]);
  return <div className="game-content"><div className="game-options"><label>Walls <select value={mode} onChange={e=>{setMode(e.target.value);actions.resetScore();}}><option value="wrap">Wrap around</option><option value="walls">Solid walls</option></select></label>
    {status!=='playing'&&<button className="button" onClick={()=>{if(status==='ready')begin();else{setReadyId(n=>n+1);actions.resetScore();}}}>{status==='ready'?'Start game':'New game'}</button>}</div>
    <canvas className="game-canvas snake-canvas" ref={canvas} width={400} height={400} aria-label="Snake playfield"/><p className="game-status" role="status">{status==='ready'?'Press Start or use a direction.':status==='lost'?'Game over.':status==='won'?'You filled the board!':'Eat fruit and avoid your tail.'}</p></div>;
}
