'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { BoardProps } from './types';
import { useRoundResult } from './use-round-result';

const width=400,height=360,x=95,radius=11,pipeWidth=48,gap=116,spacing=165;
type Status='ready'|'playing'|'lost';
function pipe(x:number) {
  return {x,center:90+Math.random()*180,passed:false};
}
function reset() {
  return {status:'ready' as Status,y:height/2,velocity:0,score:0,pipes:[] as ReturnType<typeof pipe>[]};
}
function collide(y:number,left:number,top:number,bottom:number) {
  const dx=x-Math.max(left,Math.min(left+pipeWidth,x));
  const dy=y-Math.max(top,Math.min(bottom,y));
  return dx*dx+dy*dy<=radius*radius;
}
function paint(ctx:CanvasRenderingContext2D,game:ReturnType<typeof reset>) {
  ctx.fillStyle='#152439';ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#223952';
  for(let i=0;i<width;i+=42) ctx.fillRect(i,height-27-i%75,34,102);
  for(const p of game.pipes) {
    const top=p.center-gap/2,bottom=p.center+gap/2;
    ctx.fillStyle='#51b4a3';ctx.fillRect(p.x,0,pipeWidth,top);ctx.fillRect(p.x,bottom,pipeWidth,height-bottom);
    ctx.fillStyle='#83dbc0';ctx.fillRect(p.x,top-9,pipeWidth,9);ctx.fillRect(p.x,bottom,pipeWidth,9);
  }
  ctx.fillStyle='#ffb653';
  ctx.beginPath();ctx.ellipse(x,game.y,radius+3,radius,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e98255';
  ctx.beginPath();ctx.ellipse(x-6,game.y+3,7,4,-.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#24283c';
  ctx.beginPath();ctx.arc(x+6,game.y-3,2.3,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffe6a7';ctx.fillRect(x+11,game.y,7,3);
}
export default function FlappyBird({actions,round}:BoardProps) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const model=useRef(reset());
  const [status,setStatus]=useState<Status>('ready');
  useRoundResult(actions,status==='lost');

  function flap() {
    if(model.current.status!=='playing') {
      model.current={...reset(),status:'playing',pipes:[pipe(width+30)]};
      actions.resetScore();setStatus('playing');
    }
    actions.play();
    model.current.velocity=-290;
    actions.beep(380);
  }
  useEffect(()=>{model.current=reset();setStatus('ready');},[round]);
  const report=useEffectEvent((points:number)=>{actions.score(points);actions.beep(650);});
  const finish=useEffectEvent(()=>{actions.beep(150);setStatus('lost');});
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx) return;
    let frame=0,last=0;
    function tick(time:number) {
      if(!ctx) return;
      const game=model.current;
      const dt=last?Math.min(0.032,(time-last)/1000):0;
      last=time;
      if(game.status==='playing') {
        game.velocity+=920*dt;
        game.y+=game.velocity*dt;
        const speed=Math.min(290,132+game.score*5);
        for(const p of game.pipes) p.x-=speed*dt;
        const back=game.pipes[game.pipes.length-1];
        if(back.x<width-spacing) game.pipes.push(pipe(back.x+spacing));
        game.pipes=game.pipes.filter(p=>p.x+pipeWidth>=0);
        const hit=game.y-radius<=0 || game.y+radius>=height || game.pipes.some(p=>collide(game.y,p.x,0,p.center-gap/2)||collide(game.y,p.x,p.center+gap/2,height));
        if(hit) {game.status='lost';finish();}
        else for(const p of game.pipes) if(!p.passed && p.x+pipeWidth<x-radius) {
          p.passed=true;
          report(++game.score);
        }
      }
      paint(ctx,game);
      if(game.status==='playing') frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[status,round]);
  const flapFromKey=useEffectEvent((e:KeyboardEvent)=>{
    if(e.code!=='Space' || e.repeat || e.target instanceof HTMLButtonElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLAnchorElement || (e.target instanceof HTMLElement && e.target.isContentEditable)) return;
    e.preventDefault();flap();
  });
  useEffect(()=>{
    const listener=(e:KeyboardEvent)=>flapFromKey(e);
    window.addEventListener('keydown',listener);
    return ()=>window.removeEventListener('keydown',listener);
  },[]);
  return <div className="game-content">
    <div className="game-options"><button className="button" onClick={flap}>{status==='ready'?'Start flight':status==='lost'?'Fly again':'Flap'}</button></div>
    <canvas className="game-canvas flappy-canvas" ref={canvas} width={width} height={height} aria-label="Flappy Bird playfield" onPointerDown={e=>{if(e.isPrimary&&e.button===0) flap();}}/>
    <p className="game-status" role="status">{status==='ready'?'Tap the playfield or press Space to fly.':status==='lost'?'Flight over. Tap or press Space to try again.':'Fly through the pipe gaps.'}</p>
  </div>;
}
