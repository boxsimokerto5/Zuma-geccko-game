import * as THREE from 'three';
import { BALL_RADIUS, TempleTheme } from './types';
import { TrackLUT } from './levels';
import {
  createBladeTexture,
  createBoulderSpriteTexture,
  createContactShadowTexture,
  createExplorerTexture,
  createJungleMeadowTexture,
  createRopesSpriteTexture,
  createScarabMedallionTexture,
  createStoneBumpTexture,
  createStraightRopesSpriteTexture,
  createWoodFrameTexture,
} from './textures';

export interface FrogRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  mouthSocket: THREE.Object3D;
  nextOrbMat: THREE.MeshPhysicalMaterial;
  nextOrbMesh: THREE.Mesh;
  aimLineGroup: THREE.Group;
  aimDots: THREE.Mesh[];
  aimHitRing: THREE.Mesh;
  setAimAngle(angleY: number): void;
  setSwapBounce(t: number): void;
  setRecoil(amount: number): void;
  updateIdle(elapsed: number): void;
}

export interface SkullPortalRig {
  group: THREE.Group;
  setDanger(danger: number, elapsed: number): void;
}

export interface RescueTrapRig {
  group: THREE.Group;
  bladeGroup: THREE.Group;
  boulderGroup: THREE.Group;
  ropeGroup: THREE.Group;
  explorerPlane: THREE.Mesh;
  setMood(mood: 'nervous' | 'panic' | 'happy'): void;
  updateTrap(elapsed: number, danger: number, droppedProgress: number): void;
  dispose(): void;
}

export interface TempleArenaRig {
  group: THREE.Group;
  rivetsMesh: THREE.InstancedMesh;
  rivetCount: number;
  disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>;
  fitBackground(centerX: number, centerZ: number, viewW: number, viewH: number): void;
  updateArena(elapsed: number, danger: number): void;
}

// Iconic Ornate Golden Scarab Beetle Shooter matching Screenshots 1 & 2!
export function buildFrogIdol(stoneBump: THREE.Texture): FrogRig {
  const group = new THREE.Group();

  // Warm carved round sandstone & gold medallion pedestal
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xa67c52,
    roughness: 0.72,
    metalness: 0.08,
    bumpMap: stoneBump,
    bumpScale: 0.035,
  });
  const darkRingMat = new THREE.MeshStandardMaterial({
    color: 0x5c381a,
    roughness: 0.65,
    metalness: 0.15,
  });
  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.66, 0.24, 32), darkRingMat);
  plinthBase.position.y = 0.12;
  plinthBase.receiveShadow = true;
  plinthBase.castShadow = true;
  group.add(plinthBase);

  const plinthTop = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.4, 0.12, 32), plinthMat);
  plinthTop.position.y = 0.28;
  plinthTop.receiveShadow = true;
  group.add(plinthTop);

  const shadowTex = createContactShadowTexture();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 4.5),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  // Rotating scarab body group (faces +Z by default)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.36;
  group.add(bodyGroup);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf7b91c,
    roughness: 0.22,
    metalness: 0.85,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e12,
    roughness: 0.46,
    metalness: 0.65,
  });

  // Ornate rotating golden scarab medallion using crisp illustrated beetle artwork
  const scarabTex = createScarabMedallionTexture();
  const bodyDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.12, 0.14, 32),
    bronzeMat,
  );
  bodyDisc.position.set(0, 0.3, 0);
  bodyDisc.castShadow = true;
  bodyGroup.add(bodyDisc);

  const scarabPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.96, 3.96),
    new THREE.MeshBasicMaterial({
      map: scarabTex,
      transparent: true,
      alphaTest: 0.12,
      depthWrite: true,
      toneMapped: false,
    }),
  );
  // Rotate so top of texture (front pincers) faces local +Z toward mouthSocket
  scarabPlane.rotation.set(-Math.PI / 2, 0, Math.PI);
  scarabPlane.position.set(0, 0.62, 0.02);
  bodyGroup.add(scarabPlane);

  // Glowing golden-rimmed dorsal socket displaying the NEXT marble color inside the scarab's central bezel ring!
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 10, 22), goldMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0.69, -0.32);
  bodyGroup.add(bezel);

  const nextOrbMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b63e5,
    emissive: 0x041e5e,
    emissiveIntensity: 0.12,
    roughness: 0.14,
    metalness: 0.04,
    envMapIntensity: 0.22,
    clearcoat: 0.55,
    clearcoatRoughness: 0.04,
  });
  const nextOrbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), nextOrbMat);
  nextOrbMesh.position.set(0, 0.78, -0.32);
  nextOrbMesh.castShadow = true;
  bodyGroup.add(nextOrbMesh);

  // Held marble socket in front between the scarab's golden pincers
  const mouthSocket = new THREE.Object3D();
  mouthSocket.position.set(0, 0.58, 1.56);
  bodyGroup.add(mouthSocket);

  // Subtle aim guide dots & accuracy lock ring
  const aimLineGroup = new THREE.Group();
  aimLineGroup.position.set(0, 0.58, 1.9);
  bodyGroup.add(aimLineGroup);

  const aimDots: THREE.Mesh[] = [];
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xfff59d,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  for (let i = 0; i < 16; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), dotMat);
    dot.position.set(0, 0, i * 0.88 + 0.45);
    dot.visible = i < 5;
    aimLineGroup.add(dot);
    aimDots.push(dot);
  }

  const aimHitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.76, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  aimHitRing.rotation.x = -Math.PI / 2;
  aimHitRing.visible = false;
  group.add(aimHitRing);

  return {
    group,
    bodyGroup,
    mouthSocket,
    nextOrbMat,
    nextOrbMesh,
    aimLineGroup,
    aimDots,
    aimHitRing,
    setAimAngle(angleY: number) {
      bodyGroup.rotation.y = angleY;
    },
    setSwapBounce(t: number) {
      const s = Math.sin(t * Math.PI);
      nextOrbMesh.scale.setScalar(1 + s * 0.36);
      scarabPlane.scale.set(1 + s * 0.08, 1 + s * 0.08, 1);
      bodyGroup.position.y = 0.36 + s * 0.1;
    },
    setRecoil(amount: number) {
      bodyGroup.scale.set(1 + amount * 0.08, 1 - amount * 0.04, 1 - amount * 0.07);
      scarabPlane.scale.set(1 + amount * 0.06, 1 - amount * 0.03, 1);
    },
    updateIdle(elapsed: number) {
      nextOrbMesh.position.y = 0.78 + Math.sin(elapsed * 4.0) * 0.04;
      scarabPlane.position.y = 0.62 + Math.sin(elapsed * 2.8) * 0.025;
    },
  };
}

