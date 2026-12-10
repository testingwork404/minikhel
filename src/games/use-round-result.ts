'use client';

import { useEffect, useRef } from 'react';
import type { GameActions } from '@/components/game-shell';

export function useRoundResult({result}: GameActions, finished: boolean, replay?: () => void) {
  const nextRound = useRef(replay);
  useEffect(() => {nextRound.current = replay;},[replay]);
  const hasReplay = Boolean(replay);
  useEffect(() => {
    result(finished ? {replay: hasReplay ? () => nextRound.current?.() : undefined} : null);
    return () => {result(null);};
  },[finished,hasReplay,result]);
}
