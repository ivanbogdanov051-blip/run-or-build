'use strict';
// ---------- game data: tiles, items, tools, builds, loot ----------
const TILE = 32;
const CAVE_SIZE = 300; // tiles per side (the first version was 150)
const MONSTER_WAKE = 6; // seconds before the first monster wakes up
const MONSTER_SIZE = 1.55; // how big the monster is drawn
// Playing together online ("Play together" on the menu, js/net.js). It works when the game is
// opened in Claude; set this to false to hide the button again.
const MULTIPLAYER = true;

const T = {
  FLOOR: 0, WATER: 1, RUBBLE: 2,
  DIRT: 3, STONE: 4, GRANITE: 5, IRON: 6, CRYSTAL: 7, BEDROCK: 8, TIMBER: 9, CRATE: 10,
  W_WOOD: 11, W_STONE: 12, W_IRON: 13, W_CRYSTAL: 14,
  COAL: 15, GOLD: 16, OBSIDIAN: 17, W_OBSIDIAN: 18, DOOR: 19,
  COPPER: 20, AMBER: 21, W_AMBER: 22,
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
TD[T.TIMBER]    = { name: 'Old timber', solid: true, hp: 140, mine: 30, tier: 0, drop: { wood: [2, 3], resin: [0, 1] }, mat: 'wood', map: '#4a3320' };
TD[T.COPPER]    = { name: 'Copper vein', solid: true, hp: 700, mine: 100, tier: 1, drop: { copper: [1, 2], stone: [0, 1] }, mat: 'metal', ore: true, map: '#7a5a36' };
TD[T.AMBER]     = { name: 'Amber vein', solid: true, hp: 900, mine: 160, tier: 2, drop: { amber: [1, 2] }, mat: 'crystal', ore: true, map: '#b07a1c' };
TD[T.CRATE]     = { name: 'Supply crate', solid: true, hp: 40, mine: 18, tier: 0, drop: { wood: [1, 2] }, loot: true, mat: 'wood', onFloor: true, map: '#7a5530' };
TD[T.W_WOOD]    = { name: 'Barricade', solid: true, hp: 130, mine: 25, tier: 0, drop: { wood: [1, 2] }, built: true, mat: 'wood', onFloor: true, clear: true, alpha: 0.8, map: '#9a6e3e' };
TD[T.W_STONE]   = { name: 'Stone wall', solid: true, hp: 300, mine: 50, tier: 0, drop: { stone: [1, 2] }, built: true, mat: 'stone', onFloor: true, clear: true, alpha: 0.5, map: '#9a958e' };
TD[T.W_IRON]    = { name: 'Iron wall', solid: true, hp: 600, mine: 90, tier: 1, drop: { iron: [1, 1] }, built: true, mat: 'metal', onFloor: true, clear: true, alpha: 0.5, map: '#a9b2ba' };
TD[T.W_CRYSTAL] = { name: 'Crystal wall', solid: true, clear: true, hp: 1000, mine: 120, tier: 2, drop: { crystal: [1, 1] }, built: true, mat: 'crystal', glow: true, onFloor: true, map: '#79e6f2' };
TD[T.W_OBSIDIAN] = { name: 'Obsidian wall', solid: true, clear: true, hp: 1700, mine: 150, tier: 2, drop: { obsidian: [1, 1] }, built: true, mat: 'crystal', onFloor: true, alpha: 0.72, map: '#8a6ab0' };
// sticky: when it smashes through, the resin holds it for a moment
TD[T.W_AMBER]   = { name: 'Amber wall', solid: true, clear: true, hp: 820, mine: 110, tier: 2, drop: { amber: [1, 1] }, built: true, mat: 'crystal', onFloor: true, alpha: 0.78, sticky: 2.6, map: '#e0a838' };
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
  copper:  { name: 'Copper', kind: 'mat' },
  amber:   { name: 'Amber', kind: 'mat' },
  resin:   { name: 'Resin', kind: 'mat' },
  // rare: only for the bed
  silk:    { name: 'Cave silk', kind: 'mat', rare: true, desc: 'Rare. Spun by something in the deep webs. Used to make a bed.' },
  pelt:    { name: 'Old pelt', kind: 'mat', rare: true, desc: 'Rare. A fur left by someone who never got out. Used to make a bed.' },
  // consumables
  flask:   { name: 'Water flask', kind: 'use', thirst: 40, key: 'T' },
  energy:  { name: 'Energy drink', kind: 'use', thirst: 20, stamina: 100, buff: 20, key: 'T' },
  beans:   { name: 'Canned beans', kind: 'use', hunger: 35, thirst: -4, key: 'R' },
  jerky:   { name: 'Jerky', kind: 'use', hunger: 25, thirst: -8, key: 'R' },
  glowcap: { name: 'Glowcap', kind: 'use', hunger: 12, thirst: 5, key: 'R' },
  stew:    { name: 'Mushroom stew', kind: 'use', hunger: 45, thirst: 10, key: 'R' },
  bandage: { name: 'Bandage', kind: 'use', hp: 25, key: 'H' },
  salve:   { name: 'Resin salve', kind: 'use', hp: 40, key: 'H' },
  medkit:  { name: 'Medkit', kind: 'use', hp: 60, key: 'H' },
  flare:   { name: 'Flare', kind: 'use', throw: true, key: 'G' },
  // hammers: hpMult makes your walls tougher, cd is time between builds, stun is the bash stun
  mallet:      { name: 'Wooden mallet', kind: 'hammer', tier: 0, hpMult: 1.0, cd: 0.6, stun: 0.8, desc: 'Builds barricades and stone walls' },
  copperhammer: { name: 'Copper hammer', kind: 'hammer', tier: 1, hpMult: 1.2, cd: 0.32, stun: 1.0, desc: 'Builds very fast, unlocks iron walls' },
  stonehammer: { name: 'Stonebreaker', kind: 'hammer', tier: 1, hpMult: 1.35, cd: 0.48, stun: 1.2, desc: 'Walls 35% tougher, unlocks iron walls' },
  warhammer:   { name: 'Iron warhammer', kind: 'hammer', tier: 2, hpMult: 1.7, cd: 0.38, stun: 1.8, desc: 'Walls 70% tougher, unlocks crystal walls' },
  amberhammer: { name: 'Amber hammer', kind: 'hammer', tier: 2, hpMult: 1.9, cd: 0.34, stun: 2.0, heal: 15, desc: 'Bashing it with this heals you, unlocks crystal and amber walls' },
  bonehammer:  { name: 'Bonecrusher', kind: 'hammer', tier: 1, hpMult: 1.25, cd: 0.45, stun: 3.2, desc: 'Bashes stun it for much longer' },
  obsidianmaul: { name: 'Obsidian maul', kind: 'hammer', tier: 3, hpMult: 2.1, cd: 0.3, stun: 2.4, quiet: true, desc: 'Unlocks obsidian walls, and building with it is quiet' },
  runehammer:  { name: 'Runic hammer', kind: 'hammer', tier: 3, hpMult: 2.4, cd: 0.28, stun: 2.6, desc: 'Walls built with it are nearly unbreakable' },
  titanhammer: { name: "Titan's hammer", kind: 'hammer', tier: 3, hpMult: 3.2, cd: 0.22, stun: 3.6, desc: 'Walls built with it are three times as tough' },
  // pickaxes: tier decides which rock you can dig, power is speed
  rustypick:   { name: 'Rusty pickaxe', kind: 'pick', tier: 1, power: 1.0, desc: 'Digs dirt and stone' },
  copperpick:  { name: 'Copper pickaxe', kind: 'pick', tier: 1, power: 1.6, desc: 'Digs dirt, stone and copper fast' },
  emberpick:   { name: 'Ember pick', kind: 'pick', tier: 3, power: 3.6, glow: true, desc: 'Digs anything but bedrock, and its glowing head lights the way' },
  ironpick:    { name: 'Iron pickaxe', kind: 'pick', tier: 2, power: 1.8, desc: 'Digs granite and iron veins' },
  goldpick:    { name: "Prospector's pick", kind: 'pick', tier: 2, power: 2.2, lucky: true, desc: 'Digs granite, and ore veins give extra ore' },
  crystalpick: { name: 'Crystal pickaxe', kind: 'pick', tier: 3, power: 3.0, desc: 'Digs anything but bedrock' },
  tunnelpick:  { name: "Tunneler's pick", kind: 'pick', tier: 3, power: 3.2, deep: true, desc: 'Digs anything but bedrock, two tiles at a time' },
  wraithpick:  { name: 'Wraithbone pick', kind: 'pick', tier: 3, power: 4.5, silent: true, desc: 'Fast and almost silent' },
  // wrenches: fix your walls with the "Fix wall" build. rep = how much of a wall one turn fixes, rf = how many times it can reinforce a wall
  wrench:       { name: 'Old wrench', kind: 'wrench', rep: 0.4, rf: 0, cd: 0.55, desc: 'Fixes your damaged walls' },
  ironwrench:   { name: 'Iron wrench', kind: 'wrench', rep: 0.7, rf: 2, cd: 0.45, desc: 'Fixes walls fast and reinforces them twice' },
  masterwrench: { name: "Master's wrench", kind: 'wrench', rep: 1, rf: 3, cd: 0.32, desc: 'Fixes a wall in one turn and reinforces it three times' },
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
  amberheart: { name: 'Amber heart', kind: 'relic', desc: 'Food and drink heal you a little too' },
  owlfeather: { name: 'Owl feather', kind: 'relic', desc: 'Your beam of light is much wider' },
  hushstone: { name: 'Hush stone', kind: 'relic', desc: 'Digging and building make half the noise' },
  ratskull: { name: 'Rat skull', kind: 'relic', desc: 'Shows food and water near you on your map' },
  // online relics: only found in a game with other players
  rope:     { name: 'Lifeline rope', kind: 'relic', online: true, desc: 'You get teammates back up twice as fast, and with more health' },
  hearth:   { name: 'Hearth stone', kind: 'relic', online: true, desc: 'You and teammates near you heal three times as fast' },
  kinlamp:  { name: 'Kin lantern', kind: 'relic', online: true, desc: 'Your light and the light of teammates near you reach 30% further' },
  soulbond: { name: 'Soul pendant', kind: 'relic', online: true, desc: 'Once, when you fall, you get back up by yourself' },
};
// weakest first: picking up a better one equips it (Z and X, or tapping them, switch between the ones you have)
const HAMMER_ORDER = ['mallet', 'copperhammer', 'stonehammer', 'bonehammer', 'warhammer', 'amberhammer', 'obsidianmaul', 'runehammer', 'titanhammer'];
const PICK_ORDER = ['rustypick', 'copperpick', 'ironpick', 'goldpick', 'crystalpick', 'emberpick', 'tunnelpick', 'wraithpick'];
const WRENCH_ORDER = ['wrench', 'ironwrench', 'masterwrench'];
// every tool and relic you can find, with how deep in the cave it usually lies (0 = start, 1 = the far end)
// (the online relics come last and are only in games with other players)
const UNIQUE_DEPTH = [
  ['wrench', 0.06], ['copperpick', 0.1], ['copperhammer', 0.12], ['stonehammer', 0.14], ['satchel', 0.24], ['ironwrench', 0.43], ['masterwrench', 0.84], ['hushstone', 0.26],
  ['bonehammer', 0.28], ['lung', 0.32], ['ironpick', 0.36], ['ratskull', 0.38], ['boots', 0.4],
  ['canteen', 0.45], ['compass', 0.49], ['owlfeather', 0.51], ['locket', 0.53], ['warhammer', 0.57], ['amberheart', 0.59], ['goldpick', 0.61], ['lamp', 0.64],
  ['bandolier', 0.67], ['amberhammer', 0.69], ['charm', 0.71], ['luckyclaw', 0.74], ['crystalpick', 0.78], ['obsidianmaul', 0.82], ['idol', 0.86], ['emberpick', 0.87],
  ['runehammer', 0.89], ['tunnelpick', 0.92], ['wraithpick', 0.95], ['titanhammer', 0.98],
  ['rope', 0.2], ['hearth', 0.35], ['kinlamp', 0.55], ['soulbond', 0.8],
];
const UNIQUE_ORDER = UNIQUE_DEPTH.map((u) => u[0]);
const CRATE_UNIQUE = 0.4; // chance a crate also holds a tool or relic you don't have
const USE_ORDER = ['flask', 'energy', 'beans', 'jerky', 'glowcap', 'stew', 'bandage', 'salve', 'medkit', 'flare'];

