// ═══════════════════════════════════════════════════════════════
// LOADING — one look for every wait (Dec 2026, mock .claude/mock/loading.html):
//   "กำลังโหลด…" on a paper chip, the home-row keys ฟ ห ก ด pressed one after another underneath.
//   CSS in assets/ui/pixel.css (.ld …); appears only after 0.3 s, so a fast load never flashes it.
//   char.js (CharKit.RaceTrack, the creator) draws the same markup itself — keep the two in step.
// ═══════════════════════════════════════════════════════════════

// Always over the whole page (dimmed), wherever it is rendered — a scene waiting for pictures or a panel for data.
export function Loading() {
  const chip = (
    <div className="ld" role="status" aria-live="polite">
      <span>กำลังโหลด…</span>
      <span className="ld-keys" aria-hidden="true"><i>ฟ</i><i>ห</i><i>ก</i><i>ด</i></span>
    </div>
  );
  return <div className="ld-cover">{chip}</div>;
}

// Fetch pictures ahead (into the browser cache). Resolves when every one has loaded or failed,
// or after `ms` at the latest — a slow picture never holds the game up for good.
const seen = new Map();   // src → Promise
export function preloadImages(srcs, ms = 5000) {
  const all = Promise.all([...new Set(srcs.filter(Boolean))].map(src => {
    if (!seen.has(src)) seen.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(); i.onerror = () => { seen.delete(src); ok(); }; i.src = src; }));   // failed: try again next time
    return seen.get(src);
  }));
  return Promise.race([all, new Promise(ok => setTimeout(ok, ms))]);
}
