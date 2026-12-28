import * as THREE from 'three';
import { MARBLE_COLORS, PowerUpType, TempleTheme } from './types';

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

const THEME_BG_URLS: Record<string, string> = {
  meadow: '/src/assets/images/jungle_meadow_bg_1798447290530.jpg',
  sunnyGrove: '/src/assets/images/sunny_grove_bg_1798448692896.jpg',
  orchid: '/src/assets/images/orchid_valley_bg_1798448693668.jpg',
  goldenGlade: '/src/assets/images/golden_glade_bg_1798448693991.jpg',
  bamboo: '/src/assets/images/bamboo_forest_bg_1798448695131.jpg',
  sunTemple: '/src/assets/images/scarab_temple_bg_1798448693051.jpg',
};

const ASSET_URLS = {
  meadowBg: THEME_BG_URLS.meadow,
  scarab: '/src/assets/images/scarab_shooter_1798447293488.jpg',
  explorerPanic: '/src/assets/images/explorer_panic_1798447295111.jpg',
  explorerHappy: '/src/assets/images/explorer_happy_1798447296703.jpg',
  boulderRopes: '/src/assets/images/cracked_boulder_ropes_1798447294992.jpg',
  blade: '/src/assets/images/knife_blade_1798447295520.jpg',
  woodenCage: '/src/assets/images/wooden_cage_clean_1798453121325.jpg',
  scarabBase: '/src/assets/images/stone_scarab_base_1798453076394.jpg',
} as const;

type ChromaKeyMode = 'green' | 'magenta' | 'none';

interface CropRect {
  x0?: number;
  x1?: number;
  y0?: number;
  y1?: number;
}

const processedCanvasCache = new Map<string, HTMLCanvasElement>();

