// Race presence: who is still in the race, who dropped out, who left on purpose.
//
// Player status in Firebase:
//   waiting · racing · done · eliminated  — as before
//   left          — left on purpose (forfeit). Never comes back.
//   disconnected  — connection lost (closed tab, network). `dcAt` = server time.
//                   Can come back within the grace period, then counts as left.
// `active: false`  — the player has closed the room after the race (name stays).

import { ZONE_GAP, ZONE_TICK, zonePosAt } from '../firebase';

export const DC_GRACE_MS = { royale: 60000, '1v1': 15000 };

export function graceMs(type) { return DC_GRACE_MS[type] || DC_GRACE_MS.royale; }

// Effective state at server time `sNow`:
// 'waiting' | 'racing' | 'done' | 'eliminated' | 'left' | 'dc' (can still return) | 'gone' (grace over)
// With the room `info` (Battle Royale), a player the storm has certainly caught counts as eliminated
// on every screen — even if their own device stopped running (hidden / throttled tab).
export function playerState(p, type, sNow, info) {
  const s = p && p.status;
  if (type === 'royale' && (!s || s === 'waiting' || s === 'racing') && zoneDead(p, info, sNow)) return 'eliminated';
  if (s === 'disconnected') {
    const at = Number(p.dcAt) || 0;
    return at && sNow - at > graceMs(type) ? 'gone' : 'dc';
  }
  return s || 'waiting';
}

// Battle Royale: has the storm surely taken all of this player's lives? Their position now is at least
// where they were at every past tick, so each tick where even this position is outside the zone cost a
// life. One extra tick (10 s) of margin covers a position update still on its way.
export function zoneDead(p, info, sNow) {
  if (!p || !info || !info.raceStartsAt || !info.targetText) return false;
  const total = [...info.targetText].length, pos = Number(p.pos) || 0;
  if (pos >= total) return false;
  const nowTick = Math.floor((sNow - info.raceStartsAt) / ZONE_TICK);
  let outside = 0;
  for (let t = 1; t <= nowTick; t++) if (zonePosAt(t * ZONE_TICK / 1000, total) - pos > ZONE_GAP) outside++;
  return outside >= (Number(info.maxLives) || 3) + 1;
}

// Milliseconds left before a disconnected player counts as gone (0 if not 'dc').
export function dcLeftMs(p, type, sNow) {
  if (!p || p.status !== 'disconnected') return 0;
  return Math.max(0, (Number(p.dcAt) || 0) + graceMs(type) - sNow);
}

export const isOutState = st => st === 'left' || st === 'gone';
export const isAliveState = st => st === 'racing' || st === 'waiting' || st === 'dc';

// Battle Royale order (results, standings, podium):
// finished first (by finish time) → still racing / reconnecting → eliminated → left.
export function brOrder(roomPlayers, sNow = Date.now(), info) {
  const tier = p => {
    const st = playerState(p, 'royale', sNow, info);
    return st === 'done' ? 0 : isAliveState(st) ? 1 : st === 'eliminated' ? 2 : 3;
  };
  return Object.entries(roomPlayers || {}).filter(([, p]) => p && !p.isSpectator).sort(([, ap], [, bp]) => {
    const ta = tier(ap), tb = tier(bp);
    if (ta !== tb) return ta - tb;
    if (ta === 0 && ap.finishedAt && bp.finishedAt) return ap.finishedAt - bp.finishedAt;
    if ((bp.pos || 0) !== (ap.pos || 0)) return (bp.pos || 0) - (ap.pos || 0);
    return (bp.cpm || 0) - (ap.cpm || 0);
  });
}

// Is a Battle Royale race over? (someone finished, or at most one player still in)
export function brRaceOver(roomPlayers, info, sNow = Date.now()) {
  if (info && info.status === 'done') return true;
  const racers = Object.values(roomPlayers || {}).filter(p => p && !p.isSpectator);
  const states = racers.map(p => playerState(p, 'royale', sNow, info));
  if (states.includes('done')) return true;
  return racers.length >= 2 && states.filter(isAliveState).length <= 1;
}

// Short label for lists.
export function stateBadge(st, p, type, sNow) {
  if (st === 'done') return '🏁';
  if (st === 'eliminated') return '💀';
  if (st === 'left' || st === 'gone') return '🚪';
  if (st === 'dc') return '📶 ' + Math.ceil(dcLeftMs(p, type, sNow) / 1000) + 'วิ';
  return '';
}
