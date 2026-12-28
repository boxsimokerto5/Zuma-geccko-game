import * as THREE from 'three';
import { TempleTheme } from './types';

export interface LevelDef {
  id: string;
  name: string;
  theme: TempleTheme;
  frogPos: [number, number]; // x, z
  controlPoints: [number, number][]; // x, z from entrance gate -> exit pit / rope
  coinSpots: [number, number][];
  baseSpeed: number; // world units / sec
  introSpeed: number;
  colorsCount: number; // 4..6
  targetScore: number;
  targetMarbles: number;
  initialBurst: number;
  powerUpChance: number;
  isRescue?: boolean;
  chamberPos?: [number, number]; // x, z center of the wooden rescue chamber
  ropePos?: [number, number]; // x, z where the blade meets the boulder rope
}

export const JUNGLE_THEMES: Record<string, TempleTheme> = {
  meadow: {
    id: 'meadow',
    name: 'Padang Hijau',
    bgHex: '#235e28',
    fogHex: '#2c7032',
    floorBase: '#4da832',
    floorRing: '#6fd13d',
    floorAccent: '#d9c98f',
    grooveColor: 0x162b16,
    curbColor: 0x264f21,
    wallColor: 0x1f5220,
    goldColor: 0xf7b91c,
    rimLightColor: 0xb7ff80,
    keyLightColor: 0xfff5d4,
    hemiSkyColor: 0xb5ecff,
    hemiGroundColor: 0x2b6e24,
    foliagePrimary: 0x228228,
    foliageAccent: 0x4bbf34,
    flowerColor: 0xffe033,
  },
  sunnyGrove: {
    id: 'sunnyGrove',
    name: 'Rimba Cahaya',
    bgHex: '#1f5731',
    fogHex: '#26693b',
    floorBase: '#3f9940',
    floorRing: '#62bf49',
    floorAccent: '#e3cf96',
    grooveColor: 0x142619,
    curbColor: 0x204728,
    wallColor: 0x184726,
    goldColor: 0xf5b318,
    rimLightColor: 0x99ffa8,
    keyLightColor: 0xfff2cc,
    hemiSkyColor: 0xaeeaff,
    hemiGroundColor: 0x215c29,
    foliagePrimary: 0x19702d,
    foliageAccent: 0x3fad43,
    flowerColor: 0xffffff,
  },
  orchid: {
    id: 'orchid',
    name: 'Lembah Anggrek',
    bgHex: '#1e4e4a',
    fogHex: '#245e59',
    floorBase: '#2f8a6e',
    floorRing: '#49b58e',
    floorAccent: '#ead69c',
    grooveColor: 0x0f2420,
    curbColor: 0x1a473b,
    wallColor: 0x163d39,
    goldColor: 0xf7bd20,
    rimLightColor: 0x7ff5d4,
    keyLightColor: 0xfff3d6,
    hemiSkyColor: 0xb3f2ff,
    hemiGroundColor: 0x1b5947,
    foliagePrimary: 0x15614d,
    foliageAccent: 0x34a87e,
    flowerColor: 0xff7ac8,
  },
  goldenGlade: {
    id: 'goldenGlade',
    name: 'Taman Emas',
    bgHex: '#3c541f',
    fogHex: '#486325',
    floorBase: '#6ea832',
    floorRing: '#97cc3b',
    floorAccent: '#f2d98d',
    grooveColor: 0x1d2611,
    curbColor: 0x384d1a,
    wallColor: 0x2e4214,
    goldColor: 0xffbf1a,
    rimLightColor: 0xffe478,
    keyLightColor: 0xfff4cf,
    hemiSkyColor: 0xd4f0ff,
    hemiGroundColor: 0x45611a,
    foliagePrimary: 0x41781c,
    foliageAccent: 0x7abf2a,
    flowerColor: 0xffaa2b,
  },
  bamboo: {
    id: 'bamboo',
    name: 'Hutan Bambu',
    bgHex: '#1e4f28',
    fogHex: '#256131',
    floorBase: '#3c9638',
    floorRing: '#60bd46',
    floorAccent: '#e6d395',
    grooveColor: 0x132613,
    curbColor: 0x234a20,
    wallColor: 0x17401f,
    goldColor: 0xf5b81d,
    rimLightColor: 0xa6ff8c,
    keyLightColor: 0xfff5d6,
    hemiSkyColor: 0xb8f0ff,
    hemiGroundColor: 0x205926,
    foliagePrimary: 0x257828,
    foliageAccent: 0x58bd3e,
    flowerColor: 0xfff176,
  },
  sunTemple: {
    id: 'sunTemple',
    name: 'Puncak Scarab',
    bgHex: '#2b5220',
    fogHex: '#336126',
    floorBase: '#569e31',
    floorRing: '#7dc940',
    floorAccent: '#f2c95c',
    grooveColor: 0x1a2612,
    curbColor: 0x2e4a1c,
    wallColor: 0x224216,
    goldColor: 0xffc11a,
    rimLightColor: 0xffdf78,
    keyLightColor: 0xfff3cc,
    hemiSkyColor: 0xc2ecff,
    hemiGroundColor: 0x33631d,
    foliagePrimary: 0x2f751d,
    foliageAccent: 0x62b82a,
    flowerColor: 0xff6b57,
  },
};

