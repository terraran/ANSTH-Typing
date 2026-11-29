// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html · snow festival look: .claude/mock/xmas.html
export const PATCH = {
  id: 'patch-2612-xmas',   // was 'patch-2612-shop' (never shown on the site: both went up together)
  date: 'ธ.ค. 2569',
  say: '**อัพเดทใหม่!** เทศกาลหิมะมาแล้ว ❄️ แจก**หมวกซานต้าฟรี** และร้านแต่งตัวมีของใหม่เพียบ ของทุกชิ้น**ราคาถูกลง**',
  banner: 'เทศกาลหิมะ ❄️ วิ่งได้ทั้งหมวกทั้งแว่น!',
  // characters running across the banner
  runners: [
    { body: 'girl', hair: 'f02_ponytail', hairColor: 'blonde', hat: 'santa', face: 'heart' },
    { body: 'boy', hair: 'm01_neat', hat: 'knight', face: 'sun' },
    { body: 'rpg_mage_boy', hair: 'm04_curly', hat: 'rpg_mage', face: 'round' },
    { body: 'girl', hair: 'f03_pigtails', hairColor: 'pink', hat: 'cap', hatColor: 'blue', face: 'star' },
    { body: 'boy', hair: 'm02_spiky', hat: 'santa' },
    { body: 'rpg_bard_girl', hair: 'f01_bob', hat: 'rpg_bard', face: 'patch' },
  ],
  // look = a head icon wearing it · emoji otherwise · prices = the little price tags (wide row)
  items: [
    { look: { hat: 'santa' }, text: '**หมวกซานต้า แจกฟรีทุกคน!** ใส่ได้เลยที่หน้าแต่งตัว' },
    { look: { hat: 'crown' }, text: '**หมวก 21 แบบ** — หมวกจากทั่วโลก และหมวกคู่ชุด RPG ครบ 7 อาชีพ' },
    { look: { hat: 'cap', hatColor: 'blue' }, text: '**หมวกแก๊ป** ซื้อครั้งเดียวเลือกได้ 6 สี มีแบบหันหน้าและกลับหลัง' },
    { emoji: '📒', text: '**ทำการบ้านได้เพชรแล้ว!** ผ่าน 💎100 + ดาวละ 💎50 (สูงสุด 250)' },
    { look: { face: 'heart' }, text: '**แว่นตา 5 แบบ** ใส่คู่กับหมวกได้ · **บอก Mr.AT ได้แล้ว** ที่ปุ่ม **?**' },
    { emoji: '💎', text: '**ราคาใหม่ทั้งร้าน**', prices: [['แว่น สีผม ถุงเท้า', '200'], ['หมวก รองเท้า', '500'], ['ชุด', '1,500']] },
  ],
  note: 'ใครซื้อของไปแล้วในราคาเดิม ได้รับเพชรส่วนต่างคืนแล้ว ดูได้ในกระเป๋าเลย 👛',
  shop: true,   // the main button goes to the shop
};