// ---------- what you can build ----------
// req = hammer tier needed. Keys 1-9, 0, -, =, B, V, N, J, K, L and U pick them. once = each player can only have one.
// fix = not a build: aim it at one of your walls to fix it with your wrench, or make a whole wall stronger
const BUILDS = [
  { id: 'b_wood', name: 'Barricade', tile: T.W_WOOD, cost: { wood: 3 }, req: 0 },
  { id: 'b_stone', name: 'Stone wall', tile: T.W_STONE, cost: { stone: 3 }, req: 0 },
  { id: 'b_iron', name: 'Iron wall', tile: T.W_IRON, cost: { iron: 2, stone: 1 }, req: 1 },
  { id: 'b_crystal', name: 'Crystal wall', tile: T.W_CRYSTAL, cost: { crystal: 2 }, req: 2 },
  { id: 'b_obsidian', name: 'Obsidian wall', tile: T.W_OBSIDIAN, cost: { obsidian: 2 }, req: 3 },
  { id: 'b_amber', name: 'Amber wall', tile: T.W_AMBER, cost: { amber: 2, resin: 1 }, req: 2, tip: 'When it smashes through amber, the resin holds it for a moment.' },
  { id: 'b_door', name: 'Door', tile: T.DOOR, cost: { wood: 3, iron: 1 }, req: 0, tip: 'You walk through it. It has to smash it.' },
  { id: 'b_torch', name: 'Torch', place: 'torch', cost: { wood: 1 }, req: 0 },
  { id: 'b_lantern', name: 'Lantern', place: 'lantern', cost: { copper: 2, resin: 1 }, req: 0, tip: 'A bright copper lantern. It slows it down over a wider area than a torch.' },
  { id: 'b_brazier', name: 'Brazier', place: 'brazier', cost: { stone: 2, coal: 2 }, req: 0, tip: 'A big fire. It hates going near it.' },
  { id: 'b_campfire', name: 'Campfire', place: 'campfire', cost: { wood: 4, stone: 2 }, req: 0, tip: 'Rest beside a campfire to heal faster.' },
  { id: 'b_trap', name: 'Spike trap', place: 'trap', cost: { iron: 1, wood: 1 }, req: 0 },
  { id: 'b_tar', name: 'Tar pit', place: 'tar', cost: { resin: 3 }, req: 0, tip: 'Sticky resin: anything that walks through it is slowed right down, you too.' },
  { id: 'b_bell', name: 'Alarm bell', place: 'bell', cost: { gold: 1, wood: 1 }, req: 0, tip: 'Rings when it comes near.' },
  { id: 'b_chime', name: 'Decoy chime', place: 'chime', cost: { copper: 1, bone: 2 }, req: 1, tip: 'It rings now and then and lures it away from you.' },
  { id: 'b_ward', name: 'Bone ward', place: 'ward', cost: { bone: 4, coal: 1 }, req: 1, tip: 'Shatters when it comes close and throws it back.' },
  { id: 'b_basin', name: 'Water basin', place: 'basin', cost: { stone: 4 }, req: 0, tip: 'Slowly fills with water to drink.' },
  { id: 'b_bed', name: 'Bed', place: 'bed', cost: { pelt: 2, silk: 3 }, req: 0, once: true, tip: 'Build with the bed chosen while aiming at your bed to pack it up and move it.' },
  { id: 'b_fix', name: 'Fix wall', fix: true, cost: {}, req: 0 },
];
// what it costs to reinforce a wall once with a good wrench (each time makes it 50% tougher)
const REINFORCE = { [T.W_WOOD]: { wood: 2 }, [T.W_STONE]: { stone: 2 }, [T.W_IRON]: { iron: 1 }, [T.W_CRYSTAL]: { crystal: 1 }, [T.W_OBSIDIAN]: { obsidian: 1 }, [T.W_AMBER]: { amber: 1 }, [T.DOOR]: { iron: 1 } };
// lights you build (and the camp's): how far they shine, how close it has to be before they slow it, and how much
const LIGHTS = {
  torch:    { r: 210, slow: 115, k: 0.6 },
  brazier:  { r: 320, slow: 170, k: 0.45 },
  lantern:  { r: 280, slow: 150, k: 0.55 },
  campfire: { r: 240, slow: 135, k: 0.5 },
};
const LIGHT_KINDS = ['torch', 'brazier', 'lantern', 'campfire'];
// a bed takes this much smashing; a broken bed drops what it was made of
const BED_HP = 260;