// Classic winding jungle tracks (modeled cleanly after Screenshot 2!)
export const LEVELS: LevelDef[] = [
  {
    id: 'meadow-classic',
    name: 'Padang Hijau',
    theme: JUNGLE_THEMES.meadow,
    frogPos: [-0.2, 0.2],
    // Vertical-friendly concentric loop winding gracefully around the golden scarab!
    controlPoints: [
      [8.2, -5.8],
      [9.4, -2.0],
      [9.6, 2.8],
      [8.2, 6.2],
      [3.8, 7.0],
      [-1.8, 6.8],
      [-6.8, 6.0],
      [-9.5, 2.8],
      [-9.5, -2.4],
      [-7.2, -6.2],
      [-2.0, -6.9],
      [3.5, -6.2],
      [6.2, -3.2],
      [6.2, 1.4],
      [4.2, 4.4],
      [-0.8, 4.8],
      [-5.2, 3.8],
      [-6.6, 0.2],
      [-5.8, -3.8],
      [-2.2, -4.6],
      [2.2, -3.8],
      [3.6, -1.0],
    ],
    coinSpots: [
      [-8.0, -5.8],
      [7.8, 5.8],
      [-3.5, 2.2],
      [2.8, 2.0],
    ],
    baseSpeed: 1.45,
    introSpeed: 11.2,
    colorsCount: 4,
    targetScore: 1000,
    targetMarbles: 34,
    initialBurst: 16,
    powerUpChance: 0.095,
  },
  {
    id: 'sunny-grove',
    name: 'Rimba Cahaya',
    theme: JUNGLE_THEMES.sunnyGrove,
    frogPos: [0, 0.3],
    controlPoints: [
      [-9.4, -5.8],
      [-4.2, -6.6],
      [2.0, -6.6],
      [7.6, -5.4],
      [9.8, -1.6],
      [9.2, 3.2],
      [6.2, 6.6],
      [0.6, 7.0],
      [-5.2, 6.2],
      [-9.2, 3.4],
      [-9.2, -0.8],
      [-6.2, -3.5],
      [-1.0, -3.9],
      [4.4, -3.2],
      [6.5, -0.2],
      [5.2, 3.0],
      [0.8, 4.1],
      [-3.8, 3.4],
    ],
    coinSpots: [
      [8.6, -4.8],
      [-8.6, 5.2],
      [3.8, -1.4],
      [-3.6, 0.8],
    ],
    baseSpeed: 1.62,
    introSpeed: 12.0,
    colorsCount: 4,
    targetScore: 1400,
    targetMarbles: 42,
    initialBurst: 18,
    powerUpChance: 0.095,
  },
  {
    id: 'orchid-valley',
    name: 'Lembah Anggrek',
    theme: JUNGLE_THEMES.orchid,
    frogPos: [0, 0.1],
    controlPoints: [
      [9.5, 5.4],
      [9.6, 0.2],
      [8.8, -4.8],
      [4.6, -6.8],
      [-1.6, -6.8],
      [-7.4, -5.6],
      [-9.8, -1.6],
      [-9.2, 3.6],
      [-5.8, 6.6],
      [0.2, 7.0],
      [5.4, 5.2],
      [6.8, 1.4],
      [5.8, -2.6],
      [2.0, -4.3],
      [-2.8, -4.0],
      [-6.0, -1.8],
      [-6.2, 2.0],
      [-3.0, 4.2],
      [1.8, 4.0],
    ],
    coinSpots: [
      [-8.8, -5.2],
      [8.2, 6.0],
      [-3.0, 1.0],
      [3.0, -1.0],
    ],
    baseSpeed: 1.78,
    introSpeed: 12.6,
    colorsCount: 5,
    targetScore: 1800,
    targetMarbles: 50,
    initialBurst: 20,
    powerUpChance: 0.1,
  },
  {
    id: 'golden-glade',
    name: 'Taman Emas',
    theme: JUNGLE_THEMES.goldenGlade,
    frogPos: [0, 0.2],
    controlPoints: [
      [-9.6, 5.6],
      [-5.0, 6.8],
      [1.2, 6.8],
      [7.0, 5.8],
      [9.8, 2.0],
      [9.6, -3.2],
      [6.4, -6.6],
      [0.4, -7.0],
      [-5.8, -6.4],
      [-9.6, -3.0],
      [-9.2, 1.4],
      [-5.8, 3.9],
      [-0.4, 4.2],
      [4.8, 3.2],
      [6.8, -0.4],
      [5.2, -3.8],
      [0.4, -4.4],
      [-4.2, -3.4],
      [-6.0, -0.2],
    ],
    coinSpots: [
      [8.8, -5.8],
      [-8.8, 5.8],
      [3.2, 1.2],
      [-3.2, -1.2],
    ],
    baseSpeed: 1.94,
    introSpeed: 13.0,
    colorsCount: 5,
    targetScore: 2200,
    targetMarbles: 58,
    initialBurst: 22,
    powerUpChance: 0.1,
  },
  {
    id: 'bamboo-forest',
    name: 'Hutan Bambu',
    theme: JUNGLE_THEMES.bamboo,
    frogPos: [0.2, 0.0],
    controlPoints: [
      [9.4, -5.6],
      [4.6, -6.8],
      [-1.4, -6.8],
      [-7.2, -5.6],
      [-9.8, -1.8],
      [-9.6, 3.2],
      [-6.4, 6.6],
      [-0.6, 7.0],
      [5.4, 6.2],
      [9.4, 3.0],
      [9.4, -1.0],
      [6.4, -3.6],
      [1.2, -4.0],
      [-4.2, -3.4],
      [-6.6, -0.4],
      [-5.2, 3.2],
      [-0.6, 4.2],
      [4.2, 3.0],
    ],
    coinSpots: [
      [-8.8, -5.8],
      [8.8, 5.6],
      [-3.6, 1.0],
      [3.8, -1.2],
    ],
    baseSpeed: 2.1,
    introSpeed: 13.5,
    colorsCount: 5,
    targetScore: 2600,
    targetMarbles: 64,
    initialBurst: 24,
    powerUpChance: 0.105,
  },
  {
    id: 'scarab-peak',
    name: 'Puncak Scarab',
    theme: JUNGLE_THEMES.sunTemple,
    frogPos: [0, 0.15],
    controlPoints: [
      [-9.6, -5.4],
      [-9.8, 0.2],
      [-8.4, 5.4],
      [-3.8, 7.0],
      [2.2, 7.0],
      [7.8, 5.6],
      [10.0, 1.2],
      [9.2, -4.0],
      [5.2, -6.8],
      [-1.0, -6.8],
      [-6.4, -5.2],
      [-7.0, -1.2],
      [-5.8, 2.8],
      [-1.6, 4.4],
      [3.4, 4.0],
      [6.4, 1.6],
      [6.0, -2.4],
      [2.4, -4.2],
      [-2.2, -3.8],
      [-3.8, -1.0],
    ],
    coinSpots: [
      [8.8, -5.6],
      [-8.6, 5.6],
      [2.4, 1.4],
      [-2.4, -1.4],
    ],
    baseSpeed: 2.25,
    introSpeed: 14.0,
    colorsCount: 6,
    targetScore: 3000,
    targetMarbles: 70,
    initialBurst: 26,
    powerUpChance: 0.11,
  },
];