function applyChromaKey(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: ChromaKeyMode,
): void {
  if (mode === 'none') return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const len = d.length;

  if (mode === 'green') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const maxRB = r > b ? r : b;
      const gExcess = g - maxRB;

      if (g > 105 && gExcess > 48) {
        if (gExcess >= 112) {
          d[i + 3] = 0;
        } else {
          const factor = 1 - (gExcess - 48) / 64;
          d[i + 3] = Math.round(d[i + 3] * factor);
          // Despill soft edge pixels so dark ink outlines never show green halos
          d[i + 1] = Math.min(g, maxRB + 10);
        }
      } else if (gExcess > 14 && g > 70) {
        // Gentle fringe despill on anti-aliased edge pixels touching neon green
        d[i + 1] = Math.min(g, maxRB + 12);
      }
    }
  } else if (mode === 'magenta') {
    for (let i = 0; i < len; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const minRB = r < b ? r : b;
      const mExcess = minRB - g;

      if (r > 105 && b > 105 && mExcess > 48) {
        if (mExcess >= 112) {
          d[i + 3] = 0;
        } else {
          const factor = 1 - (mExcess - 48) / 64;
          d[i + 3] = Math.round(d[i + 3] * factor);
          const clamp = g + 20;
          if (r > clamp) d[i] = clamp;
          if (b > clamp) d[i + 2] = clamp;
        }
      } else if (mExcess > 16 && r > 90 && b > 90) {
        const clamp = g + 24;
        if (r > clamp) d[i] = clamp;
        if (b > clamp) d[i + 2] = clamp;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

function attachSpriteImage(
  tex: THREE.CanvasTexture,
  url: string,
  mode: ChromaKeyMode,
  crop?: CropRect,
  tintHex?: string,
): THREE.CanvasTexture {
  const cacheKey = `${url}|${mode}|${crop?.x0 ?? 0},${crop?.y0 ?? 0},${crop?.x1 ?? 1},${crop?.y1 ?? 1}|${tintHex ?? ''}`;
  const cached = processedCanvasCache.get(cacheKey);
  if (cached) {
    tex.image = cached;
    tex.needsUpdate = true;
    return tex;
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  img.onload = () => {
    const sx = Math.floor((crop?.x0 ?? 0) * img.naturalWidth);
    const sy = Math.floor((crop?.y0 ?? 0) * img.naturalHeight);
    const sw = Math.max(1, Math.floor(((crop?.x1 ?? 1) - (crop?.x0 ?? 0)) * img.naturalWidth));
    const sh = Math.max(1, Math.floor(((crop?.y1 ?? 1) - (crop?.y0 ?? 0)) * img.naturalHeight));

    // Cap max texture dim to 1024px for crisp detail & fast GPU upload
    const maxDim = mode === 'none' ? 1024 : 768;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d')!;
    if (mode === 'none') {
      octx.filter = 'saturate(1.18) contrast(1.08)';
    }
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    octx.filter = 'none';

    if (mode !== 'none') {
      applyChromaKey(octx, outW, outH, mode);
    }

    if (tintHex) {
      octx.save();
      octx.globalCompositeOperation = 'multiply';
      octx.globalAlpha = 0.22;
      octx.fillStyle = tintHex;
      octx.fillRect(0, 0, outW, outH);
      octx.restore();
    }

    processedCanvasCache.set(cacheKey, out);
    tex.image = out;
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

// Sharp 8-ray compass sunburst emblem matching the reference screenshot marbles
function drawSunburstEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  highlight: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle dark outer compass rays (alternating long & short points)
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r * 1.02 : r * 0.46;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();

  // Inner bright ring
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.strokeStyle = highlight;
  ctx.lineWidth = r * 0.14;
  ctx.stroke();

  // Tiny crisp dark center dot
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.restore();
}

export function createMarbleTexture(
  colorId: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const def = MARBLE_COLORS[colorId];
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich glossy jewel gradient with deep core color and warm rim bounce
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, def.accentHex);
  grad.addColorStop(0.16, def.hex);
  grad.addColorStop(0.72, def.hex);
  grad.addColorStop(0.92, def.darkHex);
  grad.addColorStop(1, def.accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Glossy crisp specular droplets matching vibrant painted mobile spheres
  const sheen = ctx.createRadialGradient(size * 0.34, size * 0.24, 4, size * 0.34, size * 0.24, 118);
  sheen.addColorStop(0, 'rgba(255,255,255,0.68)');
  sheen.addColorStop(0.28, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  // Stamp bold crisp sunburst emblems symmetrically so rolling ALWAYS reads cleanly
  const positions: [number, number, number][] = [
    [size * 0.25, size * 0.25, 58],
    [size * 0.75, size * 0.25, 58],
    [size * 0.25, size * 0.75, 58],
    [size * 0.75, size * 0.75, 58],
    [size * 0.5, size * 0.5, 56],
    [0, size * 0.5, 56],
    [size, size * 0.5, 56],
  ];
  for (const [x, y, rad] of positions) {
    drawSunburstEmblem(ctx, x, y, rad, def.symbolHex, def.accentHex);
  }

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createMarbleBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const v = 116 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }
  return configureDataTexture(canvas);
}

// Helper to draw angular hand-painted cracked stone flagstones
function drawFlagstone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rot: number,
  fill: string,
  hi: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const pts: [number, number][] = [
    [-w * 0.5, -h * 0.22],
    [-w * 0.28, -h * 0.48],
    [w * 0.25, -h * 0.44],
    [w * 0.52, -h * 0.1],
    [w * 0.36, h * 0.46],
    [-w * 0.22, h * 0.5],
    [-w * 0.48, h * 0.2],
  ];

  // Drop shadow into moss
  ctx.fillStyle = 'rgba(18, 42, 12, 0.42)';
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 3, py + 5) : ctx.lineTo(px + 3, py + 5)));
  ctx.closePath();
  ctx.fill();

  // Main mossy stone slab
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(26, 48, 16, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm top-edge bevel highlight
  ctx.strokeStyle = hi;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + 2, pts[0][1] + 2);
  ctx.lineTo(pts[1][0] + 2, pts[1][1] + 3);
  ctx.lineTo(pts[2][0] - 2, pts[2][1] + 3);
  ctx.stroke();

  // Subtle surface crack
  ctx.strokeStyle = 'rgba(28, 48, 18, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-w * 0.12, -h * 0.3);
  ctx.lineTo(0, 0);
  ctx.lineTo(w * 0.14, h * 0.16);
  ctx.stroke();

  ctx.restore();
}

// Lush sunlit jungle meadow floor with sky canopy glow, angular flagstones & grass tufts
export function createJungleMeadowTexture(
  theme: TempleTheme,
  maxAnisotropy: number,
  isRescue = false,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = isRescue ? size * 0.61 : size * 0.5;
  const cy = isRescue ? size * 0.34 : size * 0.48;

  // Base deep lush meadow green
  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, isRescue ? '#3c9638' : '#2d7529');
  baseGrad.addColorStop(0.28, theme.floorBase);
  baseGrad.addColorStop(1, '#266623');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Misty turquoise sunlit distant jungle clearing along the top horizon (matches screenshot!)
  if (isRescue) {
    const skyGlow = ctx.createLinearGradient(0, 0, 0, size * 0.14);
    skyGlow.addColorStop(0, 'rgba(130, 235, 255, 0.72)');
    skyGlow.addColorStop(0.55, 'rgba(110, 224, 152, 0.32)');
    skyGlow.addColorStop(1, 'rgba(70, 175, 70, 0)');
    ctx.fillStyle = skyGlow;
    ctx.fillRect(0, 0, size, size * 0.16);
  }

  // Bright golden-lime sunbeam patch glowing softly behind the scarab
  const sunGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, size * 0.44);
  sunGrad.addColorStop(0, 'rgba(218, 255, 72, 0.72)');
  sunGrad.addColorStop(0.42, 'rgba(142, 224, 52, 0.34)');
  sunGrad.addColorStop(1, 'rgba(40, 110, 30, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, size, size);

  // Soft mossy shade pools around edges for rich painterly depth
  const shadeCoords: [number, number, number][] = [
    [size * 0.1, size * 0.82, 260],
    [size * 0.9, size * 0.84, 240],
    [size * 0.55, size * 0.88, 220],
    [size * 0.15, size * 0.18, 190],
    [size * 0.92, size * 0.25, 200],
  ];
  for (const [sx, sy, sr] of shadeCoords) {
    const g = ctx.createRadialGradient(sx, sy, 15, sx, sy, sr);
    g.addColorStop(0, 'rgba(18, 62, 18, 0.45)');
    g.addColorStop(1, 'rgba(18, 62, 18, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered angular mossy flagstones curving through the meadow (just like screenshot!)
  const stoneColor = '#7d9e4d';
  const stoneHi = 'rgba(220, 240, 160, 0.48)';
  const stoneCoords: [number, number, number, number, number][] = isRescue
    ? [
        [520, 520, 66, 40, -0.2], [575, 550, 52, 34, 0.15], [505, 575, 48, 30, 0.3],
        [455, 620, 68, 42, -0.1], [545, 610, 58, 38, 0.2], [600, 645, 46, 30, -0.25],
        [410, 675, 76, 46, 0.08], [495, 695, 64, 38, -0.15], [570, 725, 56, 34, 0.18],
        [365, 735, 62, 36, -0.22], [440, 760, 72, 42, 0.12], [525, 795, 66, 40, -0.08],
        [635, 700, 52, 32, 0.28], [670, 580, 54, 34, -0.18], [715, 525, 46, 28, 0.22],
        [680, 465, 50, 30, -0.12], [635, 425, 42, 26, 0.16], [420, 825, 68, 38, -0.1],
      ]
    : [
        [240, 300, 62, 38, 0.15], [310, 340, 50, 30, -0.2], [690, 310, 64, 38, -0.15],
        [750, 360, 48, 30, 0.25], [260, 690, 68, 42, -0.12], [340, 730, 54, 34, 0.2],
        [690, 680, 70, 42, 0.14], [610, 740, 56, 34, -0.18], [500, 810, 64, 38, 0.08],
        [510, 210, 60, 34, -0.1], [440, 235, 48, 28, 0.2], [580, 240, 46, 28, -0.22],
      ];
  for (const [x, y, w, h, rot] of stoneCoords) {
    drawFlagstone(ctx, x, y, w, h, rot, stoneColor, stoneHi);
  }

  // Painted stylized grass tuft clusters
  for (let i = 0; i < 650; i++) {
    const gx = Math.random() * size;
    const gy = Math.random() * size;
    const tall = 10 + Math.random() * 14;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(195, 250, 95, 0.48)' : 'rgba(22, 82, 22, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx - 3, gy - tall * 0.6, gx - 5, gy - tall);
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - tall * 0.55, gx + 6, gy - tall * 0.85);
    ctx.stroke();
  }

  // Cheerful crisp white & yellow meadow wildflowers
  for (let i = 0; i < 52; i++) {
    const fx = Math.random() * size;
    const fy = Math.random() * size;
    if (Math.hypot(fx - cx, fy - cy) < 155) continue;
    const petalColor = i % 3 === 0 ? '#ffe033' : '#ffffff';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.fillStyle = petalColor;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5.2, fy + Math.sin(a) * 5.2, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = i % 3 === 0 ? '#d97706' : '#facc15';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureColorTexture(canvas, maxAnisotropy);
  const bgUrl = THEME_BG_URLS[theme.id] ?? ASSET_URLS.meadowBg;
  return attachSpriteImage(tex, bgUrl, 'none');
}

// Layered cartoon tropical bush canopy sprite texture for lush perimeter depth
export function createCanopyClusterTexture(
  primaryHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const leaves: [number, number, number, number, number, string][] = [
    [128, 138, 72, 46, -0.2, '#134719'],
    [72, 128, 62, 42, -0.55, primaryHex],
    [186, 126, 62, 42, 0.55, primaryHex],
    [98, 86, 56, 38, -0.35, accentHex],
    [160, 88, 54, 38, 0.35, accentHex],
    [128, 118, 58, 40, 0, primaryHex],
    [128, 70, 44, 30, 0.1, '#8be04e'],
  ];

  ctx.strokeStyle = '#0d2b10';
  ctx.lineWidth = 4;
  for (const [x, y, rx, ry, rot, fill] of leaves) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Leaf center vein highlight
    ctx.strokeStyle = 'rgba(215, 255, 145, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.65, 0);
    ctx.lineTo(rx * 0.6, 0);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#0d2b10';
    ctx.lineWidth = 4;
  }

  return configureColorTexture(canvas, 4);
}

// High-detail ornate golden Egyptian Scarab beetle medallion artwork (512x512)
export function createScarabMedallionTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2 + 12;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Curved golden scarab legs gripping around the body
  const drawLegs = (side: number) => {
    ctx.strokeStyle = '#5c2d06';
    ctx.lineWidth = 14;
    const legPaths: [number, number, number, number, number, number][] = [
      [cx + side * 66, cy - 30, cx + side * 124, cy - 92, cx + side * 108, cy - 122],
      [cx + side * 74, cy + 44, cx + side * 120, cy + 102, cx + side * 98, cy + 148],
      [cx + side * 52, cy + 78, cx + side * 80, cy + 142, cx + side * 52, cy + 184],
    ];
    for (const [x0, y0, qx, qy, x1, y1] of legPaths) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(qx, qy, x1, y1);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f2b118';
    ctx.lineWidth = 7;
    for (const [x0, y0, qx, qy, x1, y1] of legPaths) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(qx, qy, x1, y1);
      ctx.stroke();
    }
  };
  drawLegs(-1);
  drawLegs(1);

  // Sweeping red-and-gold enameled Egyptian wings
  const drawWing = (side: number) => {
    ctx.save();
    ctx.translate(cx, cy - 8);
    ctx.scale(side, 1);

    // Lower turquoise wing fan
    ctx.fillStyle = '#0ec4ba';
    ctx.strokeStyle = '#4a2305';
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(0.55 + i * 0.25);
      ctx.beginPath();
      ctx.ellipse(98 - i * 8, 22, 46, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Main curved crimson-red wing feather blades
    const feathers: [number, number, number, number][] = [
      [118, -32, 92, 22],
      [112, -2, 86, 20],
      [96, 26, 74, 18],
      [74, 48, 58, 16],
    ];
    feathers.forEach(([lx, ly, rw, rh], idx) => {
      ctx.save();
      ctx.rotate(-0.42 + idx * 0.22);
      const wg = ctx.createLinearGradient(20, ly - 15, lx + rw, ly + 15);
      wg.addColorStop(0, '#ff4d3d');
      wg.addColorStop(0.6, '#d91616');
      wg.addColorStop(1, '#7a0909');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#f7be24';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(lx * 0.92, ly, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner dark feather accent line
      ctx.strokeStyle = '#5c0707';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx * 0.45, ly);
      ctx.lineTo(lx + rw * 0.65, ly);
      ctx.stroke();
      ctx.restore();
    });

    // Gold wing shoulder cap
    const capGrad = ctx.createRadialGradient(54, -18, 4, 62, 0, 48);
    capGrad.addColorStop(0, '#fff29c');
    capGrad.addColorStop(0.55, '#f2ac16');
    capGrad.addColorStop(1, '#8c4c07');
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = '#4a2305';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(62, -2, 28, 44, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };
  drawWing(-1);
  drawWing(1);

  // Front golden mandibles cradling the shot marble
  [-1, 1].forEach((side) => {
    ctx.fillStyle = '#f5b318';
    ctx.strokeStyle = '#4d2405';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + side * 26, cy - 82);
    ctx.quadraticCurveTo(cx + side * 78, cy - 122, cx + side * 44, cy - 158);
    ctx.quadraticCurveTo(cx + side * 46, cy - 118, cx + side * 14, cy - 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Sculpted domed golden abdomen / carapace
  const shellGrad = ctx.createRadialGradient(cx - 20, cy + 28, 12, cx, cy + 36, 98);
  shellGrad.addColorStop(0, '#fff4a3');
  shellGrad.addColorStop(0.45, '#f7b91c');
  shellGrad.addColorStop(0.82, '#c2710c');
  shellGrad.addColorStop(1, '#6e3706');
  ctx.fillStyle = shellGrad;
  ctx.strokeStyle = '#4a2305';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 32, 68, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Center raised golden spine groove on abdomen
  ctx.strokeStyle = '#6e3706';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 18);
  ctx.lineTo(cx, cy + 112);
  ctx.stroke();

  // Golden thorax / head plate
  const thoraxGrad = ctx.createRadialGradient(cx - 14, cy - 58, 8, cx, cy - 42, 66);
  thoraxGrad.addColorStop(0, '#fff7b8');
  thoraxGrad.addColorStop(0.5, '#f5b318');
  thoraxGrad.addColorStop(1, '#995309');
  ctx.fillStyle = thoraxGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 42, 62, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Jeweled turquoise collar
  ctx.fillStyle = '#0ec4ba';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 12, 54, 15, 0, 0, Math.PI);
  ctx.fill();
  ctx.stroke();

  // Glossy emerald scarab eyes
  [-26, 26].forEach((ox) => {
    ctx.fillStyle = '#0ec4ba';
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy - 76, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + ox - 3, cy - 80, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Ornate gold-framed central jewel ring for the NEXT marble indicator
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.fillStyle = '#291507';
  ctx.beginPath();
  ctx.arc(cx, cy + 32, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  const tex = configureColorTexture(canvas, 8);
  return attachSpriteImage(tex, ASSET_URLS.scarab, 'magenta');
}

// High-detail riveted wooden-handle steel knife blade (512x256, blade points RIGHT +X)
export function createBladeTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Razor-sharp beveled steel blade extending RIGHT (+X)!
  const bladeGrad = ctx.createLinearGradient(170, 56, 170, 196);
  bladeGrad.addColorStop(0, '#eef5fc');
  bladeGrad.addColorStop(0.32, '#cfd8e3');
  bladeGrad.addColorStop(0.35, '#8896a8');
  bladeGrad.addColorStop(0.76, '#5c6978');
  bladeGrad.addColorStop(0.84, '#e4edf7');
  bladeGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = '#1f2933';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(190, 62);
  ctx.lineTo(486, 62);
  ctx.quadraticCurveTo(458, 166, 368, 184);
  ctx.lineTo(190, 188);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp metallic diagonal sheen across blade face
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(270, 68);
  ctx.lineTo(318, 68);
  ctx.lineTo(286, 178);
  ctx.lineTo(242, 178);
  ctx.closePath();
  ctx.fill();

  // Lower sharp bevel crease line
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(196, 152);
  ctx.lineTo(395, 152);
  ctx.stroke();

  // Brushed steel bolted clamp collar
  const clampGrad = ctx.createLinearGradient(118, 62, 118, 194);
  clampGrad.addColorStop(0, '#e2e8f0');
  clampGrad.addColorStop(0.5, '#94a3b8');
  clampGrad.addColorStop(1, '#475569');
  ctx.fillStyle = clampGrad;
  ctx.strokeStyle = '#1f2933';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(122, 62, 76, 128, 10);
  ctx.fill();
  ctx.stroke();

  // Two glossy round steel rivets
  [100, 152].forEach((ry) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(160, ry, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(156, ry - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Curved carved mahogany wood handle (LEFT end attaching to the lead marble)
  const woodGrad = ctx.createLinearGradient(12, 48, 12, 208);
  woodGrad.addColorStop(0, '#b8682c');
  woodGrad.addColorStop(0.45, '#8c4514');
  woodGrad.addColorStop(1, '#4a2007');
  ctx.fillStyle = woodGrad;
  ctx.strokeStyle = '#291103';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(126, 52);
  ctx.lineTo(36, 62);
  ctx.quadraticCurveTo(10, 128, 38, 196);
  ctx.lineTo(126, 204);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wood grain grooves
  ctx.strokeStyle = 'rgba(42, 16, 4, 0.45)';
  ctx.lineWidth = 4;
  [92, 126, 162].forEach((gy) => {
    ctx.beginPath();
    ctx.moveTo(34, gy);
    ctx.quadraticCurveTo(78, gy - 6, 118, gy + 3);
    ctx.stroke();
  });

  ctx.restore();
  const tex = configureColorTexture(canvas, 8);
  return attachSpriteImage(tex, ASSET_URLS.blade, 'green');
}

// Sculpted cracked granite boulder with cross-wrapped twisted rope lashings (matches screenshot!)
export function createBoulderTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#cbd2da');
  g.addColorStop(0.45, '#a2acb8');
  g.addColorStop(1, '#6f7987');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Granite pebble speckles
  for (let i = 0; i < 650; i++) {
    const shade = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(35,42,52,0.18)';
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dramatic deep zigzag fracture crack on lower-left corner!
  ctx.strokeStyle = '#1f252e';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(32, 260);
  ctx.lineTo(118, 315);
  ctx.lineTo(96, 365);
  ctx.lineTo(168, 430);
  ctx.lineTo(140, 495);
  ctx.stroke();

  ctx.strokeStyle = '#dce2ea';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 254);
  ctx.lineTo(122, 309);
  ctx.stroke();

  // Subtle dark border framing bevel
  ctx.strokeStyle = 'rgba(30, 38, 48, 0.55)';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  return configureColorTexture(canvas, 8);
}

// High-detail illustrated cracked boulder cutout cropped cleanly from the combined artwork
export function createBoulderSpriteTexture(): THREE.CanvasTexture {
  const fallback = document.createElement('canvas');
  fallback.width = 256;
  fallback.height = 168;
  const tex = configureColorTexture(fallback, 8);
  return attachSpriteImage(tex, ASSET_URLS.boulderRopes, 'green', { y0: 0.36, y1: 0.87 });
}

// Matching 3 braided vertical ropes cutout cropped cleanly from the upper half of the artwork
export function createRopesSpriteTexture(): THREE.CanvasTexture {
  const fallback = document.createElement('canvas');
  fallback.width = 256;
  fallback.height = 148;
  const tex = configureColorTexture(fallback, 8);
  return attachSpriteImage(tex, ASSET_URLS.boulderRopes, 'green', { y0: 0.0, y1: 0.43 });
}

// Pure knot-free vertical braided ropes slice so upward extensions never repeat the boulder knot
export function createStraightRopesSpriteTexture(): THREE.CanvasTexture {
  const fallback = document.createElement('canvas');
  fallback.width = 256;
  fallback.height = 128;
  const tex = configureColorTexture(fallback, 8);
  return attachSpriteImage(tex, ASSET_URLS.boulderRopes, 'green', { y0: 0.01, y1: 0.31 });
}

// Illustrated wooden rescue cage with vertical metallic iron bars (transparent between bars)
export function createWoodenCageTexture(): THREE.CanvasTexture {
  const fallback = document.createElement('canvas');
  fallback.width = 256;
  fallback.height = 256;
  const ctx = fallback.getContext('2d')!;
  ctx.fillStyle = '#9b6434';
  ctx.fillRect(16, 16, 224, 28);
  ctx.fillRect(16, 212, 224, 28);
  ctx.fillRect(16, 44, 24, 168);
  ctx.fillRect(216, 44, 24, 168);
  const tex = configureColorTexture(fallback, 8);
  return attachSpriteImage(tex, ASSET_URLS.woodenCage, 'green');
}

// Illustrated top-down carved circular tan sandstone temple pedestal under the golden scarab
export function createStoneScarabBaseTexture(): THREE.CanvasTexture {
  const fallback = document.createElement('canvas');
  fallback.width = 256;
  fallback.height = 256;
  const ctx = fallback.getContext('2d')!;
  ctx.fillStyle = '#a89578';
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3b2b1d';
  ctx.lineWidth = 6;
  ctx.stroke();
  const tex = configureColorTexture(fallback, 8);
  return attachSpriteImage(tex, ASSET_URLS.scarabBase, 'green');
}

// Seamless high-res carved sandstone Aztec track channel with stacked stone curbs, cracks, moss & sun medallions!
export function createStoneTrackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const curbW = Math.round(w * 0.175); // ~90px stacked stone brick curb on each side

  // Inner carved sandstone channel bed
  const bedGrad = ctx.createLinearGradient(curbW, 0, w - curbW, 0);
  bedGrad.addColorStop(0.0, '#6a5b46');
  bedGrad.addColorStop(0.09, '#938166');
  bedGrad.addColorStop(0.5, '#a89679');
  bedGrad.addColorStop(0.91, '#938166');
  bedGrad.addColorStop(1.0, '#6a5b46');
  ctx.fillStyle = bedGrad;
  ctx.fillRect(curbW - 6, 0, w - curbW * 2 + 12, h);

  // Subtle carved floor grit speckles
  for (let i = 0; i < 420; i++) {
    const sx = curbW + ((i * 73) % (w - curbW * 2));
    const sy = (i * 139) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65,50,34,0.12)' : 'rgba(235,220,185,0.11)';
    ctx.fillRect(sx, sy, 2 + (i % 3), 2 + (i % 2));
  }

  // Horizontal carved slab joint lines matching tile wrap cleanly
  ctx.strokeStyle = 'rgba(64, 50, 34, 0.5)';
  ctx.lineWidth = 3;
  [0, 256].forEach((jy) => {
    ctx.beginPath();
    ctx.moveTo(curbW, jy + 1.5);
    ctx.lineTo(w - curbW, jy + 1.5);
    ctx.stroke();
  });

  // Diagonal hairline cracks across stone bed
  ctx.strokeStyle = 'rgba(62, 48, 32, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(curbW + 26, 118);
  ctx.lineTo(curbW + 64, 146);
  ctx.lineTo(curbW + 84, 140);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w - curbW - 22, 378);
  ctx.lineTo(w - curbW - 58, 354);
  ctx.lineTo(w - curbW - 88, 368);
  ctx.stroke();

  // Carved Aztec sunburst medallion centered inside the tile groove
  const drawSunCarving = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    // Faint warm recessed aura
    const sunG = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.15);
    sunG.addColorStop(0, 'rgba(64, 48, 30, 0.28)');
    sunG.addColorStop(1, 'rgba(64, 48, 30, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 10 crisp carved triangle rays
    ctx.fillStyle = '#63523c';
    ctx.strokeStyle = '#3b2f20';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate((i / 10) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(-7, -r * 0.48);
      ctx.lineTo(0, -r * 0.96);
      ctx.lineTo(7, -r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Concentric carved stone ring & center dot
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = '#8b795e';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4e3f2d';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#4e3f2d';
    ctx.fill();
    ctx.restore();
  };
  drawSunCarving(w * 0.5, h * 0.5, 58);

  // Inner channel edge drop-shadow walls next to stone curbs
  ctx.fillStyle = 'rgba(42, 30, 18, 0.42)';
  ctx.fillRect(curbW - 2, 0, 10, h);
  ctx.fillRect(w - curbW - 8, 0, 10, h);

  // Draw raised stacked sandstone brick curbs on LEFT & RIGHT edges (tile-seamless vertically!)
  const brickHeights = [128, 128, 128, 128];
  const drawCurbColumn = (xStart: number, isLeft: boolean) => {
    let y = 0;
    brickHeights.forEach((bh, idx) => {
      const insetX = isLeft ? 4 : xStart + 2;
      const bw = curbW - 6;
      const by = y + 2;
      const hIn = bh - 4;

      // Slight natural warm hue variation per stone brick
      const shade = idx % 2 === 0 ? '#bca989' : '#b29e7e';
      const darkSide = idx % 2 === 0 ? '#7d6b50' : '#736148';

      // Base bevel block
      const bGrad = ctx.createLinearGradient(insetX, by, insetX + bw, by);
      if (isLeft) {
        bGrad.addColorStop(0.0, darkSide);
        bGrad.addColorStop(0.22, shade);
        bGrad.addColorStop(0.84, '#cab899');
        bGrad.addColorStop(1.0, '#6e5c42');
      } else {
        bGrad.addColorStop(0.0, '#6e5c42');
        bGrad.addColorStop(0.16, '#cab899');
        bGrad.addColorStop(0.78, shade);
        bGrad.addColorStop(1.0, darkSide);
      }
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.roundRect(insetX, by, bw, hIn, 12);
      ctx.fill();

      // Top highlight lip
      ctx.strokeStyle = 'rgba(255, 245, 215, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(insetX + 12, by + 6);
      ctx.lineTo(insetX + bw - 12, by + 6);
      ctx.stroke();

      // Bold cartoon dark-brown ink outline
      ctx.strokeStyle = '#382a1b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(insetX, by, bw, hIn, 12);
      ctx.stroke();

      // Occasional stone chip notch / crack
      if (idx === 1 || idx === 3) {
        const cx = isLeft ? insetX + 18 : insetX + bw - 22;
        ctx.strokeStyle = '#473623';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, by + 34);
        ctx.lineTo(cx + (isLeft ? 18 : -16), by + 48);
        ctx.lineTo(cx + (isLeft ? 10 : -8), by + 66);
        ctx.stroke();
      }

      // Soft mossy green tufts clinging to outer edge on selected bricks
      if ((isLeft && idx === 2) || (!isLeft && idx === 0)) {
        ctx.fillStyle = '#53a62c';
        ctx.strokeStyle = '#265213';
        ctx.lineWidth = 2.5;
        const mx = isLeft ? insetX + 8 : insetX + bw - 8;
        ctx.beginPath();
        ctx.ellipse(mx, by + 38, 12, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      y += bh;
    });
  };

  drawCurbColumn(0, true);
  drawCurbColumn(w - curbW, false);

  const tex = configureColorTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Braided twisted golden hemp rope texture
export function createRopeTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c48d3f';
  ctx.fillRect(0, 0, w, h);

  // Diagonal twisted strands
  for (let y = -64; y < h + 64; y += 34) {
    ctx.strokeStyle = '#5c3912';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + 36);
    ctx.stroke();

    ctx.strokeStyle = '#f2ca7e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, y + 12);
    ctx.lineTo(w, y + 48);
    ctx.stroke();
  }

  return configureColorTexture(canvas, 4, true);
}

// Smooth warm cartoon beveled wood-grain texture for the Rescue trap frame
export function createWoodFrameTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#5a3d2b');
  g.addColorStop(0.2, '#8b644a');
  g.addColorStop(0.5, '#78543d');
  g.addColorStop(0.85, '#9c7356');
  g.addColorStop(1, '#4a3122');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical wood grain streaks
  for (let i = 0; i < 42; i++) {
    const gx = Math.random() * w;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(54, 30, 16, 0.28)' : 'rgba(220, 180, 138, 0.14)';
    ctx.lineWidth = 2 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.bezierCurveTo(gx + 6, h * 0.35, gx - 6, h * 0.65, gx + 2, h);
    ctx.stroke();
  }

  return configureColorTexture(canvas, 4, true);
}

export function createStoneBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1200; i++) {
    const v = 95 + Math.floor(Math.random() * 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 3 + Math.random() * 3, 3 + Math.random() * 3);
  }
  return configureDataTexture(canvas, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// High-craft cel-shaded crouched cartoon explorer matching the screenshot! (512x768)
export function createExplorerTexture(mood: 'nervous' | 'panic' | 'happy'): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const ink = '#24140c';
  const skinBase = '#f7c39c';
  const skinShadow = '#e09b6e';
  const redMain = '#f24444';
  const redShade = '#c42222';
  const happyLift = mood === 'happy' ? -24 : 0;

  ctx.translate(0, happyLift);

  // Helper to outline & fill organic cel shapes
  const drawShape = (fn: () => void, fill: string | CanvasGradient, lw = 9) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.beginPath();
    fn();
    ctx.fill();
    ctx.stroke();
  };

  if (mood === 'happy') {
    // Joyful standing jump pose with arms raised high cheering!
    // Left & right bare legs
    drawShape(() => {
      ctx.moveTo(205, 490);
      ctx.quadraticCurveTo(182, 575, 168, 668);
      ctx.lineTo(212, 672);
      ctx.quadraticCurveTo(222, 585, 240, 496);
      ctx.closePath();
    }, skinBase);
    drawShape(() => {
      ctx.moveTo(278, 496);
      ctx.quadraticCurveTo(298, 585, 314, 670);
      ctx.lineTo(356, 662);
      ctx.quadraticCurveTo(334, 575, 312, 488);
      ctx.closePath();
    }, skinBase);

    // Feet
    drawShape(() => ctx.ellipse(180, 682, 34, 16, -0.15, 0, Math.PI * 2), skinBase);
    drawShape(() => ctx.ellipse(344, 676, 34, 16, 0.15, 0, Math.PI * 2), skinBase);

    // Cheering arms thrown skyward!
    drawShape(() => {
      ctx.moveTo(192, 352);
      ctx.quadraticCurveTo(126, 290, 108, 178);
      ctx.lineTo(148, 170);
      ctx.quadraticCurveTo(164, 268, 218, 330);
      ctx.closePath();
    }, skinBase);
    drawShape(() => {
      ctx.moveTo(320, 352);
      ctx.quadraticCurveTo(386, 290, 404, 178);
      ctx.lineTo(364, 170);
      ctx.quadraticCurveTo(348, 268, 294, 330);
      ctx.closePath();
    }, skinBase);

    // Happy fists
    drawShape(() => ctx.arc(124, 160, 26, 0, Math.PI * 2), skinBase);
    drawShape(() => ctx.arc(388, 160, 26, 0, Math.PI * 2), skinBase);

    // Torso
    drawShape(() => {
      ctx.moveTo(188, 326);
      ctx.quadraticCurveTo(178, 415, 198, 470);
      ctx.lineTo(314, 470);
      ctx.quadraticCurveTo(334, 415, 324, 326);
      ctx.closePath();
    }, skinBase);

    // Red shorts
    const sg = ctx.createLinearGradient(180, 440, 330, 540);
    sg.addColorStop(0, redMain);
    sg.addColorStop(1, redShade);
    drawShape(() => {
      ctx.roundRect(178, 434, 156, 92, 26);
    }, sg);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(256, 488);
    ctx.lineTo(256, 524);
    ctx.stroke();
  } else {
    // Signature crouched trembling 3/4 pose matching the screenshot!
    // Back leg
    drawShape(() => {
      ctx.moveTo(222, 476);
      ctx.quadraticCurveTo(318, 528, 292, 600);
      ctx.quadraticCurveTo(268, 668, 250, 704);
      ctx.lineTo(286, 706);
      ctx.quadraticCurveTo(312, 650, 332, 594);
      ctx.quadraticCurveTo(352, 526, 268, 466);
      ctx.closePath();
    }, skinShadow);

    // Front crouching leg
    drawShape(() => {
      ctx.moveTo(180, 480);
      ctx.quadraticCurveTo(262, 534, 240, 610);
      ctx.quadraticCurveTo(212, 672, 194, 704);
      ctx.lineTo(234, 708);
      ctx.quadraticCurveTo(260, 656, 286, 596);
      ctx.quadraticCurveTo(306, 528, 224, 468);
      ctx.closePath();
    }, skinBase);

    // Bare feet with curled toes facing right!
    drawShape(() => {
      ctx.moveTo(186, 700);
      ctx.quadraticCurveTo(240, 692, 288, 720);
      ctx.quadraticCurveTo(236, 732, 184, 724);
      ctx.closePath();
    }, skinBase, 8);
    drawShape(() => {
      ctx.moveTo(246, 698);
      ctx.quadraticCurveTo(300, 692, 344, 718);
      ctx.quadraticCurveTo(298, 730, 244, 722);
      ctx.closePath();
    }, skinShadow, 8);

    // Curved crouched torso
    const tg = ctx.createLinearGradient(148, 300, 275, 455);
    tg.addColorStop(0, skinShadow);
    tg.addColorStop(0.42, skinBase);
    tg.addColorStop(1, '#ffd9ba');
    drawShape(() => {
      ctx.moveTo(192, 308);
      ctx.quadraticCurveTo(132, 392, 166, 470);
      ctx.lineTo(268, 464);
      ctx.quadraticCurveTo(286, 386, 260, 310);
      ctx.closePath();
    }, tg);

    // Red adventure shorts
    const sg = ctx.createLinearGradient(150, 428, 290, 520);
    sg.addColorStop(0, redMain);
    sg.addColorStop(1, redShade);
    drawShape(() => {
      ctx.moveTo(160, 424);
      ctx.quadraticCurveTo(232, 412, 288, 434);
      ctx.quadraticCurveTo(306, 488, 286, 536);
      ctx.lineTo(212, 540);
      ctx.lineTo(196, 514);
      ctx.lineTo(164, 528);
      ctx.quadraticCurveTo(140, 482, 160, 424);
      ctx.closePath();
    }, sg);

    // Shorts side crease highlight
    ctx.strokeStyle = 'rgba(255, 160, 160, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(240, 438);
    ctx.quadraticCurveTo(262, 476, 256, 516);
    ctx.stroke();

    // Nervous back arm raised near chin
    drawShape(() => {
      ctx.moveTo(262, 332);
      ctx.quadraticCurveTo(348, 366, 374, 298);
      ctx.lineTo(396, 312);
      ctx.quadraticCurveTo(364, 410, 266, 378);
      ctx.closePath();
    }, skinShadow);
    // Clenched back hand
    drawShape(() => {
      ctx.ellipse(382, 284, 26, 32, 0.35, 0, Math.PI * 2);
    }, skinShadow, 8);

    // Nervous front arm bent tightly at chest
    drawShape(() => {
      ctx.moveTo(196, 344);
      ctx.quadraticCurveTo(186, 426, 272, 378);
      ctx.lineTo(294, 308);
      ctx.lineTo(320, 324);
      ctx.quadraticCurveTo(286, 426, 170, 430);
      ctx.quadraticCurveTo(148, 392, 166, 340);
      ctx.closePath();
    }, skinBase);
    // Clenched front hand with knuckles
    drawShape(() => {
      ctx.ellipse(308, 296, 28, 30, 0.25, 0, Math.PI * 2);
    }, skinBase, 8);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(296, 282);
    ctx.lineTo(318, 278);
    ctx.moveTo(296, 296);
    ctx.lineTo(320, 294);
    ctx.stroke();
  }

  // --- Head & Expressive Cartoon Face ---
  const hx = mood === 'happy' ? 256 : 254;
  const hy = mood === 'happy' ? 228 : 226;

  // Ears
  drawShape(() => ctx.ellipse(hx - 74, hy + 18, 18, 24, -0.2, 0, Math.PI * 2), skinShadow, 8);

  // Orange-brown hair fringe under back of cap
  drawShape(() => {
    ctx.moveTo(hx - 72, hy - 12);
    ctx.quadraticCurveTo(hx - 98, hy + 28, hx - 58, hy + 38);
    ctx.lineTo(hx - 40, hy - 8);
    ctx.closePath();
  }, '#d96e1c', 8);

  // Head silhouette with warm skin shading
  const hg = ctx.createRadialGradient(hx + 22, hy - 12, 12, hx, hy + 12, 92);
  hg.addColorStop(0, '#ffe0c4');
  hg.addColorStop(0.65, skinBase);
  hg.addColorStop(1, skinShadow);
  drawShape(() => ctx.ellipse(hx, hy + 8, 78, 82, mood === 'happy' ? 0 : 0.14, 0, Math.PI * 2), hg);

  // Spiky orange hair peeking out the front under the red cap
  drawShape(() => {
    ctx.moveTo(hx - 62, hy - 26);
    ctx.lineTo(hx - 48, hy + 4);
    ctx.lineTo(hx - 24, hy - 18);
    ctx.lineTo(hx - 2, hy + 8);
    ctx.lineTo(hx + 20, hy - 18);
    ctx.lineTo(hx + 52, hy - 4);
    ctx.lineTo(hx + 58, hy - 34);
    ctx.closePath();
  }, '#e07a1b', 7);

  // Red curved baseball adventure cap
  const cg = ctx.createLinearGradient(hx - 82, hy - 98, hx + 82, hy - 24);
  cg.addColorStop(0, '#ff6459');
  cg.addColorStop(0.55, redMain);
  cg.addColorStop(1, redShade);
  drawShape(() => {
    ctx.moveTo(hx - 78, hy - 26);
    ctx.quadraticCurveTo(hx - 68, hy - 118, hx + 6, hy - 112);
    ctx.quadraticCurveTo(hx + 72, hy - 104, hx + 80, hy - 28);
    ctx.quadraticCurveTo(hx, hy - 54, hx - 78, hy - 26);
    ctx.closePath();
  }, cg);

  // Curved baseball cap visor brim facing right!
  drawShape(() => {
    ctx.moveTo(hx - 82, hy - 24);
    ctx.quadraticCurveTo(hx + 18, hy - 74, hx + 114, hy - 32);
    ctx.quadraticCurveTo(hx + 34, hy - 38, hx - 82, hy - 24);
    ctx.closePath();
  }, redShade, 8);

  // Worried forehead blue-tint shadow when panicking!
  if (mood === 'panic' || mood === 'nervous') {
    const shadeG = ctx.createLinearGradient(hx, hy - 40, hx, hy + 8);
    shadeG.addColorStop(0, 'rgba(30, 64, 175, 0.34)');
    shadeG.addColorStop(1, 'rgba(30, 64, 175, 0)');
    ctx.fillStyle = shadeG;
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy - 12, 58, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Huge expressive cartoon eyes!
  const eyeOffsets = mood === 'happy' ? [-26, 26] : [-12, 34];
  eyeOffsets.forEach((ox) => {
    drawShape(() => {
      ctx.ellipse(hx + ox, hy + 12, 22, mood === 'panic' ? 28 : 23, 0, 0, Math.PI * 2);
    }, '#ffffff', 6);
    // Pupils look UP at the hanging boulder when nervous/panic!
    const py = mood === 'happy' ? hy + 10 : hy - 1;
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(hx + ox + (mood === 'happy' ? 0 : 4), py, mood === 'panic' ? 7 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx + ox + (mood === 'happy' ? -3 : 2), py - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Eyebrows
  ctx.strokeStyle = '#9a4310';
  ctx.lineWidth = 8;
  if (mood === 'happy') {
    ctx.beginPath();
    ctx.moveTo(hx - 48, hy - 16);
    ctx.quadraticCurveTo(hx - 26, hy - 34, hx - 4, hy - 16);
    ctx.moveTo(hx + 4, hy - 16);
    ctx.quadraticCurveTo(hx + 26, hy - 34, hx + 48, hy - 16);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx - 38, hy - 10);
    ctx.lineTo(hx - 2, hy - 26);
    ctx.moveTo(hx + 58, hy - 12);
    ctx.lineTo(hx + 22, hy - 26);
    ctx.stroke();
  }

  // Expressive mouth
  if (mood === 'happy') {
    drawShape(() => {
      ctx.arc(hx, hy + 46, 30, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
    }, '#7a1212', 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx - 22, hy + 48, 44, 10);
  } else {
    // Wide trembling grimace with clenched white teeth
    drawShape(() => {
      ctx.moveTo(hx - 14, hy + 48);
      ctx.quadraticCurveTo(hx + 16, hy + 38, hx + 46, hy + 50);
      ctx.quadraticCurveTo(hx + 16, hy + (mood === 'panic' ? 84 : 74), hx - 14, hy + 68);
      ctx.closePath();
    }, '#5c0e0e', 6);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy + 50);
    ctx.lineTo(hx + 40, hy + 52);
    ctx.lineTo(hx + 34, hy + 64);
    ctx.lineTo(hx - 8, hy + 62);
    ctx.closePath();
    ctx.fill();
  }

  // Flying cyan cartoon tears & sweat splashes matching the screenshot!
  if (mood === 'nervous' || mood === 'panic') {
    const tears: [number, number, number][] = [
      [hx - 54, hy + 18, -0.9],
      [hx - 86, hy + 42, -1.1],
      [hx + 76, hy + 6, 0.9],
      ...(mood === 'panic' ? ([[hx + 104, hy + 28, 1.15], [hx - 70, hy + 72, -1.2]] as [number, number, number][]) : []),
    ];
    tears.forEach(([tx, ty, rot]) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.fillStyle = '#38e8ff';
      ctx.strokeStyle = '#027599';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(16, 4, 0, 22);
      ctx.quadraticCurveTo(-16, 4, 0, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else {
    // Celebratory sparkles around happy explorer
    ctx.fillStyle = '#fde047';
    [[118, 96], [396, 98], [160, 240], [362, 232]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore();
  const tex = configureColorTexture(canvas, 8);
  const url = mood === 'happy' ? ASSET_URLS.explorerHappy : ASSET_URLS.explorerPanic;
  return attachSpriteImage(tex, url, 'green');
}

export function createPowerUpSpriteTexture(type: PowerUpType): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();
  ctx.translate(cx, cy);

  const badgeColor =
    type === 'bomb'
      ? '#f97316'
      : type === 'reverse'
        ? '#7e22ce'
        : type === 'slow'
          ? '#0284c7'
          : '#eab308';
  const rimColor =
    type === 'bomb'
      ? '#fef08a'
      : type === 'reverse'
        ? '#f3e8ff'
        : type === 'slow'
          ? '#e0f2fe'
          : '#fef9c3';

  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fillStyle = badgeColor;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = rimColor;
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'bomb') {
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rad = i % 2 === 0 ? 27 : 12;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
  } else if (type === 'reverse') {
    ctx.beginPath();
    ctx.moveTo(12, -16);
    ctx.lineTo(-4, 0);
    ctx.lineTo(12, 16);
    ctx.moveTo(-4, -16);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-4, 16);
    ctx.stroke();
  } else if (type === 'slow') {
    ctx.beginPath();
    ctx.moveTo(-16, -18);
    ctx.lineTo(16, -18);
    ctx.lineTo(0, 0);
    ctx.lineTo(16, 18);
    ctx.lineTo(-16, 18);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'accuracy') {
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.moveTo(-26, 0);
    ctx.lineTo(-8, 0);
    ctx.moveTo(8, 0);
    ctx.lineTo(26, 0);
    ctx.moveTo(0, -26);
    ctx.lineTo(0, -8);
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 26);
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
