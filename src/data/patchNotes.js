// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html · snow festival look: .claude/mock/xmas.html
// Game version shown in the update notice and on the title screen; sent with "บอก Mr.AT" feedback.
export const APP_VERSION = 'V 1.1.5';

export const PATCH = {
  id: 'patch-v1.1.5b',   // before: 'patch-v1.1.5' (outfits only, 2 Dec 2026 morning; 'b' adds boss hearts + loading + BR — shown again, version stays V 1.1.5) · 'patch-v1.1.3' (race bug fix, weekly test prizes, 2 Dec 2026) · 'patch-v1.1.2' (weekly test prizes, 1 Dec 2026) · 'patch-v1.1.1' (lesson bonus, teacher rooms, 30 Nov 2026) · 'patch-v1.1' (snow festival + shop, 30 Nov 2026) · 'patch-2612-xmas' / 'patch-2612-shop' (never shown)
  version: APP_VERSION,
  date: 'ธ.ค. 2569',
  say: '**อัพเดท V 1.1.5!** ชุดใหม่ 6 ชุดเข้าร้านแล้ว 👑 และฉากไล่จับบอสมี ❤️ **หัวใจ 10 ดวง** หลบของไม่ทันเสีย 1 ดวง หมดเมื่อไหร่ **แพ้ทันที!**',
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
    { look: { body: 'rpg_euroyal_boy', hat: 'crown' }, text: '**ชุดใหม่ 6 ชุด!** เจ้าชาย เจ้าหญิง 4 ประเทศ + นักรบมองโกล โรมัน ชุดละ 💎1,500 · **ชุดเดิม 12 ชุดลดเหลือ 💎1,000**' },
    { look: { body: 'rpg_xmas_boy', hat: 'santa' }, text: '**ชุดคริสต์มาส** 🎄 ของรางวัลเมื่อชนะเรนเดียร์จ่าฝูง (เปิดแข่ง 8 ธ.ค.)' },
    { emoji: '❤️', text: '**หัวใจ 10 ดวงในฉากบอส!** บอสโยนของถี่ขึ้น · กดไม่ทันเสีย 1 ดวง · หมด = แพ้ ไม่ได้ดาว ไม่ได้เพชร · กด ⚔️ สู้ใหม่ ได้ทันที' },
    { emoji: '⌨️', text: '**ป้าย "กำลังโหลด…"** เน็ตช้าไม่ต้องตกใจ เกมจะรอให้ภาพพร้อมก่อนเริ่ม' },
    { emoji: '🏆', text: '**Battle Royale ห้องทั่วไป:** ที่ 1 ได้ 💎100 วันละครั้ง · แก้บั๊กคนยืนนิ่งโดนพายุแล้วยังชนะ' },
  ],
  shop: true,   // the main button goes to the shop
};