// Dedicated Rescue / Adventure Mode stages inspired directly by Screenshot 1!
// The explorer stands in a wooden frame on the left while a heavy boulder hangs
// from a rope stretching straight up to the top rail. The front marble carries a
// gleaming steel knife blade racing toward the rope!
export const RESCUE_LEVELS: LevelDef[] = [
  {
    id: 'rescue-1',
    name: 'Jebakan Batu I',
    theme: JUNGLE_THEMES.meadow,
    frogPos: [3.4, -0.35],
    chamberPos: [-5.6, 0.35],
    ropePos: [-5.6, -6.8],
    isRescue: true,
    controlPoints: [
      [-10.2, 6.2],
      [-5.6, 6.8],
      [-0.4, 6.8],
      [5.2, 6.8],
      [9.0, 6.6],
      [9.8, 4.6],
      [9.8, 0.6],
      [9.8, -3.4],
      [9.6, -6.2],
      [6.8, -6.8],
      [2.2, -6.8],
      [-2.5, -6.8], // Blade tip meets the frayed rope right here!
    ],
    coinSpots: [
      [7.4, -3.6],
      [7.2, 4.0],
      [-0.2, 4.4],
    ],
    baseSpeed: 1.05,
    introSpeed: 9.5,
    colorsCount: 3,
    targetScore: 900,
    targetMarbles: 26,
    initialBurst: 16,
    powerUpChance: 0.11,
  },
  {
    id: 'rescue-2',
    name: 'Jebakan Batu II',
    theme: JUNGLE_THEMES.sunnyGrove,
    frogPos: [3.3, -0.35],
    chamberPos: [-5.6, 0.35],
    ropePos: [-5.6, -6.8],
    isRescue: true,
    controlPoints: [
      [-10.2, 6.2],
      [-5.6, 6.8],
      [-0.2, 6.8],
      [5.6, 6.8],
      [9.2, 6.6],
      [9.8, 4.4],
      [9.8, 0.2],
      [9.8, -3.6],
      [9.4, -6.3],
      [6.4, -6.8],
      [1.8, -6.8],
      [-2.5, -6.8],
    ],
    coinSpots: [
      [7.4, -3.4],
      [7.0, 4.2],
      [-0.6, 4.6],
    ],
    baseSpeed: 1.22,
    introSpeed: 10.2,
    colorsCount: 4,
    targetScore: 1200,
    targetMarbles: 34,
    initialBurst: 18,
    powerUpChance: 0.105,
  },
  {
    id: 'rescue-3',
    name: 'Jebakan Anggrek',
    theme: JUNGLE_THEMES.orchid,
    frogPos: [3.2, -0.35],
    chamberPos: [-5.6, 0.35],
    ropePos: [-5.6, -6.8],
    isRescue: true,
    controlPoints: [
      [-10.2, 6.1],
      [-5.2, 6.8],
      [0.4, 6.8],
      [6.2, 6.8],
      [9.4, 6.2],
      [9.9, 3.6],
      [9.9, -1.0],
      [9.7, -4.6],
      [8.8, -6.5],
      [5.2, -6.8],
      [1.0, -6.8],
      [-2.5, -6.8],
    ],
    coinSpots: [
      [7.2, 4.2],
      [7.2, -3.8],
      [-0.6, 4.5],
    ],
    baseSpeed: 1.38,
    introSpeed: 10.8,
    colorsCount: 4,
    targetScore: 1500,
    targetMarbles: 42,
    initialBurst: 20,
    powerUpChance: 0.105,
  },
  {
    id: 'rescue-4',
    name: 'Tali Emas',
    theme: JUNGLE_THEMES.goldenGlade,
    frogPos: [3.2, -0.35],
    chamberPos: [-5.6, 0.35],
    ropePos: [-5.6, -6.8],
    isRescue: true,
    controlPoints: [
      [-10.2, 6.2],
      [-5.2, 6.8],
      [0.2, 6.8],
      [5.8, 6.8],
      [9.2, 6.4],
      [9.9, 3.8],
      [9.9, -0.6],
      [9.8, -4.2],
      [9.0, -6.4],
      [5.6, -6.8],
      [1.2, -6.8],
      [-2.5, -6.8],
    ],
    coinSpots: [
      [7.2, 4.0],
      [7.0, -3.6],
      [-0.8, 4.6],
    ],
    baseSpeed: 1.54,
    introSpeed: 11.4,
    colorsCount: 5,
    targetScore: 1850,
    targetMarbles: 48,
    initialBurst: 22,
    powerUpChance: 0.11,
  },
];