// ---------- difficulty ----------
// monsters = how many at the start, max = how many there can ever be, head = seconds before they wake,
// drain = how fast you get hungry and thirsty, mSpeed / mBreak = monster speed and wall smashing,
// pSpeed / pBreak = your speed and digging, critters = spiders and vampire bats, bright = no darkness
const MODES = {
  easy:    { name: 'Easy', monsters: 1, max: 1, head: 60, drain: 0.5, kit: true,
    desc: 'One monster that sleeps for a whole minute. You start with iron tools and iron, and get hungry and thirsty half as fast.' },
  medium:  { name: 'Medium', monsters: 1, max: 4, head: MONSTER_WAKE, drain: 1,
    desc: 'The normal game. One monster wakes up soon, and more come with time.' },
  hard:    { name: 'Hard', monsters: 2, max: 4, head: MONSTER_WAKE, drain: 1.6, critters: true,
    desc: 'Two monsters. Hunger and thirst hit you harder, and spiders and vampire bats lurk in the dark. They are scared of fire.' },
  extra:   { name: 'Extra hard', monsters: 3, max: 5, head: 0, drain: 1, mSpeed: 2, mBreak: 2,
    desc: 'Three monsters, awake from the very start, moving twice as fast and smashing walls twice as fast.' },
  party:   { name: 'Party', monsters: 1, max: 4, head: MONSTER_WAKE, drain: 1, mSpeed: 3, mBreak: 3, pSpeed: 3, pBreak: 3, bright: true,
    desc: 'No darkness. You and the monster move three times as fast and break things three times as fast.' },
  reverse: { name: 'Reverse', reverse: true, monsters: 0, max: 0, head: 0, drain: 0,
    desc: 'You are the monster and see everything. Hunt down the survivor before time runs out: follow it on your map, smash its walls, and get buffs as you hunt.' },
};
const MODE_ORDER = ['easy', 'medium', 'hard', 'extra', 'party', 'reverse'];
// reverse mode: how long you have, and the buffs you get instead of more monsters
const HUNT = { head: 8, limit: 300, every: 35, walk: 150, run: 262, dps: 230, bite: 34 };
const BUFFS = {
  frenzy:  { name: 'Frenzy', dur: 15, desc: 'you run 40% faster' },
  breaker: { name: 'Wall-breaker', dur: 20, desc: 'you smash walls three times as fast' },
  tireless: { name: 'Tireless', dur: 15, desc: 'you never run out of breath' },
  scent:   { name: 'Scent', dur: 20, desc: 'an arrow at your feet points to it' },
};

