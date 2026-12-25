/** Putting the app on the home screen. Chrome asks through an event, iPhones need the person to do it. */
import { useEffect, useState } from 'react';
interface Offer extends Event { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> }
let offer: Offer | null = null;
const tell = () => dispatchEvent(new Event('installable'));
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as Offer; tell(); });
addEventListener('appinstalled', () => { offer = null; tell(); });
export function useInstall() {
  const [, again] = useState(0);
  useEffect(() => { const f = () => again((n) => n + 1); addEventListener('installable', f); return () => removeEventListener('installable', f); }, []);
  const inside = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true, apple = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return { inside, apple, ask: offer ? async () => { const o = offer!; offer = null; await o.prompt(); tell(); } : null };
}
