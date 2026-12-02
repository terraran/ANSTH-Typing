// ═══════════════════════════════════════════════════════════════
// GEMS 💎 — the dress-up shop's money (CLAUDE.md 1.6)
//   The school server (Apps Script Shop.gs) does these same sums and is the one that counts:
//   the app never tells it how many gems to give. This file = the rules in one place, the words
//   on the results screen, and a stand-in wallet on this device for testing (edition "shop": "demo").
//
//   Lessons, per step: the first time a star level is reached ⭐ 40 · ⭐⭐ 70 · ⭐⭐⭐ 100 (more stars
//   later = the difference), × stage (1 + 0.125 per stage: stage 9 = ×2).
//   Replays: 20 % of that for the stars of the round, paid 3 times per step per day.
//   ⚔️ Rush clear = ⭐⭐⭐ paid for every step of the lesson.
//   Weekly test: joining 50 · beating my own best +50 · place in my room 1st 1,000 · 2nd 750 · 3rd 500 · 4th–10th 300 (at the end of the week).
//   🎉 Lesson bonus (Dec 2026): every step of a lesson has ⭐ or more → 300 × stage, once per lesson
//     (stage 1 = 300 … stage 9 = 600). Lessons finished before: paid once together (a notice in the gem box).
//   Races (must not leave): Battle Royale 1st 100 · others 50 (3 paid rounds a day) ·
//     🔑 teacher room (the teacher's secret word when making it) every finisher 100 · places 1–3 300, no daily limit ·
//     1v1 win 50 · draw / lose 0 · 3 rounds a day against the same opponent count.
//   Homework (teacher, 29 Nov 2026): passing it 200 (once) + 50 per star (max 350 per homework; more stars later = the difference).
// ═══════════════════════════════════════════════════════════════
import { LESSONS } from '../data/lessons';
import { hsKey } from './scoring';

export const FIRST_GEMS = [0, 40, 70, 100];
export const REPLAY_SHARE = 0.2;
export const REPLAYS_PER_DAY = 3;
export const LESSON_BONUS = 300;
const BONUS_FLAG = 'lessonBonus|2612';
export const WEEKLY_GEMS = { join: 50, best: 50, place: [1000, 750, 500, 300, 300, 300, 300, 300, 300, 300] };
export const RACE_GEMS = { win: 50, first: 100, teacherTop: 300, teacher: 100 };
// Battle Royale outside a teacher room: only 1st place earns, once a day.
export const BR_PER_DAY = 1, SAME_OPP_PER_DAY = 3;
export const HW_GEMS = { pass: 200, star: 50 };
export const stageMult = stage => 1 + 0.125 * (Math.max(1, Number(stage) || 1) - 1);
export const lessonBonus = stage => Math.round(LESSON_BONUS * stageMult(stage));
// Every step of the lesson has ⭐ or more and its bonus is not paid yet ("bonus|<id>" in paid)
const bonusDue = (lesson, paid) => !paid['bonus|' + lesson.id] && lesson.exercises.every(ex => (paid[hsKey(lesson.id, ex.title)] || 0) >= 1);

// One curriculum step played. paid = { stepKey: stars already paid for } · replaysToday = paid replays of this step today.
// → { earned, lines: [{ kind, amount, ... }], paid: updated map }
export function lessonGems({ lesson, exercise, stars, paid = {}, replaysToday = 0, rushClear = false }) {
  const mult = stageMult(lesson.stage), key = hsKey(lesson.id, exercise.title);
  const lines = [], next = { ...paid };
  const prev = paid[key] || 0;
  if (stars > prev) {
    const base = FIRST_GEMS[stars] - FIRST_GEMS[prev], total = Math.round(base * mult);
    lines.push({ kind: 'first', stars, prev, amount: base });
    if (total > base) lines.push({ kind: 'stage', stage: lesson.stage, mult, amount: total - base });
    next[key] = stars;
  } else if (stars === 0) {
    lines.push({ kind: 'zero', amount: 0 });
  } else if (replaysToday >= REPLAYS_PER_DAY) {
    lines.push({ kind: 'cap', amount: 0 });
  } else {
    lines.push({ kind: 'replay', stars, n: replaysToday + 1, max: REPLAYS_PER_DAY,
      amount: Math.round(FIRST_GEMS[stars] * REPLAY_SHARE * mult) });
  }
  if (rushClear) {
    let n = 0, amount = 0;
    for (const ex of lesson.exercises) {
      const k = hsKey(lesson.id, ex.title);
      if (k === key || (next[k] || 0) >= 3) continue;
      amount += Math.round((FIRST_GEMS[3] - FIRST_GEMS[next[k] || 0]) * mult); next[k] = 3; n++;
    }
    if (n) lines.push({ kind: 'rush', steps: n, amount });
  }
  if (lesson.curriculum && bonusDue(lesson, next)) { next['bonus|' + lesson.id] = 1; lines.push({ kind: 'lessonBonus', stage: lesson.stage, amount: lessonBonus(lesson.stage) }); }
  return { earned: lines.reduce((a, l) => a + l.amount, 0), lines, paid: next };
}

