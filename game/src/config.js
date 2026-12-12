// Frostbite Peaks: configuration for six seeded mountain mazes.
// One job: level sizes, palette, tuning numbers and nothing else.
export const LEVELS = [
  { name: 'Base Camp', cols: 11, rows: 11, seed: 6011, crystals: 3, campfires: 1, rockChance: 0.52, par: 13 },
  { name: 'Pine Ridge', cols: 13, rows: 13, seed: 6012, crystals: 3, campfires: 2, rockChance: 0.56, par: 12 },
  { name: 'Frozen Falls', cols: 15, rows: 15, seed: 6013, crystals: 4, campfires: 2, rockChance: 0.58, par: 29 },
  { name: 'Whiteout Pass', cols: 17, rows: 17, seed: 6014, crystals: 4, campfires: 2, rockChance: 0.60, par: 25 },
  { name: 'Glacier Wall', cols: 19, rows: 19, seed: 6015, crystals: 5, campfires: 3, rockChance: 0.60, par: 15 },
  { name: 'Summit of Frostbite', cols: 21, rows: 21, seed: 6016, crystals: 5, campfires: 3, rockChance: 0.62, par: 29 },
];

export const PALETTE = {
  skyTop: '#7fb6e8',
  skyBottom: '#dcefff',
  iceFloor: '#cfe9f7',
  iceFloorAlt: '#bfe0f4',
  iceLine: '#9fcbe8',
  rock: '#3d4a63',
  rockTop: '#5a6c8c',
  snowCap: '#f4faff',
  pine: '#1f5c46',
  pineDark: '#143d2f',
  player: '#e8452c',
  playerTrim: '#ffffff',
  exitGlow: '#ffd23f',
  exitDoor: '#2e7d4f',
  crystal: '#37c8e8',
  campfire: '#ff7a1a',
  blizzard: '#eaf6ff',
  text: '#16233a',
  panel: '#f2f8fd',
  panelEdge: '#b9d4e8',
};

export const TUNING = {
  warmthMax: 100,
  warmthDrainPerSecond: 0.55,
  warmthDrainBlizzard: 1.35,
  warmthPerSlide: 1.0,
  warmthCampfire: 100,
  warmthRespawn: 62,
  frostbitePenaltySeconds: 15,
  hintPenaltySeconds: 6,
  blizzardCycleSeconds: 16,
  blizzardLengthSeconds: 5,
  slideMsPerCell: 42,
  slideMsMin: 130,
  slideMsMax: 520,
  exploreRadius: 2,
  clickSlideDelayMs: 150,
};
