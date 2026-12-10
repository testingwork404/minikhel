import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { games } from '@/data/games';
import GamePage from '@/components/game-page';
import StructuredData from '@/components/structured-data';
import { gameMetadata, gameSchema } from '@/lib/seo';

type Props = { params:Promise<{slug:string}> };
export const dynamicParams = false;
export function generateStaticParams() { return games.map(({slug})=>({slug})); }
export async function generateMetadata({params}:Props): Promise<Metadata> {
  const { slug } = await params;
  const game = games.find(g=>g.slug===slug);
  if (!game) notFound();
  return gameMetadata(game);
}
export default async function Page({params}:Props) {
  const {slug} = await params;
  const game = games.find(g=>g.slug===slug);
  if (!game) notFound();
  return <><StructuredData data={gameSchema(game)}/><GamePage game={game}/></>;
}
