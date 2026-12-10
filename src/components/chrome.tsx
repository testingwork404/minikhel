'use client';

import { useProfile } from './profile';
import InstallApp from './install-app';

export function Header() {
  const { profile, update } = useProfile();
  return <header className="top"><div className="frame nav"><a className="brand" href="/"><span className="brand-icon" aria-hidden>▦</span> Mini<span>Khel</span></a><div className="nav-links"><a href="/#games">Games</a><InstallApp/><button className="button theme" aria-label={profile.light ? 'Switch to dark mode' : 'Switch to light mode'} onClick={() => update(p => ({...p, light: !p.light}))}>{profile.light ? '☾' : '☀'}</button></div></div></header>;
}

export function Footer() {
  return <footer><div className="frame footer"><a className="brand" href="/"><span className="brand-icon" aria-hidden>▦</span> Mini<span>Khel</span></a><nav aria-label="Footer"><a href="/about/">About</a><a href="/privacy-policy/">Privacy</a><a href="/contact/">Contact</a></nav></div></footer>;
}