// Gems for the stars already earned before the shop opened (paid once). progress = { stars, cleared }
export function backPay(progress) {
  const paid = {}; let stars = 0, rush = 0, amount = 0;
  for (const les of LESSONS) {
    if (!les.curriculum) continue;
    const mult = stageMult(les.stage), cleared = !!progress?.cleared?.[les.id];
    if (cleared) rush++;
    for (const ex of les.exercises) {
      const k = hsKey(les.id, ex.title), s = Math.max(progress?.stars?.[k] || 0, cleared ? 3 : 0);
      if (!s) continue;
      paid[k] = s; stars += progress?.stars?.[k] || 0; amount += Math.round(FIRST_GEMS[s] * mult);
    }
  }
  return { amount, stars, rush, paid };
}

// One homework attempt. paid = { pass: true if the pass bonus was paid, stars: stars already paid for } (this homework).
export function homeworkGems({ stars, passed, paid = {} }) {
  const lines = [], prev = paid.stars || 0, next = { pass: !!paid.pass, stars: Math.max(prev, stars) };
  if (passed && !paid.pass) { lines.push({ kind: 'hwPass', amount: HW_GEMS.pass }); next.pass = true; }
  if (stars > prev) lines.push({ kind: 'hwStars', stars, prev, amount: (stars - prev) * HW_GEMS.star });
  if (!lines.length) lines.push({ kind: stars ? 'hwDone' : 'zero', amount: 0 });
  return { earned: lines.reduce((a, l) => a + l.amount, 0), lines, paid: next };
}

// One finished race. day = { br, opp: { key: rounds } } for today (changed here).
export function raceGems({ type, result, place, teacherRoom = false, opp = '', day }) {
  let line;
  if (type === 'royale' && teacherRoom) line = { kind: 'teacherPlace', place, amount: place >= 1 && place <= 3 ? RACE_GEMS.teacherTop : RACE_GEMS.teacher };
  else if (type === 'royale') {
    if (place !== 1) line = { kind: 'brLose', place, amount: 0 };
    else if ((day.br || 0) >= BR_PER_DAY) line = { kind: 'brCap', amount: 0, max: BR_PER_DAY };
    else { day.br = (day.br || 0) + 1; line = { kind: 'place', place, amount: RACE_GEMS.first }; }
  } else {
    const n = day.opp[opp] = (day.opp[opp] || 0) + 1;
    if (n > SAME_OPP_PER_DAY) line = { kind: 'sameOpp', amount: 0, max: SAME_OPP_PER_DAY };
    else if (result === 'win') line = { kind: 'win', amount: RACE_GEMS.win, n, max: SAME_OPP_PER_DAY };
    else line = { kind: result === 'draw' ? 'draw' : 'lose', amount: 0 };
  }
  return { earned: line.amount, lines: [line] };
}

// Words for one line on the results screen.
export function lineText(l) {
  const st = n => '⭐'.repeat(n);
  switch (l.kind) {
    case 'first':   return l.prev ? `${st(l.prev)} → ${st(l.stars)} ได้ดาวเพิ่มครั้งแรก` : `${st(l.stars)} ครั้งแรก`;
    case 'stage':   return `ด่าน ${l.stage} ยากขึ้น ×${Math.round(l.mult * 1000) / 1000}`;
    case 'replay':  return `เล่นซ้ำ ${st(l.stars)} (ครั้งที่ ${l.n} จาก ${l.max} วันนี้)`;
    case 'cap':     return 'ขั้นนี้วันนี้ได้เพชรครบ 3 ครั้งแล้ว — ลองขั้นอื่นดูสิ! พรุ่งนี้กลับมาได้อีก';
    case 'zero':    return 'ยังไม่ได้ดาว จึงยังไม่ได้เพชร — แม่นยำ 90% ขึ้นไปถึงได้ ⭐';
    case 'rush':    return `⚔️ Rush ผ่านทั้งบท: นับ ⭐⭐⭐ ให้อีก ${l.steps} ขั้น`;
    case 'join':    return 'เข้าร่วมแบบทดสอบประจำสัปดาห์';
    case 'best':    return 'ทำลายสถิติตัวเอง!';
    case 'rankLater': return 'อันดับในห้อง: รับรางวัลตอนจบสัปดาห์';
    case 'lessonBonus': return '🎉 โบนัสจบบท! ได้ดาวครบทุกขั้น';
    case 'win':     return `ชนะ 1v1 (รอบที่ ${l.n} จาก ${l.max} กับเพื่อนคนนี้วันนี้)`;
    case 'draw':    return 'เสมอ 1v1 — ชนะถึงได้เพชร';
    case 'lose':    return 'แพ้ 1v1 — ชนะถึงได้เพชร สู้ใหม่นะ!';
    case 'sameOpp': return `แข่งกับเพื่อนคนนี้ครบ ${l.max} รอบวันนี้แล้ว — ลองท้าเพื่อนคนอื่นดูสิ!`;
    case 'place':   return '🥇 Battle Royale อันดับ 1! (ได้เพชรวันละครั้ง)';
    case 'brCap':   return 'วันนี้ได้เพชรจากการชนะ Battle Royale แล้ว — พรุ่งนี้ได้อีก';
    case 'brLose':  return `Battle Royale อันดับ ${l.place} — ได้เพชรเฉพาะอันดับ 1 (วันละครั้ง)`;
    case 'teacherPlace': return l.place >= 1 && l.place <= 3 ? `🔑 ห้องครู · ติดอันดับ ${l.place}!` : `🔑 ห้องครู · แข่งจนจบ (อันดับ ${l.place})`;
    case 'hwPass':  return '📒 ส่งการบ้านผ่าน';
    case 'hwStars': return l.prev ? `${st(l.prev)} → ${st(l.stars)} ดาวการบ้านเพิ่ม` : `${st(l.stars)} ดาวการบ้าน (ดาวละ ${HW_GEMS.star})`;
    case 'hwDone':  return 'การบ้านนี้ได้เพชรไปแล้ว — ได้ดาวเพิ่มถึงได้อีก';
    default:        return '';
  }
}
export const isNote = l => !l.amount && ['cap', 'zero', 'brCap', 'brLose', 'sameOpp', 'lose', 'draw', 'rankLater', 'hwDone'].includes(l.kind);

