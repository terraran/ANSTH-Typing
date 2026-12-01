// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html · snow festival look: .claude/mock/xmas.html
// Game version shown in the update notice and on the title screen; sent with "บอก Mr.AT" feedback.
export const APP_VERSION = 'V 1.1.3';

export const PATCH = {
  id: 'patch-v1.1.3',   // before: 'patch-v1.1.2' (weekly test prizes, 1 Dec 2026) · 'patch-v1.1.1' (lesson bonus, teacher rooms, 30 Nov 2026) · 'patch-v1.1' (snow festival + shop, 30 Nov 2026) · 'patch-2612-xmas' / 'patch-2612-shop' (never shown)
  version: APP_VERSION,
  date: 'ธ.ค. 2569',
  say: '**อัพเดท V 1.1.3!** แก้บั๊กห้องแข่งแล้ว 🛠️ และแบบทดสอบประจำสัปดาห์ได้เพชรเยอะขึ้นมาก 💎 ติด**ท็อป 10 ของห้อง**ได้รางวัลทุกคน!',
  banner: 'เทศกาลหิมะ ❄️ 1 ธ.ค. – 2 ม.ค.',
  // characters running across the banner
  runners: [
    { body: 'rpg_thaiwar_boy', hair: 'm02_spiky', hat: 'mongkol' },
    { body: 'girl', hair: 'f02_ponytail', hairColor: 'blonde', hat: 'santa', face: 'heart' },
    { body: 'rpg_knight_boy', hair: 'm01_neat', hat: 'knight', face: 'sun' },
    { body: 'rpg_viking_girl', hair: 'f03_pigtails', hairColor: 'red', hat: 'viking' },
    { body: 'boy', hair: 'm02_spiky', hat: 'santa' },
    { body: 'rpg_samurai_girl', hair: 'f04_bun', hat: 'kabuto' },
    { body: 'rpg_chinese_boy', hair: 'm04_curly', hat: 'chinese' },
  ],
  // look = a head icon wearing it · emoji otherwise · prices = the little price tags (wide row)
  items: [
    { emoji: '🏆', text: '**รางวัลแบบทดสอบประจำสัปดาห์ (ใหม่!)** อันดับในห้องตอนจบสัปดาห์: ที่ 1 💎1,000 · ที่ 2 💎750 · ที่ 3 💎500 · ที่ 4–10 💎300 · สัปดาห์ที่แล้วก็ได้เรทใหม่ด้วย', wide: true },
    { emoji: '🎉', text: '**โบนัสจบบท 💎300–600!** ผ่านครบทุกขั้นในบท ได้เพชรก้อนใหญ่ · บทที่ผ่านแล้วได้ย้อนหลัง' },
    { emoji: '📒', text: '**การบ้านได้เพชรเพิ่ม** ส่งผ่าน 200 + ดาวละ 50 = สูงสุด **350** (เคยส่งผ่านแล้ว ได้เพิ่มให้แล้ว)' },
    { emoji: '🔑', text: '**ห้องแข่งของครู** แข่งจนจบ 💎100 · อันดับ 1–3 💎300 · 1v1 ชนะ 💎50' },
    { look: { body: 'rpg_samurai_boy', hat: 'kabuto' }, text: '**ชุดนักรบใหม่ 5 ชุด!** นักรบไทยโบราณ อัศวิน ซามูไร ไวกิ้ง นักรบจีน ใส่คู่หมวกได้' },
    { emoji: '❄️', text: '**เทศกาลหิมะ** แข่งกับขบวนเลื่อนหิมะ + ปฏิทินของขวัญ อยู่ที่หน้าหลัก' },
    { emoji: '🛠️', text: '**แก้บั๊กห้องแข่ง** หน้าผลแข่งกวางไม่เด้งทับตอนเริ่ม Battle Royale / 1v1 แล้ว ใครเคยหลุดออกจากห้อง เข้าแข่งได้ตามปกติ' },
  ],
  shop: true,   // the main button goes to the shop
};
