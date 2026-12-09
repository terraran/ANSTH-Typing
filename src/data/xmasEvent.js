// Snow festival race event ❄️ — a weekly challenge (teacher, 30 Nov 2026): one new opponent a week,
// beaten in order; an opponent stays open until the end once its week has started.
// Rewards are won, never sold (src/data/shop.js SHOP_REWARDS); the school server (Apps Script Event.gs) checks the
// week, the order and the daily limit, pays the gems and puts the reward in the owned list.
// Mock: .claude/mock/xmas.html (?s=pick, ?s=cal)
import { CHAPTERS, LESSONS } from './lessons';
import { stageOpen } from '../engine/progress';
import { stageTarget } from '../engine/scoring';

const Y = 2026;
// Week starts (local time). Move a week = change its date here (and WEEKS in Event.gs).
export const WEEKS = [new Date(Y, 11, 1), new Date(Y, 11, 8), new Date(Y, 11, 15)];
export const EVENT_END = new Date(Y + 1, 0, 3);          // open until 2 Jan (end of day)

// k = opponent speed × the target of the furthest stage the player has opened (k 1 = ⭐⭐, 1.5 = ⭐⭐⭐)
// start/min = a fixed speed instead (teacher, 6 Dec 2026: the stage targets were far below how students really type —
//   Sessions sheet, 146 students: slow 43 · middle 54 · fast 76 a minute, about the same at every stage):
//   starts fast, 10 slower after each lost race (per player, on this device), never below min — never shown to the player
//   (9 Dec 2026: many found it too hard — lead 80→60 min 35, santa 100→75 min 40, race 220→160 characters)
// words = the race's own word set (teacher, 1 Dec 2026; _ = a space inside one word), using only the keys up to
//   stage 3 (small) · stage 5 (lead) · stage 7 (santa) — checked with a script when written
// art = assets/xmas/opp/<art>.png: frame 0 standing, then the run cycle
//   (santa2 = sleigh pulled by two reindeer, PixelLab 6 Dec 2026 — the first sleigh was smaller than the reindeer;
//   ax = the front reindeer stands on the race spot, so who is ahead looks right;
//   inOut = hidden until the race starts, runs in, and runs off the scene at the finish)
export const OPPS = [
  { id: 'small', words: 'ดาว ว่าว ไฟ ฟ้า กวาง หนาว แสงไฟ แสงดาว หมวก หมวกแดง สีแดง ปีนี้ วันนี้ หวาน แมว ดาวแดง หนาวมาก ไฟแดง',
    name: 'เรนเดียร์น้อย', emoji: '🦌', k: 0.8, how: 'ช้ากว่าเป้า 20% · สำหรับมือใหม่',
    art: { src: 'small', w: 48, h: 48, n: 8, ms: 80 }, gems: 100, reward: { key: 'beard', id: 'santa', name: 'หนวดซานต้า', emoji: '🧔' } },
  { id: 'lead', words: 'หิมะ หิมะตก ต้นสน ถุงเท้า ถุงมือ ผ้าห่ม เสื้อกันหนาว ปีใหม่ กระดิ่ง เทียน รถเลื่อน ไฟประดับ ลมหนาว ขนมปัง คุกกี้ เค้ก ของเล่น อบอุ่น ร้องเพลง ดาวเหนือ อวยพร เพื่อน',
    name: 'เรนเดียร์จ่าฝูง', emoji: '🦌', start: 60, min: 35, len: 160, how: 'วิ่งเร็วมาก! ฝึกให้คล่องแล้วมาท้าใหม่',
    art: { src: 'lead', w: 64, h: 64, n: 8, ms: 80 }, gems: 200, reward: { key: 'body', id: 'rpg_xmas', name: 'ชุดคริสต์มาส', emoji: '🧥' } },
  { id: 'santa', words: 'ซานต้า เรนเดียร์ ของขวัญ คริสต์มาส สุขสันต์ เกล็ดหิมะ ระฆัง ตุ๊กตา ลูกบอล ปาร์ตี้ ช็อกโกแลต ธันวาคม ภูเขาหิมะ ฤดูหนาว ขนมปังขิง ฉลอง เทศกาล โบว์ ปู่ซานต้า เด็ก_ๆ',
    name: 'ซานต้าบนเลื่อน', emoji: '🎅', start: 75, min: 40, len: 160, how: 'เร็วที่สุดในขบวน! สำหรับนักพิมพ์ตัวจริง',
    art: { src: 'santa2', w: 233, h: 84, n: 8, ms: 90, ax: 196, inOut: true }, gems: 300, reward: { key: 'pet', id: 'reindeer', name: 'น้องกวางเรนเดียร์', emoji: '🦌' } },
];
export const EVENT_GEMS = { repeat: 20, lost: 10, perDay: 5 };
export const artUrl = o => `assets/xmas/opp/${o.art.src}.png`;

// "Today" — ?xmasday=2026-12-09 pretends another date (testing on this device only; the server keeps its own clock).
export const now = () => {
  try { const v = new URLSearchParams(location.search).get('xmasday'); if (v) { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d, 12); } } catch {}
  return new Date();
};
const fmtDay = d => `${d.getDate()} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][d.getMonth()]}`;
export const eventOpen = (t = now()) => t >= WEEKS[0] && t < EVENT_END;
// Can this opponent be raced now? → { ok } or { ok: false, why }
export function oppState(i, won = [], t = now()) {
  if (t < WEEKS[i]) return { ok: false, why: `🔒 เปิด ${fmtDay(WEEKS[i])}` };
  if (i > 0 && !won.includes(OPPS[i - 1].id)) return { ok: false, why: `🔒 ชนะ${OPPS[i - 1].name}ก่อน` };
  return { ok: true };
}
// The opponent of this week (for the home button)
export const weekOpp = (t = now()) => OPPS[Math.max(0, WEEKS.filter(d => t >= d).length - 1)];

