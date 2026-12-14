/* ═══════════════════════════════════════════════════════════════
   CharKit — pixel-art character renderer + character creator
   Plain JavaScript (no Babel) so it loads fast. Needs React UMD first.
   Assets: assets/char/char.json, *_base_sheet.png, hair/hair_*.png
   Phase 2: fromName / fromPlayer / toWire / grayOf / RaceTrack
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const h = React.createElement;
  const { useState, useEffect, useRef } = React;
  const BASE = 'assets/char/';
  const VER = '14';               // bump after replacing any asset file (cache-busting)
  const TF = "'Noto Sans Thai Looped','Sarabun','Noto Sans Thai',sans-serif";

  // ── Choices ─────────────────────────────────────────────────
  // ramp = [darkest, lightest] target colours; null = keep the original art colours.
  // sheet = which body sheet in char.json (defaults to id); shirt = swatch colour for the picker.
  // socks/shoes = this outfit's default colours. Polo sheets come ready-coloured (no in-app shirt recolour).
  const SCHOOL_BODIES = [
    { id: 'boy',         name: 'ชุดนักเรียนชาย',  socks: 'black', shoes: 'black' },
    { id: 'girl',        name: 'ชุดนักเรียนหญิง', socks: 'white', shoes: 'white' },
    { id: 'polo_red',    name: 'โปโลแดง',      sheet: 'polo_red', shirt: 'red',    socks: 'white', shoes: 'white' },
    { id: 'polo_blue',   name: 'โปโลน้ำเงิน',   sheet: 'polo_blue', shirt: 'blue',   socks: 'white', shoes: 'white' },
    { id: 'polo_green',  name: 'โปโลเขียว',     sheet: 'polo_green', shirt: 'green',  socks: 'white', shoes: 'white' },
    { id: 'polo_yellow', name: 'โปโลเหลือง',    sheet: 'polo_yellow', shirt: 'yellow', socks: 'white', shoes: 'white' },
  ];
  // Government-school uniforms (public edition), painted at load time from the polo / girl sheets — see paintGov().
  // gov = which painter; bottom = trouser/skirt ramp; tie + shape = bow or crossed tie on the V collar; belt = tucked in.
  // swatch = the trouser/skirt colour for the picker.
  const PANTS = { brown: [[70, 48, 30], [118, 84, 54]], black: [[18, 18, 22], [44, 44, 52]], navy: [[22, 30, 70], [44, 58, 118]] };
  const SKIRT = { navy: [[16, 22, 54], [26, 36, 84], [48, 64, 128]], black: [[12, 12, 16], [22, 22, 28], [50, 50, 60]], red: [[104, 14, 24], [150, 26, 36], [222, 56, 62]] };
  const TIE = { navy: [[22, 30, 72], [60, 80, 150]], red: [[150, 20, 30], [236, 70, 72]] };
  const GOV_BODIES = [
    { id: 'gov_boy_brown',      name: 'กางเกงน้ำตาล', sheet: 'polo_blue', gov: 'boy', bottom: PANTS.brown, belt: true, swatch: '#76532f', socks: 'brown', shoes: 'brown' },
    { id: 'gov_boy_black',      name: 'กางเกงดำ',     sheet: 'polo_blue', gov: 'boy', bottom: PANTS.black, belt: true, swatch: '#26262c', socks: 'white', shoes: 'black' },
    { id: 'gov_boy_navy',       name: 'กางเกงน้ำเงิน', sheet: 'polo_blue', gov: 'boy', bottom: PANTS.navy,  belt: true, swatch: '#283a76', socks: 'white', shoes: 'black' },
    { id: 'gov_girl_bow_navy',  name: 'กระโปรงน้ำเงิน โบว์',    sheet: 'girl', gov: 'girl', bottom: SKIRT.navy,  tie: TIE.navy, shape: 'bow',   swatch: '#1e2a66', socks: 'white', shoes: 'black' },
    { id: 'gov_girl_tie_red',   name: 'กระโปรงแดง เนกไท',      sheet: 'girl', gov: 'girl', bottom: SKIRT.red,   tie: TIE.red,  shape: 'cross', swatch: '#b8232f', socks: 'white', shoes: 'black' },
    { id: 'gov_girl_bow_black', name: 'กระโปรงดำ โบว์',        sheet: 'girl', gov: 'girl', bottom: SKIRT.black, tie: TIE.navy, shape: 'bow',   swatch: '#1c1c22', socks: 'white', shoes: 'black' },
    { id: 'gov_girl_navy',      name: 'กระโปรงน้ำเงิน', sheet: 'girl', gov: 'girl', bottom: SKIRT.navy,  belt: true, swatch: '#1e2a66', socks: 'white', shoes: 'black' },
    { id: 'gov_girl_red',       name: 'กระโปรงแดง',    sheet: 'girl', gov: 'girl', bottom: SKIRT.red,   belt: true, swatch: '#b8232f', socks: 'white', shoes: 'black' },
    { id: 'gov_girl_black',     name: 'กระโปรงดำ',     sheet: 'girl', gov: 'girl', bottom: SKIRT.black, belt: true, swatch: '#1c1c22', socks: 'white', shoes: 'black' },
  ];
  // RPG outfits (dress-up shop, both editions): one sheet per gender, made with PixelLab from the boy / girl base sheets
  // (.claude/mock/outfits). Bought once as 'body:rpg_<k>' (src/data/shop.js) — the shop puts on the variant that matches
  // the character. Their sheets are char.json lazySheets: downloaded only when someone wears one.
  const RPG_OUTFITS = [['warrior', 'นักรบ'], ['mage', 'จอมเวท'], ['archer', 'นักธนู'], ['rogue', 'นักย่อง'],
    ['cleric', 'นักบวช'], ['fighter', 'นักพรต'], ['bard', 'กวี'],
    // Round 2 (Dec 2026, warriors of the world; each pairs with a hat already in the shop: mongkol, knight, kabuto, viking, chinese)
    ['thaiwar', 'นักรบไทยโบราณ'], ['knight', 'อัศวิน'], ['samurai', 'ซามูไร'], ['viking', 'ไวกิ้ง'], ['chinese', 'นักรบจีน'],
    // Snow festival reward (beat the lead reindeer, src/data/xmasEvent.js) — sold after 2 Jan (src/data/shop.js)
    ['xmas', 'ชุดคริสต์มาส'],
    // Round 2b (Dec 2026): princes / princesses (a third entry = the girl's name) + two more warriors; hats already in the shop:
    // chada/ratklao, kanzashi, crown/tiara, turban/veil, mongol, roman
    ['thairoyal', 'เจ้าชายไทย', 'เจ้าหญิงไทย'], ['jproyal', 'เจ้าชายญี่ปุ่น', 'เจ้าหญิงญี่ปุ่น'],
    ['euroyal', 'เจ้าชายยุโรป', 'เจ้าหญิงยุโรป'], ['arroyal', 'เจ้าชายอาหรับ', 'เจ้าหญิงอาหรับ'],
    ['mongol', 'นักรบมองโกล'], ['roman', 'นักรบโรมัน']];
  const RPG_BODIES = RPG_OUTFITS.flatMap(([k, name, girlName]) => ['boy', 'girl'].map(gender =>
    ({ id: 'rpg_' + k + '_' + gender, name: gender === 'girl' && girlName || name, sheet: 'outfit_' + k + '_' + gender, outfit: k, gender, shop: true, socks: 'black', shoes: 'black' })));
  // The school edition shows its own uniforms + polos; the public edition swaps the school uniforms for the
  // government ones (useOutfits). sanitize() only accepts the edition's own list.
  const ALL_BODIES = [...SCHOOL_BODIES, ...GOV_BODIES, ...RPG_BODIES];
  let BODIES = [...SCHOOL_BODIES, ...RPG_BODIES];
  let UNIFORMS = BODIES.slice(0, 2);   // name-based default characters stay in school uniform
  // Polo colours for the picker swatch only: [shadow, main] = the sheets' own shirt tones.
  const SHIRT_COLORS = [
    { id: 'red',    ramp: [[132, 20, 32], [230, 52, 54]] },
    { id: 'blue',   ramp: [[28, 80, 158], [66, 160, 240]] },
    { id: 'green',  ramp: [[16, 100, 68], [46, 184, 120]] },
    { id: 'yellow', ramp: [[178, 130, 8], [255, 222, 40]] },
  ];
  const HAIRSTYLES = [
    { id: 'buzz',         name: 'เกรียน' },
    { id: 'm01_neat',     name: 'สั้นเรียบ' },
    { id: 'm02_spiky',    name: 'ตั้งชี้' },
    { id: 'm03_sidepart', name: 'แสกข้าง' },
    { id: 'm04_curly',    name: 'หยิก' },
    { id: 'm05_bowl',     name: 'กะลา' },
    { id: 'f01_bob',      name: 'ติ่งหู' },
    { id: 'f02_ponytail', name: 'หางม้า' },
    { id: 'f03_pigtails', name: 'แกละ' },
    { id: 'f04_bun',      name: 'ดังโงะ' },
    { id: 'f05_braid',    name: 'เปีย' },
  ];
  // Hair colours: 5 shades dark→light with hue-shifted shadows/highlights (null = original art).
  const HAIR_COLORS = [
    { id: 'black',     name: 'ดำ', ramp: [[14, 12, 22], [30, 28, 44], [52, 52, 72], [80, 82, 106], [116, 122, 150]] },
    { id: 'darkbrown', name: 'น้ำตาลเข้ม', ramp: [[30, 16, 14], [54, 32, 24], [84, 52, 36], [116, 76, 50], [152, 106, 72]] },
    { id: 'brown',     name: 'น้ำตาล', ramp: null },
    { id: 'blonde',    name: 'บลอนด์', ramp: [[122, 74, 30], [172, 118, 46], [214, 164, 72], [242, 206, 114], [255, 238, 172]] },
    { id: 'red',       name: 'แดง', ramp: [[80, 18, 20], [134, 38, 26], [190, 70, 40], [228, 114, 64], [252, 164, 108]] },
    { id: 'pink',      name: 'ชมพู', ramp: [[112, 34, 84], [166, 62, 124], [214, 104, 162], [242, 150, 196], [255, 198, 226]] },
    { id: 'purple',    name: 'ม่วง', ramp: [[42, 22, 82], [74, 42, 130], [112, 76, 178], [152, 118, 222], [198, 170, 250]] },
    { id: 'blue',      name: 'น้ำเงิน', ramp: [[18, 26, 80], [30, 50, 132], [54, 92, 188], [92, 142, 230], [148, 194, 252]] },
    { id: 'green',     name: 'เขียว', ramp: [[14, 54, 40], [24, 92, 58], [46, 136, 80], [88, 182, 108], [152, 224, 152]] },
    { id: 'silver',    name: 'เทา', ramp: [[62, 64, 80], [104, 108, 126], [148, 152, 170], [194, 198, 214], [238, 240, 248]] },
    // Shop items (shop: true): bought with gems — prices in src/data/shop.js. Never picked at random or offered free.
    { id: 'mint',   name: 'มิ้นต์',       shop: true, ramp: [[16, 70, 66], [30, 120, 108], [64, 176, 152], [120, 220, 190], [190, 250, 228]] },
    { id: 'sky',    name: 'ฟ้าใส',       shop: true, ramp: [[20, 70, 120], [40, 120, 190], [80, 170, 236], [140, 210, 250], [200, 238, 255]] },
    { id: 'snow',   name: 'ขาวหิมะ',     shop: true, ramp: [[110, 120, 140], [160, 170, 190], [205, 212, 228], [236, 240, 248], [255, 255, 255]] },
    { id: 'gold',   name: 'ทองคำ',       shop: true, ramp: [[110, 62, 8], [170, 110, 14], [222, 168, 30], [250, 214, 70], [255, 244, 160]] },
    { id: 'lava',   name: 'แดงเพลิง',    shop: true, ramp: [[90, 10, 0], [160, 30, 0], [226, 80, 10], [250, 150, 30], [255, 220, 90]] },
    { id: 'galaxy', name: 'ม่วงกาแล็กซี', shop: true, ramp: [[30, 10, 60], [70, 20, 120], [130, 50, 190], [190, 110, 240], [240, 190, 255]] },
  ];
  const SKIN_TONES = [
    { id: 'light',   name: 'ขาว',      ramp: [[66, 40, 34], [250, 214, 188]] },
    { id: 'fair',    name: 'ขาวเหลือง', ramp: [[60, 38, 28], [240, 196, 156]] },
    { id: 'natural', name: 'สองสี',    ramp: null },
    { id: 'tan',     name: 'คล้ำ',     ramp: [[40, 24, 20], [178, 118, 82]] },
    { id: 'deep',    name: 'เข้ม',     ramp: [[26, 16, 14], [128, 82, 58]] },
  ];
  const SOCK_COLORS = [
    { id: 'white', name: 'ขาว',    ramp: [[176, 180, 192], [242, 242, 246]] },
    { id: 'black', name: 'ดำ',     ramp: [[22, 22, 28], [62, 62, 72]] },
    { id: 'grey',  name: 'เทา',    ramp: [[92, 96, 108], [160, 164, 176]] },
    { id: 'navy',  name: 'กรมท่า', ramp: [[24, 32, 66], [52, 66, 120]] },
    { id: 'blue',  name: 'ฟ้า',    ramp: null },
    { id: 'pink',  name: 'ชมพู',   ramp: [[188, 92, 136], [246, 166, 200]] },
  ];
  const SHOP_SOCKS = [
    { id: 'yellow', name: 'เหลือง',     shop: true, ramp: [[176, 130, 10], [255, 226, 90]] },
    { id: 'red',    name: 'แดง',        shop: true, ramp: [[130, 24, 30], [236, 90, 84]] },
    { id: 'purple', name: 'ม่วง',       shop: true, ramp: [[70, 40, 120], [170, 130, 230]] },
    { id: 'lime',   name: 'เขียวมะนาว', shop: true, ramp: [[70, 130, 20], [190, 240, 90]] },
  ];
  const SCHOOL_SOCKS = [...SOCK_COLORS, ...SHOP_SOCKS];
  const PUBLIC_SOCKS = [...SOCK_COLORS, { id: 'brown', name: 'น้ำตาล', ramp: [[70, 46, 30], [132, 96, 64]] }, ...SHOP_SOCKS];   // goes with brown uniform trousers
  const SHOE_COLORS = [
    { id: 'black', name: 'ดำ',    ramp: [[20, 20, 26], [128, 128, 140]] },
    { id: 'white', name: 'ขาว',   ramp: [[150, 152, 164], [252, 252, 254]] },
    { id: 'brown', name: 'น้ำตาล', ramp: [[66, 40, 26], [196, 150, 112]] },
    { id: 'red',   name: 'แดง',   ramp: [[120, 24, 28], [250, 150, 140]] },
    { id: 'blue',  name: 'น้ำเงิน', ramp: [[28, 48, 120], [150, 190, 250]] },
    { id: 'green', name: 'เขียว', ramp: null },
    { id: 'orange', name: 'ส้ม',       shop: true, ramp: [[140, 60, 10], [255, 170, 80]] },
    { id: 'purple', name: 'ม่วง',      shop: true, ramp: [[60, 30, 110], [190, 150, 250]] },
    { id: 'pink',   name: 'ชมพู',      shop: true, ramp: [[150, 40, 90], [255, 170, 210]] },
    { id: 'neon',   name: 'เขียวนีออน', shop: true, ramp: [[30, 120, 20], [180, 255, 90]] },
    { id: 'gold',   name: 'ทองคำ',     shop: true, ramp: [[120, 80, 10], [255, 226, 100]] },
  ];
  // Hats and glasses (dress-up shop). Hat art = assets/char/hats.png + char.json "hats" (position on idle frame 0 and
  // how the hat sits: sit = on top of the hair · band = as drawn · cover = hair under it hidden · hide = covers the
  // whole head), baked from .claude/mock/hats.html. Glasses are drawn here pixel by pixel (FACE_ART).
  const HATS = [
    { id: 'none', name: 'ไม่ใส่' },
    { id: 'santa', name: 'หมวกซานต้า' },   // free for everyone (snow festival, Dec 2026): no `shop` flag
    { id: 'crown', name: 'มงกุฎ', shop: true }, { id: 'tiara', name: 'มงกุฎเจ้าหญิง', shop: true },
    { id: 'chada', name: 'ชฎา', shop: true }, { id: 'ratklao', name: 'รัดเกล้า', shop: true },
    { id: 'kanzashi', name: 'ปิ่นดอกไม้', shop: true }, { id: 'turban', name: 'ผ้าโพกหัว', shop: true },
    { id: 'veil', name: 'มงกุฎอาหรับ', shop: true }, { id: 'mongkol', name: 'มงคล', shop: true },
    { id: 'knight', name: 'หมวกอัศวิน', shop: true }, { id: 'kabuto', name: 'หมวกซามูไร', shop: true },
    { id: 'viking', name: 'หมวกไวกิ้ง', shop: true }, { id: 'roman', name: 'หมวกโรมัน', shop: true },
    { id: 'chinese', name: 'หมวกแม่ทัพจีน', shop: true }, { id: 'mongol', name: 'หมวกมองโกล', shop: true },
    { id: 'cap', name: 'แก๊ป', shop: true, cap: true }, { id: 'capback', name: 'แก๊ปกลับหลัง', shop: true, cap: true },
    { id: 'rpg_warrior', name: 'หมวกนักรบ', shop: true }, { id: 'rpg_mage', name: 'หมวกจอมเวท', shop: true },
    { id: 'rpg_archer', name: 'หมวกนักธนู', shop: true }, { id: 'rpg_rogue', name: 'ฮู้ดนักย่อง', shop: true },
    { id: 'rpg_cleric', name: 'หมวกนักบวช', shop: true }, { id: 'rpg_fighter', name: 'ผ้าคาดหัวนักพรต', shop: true },
    { id: 'rpg_bard', name: 'หมวกกวี', shop: true },
  ];
  // Cap colours: the cap art is red; the others are a hue swap (capImg). Free once the cap is bought.
  const CAP_COLORS = [
    { id: 'red', name: 'แดง', hue: null, swatch: '#C62828' }, { id: 'blue', name: 'น้ำเงิน', hue: 220, swatch: '#1E5BC6' },
    { id: 'green', name: 'เขียว', hue: 130, swatch: '#2E9A3A' }, { id: 'black', name: 'ดำ', hue: 'k', swatch: '#2A2A30' },
    { id: 'yellow', name: 'เหลือง', hue: 48, swatch: '#E0B020' }, { id: 'pink', name: 'ชมพู', hue: 320, swatch: '#D9479B' },
  ];
  const FACES = [
    { id: 'none', name: 'ไม่ใส่' },
    { id: 'round', name: 'แว่นกลม', shop: true }, { id: 'sun', name: 'แว่นกันแดด', shop: true },
    { id: 'star', name: 'แว่นดาว', shop: true }, { id: 'heart', name: 'แว่นหัวใจ', shop: true },
    { id: 'patch', name: 'ผ้าปิดตาโจรสลัด', shop: true },
  ];
  // Beards (snow festival event rewards — won, never sold: shop flag + no price, see src/data/shop.js SHOP_REWARDS).
  // Art = hats.png item 'beard_<id>' placed on the head anchor like a hat, drawn before the hat and the glasses.
  const BEARDS = [
    { id: 'none', name: 'ไม่ใส่' },
    { id: 'santa', name: 'หนวดซานต้า', shop: true },
  ];
  // Pets (Dec 2026, mock .claude/mock/pets.html): one walks with the character on the practice lane, the boss chase,
  // the lesson map and the result stage. Never sent through Firebase (toWire drops it). No help with stars or score.
  // Art = assets/pet/pets.png: one row per pet in this order (row = index − 1), 15 frames of 48×48 —
  // 0–7 run, 8–14 idle; feet at y 44. Built by .claude/mock/pets/scripts/sheet.py.
  // Price (src/data/shop.js petPrice, Shop.gs): the first of a kind 2,000, more of the same kind 200 (teacher, 14 Dec 2026).
  const PET_KINDS = [
    { id: 'dog', name: 'หมา', emoji: '🐕' }, { id: 'cat', name: 'แมว', emoji: '🐈' }, { id: 'bunny', name: 'กระต่าย', emoji: '🐇' },
    { id: 'capy', name: 'คาปิบาร่า', emoji: '🦫' }, { id: 'deer', name: 'น้องกวาง', emoji: '🦌' },
  ];
  const PETS = [{ id: 'none', name: 'ไม่มี' }].concat([
    ['shiba', 'ชิบะส้ม', 'dog'], ['shiba_black', 'ชิบะดำ', 'dog'], ['shiba_cream', 'ชิบะขาวครีม', 'dog'], ['dog_spot', 'หมาลายจุด', 'dog'],
    ['cat_orange', 'แมวส้มลายสลิด', 'cat'], ['cat_grey', 'แมวเทาลายสลิด', 'cat'], ['cat_tux', 'แมวดำอกขาว', 'cat'], ['cat_calico', 'แมวสามสี', 'cat'],
    ['bunny_brown', 'กระต่ายน้ำตาล', 'bunny'], ['bunny_white', 'กระต่ายขาว', 'bunny'], ['bunny_grey', 'กระต่ายเทา', 'bunny'], ['bunny_dutch', 'กระต่ายขาวหูดำ', 'bunny'],
    ['capy', 'คาปิบาร่า', 'capy'], ['capy_yuzu', 'คาปิบาร่าส้มยูซุ', 'capy'], ['capy_scarf', 'คาปิบาร่าผ้าพันคอ', 'capy'], ['capy_bow', 'คาปิบาร่าโบว์ชมพู', 'capy'],
    ['reindeer', 'น้องกวางเรนเดียร์', 'deer'], ['reindeer_green', 'น้องกวางผ้าพันคอเขียว', 'deer'], ['reindeer_snow', 'น้องกวางหิมะ', 'deer'], ['reindeer_choco', 'น้องกวางช็อกโกแลต', 'deer'],
  ].map(([id, name, kind], i) => ({ id, name, kind, row: i, shop: true })));
  const OPTIONS = { body: BODIES, hair: HAIRSTYLES, hairColor: HAIR_COLORS, skin: SKIN_TONES, socks: SCHOOL_SOCKS, shoes: SHOE_COLORS,
    hat: HATS, hatColor: CAP_COLORS, face: FACES, beard: BEARDS, pet: PETS };
  const byId = (list, id) => list.find(o => o.id === id);
  const free = list => list.filter(o => !o.shop);      // what anyone may pick without buying

  // Which edition's outfits to offer: 'school' (default) or 'public'. Call once at start-up, before any character is drawn.
  function useOutfits(edition) {
    const pub = edition === 'public';
    BODIES = pub ? [...GOV_BODIES, ...SCHOOL_BODIES.slice(2), ...RPG_BODIES] : [...SCHOOL_BODIES, ...RPG_BODIES];
    UNIFORMS = pub ? GOV_BODIES : SCHOOL_BODIES.slice(0, 2);   // (RPG outfits are shop-only: never a default)
    OPTIONS.body = BODIES;
    OPTIONS.socks = pub ? PUBLIC_SOCKS : SCHOOL_SOCKS;
    PICKERS[0].list = BODIES; PICKERS[4].list = OPTIONS.socks;
    _cache.clear();
  }

  // 'girl' or 'boy' — which base body an outfit is drawn on (the shop picks RPG variants by it).
  function genderOf(body) {
    const b = byId(ALL_BODIES, body);
    return b && (b.gender === 'girl' || b.gov === 'girl' || b.id === 'girl') ? 'girl' : 'boy';
  }
  function defaults(body) {
    const b = byId(BODIES, body) || BODIES[0];
    return { body: b.id, hair: genderOf(b.id) === 'girl' ? 'f02_ponytail' : 'm01_neat', hairColor: 'black',
      skin: 'natural', socks: b.socks, shoes: b.shoes, hat: 'none', hatColor: 'red', face: 'none', beard: 'none', pet: 'none' };
  }
  // Accepts anything (object or JSON string); returns a valid config or null.
  function sanitize(raw) {
    let c = raw;
    if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { return null; } }
    if (!c || typeof c !== 'object') return null;
    const out = defaults(c.body);
    Object.keys(OPTIONS).forEach(k => { if (byId(OPTIONS[k], c[k])) out[k] = c[k]; });
    return out;
  }
  function randomize(body) {
    const pick = l => { l = free(l); return l[Math.floor(Math.random() * l.length)].id; };
    return { body: body || pick(BODIES), hair: pick(HAIRSTYLES), hairColor: pick(HAIR_COLORS),
      skin: pick(SKIN_TONES), socks: pick(OPTIONS.socks), shoes: pick(SHOE_COLORS) };
  }
  const keyOf = c => [c.body, c.hair, c.hairColor, c.skin, c.socks, c.shoes, c.hat, c.hatColor, c.face, c.beard].join('|');
  function loadLocal(who) {
    try { return sanitize(localStorage.getItem('char_v1:' + (who || 'guest'))); } catch (e) { return null; }
  }
  function saveLocal(who, cfg) {
    try { localStorage.setItem('char_v1:' + (who || 'guest'), JSON.stringify(sanitize(cfg))); } catch (e) {}
  }

  // ── Phase 2: stable default character from a name ───────────
  // Same name → same character on every device, so players without a saved
  // character still look the same to everyone in the room.
  function hashStr(s) {
    let x = 2166136261;
    for (const ch of String(s || '')) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619); }
    return x >>> 0;
  }
  function fromName(name) {
    let x = hashStr(name || 'player') || 1;
    const pick = list => {
      list = free(list);                 // shop colours left out: the same name keeps its old look
      const v = list[x % list.length];
      x = Math.imul(x ^ (x >>> 13), 0x5bd1e995) >>> 0;
      x = (x ^ (x >>> 15)) >>> 0;
      return v.id;
    };
    return sanitize({ body: pick(UNIFORMS), hair: pick(HAIRSTYLES), hairColor: pick(HAIR_COLORS),
      skin: pick(SKIN_TONES), socks: pick(OPTIONS.socks), shoes: pick(SHOE_COLORS) });
  }
  // A room player's look: their saved character, else the one from their name.
  function fromPlayer(p) { return sanitize(p && p.char) || fromName(p && p.name); }
  // Short JSON string for the Firebase `char` field (rules allow ≤ 200 chars): no hat / glasses / cap colour = left out
  // (sanitize puts the defaults back), so the longest look still fits.
  function toWire(cfg) {
    const c = sanitize(cfg); if (!c) return '';
    if (c.hat === 'none') delete c.hat;
    if (!c.hat || !byId(HATS, c.hat).cap) delete c.hatColor;
    if (c.face === 'none') delete c.face;
    if (c.beard === 'none') delete c.beard;
    delete c.pet;                        // pets never go through Firebase (teacher, Dec 2026)
    return JSON.stringify(c);
  }

  // ── Asset loading ───────────────────────────────────────────
  let _data = null, _loading = null;
  function loadImg(src) {
    return new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('โหลดรูปไม่ได้: ' + src));
      i.src = src;
    });
  }
  function load() {
    if (_data) return Promise.resolve(_data);
    if (_loading) return _loading;
    _loading = fetch(BASE + 'char.json?v=' + VER)
      .then(r => { if (!r.ok) throw new Error('char.json HTTP ' + r.status); return r.json(); })
      .then(async j => {
        const imgs = {};
        const jobs = Object.entries(j.sheets).map(async ([k, f]) => { imgs['body_' + k] = await loadImg(BASE + f + '?v=' + VER); });
        Object.entries(j.hair).forEach(([k, s]) => jobs.push((async () => { imgs['hair_' + k] = await loadImg(BASE + 'hair/' + s.file + '?v=' + VER); })()));
        if (j.hats) jobs.push((async () => { imgs.hats = await loadImg(BASE + j.hats.file + '?v=' + VER); })());
        await Promise.all(jobs);
        j.imgs = imgs;
        _data = j;
        return j;
      })
      .catch(err => { _loading = null; throw err; });
    return _loading;
  }

  // Sheets listed in char.json lazySheets (RPG outfits) are downloaded the first time someone wears one.
  const _lazy = new Map();
  function lazySheet(D, outfit) {
    const k = outfit && (outfit.sheet || outfit.id), f = k && D.lazySheets && D.lazySheets[k];
    if (!f || D.imgs['body_' + k]) return D;
    if (!_lazy.has(k)) _lazy.set(k, loadImg(BASE + f + '?v=' + VER)
      .then(img => { D.imgs['body_' + k] = img; })
      .catch(err => { _lazy.delete(k); throw err; }));
    return _lazy.get(k).then(() => D);
  }

  // ── Recolouring ─────────────────────────────────────────────
  const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const ck = c => c[0] + ',' + c[1] + ',' + c[2];
  // Map each source shade onto the ramp by its brightness within the group.
  // A ramp is 2 or more colours, darkest first; in-between shades are blended piece by piece.
  function rampMap(sources, ramp, map) {
    if (!ramp || !sources || !sources.length) return map;
    const L = sources.map(lum), lo = Math.min(...L), hi = Math.max(...L), n = ramp.length;
    sources.forEach((c, i) => {
      const t = hi > lo ? (L[i] - lo) / (hi - lo) : 0.5;
      const sPos = t * (n - 1), k = Math.min(Math.floor(sPos), n - 2), f = sPos - k;
      map.set(ck(c), [0, 1, 2].map(j => Math.round(ramp[k][j] + (ramp[k + 1][j] - ramp[k][j]) * f)));
    });
    return map;
  }
  function recolorCanvas(img, map) {
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    if (!map.size) return cv;
    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data;
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue;
      const m = map.get(d[p] + ',' + d[p + 1] + ',' + d[p + 2]);
      if (m) { d[p] = m[0]; d[p + 1] = m[1]; d[p + 2] = m[2]; }
    }
    ctx.putImageData(id, 0, 0);
    return cv;
  }

  // ── Government-school uniforms (public edition) ─────────────
  // Painted from existing sheets, no extra art: the boy's comes from the blue polo sheet (no tie, flat hem)
  // turned into a white shirt; the girl's from the school girl sheet with its long necktie and pin taken off.
  // Colours below are the sheets' own source shades (keys) → final colours.
  const GOV = {
    boy: {
      bottom: [[46, 46, 52], [65, 68, 73]],           // shorts shades
      mainKey: '66,160,240', upperShade: [104, 112, 138],
      shirt: new Map([['66,160,240', [240, 242, 248]], ['46,128,214', [214, 218, 232]], ['38,108,190', [194, 200, 218]],
        ['28,80,158', [150, 158, 182]], ['20,58,120', [104, 112, 138]],
        ['226,226,218', [118, 140, 206]],             // polo logo → embroidered school initials
        ['250,250,246', [112, 122, 154]]]),           // polo buttons → shirt buttons
      logo: ['226,226,218', '250,250,246'],
    },
    girl: {
      bottom: [[38, 38, 46], [46, 46, 52], [70, 74, 85]],   // skirt shades
      mainKey: '198,201,208', blouse: [198, 201, 208],
      upperShade: [146, 155, 178],                    // skirt shades found above the waist = blouse shading
      torsoOnly: { '65,68,73': [146, 155, 178] },     // a shoe shade the old blouse also used: recoloured only between collar and waist
      collarShade: [[118, 126, 158], [150, 158, 188]], // under / beside the old collar (shirt-collar style)
      collarLine: [150, 158, 188],                    // seam where two collar flaps meet (running frames)
      collarEdge: [80, 88, 124],                      // the V collar's edge lines (bow styles)
      shirt: new Map([['198,201,208', [238, 240, 247]], ['177,184,187', [218, 222, 234]], ['168,174,178', [208, 213, 228]],
        ['149,157,165', [190, 196, 214]], ['125,133,140', [160, 168, 190]], ['116,126,133', [146, 155, 178]],
        ['101,109,116', [126, 134, 158]], ['206,208,220', [238, 240, 247]], ['155,153,166', [190, 196, 214]],
        ['159,165,176', [214, 218, 232]], ['88,98,113', [146, 155, 178]], ['62,77,92', [160, 168, 190]], ['81,83,92', [160, 168, 190]]]),
      // The school's long necktie + purple pin: these shades inside the tie box (dx0, dx1, dy0, dy1 from the head anchor) become blouse.
      tieShades: ['149,157,165', '116,126,133', '101,109,116', '168,174,178', '125,133,140', '177,184,187', '88,98,113',
        '104,79,135', '99,52,151', '114,54,160', '62,77,92', '81,83,92'],
      pin: ['104,79,135', '99,52,151', '114,54,160'],
      tieBox: { idle: [7, 16, 19, 29], cheer: [7, 16, 19, 29], sad: [7, 16, 19, 29], run: [1, 9, 18, 29] },
    },
  };
  const GOV_BELT = [24, 22, 24];
  const GOV_BELOW_HEAD = 24;   // trousers/skirt start this many rows under the head anchor (collar + eyebrows share their dark shades)
  // T = tie cloth, K = knot (lighter); the middle column sits on the knot point.
  const TIE_SHAPES = { cross: ['..K..', '.TKT.', '.T.T.', 'T...T'], bow: ['T...T', 'TTKTT', 'T...T'], bowSide: ['T.T', 'TKT', 'T.T'] };

  function paintGov(img, outfit, bodyMap, D) {
    const G = GOV[outfit.gov], S = D.frameSize, P = D.palette;
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data, W = cv.width;
    const key = (X, y) => { const p = (y * W + X) * 4; return d[p + 3] ? d[p] + ',' + d[p + 1] + ',' + d[p + 2] : ''; };
    const set = (X, y, c, a = 255) => { const p = (y * W + X) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = a; };
    // Pixels painted with alpha 254 are final colours: the recolour pass below leaves them alone.
    const isBottom = new Set(G.bottom.map(ck)), skin = new Set(P.skin.map(ck));
    const low = rampMap(G.bottom, outfit.bottom, new Map());
    const top = new Map(bodyMap); G.shirt.forEach((c, k) => top.set(k, c));
    const ROWANIM = {}; Object.entries(D.animations).forEach(([n, a]) => { ROWANIM[a.row] = n; });
    // First sheet row (absolute) of the trouser/skirt zone for the frame holding column X, in the band starting at fy.
    const lowY = (X, fy) => { const an = (D.headAnchor[ROWANIM[fy / S]] || [])[Math.floor(X / S)]; return fy + (an ? an.y + GOV_BELOW_HEAD : 30); };
    const frames = []; Object.entries(D.animations).forEach(([n, a]) => (D.headAnchor[n] || []).forEach((an, i) => frames.push({ n, i, an, fx: i * S, fy: a.row * S })));
    const clothRows = (fx, fy, from) => { for (let y = from; y < fy + S; y++) { let c = 0; for (let X = fx; X < fx + S; X++) if (isBottom.has(key(X, y))) c++; if (c >= 5) return y; } return -1; };

    // Waist (first row with ≥5 cloth pixels) and hem (last cloth row) per frame, measured on the source art.
    const WAIST = {}, HEMY = {};
    frames.forEach(({ fx, fy }) => {
      const wy = clothRows(fx, fy, lowY(fx, fy)); if (wy < 0) return;
      let y = wy; for (; y < fy + S; y++) { let c = 0; for (let X = fx; X < fx + S; X++) if (isBottom.has(key(X, y))) c++; if (c < 2) break; }
      WAIST[fx + ',' + fy] = wy; HEMY[fx + ',' + fy] = y - 1;
    });

    // Girl: take off the old necktie, then draw the V collar + bow / crossed tie.
    if (G.tieBox) {
      const ts = new Set(G.tieShades), pin = new Set(G.pin);
      frames.forEach(({ n, an, fx, fy }) => {
        const box = G.tieBox[n]; if (!box) return;
        const ox = fx + an.x, oy = fy + an.y, pts = [];
        const K = (dx, dy) => key(ox + dx, oy + dy), put = (dx, dy, c, a = 254) => set(ox + dx, oy + dy, c, a);
        const blk = (dx, dy) => { const p = ((oy + dy) * W + ox + dx) * 4; return d[p + 3] && d[p] + d[p + 1] + d[p + 2] < 8; };
        for (let dy = box[2]; dy <= box[3]; dy++) for (let dx = box[0]; dx <= box[1]; dx++) {
          const k = K(dx, dy); if (ts.has(k)) { pts.push([dx, dy, k]); put(dx, dy, G.blouse, 255); }
        }
        if (!outfit.tie) return;   // no tie: plain open shirt collar
        // The tie's column is where the artist tied the old necktie in this frame (top of its main column, pin left out),
        // so it moves with the body.
        const tp = pts.filter(q => !pin.has(q[2])); if (!tp.length) return;
        const xs = tp.map(q => q[0]).sort((a, b) => a - b), kx = xs[xs.length >> 1];
        const ky = Math.min(...tp.filter(q => Math.abs(q[0] - kx) <= 1).map(q => q[1]));
        const [dk, lt] = outfit.tie, CW = '255,255,255';
        const light = k => { if (!k || skin.has(k)) return false; const c = k.split(',').map(Number); return c[0] > 110 && c[1] > 110 && c[2] > 110; };
        // The bare-neck V just above the knot (face rows are wider and edged by outline/skin) is closed with collar.
        let vc = null;
        for (let dy = ky - 5; dy < ky; dy++) {
          const row = []; for (let dx = kx - 5; dx <= kx + 3; dx++) if (skin.has(K(dx, dy))) row.push(dx);
          if (!row.length) continue;
          const L = Math.min(...row), R = Math.max(...row);
          if (R - L > 4 || !light(K(L - 1, dy)) || !light(K(R + 1, dy))) continue;
          row.forEach(dx => put(dx, dy, [255, 255, 255], 255)); vc = (L + R) / 2;
        }
        const draw = (rows, x, y) => { const kc = rows[0].length >> 1; rows.forEach((r, ry) => [...r].forEach((ch, rx) => { if (ch !== '.') put(x - kc + rx, y + ry, ch === 'K' ? lt : dk); })); };
        if (n !== 'run') {
          // Facing frames: the pointed lapels are redrawn as a V collar — two edges from the neck corners down to a point
          // on the chest, the near (left-on-screen) edge longer because the body is turned — with the knot on that point.
          let c0 = vc === null ? null : Math.round(vc), r0 = -1;
          if (c0 !== null) { for (let dy = 14; dy <= 21 && r0 < 0; dy++) if (blk(c0, dy) && skin.has(K(c0, dy - 1))) r0 = dy; }   // chin outline over the neck
          else for (let dy = 15; dy <= 21 && r0 < 0; dy++) {   // head bowed, no neck showing: centre on the chin's outline
            let run = []; for (let dx = kx - 6; dx <= kx + 4; dx++) { if (blk(dx, dy) && skin.has(K(dx, dy - 1))) run.push(dx); else if (run.length >= 3) break; else run = []; }
            if (run.length >= 3) { r0 = dy; c0 = Math.round((run[0] + run[run.length - 1]) / 2); }
          }
          let L = 99, R = -99;
          if (r0 >= 0) for (let dy = r0 + 1; dy <= r0 + 2; dy++) for (let dx = c0 - 8; dx <= c0 + 8; dx++) if (K(dx, dy) === CW) { L = Math.min(L, dx); R = Math.max(R, dx); }
          if (R - L >= 6) {
            for (let dy = r0; dy <= r0 + 8; dy++) for (let dx = L - 1; dx <= R + 1; dx++) if (K(dx, dy) === CW) put(dx, dy, G.blouse, 255);   // old collar → blouse
            const T = ['OO.......OO', '..OO....O..', '....OO.O...'], x0 = Math.round((L + R) / 2) - 5;   // point = column 6, row 3
            T.forEach((r, ry) => [...r].forEach((ch, rx) => { if (ch === 'O' && !blk(x0 + rx, r0 + 1 + ry)) put(x0 + rx, r0 + 1 + ry, G.collarEdge); }));
            T.forEach((r, ry) => { for (let rx = r.indexOf('O') + 1; rx < r.lastIndexOf('O'); rx++) if (skin.has(K(x0 + rx, r0 + 1 + ry))) put(x0 + rx, r0 + 1 + ry, G.blouse, 255); });   // inside the V is shirt
            const rows = TIE_SHAPES[outfit.shape], kc = rows[0].length >> 1, kr = rows.findIndex(r => r[kc] === 'K');
            draw(rows, x0 + 6, r0 + 4 - kr);
            return;
          }
        }
        // Running frames (side view) keep the art's collar: seam on it, tie just under it.
        const bx = vc === null ? kx : Math.round(vc) + 1;   // the chest's centre sits 1px towards the character's left arm
        let tc = -1, cb = -1;
        for (let dy = ky - 6; dy <= ky + 1; dy++) if (K(bx, dy) === CW) { if (tc < 0) tc = dy; cb = dy; }
        if (cb < 0) cb = ky - 1;
        if (tc >= 0) for (let dy = tc + 1; dy <= cb; dy++) put(bx, dy, G.collarLine);
        let by = cb + 1; for (let t = 0; t < 3 && [-2, -1, 0, 1, 2].some(o => blk(bx + o, by)); t++) by++;   // never over the chin's outline
        if (n !== 'run') { draw(TIE_SHAPES[outfit.shape], bx, by); return; }   // a facing frame whose collar couldn't be redrawn
        // A narrower bow seen from the side, pushed towards the chest's front until it is 1px inside the outline;
        // every pixel stays on the shirt (not arm, hand or outline).
        const rr = outfit.shape === 'bow' ? TIE_SHAPES.bowSide : TIE_SHAPES[outfit.shape], rc = rr[0].length >> 1;
        const onShirt = (dx, dy) => { const k = K(dx, dy); if (!k || skin.has(k)) return false; const c = k.split(',').map(Number); return c[0] > 100 && c[1] > 100 && c[2] > 100; };
        const fits = x => rr.every((r, ry) => [...r].every((ch, rx) => ch === '.' || onShirt(x - rc + rx, by + ry)));
        const gapOk = x => rr.every((r, ry) => onShirt(x - rc + r.length, by + ry));
        let x = bx; for (let t = 0; t < 6 && fits(x + 1) && gapOk(x + 1); t++) x++;
        draw(rr, x, by);
      });
      // Shirt-collar style: shade the blouse right under / beside the white collar so the collar reads.
      const B = G.blouse.join(',');
      frames.forEach(({ n, an, fx, fy }) => {
        const box = G.tieBox[n]; if (!box) return;
        const ox = fx + an.x, oy = fy + an.y, hits = [];
        for (let dy = 14; dy <= 26; dy++) for (let dx = box[0] - 7; dx <= box[1] + 3; dx++) {
          const p = ((oy + dy) * W + ox + dx) * 4;
          if (d[p + 3] !== 255 || key(ox + dx, oy + dy) !== '255,255,255') continue;
          [[0, 1, G.collarShade[0]], [-1, 0, G.collarShade[1]], [1, 0, G.collarShade[1]]].forEach(([ex, ey, c]) => {
            const q = ((oy + dy + ey) * W + ox + dx + ex) * 4;
            if (d[q + 3] === 255 && key(ox + dx + ex, oy + dy + ey) === B) hits.push([ox + dx + ex, oy + dy + ey, c]);
          });
        }
        hits.forEach(([X, y, c]) => set(X, y, c, 254));
      });
    }

    // Tucked in: the hem hanging below the waist becomes trouser/skirt cloth; the boy also gets buttons + placket.
    if (outfit.belt) {
      const shirt = new Set([...G.shirt.keys()].filter(k => !(G.logo || []).includes(k))), mid = G.bottom[0];
      frames.forEach(({ fx, fy }) => {
        const wy = clothRows(fx, fy, lowY(fx, fy)); if (wy < 0) return;
        const btn = []; for (let y = fy; y < fy + S; y++) for (let X = fx; X < fx + S; X++) if (key(X, y) === '250,250,246') btn.push([X, y]);
        if (btn.length) {
          const bx = btn[0][0], by = Math.max(...btn.map(b => b[1]));
          for (let y = Math.min(...btn.map(b => b[1])); y < wy; y++) if (shirt.has(key(bx + 1, y))) set(bx + 1, y, [38, 108, 190]);   // placket (a shirt shade)
          for (let y = by + 3; y < wy; y += 3) if (shirt.has(key(bx, y))) set(bx, y, [250, 250, 246]);                          // a button every 3 rows
        }
        const moved = new Set(), hem = Math.min(wy + 4, fy + S);
        for (let y = wy + 1; y < hem; y++) for (let X = fx; X < fx + S; X++) if (shirt.has(key(X, y))) { set(X, y, mid); moved.add(X + ',' + y); }
        for (let y = wy + 1; y < hem; y++) for (let X = fx + 1; X < fx + S - 1; X++) {
          if (key(X, y) !== '0,0,0') continue;
          const nb = [[X - 1, y], [X + 1, y], [X, y - 1], [X, y + 1]];
          if (nb.some(([a, b]) => moved.has(a + ',' + b)) && nb.filter(([a, b]) => isBottom.has(key(a, b))).length >= 2) set(X, y, mid);
        }
      });
      // Belt: in each column the top cloth pixel on the waist line (columns where an arm hides the waist are skipped).
      frames.forEach(({ fx, fy }) => {
        const wy = clothRows(fx, fy, lowY(fx, fy)); if (wy < 0) return;
        for (let X = fx; X < fx + S; X++) for (let y = wy - 1; y < fy + S; y++) {
          if (!isBottom.has(key(X, y))) continue;
          if (y <= wy + 2) set(X, y, GOV_BELT, 254);
          break;
        }
      });
    }

    // Recolour: cloth shades between waist and hem → trouser/skirt; above the waist (below the collar) they are shirt shading;
    // everything else through the body map (skin, socks, shoes, buzz cut) + the shirt map.
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue;
      if (d[p + 3] === 254) { d[p + 3] = 255; continue; }
      const Y = Math.floor(p / 4 / W), X = (p / 4) % W, fy = Y - Y % S, fk = (X - X % S) + ',' + fy, k = d[p] + ',' + d[p + 1] + ',' + d[p + 2];
      const wy = WAIST[fk] ?? lowY(X, fy), hy = HEMY[fk] ?? fy + S;
      const torso = Y >= lowY(X, fy) - GOV_BELOW_HEAD + 16 && Y < wy;
      const t = (Y >= wy && Y <= hy ? low.get(k) : (torso && isBottom.has(k) ? G.upperShade : null))
        || (torso && G.torsoOnly && G.torsoOnly[k]) || top.get(k);
      if (t) { d[p] = t[0]; d[p + 1] = t[1]; d[p + 2] = t[2]; }
    }

    // Despeckle: on the shirt, a lone shade pixel (≥3 of its 4 neighbours plain shirt) becomes plain shirt — leftovers
    // of the old uniform's badge/pocket marks. Edge shading, collar shading, buttons and the badge are kept.
    const main = G.shirt.get(G.mainKey), plain = new Set([main.join(','), '255,255,255']);
    const shade = new Set([...G.shirt.entries()].filter(([k]) => !(G.logo || []).includes(k)).map(([, c]) => c.join(',')).filter(k => !plain.has(k)));
    shade.add(G.upperShade.join(','));
    for (let pass = 0; pass < 2; pass++) {
      const fix = [];
      frames.forEach(({ an, fx, fy }) => {
        const wy = WAIST[fx + ',' + fy] ?? fy + S;
        for (let Y = fy + an.y + 16; Y < wy; Y++) for (let X = fx + 1; X < fx + S - 1; X++) {
          if (!shade.has(key(X, Y))) continue;
          const nb = [key(X - 1, Y), key(X + 1, Y), key(X, Y - 1), key(X, Y + 1)];
          if (nb.includes('255,255,255')) continue;
          if (nb.filter(k => plain.has(k)).length >= 3) fix.push([X, Y]);
        }
      });
      fix.forEach(([X, Y]) => set(X, Y, main));
    }
    ctx.putImageData(id, 0, 0);
    return cv;
  }

  // ── Hats ────────────────────────────────────────────────────
  // One hat, cut from the atlas: img + where it sits on the head anchor (dx, dy) + per column (rx) its lowest and highest
  // pixel (ry), used to hide the hair under it. Built once.
  const _hats = {};
  function hatGeo(D, id) {
    if (_hats[id]) return _hats[id];
    const it = D.hats && D.hats.items[id];
    if (!it || !D.imgs.hats) return null;
    const img = document.createElement('canvas'); img.width = it.w; img.height = it.h;
    const g = img.getContext('2d'); g.drawImage(D.imgs.hats, it.x, it.y, it.w, it.h, 0, 0, it.w, it.h);
    const d = g.getImageData(0, 0, it.w, it.h).data, bottom = {}, top = {};
    for (let y = 0; y < it.h; y++) for (let x = 0; x < it.w; x++) if (d[(y * it.w + x) * 4 + 3] > 128) {
      const rx = x + it.dx, ry = y + it.dy; bottom[rx] = ry; if (!(rx in top)) top[rx] = ry;
    }
    return (_hats[id] = { id, img, dx: it.dx, dy: it.dy, mode: it.mode, bottom, top, tint: {} });
  }
  // Caps are drawn red: other colours swap the hue of the red pixels ('k' = black). Outline and white logo stay.
  function capImg(H, color) {
    const want = (byId(CAP_COLORS, color) || {}).hue;
    if (want == null) return H.img;
    if (H.tint[color]) return H.tint[color];
    const c = document.createElement('canvas'); c.width = H.img.width; c.height = H.img.height;
    const g = c.getContext('2d'); g.drawImage(H.img, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let k = 0; k < d.length; k += 4) {
      if (!d[k + 3]) continue;
      const r = d[k] / 255, gg = d[k + 1] / 255, b = d[k + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, ch = mx - mn;
      if (ch < .18) continue;
      let hh = mx === r ? ((gg - b) / ch) % 6 : mx === gg ? (b - r) / ch + 2 : (r - gg) / ch + 4; hh *= 60; if (hh < 0) hh += 360;
      if (hh > 40 && hh < 320) continue;
      const sat = ch / (1 - Math.abs(2 * l - 1));
      const [H2, S2, L2] = want === 'k' ? [230, .12, l * .42] : [want, sat, want === 48 ? Math.min(.62, l + .12) : l];
      const C = (1 - Math.abs(2 * L2 - 1)) * S2, X = C * (1 - Math.abs((H2 / 60) % 2 - 1)), m = L2 - C / 2;
      const [r1, g1, b1] = H2 < 60 ? [C, X, 0] : H2 < 120 ? [X, C, 0] : H2 < 180 ? [0, C, X] : H2 < 240 ? [0, X, C] : H2 < 300 ? [X, 0, C] : [C, 0, X];
      d[k] = (r1 + m) * 255; d[k + 1] = (g1 + m) * 255; d[k + 2] = (b1 + m) * 255;
    }
    g.putImageData(im, 0, 0);
    return (H.tint[color] = c);
  }
  // cover: clear the hair under the hat (each hat column down to its lowest pixel; beside the hat, down to the hat's
  // edge on that side; anything above its top), then drop hair crumbs of fewer than 6 pixels.
  function coverHair(ov, style, H) {
    const c = document.createElement('canvas'); c.width = ov.width; c.height = ov.height;
    const g = c.getContext('2d'); g.drawImage(ov, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width;
    const top = Math.min(...Object.values(H.top)), xs = Object.keys(H.bottom).map(Number), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < W; x++) {
      const rx = x + style.offset.x, ry = y + style.offset.y;
      const b = H.bottom[rx] !== undefined ? H.bottom[rx] : rx < x0 ? H.bottom[x0] : H.bottom[x1];
      if (ry <= b || ry < top) d[(y * W + x) * 4 + 3] = 0;
    }
    const seen = new Uint8Array(W * c.height);
    for (let s0 = 0; s0 < seen.length; s0++) {
      if (seen[s0] || !d[s0 * 4 + 3]) continue;
      const part = [s0], st = [s0]; seen[s0] = 1;
      while (st.length) {
        const p = st.pop(), x = p % W, y = (p - x) / W;
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + ox, Y = y + oy, q = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= c.height || seen[q] || !d[q * 4 + 3]) continue;
          seen[q] = 1; st.push(q); part.push(q);
        }
      }
      if (part.length < 6) for (const p of part) d[p * 4 + 3] = 0;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // hide: long styles let the hair down behind the back instead (teacher's sketch): a strip ~2 px past the body,
  // from under the hat's back rim to the shoulder blades, in the style's own colours. Drawn behind the body.
  const LONG_HAIR = ['f02_ponytail', 'f03_pigtails', 'f04_bun', 'f05_braid'];
  const LET_DOWN = ['#222222', '#212122', '#212322', '#212322', '#212122', '#212122', '#212322', '#212322',
    '#212122', '#112122', '#212122', '#212122', '#2121#2', '#121#22', ' #1# #2', '  #  # '];   // rx -2..4 from ry 9
  function letDownHair(ov, H) {
    const dd = ov.getContext('2d').getImageData(0, 0, ov.width, ov.height).data, seen = {};
    for (let k = 0; k < dd.length; k += 4) if (dd[k + 3] > 128) seen[dd[k] + ',' + dd[k + 1] + ',' + dd[k + 2]] = 1;
    const cols = Object.keys(seen).map(s => s.split(',').map(Number)).sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    if (!cols.length) return null;
    const pick = f => cols[Math.min(cols.length - 1, Math.round(f * (cols.length - 1)))];
    const pal = { '#': cols[0], 1: pick(.25), 2: pick(.5), 3: pick(.75) };
    const ld = document.createElement('canvas'); ld.width = 7; ld.height = LET_DOWN.length;
    const g = ld.getContext('2d');
    LET_DOWN.forEach((row, j) => [...row].forEach((ch, i) => { const q = pal[ch]; if (!q) return; g.fillStyle = 'rgb(' + q + ')'; g.fillRect(i, j, 1, 1); }));
    // Left of the hat the top is slanted (starts under the back rim, one row lower per column out); horns / plumes
    // sticking out high don't count as the rim.
    const rimX = Math.min(...Object.entries(H.bottom).filter(([, y]) => y >= 10).map(([x]) => +x)), rim = H.bottom[rimX];
    for (let i = 0; i < ld.width; i++) {
      const rx = i - 2; if (rx >= rimX) continue;
      const t = Math.max(0, rim + (rimX - rx) - 9);
      g.clearRect(i, 0, 1, t);
      if (g.getImageData(i, t, 1, 1).data[3]) { g.fillStyle = 'rgb(' + pal['#'] + ')'; g.fillRect(i, t, 1, 1); }
    }
    return ld;
  }

  // ── Glasses ─────────────────────────────────────────────────
  // Pixel art over idle frame 0 (head anchor = 0,0): column 0 = rx 2, row 0 = ry y.
  // # frame · l lens (see-through) · w glint · a arm · p patch · s strap. Placement follows the teacher's own heart:
  // top frame on the eyelid row (ry 11), near lens rx 5..11, bridge rx 11..12, far lens to the face edge, one-pixel arm.
  const FACE_ART = {
    round: { y: 11, pal: { '#': '#2a2630', l: 'rgba(190,225,255,.20)', a: '#1e1b23' }, rows: [
      '....#####..##.', '..a#lllll##ll#', '...#lllll##ll#', '...#lllll##ll#', '....#####..##.'] },
    sun: { y: 11, pal: { '#': '#15131a', l: '#2b2d3c', w: '#9aa6c8', a: '#0f0e13' }, rows: [
      '....#####..##.', '..a#wllll##ll#', '...#lwlll##ll#', '...#lllll##ll#', '....#####..##.'] },
    star: { y: 10, pal: { '#': '#e0a010', l: 'rgba(255,220,80,.30)', a: '#a1730b' }, rows: [
      '......#.......', '.....#l#....#.', '..a##lll##.#l#', '...#lllll##ll#', '....#lll#..#l#', '....#l#l#..#.#', '....##.##.....'] },
    heart: { y: 11, pal: { '#': '#c8204a', l: 'rgba(255,110,150,.40)', w: '#ffd0dc', a: '#901735' }, rows: [
      '....##l##..##.', '..a#lllll##ll#', '...#lllll##lw#', '....#lwl#..#w#', '.....#w#....#.', '......#.......'] },
    patch: { y: 6, pal: { p: '#1c1a20', w: '#4a4652', s: '#5a3a26' }, rows: [
      '............s.', '...........s..', '..........s...', '.........s....', '........s.....', '.....wppp.....',
      'sssspppppp....', '....pppppp....', '.....pppp.....'] },
  };
  Object.values(FACE_ART).forEach(F => { F.px = {}; F.rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') F.px[(i + 2) + ',' + (F.y + j)] = ch; })); });
  // The face is not rigid while running: the near eye moves left / down, the far eye stays at the face edge (sometimes
  // lower — the head tilts), the chin does not always drop with the eyes. So glasses come in three parts, per frame:
  // n = near lens + arm (rx <= 11) follow the near eye's white, f = far lens (rx >= 12) the far eye's white,
  // c = rows under the eyes (ry >= 14) the chin. Measured once on the boy sheet (every outfit shares its head).
  let _faceOff = null;
  function faceOffsets(D) {
    if (_faceOff) return _faceOff;
    const S = D.frameSize, src = D.imgs.body_boy, cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const g = cv.getContext('2d'); g.drawImage(src, 0, 0);
    const a0 = D.headAnchor.idle[0], ref = g.getImageData(0, D.animations.idle.row * S, S, S).data;
    const white = (d, k) => d[k + 3] > 128 && Math.abs(d[k] - 206) < 6 && Math.abs(d[k + 1] - 208) < 6 && Math.abs(d[k + 2] - 220) < 6;
    _faceOff = {};
    Object.entries(D.animations).forEach(([name, a]) => { _faceOff[name] = (D.headAnchor[name] || []).map((anc, i) => {
      const d = g.getImageData(i * S, a.row * S, S, S).data, at = (rx, ry) => ((anc.y + ry) * S + anc.x + rx) * 4;
      // whole-face match (eyes left out: they blink / close) — used when the eyes are closed
      let best = -1, off = [0, 0];
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        let n = 0;
        for (let ry = 8; ry <= 17; ry++) for (let rx = 3; rx <= 15; rx++) {
          if (rx >= 6 && ry >= 11 && ry <= 14) continue;
          const k = ((a0.y + ry) * S + a0.x + rx) * 4; if (ref[k + 3] < 128) continue;
          const X = anc.x + rx + dx, Y = anc.y + ry + dy; if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
          const q = (Y * S + X) * 4;
          if (d[q + 3] > 128 && Math.abs(d[q] - ref[k]) + Math.abs(d[q + 1] - ref[k + 1]) + Math.abs(d[q + 2] - ref[k + 2]) < 20) n++;
        }
        if (n > best || (n === best && Math.abs(dx) + Math.abs(dy) < Math.abs(off[0]) + Math.abs(off[1]))) { best = n; off = [dx, dy]; }
      }
      let near = null, far = null, chin = null;
      for (let ry = 11; ry <= 16; ry++) for (let rx = 6; rx <= 10; rx++) if (white(d, at(rx, ry)) && (!near || ry > near[1])) near = [rx, ry];
      for (let ry = 10; ry <= 16 && !far; ry++) for (let rx = 12; rx <= 16 && !far; rx++) if (white(d, at(rx, ry))) far = [rx, ry];
      for (let ry = 15; ry <= 21 && chin == null; ry++) { const k = at(10, ry); if (d[k + 3] > 128 && d[k] + d[k + 1] + d[k + 2] < 60) chin = ry; }
      const n = near ? [near[0] - 8, near[1] - 14] : off;
      return { n, f: far ? [far[0] - 14, far[1] - 12] : [0, n[1]], c: chin == null ? n[1] : chin - 18 };
    }); });
    return _faceOff;
  }
  // Glasses pixels for one frame → [[rx, ry, ch]] relative to that frame's head anchor.
  function placeFace(px, o) {
    const out = [];
    Object.entries(px).forEach(([k, ch]) => {
      const [x, y] = k.split(',').map(Number), far = x >= 12 && ch !== 'a', [dx, dy] = far ? o.f : o.n;
      const low = Math.min(dy, o.c), squash = dy - low;           // face shorter under the eyes → drop row(s) above ry 14
      if (y >= 14) out.push([x + dx, y + low, ch]);
      else if (y <= 13 - squash) out.push([x + dx, y + dy, ch]);
    });
    for (let gx = 11 + o.n[0] + 1; gx < 12 + o.f[0]; gx++) [12, 13].forEach(ry => {   // near lens moved left: stretch the bridge
      const a = px['11,' + ry], b = px['12,' + ry];
      if (a && b && a !== 'l' && b !== 'l') out.push([gx, ry + o.n[1], '#']);
    });
    return out;
  }

  // Tail swing per frame (px, + = towards the face). Animations not listed keep the tail still
  // apart from the one-frame lag behind the head's bob.
  const TAIL_SWAY = { run: [0, -1, -1, 0, -1, -1], cheer: [0, 0, -1, -1] };

  // Builds (and caches) one finished sheet per character: body + hair, every frame.
  const _cache = new Map();
  function buildSprite(cfgIn) {
    const cfg = sanitize(cfgIn) || defaults('boy');
    const key = keyOf(cfg);
    if (_cache.has(key)) return Promise.resolve(_cache.get(key));
    return load().then(D => lazySheet(D, byId(ALL_BODIES, cfg.body))).then(D => {
      if (_cache.has(key)) return _cache.get(key);
      const P = D.palette, S = D.frameSize;
      const hairRamp = byId(HAIR_COLORS, cfg.hairColor).ramp;
      const skinMap = rampMap(P.skin, byId(SKIN_TONES, cfg.skin).ramp, new Map());
      const bodyMap = new Map(skinMap);
      rampMap(P.socks, byId(PUBLIC_SOCKS, cfg.socks).ramp, bodyMap);
      rampMap(P.shoes, byId(SHOE_COLORS, cfg.shoes).ramp, bodyMap);
      rampMap(P.baseHair, hairRamp, bodyMap);   // the buzz cut is the body's own hair
      const outfit = byId(ALL_BODIES, cfg.body);
      const src = D.imgs['body_' + (outfit.sheet || outfit.id)];
      const sheet = outfit.gov ? paintGov(src, outfit, bodyMap, D) : recolorCanvas(src, bodyMap);
      const style = D.hair[cfg.hair];
      const H = cfg.hat !== 'none' ? hatGeo(D, cfg.hat) : null, F = FACE_ART[cfg.face], B = cfg.beard && cfg.beard !== 'none' ? hatGeo(D, 'beard_' + cfg.beard) : null;
      let hairTop = 0, letDown = null;
      if (style) {
        const hairMap = rampMap(style.hairColours, hairRamp, new Map(skinMap));
        let ov = recolorCanvas(D.imgs['hair_' + cfg.hair], hairMap), noTail = false;
        if (H) {
          const od = ov.getContext('2d').getImageData(0, 0, ov.width, ov.height).data;
          while (hairTop < ov.height && ![...Array(ov.width).keys()].some(x => od[(hairTop * ov.width + x) * 4 + 3])) hairTop++;
          if (H.mode === 'cover') ov = coverHair(ov, style, H);
          if (H.mode === 'hide') {          // the whole head is under the hat: no hair (long styles: let down behind)
            if (LONG_HAIR.includes(cfg.hair)) letDown = letDownHair(ov, H);
            const blank = document.createElement('canvas'); blank.width = ov.width; blank.height = ov.height;
            ov = blank; noTail = true;
          }
        }
        // Tail styles (ponytail, pigtails, braid): the tail is cut out and drawn with its own small
        // offset per frame — it swings back while running and lags one frame behind the head's bob.
        // The bridge (tail's top 2 rows, drawn in place) keeps it joined to the head when it moves.
        let tail = null, bridge = null;
        if (style.tail && !noTail) {
          const [x0, y0, x1, y1] = style.tail, w = x1 - x0 + 1, hgt = y1 - y0 + 1;
          const cut = (h2) => { const c = document.createElement('canvas'); c.width = ov.width; c.height = ov.height;
            c.getContext('2d').drawImage(ov, x0, y0, w, h2, x0, y0, w, h2); return c; };
          tail = cut(hgt); bridge = cut(2);
          const rest = document.createElement('canvas'); rest.width = ov.width; rest.height = ov.height;
          const rc = rest.getContext('2d'); rc.drawImage(ov, 0, 0); rc.clearRect(x0, y0, w, hgt);
          ov = rest;
        }
        const ctx = sheet.getContext('2d');
        Object.entries(D.animations).forEach(([name, a]) => {
          const ancs = D.headAnchor[name] || [];
          ancs.forEach((anc, i) => {
            const fx = i * S, fy = a.row * S;
            const hx = fx + anc.x + style.offset.x, hy = fy + anc.y + style.offset.y;
            ctx.save();
            ctx.beginPath(); ctx.rect(fx, fy, S, S); ctx.clip();
            if (tail) {
              const prev = ancs[(i - 1 + ancs.length) % ancs.length];
              const dy = Math.max(-1, Math.min(1, prev.y - anc.y));
              const dx = (TAIL_SWAY[name] || [])[i] || 0;
              if (dx || dy) ctx.drawImage(bridge, hx, hy);
              ctx.drawImage(tail, hx + dx, hy + dy);
            }
            ctx.drawImage(ov, hx, hy);
            ctx.restore();
          });
        });
      }
      // Hat and glasses, every frame. A hat that covers the head goes over the glasses (the arm runs under it,
      // the lenses show through its face opening); other hats sit above the eyes, so the glasses go on top.
      if (H || F || B) {
        const ctx = sheet.getContext('2d'), offs = F ? faceOffsets(D) : null;
        const lift = H && H.mode === 'sit' && style ? Math.max(0, -(style.offset.y + hairTop) - 1) : 0;
        const hatImg = H && (byId(HATS, H.id).cap ? capImg(H, cfg.hatColor) : H.img);
        Object.entries(D.animations).forEach(([name, a]) => (D.headAnchor[name] || []).forEach((anc, i) => {
          const fx = i * S, fy = a.row * S, ax = fx + anc.x, ay = fy + anc.y;
          const glasses = () => F && placeFace(F.px, (offs[name] || [])[i] || { n: [0, 0], f: [0, 0], c: 0 }).forEach(([x, y, ch]) => {
            const c = F.pal[ch]; if (!c) return; ctx.fillStyle = c; ctx.fillRect(ax + x, ay + y, 1, 1);
          });
          ctx.save();
          ctx.beginPath(); ctx.rect(fx, fy, S, S); ctx.clip();
          if (B) ctx.drawImage(B.img, ax + B.dx, ay + B.dy);
          if (H && H.mode === 'hide') glasses();
          if (H) {
            if (letDown) { ctx.globalCompositeOperation = 'destination-over'; ctx.drawImage(letDown, ax - 2, ay + 9); ctx.globalCompositeOperation = 'source-over'; }
            ctx.drawImage(hatImg, ax + H.dx, ay + H.dy - lift);
          }
          if (!H || H.mode !== 'hide') glasses();
          ctx.restore();
        }));
      }
      const sprite = { cfg, sheet, size: S, anims: D.animations };
      _cache.set(key, sprite);
      if (_cache.size > 60) _cache.delete(_cache.keys().next().value);
      return sprite;
    });
  }

  // Grey copy of a finished sprite (eliminated players). Cached per sprite.
  const _gray = new WeakMap();
  function grayOf(sprite) {
    if (_gray.has(sprite)) return _gray.get(sprite);
    const src = sprite.sheet, cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data;
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue;
      const g = Math.min(255, Math.round(lum([d[p], d[p + 1], d[p + 2]]) * 0.8 + 30));
      d[p] = d[p + 1] = d[p + 2] = g;
    }
    ctx.putImageData(id, 0, 0);
    const g = Object.assign({}, sprite, { sheet: cv });
    _gray.set(sprite, g);
    return g;
  }

  // Animation steps: `seq` (column order, e.g. ping-pong) and `durations` (ms per step)
  // are optional in char.json; without them every column plays once at frameMs.
  function stepCol(a, k) {
    const seq = a.seq && a.seq.length ? a.seq : null, n = seq ? seq.length : a.frames;
    const i = ((k % n) + n) % n;
    return seq ? seq[i] : i;
  }
  function stepMs(a, k) {
    const d = a.durations, n = a.seq && a.seq.length ? a.seq.length : a.frames;
    return (d && d.length ? d[((k % n) + n) % n % d.length] : a.frameMs) || 200;
  }

  // Draws one animation step. crop = part of the 64×64 frame to show.
  function drawFrame(ctx, sprite, anim, frame, dx, dy, scale, crop) {
    const a = sprite.anims[anim] || sprite.anims.idle, S = sprite.size;
    const c = crop || { x: 0, y: 0, w: S, h: S };
    const f = stepCol(a, frame);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.sheet, f * S + c.x, a.row * S + c.y, c.w, c.h, dx, dy, c.w * scale, c.h * scale);
  }

  // ── React: animated character on a canvas ───────────────────
  // Light mode (src/ui/lite.js): the race lane and result stage draw about 20 frames a second instead of every frame.
  // Light mode draws from a 50 ms timer, not requestAnimationFrame: a browser may slow its frame clock right down
  // for a page that skips frames. drawLoop(fn) calls fn(now) each frame; returns the stop function (for useEffect).
  let LITE = false;
  function setLite(on) { LITE = !!on; }
  function drawLoop(fn) {
    let raf = 0, wait = 0, alive = true;
    const run = now => { if (!alive) return; fn(now); next(); };
    const next = () => {
      if (LITE) wait = setTimeout(() => run(performance.now()), 50);
      else raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(wait); };
  }

  // ── Pets ────────────────────────────────────────────────────
  // petSheet(): the picture (null until loaded; starts loading on the first call).
  // drawPet(ctx, id, pose, t, cx, footY, scale, fx): pose 'run' | 'idle' | 'cheer' | 'sad' | 'shadow' (black, the
  //   collection book's "not yet"); t = ms clock (a frame steps every 90 ms running, 160 ms standing);
  //   fx = { kind: 'happy' | 'oops', age (ms since) } — a quick hop for a good streak, a jolt for a mistake (code, no art).
  const PET_SIZE = 48, PET_FOOT = 44, PET_RUN = 8, PET_IDLE = 7;
  const PET_LOOK = 0.75;   // a pet standing beside a still character (shop, home, results) = 3/4 of the character's scale; on the lanes 1:1
  let _petImg = null, _petTried = false;
  function petSheet() {
    if (!_petTried) { _petTried = true; loadImg('assets/pet/pets.png?v=' + VER).then(i => { _petImg = i; }).catch(() => { _petTried = false; }); }
    return _petImg;
  }
  const petOf = id => id && id !== 'none' ? byId(PETS, id) : null;
  const _shadow = new Map();               // pet id → black copy (collection book)
  function petShadow(p, img) {
    let c = _shadow.get(p.id); if (c) return c;
    c = document.createElement('canvas'); c.width = PET_SIZE * (PET_RUN + PET_IDLE); c.height = PET_SIZE;
    const g = c.getContext('2d');
    g.drawImage(img, 0, p.row * PET_SIZE, c.width, PET_SIZE, 0, 0, c.width, PET_SIZE);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2A1E16'; g.fillRect(0, 0, c.width, c.height);
    _shadow.set(p.id, c); return c;
  }
  function drawPet(ctx, id, pose, t, cx, footY, scale = 1, fx) {
    const p = petOf(id), img = petSheet(); if (!p || !img) return false;
    let f, dy = 0, dx = 0, sy = 1, src = img, row = p.row;
    if (pose === 'run') f = Math.floor(t / 90) % PET_RUN;
    else if (pose === 'sad') { f = PET_RUN; sy = 0.92; }
    else f = PET_RUN + Math.floor(t / 160) % PET_IDLE;
    if (pose === 'cheer') dy = -Math.round(Math.max(0, Math.sin(t / 700 * Math.PI * 2)) * 7);
    if (fx && fx.age >= 0) {
      if (fx.kind === 'happy' && fx.age < 450) dy = Math.min(dy, -Math.round(Math.sin(fx.age / 450 * Math.PI) * 9));
      if (fx.kind === 'oops' && fx.age < 360) { dx = Math.round(Math.sin(fx.age / 30) * 2); dy = Math.min(dy, -Math.round((1 - fx.age / 360) * 3)); }
    }
    if (pose === 'shadow') { src = petShadow(p, img); row = 0; f = PET_RUN; }
    const w = PET_SIZE * scale, hgt = PET_SIZE * scale * sy;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (pose === 'sad') ctx.filter = 'brightness(0.82) saturate(0.7)';
    ctx.drawImage(src, f * PET_SIZE, row * PET_SIZE, PET_SIZE, PET_SIZE,
      Math.round(cx - w / 2 + dx * scale), Math.round(footY - PET_FOOT * scale * sy + dy * scale), w, hgt);
    ctx.restore();
    return true;
  }
  // ── Pet spots: where the character and the pet stand on each screen ──
  // Offsets in art pixels (× that screen's character scale), ps = pet size multiplier.
  // cx/cy move the character (still screens only), px/py move the pet. Tuned with ?petedit=1 (src/ui/PetEditor.jsx).
  const PET_SPOT_DEF = {
    shop:   { cx: 16, cy: 0, px: -30, py: 0, ps: 1 },   // tuned 14 Dec (?petedit=1): pet on the left
    bought: { cx: 0, cy: 0, px: 0, py: 0, ps: 1 },
    home:   { cx: 18, cy: 0, px: -35, py: -1, ps: 1 },
    result: { cx: 18, cy: 2, px: -31, py: 0, ps: 1 },   // tuned 14 Dec: pet left of the character on the podium
    lane:   { px: -3, py: 0, ps: 1 },
    boss:   { px: 0, py: 0, ps: 1 },
  };
  const PET_SPOT_NAMES = { shop: 'ร้านค้า (ช่องลองใส่)', bought: 'กล่อง "ได้ของใหม่แล้ว"', home: 'หน้าแรก', result: 'หน้าผล', lane: 'ลู่วิ่ง', boss: 'ฉากบอส' };
  const PET_EDIT = typeof location !== 'undefined' && /[?&]petedit=1\b/.test(location.search);
  const PET_SPOT_LS = 'petSpots_v1';
  let spotOv = {};
  if (PET_EDIT) { try { spotOv = JSON.parse(localStorage.getItem(PET_SPOT_LS) || '{}') || {}; } catch (e) { spotOv = {}; } }
  function petSpot(k) { return Object.assign({ cx: 0, cy: 0, px: 0, py: 0, ps: 1 }, PET_SPOT_DEF[k], spotOv[k]); }
  function setPetSpot(k, v) {
    if (v) spotOv[k] = v; else delete spotOv[k];
    try { localStorage.setItem(PET_SPOT_LS, JSON.stringify(spotOv)); } catch (e) {}
    window.dispatchEvent(new Event('petspot'));
  }
  const spotsOn = new Map();               // spot → how many mounted components use it (the editor lists these)
  function petSpotsOn() { return [...spotsOn.keys()]; }
  function usePetSpot(k) {
    const [, bump] = useState(0);
    useEffect(() => {
      if (!k) return;
      spotsOn.set(k, (spotsOn.get(k) || 0) + 1); window.dispatchEvent(new Event('petspots'));
      const on = () => bump(x => x + 1);
      window.addEventListener('petspot', on);
      return () => {
        window.removeEventListener('petspot', on);
        const n = (spotsOn.get(k) || 1) - 1; if (n > 0) spotsOn.set(k, n); else spotsOn.delete(k);
        window.dispatchEvent(new Event('petspots'));
      };
    }, [k]);
    return k ? petSpot(k) : null;
  }

  // A pet on its own canvas (lesson map, shop, boss chase). fx = { kind, at: performance.now() } replays when `at` changes.
  // crop = part of the 48×48 cell to show (default: all of it + 10 px of sky so a hop is not cut off);
  // PET_THUMB = just the animal (shop cards).
  const PET_CROP = { x: 0, y: -10, w: 48, h: 58 }, PET_THUMB = { x: 7, y: 6, w: 34, h: 40 };
  function PetCanvas(props) {
    const { id, scale = 2, crop = PET_CROP, style } = props;
    const cvRef = useRef(null), optRef = useRef(props); optRef.current = props;
    useEffect(() => drawLoop(now => {
      const cv = cvRef.current; if (!cv) return;
      const o = optRef.current, g = cv.getContext('2d'), c = o.crop || PET_CROP, s = o.scale || 2;
      g.clearRect(0, 0, cv.width, cv.height);
      drawPet(g, o.id, o.pose || 'idle', o.still ? 0 : now, (PET_SIZE / 2 - c.x) * s, (PET_FOOT - c.y) * s, s,
        o.fx && o.fx.at ? { kind: o.fx.kind, age: now - o.fx.at } : null);
    }), []);
    if (!petOf(id)) return null;
    return h('canvas', { ref: cvRef, width: Math.round(crop.w * scale), height: Math.round(crop.h * scale), 'aria-hidden': true,
      style: { imageRendering: 'pixelated', display: 'block', ...style } });
  }

  // Animation runs in requestAnimationFrame, outside React state, so it never
  // re-renders the page. `speed` multiplies the animation rate (e.g. typing speed).
  const FULL = { x: 6, y: 0, w: 52, h: 62 };
  const HEAD = { x: 14, y: 0, w: 34, h: 30 };
  function CharCanvas(props) {
    const { config, anim = 'idle', scale = 3, crop = FULL, speed = 1, still = false, style } = props;
    const cvRef = useRef(null), spriteRef = useRef(null), optRef = useRef({});
    const [err, setErr] = useState('');
    optRef.current = { anim, speed, still, crop, scale };
    const cfgKey = config ? keyOf(sanitize(config) || defaults('boy')) : 'none';

    useEffect(() => {
      let alive = true;
      setErr('');
      buildSprite(config || defaults('boy'))
        .then(s => { if (alive) { spriteRef.current = s; drawNow(0); } })
        .catch(e => { if (alive) setErr(e.message || 'โหลดไม่ได้'); });
      return () => { alive = false; };
    }, [cfgKey]);

    function drawNow(frame) {
      const cv = cvRef.current, s = spriteRef.current;
      if (!cv || !s) return;
      const o = optRef.current, ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      drawFrame(ctx, s, o.anim, frame, 0, 0, o.scale, o.crop);
    }

    useEffect(() => {
      if (still) { drawNow(0); return; }
      let raf = 0, last = performance.now(), acc = 0, frame = 0, shown = -1;
      const tick = now => {
        const s = spriteRef.current, o = optRef.current;
        if (s) {
          const a = s.anims[o.anim] || s.anims.idle;
          acc += (now - last) * Math.max(0, o.speed);
          let step;
          while (acc >= (step = stepMs(a, frame))) { acc -= step; frame++; }
          if (frame !== shown) { drawNow(frame); shown = frame; }
        }
        last = now;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [still, anim]);

    useEffect(() => { drawNow(0); }, [anim, scale, crop.x, crop.y, crop.w, crop.h]);

    if (err) return h('div', { style: { fontSize: 11, color: '#DC2626', fontFamily: TF, ...style } }, '⚠️ ' + err);
    return h('canvas', { ref: cvRef, width: crop.w * scale, height: crop.h * scale,
      style: { imageRendering: 'pixelated', display: 'block', ...style } });
  }

  // Small round head for badges and lists.
  function Avatar({ config, size = 42, animate = true }) {
    return h('div', { style: { width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
        background: 'linear-gradient(135deg,#BFDBFE,#DDD6FE)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' } },
      config
        ? h(CharCanvas, { config, crop: HEAD, scale: 2, still: !animate, style: { width: size * 1.05, height: 'auto' } })
        : h('span', { style: { fontSize: size * 0.48, lineHeight: size + 'px', width: '100%', textAlign: 'center' } }, '👤'));
  }

  // ── Phase 2: race track (1v1 / Battle Royale) ───────────────
  // One canvas, drawn with requestAnimationFrame. New props are read from a ref
  // on the next frame, so the race never adds React re-renders.
  //
  // runners: [{ id, label, cfg, pct (0..1), kpm, me, finished, out, color }]
  //   Both modes use one shared lane: rivals stand a few pixels behind, me in front.
  //   mode '1v1'    → rival drawn solid, both get a name tag
  //   mode 'royale' → rivals faint, storm wall from the left (zonePct)
  //   r.alpha overrides the opacity, r.tag shows a name tag in royale mode,
  //   r.track = { timings, start, total } makes a ghost replay its own position
  // hitAt: Date.now() of the last life lost → short red flash (royale)
  // info: small text in the top-right corner (e.g. "43 / 199 ตัว")
  // world: scrolling scenery (src/data/lanes.js) — the lane becomes `travel` px longer than the
  //   screen, the camera follows "me", layers slide at their own speed, there is no finish flag
  //   and a finished runner keeps running out of the right edge. Without it: the still lane.
  //   world.still (travel 0): only the scenery — the whole race stays in view, flag and all.
  const PAD_L = 30, PAD_R = 46, TRACK_H = 100, IDLE_AFTER = 1500, BEHIND = 7;
  const CAM_AT = 0.35, CAM_EASE = 260, EXIT_SPEED = 0.2;   // camera: runner's spot on screen, glide ms; run-out px/ms
  const _art = new Map();
  function artImg(url) { let im = _art.get(url); if (!im) { im = new Image(); im.src = url; _art.set(url, im); } return im; }

  function RaceTrack(props) {
    const { mode = '1v1', runners = [], style } = props;
    const isDuel = mode !== 'royale';
    usePetSpot(runners.some(r => r.pet) ? 'lane' : null);   // registers the spot for ?petedit=1 (values read per frame)
    const height = props.height || TRACK_H;    // shorter lane on short screens (App passes 84)
    const world = props.world || null;
    const layerRefs = useRef([]);            // world layers, moved straight from the frame loop
    const wrapRef = useRef(null), cvRef = useRef(null);
    const optRef = useRef(props); optRef.current = props;
    const spritesRef = useRef(new Map());    // runner id → finished sprite
    const stateRef = useRef(new Map());      // runner id → position / animation state
    const [width, setWidth] = useState(0);
    const keys = runners.map(r => r.id + '=' + keyOf(sanitize(r.cfg) || defaults('boy'))).join(',');
    // "กำลังโหลด…" over the lane until the runners and the scenery are in (≤ 5 s); once ready it stays ready.
    // noWait (races, the teacher's race view): never — the race clock runs for everyone, the lane just fills in.
    const [ready, setReady] = useState(!!props.noWait);
    const readyRef = useRef(!!props.noWait);

    // Build sprites only when someone's look changes.
    useEffect(() => {
      let alive = true;
      const jobs = [];
      optRef.current.runners.forEach(r => {
        if (r.art) return;                     // picture-strip runner (event opponent): no character sprite
        jobs.push(buildSprite(r.cfg).then(s => { if (alive) spritesRef.current.set(r.id, s); }).catch(() => {}));
      });
      if (!readyRef.current) {
        const w = optRef.current.world;
        (w && w.layers || []).forEach(l => jobs.push(loadImg(l.src).catch(() => {})));
        Promise.race([Promise.all(jobs), new Promise(ok => setTimeout(ok, 5000))])
          .then(() => { if (alive) { readyRef.current = true; setReady(true); } });
      }
      return () => { alive = false; };
    }, [keys]);

    // Follow the container width.
    useEffect(() => {
      const el = wrapRef.current; if (!el) return;
      const upd = () => setWidth(Math.max(220, Math.floor(el.clientWidth)));
      upd();
      if (typeof ResizeObserver === 'undefined') {
        window.addEventListener('resize', upd);
        return () => window.removeEventListener('resize', upd);
      }
      const ro = new ResizeObserver(upd); ro.observe(el);
      return () => ro.disconnect();
    }, []);

    useEffect(() => {
      if (!width) return;
      const cv = cvRef.current, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
      const ctx = cv.getContext('2d');
      let cam = 0;                             // how far the camera has moved along the lane (px)
      const laneW = () => width + (optRef.current.world ? optRef.current.world.travel || 0 : 0);
      const xOf = pct => PAD_L + Math.max(0, Math.min(1, pct)) * (laneW() - PAD_L - PAD_R) - cam;

      // Camera glides after "me" (using last frame's position), then every layer is slid into place.
      function follow(o, dt) {
        const w = o.world; if (!w) { cam = 0; return; }
        const me = (o.runners || []).find(r => r.me), st = me && stateRef.current.get(me.id);
        const at = PAD_L + (st ? st.x : 0) * (laneW() - PAD_L - PAD_R);
        const want = Math.max(0, Math.min(laneW() - width, at - width * CAM_AT));
        cam += (want - cam) * (1 - Math.exp(-dt / CAM_EASE));
        (w.layers || []).forEach((l, i) => {
          const el = layerRefs.current[i]; if (!el) return;
          const off = cam * l.speed;
          el.style.transform = 'translate3d(' + (l.x == null ? -(off % l.w) : l.x - off).toFixed(2) + 'px,0,0)' + (l.flip ? ' scaleX(-1)' : '');
        });
      }
      const font = (w, px) => w + ' ' + px + "px 'Noto Sans Thai Looped','Sarabun','Noto Sans Thai',sans-serif";
      const feetY = height - 9;

      // Ghost runner: position replayed from recorded keystroke gaps, computed here
      // every frame so the page itself never re-renders for it.
      function ghostPct(g) {
        if (!g.start || !g.total) return 0;
        const elapsed = Date.now() - g.start;
        // steady = constant speed (event opponent): glide every frame so it never stops to stand between letters
        if (g.steady) return Math.max(0, Math.min(1, elapsed / (g.ms * g.total)));
        let cum = 0, n = 0;
        for (const t of g.timings) { cum += t; if (cum <= elapsed) n++; else break; }
        return Math.min(1, n / g.total);
      }

      function step(r, now, dt) {
        let st = stateRef.current.get(r.id);
        const target = Math.max(0, Math.min(1, r.track ? ghostPct(r.track) : (Number(r.pct) || 0)));
        if (!st) { st = { x: target, tgt: target, moveAt: 0, frame: 0, acc: 0, anim: 'idle' }; stateRef.current.set(r.id, st); }
        if (target > st.tgt + 1e-6) st.moveAt = now;
        st.tgt = target;
        // Others arrive in ~350 ms Firebase steps, so they glide more slowly.
        st.x += (target - st.x) * (1 - Math.exp(-dt / (r.me ? 70 : 240)));
        const w = optRef.current.world;
        let exiting = !!w && !w.still && r.finished && !r.out && st.x > 0.985;
        // art.inOut (event opponent): out of sight until the race starts, then runs in from the left;
        // at the finish it keeps running out of the scene
        let entering = false;
        if (r.art && r.art.inOut) {
          const go = !!(r.track && r.track.start);
          st.inOff = go ? Math.min(0, (st.inOff == null ? 0 : st.inOff) + dt * EXIT_SPEED) : -(r.art.w + 40);
          st.hide = !go; entering = go && st.inOff < 0;
          if (target >= 1) exiting = true;
        }
        st.exit = exiting ? (st.exit || 0) + dt * EXIT_SPEED : 0;
        const moving = exiting || entering || (!r.out && !r.finished && now - st.moveAt < IDLE_AFTER);
        const anim = moving ? 'run' : 'idle';
        if (anim !== st.anim) { st.anim = anim; st.frame = 0; st.acc = 0; }
        if (!r.out) {
          const sp = spritesRef.current.get(r.id);
          const an = sp && sp.anims[anim];
          const speed = moving ? Math.max(0.6, Math.min(2.2, (Number(r.kpm) || 0) / 120)) : 1;
          st.acc += dt * speed;
          let fm;
          while (st.acc >= (fm = an ? stepMs(an, st.frame) : 200)) { st.acc -= fm; st.frame++; }
        }
        return st;
      }

      function drawRunner(r, st, fy, alpha, dx = 0) {
        if (r.art) {                           // { url, w, h, n, ms, ax? }: frame 0 = standing, 1..n = the run cycle; ax = the x in the art that stands on the runner's spot (default the middle)
          const im = artImg(r.art.url); if (!im.complete || !im.naturalWidth || st.hide) return;
          const a = r.art, f = st.anim === 'run' ? 1 + Math.floor(performance.now() / a.ms) % a.n : 0;
          const x = Math.round(xOf(st.x) + dx + (st.exit || 0) + (st.inOff || 0));
          ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false;
          ctx.drawImage(im, f * a.w, 0, a.w, a.h, x - Math.round(a.ax ?? a.w / 2), fy - a.h + 2, a.w, a.h);
          ctx.restore(); return;
        }
        const s0 = spritesRef.current.get(r.id); if (!s0) return;
        const s = r.out ? grayOf(s0) : s0;
        const x = Math.round(xOf(st.x) + dx + (st.exit || 0));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(15,23,42,.16)';
        ctx.beginPath(); ctx.ellipse(x, fy - 1, 14, 3, 0, 0, Math.PI * 2); ctx.fill();
        drawFrame(ctx, s, st.anim, r.out ? 0 : st.frame, x - FULL.w / 2, fy - FULL.h, 1, FULL);
        ctx.restore();
        if (r.pet && !r.out) {                // r.pet: a step behind, drawn in front of the character; optRef petFx = { kind, at } (a hop / a jolt)
          const fx = r.me && optRef.current.petFx, now = performance.now();
          ctx.save(); ctx.globalAlpha = alpha;
          const sp = petSpot('lane');
          drawPet(ctx, r.pet, st.anim === 'run' ? 'run' : 'idle', now, Math.max(16, x - 30) + sp.px, fy + sp.py, sp.ps,
            fx && fx.at ? { kind: fx.kind, age: now - fx.at } : null);
          ctx.restore();
        }
      }

      // Name tag: small pill just above the head (never over the sprite).
      // anchor: 'center' (x = middle), 'right' (x = right edge), 'left' (x = left edge)
      function tagWidth(text) { ctx.font = font(800, 10); return Math.ceil(ctx.measureText(text).width) + 10; }
      function drawTag(text, color, x, y, anchor = 'center') {
        ctx.font = font(800, 10);
        const w = tagWidth(text);
        const want = anchor === 'right' ? x - w : anchor === 'left' ? x : x - w / 2;
        const left = Math.max(2, Math.min(width - PAD_R - w, want));
        ctx.fillStyle = 'rgba(255,255,255,.88)';
        ctx.fillRect(left, y - 11, w, 14);
        ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(text, left + 5, y);
      }

      function drawFlag() {
        const fx = Math.round(xOf(1)) + 18, sq = 4, top = 22, bottom = feetY + 6;
        for (let y = top, row = 0; y < bottom; y += sq, row++) {
          for (let c = 0; c < 2; c++) {
            ctx.fillStyle = (row + c) % 2 ? '#0F172A' : '#FFFFFF';
            ctx.fillRect(fx + c * sq, y, sq, Math.min(sq, bottom - y));
          }
        }
        ctx.font = font(400, 14); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('🏁', fx + sq, top - 3);
      }

      function paint(now, dt, o) {
        const rs = o.runners || [];
        follow(o, dt);
        if (o.scene) ctx.clearRect(0, 0, width, height);     // pixel scene is the wrapper's CSS background
        else {
          ctx.fillStyle = '#F4F8FC'; ctx.fillRect(0, 0, width, height);
          ctx.fillStyle = '#DDE7F0'; ctx.fillRect(0, feetY - 3, width, 9);
        }
        ctx.fillStyle = o.scene ? '#3B2416' : '#94A3B8'; ctx.fillRect(xOf(0) - 2, feetY - 12, 2, 18);
        if (!o.world || o.world.still) drawFlag();
        // Storm wall (Battle Royale): everything left of the safe-zone edge
        const zonePct = Number(o.zonePct) || 0;
        if (!isDuel && zonePct > 0) {
          const zx = xOf(zonePct);
          const g = ctx.createLinearGradient(0, 0, zx, 0);
          g.addColorStop(0, 'rgba(76,29,149,.62)');
          g.addColorStop(1, 'rgba(124,58,237,.30)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, zx, height);
          // Storm rain: slanted streaks drifting right, drawn from time only (no state)
          ctx.save();
          ctx.beginPath(); ctx.rect(0, 0, zx, height); ctx.clip();
          ctx.strokeStyle = 'rgba(237,233,254,.45)'; ctx.lineWidth = 1.2;
          const n = Math.max(4, Math.round(zx / 9));
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const sp = 0.09 + (i % 3) * 0.035;
            const px = ((i * 47.3 + now * sp * 0.6) % (zx + 20)) - 10;
            const py = ((i * 31.7 + now * sp) % (height + 20)) - 10;
            ctx.moveTo(px, py); ctx.lineTo(px + 4, py + 9);
          }
          ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = '#7C3AED'; ctx.lineWidth = 2.5; ctx.beginPath();
          for (let y = 0; y <= height; y += 4) {
            const wx = zx + Math.sin(y / 7 + now / 140) * 3;
            y ? ctx.lineTo(wx, y) : ctx.moveTo(wx, y);
          }
          ctx.stroke();
          if (Math.floor(now / 900) % 3 === 0) {
            ctx.font = font(400, 14); ctx.textAlign = 'center';
            ctx.fillText('⚡', Math.max(10, zx - 14), 22 + (Math.floor(now / 900) % 2) * 30);
          }
        }
        if (o.info) {
          ctx.font = font(700, 10); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = '#64748B';
          ctx.fillText(o.info, width - PAD_R - 6, 13);
        }
        const me = rs.find(r => r.me), others = rs.filter(r => !r.me);
        const tags = [];
        others.forEach(r => {
          const st = step(r, now, dt);
          const alpha = r.alpha != null ? r.alpha : isDuel ? (r.out ? .5 : 1) : (r.out ? .35 : .45);
          drawRunner(r, st, feetY - BEHIND, alpha);
          if (isDuel || r.tag) tags.push([r.label || '', r.color || '#E79035', xOf(st.x), feetY - BEHIND - FULL.h - 4]);
        });
        if (me) {
          const st = step(me, now, dt);
          const danger = !isDuel && zonePct > 0 && !me.out && !me.finished && st.x < zonePct;
          const dx = danger ? Math.round(Math.sin(now / 35) * 1.5) : 0;
          if (danger) {                       // red pulse under the feet
            const a = .22 + .18 * Math.sin(now / 120);
            ctx.fillStyle = 'rgba(239,68,68,' + a.toFixed(3) + ')';
            ctx.beginPath(); ctx.ellipse(xOf(st.x), feetY - 1, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawRunner(me, st, feetY, 1, dx);
          if (danger && Math.floor(now / 260) % 2 === 0) {   // flickering bolt beside the head
            ctx.font = font(400, 13); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillText('⚡', xOf(st.x) + FULL.w / 2 - 4, feetY - FULL.h + 16);
          }
          if (!(st.exit > 30)) tags.push([(me.label || 'คุณ') + (danger ? ' ⚠️' : ' ▼'),
            me.out ? '#64748B' : danger ? '#DC2626' : (me.color || '#1D4ED8'), xOf(st.x), feetY - FULL.h - 4]);
        }
        // Tags last so they sit on top. If two tags would overlap, place them side by
        // side meeting at the midpoint between the runners (back one left, front one right).
        const near = tags.length === 2 &&
          Math.abs(tags[0][2] - tags[1][2]) < (tagWidth(tags[0][0]) + tagWidth(tags[1][0])) / 2 + 4;
        if (near) {
          const [a, b] = tags[0][2] <= tags[1][2] ? [tags[0], tags[1]] : [tags[1], tags[0]];
          const mid = (a[2] + b[2]) / 2;
          drawTag(a[0], a[1], mid - 2, a[3], 'right');
          drawTag(b[0], b[1], mid + 2, b[3], 'left');
        } else tags.forEach(t => drawTag(t[0], t[1], t[2], t[3]));
        // Life lost: quick red flash over the whole lane
        const hitAge = o.hitAt ? Date.now() - o.hitAt : 1e9;
        if (hitAge < 450) {
          ctx.fillStyle = 'rgba(220,38,38,' + (0.32 * (1 - hitAge / 450)).toFixed(3) + ')';
          ctx.fillRect(0, 0, width, height);
        }
      }

      let last = performance.now();
      return drawLoop(now => {
        const dt = Math.min(100, now - last); last = now;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = false;
        paint(now, dt, optRef.current);
      });
    }, [width, height, isDuel, !!world]);

    const canvas = h('canvas', { ref: cvRef, style: { width: (width || 0) + 'px', height: height + 'px', display: 'block', imageRendering: 'pixelated', position: 'relative' } });
    const cover = !ready && loadingChip();
    if (!world) return h('div', { ref: wrapRef, className: props.scene ? 'px-lane' : undefined, style: Object.assign({ width: '100%', overflow: 'hidden', position: 'relative' }, style) }, canvas, cover);
    // Scrolling world: one element per layer behind the canvas; follow() only changes their transform.
    return h('div', { ref: wrapRef, style: Object.assign({ width: '100%', overflow: 'hidden', position: 'relative', background: world.sky || '#8ED4E4' }, style) },
      (world.layers || []).map((l, i) => h('div', { key: i, ref: el => { layerRefs.current[i] = el; }, 'aria-hidden': true, style: {
        position: 'absolute', left: 0, bottom: l.y || 0, width: l.x == null ? (width || 0) + l.w * 2 : l.w, height: l.h,
        backgroundImage: 'url(' + l.src + ')', backgroundRepeat: l.x == null ? 'repeat-x' : 'no-repeat', backgroundSize: l.w + 'px ' + l.h + 'px',
        transform: 'translate3d(' + (l.x || 0) + 'px,0,0)' + (l.flip ? ' scaleX(-1)' : ''), willChange: 'transform', pointerEvents: 'none' } })),
      canvas, cover);
  }

  // "กำลังโหลด…" + the keys ฟ ห ก ด pressed in turn — the same markup as src/ui/Loading.jsx (CSS .ld in assets/ui/pixel.css)
  function loadingChip() {             // over the whole page, dimmed (CSS .ld-cover)
    return h('div', { className: 'ld-cover' },
      h('div', { className: 'ld', role: 'status', 'aria-live': 'polite' }, h('span', null, 'กำลังโหลด…'),
        h('span', { className: 'ld-keys', 'aria-hidden': true }, ['ฟ', 'ห', 'ก', 'ด'].map(k => h('i', { key: k }, k)))));
  }

  // ── Phase 3: result stage (win / lose / draw) ───────────────
  // actors: [{ id, cfg, label, pose: 'cheer'|'sad'|'idle', level: 0..2 (podium height),
  //            me, note, color }]
  // confetti: true → pixel confetti burst (restarts when it turns true again)
  // Falls back to 'idle' when char.json has no cheer/sad rows.
  const STAGE_SCALE = 2, PET_ROOM = 44, BLOCK_W = 104, BLOCK_H = [14, 26, 40], STAGE_GAP = 22;
  const CONFETTI_COLORS = ['#F59E0B', '#EF4444', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#FDE047'];
  function ResultStage(props) {
    const { actors = [], style } = props;
    usePetSpot(actors.some(a => a.pet) ? 'result' : null);
    const height = (props.compact ? 52 : 76) + FULL.h * STAGE_SCALE + 40;   // compact: less sky above (short screens)
    const wrapRef = useRef(null), cvRef = useRef(null);
    const optRef = useRef(props); optRef.current = props;
    const spritesRef = useRef(new Map()), stateRef = useRef(new Map());
    const confRef = useRef({ on: false, start: 0, bits: [] });
    const [width, setWidth] = useState(0);
    const keys = actors.map(a => a.id + '=' + keyOf(sanitize(a.cfg) || defaults('boy'))).join(',');

    useEffect(() => {
      let alive = true;
      optRef.current.actors.forEach(a => {
        buildSprite(a.cfg).then(s => { if (alive) spritesRef.current.set(a.id, s); }).catch(() => {});
      });
      return () => { alive = false; };
    }, [keys]);

    useEffect(() => {
      const el = wrapRef.current; if (!el) return;
      const upd = () => setWidth(Math.max(240, Math.floor(el.clientWidth)));
      upd();
      if (typeof ResizeObserver === 'undefined') {
        window.addEventListener('resize', upd);
        return () => window.removeEventListener('resize', upd);
      }
      const ro = new ResizeObserver(upd); ro.observe(el);
      return () => ro.disconnect();
    }, []);

    useEffect(() => {
      if (!width) return;
      const cv = cvRef.current, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
      const ctx = cv.getContext('2d');
      const font = (w, px) => w + ' ' + px + "px 'Noto Sans Thai Looped','Sarabun','Noto Sans Thai',sans-serif";
      const groundY = height - 6;

      function spawnConfetti(now) {
        const bits = [];
        for (let i = 0; i < 90; i++) bits.push({
          x: Math.random() * width, y: -10 - Math.random() * height * 0.8,
          vy: 40 + Math.random() * 70, sway: 10 + Math.random() * 18, ph: Math.random() * 6.3,
          s: 3 + Math.floor(Math.random() * 2), c: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        });
        confRef.current = { on: true, start: now, bits };
      }

      function paint(now, dt) {
        const o = optRef.current, list = o.actors || [];
        ctx.clearRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = false;
        // confetti behind the characters
        if (o.confetti && !confRef.current.on) spawnConfetti(now);
        if (!o.confetti) confRef.current.on = false;
        const cf = confRef.current;
        if (cf.on) {
          const t = (now - cf.start) / 1000, fade = Math.max(0, Math.min(1, (4.5 - t) / 1.2));
          if (fade > 0) {
            ctx.save(); ctx.globalAlpha = fade;
            cf.bits.forEach(b => {
              b.y += b.vy * dt / 1000;
              const x = b.x + Math.sin(t * 3 + b.ph) * b.sway;
              ctx.fillStyle = b.c; ctx.fillRect(Math.round(x), Math.round(b.y), b.s, b.s);
            });
            ctx.restore();
          }
        }
        // a.pet: the block grows by PET_ROOM on its outer side (right of the last, else left) and the pet stands on it
        const n = list.length, bw = a => BLOCK_W + (a.pet ? PET_ROOM : 0);
        const span = list.reduce((t, a) => t + bw(a), 0) + (n - 1) * STAGE_GAP;
        let left0 = Math.round((width - span) / 2);
        list.forEach((a, i) => {
          const left = left0, w = bw(a), petRight = i === n - 1; left0 += w + STAGE_GAP;
          const sp = a.pet ? petSpot('result') : null, S = STAGE_SCALE;
          const cx = left + (a.pet && !petRight ? PET_ROOM : 0) + BLOCK_W / 2, ccx = cx + (sp ? sp.cx * S : 0), ccy = sp ? sp.cy * S : 0;
          const bh = BLOCK_H[Math.max(0, Math.min(2, a.level | 0))];
          const top = groundY - bh;
          // podium block
          ctx.fillStyle = a.color || (a.level >= 2 ? '#F59E0B' : '#94A3B8');
          ctx.fillRect(left, top, w, bh);
          ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(left, top, w, 3);
          if (bh >= 24) {
            ctx.font = font(800, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF'; ctx.fillText(a.label || '', left + w / 2, top + bh / 2 + 1, w - 8);
          }
          // character
          const s = spritesRef.current.get(a.id);
          let st = stateRef.current.get(a.id);
          if (!st) { st = { pose: '', k: 0, acc: 0 }; stateRef.current.set(a.id, st); }
          if (s) {
            const pose = s.anims[a.pose] ? a.pose : 'idle';
            if (pose !== st.pose) { st.pose = pose; st.k = 0; st.acc = 0; }
            const an = s.anims[pose];
            st.acc += dt;
            let ms; while (st.acc >= (ms = stepMs(an, st.k))) { st.acc -= ms; st.k++; }
            ctx.fillStyle = 'rgba(15,23,42,.18)';
            ctx.beginPath(); ctx.ellipse(ccx, top, 26, 4, 0, 0, Math.PI * 2); ctx.fill();
            drawFrame(ctx, s, pose, st.k, ccx - FULL.w * STAGE_SCALE / 2, top - FULL.h * STAGE_SCALE + 2 + ccy, STAGE_SCALE, FULL);
          }
          // a.pet: stands on the podium beside the character (outer side, on the block's extra room) —
          // cheers on a win, droops on 0 stars (a.petPose)
          if (a.pet) {
            ctx.fillStyle = 'rgba(15,23,42,.18)';
            ctx.beginPath(); ctx.ellipse(cx + (petRight ? 1 : -1) * (BLOCK_W / 2 + PET_ROOM / 2 - 14) + sp.px * S, top, 18 * sp.ps, 3, 0, 0, Math.PI * 2); ctx.fill();
          }
          if (a.pet) drawPet(ctx, a.pet, a.petPose || (a.pose === 'cheer' ? 'cheer' : a.pose === 'sad' ? 'sad' : 'idle'), now,
            cx + (petRight ? 1 : -1) * (BLOCK_W / 2 + PET_ROOM / 2 - 14) + sp.px * S, top + sp.py * S, STAGE_SCALE * PET_LOOK * sp.ps);
          if (bh < 24 && a.label) {          // short block: name above the head
            ctx.font = font(800, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = a.me ? '#1D4ED8' : '#475569';
            ctx.fillText(a.label, ccx, top - FULL.h * STAGE_SCALE - 2, BLOCK_W + 10);
          }
          if (a.note) {
            ctx.font = font(800, 13); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            const w = Math.min(BLOCK_W + 30, ctx.measureText(a.note).width + 16);
            const y = top - FULL.h * STAGE_SCALE - (bh < 24 ? 22 : 6);
            ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(ccx - w / 2, y - 15, w, 20);
            ctx.fillStyle = a.noteColor || '#B45309'; ctx.fillText(a.note, ccx, y);
          }
        });
      }

      let last = performance.now();
      return drawLoop(now => {
        const dt = Math.min(100, now - last); last = now;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint(now, dt);
      });
    }, [width, height]);

    return h('div', { ref: wrapRef, style: Object.assign({ width: '100%' }, style) },
      h('canvas', { ref: cvRef, style: { width: (width || 0) + 'px', height: height + 'px', display: 'block', imageRendering: 'pixelated', margin: '0 auto' } }));
  }

  // ── React: character creator screen ─────────────────────────
  // Online-game style: the character stands in the middle, each category is a row with ◀ ▶
  // that steps through its choices one at a time. Keyboard: ↑ ↓ pick a row, ← → change it.
  function rampSwatch(o, fallback) {
    const c = o.ramp ? [o.ramp[0], o.ramp[o.ramp.length - 1]].map(v => 'rgb(' + v.join(',') + ')') : fallback;
    return 'linear-gradient(135deg,' + c[1] + ' 0%,' + c[1] + ' 45%,' + c[0] + ' 100%)';
  }
  const ORIGINAL = {
    hairColor: ['rgb(82,49,29)', 'rgb(181,122,81)'],
    skin: ['rgb(156,110,91)', 'rgb(212,157,129)'],
    socks: ['rgb(62,79,96)', 'rgb(84,117,151)'],
    shoes: ['rgb(66,103,92)', 'rgb(177,211,186)'],
  };
  // Rows: left column first, then right (also the ↑ ↓ order).
  const PICKERS = [
    { key: 'body',      title: 'ชุด',     list: BODIES },
    { key: 'hair',      title: 'ทรงผม',   list: HAIRSTYLES },
    { key: 'hairColor', title: 'สีผม',    list: HAIR_COLORS },
    { key: 'skin',      title: 'สีผิว',    list: SKIN_TONES },
    { key: 'socks',     title: 'ถุงเท้า',  list: SCHOOL_SOCKS },
    { key: 'shoes',     title: 'รองเท้า', list: SHOE_COLORS },
  ];
  const SHORT_Q = '(max-height: 820px)';     // same breakpoint as pixel.css
  function useShort() {
    const [s, setS] = useState(() => window.matchMedia(SHORT_Q).matches);
    useEffect(() => {
      const m = window.matchMedia(SHORT_Q), on = () => setS(m.matches);
      m.addEventListener ? m.addEventListener('change', on) : m.addListener(on);
      return () => { m.removeEventListener ? m.removeEventListener('change', on) : m.removeListener(on); };
    }, []);
    return s;
  }

  function PickerRow({ p, cfg, active, onStep, onFocus }) {
    const list = free(p.list), i = Math.max(0, list.findIndex(o => o.id === cfg[p.key])), o = list[i] || p.list.find(o => o.id === cfg[p.key]);
    let thumb;
    if (p.key === 'hair') thumb = h(CharCanvas, { config: cfg, crop: HEAD, scale: 1.5, still: true, style: { width: 51, height: 45 } });
    else if (p.key === 'body' && o.swatch) thumb = h('span', { style: { width: 34, height: 34, flex: 'none',   // white shirt over the trouser/skirt colour
      background: 'linear-gradient(#F4F5FA 0 50%,' + o.swatch + ' 50% 100%)', border: '3px solid #3B2416' } });
    else if (p.key === 'body' && o.shirt) thumb = h('span', { style: { width: 34, height: 34, flex: 'none',
      background: rampSwatch(byId(SHIRT_COLORS, o.shirt)), border: '3px solid #3B2416' } });
    else if (p.key === 'body') thumb = h('span', { style: { fontSize: 30, lineHeight: 1 } }, o.id === 'boy' ? '👦' : '👧');
    else thumb = h('span', { style: { width: 34, height: 34, flex: 'none', background: rampSwatch(o, ORIGINAL[p.key]), border: '3px solid #3B2416' } });
    const arrow = (dir) => h('button', { className: 'sp sp-i_' + (dir < 0 ? 'left' : 'right') + ' px-icon-btn',
      onClick: () => { onFocus(); onStep(dir); }, 'aria-label': p.title + (dir < 0 ? ' ก่อนหน้า' : ' ถัดไป'), title: dir < 0 ? 'ก่อนหน้า' : 'ถัดไป' });
    return h('div', { onClick: onFocus, role: 'group', 'aria-label': p.title,
        style: { display: 'flex', flexDirection: 'column', gap: 2, padding: '4px 8px 6px', cursor: 'default',
          background: active ? '#FFE9A8' : 'transparent', border: '3px solid ' + (active ? '#3B2416' : 'transparent') } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: TF } },
        h('span', { style: { fontSize: 14, fontWeight: 800, color: '#3B2416' } }, p.title),
        h('span', { style: { fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#8C6E4E' } }, (i + 1) + '/' + list.length)),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
        arrow(-1),
        h('div', { 'aria-live': 'polite', style: { flex: 1, minWidth: 0, height: 52, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px',
            background: '#FFF9E6', border: '3px solid #3B2416', fontFamily: TF } },
          thumb,
          h('span', { style: { fontSize: 16, fontWeight: 700, color: '#3B2416', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, o.name)),
        arrow(1)));
  }

  function CreatorScreen({ initial, signedIn, onSave, onBack }) {
    const [cfg, setCfg] = useState(() => sanitize(initial) || defaults('boy'));
    const [anim, setAnim] = useState('idle');
    const [status, setStatus] = useState('idle');      // idle | saving | saved | error
    const [errMsg, setErrMsg] = useState('');
    const [ready, setReady] = useState(!!_data);
    const [loadErr, setLoadErr] = useState('');
    const [row, setRow] = useState(0);                  // highlighted category (keyboard)
    const short = useShort();
    const isNew = !sanitize(initial);
    useEffect(() => { load().then(() => setReady(true)).catch(e => setLoadErr(e.message)); }, []);
    // Switching uniform also swaps socks/shoes to the new uniform's defaults, unless the student changed them.
    const setBody = b => { setStatus('idle'); setCfg(c => {
      const od = defaults(c.body), nd = defaults(b), n = { ...c, body: b };
      if (c.socks === od.socks) n.socks = nd.socks;
      if (c.shoes === od.shoes) n.shoes = nd.shoes;
      return n;
    }); };
    // One step through a category, wrapping around at both ends.
    const step = (k, dir) => {
      const list = free(OPTIONS[k]);
      const i = Math.max(0, list.findIndex(o => o.id === cfg[k]));
      const v = list[(i + dir + list.length) % list.length].id;
      if (k === 'body') setBody(v);
      else { setCfg(c => ({ ...c, [k]: v })); setStatus('idle'); }
    };
    const stepRef = useRef(step); stepRef.current = step;
    useEffect(() => {
      const onKey = e => {
        const t = e.target && e.target.tagName;
        if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowUp')   { e.preventDefault(); setRow(r => (r + PICKERS.length - 1) % PICKERS.length); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setRow(r => (r + 1) % PICKERS.length); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          setRow(r => { stepRef.current(PICKERS[r].key, e.key === 'ArrowLeft' ? -1 : 1); return r; });
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, []);
    const save = async () => {
      setStatus('saving'); setErrMsg('');
      try { await onSave(sanitize(cfg)); setStatus('saved'); }
      catch (e) { setStatus('error'); setErrMsg(e && e.message ? e.message : 'บันทึกไม่สำเร็จ'); }
    };
    // Pixel look (styles in assets/ui/pixel.css): green .px-btn when chosen, parchment square otherwise.
    const pill = (on, label, onClick) => h('button', { onClick, className: on ? 'px-btn' : undefined, 'aria-pressed': on,
      style: on ? { flex: 1, minHeight: 44, padding: '0 6px', fontFamily: TF, fontSize: 14 }
        : { flex: 1, minHeight: 44, padding: '4px 10px', cursor: 'pointer', fontFamily: TF, fontSize: 14, fontWeight: 700,
          border: '3px solid #3B2416', background: '#EFE2BF', color: '#3B2416' } }, label);

    if (loadErr) return h('div', { style: { fontFamily: TF, textAlign: 'center', padding: 30 } },
      h('div', { style: { color: '#DC2626', fontWeight: 700, marginBottom: 12 } }, '⚠️ โหลดตัวละครไม่ได้ — ' + loadErr),
      h('button', { onClick: onBack, className: 'px-btn', style: { minHeight: 48, padding: '0 18px', fontFamily: TF, fontSize: 15 } }, '← กลับ'));
    if (!ready) return loadingChip();

    const column = (from) => h('div', { style: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: short ? 6 : 12, justifyContent: 'center' } },
      PICKERS.slice(from, from + 3).map((p, j) => h(PickerRow, { key: p.key, p, cfg, active: row === from + j,
        onFocus: () => setRow(from + j), onStep: dir => step(p.key, dir) })));

    const scale = short ? 4 : 5;
    const preview = h('div', { style: { flex: '0 0 auto', width: FULL.w * scale + 40, display: 'flex', flexDirection: 'column', gap: 8 } },
      h('div', { className: 'px-lane', style: { padding: '12px 0 6px', display: 'flex', justifyContent: 'center', border: '3px solid #3B2416' } },
        h(CharCanvas, { config: cfg, anim, scale })),
      h('div', { style: { display: 'flex', gap: 6 } },
        pill(anim === 'idle', '🧍 ยืน', () => setAnim('idle')),
        pill(anim === 'run', '🏃 วิ่ง', () => setAnim('run'))),
      h('button', { onClick: () => { setCfg(randomize(cfg.body)); setStatus('idle'); }, className: 'px-btn',
          style: { width: '100%', minHeight: 44, fontFamily: TF, fontSize: 15 } }, '🎲 สุ่มตัวละคร'));

    const statusLine = status === 'saving' ? '💾 กำลังบันทึก...'
      : status === 'saved' ? '✅ บันทึกแล้ว!'
      : status === 'error' ? '⚠️ ' + (errMsg || 'บันทึกไม่สำเร็จ') : '';

    return h('div', { className: 'px-fill', style: { fontFamily: TF, display: 'flex', flexDirection: 'column', gap: short ? 8 : 14 } },
      h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', flex: 'none' } },
        h('div', { style: { fontSize: short ? 20 : 22, fontWeight: 800, color: 'var(--c-t1)' } }, isNew ? '🎨 สร้างตัวละครของคุณ' : '🎨 แก้ไขตัวละคร'),
        h('div', { style: { fontSize: 13, color: 'var(--c-t2)' } }, 'ตัวละครนี้จะไปอยู่บนลู่วิ่งตอนแข่ง · กด ◀ ▶ เพื่อเปลี่ยน (ใช้ปุ่มลูกศรบนคีย์บอร์ดก็ได้)'),
        !signedIn && h('div', { style: { fontSize: 12, color: '#B45309', fontWeight: 700 } },
          'ยังไม่ได้เข้าสู่ระบบ — ตัวละครจะบันทึกไว้ในเครื่องนี้เท่านั้น')),
      h('div', { style: { flex: '1 1 auto', minHeight: 0, display: 'flex', gap: short ? 14 : 24, alignItems: 'center', justifyContent: 'center' } },
        column(0), preview, column(3)),
      h('div', { style: { display: 'flex', gap: 10, alignItems: 'center', flex: 'none' } },
        h('button', { onClick: onBack, className: 'px-btn',
            style: { flex: '1 1 120px', minHeight: short ? 46 : 54, fontSize: 16, fontFamily: TF } }, '← กลับ'),
        h('div', { role: 'status', style: { flex: '1 1 160px', fontSize: 14, fontWeight: 700, textAlign: 'center',
          color: status === 'error' ? '#DC2626' : status === 'saved' ? '#059669' : 'var(--c-t2)' } }, statusLine),
        h('button', { onClick: save, disabled: status === 'saving', className: 'px-btn',
            style: { flex: '2 1 200px', minHeight: short ? 46 : 54, fontSize: 17, fontFamily: TF } }, '💾 บันทึกตัวละคร')));
  }


  window.CharKit = {
    setLite,
    OPTIONS, useOutfits, defaults, sanitize, randomize, loadLocal, saveLocal,
    load, buildSprite, drawFrame, CharCanvas, Avatar, CreatorScreen,
    fromName, fromPlayer, toWire, grayOf, RaceTrack, ResultStage,
    PETS, PET_KINDS, PET_THUMB, PET_LOOK, PET_EDIT, PET_SPOT_DEF, PET_SPOT_NAMES, petSpot, setPetSpot, petSpotsOn, usePetSpot, petOf, petSheet, drawPet, PetCanvas,
    CROP: { FULL, HEAD }, free, genderOf,
  };
})();
