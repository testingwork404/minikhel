import type { Metadata } from 'next';
import { gamePath, games, type Game } from '@/data/games';

export const siteName = 'MiniKhel';
export const homeTitle = 'MiniKhel | Free Mini Arcade Games';
export const homeDescription = 'Play '+games.length+' free browser games, including Snake, Wordle, Solitaire, and Call Break. Play solo or with a friend, save personal bests, and keep playing offline.';
export const homeKeywords = ['free browser games', 'mini arcade games', 'offline web games', 'puzzle games', 'local multiplayer games', 'card games'];

function publicOrigin(value: string | undefined): URL | undefined {
  if (!value) return;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password ||
        !url.hostname.includes('.') || /(^localhost\.|\.localhost$|^127\.|^0\.)/i.test(url.hostname)) return;
    return new URL(url.origin);
  } catch {
    return;
  }
}

// Netlify's URL is the site's primary URL, including on deploy previews.
export const siteOrigin = publicOrigin(process.env.NEXT_PUBLIC_SITE_URL) ?? publicOrigin(process.env.URL);
const isNetlifyPreview = Boolean(process.env.NETLIFY && process.env.CONTEXT && process.env.CONTEXT !== 'production');
export const indexable = Boolean(siteOrigin) && !isNetlifyPreview;

export function absoluteUrl(path: string) {
  return siteOrigin ? new URL(path, siteOrigin).href : undefined;
}

export function pageMetadata({
  title, description, path, keywords, home = false,
}: {title: string; description: string; path: string; keywords?: string[]; home?: boolean}): Metadata {
  const displayTitle = home ? title : title + ' | ' + siteName;
  const url = absoluteUrl(path);
  const image = absoluteUrl('/social-card.png');
  return {
    title: home ? {absolute: displayTitle} : title,
    description,
    keywords,
    alternates: url ? {canonical: url} : undefined,
    openGraph: {
      type: 'website', siteName, locale: 'en_US', title: displayTitle, description, url,
      images: image ? [{url: image, width: 1200, height: 630, alt: 'MiniKhel, the mini arcade'}] : undefined,
    },
  };
}

export function gameMetadata(game: Game) {
  return pageMetadata({
    title: game.title,
    description: game.description,
    path: gamePath(game.slug),
    keywords: [game.title, game.category + ' games', ...game.keywords],
  });
}

export function gameSchema(game: Game) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: game.title,
    description: game.description,
    genre: game.category,
    isAccessibleForFree: true,
    gamePlatform: 'Web browser',
    url: absoluteUrl(gamePath(game.slug)),
  };
}

export const infoPages = {
  about: {title:'About', description:'Learn about MiniKhel and its collection of browser games.', path:'/about/'},
  privacy: {title:'Privacy Policy', description:'How MiniKhel uses browser storage and the offline cache.', path:'/privacy-policy/'},
  contact: {title:'Contact', description:'How to contact MiniKhel about game feedback, bug reports, or privacy questions.', path:'/contact/'},
};
