import Dashboard from '@/components/dashboard';
import StructuredData from '@/components/structured-data';
import { gamePath, games } from '@/data/games';
import { absoluteUrl, homeDescription, homeKeywords, homeTitle, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({title:homeTitle, description:homeDescription, keywords:homeKeywords, path:'/', home:true});

export default function Home() {
  return <>
    <StructuredData data={{
      '@context':'https://schema.org',
      '@type':'WebApplication',
      name:'MiniKhel',
      description:homeDescription,
      applicationCategory:'GameApplication',
      applicationSubCategory:'Arcade, puzzle, local multiplayer, and card games',
      operatingSystem:'Any operating system with a modern web browser',
      browserRequirements:'Requires JavaScript',
      isAccessibleForFree:true,
      offers:{'@type':'Offer', price:0, priceCurrency:'USD'},
      url:absoluteUrl('/'),
      hasPart:games.map(game=>({
        '@type':'VideoGame', name:game.title, description:game.description,
        genre:game.category, url:absoluteUrl(gamePath(game.slug)),
      })),
    }}/>
    <Dashboard/>
  </>;
}
