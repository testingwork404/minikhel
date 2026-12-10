'use client';

import { useEffect, useRef, useState } from 'react';
import { adUnit, type AdPlacement } from '@/lib/ads';

type AdWindow = Window & {adsbygoogle?: {push: (settings: Record<string, never>) => unknown}};
let scriptLoad: Promise<void> | undefined;

function loadAdSense(client: string) {
  if (scriptLoad) return scriptLoad;
  // HEAD travels through the network rather than being served by the PWA cache.
  const pending = fetch('/manifest.webmanifest',{
    method:'HEAD',
    cache:'no-store',
    signal:AbortSignal.timeout(4000),
  }).then(response => {
    if (!response.ok || !navigator.onLine) throw new Error('AdSense network unavailable');
    return injectScript(client);
  });
  scriptLoad = pending.catch(error => {scriptLoad = undefined; throw error;});
  return scriptLoad;
}

function injectScript(client: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(fail, 8000);

    function fail() {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('AdSense script unavailable'));
    }

    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
    script.onload = () => {window.clearTimeout(timeout); resolve();};
    script.onerror = fail;
    document.head.appendChild(script);
  });
}

export default function AdSlot({
  placement, slotId, showPlaceholder = false,
}: {placement: AdPlacement; slotId?: string; showPlaceholder?: boolean}) {
  const unit = adUnit(placement, slotId);
  const client = unit?.client;
  const id = unit?.id;
  const space = useRef<HTMLDivElement>(null);
  const ad = useRef<HTMLModElement>(null);
  const requested = useRef(false);
  const [online, setOnline] = useState(false);
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    if (!client || !id) return;
    function sync() {setOnline(navigator.onLine);}
    sync();
    window.addEventListener('online',sync);
    window.addEventListener('offline',sync);
    return () => {
      window.removeEventListener('online',sync);
      window.removeEventListener('offline',sync);
    };
  },[client,id]);

  useEffect(() => {
    const element = space.current;
    if (!client || !id || !element) return;
    const observer = new IntersectionObserver(([entry]) => setNearby(entry.isIntersecting),{rootMargin:'160px'});
    observer.observe(element);
    return () => observer.disconnect();
  },[client,id]);

  useEffect(() => {
    if (!client || !id || !online || !nearby || requested.current) return;
    let current = true;
    loadAdSense(client).then(() => {
      if (!current || !navigator.onLine || requested.current || !ad.current?.getBoundingClientRect().width) return;
      requested.current = true;
      const google = window as AdWindow;
      const queue: Record<string, never>[] = [];
      (google.adsbygoogle ??= queue).push({});
    }).catch(() => {});
    return () => {current = false;};
  },[client,id,online,nearby]);

  if (!unit && !showPlaceholder) return null;
  return <div ref={space} className="ad-slot" data-placement={placement} aria-label={unit ? 'Advertisement' : undefined} role={unit ? 'region' : undefined} aria-hidden={unit ? undefined : true}>
    <div className="ad-slot-unit">
      {unit ? <ins ref={ad} className="adsbygoogle" style={{display:'block',width:'100%',height:'100%'}} data-ad-client={unit.client} data-ad-slot={unit.id}/> : null}
    </div>
  </div>;
}
