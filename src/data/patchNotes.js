// "มีอะไรใหม่" — the update notice Mr.AT shows once per account after signing in (school edition, shop on).
// A new update = change `id` (and the rest): everyone who has not seen that id gets it once; it is kept in the same
// "seen" list as the tips (synced to the Tips sheet). New players still on the home tour skip it.
// Wording: an in-game announcement — never "ครู…" as the speaker (teacher, 29 Nov 2026).
// Mock: .claude/mock/patch-notes2.html
export const PATCH = {
  id: 'patch-2612-shop',
  date: 'ธ.ค. 2569',
  say: '**อัพเดทใหม่!** ร้านแต่งตัวมีของใหม่เพียบ และของทุกชิ้น **ราคาถูกลง**',
  banner: 'แฟชั่นใหม่ วิ่งได้ทั้งหมวกทั้งแว่น!',
  // characters running across the banner
  runners: [
    { body: 'girl', hair: 'f02_ponytail', hairColor: 'blonde', hat: 'crown', face: 'heart' },
    { body: 'boy', hair: 'm01_neat', hat: 'knight', face: 'sun' },
    { body: 'rpg_mage_boy', hair: 'm04_curly', hat: 'rpg_mage', face: 'round' },
    { body: 'girl', hair: 'f03_pigtails', hairColor: 'pink', hat: 'cap', hatColor: 'blue', face: 'star' },
    { body: 'boy', hair: 'm02_spiky', hat: 'chada' },
    { body: 'rpg_bard_girl', hair: 'f01_bob', hat: 'rpg_bard', face: 'patch' },
  ],
  // look = a head icon wearing it · emoji otherwise · prices = the little price tags (wide row)
  items: [
    { look: { hat: 'crown' }, text: '**หมวก 21 แบบ** — หมวกจากทั่วโลก 14 แบบ และหมวกคู่ชุด RPG ครบ 7 อาชีพ' },
    { look: { hat: 'cap', hatColor: 'blue' }, text: '**หมวกแก๊ป** ซื้อครั้งเดียวเลือกได้ 6 สี มีแบบหันหน้าและกลับหลัง' },
    { look: { face: 'heart' }, text: '**แว่นตา 5 แบบ** ใส่คู่กับหมวกได้' },
    { emoji: '📒', text: '**ทำการบ้านได้เพชรแล้ว!** ผ่าน 💎100 + ดาวละ 💎50 (สูงสุด 250)' },
    { emoji: '💬', text: '**บอก Mr.AT ได้แล้ว!** เจอปัญหาหรืออยากได้อะไร กดปุ่ม **?** แล้วเลือก "💬 บอก Mr.AT"' },
    { emoji: '💎', text: '**ราคาใหม่ทั้งร้าน**', prices: [['แว่น สีผม ถุงเท้า', '200'], ['หมวก รองเท้า', '500'], ['ชุด', '1,500']] },
  ],
  note: 'ใครซื้อของไปแล้วในราคาเดิม ได้รับเพชรส่วนต่างคืนแล้ว ดูได้ในกระเป๋าเลย 👛',
  shop: true,   // the main button goes to the shop
};
