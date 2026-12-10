import type { MetadataRoute } from 'next';
import { gamePath, games } from '@/data/games';
import { infoPages, siteOrigin } from '@/lib/seo';
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return [];
  const paths = ['/', ...Object.values(infoPages).map(page=>page.path), ...games.map(game=>gamePath(game.slug))];
  return paths.map(path=>({url:new URL(path,siteOrigin).href}));
}
