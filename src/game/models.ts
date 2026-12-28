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
  createStoneScarabBaseTexture,
  createStoneTrackTexture,
  createStraightRopesSpriteTexture,
  createWoodFrameTexture,
  createWoodenCageTexture,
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

  // Crisp illustrated top-down circular carved sandstone Aztec pedestal under the golden scarab!
  const scarabBaseTex = createStoneScarabBaseTexture();
  const basePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(4.15, 4.15),
    new THREE.MeshBasicMaterial({
      map: scarabBaseTex,
      transparent: true,
      alphaTest: 0.14,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  basePlate.rotation.x = -Math.PI / 2;
  basePlate.position.y = 0.08;
  group.add(basePlate);

  const shadowTex = createContactShadowTexture();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.9, 4.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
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

  // Warm glowing tapered golden aim guide dots
  const aimLineGroup = new THREE.Group();
  aimLineGroup.position.set(0, 0.58, 1.9);
  bodyGroup.add(aimLineGroup);

  const aimDots: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const dotMat = new THREE.MeshBasicMaterial({
      color: i < 6 ? 0xfff3a1 : 0xfacc15,
      transparent: true,
      opacity: Math.max(0.28, 0.92 - t * 0.55),
      depthWrite: false,
      toneMapped: false,
    });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.115 * (1 - t * 0.35), 8, 8), dotMat);
    dot.position.set(0, 0, i * 0.82 + 0.42);
    dot.visible = i < 7;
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

