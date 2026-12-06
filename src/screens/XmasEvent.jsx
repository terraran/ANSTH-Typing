// Snow festival screens ❄️: the weekly reindeer race (pick an opponent · result) and the gift calendar.
// Data + rules: src/data/xmasEvent.js · mock: .claude/mock/xmas.html (?s=pick, ?s=cal)
import { CAL_BACK_PER_DAY, CAL_DAYS, EVENT_GEMS, OPPS, artUrl, calPrize, dayIndex, eventLesson, oppCpm, oppState } from '../data/xmasEvent';
import { Gem, fmtGems } from '../ui/gems';
import { INK, PxButton, PxPanel, useShortScreen } from '../ui/pixel';
import { GuidePortrait } from '../ui/Guide';
import { giftSound } from '../ui/sound';

const { useEffect, useState } = React;
const GIFT = 'assets/xmas/gift/';

if (typeof document !== 'undefined' && !document.getElementById('xmas-css')) {
  const st = document.createElement('style');
  st.id = 'xmas-css';
  st.textContent = `
.xe-opps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.xe-opp{background:#FFF6DE;border:3px solid ${INK};padding:8px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;position:relative;text-align:center}
.xe-opp.lock{filter:grayscale(.85);opacity:.75}
.xe-stage{width:100%;height:96px;background:linear-gradient(#BFD6EA,#E9F2FA 72%,#fff 72%);border:3px solid ${INK};position:relative;overflow:hidden}
.xe-run{position:absolute;left:50%;bottom:4px;image-rendering:pixelated;background-repeat:no-repeat;animation:xe-run var(--d) steps(var(--n)) infinite}
@keyframes xe-run{from{background-position:calc(var(--w) * -1) 0}to{background-position:calc(var(--w) * -1 * (var(--n) + 1)) 0}}
.xe-opp b{font-size:18px}
.xe-spd{font-size:12.5px;font-weight:700;color:#6A4A30;line-height:1.35}
.xe-rw{display:flex;align-items:center;gap:6px;background:#E8F4FF;border:2px solid ${INK};padding:3px 8px;width:100%;font-size:13px;font-weight:600;line-height:1.3;text-align:left}
.xe-rw .ic{flex:none;width:48px;height:44px;display:flex;align-items:center;justify-content:center;font-size:26px;overflow:hidden}
.xe-chip{display:inline-flex;align-items:center;gap:3px;background:#FFE7A3;border:2px solid ${INK};border-radius:4px;padding:0 7px;font-size:13px;font-weight:700;white-space:nowrap}
.xe-won{position:absolute;right:6px;top:6px;background:#4ADE80;border:2px solid ${INK};font-size:11px;font-weight:800;padding:1px 6px;z-index:2}
.xe-rules{font-size:12.5px;font-weight:600;color:#6A4A30;line-height:1.55;background:#FFF6DE;border:2px dashed #C9A97A;padding:5px 10px}
.xe-dim{position:fixed;inset:0;background:rgba(24,14,8,.5);display:flex;align-items:center;justify-content:center;z-index:120;padding:12px}
.xe-pop{animation:xe-pop .3s ease-out}@keyframes xe-pop{0%{transform:scale(.85);opacity:0}}
.xe-wk{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center;font-weight:800;font-size:12px;color:#6A4A30}
.xe-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(5,minmax(0,1fr));gap:5px}
.xe-day{position:relative;border:3px solid ${INK};background:#FFF6DE;display:flex;align-items:center;justify-content:center;min-height:0;padding:0;font-family:inherit;color:${INK}}
.xe-day.empty{visibility:hidden}
.xe-day .n{position:absolute;left:4px;top:1px;font-size:11px;font-weight:800}
.xe-day .gf{height:62%;max-height:56px;image-rendering:pixelated;margin-top:4px}
.xe-day.big .gf{height:76%;max-height:72px}
.xe-day .st{position:absolute;left:0;right:0;bottom:1px;font-size:10.5px;font-weight:800;line-height:1.1}
.xe-day.future{background:#EFE6D2}.xe-day.future .gf{filter:var(--hue) saturate(.6) brightness(.95)}
.xe-day.today{background:#FFF0B8;box-shadow:0 0 0 3px #FFC23D,0 0 14px 3px #FFE58A;z-index:2}
.xe-day.can{cursor:pointer}.xe-day.today.can .gf{animation:xe-shake 1.4s ease-in-out infinite}
@keyframes xe-shake{0%,60%,100%{transform:none}65%{transform:rotate(-7deg)}72%{transform:rotate(7deg)}79%{transform:rotate(-5deg)}86%{transform:rotate(4deg)}}
.xe-day.missed{background:#E4DED3}.xe-day.missed .gf{filter:grayscale(1) opacity(.45)}.xe-day.missed.can .gf{filter:grayscale(.5) opacity(.85)}
.xe-day.open{background:#E6F6E9}.xe-day .got{font-size:14px;font-weight:800;line-height:1.15;margin-top:6px}
.xe-day .got small{display:block;font-size:10px;font-weight:700;color:#6A4A30}`;
  document.head.appendChild(st);
}