// Dark carved wooden-rim spiral vortex pit matching Screenshot 2 bottom-left exit!
export function buildSunSkullPortal(goldColor: number): SkullPortalRig {
  const group = new THREE.Group();

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x6b4728,
    roughness: 0.6,
    metalness: 0.2,
  });
  const innerRimMat = new THREE.MeshStandardMaterial({
    color: 0x3b2412,
    roughness: 0.72,
  });
  const pitMat = new THREE.MeshStandardMaterial({
    color: 0x0d0907,
    roughness: 0.96,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: goldColor,
    emissive: 0xff5a1f,
    emissiveIntensity: 0.12,
    roughness: 0.35,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.2, 12, 28), rimMat);
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 0.2;
  outerRing.castShadow = true;
  group.add(outerRing);

  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.12, 10, 24), innerRimMat);
  midRing.rotation.x = Math.PI / 2;
  midRing.position.y = 0.14;
  group.add(midRing);

  const dangerRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.06, 8, 28), glowMat);
  dangerRing.rotation.x = Math.PI / 2;
  dangerRing.position.y = 0.28;
  group.add(dangerRing);

  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.22, 24), pitMat);
  pit.position.y = 0.08;
  group.add(pit);

  return {
    group,
    setDanger(danger: number, elapsed: number) {
      const open = THREE.MathUtils.clamp((danger - 0.52) / 0.48, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (6 + open * 10));
      glowMat.emissiveIntensity = 0.08 + open * (1.4 + pulse * 1.1);
      dangerRing.scale.setScalar(1 + open * pulse * 0.12);
    },
  };
}

