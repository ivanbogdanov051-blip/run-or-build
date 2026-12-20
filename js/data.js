'use strict';
// ---------- game data: tiles, items, tools, builds, loot ----------
const TILE = 32;
const CAVE_SIZE = 300; // tiles per side (the first version was 150)
const MONSTER_WAKE = 6; // seconds before the first monster wakes up
const MONSTER_SIZE = 1.55; // how big the monster is drawn

const T = {
  FLOOR: 0, WATER: 1, RUBBLE: 2,
  DIRT: 3, STONE: 4, GRANITE: 5, IRON: 6, CRYSTAL: 7, BEDROCK: 8, TIMBER: 9, CRATE: 10,
  W_WOOD: 11, W_STONE: 12, W_IRON: 13, W_CRYSTAL: 14,
};

// hp   = how much punishment the monster needs to break it
// mine = how much pickaxe work the player needs; tier = pickaxe tier needed
// clear = solid but lets light (and sight) through
const TD = [];
TD[T.FLOOR]     = { name: 'Floor', solid: false, map: '#5d5146' };
TD[T.WATER]     = { name: 'Water', solid: false, water: true, map: '#2b5f7a' };
TD[T.RUBBLE]    = { name: 'Rubble', solid: false, map: '#665848' };
TD[T.DIRT]      = { name: 'Packed dirt', solid: true, hp: 260, mine: 40, tier: 0, drop: { stone: [0, 1] }, mat: 'dirt', map: '#3a2b1f' };
TD[T.STONE]     = { name: 'Stone', solid: true, hp: 600, mine: 90, tier: 1, drop: { stone: [1, 2] }, mat: 'stone', map: '#302d2b' };
TD[T.GRANITE]   = { name: 'Granite', solid: true, hp: 1000, mine: 170, tier: 2, drop: { stone: [2, 3] }, mat: 'stone', map: '#28272c' };
TD[T.IRON]      = { name: 'Iron vein', solid: true, hp: 800, mine: 130, tier: 2, drop: { iron: [1, 2], stone: [0, 1] }, mat: 'metal', map: '#5c3a24' };
TD[T.CRYSTAL]   = { name: 'Crystal vein', solid: true, hp: 1100, mine: 200, tier: 3, drop: { crystal: [1, 2] }, mat: 'crystal', glow: true, map: '#2b7f8c' };
TD[T.BEDROCK]   = { name: 'Bedrock', solid: true, hp: Infinity, mine: Infinity, tier: 99, mat: 'stone', map: '#0c0b0b' };
TD[T.TIMBER]    = { name: 'Old timber', solid: true, hp: 140, mine: 30, tier: 0, drop: { wood: [2, 3] }, mat: 'wood', map: '#4a3320' };
TD[T.CRATE]     = { name: 'Supply crate', solid: true, hp: 40, mine: 18, tier: 0, drop: { wood: [1, 2] }, loot: true, mat: 'wood', onFloor: true, map: '#7a5530' };
TD[T.W_WOOD]    = { name: 'Barricade', solid: true, hp: 130, mine: 25, tier: 0, drop: { wood: [1, 2] }, built: true, mat: 'wood', onFloor: true, clear: true, alpha: 0.8, map: '#9a6e3e' };
TD[T.W_STONE]   = { name: 'Stone wall', solid: true, hp: 300, mine: 50, tier: 0, drop: { stone: [1, 2] }, built: true, mat: 'stone', onFloor: true, clear: true, alpha: 0.5, map: '#9a958e' };
TD[T.W_IRON]    = { name: 'Iron wall', solid: true, hp: 600, mine: 90, tier: 1, drop: { iron: [1, 1] }, built: true, mat: 'metal', onFloor: true, clear: true, alpha: 0.5, map: '#a9b2ba' };
TD[T.W_CRYSTAL] = { name: 'Crystal wall', solid: true, clear: true, hp: 1000, mine: 120, tier: 2, drop: { crystal: [1, 1] }, built: true, mat: 'crystal', glow: true, onFloor: true, map: '#79e6f2' };

