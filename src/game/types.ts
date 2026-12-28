export type GameMode = 'rescue' | 'arcade' | 'gauntlet';

export type DifficultyId = 'easy' | 'medium' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  desc: string;
  speedMul: number;
  colorOffset: number;
  lives: number;
  targetMul: number;
  powerUpBonus: number;
  scoreMul: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Mudah',
    desc: 'Santai · 5 nyawa',
    speedMul: 0.72,
    colorOffset: -1,
    lives: 5,
    targetMul: 0.75,
    powerUpBonus: 0.045,
    scoreMul: 0.85,
  },
  medium: {
    id: 'medium',
    label: 'Sedang',
    desc: 'Klasik · 3 nyawa',
    speedMul: 1.0,
    colorOffset: 0,
    lives: 3,
    targetMul: 1.0,
    powerUpBonus: 0,
    scoreMul: 1.0,
  },
  hard: {
    id: 'hard',
    label: 'Berat',
    desc: 'Cepat · 2 nyawa',
    speedMul: 1.32,
    colorOffset: 1,
    lives: 2,
    targetMul: 1.25,
    powerUpBonus: -0.025,
    scoreMul: 1.5,
  },
};

export type GamePhase =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type PowerUpType = 'none' | 'bomb' | 'reverse' | 'slow' | 'accuracy';

export type MusicTrack = 'chill' | 'intense' | 'off';

export interface MarbleColorDef {
  id: number;
  name: string;
  hex: string;
  colorInt: number;
  darkHex: string;
  accentHex: string;
  symbolHex: string;
  emissiveInt: number;
}

// Rich, deep, high-saturation jewel sunburst marbles matching the bright jungle style
export const MARBLE_COLORS: MarbleColorDef[] = [
  {
    id: 0,
    name: 'Merah',
    hex: '#e01616',
    colorInt: 0xe01616,
    darkHex: '#660303',
    accentHex: '#ff5247',
    symbolHex: '#4f0202',
    emissiveInt: 0x540404,
  },
  {
    id: 1,
    name: 'Biru',
    hex: '#0b63e5',
    colorInt: 0x0b63e5,
    darkHex: '#032061',
    accentHex: '#4da0ff',
    symbolHex: '#02174a',
    emissiveInt: 0x041e5e,
  },
  {
    id: 2,
    name: 'Kuning',
    hex: '#f5b301',
    colorInt: 0xf5b301,
    darkHex: '#7d4d00',
    accentHex: '#ffe14d',
    symbolHex: '#593300',
    emissiveInt: 0x4f3200,
  },
  {
    id: 3,
    name: 'Hijau',
    hex: '#10ad2c',
    colorInt: 0x10ad2c,
    darkHex: '#044210',
    accentHex: '#4ce05f',
    symbolHex: '#02300b',
    emissiveInt: 0x033b0d,
  },
  {
    id: 4,
    name: 'Ungu',
    hex: '#9222eb',
    colorInt: 0x9222eb,
    darkHex: '#390566',
    accentHex: '#c66bff',
    symbolHex: '#26034a',
    emissiveInt: 0x310459,
  },
  {
    id: 5,
    name: 'Putih',
    hex: '#dfe8f2',
    colorInt: 0xdfe8f2,
    darkHex: '#667a94',
    accentHex: '#ffffff',
    symbolHex: '#314155',
    emissiveInt: 0x1c2530,
  },
];

export const BALL_RADIUS = 0.68;
export const BALL_DIAMETER = BALL_RADIUS * 2;
export const TRACK_Y = BALL_RADIUS + 0.04;

export interface TempleTheme {
  id: string;
  name: string;
  bgHex: string;
  fogHex: string;
  floorBase: string;
  floorRing: string;
  floorAccent: string;
  grooveColor: number;
  curbColor: number;
  wallColor: number;
  goldColor: number;
  rimLightColor: number;
  keyLightColor: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  foliagePrimary: number;
  foliageAccent: number;
  flowerColor: number;
}

export interface ScorePopup {
  id: number;
  text: string;
  subText?: string;
  x: number;
  y: number;
  color: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  difficulty: DifficultyId;
  levelIndex: number;
  levelNumber: number;
  levelName: string;
  totalLevels: number;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  progress: number; // 0..1
  starsEarned: number; // 0..3
  chargeProgress: number; // 0..1 top-right bonus gauge
  isZuma: boolean;
  dangerLevel: number; // 0..1
  ropeHealth: number; // 1..0 for Rescue mode (distance left before knife cuts!)
  rescueOutcome: 'none' | 'saved' | 'crushed';
  combo: number;
  bestCombo: number;
  clearedCount: number;
  coinsHit: number;
  levelBonus: number;
  slowTimer: number;
  accuracyTimer: number;
  reverseTimer: number;
  muted: boolean;
  musicTrack: MusicTrack;
  bannerText: string | null;
  bannerKey: number;
  nextColorId: number;
  currentColorId: number;
  canSwap: boolean;
  popups: ScorePopup[];
  webglError: string | null;
}

export const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE',
  mode: 'rescue',
  difficulty: 'medium',
  levelIndex: 0,
  levelNumber: 1,
  levelName: 'Lembah Pisau',
  totalLevels: 6,
  score: 0,
  highScore: 0,
  lives: 3,
  maxLives: 3,
  progress: 0,
  starsEarned: 0,
  chargeProgress: 0,
  isZuma: false,
  dangerLevel: 0,
  ropeHealth: 1,
  rescueOutcome: 'none',
  combo: 0,
  bestCombo: 0,
  clearedCount: 0,
  coinsHit: 0,
  levelBonus: 0,
  slowTimer: 0,
  accuracyTimer: 0,
  reverseTimer: 0,
  muted: false,
  musicTrack: 'chill',
  bannerText: null,
  bannerKey: 0,
  nextColorId: 0,
  currentColorId: 1,
  canSwap: true,
  popups: [],
  webglError: null,
};