// Sandstone cave tunnel entrance decorated with a cheerful white daisy flower (Screenshot 2!)
export function buildEntranceGate(theme: TempleTheme, stoneBump: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd99b4e,
    roughness: 0.78,
    metalness: 0.05,
    bumpMap: stoneBump,
    bumpScale: 0.045,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1a0e08,
    roughness: 0.96,
  });

  const block = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.5, 1.35), stoneMat);
  block.position.set(0, 0.75, 0);
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 1.15), stoneMat);
  roof.position.set(0, 1.6, -0.05);
  roof.castShadow = true;
  group.add(roof);

  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.15, 0.85), darkMat);
  tunnel.position.set(0, 0.58, 0.32);
  group.add(tunnel);

  // Cute white tropical flower accent on corner!
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const centerMat = new THREE.MeshStandardMaterial({ color: theme.flowerColor || 0xfacc15, roughness: 0.4 });
  const flower = new THREE.Group();
  flower.position.set(0.88, 1.52, 0.45);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), petalMat);
    p.position.set(Math.cos(a) * 0.22, 0.04, Math.sin(a) * 0.22);
    p.scale.set(1, 0.45, 1);
    flower.add(p);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), centerMat);
  core.position.y = 0.08;
  flower.add(core);
  group.add(flower);

  return group;
}