export interface TrackLUT {
  curve: THREE.CatmullRomCurve3;
  length: number;
  samples: number;
  points: THREE.Vector3[];
  tangents: THREE.Vector3[];
  distances: number[];
  sampleAt(dist: number, outPos: THREE.Vector3, outTan?: THREE.Vector3): void;
}

export function createTrackLUT(controlPoints: [number, number][]): TrackLUT {
  const vectors = controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.45);
  const samples = 600;
  const rawPts = curve.getSpacedPoints(samples);
  const points: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const distances: number[] = [0];

  let total = 0;
  for (let i = 0; i < rawPts.length; i++) {
    points.push(rawPts[i].clone());
    if (i > 0) {
      total += rawPts[i].distanceTo(rawPts[i - 1]);
      distances.push(total);
    }
  }

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    tangents.push(new THREE.Vector3().subVectors(next, prev).normalize());
  }

  function sampleAt(dist: number, outPos: THREE.Vector3, outTan?: THREE.Vector3): void {
    if (dist <= 0) {
      outPos.copy(points[0]);
      if (outTan) outTan.copy(tangents[0]);
      return;
    }
    if (dist >= total) {
      outPos.copy(points[points.length - 1]);
      if (outTan) outTan.copy(tangents[points.length - 1]);
      return;
    }

    let lo = 0;
    let hi = distances.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (distances[mid] <= dist) lo = mid;
      else hi = mid;
    }
    const segLen = Math.max(0.00001, distances[hi] - distances[lo]);
    const alpha = (dist - distances[lo]) / segLen;
    outPos.lerpVectors(points[lo], points[hi], alpha);
    if (outTan) {
      outTan.lerpVectors(tangents[lo], tangents[hi], alpha).normalize();
    }
  }

  return {
    curve,
    length: total,
    samples,
    points,
    tangents,
    distances,
    sampleAt,
  };
}
