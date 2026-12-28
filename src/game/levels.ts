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
  pathStyle?: 'angular' | 'smooth';
  cornerRadius?: number;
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

// Classic winding jungle tracks — every stage has a distinct angular zig-zag, serpentine, or maze layout!
export const LEVELS: LevelDef[] = [
  {
    id: 'meadow-classic',
    name: 'Padang Hijau',
    theme: JUNGLE_THEMES.meadow,
    frogPos: [0.0, 0.2],
    pathStyle: 'angular',
    cornerRadius: 1.45,
    // Crisp rectangular square-spiral winding inward around the golden scarab!
    controlPoints: [
      [9.6, -6.4],
      [9.6, 6.6],
      [-9.6, 6.6],
      [-9.6, -6.4],
      [6.4, -6.4],
      [6.4, 3.8],
      [-6.4, 3.8],
      [-6.4, -3.6],
      [3.4, -3.6],
      [3.4, -0.4],
    ],
    coinSpots: [
      [-8.0, -5.0],
      [8.0, 5.0],
      [-4.8, 2.2],
      [4.6, 2.0],
    ],
    baseSpeed: 1.45,
    introSpeed: 11.2,
    colorsCount: 4,
    targetScore: 1500,
    targetMarbles: 50,
    initialBurst: 22,
    powerUpChance: 0.095,
  },
  {
    id: 'sunny-grove',
    name: 'Rimba Cahaya',
    theme: JUNGLE_THEMES.sunnyGrove,
    frogPos: [0.0, 3.2],
    pathStyle: 'angular',
    cornerRadius: 1.35,
    // Wide horizontal S-serpentine zig-zagging across the ancient mossy pillars!
    controlPoints: [
      [-9.6, -6.6],
      [9.6, -6.6],
      [9.6, -3.6],
      [-9.6, -3.6],
      [-9.6, -0.6],
      [9.6, -0.6],
      [9.6, 3.6],
      [5.6, 3.6],
      [5.6, 6.6],
      [-5.6, 6.6],
    ],
    coinSpots: [
      [7.6, -5.1],
      [-7.6, -2.1],
      [7.6, 1.5],
      [-3.2, 5.1],
    ],
    baseSpeed: 1.62,
    introSpeed: 12.0,
    colorsCount: 4,
    targetScore: 2000,
    targetMarbles: 60,
    initialBurst: 26,
    powerUpChance: 0.095,
  },
  {
    id: 'orchid-valley',
    name: 'Lembah Anggrek',
    theme: JUNGLE_THEMES.orchid,
    frogPos: [0.0, 0.2],
    pathStyle: 'angular',
    cornerRadius: 1.35,
    // Twin-wing vertical zig-zag snaking up & down beside the turquoise pools!
    controlPoints: [
      [-9.6, 6.4],
      [-9.6, -6.6],
      [-6.2, -6.6],
      [-6.2, 4.0],
      [-3.6, 4.0],
      [-3.6, 6.6],
      [9.6, 6.6],
      [9.6, -6.6],
      [6.2, -6.6],
      [6.2, 3.8],
      [3.6, 3.8],
    ],
    coinSpots: [
      [-7.9, -2.8],
      [-4.8, 5.2],
      [7.9, -2.8],
      [3.8, 1.6],
    ],
    baseSpeed: 1.78,
    introSpeed: 12.6,
    colorsCount: 5,
    targetScore: 2500,
    targetMarbles: 70,
    initialBurst: 28,
    powerUpChance: 0.1,
  },
  {
    id: 'golden-glade',
    name: 'Taman Emas',
    theme: JUNGLE_THEMES.goldenGlade,
    frogPos: [-1.0, 0.2],
    pathStyle: 'angular',
    cornerRadius: 1.3,
    // Stepped temple key-maze zig-zagging cleanly around golden ruins!
    controlPoints: [
      [9.6, -6.4],
      [9.6, 6.4],
      [3.2, 6.4],
      [3.2, 3.8],
      [6.8, 3.8],
      [6.8, -3.6],
      [3.0, -3.6],
      [3.0, -6.4],
      [-9.6, -6.4],
      [-9.6, 6.4],
      [-5.8, 6.4],
      [-5.8, -3.2],
      [-3.8, -3.2],
    ],
    coinSpots: [
      [8.2, 0.2],
      [4.8, 5.1],
      [-7.7, 0.8],
      [-4.8, -4.8],
    ],
    baseSpeed: 1.94,
    introSpeed: 13.0,
    colorsCount: 5,
    targetScore: 3000,
    targetMarbles: 78,
    initialBurst: 30,
    powerUpChance: 0.1,
  },
  {
    id: 'bamboo-forest',
    name: 'Hutan Bambu',
    theme: JUNGLE_THEMES.bamboo,
    frogPos: [0.0, -0.1],
    pathStyle: 'angular',
    cornerRadius: 1.25,
    // Sharp double-bracket corridor winding cleanly through emerald bamboo!
    controlPoints: [
      [-9.8, -5.6],
      [-6.0, -5.6],
      [-6.0, -6.8],
      [6.0, -6.8],
      [6.0, -5.6],
      [9.8, -5.6],
      [9.8, 5.8],
      [6.0, 5.8],
      [6.0, 6.8],
      [-6.0, 6.8],
      [-6.0, 5.8],
      [-9.8, 5.8],
      [-9.8, 1.4],
      [-6.4, 1.4],
      [-6.4, -3.6],
      [6.4, -3.6],
      [6.4, 3.4],
      [-2.8, 3.4],
    ],
    coinSpots: [
      [-7.8, -2.6],
      [7.8, 2.6],
      [0.2, -5.2],
      [0.2, 5.1],
    ],
    baseSpeed: 2.1,
    introSpeed: 13.5,
    colorsCount: 5,
    targetScore: 3500,
    targetMarbles: 86,
    initialBurst: 32,
    powerUpChance: 0.105,
  },
  {
    id: 'scarab-peak',
    name: 'Puncak Scarab',
    theme: JUNGLE_THEMES.sunTemple,
    frogPos: [0.0, 0.2],
    pathStyle: 'angular',
    cornerRadius: 1.25,
    // Grand Egyptian key-pattern oasis labyrinth!
    controlPoints: [
      [-9.8, 6.6],
      [-6.2, 6.6],
      [-6.2, 3.8],
      [-9.8, 3.8],
      [-9.8, -6.6],
      [9.8, -6.6],
      [9.8, -3.4],
      [6.2, -3.4],
      [6.2, 3.8],
      [9.8, 3.8],
      [9.8, 6.6],
      [-2.8, 6.6],
      [-2.8, 4.0],
      [3.4, 4.0],
      [3.4, -3.6],
      [-3.4, -3.6],
      [-3.4, 0.6],
    ],
    coinSpots: [
      [-8.0, 5.2],
      [8.0, -5.0],
      [8.0, 5.2],
      [-4.8, -1.2],
    ],
    baseSpeed: 2.25,
    introSpeed: 14.0,
    colorsCount: 6,
    targetScore: 4000,
    targetMarbles: 94,
    initialBurst: 34,
    powerUpChance: 0.11,
  },
];

