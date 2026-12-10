import { infoPages, pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata(infoPages.about);
export default function About() {
  return <main className="frame prose"><h1>About MiniKhel</h1><p>MiniKhel is a collection of quick browser games for solo play and local multiplayer. Play with your keyboard, mouse, or touchscreen.</p><p>Scores, badges, and streaks stay in your browser. Once the arcade finishes downloading on your first visit, you can play offline.</p><a href="/#games">Explore the game library →</a></main>;
}
