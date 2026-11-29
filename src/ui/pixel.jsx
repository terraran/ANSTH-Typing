// Pixel-art UI building blocks (styles in assets/ui/pixel.css).
// Panels and buttons are 9-slice images, so they stretch to any size with crisp edges.
import { XMAS } from '../data/season';
import { useLite } from './lite';
const { useEffect, useRef, useState } = React;

export const PX_FONT = "'Press Start 2P', monospace";
export const TH_FONT = "'Noto Sans Thai Looped', 'Sarabun', sans-serif";
export const INK = '#3B2416';

// One piece from the sprite atlas: <Sprite name="i_coin"/>
// className="px-z" → 2/3 size on short screens (see pixel.css).
export function Sprite({ name, style, label, className }) {
  return <span className={'sp sp-' + name + (className ? ' ' + className : '')} style={style}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}/>;
}

// Parchment panel, optionally with a green title bar on top.
export function PxPanel({ title, children, style, bodyStyle, wood }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', ...style }}>
      {title != null && (
        <div className="px-head" style={{ minHeight: 'var(--hh)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#FFF6D8', fontWeight: 700, fontSize: 20, textShadow: '2px 2px 0 #2B4A3A',
          marginBottom: -6, position: 'relative', textAlign: 'center' }}>{title}</div>
      )}
      <div className={wood ? 'px-wood' : 'px-panel'} style={{ color: wood ? '#F5E6BE' : INK, ...bodyStyle }}>{children}</div>
    </div>
  );
}

// color: 'blue' | 'gold' | 'red' | 'purple' (default green) — see .c-* in pixel.css
export function PxButton({ children, style, color, ...rest }) {
  return <button className={'px-btn' + (color ? ' c-' + color : '')} style={{ minHeight: 52, fontSize: 17, padding: '0 6px', ...style }} {...rest}>{children}</button>;
}

// Square green button with an icon from the atlas.
// zoom → 2/3 size on short screens.
export function PxIconButton({ icon, label, onClick, href, zoom }) {
  const inner = <Sprite name={icon}/>;
  const cls = 'sp sp-sqbtn px-icon-btn' + (zoom ? ' px-z' : '');
  return href
    ? <a className={cls} href={href} aria-label={label} title={label}>{inner}</a>
    : <button className={cls} onClick={onClick} aria-label={label} title={label}>{inner}</button>;
}

// Which stage's backdrop every <Scene> shows: the stage played last on this device (1 = the meadow).
const STAGE_KEY = 'lastStage', stageSubs = new Set();
const okStage = n => Math.max(1, Math.min(9, parseInt(n) || 1));
let sceneStage = (() => { try { return okStage(localStorage.getItem(STAGE_KEY)); } catch { return 1; } })();
export function setSceneStage(n) {
  n = okStage(n); if (n === sceneStage) return;
  sceneStage = n;
  try { localStorage.setItem(STAGE_KEY, String(n)); } catch {}
  stageSubs.forEach(f => f(n));
}
function useSceneStage() {
  const [s, set] = useState(sceneStage);
  useEffect(() => { stageSubs.add(set); set(sceneStage); return () => { stageSubs.delete(set); }; }, []);
  return s;
}

// Full-screen background. Stage 1: sky, drifting clouds, fields, front grass; stages 2–9: one
// picture each (assets/bg/scene-N.png). `plain` keeps the meadow whatever was played (title, login).
// Snow festival (src/data/season.js): one snowy picture on every screen + falling snow.
// `anchor` = a CSS selector (home: the name plate): the picture slides a little so the
// Christmas tree's star hides behind that frame instead of poking out between the frames.
export function Scene({ dim = 0, plain = false, anchor, children }) {
  const played = useSceneStage(), stage = plain ? 1 : played;
  const xmasRef = useRef(null);
  useEffect(() => {
    if (!XMAS) return;
    let raf = 0;
    const place = () => {
      const el = xmasRef.current; if (!el) return;
      el.style.backgroundSize = ''; el.style.backgroundPosition = '';
      const m = anchor && document.querySelector(anchor);
      if (!m) return;
      // a small nudge only (at most 20% bigger than "cover"): the star goes behind the middle of that frame
      const r = m.getBoundingClientRect(), W = innerWidth, H = innerHeight, tx = r.left + r.width * .35, ty = r.top + r.height / 2;
      const s0 = Math.max(W / XBG.w, H / XBG.h);
      for (let s = s0; s < s0 * 1.2; s *= 1.02) {
        const ox = Math.min(0, Math.max(W - XBG.w * s, tx - XBG.star[0] * s)), oy = Math.min(0, Math.max(H - XBG.h * s, ty - XBG.star[1] * s));
        if (Math.abs(ox + XBG.star[0] * s - tx) < r.width * .3 && Math.abs(oy + XBG.star[1] * s - ty) < r.height * .25) {
          el.style.backgroundSize = `${XBG.w * s}px auto`; el.style.backgroundPosition = `${ox}px ${oy}px`; return;
        }
      }
    };
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    later(); const t = setTimeout(later, 400);       // again once the screen has laid out
    addEventListener('resize', later);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); removeEventListener('resize', later); };
  }, [anchor]);
  return (
    <div className="scene">
      {XMAS
        ? <><div ref={xmasRef} className="lay l-xmas"/><Snow/></>
        : stage > 1
        ? <div className="lay" style={{ backgroundImage: `url(assets/bg/scene-${stage}.png)` }}/>
        : <><div className="lay l-sky"/><div className="lay l-cl"/><div className="lay l-fi"/><div className="lay l-fr"/></>}
      {children}
      {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: `rgba(10,30,40,${dim})` }}/>}
    </div>
  );
}

