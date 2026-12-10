import { games, type Game } from '@/data/games';

const lastOpenedKey = 'minikhel-last-opened';

export function rememberGame(slug: Game['slug']) {
  try { sessionStorage.setItem(lastOpenedKey, slug); } catch {}
}

export function randomGame(lastPlayed?: string) {
  let lastOpened: string | null = null;
  try { lastOpened = sessionStorage.getItem(lastOpenedKey); } catch {}
  const fresh = games.filter(game => game.slug !== lastOpened && game.slug !== lastPlayed);
  const different = fresh.length ? fresh : games.filter(game => game.slug !== lastOpened);
  const pool = different.length ? different : games;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function nextGames(current: Game, recent: readonly {slug: string}[]) {
  const start = games.findIndex(game => game.slug === current.slug) + 1;
  const recency = new Map(recent.map((play,index) => [play.slug, recent.length - index]));
  const others = [...games.slice(start), ...games.slice(0, start - 1)]
    .sort((a,b) => (recency.get(a.slug) ?? 0) - (recency.get(b.slug) ?? 0));
  const related = others.filter(game => game.category === current.category);
  const different = others.filter(game => game.category !== current.category);
  const picks = [...related.slice(0,2), ...different.slice(0,1)];
  return [...picks, ...others.filter(game => !picks.includes(game))].slice(0,3);
}