const Runner = ({ o, scale = 1 }) => {
  const a = o.art;
  return <span className="xe-run" aria-hidden="true" style={{ width: a.w * scale, height: a.h * scale, marginLeft: -a.w * scale / 2,
    backgroundImage: `url(${artUrl(o)})`, backgroundSize: `${a.w * scale * (a.n + 1)}px ${a.h * scale}px`,
    '--w': a.w * scale + 'px', '--n': a.n, '--d': (a.n * a.ms) + 'ms' }}/>;
};

// ── Pick an opponent ──
export function XmasEventScreen({ progress, wallet, signedIn, character, onRace, onCalendar, onBack }) {
  const short = useShortScreen();
  const won = wallet?.event?.won || [];
  const e = eventLesson(progress);
  const target = e ? e.target : 5;
  // Reward pictures: the beard on my own character · the outfit (prototype art, boy or girl like my character) · the pet
  const me = window.CharKit ? (CharKit.sanitize(character) || CharKit.defaults('boy')) : null;
  const girl = me && CharKit.genderOf(me.body) === 'girl';
  const pic = (src, h) => <img src={src} alt="" style={{ height: h, imageRendering: 'pixelated' }}/>;
  const rewardIcon = r => r.key === 'beard' && me
    ? <CharKit.CharCanvas config={{ ...me, beard: r.id }} crop={{ x: 18, y: 6, w: 30, h: 28 }} scale={1.4} still/>
    : r.key === 'body' ? pic(`assets/xmas/reward/outfit-${girl ? 'girl' : 'boy'}.png`, 64)
    : r.key === 'pet' ? pic('assets/xmas/reward/pet.png', 44)
    : r.emoji;
  return (
    <PxPanel title="🦌 แข่งกับขบวนเลื่อนหิมะ · กิจกรรมรายสัปดาห์" style={{ width: '100%', maxWidth: 1080, margin: '0 auto' }}
      bodyStyle={{ padding: short ? '6px 12px 8px' : '10px 14px 12px', display: 'flex', flexDirection: 'column', gap: short ? 6 : 10 }}>
      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#6A4A30' }}>
        ทุกสัปดาห์มีคู่แข่งตัวใหม่ที่เร็วขึ้นเรื่อย ๆ! เรนเดียร์น้อยวิ่งตาม<b>เป้าของด่าน {e ? e.stage : 1}</b> ที่เราไปถึง ส่วนตัวต่อไปวิ่งเร็วเท่ากันทุกคน
      </div>
      <div className="xe-opps">
        {OPPS.map((o, i) => {
          const st = oppState(i, won), has = won.includes(o.id);
          return (
            <div key={o.id} className={'xe-opp' + (st.ok ? '' : ' lock')}>
              {has && <span className="xe-won">ชนะแล้ว ✓</span>}
              <div className="xe-stage" style={short ? { height: 80 } : null}><Runner o={o} scale={o.art.w > 150 ? (short ? 0.9 : 1) : o.art.h > 50 ? (short ? 1 : 1.25) : 1.5}/></div>
              <b>{o.emoji} {o.name}</b>
              <span className="xe-spd">{o.how}{!o.start && <> · {oppCpm(o, target)} แป้น/นาที</>}</span>
              <div className="xe-rw"><span className="ic">{rewardIcon(o.reward)}</span>
                <span>{has ? '✓ ได้แล้ว: ' : 'รางวัล: '}<b>{o.reward.name}</b>{o.reward.key === 'pet' && <><br/><small>สัตว์เลี้ยงตัวแรกของเกม!</small></>}</span></div>
              <span className="xe-chip">{has ? <>ชนะซ้ำ <Gem/>{EVENT_GEMS.repeat}</> : <>ชนะครั้งแรก <Gem/>{fmtGems(o.gems)}</>}</span>
              {st.ok
                ? <PxButton color={o.id === 'santa' ? 'red' : undefined} onClick={() => onRace(o)} style={{ minHeight: short ? 38 : 44, fontSize: 16, padding: '0 18px' }}>แข่งเลย!</PxButton>
                : <span style={{ fontSize: 14, fontWeight: 800, color: '#6A4A30', minHeight: short ? 38 : 44, display: 'flex', alignItems: 'center' }}>{st.why}</span>}
            </div>);
        })}
      </div>
      <div className="xe-rules">
        คู่แข่งตัวใหม่มาทุกสัปดาห์ · ตัวที่ผ่านมาแล้วยังแข่งได้ถึง 2 ม.ค. (ต้องชนะตามลำดับ) · ชนะซ้ำ <Gem/>{EVENT_GEMS.repeat} · แข่งจนจบแต่แพ้ <Gem/>{EVENT_GEMS.lost} ·
        ได้เพชรวันละ {EVENT_GEMS.perDay} รอบ · {signedIn ? <b>แข่งจบ 1 รอบ = เปิดกล่องของขวัญวันนี้ได้</b> : <b>ผู้เล่นทดลองแข่งได้ แต่ไม่ได้รับรางวัล</b>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        <PxButton onClick={onBack} style={{ minHeight: 'var(--hb)', fontSize: 14 }}>← หน้าหลัก</PxButton>
        <PxButton color="red" onClick={onCalendar} style={{ minHeight: 'var(--hb)', fontSize: 14 }}>🎁 ปฏิทินของขวัญ</PxButton>
      </div>
    </PxPanel>
  );
}

// ── After the race (over the practice screen) ──
// res = { won, first, earned, guest, err } · busy while the server answers
export function XmasResult({ opp, res, cpm, onAgain, onBack, onCalendar }) {
  useEffect(() => {
    const k = e => { if (e.key === 'Enter') { e.preventDefault(); onAgain(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [onAgain]);
  const won = res?.won;
  return ReactDOM.createPortal(
    <div className="xe-dim">
      <PxPanel style={{ width: 'min(560px, 94vw)' }} bodyStyle={{ padding: '12px 18px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
        <div className="xe-pop" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          {(() => { const sc = opp.art.w > 150 ? 1.25 : 1.5;
            return <div style={{ position: 'relative', width: Math.max(220, opp.art.w * sc), height: opp.art.h * sc + 6 }}><Runner o={opp} scale={sc}/></div>; })()}
          <div style={{ fontSize: 26, fontWeight: 800 }}>{won ? `แซง${opp.name}ได้! 🎉` : `${opp.name}เข้าเส้นก่อน!`}</div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{won ? 'เร็วกว่าขบวนเลื่อนหิมะ' : 'เกือบแล้ว ลองอีกครั้งนะ'} · {cpm} แป้น/นาที</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', minHeight: 30 }}>
            {!res || res.pending ? <span className="xe-chip">⏳ กำลังบันทึก...</span>
              : res.guest ? <span className="xe-chip">ผู้เล่นทดลองไม่ได้รับรางวัล</span>
              : res.err ? <span className="xe-chip" style={{ background: '#FECACA' }}>⚠️ {res.err}</span>
              : <>
                {res.earned > 0 && <span className="xe-chip"><Gem/>+{res.earned}</span>}
                {res.first && <span className="xe-chip" style={{ background: '#D7F0FF' }}>ได้ {opp.reward.emoji} {opp.reward.name}!</span>}
                {res.earned === 0 && <span className="xe-chip">วันนี้ได้เพชรครบ {EVENT_GEMS.perDay} รอบแล้ว</span>}
              </>}
          </div>
          {res?.first && opp.reward.key !== 'pet' && <div style={{ fontSize: 13, fontWeight: 700, color: '#6A4A30' }}>ใส่ได้ที่ร้านแต่งตัว</div>}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <PxButton onClick={onAgain} style={{ minHeight: 44, fontSize: 15, padding: '0 16px' }}>↺ แข่งอีกครั้ง</PxButton>
          <PxButton color="gold" onClick={onCalendar} style={{ minHeight: 44, fontSize: 15, padding: '0 16px' }}>🎁 ปฏิทินของขวัญ</PxButton>
          <PxButton color="blue" onClick={onBack} style={{ minHeight: 44, fontSize: 15, padding: '0 16px' }}>เลือกคู่แข่ง</PxButton>
        </div>
      </PxPanel>
    </div>, document.body);
}

// ── Gift calendar ──
const HUES = [0, 120, 210, 270];
export function XmasCalendar({ wallet, signedIn, onOpen, onBack }) {
  const short = useShortScreen();
  const ev = wallet?.event || { opened: [], keys: 0 };
  const today = dayIndex();
  const keys = signedIn ? ev.keys || 0 : 0;
  const [gift, setGift] = useState(null);       // { x, state: 'closed' | 'busy' | 'open', earned, err }
  const tryOpen = x => { if (!keys) return; setGift({ x, state: 'closed' }); };
  const doOpen = async () => {
    if (!gift || gift.state !== 'closed') return;
    setGift(g => ({ ...g, state: 'busy' })); giftSound();
    try { const r = await onOpen(gift.x.i); setGift(g => ({ ...g, state: 'open', earned: r?.earned ?? calPrize(g.x).gems })); }
    catch (e) { setGift(g => ({ ...g, state: 'open', err: e?.message || 'เปิดไม่สำเร็จ' })); }
  };
  useEffect(() => {
    if (!gift) return;
    const k = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); gift.state === 'closed' ? doOpen() : gift.state === 'open' && setGift(null); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const say = !signedIn ? 'เข้าสู่ระบบก่อนนะ ถึงจะเปิดกล่องของขวัญได้'
    : today >= 0 && ev.opened.includes(today) ? (keys ? `เปิดกล่องวันนี้แล้ว! ยังมีกุญแจ ${keys} ดอก เปิดกล่องที่พลาดไปได้` : 'เปิดกล่องวันนี้แล้ว! พรุ่งนี้มาใหม่นะ ❄️')
    : keys ? 'กล่องวันนี้เปิดได้แล้ว! กดที่กล่องที่เรืองแสงเลย'
    : 'เล่นจบ 1 บทก่อน (บทฝึก การบ้าน หรือแข่งกับเรนเดียร์ก็ได้) แล้วกลับมาเปิดกล่องวันนี้นะ';
  const first = CAL_DAYS[0].dow;
  return (
    <div style={{ width: '100%', maxWidth: 1120, margin: '0 auto', flex: '1 1 auto', minHeight: 0, display: 'flex', gap: 12 }}>
      <PxPanel title="🎁 ปฏิทินของขวัญ · เทศกาลหิมะ" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column' }}
        bodyStyle={{ padding: '6px 10px 8px', display: 'flex', flexDirection: 'column', gap: 5, flex: '1 1 auto', minHeight: 0 }}>
        <div className="xe-wk">{['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(d => <span key={d}>{d}</span>)}</div>
        <div className="xe-grid">
          {Array.from({ length: first }, (_, k) => <div key={'e' + k} className="xe-day empty"/>)}
          {CAL_DAYS.map(x => {
            const p = calPrize(x), opened = ev.opened.includes(x.i);
            const st = opened ? 'open' : x.i === today ? 'today' : today >= 0 && x.i < today ? 'missed' : 'future';
            const can = signedIn && keys > 0 && (st === 'today' || st === 'missed');
            const label = x.m === 0 ? `${x.d} ม.ค.` : x.d;
            return (
              <button key={x.i} className={`xe-day ${st}${p.big ? ' big' : ''}${can ? ' can' : ''}`} disabled={!can} onClick={() => can && tryOpen(x)}
                style={{ '--hue': p.big ? 'none' : `hue-rotate(${HUES[x.i % 4]}deg)` }} aria-label={`กล่องวันที่ ${label}`}>
                <span className="n">{label}</span>
                {opened ? <div className="got"><Gem/>{p.gems}{p.sub && <small>{p.sub}</small>}</div>
                  : <img className="gf" src={GIFT + (p.big ? 'big' : 'gift') + '.png'} alt="" style={{ filter: p.big ? undefined : `hue-rotate(${HUES[x.i % 4]}deg)` }}/>}
                {!opened && <span className="st">{st === 'today' ? (can ? 'กดเปิด! 🔑' : 'เล่น 1 บทก่อน') : st === 'missed' ? (can ? 'เปิดย้อนหลัง 🔑' : 'พลาด')
                  : p.big ? (x.m === 11 ? '🎄 คริสต์มาส' : '🎆 ปีใหม่') : ''}</span>}
              </button>);
          })}
        </div>
      </PxPanel>
      <div style={{ width: short ? 260 : 300, flex: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="px-wood xm-cap" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '0 2px', position: 'relative' }}>
          <GuidePortrait scale={short ? 1.25 : 1.5}/>
          <div style={{ flex: 1, background: '#FFF6DE', border: '3px solid ' + INK, padding: '5px 8px', fontSize: 14, fontWeight: 600, lineHeight: 1.45, color: INK }}>{say}</div>
        </div>
        <div style={{ background: '#FFF6DE', border: '3px solid ' + INK, padding: '8px 10px', fontSize: 13.5, fontWeight: 600, lineHeight: 1.55, color: INK }}>
          <b>🎁 เปิดได้วันละ 1 กล่อง</b><br/>เล่นจบ 1 บท = ได้กุญแจ 🔑 1 ดอก<br/>
          <b>กล่องที่พลาด</b>เปิดย้อนหลังได้ด้วยกุญแจ (วันละไม่เกิน {CAL_BACK_PER_DAY} กล่อง)<br/>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
            <span className="xe-chip"><Gem/>30 ทุกวัน</span><span className="xe-chip"><Gem/>80 วันอาทิตย์</span>
            <span className="xe-chip"><Gem/>500 25 ธ.ค.</span><span className="xe-chip"><Gem/>300 1 ม.ค.</span>
          </div>
          <div style={{ marginTop: 4 }}>กุญแจตอนนี้: <b>🔑 {keys}</b></div>
        </div>
        <PxButton onClick={onBack} style={{ minHeight: 'var(--hb)', fontSize: 14, alignSelf: 'flex-start' }}>← กลับ</PxButton>
      </div>
      {gift && ReactDOM.createPortal(
        <div className="xe-dim" onClick={e => { if (e.target === e.currentTarget && gift.state === 'open') setGift(null); }}>
          <PxPanel style={{ width: 'min(440px, 92vw)' }} bodyStyle={{ padding: '10px 16px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 800 }}>กล่องวันที่ {gift.x.d} {gift.x.m === 11 ? 'ธ.ค.' : 'ม.ค.'}</div>
            <button onClick={doOpen} disabled={gift.state !== 'closed'} style={{ background: 'none', border: 0, padding: 0, cursor: gift.state === 'closed' ? 'pointer' : 'default' }}>
              <img src={GIFT + (calPrize(gift.x).big ? 'big' : 'gift') + (gift.state === 'open' ? '_open' : '') + '.png'} alt=""
                className={gift.state === 'closed' ? '' : 'xe-pop'}
                style={{ width: 168, imageRendering: 'pixelated', filter: calPrize(gift.x).big ? undefined : `hue-rotate(${HUES[gift.x.i % 4]}deg)`,
                  animation: gift.state === 'closed' ? 'xe-shake 1.4s ease-in-out infinite' : undefined }}/>
            </button>
            {gift.state === 'open'
              ? <>{gift.err ? <div style={{ fontWeight: 800, color: '#DC2626' }}>⚠️ {gift.err}</div>
                  : <div className="xe-pop" style={{ fontSize: 30, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}><Gem/>{gift.earned}</div>}
                <PxButton color="gold" onClick={() => setGift(null)} style={{ minHeight: 42, fontSize: 15, padding: '0 16px' }}>เก็บของขวัญ ✨</PxButton></>
              : <div style={{ fontSize: 14, fontWeight: 600 }}>{gift.state === 'busy' ? '⏳ กำลังเปิด...' : 'กดที่กล่อง หรือ Space เพื่อเปิด'}</div>}
          </PxPanel>
        </div>, document.body)}
    </div>
  );
}