// ---------- the cave man's camp ----------
// a safe camp lit by fires: it never comes in, but the dry heat makes you hungry and thirsty fast
const CAMP = { r: 4.6, hunger: 2.7, thirst: 2.9, hurt: 3 };
// [item, how many, price in gold, chance it is on offer today]
const SHOP_STOCK = [
  ['flask', 2, 1, 1], ['beans', 2, 1, 1], ['jerky', 2, 1, 0.6], ['bandage', 2, 1, 0.7], ['medkit', 1, 2, 0.6], ['energy', 1, 1, 0.5],
  ['flare', 2, 1, 0.7], ['iron', 3, 1, 0.6], ['coal', 3, 1, 0.4], ['crystal', 2, 2, 0.4], ['obsidian', 2, 3, 0.35], ['silk', 1, 2, 0.6], ['pelt', 1, 2, 0.6],
  ['stew', 1, 1, 0.5], ['salve', 1, 1, 0.5], ['copper', 3, 1, 0.5], ['resin', 3, 1, 0.5], ['amber', 2, 2, 0.35],
];
// what the cave man may want: [item, how many, gold you get]; he asks for 3 of these at a time
const SHOP_BUY = [['bone', 4, 1], ['crystal', 2, 1], ['coal', 5, 1], ['iron', 4, 1], ['stone', 12, 1], ['wood', 10, 1], ['obsidian', 2, 1], ['copper', 5, 1], ['resin', 4, 1], ['amber', 2, 1]];
// every 2 minutes of play he lays out new things to sell and wants different things
const SHOP_EVERY = 120;
const KEEPER_LINES = [
  'Gold. I trade for gold.', 'They all come to my fire. None of them ever leave.', 'It will not come in here. But do not stay long.',
  'Bones? Bring me bones.', 'I found these on the ones who did not make it.', 'The fire eats the air. Go, before it eats you.',
];
const MATS = ['wood', 'stone', 'iron', 'crystal', 'coal', 'gold', 'copper', 'amber', 'resin', 'bone', 'obsidian', 'silk', 'pelt'];
// sleeping in your bed: how long it lasts on screen, and what a night costs you
const SLEEP = { dur: 5, hunger: 30, thirst: 35, need: 30, fast: 5 };
// a day passes every dayLen seconds of play, or with a night's sleep. On day 7 (after 6 days) a rescue
// ladder drops down somewhere in the caves: find it and hold USE on it to climb out
const RESCUE = { day: 7, dayLen: 240, climb: 1.5 };

