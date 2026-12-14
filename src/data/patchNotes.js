// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html · snow festival look: .claude/mock/xmas.html
// Game version shown in the update notice and on the title screen; sent with "บอก Mr.AT" feedback.
export const APP_VERSION = 'V 1.1.6';

export const PATCH = {
  id: 'patch-v1.1.6',   // before: 'patch-v1.1.5b' (boss hearts + loading + BR, 2 Dec 2026) · 'patch-v1.1.5' (outfits only, 2 Dec 2026 morning; 'b' adds boss hearts + loading + BR — shown again, version stays V 1.1.5) · 'patch-v1.1.3' (race bug fix, weekly test prizes, 2 Dec 2026) · 'patch-v1.1.2' (weekly test prizes, 1 Dec 2026) · 'patch-v1.1.1' (lesson bonus, teacher rooms, 30 Nov 2026) · 'patch-v1.1' (snow festival + shop, 30 Nov 2026) · 'patch-2612-xmas' / 'patch-2612-shop' (never shown)
  version: APP_VERSION,
  date: 'ธ.ค. 2569',
  say: '**อัพเดท V 1.1.6!** มีเพื่อนใหม่มาวิ่งด้วยแล้ว 🐾 ไปเลือกน้อง ๆ ได้ที่ร้านแต่งตัว แท็บ "สัตว์เลี้ยง" น้องไม่ได้ช่วยเพิ่มคะแนน แต่จะคอยเชียร์อยู่ข้าง ๆ เสมอ!',
  banner: 'เทศกาลหิมะ ❄️ 1 ธ.ค. – 2 ม.ค.',
  // characters running across the banner (pet = runs behind them)
  runners: [
    { body: 'rpg_thairoyal_girl', hair: 'f04_bun', hat: 'ratklao', pet: 'shiba' },
    { body: 'rpg_xmas_boy', hair: 'm02_spiky', hat: 'santa', pet: 'reindeer' },
    { body: 'rpg_euroyal_girl', hair: 'f02_ponytail', hairColor: 'blonde', hat: 'tiara', pet: 'cat_orange' },
    { body: 'rpg_roman_boy', hair: 'm01_neat', hat: 'roman', pet: 'capy' },
    { body: 'rpg_jproyal_girl', hair: 'f04_bun', hat: 'kanzashi', pet: 'bunny_white' },
    { body: 'rpg_arroyal_boy', hair: 'm04_curly', hat: 'turban', pet: 'shiba_black' },
    { body: 'rpg_mongol_girl', hair: 'f03_pigtails', hat: 'mongol', pet: 'cat_grey' },
  ],
  // look = a head icon wearing it · emoji otherwise · prices = the little price tags (wide row)
  items: [
    { emoji: '🐕', text: '**สัตว์เลี้ยงมาแล้ว 20 ตัว!** มีน้องหมา น้องแมว กระต่าย คาปิบาร่า และน้องกวาง แต่ละแบบมี 4 ลายให้เลือก',
      prices: [['ตัวแรก', '💎2,000'], ['ลายอื่นของแบบเดิม', '💎200']] },
    { emoji: '🦌', text: '**อยากได้น้องกวางเรนเดียร์?** ต้องเอาชนะซานต้าในเทศกาลหิมะให้ได้! กวางลายอื่นซื้อได้ตั้งแต่ 3 ม.ค.' },
    { emoji: '📖', text: '**สมุดสะสม** ลองดูว่าเก็บได้กี่ตัวแล้ว ตัวที่ยังไม่มีจะเห็นแค่เงา พร้อมคำใบ้ว่าไปหาได้ที่ไหน' },
    { emoji: '🏃', text: '**ไปไหนไปด้วย!** น้องวิ่งตามทั้งตอนฝึกพิมพ์และตอนไล่จับบอส ยืนรอที่หน้าแรก แล้วขึ้นแท่นกับเราตอนดูผล' },
  ],
  shop: true,   // the main button goes to the shop
};
