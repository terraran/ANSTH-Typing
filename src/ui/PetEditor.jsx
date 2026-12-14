// ?petedit=1 — floating panel to move the character / pet on each screen that shows a pet.
// Values live in localStorage (CharKit.setPetSpot) until they are copied and baked into PET_SPOT_DEF in char.js.
// Keys: Alt+arrows = pet, Alt+Shift+arrows = character, Alt+= / Alt+- = pet size.
const { useState, useEffect } = React;

const TH = "'Noto Sans Thai Looped','Sarabun',sans-serif";
const btn = { minWidth: 30, height: 28, border: '2px solid #3B2416', background: '#FFF6D8', color: '#3B2416',
  fontFamily: TH, fontWeight: 800, fontSize: 14, cursor: 'pointer', padding: '0 6px' };
const keep = e => e.preventDefault();   // buttons never take focus away from the typing box

export function PetEditor() {
  const K = window.CharKit;
  const [on, setOn] = useState(() => K.petSpotsOn());
  const [pick, setPick] = useState(null);
  const [open, setOpen] = useState(true);
  const [note, setNote] = useState('');
  const [, bump] = useState(0);
  const key = on.includes(pick) ? pick : on[on.length - 1];
  const sp = key ? K.petSpot(key) : null;
  const hasChar = key && 'cx' in K.PET_SPOT_DEF[key];

  useEffect(() => {
    const list = () => setOn(K.petSpotsOn()), val = () => bump(x => x + 1);
    window.addEventListener('petspots', list); window.addEventListener('petspot', val);
    return () => { window.removeEventListener('petspots', list); window.removeEventListener('petspot', val); };
  }, []);

  const change = (f, d) => {
    if (!key) return;
    const v = { ...K.petSpot(key) };
    v[f] = f === 'ps' ? Math.max(0.3, Math.round((v[f] + d) * 100) / 100) : v[f] + d;
    K.setPetSpot(key, v); setNote('');
  };

  useEffect(() => {
    const onKey = e => {
      if (!e.altKey || !key) return;
      const who = e.shiftKey ? 'c' : 'p';
      const m = { ArrowLeft: [who + 'x', -1], ArrowRight: [who + 'x', 1], ArrowUp: [who + 'y', -1], ArrowDown: [who + 'y', 1],
        Equal: ['ps', 0.05], NumpadAdd: ['ps', 0.05], Minus: ['ps', -0.05], NumpadSubtract: ['ps', -0.05] }[e.code];
      if (!m || (m[0][0] === 'c' && !hasChar)) return;
      e.preventDefault(); e.stopPropagation(); change(m[0], m[1]);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [key, hasChar]);

  const copy = () => {
    const all = {};
    Object.keys(K.PET_SPOT_DEF).forEach(k => { all[k] = K.petSpot(k); });
    const txt = 'petSpots ' + JSON.stringify(all);
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
      () => setNote('คัดลอกแล้ว ✔ วางในแชทได้เลย'),
      () => { window.prompt('คัดลอกข้อความนี้', txt); });
  };

  const row = (label, fx, fy, enabled = true) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: enabled ? 1 : .4 }}>
      <span style={{ width: 66, fontWeight: 800 }}>{label}</span>
      {[['←', fx, -1], ['→', fx, 1], ['↑', fy, -1], ['↓', fy, 1]].map(([t, f, d]) =>
        <button key={t} style={btn} disabled={!enabled} onMouseDown={keep} onClick={() => change(f, d)}>{t}</button>)}
      <span style={{ fontFamily: "'Press Start 2P',monospace", fontSize: 9, marginLeft: 4 }}>
        {enabled && sp ? `${sp[fx]},${sp[fy]}` : ''}</span>
    </div>);

  return (
    <div style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 2147483000, background: '#F4E3B8',
      border: '3px solid #3B2416', boxShadow: '4px 4px 0 rgba(0,0,0,.35)', padding: open ? 10 : 6, fontFamily: TH,
      fontSize: 13, color: '#3B2416', display: 'flex', flexDirection: 'column', gap: 6, width: open ? 290 : 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <b style={{ flex: 1, fontSize: 14 }}>🐾 ปรับตำแหน่ง</b>
        <button style={btn} onMouseDown={keep} onClick={() => setOpen(o => !o)}>{open ? 'ซ่อน' : 'แสดง'}</button>
      </div>
      {open && (!key ? <div>ยังไม่มีสัตว์เลี้ยงบนหน้านี้ — ใส่สัตว์เลี้ยงก่อน แล้วไปที่ ร้านค้า / หน้าแรก / ฝึกพิมพ์ / บอส / หน้าผล</div> : <>
        {on.length > 1
          ? <select value={key} onChange={e => setPick(e.target.value)} style={{ fontFamily: TH, fontSize: 13, fontWeight: 800 }}>
              {on.map(k => <option key={k} value={k}>{K.PET_SPOT_NAMES[k]}</option>)}</select>
          : <div style={{ fontWeight: 800, color: '#1F5F7A' }}>📍 {K.PET_SPOT_NAMES[key]}</div>}
        {row('ตัวละคร', 'cx', 'cy', hasChar)}
        {row('สัตว์', 'px', 'py')}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 66, fontWeight: 800 }}>ขนาดสัตว์</span>
          <button style={btn} onMouseDown={keep} onClick={() => change('ps', -0.05)}>−</button>
          <button style={btn} onMouseDown={keep} onClick={() => change('ps', 0.05)}>+</button>
          <span style={{ fontFamily: "'Press Start 2P',monospace", fontSize: 9, marginLeft: 4 }}>×{sp.ps.toFixed(2)}</span>
        </div>
        <div style={{ fontSize: 11.5, color: '#6A4A30' }}>
          {hasChar ? 'คีย์ลัด: Alt+ลูกศร = สัตว์ · Alt+Shift+ลูกศร = ตัวละคร · Alt + / − = ขนาด' : 'จุดนี้ปรับได้เฉพาะสัตว์ (ตัวละครขยับตามเกม) · Alt+ลูกศร · Alt + / −'}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button style={{ ...btn, flex: 1 }} onMouseDown={keep} onClick={() => { K.setPetSpot(key, null); setNote(''); }}>คืนค่าเดิม</button>
          <button style={{ ...btn, flex: 1, background: '#7BC25A', color: '#fff' }} onMouseDown={keep} onClick={copy}>📋 คัดลอกค่า</button>
        </div>
        {note && <div style={{ fontWeight: 800, color: '#2E7D32' }}>{note}</div>}
      </>)}
    </div>);
}