// Dedicated Rescue / Adventure Mode stages — trap lifted high near the top HUD so ropes stay short & tense,
// routes wind generously from lower-left all the way up to the top blade, and marble streams last much longer!
export const RESCUE_LEVELS: LevelDef[] = [
  {
    id: 'rescue-1',
    name: 'Padang Batu I',
    theme: JUNGLE_THEMES.meadow,
    frogPos: [2.8, -2.8],
    chamberPos: [-5.6, -4.6],
    ropePos: [-5.6, -12.0],
    isRescue: true,
    pathStyle: 'angular',
    cornerRadius: 1.35,
    // Grand tall U-switchback weaving under the raised trap up to the short hanging rope!
    controlPoints: [
      [-8.6, 10.2],
      [9.4, 10.2],
      [9.4, 6.2],
      [-8.6, 6.2],
      [-8.6, 2.2],
      [9.4, 2.2],
      [9.4, -12.0],
      [-2.5, -12.0],
    ],
    coinSpots: [
      [7.4, -6.2],
      [7.2, 4.2],
      [-4.2, 8.2],
      [2.6, 2.2],
    ],
    baseSpeed: 1.25,
    introSpeed: 11.2,
    colorsCount: 3,
    targetScore: 1800,
    targetMarbles: 54,
    initialBurst: 26,
    powerUpChance: 0.11,
  },
  {
    id: 'rescue-2',
    name: 'Rimba Tangga',
    theme: JUNGLE_THEMES.sunnyGrove,
    frogPos: [2.4, -2.8],
    chamberPos: [-5.6, -4.6],
    ropePos: [-5.6, -12.0],
    isRescue: true,
    pathStyle: 'angular',
    cornerRadius: 1.2,
    // Stepped angular staircase weaving through the lower & upper mossy temple!
    controlPoints: [
      [-8.6, 10.4],
      [-1.8, 10.4],
      [-1.8, 7.6],
      [5.0, 7.6],
      [5.0, 10.4],
      [9.4, 10.4],
      [9.4, 5.2],
      [-8.6, 5.2],
      [-8.6, 2.2],
      [6.4, 2.2],
      [6.4, -1.6],
      [9.4, -1.6],
      [9.4, -6.2],
      [6.6, -6.2],
      [6.6, -12.0],
      [-2.5, -12.0],
    ],
    coinSpots: [
      [8.0, 3.6],
      [7.9, -4.0],
      [-4.4, 3.7],
      [1.8, 9.0],
    ],
    baseSpeed: 1.4,
    introSpeed: 11.8,
    colorsCount: 4,
    targetScore: 2200,
    targetMarbles: 64,
    initialBurst: 30,
    powerUpChance: 0.105,
  },
  {
    id: 'rescue-3',
    name: 'Lembah Anggrek',
    theme: JUNGLE_THEMES.orchid,
    frogPos: [2.0, -2.8],
    chamberPos: [-5.6, -4.6],
    ropePos: [-5.6, -12.0],
    isRescue: true,
    pathStyle: 'angular',
    cornerRadius: 1.15,
    // Tall serpentine double S-bend climbing up the orchid sanctuary!
    controlPoints: [
      [-8.6, 10.4],
      [9.4, 10.4],
      [9.4, 6.8],
      [-8.6, 6.8],
      [-8.6, 3.2],
      [9.4, 3.2],
      [9.4, -0.4],
      [6.2, -0.4],
      [6.2, -4.0],
      [9.4, -4.0],
      [9.4, -7.8],
      [6.2, -7.8],
      [6.2, -12.0],
      [-2.5, -12.0],
    ],
    coinSpots: [
      [7.8, 8.6],
      [7.8, -2.2],
      [7.8, -9.8],
      [-3.8, 5.0],
    ],
    baseSpeed: 1.54,
    introSpeed: 12.2,
    colorsCount: 4,
    targetScore: 2600,
    targetMarbles: 72,
    initialBurst: 32,
    powerUpChance: 0.105,
  },
  {
    id: 'rescue-4',
    name: 'Taman Emas',
    theme: JUNGLE_THEMES.goldenGlade,
    frogPos: [1.9, -2.6],
    chamberPos: [-5.6, -4.6],
    ropePos: [-5.6, -12.0],
    isRescue: true,
    pathStyle: 'angular',
    cornerRadius: 1.15,
    // Grand zig-zag golden glade switchbacks from lower-left straight to the top rope!
    controlPoints: [
      [-8.6, 10.4],
      [-2.0, 10.4],
      [-2.0, 7.6],
      [9.4, 7.6],
      [9.4, 4.4],
      [-8.6, 4.4],
      [-8.6, 1.4],
      [9.4, 1.4],
      [9.4, -2.2],
      [6.2, -2.2],
      [6.2, -5.8],
      [9.4, -5.8],
      [9.4, -12.0],
      [-2.5, -12.0],
    ],
    coinSpots: [
      [7.8, 6.0],
      [7.8, -4.0],
      [7.8, -9.2],
      [-4.2, 2.9],
    ],
    baseSpeed: 1.66,
    introSpeed: 12.6,
    colorsCount: 5,
    targetScore: 3000,
    targetMarbles: 80,
    initialBurst: 34,
    powerUpChance: 0.11,
  },
  {
    id: 'rescue-5',
    name: 'Hutan Bambu',
    theme: JUNGLE_THEMES.bamboo,
    frogPos: [1.9, -3.0],
    chamberPos: [-5.6, -4.6],
    ropePos: [-5.6, -12.0],
    isRescue: true,
    pathStyle: 'angular',
    cornerRadius: 1.15,
    // Tight stepped switchback corridor inside the emerald bamboo grove!
    controlPoints: [
      [-8.6, 10.4],
      [4.6, 10.4],
      [4.6, 7.4],
      [-8.6, 7.4],
      [-8.6, 4.4],
      [9.4, 4.4],
      [9.4, 0.8],
      [6.2, 0.8],
      [6.2, -2.8],
      [9.4, -2.8],
      [9.4, -6.6],
      [6.2, -6.6],
      [6.2, -12.0],
      [-2.5, -12.0],
    ],
    coinSpots: [
      [-2.0, 8.9],
      [7.8, -1.0],
      [7.8, -9.2],
      [-3.4, 5.9],
    ],
    baseSpeed: 1.78,
    introSpeed: 13.0,
    colorsCount: 5,
    targetScore: 3400,
    targetMarbles: 86,
    initialBurst: 36,
    powerUpChance: 0.11,
  },
  {
    id: 'rescue-6',
    name: 'Kuil Scarab',
    theme: JUNGLE_THEMES.sunTemple,
    frogPos: [1.7, -3.0],
    chamberPos: [-5.6, -4.6],
    ropePos: [-5.6, -12.0],
    isRescue: true,
    pathStyle: 'angular',
    cornerRadius: 1.1,
    // Epic oasis key-turn labyrinth wrapping all the way up to the top boulder rope!
    controlPoints: [
      [-8.6, 10.4],
      [9.4, 10.4],
      [9.4, 7.4],
      [-8.6, 7.4],
      [-8.6, 4.2],
      [9.4, 4.2],
      [9.4, 1.0],
      [5.8, 1.0],
      [5.8, -2.2],
      [9.4, -2.2],
      [9.4, -5.4],
      [5.8, -5.4],
      [5.8, -8.8],
      [9.4, -8.8],
      [9.4, -12.0],
      [-2.5, -12.0],
    ],
    coinSpots: [
      [7.6, 8.9],
      [7.6, -0.6],
      [7.6, -7.1],
      [-3.6, 5.8],
    ],
    baseSpeed: 1.9,
    introSpeed: 13.4,
    colorsCount: 5,
    targetScore: 3900,
    targetMarbles: 94,
    initialBurst: 38,
    powerUpChance: 0.115,
  },
];

