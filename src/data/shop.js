import { EVENT_END, now } from './xmasEvent';
// Dress-up shop: what is for sale and for how many gems 💎.
// The looks themselves are in char.js (options marked shop: true). Prices must match SHOP_PRICES in
// Apps Script Shop.gs — the server is the one that takes the gems.
// Item key = '<character key>:<option id>', e.g. 'hairColor:gold'. RPG outfits are one item for both
// genders: 'body:rpg_warrior' covers the bodies rpg_warrior_boy and rpg_warrior_girl.
// A cap is one item for every colour: hatColor is free (only the cap itself is sold).

// Standard prices (teacher, 29 Nov 2026): small things 200 · hats and shoes 500 · outfits 1,500.
// V 1.1.5 (teacher, 2 Dec 2026): the 12 earlier outfits drop to 1,000, no refund for those already bought.
const PRICE = { small: 200, hat: 500, outfit: 1500, oldOutfit: 1000 };
const each = (key, ids, price) => Object.fromEntries(ids.map(id => [key + ':' + id, price]));
export const SHOP_PRICES = {
  ...each('body', ['rpg_warrior', 'rpg_archer', 'rpg_mage', 'rpg_rogue', 'rpg_cleric', 'rpg_fighter', 'rpg_bard',
    'rpg_thaiwar', 'rpg_knight', 'rpg_samurai', 'rpg_viking', 'rpg_chinese'], PRICE.oldOutfit),
  ...each('body', ['rpg_thairoyal', 'rpg_jproyal', 'rpg_euroyal', 'rpg_arroyal', 'rpg_mongol', 'rpg_roman'], PRICE.outfit),
  ...each('hairColor', ['mint', 'sky', 'snow', 'gold', 'lava', 'galaxy'], PRICE.small),
  ...each('shoes', ['orange', 'purple', 'pink', 'neon', 'gold'], PRICE.hat),
  ...each('socks', ['yellow', 'red', 'purple', 'lime'], PRICE.small),
  ...each('hat', ['crown', 'tiara', 'chada', 'ratklao', 'kanzashi', 'turban', 'veil', 'mongkol', 'knight', 'kabuto', 'viking',
    'roman', 'chinese', 'mongol', 'cap', 'capback', 'rpg_warrior', 'rpg_mage', 'rpg_archer', 'rpg_rogue', 'rpg_cleric',
    'rpg_fighter', 'rpg_bard'], PRICE.hat),
  ...each('face', ['round', 'sun', 'star', 'heart', 'patch'], PRICE.small),
};

// Snow festival rewards: won in the reindeer race (src/data/xmasEvent.js). Item → how to get it.
// The server (Apps Script Shop.gs / Event.gs) puts them in the owned list.
// After the festival the Santa beard is sold for 200 (teacher, 30 Nov 2026) and the Christmas outfit for 1,000 (teacher, 2 Dec 2026)
// (same rule in Shop.gs).
const AFTER_XMAS = now() >= EVENT_END;
export const SHOP_REWARDS = AFTER_XMAS ? {} : { 'beard:santa': 'ชนะเรนเดียร์น้อย', 'body:rpg_xmas': 'ชนะเรนเดียร์จ่าฝูง' };
if (AFTER_XMAS) { SHOP_PRICES['beard:santa'] = PRICE.small; SHOP_PRICES['body:rpg_xmas'] = PRICE.oldOutfit; }

// Shown greyed out as "coming soon" (no art yet): [emoji, name, price]
export const SHOP_SOON = {};

// Item a look belongs to: rpg_warrior_girl → 'body:rpg_warrior'.
export const itemKey = (key, id) => {
  const m = key === 'body' && /^(rpg_[a-z]+)_(boy|girl)$/.exec(id || '');
  return key + ':' + (m ? m[1] : id);
};
export const priceOf = (key, id) => SHOP_PRICES[itemKey(key, id)] || 0;
// Free looks are always yours; shop looks only once bought.
export const ownsLook = (owned, key, id) => {
  const k = itemKey(key, id);
  return (!SHOP_PRICES[k] && !SHOP_REWARDS[k]) || !!owned?.includes(k);
};
export const rewardOf = (key, id) => SHOP_REWARDS[itemKey(key, id)] || '';
// The character keys that are wearing something not bought yet.
export const unownedKeys = (owned, cfg) =>
  ['body', 'hat', 'face', 'beard', 'hair', 'hairColor', 'skin', 'socks', 'shoes'].filter(k => cfg && !ownsLook(owned, k, cfg[k]));
