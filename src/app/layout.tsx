import type { Metadata, Viewport } from 'next';
import { Header, Footer } from '@/components/chrome';
import { ProfileProvider } from '@/components/profile';
import { homeDescription, homeKeywords, homeTitle, indexable, siteName, siteOrigin } from '@/lib/seo';
import './globals.css';
import './games-extra.css';
import './ads.css';
import './arcade-rounds.css';
import './discovery.css';
import './playing-cards.css';
import './chess.css';
import './classic-boards.css';

export const metadata: Metadata = {
  description:homeDescription,
  keywords:homeKeywords,
  openGraph: {
    type:'website', siteName, locale:'en_US', title:homeTitle, description:homeDescription,
  },
  metadataBase: siteOrigin,
  title:{default:homeTitle,template:'%s | '+siteName},
  robots:indexable ? {index:true,follow:true} : {index:false,follow:true},
  manifest:'/manifest.webmanifest',
  icons:{icon:'/icon.svg',apple:'/icon-192.png'},
  appleWebApp:{capable:true,title:'MiniKhel',statusBarStyle:'default'},
};
export const viewport: Viewport = { themeColor:'#10101a' };

export default function Layout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en" suppressHydrationWarning><body><ProfileProvider><Header/>{children}<Footer/></ProfileProvider></body></html>;
}
