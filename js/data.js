'use strict';
// ---------- game data: tiles, items, tools, builds, loot ----------
const TILE = 32;
const CAVE_SIZE = 300; // tiles per side (the first version was 150)
const MONSTER_WAKE = 6; // seconds before the first monster wakes up
const MONSTER_SIZE = 1.55; // how big the monster is drawn
// Online co-op is switched off for now. Everything for it is still here (js/net.js):
// set this to true to bring back the "Play with a friend" button.
const MULTIPLAYER = false;

const T = {
  FLOOR: 0, WATER: 1, RUBBLE: 2,
  DIRT: 3, STONE: 4, GRANITE: 5, IRON: 6, CRYSTAL: 7, BEDROCK: 8, TIMBER: 9, CRATE: 10,
  W_WOOD: 11, W_STONE: 12, W_IRON: 13, W_CRYSTAL: 14,
  COAL: 15, GOLD: 16, OBSIDIAN: 17, W_OBSIDIAN: 18, DOOR: 19,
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
TD[T.IRON]      = { name: 'Iron vein', solid: true, hp: 800, mine: 130, tier: 2, drop: { iron: [1, 2], stone: [0, 1] }, mat: 'metal', ore: true, map: '#5c3a24' };
TD[T.CRYSTAL]   = { name: 'Crystal vein', solid: true, hp: 1100, mine: 200, tier: 3, drop: { crystal: [1, 2] }, mat: 'crystal', glow: true, ore: true, map: '#2b7f8c' };
TD[T.COAL]      = { name: 'Coal seam', solid: true, hp: 650, mine: 80, tier: 1, drop: { coal: [1, 2] }, mat: 'stone', ore: true, map: '#1b1a1c' };
TD[T.GOLD]      = { name: 'Gold vein', solid: true, hp: 850, mine: 150, tier: 2, drop: { gold: [1, 1], stone: [0, 1] }, mat: 'metal', ore: true, map: '#9a7a22' };
TD[T.OBSIDIAN]  = { name: 'Obsidian', solid: true, hp: 1400, mine: 230, tier: 3, drop: { obsidian: [1, 2] }, mat: 'crystal', ore: true, map: '#3a2550' };
TD[T.BEDROCK]   = { name: 'Bedrock', solid: true, hp: Infinity, mine: Infinity, tier: 99, mat: 'stone', map: '#0c0b0b' };
TD[T.TIMBER]    = { name: 'Old timber', solid: true, hp: 140, mine: 30, tier: 0, drop: { wood: [2, 3] }, mat: 'wood', map: '#4a3320' };
TD[T.CRATE]     = { name: 'Supply crate', solid: true, hp: 40, mine: 18, tier: 0, drop: { wood: [1, 2] }, loot: true, mat: 'wood', onFloor: true, map: '#7a5530' };
TD[T.W_WOOD]    = { name: 'Barricade', solid: true, hp: 130, mine: 25, tier: 0, drop: { wood: [1, 2] }, built: true, mat: 'wood', onFloor: true, clear: true, alpha: 0.8, map: '#9a6e3e' };
TD[T.W_STONE]   = { name: 'Stone wall', solid: true, hp: 300, mine: 50, tier: 0, drop: { stone: [1, 2] }, built: true, mat: 'stone', onFloor: true, clear: true, alpha: 0.5, map: '#9a958e' };
TD[T.W_IRON]    = { name: 'Iron wall', solid: true, hp: 600, mine: 90, tier: 1, drop: { iron: [1, 1] }, built: true, mat: 'metal', onFloor: true, clear: true, alpha: 0.5, map: '#a9b2ba' };
TD[T.W_CRYSTAL] = { name: 'Crystal wall', solid: true, clear: true, hp: 1000, mine: 120, tier: 2, drop: { crystal: [1, 1] }, built: true, mat: 'crystal', glow: true, onFloor: true, map: '#79e6f2' };
TD[T.W_OBSIDIAN] = { name: 'Obsidian wall', solid: true, clear: true, hp: 1700, mine: 150, tier: 2, drop: { obsidian: [1, 1] }, built: true, mat: 'crystal', onFloor: true, alpha: 0.72, map: '#8a6ab0' };
// a door: you walk through it, the monster has to smash it
TD[T.DOOR]      = { name: 'Door', solid: true, door: true, clear: true, hp: 420, mine: 40, tier: 0, drop: { wood: [1, 2] }, built: true, mat: 'wood', onFloor: true, alpha: 0.85, map: '#b08050' };

// ---------- items ----------
const ITEMS = {
  // building materials
  wood:    { name: 'Wood', kind: 'mat' },
  stone:   { name: 'Stone', kind: 'mat' },
  iron:    { name: 'Iron', kind: 'mat' },
  crystal: { name: 'Crystal', kind: 'mat' },
  coal:    { name: 'Coal', kind: 'mat' },
  gold:    { name: 'Gold', kind: 'mat' },
  bone:    { name: 'Bone', kind: 'mat' },
  obsidian: { name: 'Obsidian', kind: 'mat' },
  // rare: only for the bed
  silk:    { name: 'Cave silk', kind: 'mat', rare: true, desc: 'Rare. Spun by something in the deep webs. Used to make a bed.' },
  pelt:    { name: 'Old pelt', kind: 'mat', rare: true, desc: 'Rare. A fur left by someone who never got out. Used to make a bed.' },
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
  bonehammer:  { name: 'Bonecrusher', kind: 'hammer', tier: 1, hpMult: 1.25, cd: 0.45, stun: 3.2, desc: 'Bashes stun it for much longer' },
  obsidianmaul: { name: 'Obsidian maul', kind: 'hammer', tier: 3, hpMult: 2.1, cd: 0.3, stun: 2.4, quiet: true, desc: 'Unlocks obsidian walls, and building with it is quiet' },
  runehammer:  { name: 'Runic hammer', kind: 'hammer', tier: 3, hpMult: 2.4, cd: 0.28, stun: 2.6, desc: 'Walls built with it are nearly unbreakable' },
  titanhammer: { name: "Titan's hammer", kind: 'hammer', tier: 3, hpMult: 3.2, cd: 0.22, stun: 3.6, desc: 'Walls built with it are three times as tough' },
  // pickaxes: tier decides which rock you can dig, power is speed
  rustypick:   { name: 'Rusty pickaxe', kind: 'pick', tier: 1, power: 1.0, desc: 'Digs dirt and stone' },
  ironpick:    { name: 'Iron pickaxe', kind: 'pick', tier: 2, power: 1.8, desc: 'Digs granite and iron veins' },
  goldpick:    { name: "Prospector's pick", kind: 'pick', tier: 2, power: 2.2, lucky: true, desc: 'Digs granite, and ore veins give extra ore' },
  crystalpick: { name: 'Crystal pickaxe', kind: 'pick', tier: 3, power: 3.0, desc: 'Digs anything but bedrock' },
  tunnelpick:  { name: "Tunneler's pick", kind: 'pick', tier: 3, power: 3.2, deep: true, desc: 'Digs anything but bedrock, two tiles at a time' },
  wraithpick:  { name: 'Wraithbone pick', kind: 'pick', tier: 3, power: 4.5, silent: true, desc: 'Fast and almost silent' },
  // relics: passive bonuses
  boots:   { name: 'Soft boots', kind: 'relic', desc: 'Running makes half the noise' },
  lamp:    { name: "Miner's lamp", kind: 'relic', desc: 'Your light reaches 40% further' },
  canteen: { name: 'Old canteen', kind: 'relic', desc: 'Thirst drains 35% slower' },
  satchel: { name: "Forager's satchel", kind: 'relic', desc: 'Hunger drains 35% slower' },
  charm:   { name: 'Bone charm', kind: 'relic', desc: 'It spots you from less far away' },
  lung:    { name: 'Bellows charm', kind: 'relic', desc: 'You can run 35% longer before you tire' },
  locket:  { name: 'Silver locket', kind: 'relic', desc: 'Your wounds heal twice as fast' },
  compass: { name: 'Old compass', kind: 'relic', desc: 'Shows nearby crates and lost tools on your map' },
  idol:    { name: "Saint's idol", kind: 'relic', desc: 'Saves you from one deadly blow, then crumbles' },
  luckyclaw: { name: 'Lucky claw', kind: 'relic', desc: 'Crates hold more loot, and tools more often' },
  bandolier: { name: 'Flare bandolier', kind: 'relic', desc: 'Your flares burn twice as long' },
};
// weakest first: picking up a better one equips it (Z and X, or tapping them, switch between the ones you have)
const HAMMER_ORDER = ['mallet', 'stonehammer', 'bonehammer', 'warhammer', 'obsidianmaul', 'runehammer', 'titanhammer'];
const PICK_ORDER = ['rustypick', 'ironpick', 'goldpick', 'crystalpick', 'tunnelpick', 'wraithpick'];
// every tool and relic you can find, with how deep in the cave it usually lies (0 = start, 1 = the far end)
const UNIQUE_DEPTH = [
  ['stonehammer', 0.18], ['satchel', 0.24], ['bonehammer', 0.28], ['lung', 0.32], ['ironpick', 0.36], ['boots', 0.4],
  ['canteen', 0.45], ['compass', 0.49], ['locket', 0.53], ['warhammer', 0.57], ['goldpick', 0.61], ['lamp', 0.64],
  ['bandolier', 0.67], ['charm', 0.71], ['luckyclaw', 0.74], ['crystalpick', 0.78], ['obsidianmaul', 0.82], ['idol', 0.86],
  ['runehammer', 0.89], ['tunnelpick', 0.92], ['wraithpick', 0.95], ['titanhammer', 0.98],
];
const UNIQUE_ORDER = UNIQUE_DEPTH.map((u) => u[0]);
const CRATE_UNIQUE = 0.22; // chance a crate also holds a tool or relic you don't have
const USE_ORDER = ['flask', 'energy', 'beans', 'jerky', 'glowcap', 'bandage', 'medkit', 'flare'];

// ---------- what you can build ----------
// req = hammer tier needed. Keys 1-9, 0, -, = and B pick them. once = you can only ever have one.
const BUILDS = [
  { id: 'b_wood', name: 'Barricade', tile: T.W_WOOD, cost: { wood: 3 }, req: 0 },
  { id: 'b_stone', name: 'Stone wall', tile: T.W_STONE, cost: { stone: 3 }, req: 0 },
  { id: 'b_iron', name: 'Iron wall', tile: T.W_IRON, cost: { iron: 2, stone: 1 }, req: 1 },
  { id: 'b_crystal', name: 'Crystal wall', tile: T.W_CRYSTAL, cost: { crystal: 2 }, req: 2 },
  { id: 'b_obsidian', name: 'Obsidian wall', tile: T.W_OBSIDIAN, cost: { obsidian: 2 }, req: 3 },
  { id: 'b_door', name: 'Door', tile: T.DOOR, cost: { wood: 3, iron: 1 }, req: 0, tip: 'You walk through it. It has to smash it.' },
  { id: 'b_torch', name: 'Torch', place: 'torch', cost: { wood: 1 }, req: 0 },
  { id: 'b_brazier', name: 'Brazier', place: 'brazier', cost: { stone: 2, coal: 2 }, req: 0, tip: 'A big fire. It hates going near it.' },
  { id: 'b_trap', name: 'Spike trap', place: 'trap', cost: { iron: 1, wood: 1 }, req: 0 },
  { id: 'b_bell', name: 'Alarm bell', place: 'bell', cost: { gold: 1, wood: 1 }, req: 0, tip: 'Rings when it comes near.' },
  { id: 'b_ward', name: 'Bone ward', place: 'ward', cost: { bone: 4, coal: 1 }, req: 1, tip: 'Shatters when it comes close and throws it back.' },
  { id: 'b_basin', name: 'Water basin', place: 'basin', cost: { stone: 4 }, req: 0, tip: 'Slowly fills with water to drink.' },
  { id: 'b_bed', name: 'Bed', place: 'bed', cost: { pelt: 2, silk: 3 }, req: 0, once: true },
];
const MATS = ['wood', 'stone', 'iron', 'crystal', 'coal', 'gold', 'bone', 'obsidian', 'silk', 'pelt'];
// sleeping in your bed: how long it lasts on screen, and what a night costs you
const SLEEP = { dur: 5, hunger: 30, thirst: 35, need: 30, fast: 5 };

// ---------- loot ----------
// [item, weight, count or [min,max]]
const LOOT_GROUND = [
  ['flask', 18, 1], ['beans', 9, 1], ['jerky', 10, 1], ['bandage', 9, 1], ['medkit', 3, 1],
  ['energy', 5, 1], ['flare', 7, 1], ['wood', 15, [2, 3]], ['stone', 8, [2, 3]], ['iron', 5, [1, 2]], ['crystal', 2, [1, 1]],
  ['coal', 6, [1, 2]], ['bone', 7, [1, 3]], ['gold', 2, [1, 1]],
];
const LOOT_CRATE = [
  ['flask', 16, 1], ['beans', 12, 1], ['jerky', 10, 1], ['bandage', 10, 1], ['medkit', 4, 1],
  ['energy', 6, 1], ['flare', 10, 1], ['wood', 10, [2, 4]], ['iron', 7, [1, 2]], ['crystal', 2, [1, 1]],
  ['coal', 6, [1, 3]], ['gold', 3, [1, 2]], ['bone', 4, [2, 3]], ['obsidian', 1, [1, 1]], ['silk', 2, [1, 1]], ['pelt', 1, [1, 1]],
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
  'TURN BACK', 'THROW FIRE TO FOOL IT', 'BONES KEEP IT AWAY', 'IT FEARS THE BIG FIRES', 'RING THE BELL', 'IT CAME THROUGH THE WALL', 'HE WAS RIGHT THERE', 'DIG', 'NEVER SLEEP IN THE OPEN', 'IT COMES WHILE YOU SLEEP', 'SILK IN THE WEBS',
];
