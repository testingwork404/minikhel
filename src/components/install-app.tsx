'use client';

import { useEffect, useState } from 'react';

type InstallPrompt = Event & { prompt(): Promise<{outcome:'accepted'|'dismissed'} | undefined>; userChoice: Promise<{outcome:'accepted'|'dismissed'}> };
const installedKey = 'minikhel-installed';

export default function InstallApp() {
  const [visible,setVisible] = useState(false);
  const [installed,setInstalled] = useState(false);
  const [ios,setIos] = useState(false);
  const [prompt,setPrompt] = useState<InstallPrompt>();
  useEffect(()=>{
    const display = window.matchMedia('(display-mode: standalone)');
    const apple = navigator as Navigator & {standalone?:boolean};
    setIos(/iPhone|iPad|iPod/.test(apple.userAgent) || (apple.platform==='MacIntel' && apple.maxTouchPoints>1));
    function sync() {
      let remembered = false;
      try { remembered = localStorage.getItem(installedKey)==='1'; } catch {}
      setInstalled(display.matches || Boolean(apple.standalone) || remembered);
    }
    function offered(event:Event) {
      event.preventDefault();
      try { localStorage.removeItem(installedKey); } catch {}
      setInstalled(false);
      setPrompt(event as InstallPrompt);
    }
    function complete() {
      try { localStorage.setItem(installedKey,'1'); } catch {}
      setInstalled(true);
      setPrompt(undefined);
    }
    sync();
    setVisible(true);
    window.addEventListener('beforeinstallprompt',offered);
    window.addEventListener('appinstalled',complete);
    window.addEventListener('storage',sync);
    display.addEventListener('change',sync);
    return ()=>{
      window.removeEventListener('beforeinstallprompt',offered);
      window.removeEventListener('appinstalled',complete);
      window.removeEventListener('storage',sync);
      display.removeEventListener('change',sync);
    };
  },[]);
  if (!visible || installed) return null;
  if (prompt) return <button className="button install-button" onClick={async()=>{
    setPrompt(undefined);
    try {
      const choice = (await prompt.prompt()) ?? await prompt.userChoice;
      if (choice.outcome==='accepted') {
        try { localStorage.setItem(installedKey,'1'); } catch {}
        setInstalled(true);
      }
    } catch {}
  }}>Install App</button>;
  return <details className="install-help"><summary className="button">Install help</summary><p>{ios ? 'In Safari, open Share, then choose Add to Home Screen.' : 'Open your browser menu and look for Install MiniKhel or Add to Home Screen.'}</p></details>;
}