// Weathered carved stone temple entrance gate matching the Aztec brick track!
export function buildEntranceGate(theme: TempleTheme, stoneBump: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xb5a283,
    roughness: 0.8,
    metalness: 0.04,
    bumpMap: stoneBump,
    bumpScale: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x806e54,
    roughness: 0.85,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x261d14,
    roughness: 0.96,
  });

  const block = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.35, 1.25), stoneMat);
  block.position.set(0, 0.68, 0);
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.28, 1.48), rimMat);
  cap.position.set(0, 1.42, 0);
  cap.castShadow = true;
  group.add(cap);

  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.05, 0.92), darkMat);
  tunnel.position.set(0, 0.54, 0.34);
  group.add(tunnel);

  // Mossy corner leaf patch & cheerful tropical flower matching the jungle track!
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x52a82b, roughness: 0.72 });
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mossMat);
  moss.position.set(-0.95, 1.48, 0.36);
  moss.scale.set(1.2, 0.45, 0.9);
  group.add(moss);

  const petalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const centerMat = new THREE.MeshStandardMaterial({ color: theme.flowerColor || 0xfacc15, roughness: 0.4 });
  const flower = new THREE.Group();
  flower.position.set(0.95, 1.56, 0.4);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), petalMat);
    p.position.set(Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2);
    p.scale.set(1, 0.45, 1);
    flower.add(p);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), centerMat);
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
  const cageTex = createWoodenCageTexture();
  const bladeTex = createBladeTexture();
  const woodTex = createWoodFrameTexture();
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.9,
  });
  disposables.push(boulderTex, ropesTex, straightRopesTex, cageTex, bladeTex, woodTex, woodDarkMat);

  // Illustrated rustic wooden cage with metallic vertical iron bars matching the target mockup!
  const chamber = new THREE.Group();
  chamber.position.set(chamberPos[0], 0, chamberPos[1]);
  group.add(chamber);

  // Subtle recessed dark-wood shadow backing inside the cage so the explorer pops vividly
  const cageShadowBack = new THREE.Mesh(
    new THREE.PlaneGeometry(4.75, 4.9),
    new THREE.MeshBasicMaterial({
      color: 0x261a0e,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  cageShadowBack.rotation.x = -Math.PI / 2;
  cageShadowBack.position.set(0, 0.05, 0.1);
  chamber.add(cageShadowBack);

  // Ground contact shadow right below the cage and boy
  const expShadowTex = createContactShadowTexture();
  const expShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 5.2),
    new THREE.MeshBasicMaterial({ map: expShadowTex, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  expShadow.rotation.x = -Math.PI / 2;
  expShadow.position.set(0, 0.02, 0.35);
  chamber.add(expShadow);
  disposables.push(expShadowTex);

  // High-detail cel-shaded crouched cartoon explorer standing INSIDE behind the iron bars!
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
  const explorerGeo = new THREE.PlaneGeometry(3.35, 4.46);
  const explorerPlane = new THREE.Mesh(explorerGeo, explorerMat);
  explorerPlane.rotation.x = -Math.PI * 0.46;
  explorerPlane.position.set(-0.04, 0.72, 0.25);
  explorerPlane.renderOrder = 2;
  chamber.add(explorerPlane);
  disposables.push(explorerGeo, explorerMat);

  // Illustrated wooden cage front sprite layered cleanly IN FRONT of the explorer (transparent gaps between iron bars!)
  const cageGeo = new THREE.PlaneGeometry(5.75, 5.75);
  const cageMat = new THREE.MeshBasicMaterial({
    map: cageTex,
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: false,
  });
  const cageFront = new THREE.Mesh(cageGeo, cageMat);
  cageFront.rotation.x = -Math.PI / 2;
  cageFront.position.set(0, 1.38, 0.15);
  cageFront.renderOrder = 3;
  chamber.add(cageFront);
  disposables.push(cageGeo, cageMat);

  // Illustrated cracked granite boulder sprite suspended snugly right above the wooden cage roof beam!
  const baseBoulderZ = ropePos[1] + 2.15;
  const boulderGroup = new THREE.Group();
  boulderGroup.position.set(ropePos[0], 1.48, baseBoulderZ);
  group.add(boulderGroup);

  const boulderPlaneGeo = new THREE.PlaneGeometry(4.65, 3.05);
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
        // Boulder drops squarely onto the raised wooden cage!
        ropeGroup.visible = false;
        const dropZ = baseBoulderZ + droppedProgress * (chamberPos[1] - baseBoulderZ);
        boulderGroup.position.set(ropePos[0], 1.48 - droppedProgress * 0.28, dropZ);
        boulderGroup.rotation.y = droppedProgress * 0.14;
        explorerPlane.scale.y = Math.max(0.28, 1 - droppedProgress * 0.72);
        return;
      }

      ropeGroup.visible = true;
      explorerPlane.scale.y = 1;
      const shake = currentMood === 'happy' ? 0 : (0.04 + danger * 0.14);
      explorerPlane.position.x = -0.04 + Math.sin(elapsed * 26) * shake;
      if (currentMood === 'happy') {
        explorerPlane.position.y = 0.72 + Math.abs(Math.sin(elapsed * 8)) * 0.42;
      } else {
        explorerPlane.position.y = 0.72;
      }
      boulderGroup.position.set(ropePos[0], 1.48, baseBoulderZ);
      boulderGroup.rotation.y = Math.sin(elapsed * (3 + danger * 9)) * (0.02 + danger * 0.075);
      knotGlow.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.2 + danger * 0.4);
      (knotGlow.material as THREE.MeshBasicMaterial).color.setHex(danger > 0.7 ? 0xff3b30 : 0xffd54f);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function buildTrackChannelGeometry(lut: TrackLUT, halfWidth: number, yOffset: number, tileWorldLen = 5.4): THREE.BufferGeometry {
  const segs = 440;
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
    // Uniform arc-length V coordinates keep stone bricks & Aztec sun carvings unstretched on curves and straightaways!
    uvs.push(0, dist / tileWorldLen, 1, dist / tileWorldLen);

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

  // Full-bleed 9:16 portrait jungle background PlaneGeometry scaled via cover math to fill 100% of any viewport!
  const BASE_BG_W = 18.0;
  const BASE_BG_H = 32.0;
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

  // Soft drop-shadow ribbon beneath the raised carved stone track
  const trackShadowGeo = buildTrackChannelGeometry(lut, BALL_RADIUS + 0.56, 0.015);
  const trackShadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f240b,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const trackShadowMesh = new THREE.Mesh(trackShadowGeo, trackShadowMat);
  trackShadowMesh.renderOrder = -1;
  group.add(trackShadowMesh);
  disposables.push(trackShadowGeo, trackShadowMat);

  // Seamless carved Aztec sandstone track with stacked brick curbs, moss specks & sun medallions!
  const stoneTrackTex = createStoneTrackTexture(maxAnisotropy);
  const stoneTrackGeo = buildTrackChannelGeometry(lut, BALL_RADIUS + 0.42, 0.055, 5.2);
  const stoneTrackMat = new THREE.MeshBasicMaterial({
    map: stoneTrackTex,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const stoneTrackMesh = new THREE.Mesh(stoneTrackGeo, stoneTrackMat);
  stoneTrackMesh.renderOrder = 0;
  group.add(stoneTrackMesh);
  disposables.push(stoneTrackTex, stoneTrackGeo, stoneTrackMat);

  // Glowing golden trail dots running down the center of the carved stone channel!
  const rivetCount = 46;
  const rivetGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const rivetMat = new THREE.MeshBasicMaterial({
    color: 0xffe07d,
    toneMapped: false,
  });
  const rivetsMesh = new THREE.InstancedMesh(rivetGeo, rivetMat, rivetCount);
  rivetsMesh.frustumCulled = false;
  rivetsMesh.renderOrder = 1;
  const dummy = new THREE.Object3D();
  const rPos = new THREE.Vector3();
  const rTan = new THREE.Vector3();
  for (let i = 0; i < rivetCount; i++) {
    const t = 0.06 + (i / (rivetCount - 1)) * 0.91;
    lut.sampleAt(t * lut.length, rPos, rTan);
    dummy.position.set(rPos.x, 0.09, rPos.z);
    dummy.scale.set(1, 0.35, 1);
    dummy.updateMatrix();
    rivetsMesh.setMatrixAt(i, dummy.matrix);
    rivetsMesh.setColorAt(i, new THREE.Color(0xffe07d));
  }
  rivetsMesh.instanceMatrix.needsUpdate = true;
  if (rivetsMesh.instanceColor) rivetsMesh.instanceColor.needsUpdate = true;
  rivetsMesh.computeBoundingSphere();
  group.add(rivetsMesh);
  disposables.push(rivetGeo, rivetMat);

  // True hollow 3-piece carved stone overpass arch so marbles roll cleanly underneath!
  if (isRescue) {
    const collarPos = new THREE.Vector3();
    const collarTan = new THREE.Vector3();
    lut.sampleAt(lut.length * 0.14, collarPos, collarTan);
    const collarStoneMat = new THREE.MeshStandardMaterial({
      color: 0xb8a484,
      roughness: 0.78,
      bumpMap: stoneBump,
      bumpScale: 0.04,
    });
    const archGroup = new THREE.Group();
    archGroup.position.set(collarPos.x, 0, collarPos.z);
    archGroup.rotation.y = Math.atan2(collarTan.x, collarTan.z);

    const pillarX = BALL_RADIUS + 0.42;
    [-pillarX, pillarX].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.48, 0.76), collarStoneMat);
      pillar.position.set(px, 0.74, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      archGroup.add(pillar);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(pillarX * 2 + 0.62, 0.42, 0.88), collarStoneMat);
    lintel.position.set(0, 1.56, 0);
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    archGroup.add(lintel);

    group.add(archGroup);
    disposables.push(collarStoneMat);

    // Carved wooden end-cap block marking the blade finish line right beside the hanging rope
    const endPos = new THREE.Vector3();
    const endTan = new THREE.Vector3();
    lut.sampleAt(lut.length, endPos, endTan);
    const endWoodMat = new THREE.MeshStandardMaterial({
      color: 0x9c5a2a,
      roughness: 0.72,
      bumpMap: stoneBump,
      bumpScale: 0.035,
    });
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(BALL_RADIUS * 2 + 0.7, 0.56, 0.44), endWoodMat);
    endCap.position.set(endPos.x, 0.28, endPos.z);
    endCap.rotation.y = Math.atan2(endTan.x, endTan.z);
    endCap.castShadow = true;
    group.add(endCap);
    disposables.push(endWoodMat);
  }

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
      // Exact CSS object-fit: cover math with bleed margin so zero seams or bars ever appear!
      const bleed = 1.08;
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
      const warn = THREE.MathUtils.clamp((danger - 0.52) / 0.48, 0, 1);
      for (let i = 0; i < rivetCount; i++) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * (3.5 + warn * 6.5) - i * 0.35);
        const target = warn > 0.15 ? hotRedColor : baseGoldColor;
        colorTmp.setHex(0xffe07d).lerp(target, warn * 0.72 * wave + (1 - warn) * wave * 0.32);
        rivetsMesh.setColorAt(i, colorTmp);
      }
      if (rivetsMesh.instanceColor) rivetsMesh.instanceColor.needsUpdate = true;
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
