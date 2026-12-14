// "มีอะไรใหม่" — Mr.AT's update notice (data: src/data/patchNotes.js · mock: .claude/mock/patch-notes2.html).
// Modal like the tips: dims the page, keys go to it only, the button works after the short reading wait.
import { PATCH } from '../data/patchNotes';
import { GuidePortrait, GuideText, NameTag, WaitButton, closePatch, useGuideStore, useKeyTrap, useReady } from './Guide';
import { INK, PxButton, TH_FONT } from './pixel';

const { useRef } = React;
const WAIT_MS = 1500;
const CREAM = '#FFF6DE';

if (typeof document !== 'undefined' && !document.getElementById('patch-css')) {
  const st = document.createElement('style');
  st.id = 'patch-css';
  st.textContent = `
.pn-banner{position:relative;height:76px;border:3px solid ${INK};overflow:hidden;background:#8ED4E4;flex:none}
.pn-lay{position:absolute;left:0;right:0;bottom:0;background-repeat:repeat-x;image-rendering:pixelated;animation:pn-scroll linear infinite}
@keyframes pn-scroll{to{background-position-x:-288px}}
.pn-run{position:absolute;bottom:-4px;left:0;animation:pn-cross 9s linear infinite}
@keyframes pn-cross{from{transform:translateX(-70px)}to{transform:translateX(var(--pn-w))}}
.pn-title{position:absolute;left:10px;top:6px;font-size:17px;font-weight:800;color:#fff;z-index:2;
  text-shadow:0 2px 0 ${INK},2px 0 0 ${INK},-2px 0 0 ${INK},0 -2px 0 ${INK}}
.pn-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}
.pn-list li{display:flex;align-items:center;gap:10px;font-size:15px;line-height:1.35;font-weight:600}
.pn-list li.wide{grid-column:1 / -1}
.pn-ico{flex:none;width:44px;height:40px;display:flex;align-items:center;justify-content:center;background:#BFE3FF;border:2px solid ${INK};font-size:22px;overflow:hidden}
.pn-pr{display:inline-block;background:#FFE7A3;border:2px solid ${INK};border-radius:4px;padding:0 7px;margin:2px 4px 2px 0;font-size:14px;white-space:nowrap}`;
  document.head.appendChild(st);
}

const HEAD = { x: 16, y: 2, w: 30, h: 26 };

// onShop: go to the shop (null = no shop button, just close). paused: hold it back (race, timed run).
export function PatchLayer({ onShop, paused }) {
  const s = useGuideStore();
  if (!s.patch || paused || s.tour || s.fingers) return null;
  return ReactDOM.createPortal(<PatchBox onShop={onShop}/>, document.body);
}

