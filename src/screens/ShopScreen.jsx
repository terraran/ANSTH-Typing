// Dress-up shop = the character screen when the shop is on (EDITION.shop).
// Free looks and bought ones are put on right away; shop looks can be tried on, then bought with gems 💎.
// Mock: .claude/mock/shop.html
import { PET_PRICE, SHOP_SOON, itemKey, laterOf, newCount, ownsLook, priceOf, rewardOf, unownedKeys } from '../data/shop';
import { XMAS } from '../data/season';
import { FIRST_GEMS, HW_GEMS, RACE_GEMS, REPLAYS_PER_DAY, SAME_OPP_PER_DAY, WEEKLY_GEMS, lessonBonus } from '../engine/gems';
import { Gem, fmtGems } from '../ui/gems';
import { PxButton, Sprite, useShortScreen } from '../ui/pixel';
import { Loading } from '../ui/Loading';

// Trying an item on. An outfit of the other gender also brings that gender's hair when the current hair is the other
// gender's (m… / f… styles, buzz counts as a boy's) — so a girl card looks like a girl; the hairstyle tab can change it back.
const isGirlHair = h => /^f\d/.test(h || '');
function lookOf(d, it) {
  if (it.k !== 'body') return { [it.k]: it.id };
  const girl = CharKit.genderOf(it.id) === 'girl';
  const same = girl === (CharKit.genderOf(d.body) === 'girl');          // same gender as now: the hair is the player's choice
  return { body: it.id, hair: same || girl === isGirlHair(d.hair) ? d.hair : girl ? 'f02_ponytail' : 'm01_neat' };
}

const { useEffect, useLayoutEffect, useMemo, useRef, useState } = React;
const h = React.createElement;

const CATS = [
  { k: 'body', t: 'ชุด' }, { k: 'hat', t: 'หมวก' }, { k: 'face', t: 'แว่น' }, { k: 'beard', t: 'หนวด' }, { k: 'pet', t: 'สัตว์เลี้ยง' }, { k: 'hair', t: 'ทรงผม' }, { k: 'hairColor', t: 'สีผม' },
  { k: 'skin', t: 'สีผิว' }, { k: 'socks', t: 'ถุงเท้า' }, { k: 'shoes', t: 'รองเท้า' },
];
const THUMB = () => {
  const { FULL, HEAD } = CharKit.CROP;
  return { body: [FULL, 1.25], hat: [HEAD, 2], face: [{ x: 22, y: 12, w: 26, h: 18 }, 2.6], beard: [{ x: 20, y: 10, w: 30, h: 26 }, 2.2], hair: [HEAD, 2], hairColor: [HEAD, 2], skin: [HEAD, 2],
    socks: [{ x: 14, y: 40, w: 36, h: 22 }, 2.2], shoes: [{ x: 14, y: 44, w: 36, h: 18 }, 2.4] };
};
const RPG_ICON = { warrior: '⚔️', mage: '🔮', archer: '🏹', rogue: '🗡️', cleric: '✨', fighter: '🥋', bard: '🎻',
  thaiwar: '🐘', knight: '🛡️', samurai: '⛩️', viking: '🪓', chinese: '🐉', xmas: '🎄',
  thairoyal: '🪷', jproyal: '🌸', euroyal: '👑', arroyal: '🕌', mongol: '🐎', roman: '🏛️' };
// An outfit's boy/girl pair: rpg_warrior_girl → 'rpg_warrior', the school uniform boy/girl → 'school' (null = no pair).
const pairOf = id => id === 'boy' || id === 'girl' ? 'school' : (/^(rpg_[a-z]+)_(boy|girl)$/.exec(id || '') || [])[1] || null;
const pairId = (pair, g) => pair === 'school' ? g : pair + '_' + g;
// Pairs whose boy and girl versions really look different (teacher, 2 Dec 2026): only these get ชาย / หญิง buttons.
// The others (warriors, RPG classes…) differ only in body shape — they always come in the character's own gender.
const TWO_LOOKS = new Set(['school', 'rpg_xmas', 'rpg_thairoyal', 'rpg_jproyal', 'rpg_euroyal', 'rpg_arroyal']);
const twoLooks = id => TWO_LOOKS.has(pairOf(id));
const nameOf = (k, id) => { const o = CharKit.OPTIONS[k].find(o => o.id === id); return o ? (o.outfit ? RPG_ICON[o.outfit] + ' ' : '') + o.name : id; };