// ── Stand-in wallet on this device (edition.json "shop": "demo" — local testing only, never on the site) ──
const LS = 'gemDemo';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
function readDemo() { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch { return null; } }
function writeDemo(w) { try { localStorage.setItem(LS, JSON.stringify(w)); } catch {} }
function dayCount(w, kind, ref) { return (w.log || []).filter(e => e.day === today() && e.kind === kind && (!ref || e.ref === ref)).length; }

export const demoWallet = {
  async getWallet({ progress }) {
    let w = readDemo(), notices = [];
    if (!w) {
      const b = backPay(progress);
      w = { gems: b.amount, owned: [], paid: b.paid, log: [] };
      if (b.amount) notices.push({ kind: 'backpay', amount: b.amount, stars: b.stars, rush: b.rush });
      writeDemo(w);
    }
    if (!w.paid[BONUS_FLAG]) {   // lessons finished before the lesson bonus: paid once together
      let amount = 0, n = 0;
      for (const les of LESSONS) if (les.curriculum && bonusDue(les, w.paid)) { w.paid['bonus|' + les.id] = 1; amount += lessonBonus(les.stage); n++; }
      w.paid[BONUS_FLAG] = 1; w.gems += amount; writeDemo(w);
      if (amount) notices.push({ kind: 'lessonBonus', amount, lessons: n });
    }
    return { gems: w.gems, owned: w.owned, notices };
  },
  async buyItem(item, price) {
    const w = readDemo();
    if (!w || !price) throw new Error('NOT_FOR_SALE');
    if (w.owned.includes(item)) throw new Error('OWNED');
    if (w.gems < price) throw new Error('NOT_ENOUGH');
    w.gems -= price; w.owned.push(item); writeDemo(w);
    return { gems: w.gems, owned: w.owned };
  },
  session({ lesson, exercise, stars, rushClear }) {
    const w = readDemo(); if (!w) return null;
    const key = hsKey(lesson.id, exercise.title);
    const r = lessonGems({ lesson, exercise, stars, paid: w.paid, replaysToday: dayCount(w, 'replay', key), rushClear });
    if (r.lines.some(l => l.kind === 'replay')) w.log.push({ day: today(), kind: 'replay', ref: key });
    w.paid = r.paid; w.gems += r.earned; writeDemo(w);
    return { earned: r.earned, lines: r.lines, gems: w.gems };
  },
  homework({ hwId, stars, passed }) {
    const w = readDemo(); if (!w) return null;
    w.hw = w.hw || {};
    const r = homeworkGems({ stars, passed, paid: w.hw[hwId] });
    w.hw[hwId] = r.paid; w.gems += r.earned; writeDemo(w);
    return { earned: r.earned, lines: r.lines, gems: w.gems };
  },
  race({ type, result, place, room, oppName = '', oppClass = '' }) {
    const w = readDemo(); if (!w) return null;
    if (!w.day || w.day.day !== today()) w.day = { day: today(), br: 0, opp: {} };
    const r = raceGems({ type, result, place, teacherRoom: demoRaceRoom(room), opp: oppClass.toUpperCase() + '|' + oppName, day: w.day });
    w.gems += r.earned; writeDemo(w);
    return { earned: r.earned, lines: r.lines, gems: w.gems };
  },
};

// Stand-in teacher rooms (edition "shop": "demo"): the secret word is "demo".
const LS_ROOMS = 'gemDemoRooms';
export function demoRaceKey(room, key) {
  if (String(key).trim().toLowerCase() !== 'demo') throw new Error('WRONG_KEY');
  try { const r = JSON.parse(localStorage.getItem(LS_ROOMS) || '{}'); r[room] = Date.now() + 6 * 3600e3; localStorage.setItem(LS_ROOMS, JSON.stringify(r)); } catch {}
}
export function demoRaceRoom(room) {
  try { return (JSON.parse(localStorage.getItem(LS_ROOMS) || '{}')[room] || 0) > Date.now(); } catch { return false; }
}
