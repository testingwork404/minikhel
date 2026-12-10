'use client';

import { useRef, type ReactNode } from 'react';
import type { GameActions } from './game-shell';
import type { Edge, Point } from '@/lib/board-graph';

export type BoardMode = 'local' | 'computer';
export const sideNames = { 1: 'Amber', 2: 'Teal' } as const;

export function BoardModes({ mode, change, children }: {
  mode: BoardMode; change: (mode: BoardMode) => void; children?: ReactNode;
}) {
  return <div className="board-options">
    <div role="group" aria-label="Game mode">
      <button type="button" className="button" aria-pressed={mode === 'local'} onClick={() => change('local')}>Pass &amp; Play</button>
      <button type="button" className="button" aria-pressed={mode === 'computer'} onClick={() => change('computer')}>vs. AI</button>
    </div>
    {children}
  </div>;
}

export function useBoardSession(actions: GameActions) {
  const started = useRef(false);
  return {
    start() {
      if (started.current) return;
      actions.play();
      started.current = true;
    },
    reset() {
      started.current = false;
      actions.resetScore();
      actions.shareDetails('');
      actions.result(null);
    },
    update(description: string, note: number, result?: { score: number; replay: () => void }) {
      actions.shareDetails(description);
      actions.beep(note);
      if (result) {
        actions.score(result.score);
        actions.result({ replay: result.replay });
      }
    },
  };
}

export function PointBoard({ points, edges, name, width, height, top = 0, highlight, render }: {
  points: readonly Point[]; edges: readonly Edge[]; name: string; width: number; height: number;
  top?: number; highlight?: Edge; render: (index: number, left: string, top: string) => ReactNode;
}) {
  return <div className="point-board" role="group" aria-label={name} style={{ aspectRatio: `${width}/${height}` }}>
    <svg viewBox={`-0.5 ${top - 0.5} ${width} ${height}`} aria-hidden="true">
      {edges.map(([a,b]) => <line key={`${a}-${b}`} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]}/>)}
      {highlight && <line className="point-board-win-line" x1={points[highlight[0]][0]} y1={points[highlight[0]][1]}
        x2={points[highlight[1]][0]} y2={points[highlight[1]][1]}/>}
    </svg>
    {points.map(([x,y], index) => render(index, `${(x + .5) / width * 100}%`, `${(y - top + .5) / height * 100}%`))}
  </div>;
}