// Rescue Mode wooden chamber, suspended cracked boulder, rope, sliding blade & cartoon explorer!
export function buildRescueTrap(
  chamberPos: [number, number],
  ropePos: [number, number],
  stoneBump: THREE.Texture,
): RescueTrapRig {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  const boulderTex = createBoulderSpriteTexture();
  const ropesTex = createRopesSpriteTexture();
  const straightRopesTex = createStraightRopesSpriteTexture();
  const bladeTex = createBladeTexture();
  const woodTex = createWoodFrameTexture();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.72,
    bumpMap: stoneBump,
    bumpScale: 0.03,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.9,
  });
  disposables.push(boulderTex, ropesTex, straightRopesTex, bladeTex, woodTex, woodMat, woodDarkMat);

  // Beveled U-shaped wooden rescue chamber matching the reference screenshot!
  const chamber = new THREE.Group();
  chamber.position.set(chamberPos[0], 0, chamberPos[1]);
  group.add(chamber);

  // Flush inner wooden floor slab aligned strictly inside the side walls and bottom beam (zero overhang!)
  const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 7.2), woodDarkMat);
  floorSlab.position.set(0, 0.1, -0.3);
  floorSlab.receiveShadow = true;
  chamber.add(floorSlab);

  // Left & right raised wooden side walls with rounded top bevel trim
  [-2.8, 2.8].forEach((wx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.0, 7.6), woodMat);
    wall.position.set(wx, 0.5, -0.45);
    wall.castShadow = true;
    wall.receiveShadow = true;
    chamber.add(wall);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.0, 14), woodMat);
    cap.position.set(wx, 0.5, -4.25);
    chamber.add(cap);
  });

  // Heavy bottom horizontal wooden beam
  const bottomBeam = new THREE.Mesh(new THREE.BoxGeometry(6.24, 1.0, 0.66), woodMat);
  bottomBeam.position.set(0, 0.5, 3.3);
  bottomBeam.castShadow = true;
  chamber.add(bottomBeam);

  // Soft contact shadow directly under the crouched explorer
  const expShadowTex = createContactShadowTexture();
  const expShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.0),
    new THREE.MeshBasicMaterial({ map: expShadowTex, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  expShadow.rotation.x = -Math.PI / 2;
  expShadow.position.set(0, 0.22, 2.15);
  chamber.add(expShadow);
  disposables.push(expShadowTex);

  // High-detail cel-shaded crouched cartoon explorer standing inside the trap!
  const texNervous = createExplorerTexture('nervous');
  const texPanic = createExplorerTexture('panic');
  const texHappy = createExplorerTexture('happy');
  disposables.push(texNervous, texPanic, texHappy);

  const explorerMat = new THREE.MeshBasicMaterial({
    map: texNervous,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  // Exact 3:4 aspect ratio matching explorer_panic / explorer_happy sprites
  const explorerGeo = new THREE.PlaneGeometry(3.85, 5.13);
  const explorerPlane = new THREE.Mesh(explorerGeo, explorerMat);
  explorerPlane.rotation.x = -Math.PI * 0.42;
  explorerPlane.position.set(0.05, 1.38, 0.35);
  chamber.add(explorerPlane);
  disposables.push(explorerGeo, explorerMat);

  // Illustrated cracked granite boulder sprite suspended above the wooden frame!
  const boulderGroup = new THREE.Group();
  boulderGroup.position.set(ropePos[0], 1.48, ropePos[1] + 2.25);
  group.add(boulderGroup);

  const boulderPlaneGeo = new THREE.PlaneGeometry(4.6, 3.0);
  const boulderPlaneMat = new THREE.MeshBasicMaterial({
    map: boulderTex,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const boulderSprite = new THREE.Mesh(boulderPlaneGeo, boulderPlaneMat);
  boulderSprite.rotation.x = -Math.PI / 2;
  boulderGroup.add(boulderSprite);
  disposables.push(boulderPlaneGeo, boulderPlaneMat);

  // 3 braided vertical hemp ropes cutout sprite extending straight UP through the top rail!
  const ropeGroup = new THREE.Group();
  ropeGroup.position.set(ropePos[0], 1.18, ropePos[1] - 0.15);
  group.add(ropeGroup);

  const ropesPlaneGeo = new THREE.PlaneGeometry(4.6, 2.64);
  const ropesPlaneMat = new THREE.MeshBasicMaterial({
    map: ropesTex,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const ropesLower = new THREE.Mesh(ropesPlaneGeo, ropesPlaneMat);
  ropesLower.rotation.x = -Math.PI / 2;
  ropeGroup.add(ropesLower);

  // Seamless knot-free straight vertical rope continuation rising cleanly off the top edge of any viewport!
  const straightGeo = new THREE.PlaneGeometry(4.6, 2.2);
  const straightMat = new THREE.MeshBasicMaterial({
    map: straightRopesTex,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  for (let ri = 0; ri < 4; ri++) {
    const seg = new THREE.Mesh(straightGeo, straightMat);
    seg.rotation.x = -Math.PI / 2;
    // Flip alternate strips so slight natural rope lean joins seamlessly with zero step
    if (ri % 2 === 1) seg.scale.y = -1;
    seg.position.set(0, -0.002 * ri, -2.18 - ri * 2.1);
    ropeGroup.add(seg);
  }
  disposables.push(ropesPlaneGeo, ropesPlaneMat, straightGeo, straightMat);

  // Subtle amber frayed-rope target glow right on the right braided rope!
  const knotGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffd54f,
      transparent: true,
      opacity: 0.65,
      toneMapped: false,
    }),
  );
  knotGlow.position.set(0.76, 0.2, 0.15);
  ropeGroup.add(knotGlow);

  // Calibrated wood-handle steel knife blade (flipped so RIGHT handle hugs lead marble & LEFT tip slices right rope!)
  const bladeGroup = new THREE.Group();
  const bladePlaneMat = new THREE.MeshBasicMaterial({
    map: bladeTex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  // Exact 16:9 ratio matching knife_blade_1798447295520.jpg
  const bladePlaneGeo = new THREE.PlaneGeometry(3.0, 1.6875);
  const bladeMesh = new THREE.Mesh(bladePlaneGeo, bladePlaneMat);
  bladeMesh.rotation.x = -Math.PI / 2;
  bladeMesh.scale.set(-1, -1, 1);
  bladeMesh.position.set(0.62, 0.66, 0);
  bladeGroup.add(bladeMesh);
  group.add(bladeGroup);
  disposables.push(bladePlaneGeo, bladePlaneMat);

  let currentMood: 'nervous' | 'panic' | 'happy' = 'nervous';

  return {
    group,
    bladeGroup,
    boulderGroup,
    ropeGroup,
    explorerPlane,
    setMood(mood) {
      if (currentMood === mood) return;
      currentMood = mood;
      explorerMat.map = mood === 'happy' ? texHappy : mood === 'panic' ? texPanic : texNervous;
      explorerMat.needsUpdate = true;
    },
    updateTrap(elapsed, danger, droppedProgress) {
      if (droppedProgress > 0) {
        // Boulder drops sharply onto chamber!
        ropeGroup.visible = false;
        const dropZ = ropePos[1] + 2.25 + droppedProgress * 4.5;
        boulderGroup.position.set(ropePos[0], 1.48 - droppedProgress * 0.28, dropZ);
        boulderGroup.rotation.y = droppedProgress * 0.14;
        explorerPlane.scale.y = Math.max(0.28, 1 - droppedProgress * 0.72);
        return;
      }

      ropeGroup.visible = true;
      explorerPlane.scale.y = 1;
      const shake = currentMood === 'happy' ? 0 : (0.04 + danger * 0.14);
      explorerPlane.position.x = Math.sin(elapsed * 26) * shake;
      if (currentMood === 'happy') {
        explorerPlane.position.y = 1.38 + Math.abs(Math.sin(elapsed * 8)) * 0.55;
      } else {
        explorerPlane.position.y = 1.38;
      }
      boulderGroup.position.set(ropePos[0], 1.48, ropePos[1] + 2.25);
      boulderGroup.rotation.y = Math.sin(elapsed * (3 + danger * 9)) * (0.02 + danger * 0.075);
      knotGlow.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.2 + danger * 0.4);
      (knotGlow.material as THREE.MeshBasicMaterial).color.setHex(danger > 0.7 ? 0xff3b30 : 0xffd54f);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function buildTrackChannelGeometry(lut: TrackLUT, halfWidth: number, yOffset: number): THREE.BufferGeometry {
  const segs = 360;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const dist = (i / segs) * lut.length;
    lut.sampleAt(dist, pos, tan);
    side.set(-tan.z, 0, tan.x).normalize();

    const lx = pos.x - side.x * halfWidth;
    const lz = pos.z - side.z * halfWidth;
    const rx = pos.x + side.x * halfWidth;
    const rz = pos.z + side.z * halfWidth;

    positions.push(lx, yOffset, lz, rx, yOffset, rz);
    uvs.push(0, i / 12, 1, i / 12);

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Counter-clockwise winding facing straight UP (+Y) so track rails are never back-face culled!
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildTempleArena(
  theme: TempleTheme,
  lut: TrackLUT,
  maxAnisotropy: number,
  isRescue = false,
): TempleArenaRig {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  const stoneBump = createStoneBumpTexture();
  const floorTex = createJungleMeadowTexture(theme, maxAnisotropy, isRescue);
  disposables.push(stoneBump, floorTex);

  // Dynamic 4:3 sunlit jungle meadow PlaneGeometry scaled via cover math to ALWAYS fill 100% of any viewport!
  const BASE_BG_W = 28.0;
  const BASE_BG_H = 21.0;
  const BG_ASPECT = BASE_BG_W / BASE_BG_H;
  const floorGeo = new THREE.PlaneGeometry(BASE_BG_W, BASE_BG_H);
  const floorMat = new THREE.MeshBasicMaterial({
    map: floorTex,
    toneMapped: false,
    depthWrite: true,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -0.04, 0);
  floorMesh.renderOrder = -2;
  group.add(floorMesh);
  disposables.push(floorGeo, floorMat);

  // Outer lush deep jungle canopy fallback far below plane
  const outerGeo = new THREE.PlaneGeometry(240, 220);
  const outerMat = new THREE.MeshBasicMaterial({
    color: theme.bgHex,
    toneMapped: false,
  });
  const outerFloor = new THREE.Mesh(outerGeo, outerMat);
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.8;
  group.add(outerFloor);
  disposables.push(outerGeo, outerMat);

  // Rich mossy forest track rail bed matching the sunlit jungle palette (marbles pop cleanly without stark black lines)
  const curbGeo = buildTrackChannelGeometry(lut, BALL_RADIUS + 0.18, 0.04);
  const curbMat = new THREE.MeshBasicMaterial({
    color: 0x2c6626,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const curbMesh = new THREE.Mesh(curbGeo, curbMat);
  curbMesh.renderOrder = -1;
  group.add(curbMesh);
  disposables.push(curbGeo, curbMat);

  const grooveGeo = buildTrackChannelGeometry(lut, BALL_RADIUS + 0.05, 0.065);
  const grooveMat = new THREE.MeshBasicMaterial({
    color: 0x173617,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const grooveMesh = new THREE.Mesh(grooveGeo, grooveMat);
  grooveMesh.renderOrder = 0;
  group.add(grooveMesh);
  disposables.push(grooveGeo, grooveMat);

  // Subtle gold/amber danger indicator rivets tucked cleanly along the outer rim of the final 32%
  const rivetCount = 30;
  const rivetGeo = new THREE.CylinderGeometry(0.085, 0.105, 0.075, 8);
  const rivetMat = new THREE.MeshStandardMaterial({
    color: theme.goldColor,
    emissive: 0xff5a00,
    emissiveIntensity: 0.12,
    roughness: 0.3,
    metalness: 0.75,
  });
  const rivetsMesh = new THREE.InstancedMesh(rivetGeo, rivetMat, rivetCount);
  rivetsMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const rPos = new THREE.Vector3();
  const rTan = new THREE.Vector3();
  for (let i = 0; i < rivetCount; i++) {
    const t = 0.68 + (i / (rivetCount - 1)) * 0.3;
    lut.sampleAt(t * lut.length, rPos, rTan);
    const nx = -rTan.z;
    const nz = rTan.x;
    const sideSign = i % 2 === 0 ? 1 : -1;
    dummy.position.set(rPos.x + nx * sideSign * (BALL_RADIUS + 0.14), 0.08, rPos.z + nz * sideSign * (BALL_RADIUS + 0.14));
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    rivetsMesh.setMatrixAt(i, dummy.matrix);
    rivetsMesh.setColorAt(i, new THREE.Color(theme.goldColor));
  }
  rivetsMesh.instanceMatrix.needsUpdate = true;
  if (rivetsMesh.instanceColor) rivetsMesh.instanceColor.needsUpdate = true;
  rivetsMesh.computeBoundingSphere();
  group.add(rivetsMesh);
  disposables.push(rivetGeo, rivetMat);

  // Cute subtle yellow/white jungle flower accents around the meadow edges (keeps illustrated foliage borders clean!)
  const flGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 7);
  const flMat = new THREE.MeshStandardMaterial({ color: theme.flowerColor, roughness: 0.5 });
  const flCoords: [number, number][] = [
    [-11.8, -6.2], [-11.4, 6.8], [11.6, -6.0], [11.9, 6.6],
  ];
  const flowers = new THREE.InstancedMesh(flGeo, flMat, flCoords.length);
  flCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 0.06, z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.setScalar(0.8 + (i % 2) * 0.2);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
  });
  flowers.instanceMatrix.needsUpdate = true;
  flowers.computeBoundingSphere();
  group.add(flowers);
  disposables.push(flGeo, flMat);

  // Entrance sandstone cave tunnel with flower
  const startPos = new THREE.Vector3();
  const startTan = new THREE.Vector3();
  lut.sampleAt(0, startPos, startTan);
  const gate = buildEntranceGate(theme, stoneBump);
  gate.position.set(startPos.x, 0, startPos.z);
  gate.rotation.y = Math.atan2(startTan.x, startTan.z);
  group.add(gate);

  const colorTmp = new THREE.Color();
  const baseGoldColor = new THREE.Color(theme.goldColor);
  const hotRedColor = new THREE.Color(0xff3b30);

  return {
    group,
    rivetsMesh,
    rivetCount,
    disposables,
    fitBackground(centerX: number, centerZ: number, viewW: number, viewH: number) {
      // Exact CSS object-fit: cover math with slight bleed margin so zero green bars ever appear!
      const bleed = 1.06;
      const targetW = viewW * bleed;
      const targetH = viewH * bleed;
      let coverW: number;
      let coverH: number;
      if (targetW / Math.max(0.01, targetH) > BG_ASPECT) {
        coverW = targetW;
        coverH = targetW / BG_ASPECT;
      } else {
        coverH = targetH;
        coverW = targetH * BG_ASPECT;
      }
      floorMesh.position.set(centerX, -0.04, centerZ);
      floorMesh.scale.set(coverW / BASE_BG_W, coverH / BASE_BG_H, 1);
    },
    updateArena(elapsed: number, danger: number) {
      const warn = THREE.MathUtils.clamp((danger - 0.58) / 0.42, 0, 1);
      for (let i = 0; i < rivetCount; i++) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 9 - i * 0.5);
        colorTmp.copy(baseGoldColor).lerp(hotRedColor, warn * wave);
        rivetsMesh.setColorAt(i, colorTmp);
      }
      if (rivetsMesh.instanceColor) rivetsMesh.instanceColor.needsUpdate = true;
      rivetMat.emissiveIntensity = 0.1 + warn * 1.1;
    },
  };
}

export function buildBonusCoin(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0x8a5200,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.92,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xd97706,
    emissiveIntensity: 0.5,
    roughness: 0.25,
    metalness: 0.85,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.16, 16), goldMat);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  group.add(disc);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 8, 16), innerMat);
  group.add(ring);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), innerMat);
  gem.scale.set(1, 1, 0.7);
  group.add(gem);

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = -0.58;
  group.add(aura);

  return group;
}
