// Snow festival ❄️ (school edition) — 30 Nov – 2 Jan (the race event from 1 Dec): snowy title + home, falling snow, Mr.AT in a Santa suit.
// Mock: .claude/mock/xmas.html · art: assets/xmas/ (+ assets/guide/santa_*.png).
// On/off: EDITION.xmas = 'auto' (by date: 30 Nov – 2 Jan) | true | false — edition.json can set it (the public edition is off for now).
// The link can force it for testing: ?xmas=1 (on) / ?xmas=0 (off).
import { EDITION } from '../edition';

export const XMAS_DIR = 'assets/xmas/';

export const XMAS = (() => {
  try {
    const v = new URLSearchParams(location.search).get('xmas');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {}
  if (EDITION.xmas === true) return true;
  if (EDITION.xmas !== 'auto') return false;
  const d = new Date(), m = d.getMonth();
  return (m === 10 && d.getDate() >= 30) || m === 11 || (m === 0 && d.getDate() <= 2);   // look from 30 Nov (teacher); the race opens 1 Dec
})();

if (XMAS && typeof document !== 'undefined') document.documentElement.classList.add('xmas');