// ---------- playing together online (see MULTIPLAYER) ----------
const MP_MAX = 6; // players in one game
// what the host can choose before the game starts
const MP_SETTINGS = {
  items: { label: 'When someone falls, their things', opts: [['keep', 'Stay with them'], ['drop', 'Drop on the ground'], ['give', 'Go to a teammate']] },
  revive: { label: 'Getting back up', opts: [['team', 'Teammates help up'], ['bed', 'Teammates or own bed'], ['off', 'No getting up']] },
  pvp: { label: 'Hitting each other', opts: [['off', 'Off'], ['on', 'On']] },
};
// reviving a teammate: hold USE beside them this long; they get up with this much health
const REVIVE = { time: 3, hp: 35, ropeHp: 60, bedAfter: 15, bedHp: 50, selfAfter: 6, selfHp: 40 };
// hitting another player with your hammer
const PVP = { dmg: 10, perTier: 3, cd: 0.8, push: 260 };
// Quick chat: only these lines can be sent, so nobody can type anything unkind.
// Keys 1-9, 0, - and = send them while the chat is open (C or Enter opens it).
const CHAT_LINES = ['Help!', 'Over here!', 'Run!', 'It is coming!', 'Follow me', 'Wait for me', 'I need food', 'I need water', 'I need healing', 'Found the ladder!', 'Thank you!', 'Good job!'];
const CHAT = { gap: 1.5, burst: 6, burstT: 20, show: 4.5 };
// player names are made from these words only (no typing): "Brave Mole", "Quiet Owl"...
const NAME_A = ['Brave', 'Quiet', 'Swift', 'Lucky', 'Sleepy', 'Bold', 'Clever', 'Tiny', 'Mighty', 'Gentle', 'Jolly', 'Sneaky', 'Dusty', 'Calm', 'Happy', 'Shy'];
const NAME_B = ['Mole', 'Bat', 'Badger', 'Fox', 'Owl', 'Newt', 'Beetle', 'Otter', 'Wolf', 'Hare', 'Lynx', 'Moth', 'Toad', 'Wren', 'Vole', 'Gecko'];
const nameOf = (n) => (Array.isArray(n) && NAME_A[n[0]] && NAME_B[n[1]] ? NAME_A[n[0]] + ' ' + NAME_B[n[1]] : 'Player');