export interface TrackLUT {
  curve: THREE.Curve<THREE.Vector3>;
  length: number;
  samples: number;
  points: THREE.Vector3[];
  tangents: THREE.Vector3[];
  distances: number[];
  sampleAt(dist: number, outPos: THREE.Vector3, outTan?: THREE.Vector3): void;
}

function buildRoundedPolylineCurve(
  controlPoints: [number, number][],
  cornerRadius = 1.3,
): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const pts = controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
  if (pts.length < 2) {
    return path;
  }

  let cursor = pts[0].clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const next = pts[i + 1];
    const inVec = new THREE.Vector3().subVectors(p, cursor);
    const outVec = new THREE.Vector3().subVectors(next, p);
    const lenIn = inVec.length();
    const lenOut = outVec.length();

    if (lenIn < 0.05 || lenOut < 0.05) {
      continue;
    }

    const dirIn = inVec.clone().divideScalar(lenIn);
    const dirOut = outVec.clone().divideScalar(lenOut);
    const r = Math.min(cornerRadius, lenIn * 0.44, lenOut * 0.44);

    const cStart = p.clone().addScaledVector(dirIn, -r);
    const cEnd = p.clone().addScaledVector(dirOut, r);

    if (cursor.distanceTo(cStart) > 0.01) {
      path.add(new THREE.LineCurve3(cursor.clone(), cStart));
    }
    path.add(new THREE.QuadraticBezierCurve3(cStart, p.clone(), cEnd));
    cursor = cEnd;
  }

  const last = pts[pts.length - 1];
  if (cursor.distanceTo(last) > 0.01) {
    path.add(new THREE.LineCurve3(cursor.clone(), last.clone()));
  }

  return path;
}

