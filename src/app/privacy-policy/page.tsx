import { infoPages, pageMetadata } from '@/lib/seo';
import { adUnit } from '@/lib/ads';
export const metadata = pageMetadata(infoPages.privacy);
export default function Privacy() {
  const adsEnabled = adUnit('top-banner') || adUnit('sidebar') || adUnit('below-game') || adUnit('game-over-modal');
  return <main className="frame prose"><h1>Privacy Policy</h1><h2>Device storage</h2><p>MiniKhel stores high scores, recent play history, best times, win/loss records, streaks, badges, daily Wordle guesses, and preferences in your browser. Its service worker caches site files for offline play. You can remove both from your browser’s site settings.</p><h2>Score sharing</h2><p>Share Score copies text to your clipboard. You choose where to paste or send it.</p>{adsEnabled && <><h2>Advertising</h2><p>MiniKhel uses Google AdSense for designated ad placements. Google may use cookies or similar technologies to deliver and measure ads. <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites that use its services</a>.</p></>}<h2>Hosting and contact</h2><p>The hosting provider may process standard request information such as IP addresses. If you email the site operator, they receive the details you include in your message.</p><a href="/contact/">Contact MiniKhel →</a></main>;
}