// ---------- loot ----------
// [item, weight, count or [min,max]]
const LOOT_GROUND = [
  ['flask', 18, 1], ['beans', 9, 1], ['jerky', 10, 1], ['bandage', 9, 1], ['medkit', 3, 1],
  ['energy', 5, 1], ['flare', 7, 1], ['wood', 15, [2, 3]], ['stone', 8, [2, 3]], ['iron', 5, [1, 2]], ['crystal', 2, [1, 1]],
  ['coal', 6, [1, 2]], ['bone', 7, [1, 3]], ['gold', 5, [1, 2]], ['copper', 6, [1, 2]], ['resin', 6, [1, 2]], ['stew', 3, 1], ['salve', 3, 1],
];
const LOOT_CRATE = [
  ['flask', 16, 1], ['beans', 12, 1], ['jerky', 10, 1], ['bandage', 10, 1], ['medkit', 4, 1],
  ['energy', 6, 1], ['flare', 10, 1], ['wood', 10, [2, 4]], ['iron', 7, [1, 2]], ['crystal', 2, [1, 1]],
  ['coal', 6, [1, 3]], ['gold', 6, [1, 2]], ['bone', 4, [2, 3]], ['obsidian', 1, [1, 1]], ['silk', 2, [1, 1]], ['pelt', 1, [1, 1]],
  ['copper', 6, [1, 3]], ['resin', 6, [1, 3]], ['amber', 2, [1, 1]], ['stew', 5, 1], ['salve', 5, 1],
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
  'TURN BACK', 'THROW FIRE TO FOOL IT', 'BONES KEEP IT AWAY', 'IT FEARS THE BIG FIRES', 'RING THE BELL', 'IT CAME THROUGH THE WALL', 'HE WAS RIGHT THERE', 'DIG', 'NEVER SLEEP IN THE OPEN', 'IT COMES WHILE YOU SLEEP', 'SILK IN THE WEBS', 'FOLLOW THE FIRELIGHT', 'THE OLD MAN WANTS GOLD', 'DONT STAY BY HIS FIRE', 'MEND YOUR WALLS', 'HOLD ON 7 DAYS', 'THEY WILL SEND A LADDER', 'AMBER HOLDS IT',
];
