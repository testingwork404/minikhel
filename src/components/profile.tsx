'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export type RecentPlay = {slug: string; playedAt: number; score: number};
const recentLimit = 6;

const initial = {
  best: {} as Record<string, number>, sudokuTimes: {} as Record<number, number>,
  minesResults: {wins:0,losses:0}, streak: 0, lastDay: '', badges: [] as string[], muted: false, light: false,
  recent: [] as RecentPlay[],
};
type Profile = typeof initial;
const key = 'minikhel-profile-v1';
const ProfileContext = createContext({ profile: initial, update: (_change: (profile: Profile) => Profile) => {} });
export const useProfile = () => useContext(ProfileContext);

function read(): Profile {
  try {
    const profile: Profile = { ...initial, ...JSON.parse(localStorage.getItem(key) || '{}') };
    const recent = Array.isArray(profile.recent) ? profile.recent.filter(play => play && typeof play.slug === 'string' &&
      Number.isFinite(play.score) && Number.isFinite(play.playedAt) && play.playedAt > 0 && play.playedAt <= 8.64e15) : [];
    return {...profile,recent:recent.slice(0,recentLimit)};
  }
  catch { return initial; }
}

export function ProfileProvider({ children }: {children: ReactNode}) {
  const [profile, setProfile] = useState(initial);
  const current = useRef(initial);
  useEffect(() => {
    function sync() {
      current.current = read();
      setProfile(current.current);
    }
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(() => {});
    }
    return () => {
      window.removeEventListener('storage',sync);
      window.removeEventListener('pageshow',sync);
    };
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = profile.light ? 'light' : 'dark'; }, [profile.light]);
  const update = useCallback((change: (value: Profile) => Profile) => {
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    setProfile(next);
  },[]);
  return <ProfileContext.Provider value={{profile, update}}>{children}</ProfileContext.Provider>;
}

function day(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function activeStreak(profile: Profile) {
  const yesterday = new Date();
  const today = day(yesterday);
  yesterday.setDate(yesterday.getDate() - 1);
  return profile.lastDay === today || profile.lastDay === day(yesterday) ? profile.streak : 0;
}

export function recordPlay(profile: Profile): Profile {
  const today = day(new Date());
  if (profile.lastDay === today) return profile;
  const streak = activeStreak(profile) + 1;
  const badges = new Set(profile.badges);
  badges.add('First Play');
  if (streak >= 3) badges.add('On a Roll');
  if (streak >= 7) badges.add('Arcade Regular');
  return { ...profile, lastDay: today, streak, badges:[...badges] };
}

export function recordRecentPlay(profile: Profile, play: RecentPlay): Profile {
  return {...profile,recent:[play,...profile.recent.filter(entry=>entry.slug!==play.slug)].slice(0,recentLimit)};
}

export function recordRecentScore(profile: Profile, slug: string, playedAt: number, score: number): Profile {
  const play = profile.recent.find(entry=>entry.slug===slug && entry.playedAt===playedAt);
  if (!play || play.score===score) return profile;
  return {...profile,recent:profile.recent.map(entry=>entry===play?{...entry,score}:entry)};
}
