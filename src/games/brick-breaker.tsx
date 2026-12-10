'use client';
import { useEffect, useRef, useState } from 'react';
import { useDirections } from '@/components/game-shell';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

const width=480,height=360,paddleWidth=89,paddleTop=327,radius=6;
const colors=['#a78bfd','#fa8cc1','#fdac78','#f4db7b','#92e8b8'];
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
type Status = 'ready'|'playing'|'lost'|'won';
function reset() {
  return {paddle:(width-paddleWidth)/2,x:width/2,y:paddleTop-radius-1,vx:155,vy:-238,lives:3,score:0,
    bricks:Array.from({length:40},(_,i)=>({x:16+i%8*57,y:28+Math.floor(i/8)*23,color:colors[Math.floor(i/8)],active:true}))};
}
export default function BrickBreaker({actions,round}:BoardProps) {
  const [status,setStatus]=useState<Status>('ready');
  const [lives,setLives]=useState(3);
  const [gameId,setGameId]=useState(0);
  useRoundResult(actions,status==='lost'||status==='won');
  const canvas=useRef<HTMLCanvasElement>(null);
  const model=useRef(reset());
  const api=useRef(actions);
  useEffect(()=>{api.current=actions;},[actions]);
  useEffect(()=>{model.current=reset();setStatus('ready');setLives(3);},[round,gameId]);
  function launch() {
    if(status!=='ready') return;
    actions.play();
    setStatus('playing');
  }
  useDirections(direction=>{
    if(direction==='left'||direction==='right') {
      const g=model.current;
      g.paddle=clamp(g.paddle+(direction==='left'?-25:25),0,width-paddleWidth);
    }
  });
  useEffect(()=>{
    function key(event:KeyboardEvent) {
      if(event.code!=='Space'||event.repeat||event.target instanceof HTMLButtonElement||event.target instanceof HTMLSelectElement||status!=='ready') return;
      event.preventDefault();
      launch();
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx)return;
    let frame=0;
    let last=0;
    let running=status==='playing';
    function tick(time:number) {
      if(!ctx)return;
      const g=model.current;
      const dt=last?Math.min(0.034,(time-last)/1000):0;
      last=time;
      if(status==='ready') {g.x=g.paddle+paddleWidth/2;g.y=paddleTop-radius-1;}
      if(running) {
        // Small substeps keep collisions reliable on slower displays.
        const steps=Math.max(1,Math.ceil(dt/0.006));
        for(let i=0;i<steps&&running;i++) {
          const oldX=g.x,oldY=g.y;
          g.x+=g.vx*dt/steps;
          g.y+=g.vy*dt/steps;
          if(g.x<=radius||g.x>=width-radius) {g.x=clamp(g.x,radius,width-radius);g.vx=-g.vx;}
          if(g.y<=radius) {g.y=radius;g.vy=Math.abs(g.vy);}
          if(g.vy>0&&oldY+radius<=paddleTop&&g.y+radius>=paddleTop&&g.x>=g.paddle-radius&&g.x<=g.paddle+paddleWidth+radius) {
            g.y=paddleTop-radius;
            const angle=clamp((g.x-g.paddle-paddleWidth/2)/(paddleWidth/2),-1,1)*1.05;
            const speed=Math.min(430,285+g.score*0.24);
            g.vx=Math.sin(angle)*speed;
            g.vy=-Math.cos(angle)*speed;
            api.current.beep(295);
          }
          const brick=g.bricks.find(b=>b.active&&g.x+radius>b.x&&g.x-radius<b.x+49&&g.y+radius>b.y&&g.y-radius<b.y+15);
          if(brick) {
            brick.active=false;
            if(oldX+radius<=brick.x||oldX-radius>=brick.x+49) g.vx=-g.vx;
            else g.vy=-g.vy;
            g.score+=10;
            api.current.score(g.score);
            api.current.beep(620);
            if(g.bricks.every(b=>!b.active)) {running=false;setStatus('won');}
          }
          if(g.y-radius>height) {
            g.lives--;
            g.vx=155;g.vy=-238;
            setLives(g.lives);
            running=false;
            api.current.beep(150);
            setStatus(g.lives?'ready':'lost');
          }
        }
      }
      ctx.fillStyle='#101922';ctx.fillRect(0,0,width,height);
      for(const b of g.bricks) if(b.active) {
        ctx.fillStyle=b.color;ctx.beginPath();ctx.roundRect(b.x,b.y,49,15,3);ctx.fill();
      }
      ctx.fillStyle='#c4fa75';ctx.fillRect(g.paddle,paddleTop,paddleWidth,9);
      ctx.fillStyle='#f7f9ff';ctx.beginPath();ctx.arc(g.x,g.y,radius,0,Math.PI*2);ctx.fill();
      if(running||status==='ready') frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[status,round,gameId]);
  return <div className="game-content"><div className="game-options"><span>Lives {lives}</span>{status!=='playing'&&<button className="button" onClick={()=>{if(status==='ready')launch();else{setGameId(n=>n+1);actions.resetScore();}}}>{status==='ready'?'Launch ball':'New game'}</button>}</div>
    <canvas ref={canvas} className="game-canvas" width={width} height={height} aria-label="Brick Breaker playfield" onPointerMove={e=>{
      const rect=e.currentTarget.getBoundingClientRect();
      model.current.paddle=clamp((e.clientX-rect.left)*width/rect.width-paddleWidth/2,0,width-paddleWidth);
    }}/><p className="game-status" role="status">{status==='won'?'All bricks cleared!':status==='lost'?'Game over.':status==='ready'?'Press Space or launch the ball.':'Keep the ball above the paddle.'}</p></div>;
}