// Guaranteed uniform arc-length resampling so marbles move smoothly at constant speed through straight runs & sharp corners!
export function createTrackLUT(
  controlPoints: [number, number][],
  pathStyle: 'angular' | 'smooth' = 'angular',
  cornerRadius = 1.35,
): TrackLUT {
  const vectors = controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve: THREE.Curve<THREE.Vector3> =
    pathStyle === 'angular'
      ? buildRoundedPolylineCurve(controlPoints, cornerRadius)
      : new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.45);

  const rawSteps = 1200;
  const rawPts: THREE.Vector3[] = [];
  const rawDist: number[] = [0];
  let total = 0;

  if (curve instanceof THREE.CurvePath) {
    const curves = curve.curves;
    const lengths = curve.getCurveLengths();
    total = lengths.length > 0 ? lengths[lengths.length - 1] : 1;
    for (let ci = 0; ci < curves.length; ci++) {
      const seg = curves[ci];
      const segPts = seg.getPoints(seg instanceof THREE.LineCurve3 ? 12 : 28);
      for (let j = ci === 0 ? 0 : 1; j < segPts.length; j++) {
        const pt = segPts[j].clone();
        if (rawPts.length > 0) {
          rawDist.push(rawDist[rawDist.length - 1] + pt.distanceTo(rawPts[rawPts.length - 1]));
        }
        rawPts.push(pt);
      }
    }
    total = rawDist[rawDist.length - 1] || 1;
  } else {
    const sampled = curve.getSpacedPoints(rawSteps);
    for (let i = 0; i < sampled.length; i++) {
      rawPts.push(sampled[i].clone());
      if (i > 0) {
        total += sampled[i].distanceTo(sampled[i - 1]);
        rawDist.push(total);
      }
    }
  }

  const samples = 600;
  const points: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const distances: number[] = [];

  let cursor = 0;
  for (let i = 0; i <= samples; i++) {
    const targetD = (i / samples) * total;
    while (cursor < rawDist.length - 2 && rawDist[cursor + 1] < targetD) {
      cursor++;
    }
    const segLen = Math.max(0.00001, rawDist[cursor + 1] - rawDist[cursor]);
    const alpha = THREE.MathUtils.clamp((targetD - rawDist[cursor]) / segLen, 0, 1);
    const pt = new THREE.Vector3().lerpVectors(rawPts[cursor], rawPts[cursor + 1], alpha);
    points.push(pt);
    distances.push(targetD);
  }

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const t = new THREE.Vector3().subVectors(next, prev);
    if (t.lengthSq() < 1e-6) t.set(1, 0, 0);
    else t.normalize();
    tangents.push(t);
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