// What the race is typed on: the furthest stage the player has opened — its last lesson's last untimed
// exercise, a text of about one minute at ⭐⭐⭐ speed.
export function eventLesson(progress) {
  const st = [...CHAPTERS].reverse().find(c => stageOpen(progress, c.id)) || CHAPTERS[0];
  const lessons = LESSONS.filter(l => l.curriculum && l.stage === st.id);
  for (const les of [...lessons].reverse()) {
    const ex = [...(les.exercises || [])].reverse().find(e => !e.secs);
    if (ex) return { les, ex, stage: st.id, target: stageTarget(st.id) };
  }
  return null;
}
// keystrokes a minute for this opponent (target = words a minute = keystrokes ÷ 4)
export const oppCpm = (o, target, losses = 0) => o.start ? Math.max(o.min, o.start - 10 * losses) : Math.max(8, Math.round(target * 4 * o.k));
// Lost races against each opponent, per player (who = class + name), kept on this device
const LOSS_KEY = 'xmasLoss';
const lossRead = () => { try { return JSON.parse(localStorage.getItem(LOSS_KEY)) || {}; } catch { return {}; } };
export const lossCount = (who, oppId) => lossRead()[who + '|' + oppId] || 0;
export function addLoss(who, oppId) { const s = lossRead(), k = who + '|' + oppId; s[k] = (s[k] || 0) + 1; try { localStorage.setItem(LOSS_KEY, JSON.stringify(s)); } catch {} }
// The race text: this opponent's words in random order (no word twice in a row) until it is long enough.
export function eventText(opp, minChars, rand = Math.random) {
  const words = opp.words.split(' ').map(w => w.replace(/_/g, ' '));
  const out = []; let len = 0, last = '';
  while (len < minChars) {
    let w; do { w = words[Math.floor(rand() * words.length)]; } while (w === last && words.length > 1);
    out.push(w); last = w; len += w.length + 1;
  }
  return out.join(' ');
}
// Race length in letters: len = fixed (about 2 pages of the text box at 1366 wide — teacher, 6 Dec 2026);
// otherwise the first formula (small reindeer)
export const eventChars = (o, target) => o.len || Math.max(30, Math.round(target * 4 * 1.5));

// ── Gift calendar: one box a day, 1 Dec – 2 Jan ──
export const CAL_DAYS = Array.from({ length: 33 }, (_, i) => { const d = new Date(Y, 11, 1 + i); return { i, d: d.getDate(), m: d.getMonth(), dow: d.getDay() }; });
export function calPrize(x) {
  if (x.m === 11 && x.d === 25) return { big: true, gems: 500, sub: 'สุขสันต์วันคริสต์มาส!' };
  if (x.m === 0 && x.d === 1) return { big: true, gems: 300, sub: 'สวัสดีปีใหม่!' };
  if (x.dow === 0) return { gems: 80, sub: 'วันอาทิตย์' };
  return { gems: 30, sub: '' };
}
export const CAL_BACK_PER_DAY = 3;   // missed boxes: a lesson finished today opens one (up to 3 a day)
export const dayIndex = (t = now()) => {
  const i = Math.floor((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(Y, 11, 1)) / 864e5);
  return i >= 0 && i < CAL_DAYS.length ? i : -1;
};

// ── Local stand-in (shop 'demo' / testing on this device only): same rules as the server ──
const DEMO_KEY = 'xmasDemo';
const demoRead = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || {}; } catch { return {}; } };
const demoWrite = s => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); } catch {} };
export function demoEventWin(wallet, oppId, won) {
  const s = demoRead(), i = OPPS.findIndex(o => o.id === oppId), o = OPPS[i];
  s.won = s.won || []; s.played = (s.played || 0) + 1; s.lessons = (s.lessons || 0) + 1;
  const first = won && !s.won.includes(oppId);
  if (first) s.won.push(oppId);
  const gems = first ? o.gems : won ? EVENT_GEMS.repeat : EVENT_GEMS.lost;
  demoWrite(s);
  const owned = first ? [...(wallet?.owned || []), o.reward.key + ':' + o.reward.id] : (wallet?.owned || []);
  return { gems: (wallet?.gems || 0) + gems, earned: gems, first, owned, event: demoEvent() };
}
export function demoEvent() { const s = demoRead(); return { won: s.won || [], opened: s.opened || [], keys: Math.max(0, (s.lessons || 0) - (s.used || 0)) }; }
export function demoOpenGift(wallet, i) {
  const s = demoRead(); s.opened = s.opened || [];
  if (s.opened.includes(i) || (s.lessons || 0) - (s.used || 0) <= 0) throw new Error('เปิดกล่องนี้ไม่ได้');
  s.opened.push(i); s.used = (s.used || 0) + 1; demoWrite(s);
  const p = calPrize(CAL_DAYS[i]);
  return { gems: (wallet?.gems || 0) + p.gems, earned: p.gems, owned: wallet?.owned || [], event: demoEvent() };
}
export const demoLessonDone = () => { const s = demoRead(); s.lessons = (s.lessons || 0) + 1; demoWrite(s); };