function PatchBox({ onShop }) {
  const ready = useReady(PATCH.id, WAIT_MS);
  const readyRef = useRef(ready); readyRef.current = ready;
  const shop = PATCH.shop && onShop;
  const go = () => { closePatch(); if (shop) onShop(); };
  useKeyTrap((e) => { if (e.key === 'Enter' && readyRef.current) { go(); return true; } return false; });
  const look = (o) => ({ body: 'boy', hair: 'm01_neat', hairColor: 'black', ...o });
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(24,14,8,.45)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '8px 12px', boxSizing: 'border-box' }}>
      <div className="px-wood gd-pop" role="dialog" aria-modal="true" aria-label="มีอะไรใหม่"
        style={{ width: '100%', maxWidth: 900, boxSizing: 'border-box', display: 'flex', gap: 12, alignItems: 'stretch', padding: 2,
          boxShadow: '0 6px 0 rgba(59,36,22,.35)', fontFamily: TH_FONT }}>
        <div style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <GuidePortrait scale={2} say={PATCH.say} talkKey={PATCH.id}/>
          <NameTag/>
        </div>
        <div style={{ flex: '1 1 auto', minWidth: 0, background: CREAM, border: '3px solid ' + INK, padding: '8px 14px 10px',
          display: 'flex', flexDirection: 'column', gap: 8, color: INK }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#A16207' }}>
            <span style={{ background: '#D9452E', color: '#fff', border: '2px solid ' + INK, fontSize: 10, padding: '2px 6px',
              fontFamily: "'Press Start 2P', monospace" }}>NEW</span>
            มีอะไรใหม่ · {PATCH.version} · อัพเดท {PATCH.date}
          </div>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.5, fontWeight: 600 }}><GuideText text={PATCH.say}/></p>
          <Banner look={look}/>
          <ul className="pn-list">
            {PATCH.items.map((it, i) => (
              <li key={i} className={it.prices || it.wide ? 'wide' : ''}>
                <span className="pn-ico">{it.look
                  ? <CharKit.CharCanvas config={look(it.look)} crop={HEAD} scale={1.4} still/>
                  : it.emoji}</span>
                <span><GuideText text={it.text}/>{it.prices && <>&nbsp; {it.prices.map(([what, price]) =>
                  <span key={what} className="pn-pr">{what} <b>{price}</b></span>)}</>}</span>
              </li>))}
          </ul>
          {PATCH.note && <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, fontStyle: 'italic', color: '#6A4A30' }}>{PATCH.note}</p>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 2 }}>
            <small style={{ fontSize: 12, fontWeight: 600, color: '#6A4A30', marginRight: 'auto' }}>ดูอีกครั้งได้ที่ปุ่ม ? หน้าหลัก</small>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#6A4A30' }}>{ready ? (shop ? 'กด Enter = ไปที่ร้าน' : 'กด Enter ก็ได้') : 'อ่านก่อนนะ…'}</span>
            {shop && <PxButton onClick={() => ready && closePatch()} onMouseDown={(e) => e.preventDefault()}
              style={{ minHeight: 40, fontSize: 15 }}>ไว้ทีหลัง</PxButton>}
            <WaitButton ready={ready} ms={WAIT_MS} onClick={go}>{shop ? '🛍️ ไปดูที่ร้าน' : 'เข้าใจแล้ว'}</WaitButton>
          </div>
        </div>
      </div>
    </div>
  );
}

// Lane of stage 1 scrolling, characters wearing the new things running across (a runner's pet runs behind it).
const PET_DROP = 0;
function Banner({ look }) {
  const ref = useRef(null);
  const [w, setW] = React.useState(700);
  React.useLayoutEffect(() => { if (ref.current) setW(ref.current.clientWidth + 80); }, []);
  const L = 'assets/bg/lanes/';
  return (
    <div ref={ref} className="pn-banner" aria-hidden="true" style={{ '--pn-w': w + 'px' }}>
      <div className="pn-lay" style={{ top: 0, backgroundImage: `url(${L}s1-sky.png)`, backgroundSize: 'auto 100%', animationDuration: '30s' }}/>
      <div className="pn-lay" style={{ height: 48, backgroundImage: `url(${L}s1-field.png)`, backgroundSize: 'auto 74px', backgroundPositionY: 'bottom', animationDuration: '9s' }}/>
      <div className="pn-lay" style={{ height: 26, backgroundImage: `url(${L}s1-front.png)`, backgroundSize: 'auto 46px', backgroundPositionY: 'bottom', animationDuration: '3s' }}/>
      <div className="pn-title">{PATCH.banner}</div>
      {PATCH.runners.map((r, i) => (
        <div key={i} className="pn-run" style={{ animationDelay: (-9 * i / PATCH.runners.length) + 's', display: 'flex', alignItems: 'flex-end' }}>
          {r.pet && <CharKit.PetCanvas id={r.pet} pose="run" scale={1} style={{ marginRight: -14, marginBottom: PET_DROP }}/>}
          <CharKit.CharCanvas config={look({ ...r, pet: undefined })} anim="run" scale={1}/>
        </div>))}
    </div>
  );
}