// Snow festival picture: size + where the tree's star is (px in assets/xmas/bg.webp).
const XBG = { w: 1672, h: 941, star: [362, 250] };

// Falling snow behind the panels (inside the scene). Light mode: none — on the school's remote desktops
// anything moving over the whole screen makes it send the whole screen again.
function Snow() {
  const ref = useRef(null);
  const { lite } = useLite();
  useEffect(() => {
    const cv = ref.current; if (!cv || lite) return;
    const g = cv.getContext('2d');
    let flakes = [], raf = 0, last = performance.now();
    const size = () => {
      cv.width = cv.clientWidth; cv.height = cv.clientHeight;
      const n = Math.round(cv.width * cv.height / 9000);
      flakes = Array.from({ length: Math.min(160, n) }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height,
        s: [2, 3, 3, 4][Math.random() * 4 | 0], v: 18 + Math.random() * 30, ph: Math.random() * 6 }));
    };
    size(); addEventListener('resize', size);
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (t - last) / 1000); last = t;
      g.clearRect(0, 0, cv.width, cv.height);
      for (const f of flakes) {
        f.y += f.v * f.s / 3 * dt; f.x += Math.sin(t / 900 + f.ph) * 12 * dt;
        if (f.y > cv.height) { f.y = -4; f.x = Math.random() * cv.width; }
        g.fillStyle = f.s > 3 ? '#FFFFFF' : 'rgba(255,255,255,.85)';
        g.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  }, [lite]);
  if (lite) return null;
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}/>;
}

// Characters running across the bottom of the screen, one after another.
// `queue` = character configs to use in order (repeats when it runs out).
// Drawn on one canvas in requestAnimationFrame, so React never re-renders for it.
export function Runners({ queue, max = 3, scale = 3, bottom = 40 }) {
  const cvRef = useRef(null);
  const qRef = useRef(queue); qRef.current = queue;
  useEffect(() => {
    const CK = window.CharKit, cv = cvRef.current;
    if (!CK || !cv) return;
    // Always run, even when Windows has animations turned off (school PCs report prefers-reduced-motion):
    // slow walkers across the bottom are the title screen's main feature, not a flashing effect.
    const S = 64 * scale, ctx = cv.getContext('2d');
    let raf = 0, last = performance.now(), nextSpawn = 0, qi = 0, alive = true;
    const runners = [];
    const nextCfg = () => {
      const q = qRef.current || [];
      const c = q.length ? q[qi++ % q.length] : CK.randomize();
      return CK.sanitize(c) || CK.randomize();
    };
    const spawn = (x) => {
      const r = { x, speed: 150 + Math.random() * 70, frame: Math.floor(Math.random() * 6), acc: 0, sprite: null,
        lift: Math.floor(Math.random() * 3) * 6 };
      CK.buildSprite(nextCfg()).then(s => { r.sprite = s; }).catch(() => {});
      runners.push(r);
    };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const tick = (now) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (now >= nextSpawn && runners.length < max) {
        spawn(-S);
        nextSpawn = now + 2200 + Math.random() * 2600;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = runners.length - 1; i >= 0; i--) {
        const r = runners[i];
        r.x += r.speed * dt;
        r.acc += dt * 1000;
        while (r.acc >= 100) { r.acc -= 100; r.frame++; }
        if (r.x > w + 20) { runners.splice(i, 1); continue; }
        if (r.sprite) CK.drawFrame(ctx, r.sprite, 'run', r.frame, Math.round(r.x), h - S - r.lift, scale);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [max, scale]);
  return <canvas ref={cvRef} aria-hidden="true"
    style={{ position: 'absolute', left: 0, right: 0, bottom, width: '100%', height: 64 * scale + 12, pointerEvents: 'none' }}/>;
}

// true on short screens (same breakpoint as the ×2 frames in pixel.css) — for canvas sizes CSS cannot reach.
export function useShortScreen() {
  const q = '(max-height: 820px)';
  const [short, setShort] = React.useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q), on = () => setShort(m.matches);
    m.addEventListener ? m.addEventListener('change', on) : m.addListener(on);
    return () => { m.removeEventListener ? m.removeEventListener('change', on) : m.removeListener(on); };
  }, []);
  return short;
}