// ---------- items ----------
const ITEMS = {
  // building materials
  wood:    { name: 'Wood', kind: 'mat' },
  stone:   { name: 'Stone', kind: 'mat' },
  iron:    { name: 'Iron', kind: 'mat' },
  crystal: { name: 'Crystal', kind: 'mat' },
  // consumables
  flask:   { name: 'Water flask', kind: 'use', thirst: 40, key: 'T' },
  energy:  { name: 'Energy drink', kind: 'use', thirst: 20, stamina: 100, buff: 20, key: 'T' },
  beans:   { name: 'Canned beans', kind: 'use', hunger: 35, thirst: -4, key: 'R' },
  jerky:   { name: 'Jerky', kind: 'use', hunger: 25, thirst: -8, key: 'R' },
  glowcap: { name: 'Glowcap', kind: 'use', hunger: 12, thirst: 5, key: 'R' },
  bandage: { name: 'Bandage', kind: 'use', hp: 25, key: 'H' },
  medkit:  { name: 'Medkit', kind: 'use', hp: 60, key: 'H' },
  flare:   { name: 'Flare', kind: 'use', throw: true, key: 'G' },
  // hammers: hpMult makes your walls tougher, cd is time between builds, stun is the bash stun
  mallet:      { name: 'Wooden mallet', kind: 'hammer', tier: 0, hpMult: 1.0, cd: 0.6, stun: 0.8, desc: 'Builds barricades and stone walls' },
  stonehammer: { name: 'Stonebreaker', kind: 'hammer', tier: 1, hpMult: 1.35, cd: 0.48, stun: 1.2, desc: 'Walls 35% tougher, unlocks iron walls' },
  warhammer:   { name: 'Iron warhammer', kind: 'hammer', tier: 2, hpMult: 1.7, cd: 0.38, stun: 1.8, desc: 'Walls 70% tougher, unlocks crystal walls' },
  runehammer:  { name: 'Runic hammer', kind: 'hammer', tier: 3, hpMult: 2.4, cd: 0.28, stun: 2.6, desc: 'Walls built with it are nearly unbreakable' },
  // pickaxes: tier decides which rock you can dig, power is speed
  rustypick:   { name: 'Rusty pickaxe', kind: 'pick', tier: 1, power: 1.0, desc: 'Digs dirt and stone' },
  ironpick:    { name: 'Iron pickaxe', kind: 'pick', tier: 2, power: 1.8, desc: 'Digs granite and iron veins' },
  crystalpick: { name: 'Crystal pickaxe', kind: 'pick', tier: 3, power: 3.0, desc: 'Digs anything but bedrock' },
  wraithpick:  { name: 'Wraithbone pick', kind: 'pick', tier: 3, power: 4.5, silent: true, desc: 'Fast and almost silent' },
  // relics: passive bonuses
  boots:   { name: 'Soft boots', kind: 'relic', desc: 'Running makes half the noise' },
  lamp:    { name: "Miner's lamp", kind: 'relic', desc: 'Your light reaches 40% further' },
  canteen: { name: 'Old canteen', kind: 'relic', desc: 'Thirst drains 35% slower' },
  satchel: { name: "Forager's satchel", kind: 'relic', desc: 'Hunger drains 35% slower' },
  charm:   { name: 'Bone charm', kind: 'relic', desc: 'It spots you from less far away' },
};
const HAMMER_ORDER = ['mallet', 'stonehammer', 'warhammer', 'runehammer'];
const PICK_ORDER = ['rustypick', 'ironpick', 'crystalpick', 'wraithpick'];
// every tool and relic you can find, roughly weakest first
const UNIQUE_ORDER = ['stonehammer', 'satchel', 'ironpick', 'boots', 'canteen', 'warhammer', 'lamp', 'charm', 'crystalpick', 'runehammer', 'wraithpick'];
const CRATE_UNIQUE = 0.22; // chance a crate also holds a tool or relic you don't have
const USE_ORDER = ['flask', 'energy', 'beans', 'jerky', 'glowcap', 'bandage', 'medkit', 'flare'];

// ---------- what you can build ----------
const BUILDS = [
  { id: 'b_wood', name: 'Barricade', tile: T.W_WOOD, cost: { wood: 3 }, req: 0 },
  { id: 'b_stone', name: 'Stone wall', tile: T.W_STONE, cost: { stone: 3 }, req: 0 },
  { id: 'b_iron', name: 'Iron wall', tile: T.W_IRON, cost: { iron: 2, stone: 1 }, req: 1 },
  { id: 'b_crystal', name: 'Crystal wall', tile: T.W_CRYSTAL, cost: { crystal: 2 }, req: 2 },
  { id: 'b_torch', name: 'Torch', place: 'torch', cost: { wood: 1 }, req: 0 },
  { id: 'b_trap', name: 'Spike trap', place: 'trap', cost: { iron: 1, wood: 1 }, req: 0 },
];

// ---------- loot ----------
// [item, weight, count or [min,max]]
const LOOT_GROUND = [
  ['flask', 18, 1], ['beans', 9, 1], ['jerky', 10, 1], ['bandage', 9, 1], ['medkit', 3, 1],
  ['energy', 5, 1], ['flare', 7, 1], ['wood', 15, [2, 3]], ['stone', 8, [2, 3]], ['iron', 5, [1, 2]], ['crystal', 2, [1, 1]],
];
const LOOT_CRATE = [
  ['flask', 16, 1], ['beans', 12, 1], ['jerky', 10, 1], ['bandage', 10, 1], ['medkit', 4, 1],
  ['energy', 6, 1], ['flare', 10, 1], ['wood', 10, [2, 4]], ['iron', 7, [1, 2]], ['crystal', 2, [1, 1]],
];
function rollLoot(table, rnd = Math.random) {
  let tot = 0;
  for (const e of table) tot += e[1];
  let r = rnd() * tot;
  for (const e of table) {
    r -= e[1];
    if (r <= 0) {
      const c = Array.isArray(e[2]) ? e[2][0] + Math.floor(rnd() * (e[2][1] - e[2][0] + 1)) : e[2];
      return [e[0], c];
    }
  }
  return ['wood', 1];
}

// Scrawled on the cave floor. Some are hints.
const WRITINGS = [
  'IT HEARS YOU RUN', "DON'T STOP MOVING", 'WALLS ONLY SLOW IT', 'IT HATES THE LIGHT', 'WE DUG TOO DEEP',
  'NO WAY OUT', 'IT LEARNS', 'BEHIND YOU', 'KEEP BUILDING', 'THE WATER IS SAFE TO DRINK', 'DAY 9. STILL HERE',
  'TURN BACK', 'THROW FIRE TO FOOL IT', 'IT CAME THROUGH THE WALL', 'HE WAS RIGHT THERE', 'DIG',
];