export function ShopScreen({ initial, wallet, signedIn, onBuy, onSave, onBack }) {
  const short = useShortScreen();
  const owned = wallet?.owned || [];
  const gems = wallet?.gems || 0;
  const [saved, setSaved] = useState(() => CharKit.sanitize(initial) || CharKit.defaults('boy'));
  const [draft, setDraft] = useState(saved);
  const [cat, setCat] = useState('hat');
  const [filter, setFilter] = useState('all');
  // Outfit tab: show the boy or the girl version (teacher, 2 Dec 2026). null = the character's own; one purchase owns both.
  const [sex, setSex] = useState(null);
  const [cardSex, setCardSex] = useState({});            // a card's own 👦 / 👧 pick: pair → 'boy' | 'girl'
  const [page, setPage] = useState(0);
  const [anim, setAnim] = useState('idle');
  const [modal, setModal] = useState(null);          // null | 'confirm' | 'bought' | 'how'
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ t: '', c: '' });
  const [fit, setFit] = useState({ cols: 4, rows: 3 });
  const [ready, setReady] = useState(false);
  const gridRef = useRef(null), laneRef = useRef(null);
  const [laneScale, setLaneScale] = useState(4);
  const spot = CharKit.usePetSpot('shop');           // character / pet offsets in the try-on lane (tuned with ?petedit=1)
  useEffect(() => { CharKit.load().then(() => setReady(true)).catch(() => setReady(true)); }, []);

  const un = unownedKeys(owned, draft);
  const trying = un[0] ? { k: un[0], id: draft[un[0]], price: priceOf(un[0], draft[un[0]], owned), reward: rewardOf(un[0], draft[un[0]]),
    later: laterOf(un[0], draft[un[0]]) } : null;

  // Items of this tab: what you wear now, then things to buy (cheapest first), then what you have; "coming soon" at the end.
  const items = useMemo(() => {
    // Outfits come in a boy and a girl version: the outfit tab shows the one picked on its 👦 / 👧 switch
    // (at first the character's own); other tabs follow the character.
    const gender = (cat === 'body' && sex) || CharKit.genderOf(draft.body);
    let list = CharKit.OPTIONS[cat].filter(o => o.gender ? o.gender === gender
        : cat === 'body' && (o.id === 'boy' || o.id === 'girl') ? o.id === gender : true)   // school uniform too
      .map(o => { const p = cat === 'body' && pairOf(o.id);
        const g = p && (TWO_LOOKS.has(p) ? cardSex[p] : CharKit.genderOf(draft.body));   // the card's own pick · same-look: the character's
        const id = g ? pairId(p, g) : o.id;
        return { k: cat, id, name: nameOf(cat, id), price: priceOf(cat, id, owned), reward: rewardOf(cat, id), later: laterOf(cat, id),
          own: ownsLook(owned, cat, id) }; });
    if (cat !== 'pet') list.sort((a, b) => ((b.id === saved[cat]) - (a.id === saved[cat])) || (a.own - b.own) || (a.price - b.price));
    (SHOP_SOON[cat] || []).forEach(([emoji, name, price]) => list.push({ k: cat, soon: true, emoji, name, price, id: 'soon-' + name }));
    if (filter === 'own') list = list.filter(i => !i.soon && i.own);
    if (filter === 'shop') list = list.filter(i => i.price > 0 || i.later);
    return list;
  }, [cat, filter, sex, cardSex, owned.join(','), saved[cat], CharKit.genderOf(draft.body)]);

  // How many cards fit (never scroll): cards at least 138 wide, 112 tall, at most 3 rows.
  useLayoutEffect(() => {
    const measure = () => {
      const g = gridRef.current, l = laneRef.current;
      if (g) {
        const W = g.clientWidth, H = g.clientHeight, gap = 8;
        setFit({ cols: Math.max(2, Math.floor((W + gap) / (138 + gap))), rows: Math.max(1, Math.min(3, Math.floor((H + gap) / (112 + gap)))) });
      }
      if (l) setLaneScale(Math.max(2.5, Math.min(short ? 4 : window.innerHeight > 900 ? 7 : 5, (l.clientHeight - 40) / 62, (l.clientWidth - 10) / 52)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    gridRef.current && ro.observe(gridRef.current); laneRef.current && ro.observe(laneRef.current);
    return () => ro.disconnect();
  }, [short]);

  const per = fit.cols * fit.rows, pages = Math.max(1, Math.ceil(items.length / per));
  const pg = Math.min(page, pages - 1);
  const shown = items.slice(pg * per, pg * per + per);

  const pick = it => { if (it.soon) return; setDraft(d => ({ ...d, ...lookOf(d, it) })); setMsg({ t: '', c: '' }); };
  const save = async () => {
    setBusy(true); setMsg({ t: '💾 กำลังบันทึก...', c: '#6A4A30' });
    try { const c = CharKit.sanitize(draft); await onSave(c); setSaved(c); setMsg({ t: '✅ บันทึกแล้ว!', c: '#2E7D32' }); }
    catch (e) { setMsg({ t: '⚠️ ' + (e?.message || 'บันทึกไม่สำเร็จ'), c: '#DC2626' }); }
    setBusy(false);
  };
  const buy = async () => {
    setBusy(true);
    try {
      await onBuy(itemKey(trying.k, trying.id), trying.price);
      // put it on and keep the look (only bought things go to the server)
      const c = CharKit.sanitize({ ...saved, [trying.k]: trying.id, ...(trying.k === 'hat' ? { hatColor: draft.hatColor } : {}) });
      setSaved(c);
      setModal('bought');
      onSave(c).catch(() => {});
    } catch (e) { setModal(null); setMsg({ t: '⚠️ ' + (e?.message || 'ซื้อไม่สำเร็จ'), c: '#DC2626' }); }
    setBusy(false);
  };

  // Keyboard: arrows move between cards, Enter puts it on (focus stays on the card buttons).
  const onGridKey = e => {
    const btns = [...gridRef.current.querySelectorAll('button.shop-card')];
    const i = btns.indexOf(document.activeElement); if (i < 0) return;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -fit.cols, ArrowDown: fit.cols }[e.key];
    if (move == null) return;
    e.preventDefault();
    const j = i + move;
    if (j >= 0 && j < btns.length) btns[j].focus();
    else if (pages > 1) setPage((pg + (j < 0 ? pages - 1 : 1)) % pages);
  };

  if (!ready) return <Loading/>;
  const [thumbCrop, thumbScale] = THUMB()[cat] || THUMB().body;
  const sameAsSaved = JSON.stringify(CharKit.sanitize(draft)) === JSON.stringify(saved);

  let action;
  if (trying && trying.later) action = <>
    <PxButton disabled style={{ width: '100%', minHeight: short ? 42 : 48, fontSize: 16 }}>🔒 เร็ว ๆ นี้</PxButton>
    <div style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#B45309' }}>{trying.later}</div></>;
  else if (trying && trying.reward) action = <>
    <PxButton disabled style={{ width: '100%', minHeight: short ? 42 : 48, fontSize: 16 }}>🔒 รางวัลอีเวนต์</PxButton>
    <div style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#B45309' }}>ได้เมื่อ{trying.reward} (กิจกรรมเทศกาลหิมะ)</div></>;
  else if (trying && !signedIn) action = <>
    <PxButton disabled style={{ width: '100%', minHeight: short ? 42 : 48, fontSize: 16 }}>ซื้อ <Gem/> {fmtGems(trying.price)}</PxButton>
    <div style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#B45309' }}>เข้าสู่ระบบก่อนถึงจะสะสมเพชรและซื้อของได้</div></>;
  else if (trying && gems >= trying.price) action = <>
    <PxButton onClick={() => setModal('confirm')} style={{ width: '100%', minHeight: short ? 42 : 48, fontSize: 16 }}>ซื้อ <Gem/> {fmtGems(trying.price)}</PxButton>
    <div style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#6A4A30' }}>ลองใส่อยู่ — ยังไม่ได้ซื้อ</div></>;
  else if (trying) action = <>
    <PxButton disabled style={{ width: '100%', minHeight: short ? 42 : 48, fontSize: 16 }}>เพชรไม่พอ</PxButton>
    <div style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: '#B4532A' }}>ขาดอีก {fmtGems(trying.price - gems)} เพชร · ได้ดาวใหม่ได้เพชรเยอะสุด!</div></>;
  else action = <>
    <PxButton onClick={save} disabled={busy || sameAsSaved} style={{ width: '100%', minHeight: short ? 42 : 48, fontSize: 16 }}>💾 บันทึกตัวละคร</PxButton>
    <div role="status" style={{ fontSize: 12.5, fontWeight: 700, textAlign: 'center', color: msg.c, minHeight: 17 }}>
      {msg.t || (!signedIn ? 'ยังไม่ได้เข้าสู่ระบบ — บันทึกไว้ในเครื่องนี้เท่านั้น' : '')}</div></>;

  return (
    <div className="px-fill shop" style={{ color: '#3B2416' }}>
      <div className="shop-left">
        <div>
          <div style={{ fontSize: short ? 18 : 21, fontWeight: 800, lineHeight: 1.2 }}>🛍️ ร้านแต่งตัว</div>
          <div style={{ fontSize: 12.5, color: '#6A4A30' }}>กดของเพื่อลองใส่ · ของที่มีแล้วใส่ได้เลย</div>
        </div>
        <div ref={laneRef} className="shop-lane px-lane">
          {un.length > 0 && <div className="tag">👀 ลองใส่: {un.map(k => nameOf(k, draft[k])).join(', ')}</div>}
          <CharKit.CharCanvas config={draft} anim={anim} scale={laneScale}
            style={CharKit.petOf(draft.pet) ? { transform: `translate(${spot.cx * laneScale}px,${spot.cy * laneScale}px)` } : undefined}/>
          {CharKit.petOf(draft.pet) && <CharKit.PetCanvas id={draft.pet} pose={anim === 'run' ? 'run' : 'idle'} scale={laneScale * CharKit.PET_LOOK * spot.ps}
            style={{ marginLeft: -laneScale * 14, marginBottom: laneScale * (2 - 4 * CharKit.PET_LOOK * spot.ps),
              transform: `translate(${spot.px * laneScale}px,${spot.py * laneScale}px)` }}/>}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className={'shop-pill' + (anim === 'idle' ? ' on' : '')} onClick={() => setAnim('idle')}>🧍 ยืน</button>
          <button className={'shop-pill' + (anim === 'run' ? ' on' : '')} onClick={() => setAnim('run')}>🏃 วิ่ง</button>
          {un.length > 0 && <button className="shop-pill" onClick={() => setDraft(saved)}>↩ ถอด</button>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{action}</div>
      </div>

      <div className="shop-right">
        <div className="shop-tabs" role="tablist">
          {CATS.map(c => (
            <button key={c.k} role="tab" aria-selected={c.k === cat} className={'shop-tab' + (c.k === cat ? ' on' : '')}
              onClick={() => { setCat(c.k); setPage(0); }}>
              {c.t}{newCount(owned, c.k) > 0 && <span className="dot">ใหม่ {newCount(owned, c.k)}</span>}
            </button>))}
        </div>
        {cat === 'hat' && isCap(draft.hat) && <CapColors value={draft.hatColor} free={ownsLook(owned, 'hat', draft.hat)}
          onPick={id => setDraft(d => ({ ...d, hatColor: id }))}/>}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, fontWeight: 700 }}>
          แสดง: {[['all', 'ทั้งหมด'], ['own', 'มีแล้ว'], ['shop', 'ในร้าน']].map(([v, t]) => (
            <button key={v} className={'shop-chip' + (filter === v ? ' on' : '')} onClick={() => { setFilter(v); setPage(0); }}>{t}</button>))}
          {cat === 'pet' && <button className="shop-chip" style={{ marginLeft: 'auto' }} onClick={() => setModal('book')}>📖 สมุดสะสม</button>}
          {cat === 'body' && <span style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
            ชุดของ: {[['boy', '👦 ชาย'], ['girl', '👧 หญิง']].map(([g, t]) => {
              const on = (sex || CharKit.genderOf(draft.body)) === g;
              return <button key={g} className={'shop-chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { setSex(g); setCardSex({}); setPage(0); }}>{t}</button>;
            })}</span>}
        </div>
        <div ref={gridRef} className="shop-grid" onKeyDown={onGridKey}
          style={{ gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${fit.rows}, minmax(0, 1fr))` }}>
          {shown.map(it => {
            if (it.soon) return (
              <div key={it.id} className="shop-card soon" title="ยังไม่มีขาย — เร็ว ๆ นี้">
                <span style={{ position: 'absolute', top: 2, right: 4, fontSize: 15 }}>🔒</span>
                <div className="th" style={{ fontSize: 40 }}>{it.emoji}</div>
                <div className="nm">{it.name}</div><div className="pr">เร็ว ๆ นี้</div>
              </div>);
            const eq = saved[it.k] === it.id, tr = draft[it.k] === it.id && !eq;
            return (
              <button key={it.id} className={'shop-card' + (eq ? ' eq' : '') + (tr ? ' try' : '')} onClick={() => pick(it)}
                aria-label={it.name + (eq ? ' ใส่อยู่' : it.own ? '' : ' ราคา ' + it.price + ' เพชร')}>
                {(it.price > 0 || it.later) && !it.own && <span className="new">ใหม่</span>}
                {it.k === 'body' && twoLooks(it.id) && <span className="shop-sex">{['boy', 'girl'].map(g => {
                  const on = CharKit.genderOf(it.id) === g;
                  return <i key={g} role="button" className={on ? 'on' : ''} aria-label={(g === 'boy' ? 'แบบชาย' : 'แบบหญิง') + ' ' + it.name}
                    onClick={e => { e.stopPropagation(); const p = pairOf(it.id);
                      setSex(s => s || CharKit.genderOf(draft.body));      // the other cards stay as they are (they'd follow the character)
                      setCardSex(s => ({ ...s, [p]: g })); pick({ ...it, id: pairId(p, g) }); }}>
                    {g === 'boy' ? 'ชาย' : 'หญิง'}</i>; })}</span>}
                <div className="th">
                  {it.k === 'pet'
                    ? (CharKit.petOf(it.id) ? <CharKit.PetCanvas id={it.id} scale={3} crop={CharKit.PET_THUMB} still style={{ height: '100%', maxHeight: 120, width: 'auto', maxWidth: '100%' }}/>
                      : <span style={{ fontSize: 30, opacity: .5 }}>🚫</span>)
                    : <CharKit.CharCanvas config={{ ...draft, ...lookOf(draft, it) }} crop={thumbCrop} scale={thumbScale} still
                        style={{ height: '100%', maxHeight: thumbCrop.h * thumbScale * 1.6, width: 'auto', maxWidth: '100%' }}/>}
                </div>
                <div className="nm">{it.name}</div>
                {eq ? <div className="own">✓ ใส่อยู่</div>
                  : it.own ? <div className="own">{it.price || it.reward ? 'มีแล้ว' : 'ฟรี'}</div>
                  : it.reward ? <div className="pr">🔒 รางวัล</div>
                  : it.later ? <div className="own">🔒 เร็ว ๆ นี้</div>
                  : <div className={'pr' + (gems < it.price ? ' poor' : '')}><Gem/>{fmtGems(it.price)}</div>}
              </button>);
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flex: 'none' }}>
          <button onClick={() => setModal('how')} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit',
            fontSize: 12.5, fontWeight: 700, color: '#6A4A30', textDecoration: 'underline dotted' }}>💎 ได้เพชรจากอะไรบ้าง?</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 11 }}>
            {pages > 1 && <>
              <button className="sp sp-i_left px-icon-btn" style={{ zoom: 0.75 }} aria-label="หน้าก่อน" onClick={() => setPage((pg + pages - 1) % pages)}/>
              {pg + 1}/{pages}
              <button className="sp sp-i_right px-icon-btn" style={{ zoom: 0.75 }} aria-label="หน้าถัดไป" onClick={() => setPage((pg + 1) % pages)}/>
            </>}
            <PxButton onClick={onBack} style={{ minHeight: 'var(--hb)', fontSize: 14, padding: '0 12px', marginLeft: 8 }}>← กลับ</PxButton>
          </div>
        </div>
      </div>

      {modal && <ShopModal kind={modal} trying={trying} gems={gems} draft={draft} saved={saved} busy={busy} owned={owned}
        onClose={() => setModal(null)} onBuy={buy}/>}
    </div>
  );
}

// Cap colours: shows while a cap is on (worn or tried). Free once the cap is bought (mock .claude/mock/cap-color-mock.html).
const isCap = id => !!CharKit.OPTIONS.hat.find(o => o.id === id && o.cap);
function CapColors({ value, free, onPick }) {
  return (
    <div className="shop-caps" role="radiogroup" aria-label="สีแก๊ป">
      สีแก๊ป:
      {CharKit.OPTIONS.hatColor.map(c => (
        <button key={c.id} role="radio" aria-checked={c.id === value} aria-label={c.name} title={c.name}
          className={'shop-sw' + (c.id === value ? ' on' : '')} style={{ background: c.swatch }} onClick={() => onPick(c.id)}/>))}
      <small>{free ? 'เปลี่ยนสีได้ฟรี' : 'ลองสีได้ · ซื้อแก๊ปครั้งเดียวได้ทุกสี'}</small>
    </div>
  );
}

function ShopModal({ kind, trying, gems, draft, saved, busy, owned, onClose, onBuy }) {
  const bsp = CharKit.usePetSpot(kind === 'bought' && CharKit.petOf(saved?.pet) ? 'bought' : null);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const title = kind === 'confirm' ? 'ซื้อของชิ้นนี้?' : kind === 'bought' ? 'ได้ของใหม่แล้ว! 🎉' : kind === 'book' ? '📖 สมุดสะสมสัตว์เลี้ยง' : 'ได้เพชรจากอะไรบ้าง? 💎';
  const pet = trying && trying.k === 'pet' && CharKit.petOf(trying.id), kind_ = pet && CharKit.PET_KINDS.find(k => k.id === pet.kind);
  const cat = trying && CATS.find(c => c.k === trying.k)?.t;
  const row = (a, b, head) => head
    ? <tr><td colSpan={2} style={{ fontWeight: 800, background: '#F3E3B8', padding: '3px 6px' }}>{a}</td></tr>
    : <tr><td style={{ borderBottom: '2px dashed #D8C49A', padding: '3px 6px' }}>{a}</td>
        <td style={{ borderBottom: '2px dashed #D8C49A', padding: '3px 6px', textAlign: 'right', whiteSpace: 'nowrap',
          fontFamily: "'Press Start 2P', monospace", fontSize: 10 }}>{b}</td></tr>;
  return (
    <div className="shop-veil" onClick={e => { if (e.target === e.currentTarget && kind !== 'confirm') onClose(); }}>
      <div style={{ width: kind === 'book' ? 'min(640px, 94vw)' : 'min(520px, 92vw)', display: 'flex', flexDirection: 'column' }}>
        <div className="px-head" style={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF6D8',
          fontWeight: 800, fontSize: 19, textShadow: '2px 2px 0 #2B4A3A', marginBottom: -6, position: 'relative' }}>{title}</div>
        <div className="px-panel" style={{ padding: '8px 16px 12px', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', textAlign: 'center' }}>
          {kind === 'confirm' && <>
            {pet ? <CharKit.PetCanvas id={trying.id} scale={3}/>
              : <CharKit.CharCanvas config={{ ...saved, [trying.k]: trying.id, ...(trying.k === 'hat' ? { hatColor: draft.hatColor } : {}) }} scale={3}/>}
            <div style={{ fontSize: 18, fontWeight: 800 }}>{cat} {nameOf(trying.k, trying.id)}</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 22, color: '#1F5F7A', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Gem size="m"/>{fmtGems(trying.price)}</div>
            {trying.k === 'body' && twoLooks(trying.id) && <div style={{ fontSize: 14, fontWeight: 800, color: '#1F5F7A',
              background: '#E4F6FA', border: '2px dashed #1F5F7A', padding: '3px 10px' }}>✔ ซื้อครั้งเดียว ได้ทั้งแบบชาย 👦 และหญิง 👧</div>}
            {pet && <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1F5F7A', background: '#E4F6FA', border: '2px dashed #1F5F7A', padding: '3px 10px' }}>
              {trying.price === PET_PRICE.more ? `✔ ราคาพิเศษ: มี${kind_.name}แล้ว ลายเพิ่มลายละ ${PET_PRICE.more}`
                : `${kind_.emoji} ${kind_.name}ตัวแรก · ลายอื่นของ${kind_.name}ต่อจากนี้ลายละ ${PET_PRICE.more} เพชร`}</div>}
            <div style={{ fontSize: 13, color: '#6A4A30' }}>เหลือ {fmtGems(gems - trying.price)} เพชร · ซื้อแล้วเก็บไว้ตลอด (ขายคืนไม่ได้)</div>
            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <PxButton onClick={onClose} disabled={busy} style={{ flex: 1, minHeight: 46, fontSize: 16 }}>ยังก่อน</PxButton>
              <PxButton onClick={onBuy} disabled={busy} autoFocus style={{ flex: 1, minHeight: 46, fontSize: 16 }}>{busy ? 'กำลังซื้อ...' : 'ซื้อเลย!'}</PxButton>
            </div>
          </>}
          {kind === 'bought' && <>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <CharKit.CharCanvas config={saved} anim="cheer" scale={3} style={bsp ? { transform: `translate(${bsp.cx * 3}px,${bsp.cy * 3}px)` } : undefined}/>
              {bsp && <CharKit.PetCanvas id={saved.pet} pose="cheer" scale={3 * CharKit.PET_LOOK * bsp.ps}
                style={{ marginLeft: -36, marginBottom: 6 - 12 * CharKit.PET_LOOK * bsp.ps, transform: `translate(${bsp.px * 3}px,${bsp.py * 3}px)` }}/>}
            </div>
            <div style={{ fontSize: 13, color: '#6A4A30' }}>ใส่ให้แล้ว และบันทึกตัวละครแล้ว</div>
            <PxButton onClick={onClose} autoFocus style={{ width: '100%', minHeight: 46, fontSize: 16 }}>เยี่ยม!</PxButton>
          </>}
          {kind === 'book' && <PetBook owned={owned} onClose={onClose}/>}
          {kind === 'how' && <>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13, textAlign: 'left' }}><tbody>
              {row('📖 บทเรียน (ทุกขั้น)', '', true)}
              {row('ได้ดาวครั้งแรก ⭐ / ⭐⭐ / ⭐⭐⭐', FIRST_GEMS.slice(1).join('/'))}
              {row('ด่านยากขึ้น ได้มากขึ้น (ด่าน 9 = 2 เท่า)', '×1–×2')}
              {row(`เล่นซ้ำ (ได้ ${REPLAYS_PER_DAY} ครั้ง/ขั้น/วัน)`, '8–40')}
              {row('🎉 โบนัสจบบท (ดาวครบทุกขั้น · ครั้งเดียวต่อบท)', `${lessonBonus(1)}–${lessonBonus(9)}`)}
              {row('📒 การบ้าน', '', true)}
              {row('ส่งผ่าน · ดาวละ (สูงสุด 350 ต่อการบ้าน)', `${HW_GEMS.pass} · ${HW_GEMS.star}`)}
              {row('📝 แบบทดสอบประจำสัปดาห์', '', true)}
              {row('เข้าร่วม · ทำลายสถิติตัวเอง', `${WEEKLY_GEMS.join} · +${WEEKLY_GEMS.best}`)}
              {row('อันดับ 1 / 2 / 3 ในห้อง', WEEKLY_GEMS.place.slice(0, 3).join('/'))}
              {row(`อันดับ 4–${WEEKLY_GEMS.place.length} ในห้อง`, `${WEEKLY_GEMS.place[3]}`)}
              {row('🏁 แข่ง (ต้องแข่งจนจบ)', '', true)}
              {row(`1v1 ชนะ (กับเพื่อนคนเดิม ${SAME_OPP_PER_DAY} รอบ/วัน)`, `${RACE_GEMS.win}`)}
              {row('Battle Royale อันดับ 1 (วันละครั้ง)', `${RACE_GEMS.first}`)}
              {row('🔑 ห้องครู: อันดับ 1–3 · แข่งจนจบ', `${RACE_GEMS.teacherTop} · ${RACE_GEMS.teacher}`)}
            </tbody></table>
            <PxButton onClick={onClose} autoFocus style={{ width: '100%', minHeight: 46, fontSize: 16 }}>เข้าใจแล้ว</PxButton>
          </>}
        </div>
      </div>
    </div>
  );
}

// Collection book (teacher, Dec 2026): every pet by kind — owned ones in colour, the others a dark shadow + how to get it.
function PetBook({ owned, onClose }) {
  const has = id => owned.includes('pet:' + id);
  const pets = CharKit.PETS.filter(p => p.kind);
  const hint = p => {
    const r = rewardOf('pet', p.id), l = laterOf('pet', p.id);
    if (r) return '🏆 ' + r;
    if (l) return '🔒 หลังเทศกาลหิมะ';
    return <><Gem/> {fmtGems(priceOf('pet', p.id, owned))}</>;
  };
  return <>
    <div style={{ fontSize: 14, fontWeight: 800, color: '#6A4A30' }}>สะสมแล้ว {pets.filter(p => has(p.id)).length} / {pets.length} ตัว</div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {CharKit.PET_KINDS.map(k => (
        <div key={k.id} style={{ display: 'grid', gridTemplateColumns: '96px repeat(4, 1fr)', alignItems: 'center', gap: 4,
          borderBottom: '2px dashed #D8C49A', paddingBottom: 2 }}>
          <div style={{ fontWeight: 800, fontSize: 13, textAlign: 'left' }}>{k.emoji} {k.name}</div>
          {pets.filter(p => p.kind === k.id).map(p => (
            <div key={p.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
              <CharKit.PetCanvas id={p.id} pose={has(p.id) ? 'idle' : 'shadow'} crop={CharKit.PET_THUMB} scale={1.5}/>
              <div style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%',
                color: has(p.id) ? '#2E7D32' : '#6A4A30', display: 'flex', alignItems: 'center', gap: 2 }}>
                {has(p.id) ? '✓ ' + p.name : hint(p)}</div>
            </div>))}
        </div>))}
    </div>
    <PxButton onClick={onClose} autoFocus style={{ width: '100%', minHeight: 42, fontSize: 16 }}>ปิด</PxButton>
  </>;
}
