// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html · snow festival look: .claude/mock/xmas.html
// Game version shown in the update notice and on the title screen; sent with "บอก Mr.AT" feedback.
export const APP_VERSION = 'V 1.1.4';

export const PATCH = {
  id: 'patch-v1.1.4',   // before: 'patch-v1.1.3' (race bug fix, weekly test prizes, 2 Dec 2026) · 'patch-v1.1.2' (weekly test prizes, 1 Dec 2026) · 'patch-v1.1.1' (lesson bonus, teacher rooms, 30 Nov 2026) · 'patch-v1.1' (snow festival + shop, 30 Nov 2026) · 'patch-2612-xmas' / 'patch-2612-shop' (never shown)
  version: APP_VERSION,
  date: 'ธ.ค. 2569',
  say: '**อัพเดท V 1.1.4!** ชุดใหม่ 6 ชุดเข้าร้านแล้ว 👑 เจ้าชาย เจ้าหญิง 4 ประเทศ + นักรบมองโกล นักรบโรมัน และ**ชุดคริสต์มาส** 🎄 รอให้ชิงในอีเวนต์!',
  banner: 'เทศกาลหิมะ ❄️ 1 ธ.ค. – 2 ม.ค.',
  // characters running across the banner
  runners: [
    { body: 'rpg_thairoyal_girl', hair: 'f04_bun', hat: 'ratklao' },
    { body: 'rpg_xmas_boy', hair: 'm02_spiky', hat: 'santa' },
    { body: 'rpg_euroyal_girl', hair: 'f02_ponytail', hairColor: 'blonde', hat: 'tiara' },
    { body: 'rpg_roman_boy', hair: 'm01_neat', hat: 'roman' },
    { body: 'rpg_jproyal_girl', hair: 'f04_bun', hat: 'kanzashi' },
    { body: 'rpg_arroyal_boy', hair: 'm04_curly', hat: 'turban' },
    { body: 'rpg_mongol_girl', hair: 'f03_pigtails', hat: 'mongol' },
  ],
  // look = a head icon wearing it · emoji otherwise · prices = the little price tags (wide row)
  items: [
    { look: { body: 'rpg_euroyal_boy', hat: 'crown' }, text: '**เจ้าชาย เจ้าหญิง 4 ประเทศ!** ไทย ญี่ปุ่น ยุโรป อาหรับ · ชุดละ 💎1,500 ใส่คู่มงกุฎ ชฎา ปิ่น ผ้าโพกหัวได้' },
    { look: { body: 'rpg_roman_boy', hat: 'roman' }, text: '**นักรบใหม่ 2 ชุด!** นักรบมองโกล นักรบโรมัน ใส่คู่หมวกของมันได้' },
    { look: { body: 'rpg_xmas_boy', hat: 'santa' }, text: '**ชุดคริสต์มาส** 🎄 ของรางวัลเมื่อชนะเรนเดียร์จ่าฝูง (เปิดแข่ง 8 ธ.ค.)' },
    { emoji: '❄️', text: '**เทศกาลหิมะ** แข่งกับขบวนเลื่อนหิมะ + ปฏิทินของขวัญ อยู่ที่หน้าหลัก' },
  ],
  shop: true,   // the main button goes to the shop
};
