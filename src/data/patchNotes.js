// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html · snow festival look: .claude/mock/xmas.html
// Game version shown in the update notice and on the title screen; sent with "บอก Mr.AT" feedback.
export const APP_VERSION = 'V 1.1';

export const PATCH = {
  id: 'patch-v1.1',   // was 'patch-2612-xmas' / 'patch-2612-shop' (never shown on the site: everything went up together as V 1.1)
  version: APP_VERSION,
  date: 'ธ.ค. 2569',
  say: '**อัพเดทใหม่ V 1.1!** เทศกาลหิมะมาแล้ว ❄️ มี**อีเวนต์แข่งกับขบวนเลื่อนหิมะ** ปฏิทินของขวัญ และร้านแต่งตัวมีของใหม่เพียบ',
  banner: 'เทศกาลหิมะ ❄️ 1 ธ.ค. – 2 ม.ค.',
  // characters running across the banner
  runners: [
    { body: 'girl', hair: 'f02_ponytail', hairColor: 'blonde', hat: 'santa', face: 'heart' },
    { body: 'rpg_knight_boy', hair: 'm01_neat', hat: 'knight', face: 'sun' },
    { body: 'rpg_mage_boy', hair: 'm04_curly', hat: 'rpg_mage', face: 'round' },
    { body: 'girl', hair: 'f03_pigtails', hairColor: 'pink', hat: 'cap', hatColor: 'blue', face: 'star' },
    { body: 'boy', hair: 'm02_spiky', hat: 'santa' },
    { body: 'rpg_samurai_girl', hair: 'f04_bun', hat: 'kabuto' },
    { body: 'rpg_bard_girl', hair: 'f01_bob', hat: 'rpg_bard', face: 'patch' },
  ],
  // look = a head icon wearing it · emoji otherwise · prices = the little price tags (wide row)
  items: [
    { emoji: '🦌', text: '**แข่งกับขบวนเลื่อนหิมะ** คู่แข่งใหม่ทุกสัปดาห์! ชนะได้หนวดซานต้า ชุดคริสต์มาส และ**สัตว์เลี้ยงตัวแรก**', wide: true },
    { emoji: '🎁', text: '**ปฏิทินของขวัญ** เล่นจบ 1 บท เปิดกล่องรับเพชรได้ทุกวัน' },
    { look: { hat: 'santa' }, text: '**หมวกซานต้า แจกฟรีทุกคน!** ใส่ได้ที่หน้าแต่งตัว' },
    { look: { hat: 'crown' }, text: '**หมวกใหม่ 21 แบบ** และ**แว่นตา 5 แบบ** ใส่คู่กันได้' },
    { look: { body: 'rpg_samurai_boy', hat: 'kabuto' }, text: '**ชุดนักรบใหม่ 5 ชุด!** นักรบไทยโบราณ อัศวิน ซามูไร ไวกิ้ง นักรบจีน ใส่คู่หมวกได้' },
    { emoji: '🎉', text: '**โบนัสจบบท 300–600 เพชร!** ได้ดาวครบทุกขั้น (บทที่ผ่านแล้วได้ย้อนหลัง) · แข่งใน**ห้องครู** ได้สูงสุด 300' },
    { emoji: '📒', text: '**การบ้านได้เพชร** สูงสุด 350 · **บอก Mr.AT** ได้ที่ปุ่ม **?**' },
    { emoji: '💎', text: '**ราคาใหม่ทั้งร้าน**', prices: [['แว่น สีผม ถุงเท้า', '200'], ['หมวก รองเท้า', '500'], ['ชุด', '1,500']] },
  ],
  note: 'ใครซื้อของไปแล้วในราคาเดิม ได้รับเพชรส่วนต่างคืนแล้ว ดูได้ในกระเป๋าเลย 👛',
  shop: true,   // the main button goes to the shop
};
