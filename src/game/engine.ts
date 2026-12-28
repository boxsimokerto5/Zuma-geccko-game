import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BALL_DIAMETER,
  BALL_RADIUS,
  DIFFICULTIES,
  DifficultyId,
  GameMode,
  GamePhase,
  HudSnapshot,
  INITIAL_HUD,
  MARBLE_COLORS,
  MusicTrack,
  PowerUpType,
  ScorePopup,
  TRACK_Y,
} from './types';
import { createTrackLUT, LevelDef, LEVELS, RESCUE_LEVELS, TrackLUT } from './levels';
import {
  createMarbleBumpTexture,
  createMarbleTexture,
  createPowerUpSpriteTexture,
  createStoneBumpTexture,
} from './textures';
import {
  buildBonusCoin,
  buildFrogIdol,
  buildRescueTrap,
  buildSunSkullPortal,
  buildTempleArena,
  FrogRig,
  RescueTrapRig,
  SkullPortalRig,
  TempleArenaRig,
} from './models';
import { TempleAudio } from './audio';

interface ChainMarble {
  id: number;
  colorId: number;
  powerUp: PowerUpType;
  powerTimer: number;
  s: number;
  mesh: THREE.Mesh;
  badge?: THREE.Sprite;
  rollAngle: number;
  // Smooth lateral slide-in when freshly shot into the chain
  fromPos: THREE.Vector3 | null;
  insertBlend: number;
  scalePop: number;
}

interface Projectile {
  colorId: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  mesh: THREE.Mesh;
  life: number;
  trailTimer: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface ActivePopup {
  id: number;
  text: string;
  subText?: string;
  worldPos: THREE.Vector3;
  color: string;
  life: number;
}

const HIGH_SCORE_KEY = 'zuma_kuil_matahari_highscore_v1';
const DIFFICULTY_KEY = 'zuma_kuil_matahari_difficulty_v1';
const MUSIC_KEY = 'zuma_kuil_matahari_music_v1';

// Module-level scratch objects (zero GC in frame loop)
const _vPos = new THREE.Vector3();
const _vTan = new THREE.Vector3();
const _vNext = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vProj = new THREE.Vector3();
const _rayPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TRACK_Y);
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _rayHit = new THREE.Vector3();
const _cornerRay = new THREE.Raycaster();
const _cornerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ZumaEngine {
  private container: HTMLElement;
  private onHud: (hud: HudSnapshot) => void;
  private audio = new TempleAudio();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmremGenerator!: THREE.PMREMGenerator;
  private isSoftwareGl = false;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(0, 0);

  // Reusable shared assets
  private marbleGeo!: THREE.SphereGeometry;
  private marbleOutlineGeo!: THREE.SphereGeometry;
  private marbleOutlineMat!: THREE.MeshBasicMaterial;
  private marbleMaterials: THREE.MeshPhysicalMaterial[] = [];
  private marbleTextures: THREE.CanvasTexture[] = [];
  private marbleBump!: THREE.CanvasTexture;
  private stoneBump!: THREE.CanvasTexture;
  private powerUpTextures: Record<string, THREE.CanvasTexture> = {};
  private particleGeo!: THREE.DodecahedronGeometry;
  private shockwaveGeo!: THREE.RingGeometry;

  // Lights
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  // Level rigs
  private arenaRig: TempleArenaRig | null = null;
  private skullRig: SkullPortalRig | null = null;
  private rescueRig: RescueTrapRig | null = null;
  private frogRig!: FrogRig;
  private mouthMarbleMesh!: THREE.Mesh;
  private bonusCoinGroup!: THREE.Group;

  // Simulation state
  private levelIndex = 0;
  private stageNumber = 0;
  private levelDef: LevelDef = RESCUE_LEVELS[0];
  private lut: TrackLUT = createTrackLUT(
    RESCUE_LEVELS[0].controlPoints,
    RESCUE_LEVELS[0].pathStyle ?? 'angular',
    RESCUE_LEVELS[0].cornerRadius ?? 1.35,
  );
  private phase: GamePhase = 'TITLE';
  private mode: GameMode = 'rescue';
  private difficulty: DifficultyId = 'medium';

  private score = 0;
  private highScore = 0;
  private lives = 3;
  private maxLives = 3;
  private clearedInLevel = 0;
  private isZuma = false;
  private bestCombo = 0;
  private currentCombo = 0;
  private comboResetTimer = 0;
  private coinsHit = 0;
  private levelBonus = 0;

  private chain: ChainMarble[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private popups: ActivePopup[] = [];
  private nextId = 1;

  // Frog state
  private frogAngle = 0;
  private targetFrogAngle = 0;
  private currentColorId = 0;
  private nextColorId = 1;
  private shootCooldown = 0;
  private recoilAmount = 0;
  private swapBounce = 0;
  private hasAimedOnce = false;

  // Flow timers
  private introRemaining = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private slowTimer = 0;
  private reverseTimer = 0;
  private accuracyTimer = 0;
  private skullSwallow = false;
  private dangerLevel = 0;
  private chargeProgress = 0;
  private rescueOutcome: 'none' | 'saved' | 'crushed' = 'none';
  private boulderDropProgress = 0;
  private boulderCrashed = false;
  private rescueEndTimer = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private bannerKey = 0;

  // Bonus coin state
  private coinActive = false;
  private coinTimer = 9;
  private coinLife = 0;
  private coinPos = new THREE.Vector3();

  // Keyboard held inputs
  private keysHeld = new Set<string>();

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private disposed = false;

  // Event handlers
  private handleResizeBound: () => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handleContextMenuBound: (e: MouseEvent) => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, onHud: (hud: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = Math.max(0, parseInt(saved, 10) || 0);
      const savedDiff = localStorage.getItem(DIFFICULTY_KEY) as DifficultyId | null;
      if (savedDiff && (savedDiff === 'easy' || savedDiff === 'medium' || savedDiff === 'hard')) {
        this.difficulty = savedDiff;
        this.maxLives = DIFFICULTIES[savedDiff].lives;
        this.lives = this.maxLives;
      }
      const savedMusic = localStorage.getItem(MUSIC_KEY) as MusicTrack | null;
      if (savedMusic === 'chill' || savedMusic === 'intense' || savedMusic === 'off') {
        this.audio.setMusicTrack(savedMusic);
      }
    } catch {
      // ignore storage errors
    }

    this.handleResizeBound = this.onResize.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handleContextMenuBound = (e: MouseEvent) => {
      e.preventDefault();
    };
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleBlurBound = () => this.keysHeld.clear();
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
    };
    this.handleContextRestoredBound = () => {
      this.onResize();
    };

    try {
      this.initScene();
      this.loadLevel(0, true);
      this.bindEvents();
      this.emitHud();
      this.lastTime = performance.now();
      this.startLoop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL tidak tersedia di perangkat ini.';
      this.onHud({ ...INITIAL_HUD, webglError: msg });
    }
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 160);
    this.updateCameraFraming(w, h, 0);

    // Studio PBR environment reflections via RoomEnvironment
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    // Crisp directional lighting rig calibrated near ~1.0 total diffuse so colors never clip pastel
    this.hemiLight = new THREE.HemisphereLight(0xfffbe8, 0x1e4a18, 0.36);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff8e0, 0.78);
    this.keyLight.position.set(10, 26, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 55;
    this.keyLight.shadow.camera.left = -17;
    this.keyLight.shadow.camera.right = 17;
    this.keyLight.shadow.camera.top = 14;
    this.keyLight.shadow.camera.bottom = -14;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xffe082, 0.18);
    this.rimLight.position.set(-14, 12, -16);
    this.scene.add(this.rimLight);

    // Shared geometries & crisp jewel PBR textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.marbleGeo = new THREE.SphereGeometry(BALL_RADIUS, 26, 20);
    this.marbleOutlineGeo = new THREE.SphereGeometry(BALL_RADIUS * 1.078, 20, 16);
    this.marbleOutlineMat = new THREE.MeshBasicMaterial({
      color: 0x0e120c,
      side: THREE.BackSide,
      toneMapped: false,
    });
    this.marbleBump = createMarbleBumpTexture();
    this.stoneBump = createStoneBumpTexture();

    this.marbleMaterials = MARBLE_COLORS.map((def) => {
      const tex = createMarbleTexture(def.id, maxAniso);
      this.marbleTextures.push(tex);
      return new THREE.MeshPhysicalMaterial({
        map: tex,
        bumpMap: this.marbleBump,
        bumpScale: 0.02,
        roughness: 0.18,
        metalness: 0.04,
        envMapIntensity: 0.16,
        clearcoat: 0.45,
        clearcoatRoughness: 0.06,
        emissive: def.emissiveInt,
        emissiveIntensity: 0.06,
      });
    });

    (['bomb', 'reverse', 'slow', 'accuracy'] as const).forEach((k) => {
      this.powerUpTextures[k] = createPowerUpSpriteTexture(k);
    });

    this.particleGeo = new THREE.DodecahedronGeometry(0.18, 0);
    this.shockwaveGeo = new THREE.RingGeometry(0.4, 0.65, 28);

    // Build reusable scarab shooter idol
    this.frogRig = buildFrogIdol(this.stoneBump);
    this.scene.add(this.frogRig.group);

    this.mouthMarbleMesh = this.createMarbleMesh(0);
    this.frogRig.mouthSocket.add(this.mouthMarbleMesh);

    // Build reusable golden sun bonus coin
    this.bonusCoinGroup = buildBonusCoin();
    this.bonusCoinGroup.visible = false;
    this.scene.add(this.bonusCoinGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private getActiveLevels(): LevelDef[] {
    return this.mode === 'rescue' ? RESCUE_LEVELS : LEVELS;
  }

  private updateCameraFraming(w: number, h: number, elapsed: number): void {
    const aspect = w / Math.max(1, h);
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(vFovRad * 0.5);
    const tanHalfH = tanHalfV * aspect;

    // Fit vertical Rescue track cleanly inside safe area between top wooden HUD and bottom logo/Swap bar
    const isRescue = !!this.levelDef.isRescue;
    const isPortrait = aspect < 0.95;
    const topSafePx = isPortrait ? 58 : 66;
    const bottomSafePx = isPortrait ? 66 : 62;
    const safeFrac = THREE.MathUtils.clamp((h - topSafePx - bottomSafePx) / Math.max(1, h), 0.66, 0.92);

    const worldW = isRescue ? 22.8 : 22.4;
    const worldH = isRescue ? 25.4 : 16.8;
    const distByH = (worldH * 0.5) / (tanHalfV * safeFrac);
    const distByW = (worldW * 0.5) / Math.max(0.16, tanHalfH);
    const camY = Math.max(distByH, distByW) * 1.01;

    // Gentle overhead angle keeps plump marbles round and centered cleanly inside safe area
    const tiltZ = aspect < 1.2 ? camY * 0.08 : camY * 0.14;
    const visWorldH = 2 * camY * tanHalfV;
    const asymShiftZ = ((bottomSafePx - topSafePx) * 0.5 / Math.max(1, h)) * visWorldH;
    const centerZ = (isRescue ? -0.75 : -0.12) + asymShiftZ;

    if (this.phase === 'TITLE') {
      const swayX = Math.sin(elapsed * 0.28) * 1.2;
      const swayZ = Math.cos(elapsed * 0.22) * 0.6;
      this.camera.position.set(swayX, camY * 0.99, centerZ + tiltZ + swayZ);
      this.camera.lookAt(0, 0, centerZ);
    } else {
      const sx = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
      const sz = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
      this.camera.position.set(sx, camY, centerZ + tiltZ + sz);
      this.camera.lookAt(sx * 0.2, 0, centerZ + sz * 0.2);
    }
    this.camera.updateMatrixWorld();
    this.syncArenaBackgroundCover();
  }

  private syncArenaBackgroundCover(): void {
    if (!this.arenaRig) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const corners: [number, number][] = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    for (const [cx, cy] of corners) {
      _cornerNdc.set(cx, cy);
      _cornerRay.setFromCamera(_cornerNdc, this.camera);
      if (_cornerRay.ray.intersectPlane(_groundPlane, _rayHit)) {
        if (_rayHit.x < minX) minX = _rayHit.x;
        if (_rayHit.x > maxX) maxX = _rayHit.x;
        if (_rayHit.z < minZ) minZ = _rayHit.z;
        if (_rayHit.z > maxZ) maxZ = _rayHit.z;
      }
    }
    if (isFinite(minX) && isFinite(maxX) && isFinite(minZ) && isFinite(maxZ)) {
      this.arenaRig.fitBackground(
        (minX + maxX) * 0.5,
        (minZ + maxZ) * 0.5,
        maxX - minX,
        maxZ - minZ,
      );
    }
  }

  private clearEntities(): void {
    for (const m of this.chain) {
      this.scene.remove(m.mesh);
      if (m.badge) {
        m.badge.material.dispose();
        this.scene.remove(m.badge);
      }
    }
    this.chain = [];

    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
    }
    this.projectiles = [];

    for (const pt of this.particles) {
      this.scene.remove(pt.mesh);
      (pt.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];

    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      (sw.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    this.popups = [];
  }

  private disposeArena(): void {
    if (this.arenaRig) {
      this.scene.remove(this.arenaRig.group);
      this.arenaRig.disposables.forEach((d) => d.dispose());
      this.arenaRig = null;
    }
    if (this.skullRig) {
      this.scene.remove(this.skullRig.group);
      this.skullRig = null;
    }
    if (this.rescueRig) {
      this.scene.remove(this.rescueRig.group);
      this.rescueRig.dispose();
      this.rescueRig = null;
    }
  }

  private loadLevel(index: number, isTitlePreview = false): void {
    this.clearEntities();
    this.disposeArena();

    const activeLevels = this.getActiveLevels();
    this.stageNumber = index;
    this.levelIndex = index % activeLevels.length;
    this.levelDef = activeLevels[this.levelIndex];
    this.lut = createTrackLUT(
      this.levelDef.controlPoints,
      this.levelDef.pathStyle ?? 'angular',
      this.levelDef.cornerRadius ?? 1.35,
    );

    const theme = this.levelDef.theme;
    this.scene.background = new THREE.Color(theme.bgHex);
    this.scene.fog = null;
    this.hemiLight.color.setHex(0xfffbe8);
    this.hemiLight.groundColor.setHex(0x1e4a18);
    this.keyLight.color.setHex(0xfff8e0);
    this.rimLight.color.setHex(0xffe082);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.arenaRig = buildTempleArena(theme, this.lut, maxAniso, !!this.levelDef.isRescue);
    this.scene.add(this.arenaRig.group);
    this.syncArenaBackgroundCover();

    if (this.levelDef.isRescue && this.levelDef.chamberPos && this.levelDef.ropePos) {
      this.rescueRig = buildRescueTrap(
        this.levelDef.chamberPos,
        this.levelDef.ropePos,
        this.stoneBump,
      );
      this.rescueRig.bladeGroup.visible = false;
      this.scene.add(this.rescueRig.group);
    } else {
      // Position wooden-rim spiral vortex pit at end of curve
      this.skullRig = buildSunSkullPortal(theme.goldColor);
      const endPos = new THREE.Vector3();
      const endTan = new THREE.Vector3();
      this.lut.sampleAt(this.lut.length, endPos, endTan);
      this.skullRig.group.position.set(endPos.x, 0, endPos.z);
      this.skullRig.group.rotation.y = Math.atan2(endTan.x, endTan.z);
      this.scene.add(this.skullRig.group);
    }

    // Position Golden Scarab Beetle Shooter
    this.frogRig.group.position.set(this.levelDef.frogPos[0], 0, this.levelDef.frogPos[1]);
    this.frogRig.aimHitRing.visible = false;

    // Reset round counters
    this.clearedInLevel = 0;
    this.isZuma = false;
    this.skullSwallow = false;
    this.dangerLevel = 0;
    this.chargeProgress = 0;
    this.rescueOutcome = 'none';
    this.boulderDropProgress = 0;
    this.boulderCrashed = false;
    this.rescueEndTimer = 0;
    this.slowTimer = 0;
    this.reverseTimer = 0;
    this.accuracyTimer = 0;
    this.currentCombo = 0;
    this.comboResetTimer = 0;
    this.coinsHit = 0;
    this.levelBonus = 0;
    this.coinActive = false;
    this.bonusCoinGroup.visible = false;
    this.coinTimer = 8.5 + Math.random() * 4;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.shootCooldown = 0.25;

    // Gauntlet difficulty ramp scales cleanly past level 6
    const loopRound = this.mode === 'gauntlet' ? Math.floor(index / activeLevels.length) : 0;
    this.introRemaining = isTitlePreview ? 18 : this.levelDef.initialBurst + loopRound * 2;

    if (isTitlePreview) {
      // Pre-populate a rich, long colorful stream filling the tall serpentine Rescue track on the Title Screen
      const previewCount = this.levelDef.isRescue ? 46 : 30;
      for (let i = 0; i < previewCount; i++) {
        const s = 1.6 + i * BALL_DIAMETER;
        if (s >= this.lut.length - 3.0) break;
        const c = this.pickSpawnColor();
        this.spawnMarbleAt(c, s, 'none', false);
      }
      this.updateRescueBlade();
    }

    this.currentColorId = this.pickInitialFrogColor();
    this.nextColorId = this.pickInitialFrogColor();
    this.syncFrogMarbleVisuals();
  }

  private getEffectiveColorsCount(): number {
    const offset = DIFFICULTIES[this.difficulty].colorOffset;
    return Math.min(MARBLE_COLORS.length, Math.max(3, this.levelDef.colorsCount + offset));
  }

  private pickInitialFrogColor(): number {
    return Math.floor(Math.random() * this.getEffectiveColorsCount());
  }

  private pickFrogColorFromChain(): number {
    if (this.chain.length === 0) return this.pickInitialFrogColor();
    const present = new Set<number>();
    for (const m of this.chain) present.add(m.colorId);
    const list = Array.from(present);
    return list[Math.floor(Math.random() * list.length)];
  }

  private pickSpawnColor(): number {
    const count = this.getEffectiveColorsCount();
    // Slight classic clustering bias (easier gets slightly friendlier runs)
    const clusterBias = this.difficulty === 'easy' ? 0.44 : this.difficulty === 'hard' ? 0.28 : 0.36;
    if (this.chain.length > 0 && Math.random() < clusterBias) {
      return this.chain[0].colorId;
    }
    return Math.floor(Math.random() * count);
  }

  private createMarbleMesh(colorId: number): THREE.Mesh {
    const mesh = new THREE.Mesh(this.marbleGeo, this.marbleMaterials[colorId]);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = true;
    const outline = new THREE.Mesh(this.marbleOutlineGeo, this.marbleOutlineMat);
    mesh.add(outline);
    return mesh;
  }

  private spawnMarbleAt(
    colorId: number,
    s: number,
    powerUp: PowerUpType = 'none',
    toRear = true,
  ): ChainMarble {
    const mesh = this.createMarbleMesh(colorId);

    let badge: THREE.Sprite | undefined;
    if (powerUp !== 'none') {
      const sMat = new THREE.SpriteMaterial({
        map: this.powerUpTextures[powerUp],
        transparent: true,
        depthTest: false,
      });
      badge = new THREE.Sprite(sMat);
      badge.scale.set(0.95, 0.95, 1);
      badge.renderOrder = 10;
      this.scene.add(badge);
    }

    this.scene.add(mesh);

    const marble: ChainMarble = {
      id: this.nextId++,
      colorId,
      powerUp,
      powerTimer: powerUp !== 'none' ? 14 : 0,
      s,
      mesh,
      badge,
      rollAngle: Math.random() * Math.PI * 2,
      fromPos: null,
      insertBlend: 1,
      scalePop: 0.4,
    };

    this.lut.sampleAt(s, _vPos);
    mesh.position.set(_vPos.x, TRACK_Y, _vPos.z);

    if (toRear) {
      this.chain.unshift(marble);
    } else {
      this.chain.push(marble);
    }
    return marble;
  }

  private syncFrogMarbleVisuals(): void {
    this.mouthMarbleMesh.material = this.marbleMaterials[this.currentColorId];
    const nextDef = MARBLE_COLORS[this.nextColorId];
    this.frogRig.nextOrbMat.color.setHex(nextDef.colorInt);
    this.frogRig.nextOrbMat.emissive.setHex(nextDef.emissiveInt);
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTimer = 1.45;
    this.bannerKey++;
    this.emitHud();
  }

  private addScore(points: number, worldPos: THREE.Vector3, label?: string, color = '#fde047'): void {
    const scaledPoints = Math.max(10, Math.round((points * DIFFICULTIES[this.difficulty].scoreMul) / 10) * 10);
    this.score += scaledPoints;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // ignore storage errors
      }
    }
    this.popups.push({
      id: this.nextId++,
      text: `+${scaledPoints}`,
      subText: label,
      worldPos: worldPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
      color,
      life: 0.95,
    });
  }

  private spawnBurst(pos: THREE.Vector3, colorInt: number, count = 12, speed = 7.5): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorInt,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(pos);
      const scale0 = 0.65 + Math.random() * 0.9;
      mesh.scale.setScalar(scale0);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      const vy = 3.2 + Math.random() * 5.2;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, vy, Math.sin(angle) * spd),
        life: 0,
        maxLife: 0.42 + Math.random() * 0.34,
        gravity: 16,
        scale0,
      });
    }
  }

  private spawnShockwave(pos: THREE.Vector3, colorInt: number, maxScale = 4.2): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorInt,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.shockwaveGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, TRACK_Y + 0.12, pos.z);
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      life: 0,
      maxLife: 0.42,
      maxScale,
    });
  }

  // --- Public Controls ---

  public setDifficulty(diff: DifficultyId): void {
    this.difficulty = diff;
    this.maxLives = DIFFICULTIES[diff].lives;
    if (this.phase === 'TITLE') {
      this.lives = this.maxLives;
    }
    try {
      localStorage.setItem(DIFFICULTY_KEY, diff);
    } catch {
      // ignore storage errors
    }
    this.emitHud();
  }

  public startGame(mode: GameMode, diff?: DifficultyId): void {
    this.audio.unlock();
    if (diff) {
      this.setDifficulty(diff);
    }
    this.mode = mode;
    this.score = 0;
    this.maxLives = DIFFICULTIES[this.difficulty].lives;
    this.lives = this.maxLives;
    this.bestCombo = 0;
    this.phase = 'PLAYING';
    this.loadLevel(0, false);
    const diffLabel = DIFFICULTIES[this.difficulty].label.toUpperCase();
    this.showBanner(`LEVEL 1 · ${diffLabel}`);
    this.audio.setMusicPlaying(true);
    this.audio.playRollRattle();
    this.emitHud();
  }

  public nextLevel(): void {
    this.audio.unlock();
    const activeLevels = this.getActiveLevels();
    const nextIdx = this.stageNumber + 1;
    if ((this.mode === 'arcade' || this.mode === 'rescue') && nextIdx >= activeLevels.length) {
      this.phase = 'VICTORY';
      this.emitHud();
      return;
    }
    this.phase = 'PLAYING';
    this.loadLevel(nextIdx, false);
    this.audio.setMusicPlaying(true);
    this.showBanner(`LEVEL ${nextIdx + 1} · ${this.levelDef.name.toUpperCase()}`);
    this.emitHud();
  }

  public retryLevel(): void {
    this.audio.unlock();
    this.phase = 'PLAYING';
    this.loadLevel(this.stageNumber, false);
    this.audio.setMusicPlaying(true);
    this.showBanner(`LEVEL ${this.stageNumber + 1}`);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.audio.setMusicPlaying(false);
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.lastTime = performance.now();
      this.audio.unlock();
      this.audio.setMusicPlaying(true);
      this.emitHud();
    }
  }

  public goToTitle(): void {
    this.phase = 'TITLE';
    this.mode = 'rescue';
    this.audio.setMusicPlaying(false);
    this.loadLevel(0, true);
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public setMusicTrack(track: MusicTrack): void {
    this.audio.unlock();
    this.audio.setMusicTrack(track);
    if (this.phase === 'PLAYING' || this.phase === 'TITLE') {
      this.audio.setMusicPlaying(track !== 'off');
    }
    try {
      localStorage.setItem(MUSIC_KEY, track);
    } catch {
      // ignore storage errors
    }
    this.emitHud();
  }

  public cycleMusicTrack(): void {
    const cur = this.audio.getMusicTrack();
    const next: MusicTrack = cur === 'chill' ? 'intense' : cur === 'intense' ? 'off' : 'chill';
    this.setMusicTrack(next);
  }

  public swapMarble(): void {
    if (this.phase !== 'PLAYING' || this.skullSwallow) return;
    if (this.currentColorId === this.nextColorId) return;
    this.audio.unlock();
    const tmp = this.currentColorId;
    this.currentColorId = this.nextColorId;
    this.nextColorId = tmp;
    this.swapBounce = 1;
    this.syncFrogMarbleVisuals();
    this.audio.playSwap();
    this.emitHud();
  }

  private shoot(): void {
    if (this.phase !== 'PLAYING' || this.shootCooldown > 0 || this.skullSwallow) return;
    this.audio.unlock();

    const dirX = Math.sin(this.frogAngle);
    const dirZ = Math.cos(this.frogAngle);
    const startX = this.frogRig.group.position.x + dirX * 1.58;
    const startZ = this.frogRig.group.position.z + dirZ * 1.58;

    const mesh = this.createMarbleMesh(this.currentColorId);
    mesh.position.set(startX, TRACK_Y, startZ);
    this.scene.add(mesh);

    const speed = 32.0;
    this.projectiles.push({
      colorId: this.currentColorId,
      pos: new THREE.Vector3(startX, TRACK_Y, startZ),
      vel: new THREE.Vector3(dirX * speed, 0, dirZ * speed),
      mesh,
      life: 2.0,
      trailTimer: 0,
    });

    this.recoilAmount = 1;
    this.shootCooldown = 0.16;
    this.audio.playShoot();

    // Advance next marble into mouth
    this.currentColorId = this.nextColorId;
    this.nextColorId = this.pickFrogColorFromChain();
    this.syncFrogMarbleVisuals();
    this.emitHud();
  }

  // --- Chain Matching & Power-Ups ---

  private checkAndClearMatch(centerIdx: number, comboStep: number): boolean {
    if (centerIdx < 0 || centerIdx >= this.chain.length) return false;
    const targetColor = this.chain[centerIdx].colorId;

    // Walk contiguous touching marbles with matching color
    let left = centerIdx;
    while (left > 0) {
      const prev = this.chain[left - 1];
      const curr = this.chain[left];
      if (prev.colorId === targetColor && curr.s - prev.s <= BALL_DIAMETER * 1.35) {
        left--;
      } else {
        break;
      }
    }

    let right = centerIdx;
    while (right < this.chain.length - 1) {
      const curr = this.chain[right];
      const next = this.chain[right + 1];
      if (next.colorId === targetColor && next.s - curr.s <= BALL_DIAMETER * 1.35) {
        right++;
      } else {
        break;
      }
    }

    const matchLen = right - left + 1;
    if (matchLen < 3) return false;

    const removed = this.chain.splice(left, matchLen);
    const centerPos = new THREE.Vector3();
    const powerUpsTriggered: { type: PowerUpType; pos: THREE.Vector3 }[] = [];

    for (const m of removed) {
      centerPos.add(m.mesh.position);
      this.spawnBurst(m.mesh.position, MARBLE_COLORS[m.colorId].colorInt, 11, 7.2);
      if (m.powerUp !== 'none') {
        powerUpsTriggered.push({ type: m.powerUp, pos: m.mesh.position.clone() });
      }
      this.scene.remove(m.mesh);
      if (m.badge) {
        m.badge.material.dispose();
        this.scene.remove(m.badge);
      }
    }
    centerPos.divideScalar(removed.length);
    this.spawnShockwave(centerPos, MARBLE_COLORS[targetColor].colorInt, 2.8);

    this.currentCombo = Math.max(this.currentCombo, comboStep);
    if (this.currentCombo > this.bestCombo) this.bestCombo = this.currentCombo;
    this.comboResetTimer = 1.6;

    const pts = removed.length * 40 * comboStep + (comboStep > 1 ? comboStep * 80 : 0);
    const label = comboStep >= 2 ? `KOMBO x${comboStep}!` : undefined;
    this.addScore(pts, centerPos, label, comboStep >= 2 ? '#fde047' : '#fef3c7');
    this.audio.playMatch(comboStep, removed.length);

    this.hitstopTimer = comboStep >= 2 ? 0.045 : 0.025;
    this.shakeIntensity = Math.min(0.65, 0.14 + comboStep * 0.11);

    this.registerClearedMarbles(removed.length);

    // Fill top-right bonus charge gauge and unleash automatic gold blast when full!
    this.chargeProgress = Math.min(1, this.chargeProgress + 0.14 + (comboStep > 1 ? 0.08 : 0));
    if (this.chargeProgress >= 1) {
      this.chargeProgress = 0;
      this.triggerChargeBlast();
    }

    // Trigger any cleared power-up marbles
    for (const p of powerUpsTriggered) {
      this.activatePowerUp(p.type, p.pos);
    }

    // Ensure scarab holds colors still present in chain (especially during ZUMA!)
    this.validateFrogColors();
    return true;
  }

  private triggerChargeBlast(): void {
    if (this.chain.length === 0) return;
    this.audio.playChargeBlast();
    const count = Math.min(4, this.chain.length);
    const blasted = this.chain.splice(-count);
    const center = new THREE.Vector3();
    for (const m of blasted) {
      center.add(m.mesh.position);
      this.spawnBurst(m.mesh.position, 0xfacc15, 14, 10);
      this.spawnBurst(m.mesh.position, MARBLE_COLORS[m.colorId].colorInt, 8, 8);
      this.scene.remove(m.mesh);
      if (m.badge) {
        m.badge.material.dispose();
        this.scene.remove(m.badge);
      }
    }
    center.divideScalar(blasted.length);
    this.spawnShockwave(center, 0xfacc15, 5.4);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
    this.addScore(400, center, 'BONUS EMAS!', '#fde047');
    this.registerClearedMarbles(blasted.length);
    this.validateFrogColors();
  }

  private activatePowerUp(type: PowerUpType, pos: THREE.Vector3): void {
    if (type === 'bomb') {
      this.audio.playBomb();
      this.spawnShockwave(pos, 0xff6b00, 6.2);
      this.spawnBurst(pos, 0xffa726, 26, 11);
      this.spawnBurst(pos, 0xfff59d, 14, 8);
      this.shakeIntensity = 0.72;
      this.hitstopTimer = 0.065;

      const blastR = 3.6;
      const survivors: ChainMarble[] = [];
      let blasted = 0;
      for (const m of this.chain) {
        if (m.mesh.position.distanceTo(pos) <= blastR) {
          blasted++;
          this.spawnBurst(m.mesh.position, MARBLE_COLORS[m.colorId].colorInt, 8, 9);
          this.scene.remove(m.mesh);
          if (m.badge) {
            m.badge.material.dispose();
            this.scene.remove(m.badge);
          }
        } else {
          survivors.push(m);
        }
      }
      this.chain = survivors;
      if (blasted > 0) {
        this.addScore(blasted * 60 + 200, pos, 'LEDAKAN!', '#fb923c');
        this.registerClearedMarbles(blasted);
      }
      this.validateFrogColors();
    } else if (type === 'reverse') {
      this.reverseTimer = 2.6;
      this.audio.playPowerUp('reverse');
      this.spawnShockwave(pos, 0x38bdf8, 3.8);
      this.addScore(150, pos, 'MUNDUR!', '#7dd3fc');
    } else if (type === 'slow') {
      this.slowTimer = 6.5;
      this.audio.playPowerUp('slow');
      this.spawnShockwave(pos, 0x67e8f9, 3.8);
      this.addScore(150, pos, 'LAMBAT!', '#a5f3fc');
    } else if (type === 'accuracy') {
      this.accuracyTimer = 9.0;
      this.audio.playPowerUp('accuracy');
      this.spawnShockwave(pos, 0xfacc15, 3.8);
      this.addScore(150, pos, 'BIDIK!', '#fde047');
    }
  }

  private registerClearedMarbles(count: number): void {
    this.clearedInLevel += count;
    const target = this.getTargetMarbles();
    if (!this.isZuma && this.clearedInLevel >= target) {
      this.isZuma = true;
      this.audio.playZumaGong();
      this.showBanner('ZUMA!');
      this.shakeIntensity = 0.4;
    }
  }

  private getTargetMarbles(): number {
    const activeLevels = this.getActiveLevels();
    const loopRound = this.mode === 'gauntlet' ? Math.floor(this.stageNumber / activeLevels.length) : 0;
    const base = this.levelDef.targetMarbles + loopRound * 12;
    return Math.max(18, Math.round(base * DIFFICULTIES[this.difficulty].targetMul));
  }

  private validateFrogColors(): void {
    if (this.chain.length === 0) return;
    const present = new Set<number>();
    for (const m of this.chain) present.add(m.colorId);
    if (!present.has(this.currentColorId)) {
      this.currentColorId = this.pickFrogColorFromChain();
    }
    if (!present.has(this.nextColorId)) {
      this.nextColorId = this.pickFrogColorFromChain();
    }
    this.syncFrogMarbleVisuals();
  }

  private finalizeLevelVictory(): void {
    const activeLevels = this.getActiveLevels();
    if ((this.mode === 'arcade' || this.mode === 'rescue') && this.levelIndex + 1 >= activeLevels.length) {
      this.phase = 'VICTORY';
    } else {
      this.phase = 'LEVEL_CLEAR';
    }
    this.emitHud();
  }

  private completeLevel(): void {
    this.audio.playLevelWin();
    const bonus = 1000 + Math.round((1 - this.dangerLevel) * 1200) + this.coinsHit * 250;
    this.levelBonus = bonus;
    this.addScore(bonus, this.frogRig.group.position, this.levelDef.isRescue ? 'TERSELAMATKAN!' : 'BONUS EMAS', '#fde047');
    this.spawnBurst(this.frogRig.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffd54f, 32, 10);

    if (this.levelDef.isRescue && this.rescueRig) {
      this.rescueOutcome = 'saved';
      this.rescueRig.setMood('happy');
      this.rescueRig.bladeGroup.visible = false;
      this.rescueEndTimer = 1.25;
      if (this.levelDef.chamberPos) {
        const cheerPos = new THREE.Vector3(this.levelDef.chamberPos[0], 2.0, this.levelDef.chamberPos[1]);
        this.spawnBurst(cheerPos, 0xfacc15, 22, 8);
        this.spawnBurst(cheerPos, 0x4ade80, 18, 7.5);
      }
      this.showBanner('SELAMAT!');
      this.emitHud();
      return;
    }

    this.finalizeLevelVictory();
  }

  private handleSkullFail(): void {
    this.lives--;
    this.audio.playLoseLife();
    this.shakeIntensity = 0.65;
    if (this.lives <= 0) {
      this.phase = 'GAME_OVER';
      this.emitHud();
    } else {
      // Push chain back generously and reset wave so player gets a fair comeback!
      this.loadLevel(this.stageNumber, false);
      this.showBanner(`SISA NYAWA: ${this.lives}`);
      this.emitHud();
    }
  }

  // --- Simulation Update ---

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Gentle camera sway & arena animation run in every state
    const activeDanger = this.phase === 'PLAYING' ? this.dangerLevel : 0;
    this.arenaRig?.updateArena(this.elapsed, activeDanger);
    this.skullRig?.setDanger(activeDanger, this.elapsed);
    this.rescueRig?.updateTrap(this.elapsed, activeDanger, this.boulderDropProgress);
    this.frogRig.updateIdle(this.elapsed);

    // Update particles & shockwaves even during hitstop so bursts stay lively
    this.updateEffects(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = null;
    }

    // Damped shake decay
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 10, dt);

    if (this.phase === 'TITLE') {
      // Live animated Zuma showcase behind Title Screen
      this.updateTitlePreview(dt);
      this.updateCameraFraming(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight, this.elapsed);
      return;
    }

    if (this.phase !== 'PLAYING') {
      this.updateCameraFraming(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight, this.elapsed);
      return;
    }

    // Keyboard fine-aim rotation support
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) {
      this.targetFrogAngle += dt * 2.8;
    }
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) {
      this.targetFrogAngle -= dt * 2.8;
    }

    // Smooth shortest-arc frog rotation damping
    let diff = this.targetFrogAngle - this.frogAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.frogAngle += diff * (1 - Math.exp(-26 * dt));
    this.frogRig.setAimAngle(this.frogAngle);

    // Frog recoil & swap hop spring
    this.recoilAmount = THREE.MathUtils.damp(this.recoilAmount, 0, 16, dt);
    this.frogRig.setRecoil(this.recoilAmount);
    if (this.swapBounce > 0) {
      this.swapBounce = Math.max(0, this.swapBounce - dt * 6);
      this.frogRig.setSwapBounce(this.swapBounce);
    }

    if (this.shootCooldown > 0) this.shootCooldown = Math.max(0, this.shootCooldown - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.reverseTimer > 0) this.reverseTimer = Math.max(0, this.reverseTimer - dt);
    if (this.accuracyTimer > 0) this.accuracyTimer = Math.max(0, this.accuracyTimer - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.currentCombo = 0;
    }

    // Hitstop micro-freeze for crunchy combo impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCameraFraming(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight, this.elapsed);
      return;
    }

    this.updateAimGuide();
    this.updateChain(dt);
    this.updateProjectiles(dt);
    this.updateBonusCoin(dt);
    this.updateCameraFraming(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight, this.elapsed);

    // Periodic throttled HUD push
    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updateTitlePreview(dt: number): void {
    this.frogAngle = Math.sin(this.elapsed * 0.55) * 1.4;
    this.frogRig.setAimAngle(this.frogAngle);
    const maxPreviewS = this.levelDef.isRescue ? this.lut.length - 3.6 : this.lut.length - 1.5;
    for (let i = 0; i < this.chain.length; i++) {
      const m = this.chain[i];
      m.s += dt * 1.35;
      if (m.s > maxPreviewS) m.s = 2.0;
      m.rollAngle += dt * 2.2;
      this.placeMarbleVisual(m, dt);
    }
    this.chain.sort((a, b) => a.s - b.s);
    this.updateRescueBlade();
  }

  private updateRescueBlade(): void {
    if (!this.rescueRig) return;
    if (this.chain.length === 0 || this.rescueOutcome === 'saved') {
      this.rescueRig.bladeGroup.visible = false;
      return;
    }
    const lead = this.chain[this.chain.length - 1];
    this.lut.sampleAt(lead.s, _vPos, _vTan);
    this.rescueRig.bladeGroup.visible = true;
    this.rescueRig.bladeGroup.position.set(
      _vPos.x + _vTan.x * 0.65,
      TRACK_Y - 0.16,
      _vPos.z + _vTan.z * 0.65,
    );
    // Extruded blade tip extends along local +X -> align +X with track forward tangent
    this.rescueRig.bladeGroup.rotation.y = Math.atan2(-_vTan.z, _vTan.x);
  }

  private updateAimGuide(): void {
    const isAcc = this.accuracyTimer > 0;
    const maxDots = isAcc ? this.frogRig.aimDots.length : 5;
    for (let i = 0; i < this.frogRig.aimDots.length; i++) {
      this.frogRig.aimDots[i].visible = i < maxDots && (isAcc || i % 2 === 0);
    }

    if (isAcc && this.chain.length > 0) {
      // Find closest marble along frog aim ray
      const ox = this.frogRig.group.position.x;
      const oz = this.frogRig.group.position.z;
      const dx = Math.sin(this.frogAngle);
      const dz = Math.cos(this.frogAngle);
      let bestDist = Infinity;
      let bestMarble: ChainMarble | null = null;
      for (const m of this.chain) {
        const vx = m.mesh.position.x - ox;
        const vz = m.mesh.position.z - oz;
        const along = vx * dx + vz * dz;
        if (along < 1.2) continue;
        const perp = Math.abs(vx * -dz + vz * dx);
        if (perp < BALL_DIAMETER * 0.72 && along < bestDist) {
          bestDist = along;
          bestMarble = m;
        }
      }
      if (bestMarble) {
        this.frogRig.aimHitRing.visible = true;
        this.frogRig.aimHitRing.position.set(
          bestMarble.mesh.position.x - this.frogRig.group.position.x,
          TRACK_Y + 0.08,
          bestMarble.mesh.position.z - this.frogRig.group.position.z,
        );
      } else {
        this.frogRig.aimHitRing.visible = false;
      }
    } else {
      this.frogRig.aimHitRing.visible = false;
    }
  }

  private updateChain(dt: number): void {
    // Brief celebration pause after saving the explorer in Rescue mode
    if (this.rescueOutcome === 'saved') {
      this.rescueEndTimer -= dt;
      if (this.rescueEndTimer <= 0) {
        this.finalizeLevelVictory();
      }
      return;
    }

    // Victory check when ZUMA cleared!
    if (this.isZuma && this.chain.length === 0) {
      this.completeLevel();
      return;
    }

    // Rescue mode fail sequence: rope snaps and heavy boulder drops onto chamber!
    if (this.skullSwallow && this.levelDef.isRescue) {
      this.boulderDropProgress = Math.min(1, this.boulderDropProgress + dt * 2.4);
      if (this.boulderDropProgress >= 1 && !this.boulderCrashed) {
        this.boulderCrashed = true;
        this.audio.playBoulderCrash();
        this.shakeIntensity = 0.88;
        if (this.levelDef.chamberPos) {
          this.spawnBurst(
            new THREE.Vector3(this.levelDef.chamberPos[0], 1.1, this.levelDef.chamberPos[1]),
            0xc8ccd4,
            26,
            9.5,
          );
        }
      }
      if (this.boulderCrashed) {
        this.rescueEndTimer -= dt;
        if (this.rescueEndTimer <= 0) {
          this.handleSkullFail();
        }
      }
      return;
    }

    // Vortex pit rapid swallow sequence when lead marble reaches the end!
    if (this.skullSwallow) {
      for (let i = this.chain.length - 1; i >= 0; i--) {
        const m = this.chain[i];
        m.s += dt * 24;
        if (m.s >= this.lut.length) {
          this.scene.remove(m.mesh);
          if (m.badge) {
            m.badge.material.dispose();
            this.scene.remove(m.badge);
          }
          this.chain.splice(i, 1);
        } else {
          this.placeMarbleVisual(m, dt);
        }
      }
      if (this.chain.length === 0) {
        this.handleSkullFail();
      }
      return;
    }

    // Spawn new marbles from entrance gate while not in ZUMA mode
    const diffCfg = DIFFICULTIES[this.difficulty];
    if (!this.isZuma && (this.chain.length === 0 || this.chain[0].s >= BALL_DIAMETER)) {
      const c = this.pickSpawnColor();
      let powerUp: PowerUpType = 'none';
      const puChance = Math.max(0.04, this.levelDef.powerUpChance + diffCfg.powerUpBonus);
      if (this.introRemaining <= 0 && Math.random() < puChance) {
        const pool: PowerUpType[] = ['bomb', 'reverse', 'slow', 'accuracy'];
        powerUp = pool[Math.floor(Math.random() * pool.length)];
      }
      const spawnS = this.chain.length === 0 ? 0.01 : this.chain[0].s - BALL_DIAMETER;
      this.spawnMarbleAt(c, Math.max(0, spawnS), powerUp, true);
      if (this.introRemaining > 0) {
        this.introRemaining--;
        this.audio.playRollRattle();
      }
    }

    // Determine effective chain advance speed
    const activeLevels = this.getActiveLevels();
    const loopRound = this.mode === 'gauntlet' ? Math.floor(this.stageNumber / activeLevels.length) : 0;
    let speed =
      this.introRemaining > 0
        ? this.levelDef.introSpeed
        : (this.levelDef.baseSpeed + loopRound * 0.25) * diffCfg.speedMul;
    if (this.slowTimer > 0) speed *= 0.34;
    if (this.reverseTimer > 0) speed = -5.6;

    // 1. Advance or reverse rear segment
    if (this.chain.length > 0) {
      if (speed >= 0 && !this.isZuma) {
        this.chain[0].s += speed * dt;
      } else if (speed < 0) {
        // Reverse pulls the leading segment & rear smoothly backward
        for (let i = 0; i < this.chain.length; i++) {
          this.chain[i].s = Math.max(0.2 + i * BALL_DIAMETER, this.chain[i].s + speed * dt);
        }
      } else if (this.isZuma) {
        // Gentle forward pressure during ZUMA finish so urgency stays exciting
        this.chain[0].s += speed * 0.85 * dt;
      }
    }

    // 2. Push contiguous marbles forward (zero overlap!)
    for (let i = 0; i < this.chain.length - 1; i++) {
      const a = this.chain[i];
      const b = this.chain[i + 1];
      const minNext = a.s + BALL_DIAMETER;
      if (b.s < minNext) {
        b.s = minNext;
      }
    }

    // 3. Magnetic gap closing! If colors on both sides of a gap match, pull front segment backward!
    for (let i = 0; i < this.chain.length - 1; i++) {
      const rear = this.chain[i];
      const front = this.chain[i + 1];
      const gap = front.s - rear.s;
      if (gap > BALL_DIAMETER + 0.06 && rear.colorId === front.colorId) {
        const pull = Math.min(gap - BALL_DIAMETER, 9.8 * dt);
        // Pull the entire contiguous front segment starting at i+1
        let segEnd = i + 1;
        while (
          segEnd < this.chain.length - 1 &&
          this.chain[segEnd + 1].s - this.chain[segEnd].s <= BALL_DIAMETER + 0.08
        ) {
          segEnd++;
        }
        for (let k = i + 1; k <= segEnd; k++) {
          this.chain[k].s -= pull;
        }
        // Did they just snap together? Trigger cascading match check!
        if (this.chain[i + 1].s - this.chain[i].s <= BALL_DIAMETER + 0.05) {
          this.chain[i + 1].s = this.chain[i].s + BALL_DIAMETER;
          this.audio.playMagnetSnap();
          const matched = this.checkAndClearMatch(i, Math.max(2, this.currentCombo + 1));
          if (matched) break;
        }
      }
    }

    // 4. Update visuals, power-up timers, rolling quaternions, and danger check
    let maxS = 0;
    for (let i = 0; i < this.chain.length; i++) {
      const m = this.chain[i];
      if (m.s > maxS) maxS = m.s;

      // Power-up marbles expire gracefully after a while
      if (m.powerUp !== 'none') {
        m.powerTimer -= dt;
        if (m.powerTimer <= 0) {
          m.powerUp = 'none';
          if (m.badge) {
            m.badge.material.dispose();
            this.scene.remove(m.badge);
            m.badge = undefined;
          }
        }
      }

      m.rollAngle += (speed / BALL_RADIUS) * dt;
      this.placeMarbleVisual(m, dt);
    }

    this.dangerLevel = THREE.MathUtils.clamp(maxS / Math.max(1, this.lut.length), 0, 1);
    if (this.rescueRig) {
      this.updateRescueBlade();
      this.rescueRig.setMood(this.dangerLevel > 0.62 ? 'panic' : 'nervous');
    }
    if (this.dangerLevel >= 0.72) {
      this.audio.playDangerBeat((this.dangerLevel - 0.72) / 0.28);
    }

    if (maxS >= this.lut.length - 0.15) {
      this.skullSwallow = true;
      if (this.levelDef.isRescue) {
        this.rescueOutcome = 'crushed';
        this.boulderDropProgress = 0;
        this.boulderCrashed = false;
        this.rescueEndTimer = 0.65;
        this.audio.playRopeSnap();
        this.showBanner('TALI PUTUS!');
      } else {
        this.showBanner('BAHAYA!');
      }
    }
  }

  private placeMarbleVisual(m: ChainMarble, dt: number): void {
    this.lut.sampleAt(m.s, _vPos, _vTan);
    const targetY = TRACK_Y;

    if (m.fromPos && m.insertBlend < 1) {
      m.insertBlend = Math.min(1, m.insertBlend + dt * 9.5);
      const ease = 1 - Math.pow(1 - m.insertBlend, 3);
      m.mesh.position.lerpVectors(m.fromPos, _vNext.set(_vPos.x, targetY, _vPos.z), ease);
      if (m.insertBlend >= 1) m.fromPos = null;
    } else {
      m.mesh.position.set(_vPos.x, targetY, _vPos.z);
    }

    // Pop-in scale bounce
    if (m.scalePop < 1) {
      m.scalePop = Math.min(1, m.scalePop + dt * 6.5);
      m.mesh.scale.setScalar(0.5 + 0.5 * m.scalePop);
    } else {
      m.mesh.scale.setScalar(1);
    }

    // Physical rolling orientation perpendicular to track tangent
    _vAxis.crossVectors(_vUp, _vTan).normalize();
    m.mesh.quaternion.setFromAxisAngle(_vAxis, m.rollAngle);

    if (m.badge) {
      m.badge.position.set(
        m.mesh.position.x,
        m.mesh.position.y + 0.72 + Math.sin(this.elapsed * 5 + m.id) * 0.08,
        m.mesh.position.z,
      );
      const pulse = 0.88 + Math.sin(this.elapsed * 7 + m.id) * 0.12;
      m.badge.scale.set(pulse, pulse, 1);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.x += dt * 14;

      // Subtle glowing dust trail
      p.trailTimer -= dt;
      if (p.trailTimer <= 0) {
        p.trailTimer = 0.032;
        this.spawnBurst(p.pos, MARBLE_COLORS[p.colorId].colorInt, 1, 1.1);
      }

      // 1. Check Bonus Coin hit
      if (this.coinActive && p.pos.distanceTo(this.coinPos) < 1.35) {
        this.coinActive = false;
        this.coinsHit++;
        this.bonusCoinGroup.visible = false;
        this.audio.playCoin();
        this.spawnShockwave(this.coinPos, 0xfacc15, 4.4);
        this.spawnBurst(this.coinPos, 0xffd54f, 22, 8.5);
        this.addScore(500, this.coinPos, 'KOIN EMAS!', '#fde047');
        this.registerClearedMarbles(2);
      }

      // 2. Check Chain Marble collision
      let hitIdx = -1;
      let bestDist = BALL_DIAMETER * 0.96;
      for (let j = 0; j < this.chain.length; j++) {
        const d = p.pos.distanceTo(this.chain[j].mesh.position);
        if (d < bestDist) {
          bestDist = d;
          hitIdx = j;
        }
      }

      if (hitIdx >= 0) {
        this.insertProjectileIntoChain(p, hitIdx);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Remove if out of bounds
      if (p.life <= 0 || Math.abs(p.pos.x) > 16.5 || Math.abs(p.pos.z) > 12.5) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private insertProjectileIntoChain(p: Projectile, hitIdx: number): void {
    const hitMarble = this.chain[hitIdx];
    this.lut.sampleAt(hitMarble.s, _vPos, _vTan);
    const toShotX = p.pos.x - _vPos.x;
    const toShotZ = p.pos.z - _vPos.z;
    const dot = toShotX * _vTan.x + toShotZ * _vTan.z;

    const insertIdx = dot >= 0 ? hitIdx + 1 : hitIdx;
    const insertS =
      dot >= 0
        ? hitMarble.s + BALL_DIAMETER
        : Math.max(0.05, hitMarble.s);

    // Push forward existing marbles from insertIdx onward cleanly
    const newMesh = this.createMarbleMesh(p.colorId);
    newMesh.position.copy(p.pos);
    this.scene.add(newMesh);

    const newMarble: ChainMarble = {
      id: this.nextId++,
      colorId: p.colorId,
      powerUp: 'none',
      powerTimer: 0,
      s: insertS,
      mesh: newMesh,
      rollAngle: 0,
      fromPos: p.pos.clone(),
      insertBlend: 0,
      scalePop: 0.92,
    };

    this.chain.splice(insertIdx, 0, newMarble);
    for (let k = insertIdx; k < this.chain.length - 1; k++) {
      const minNext = this.chain[k].s + BALL_DIAMETER;
      if (this.chain[k + 1].s < minNext) this.chain[k + 1].s = minNext;
    }

    this.audio.playInsert();
    const matched = this.checkAndClearMatch(insertIdx, 1);
    if (!matched) {
      this.currentCombo = 0;
    }
  }

  private updateBonusCoin(dt: number): void {
    if (!this.coinActive) {
      this.coinTimer -= dt;
      if (this.coinTimer <= 0 && !this.isZuma) {
        const spots = this.levelDef.coinSpots;
        const spot = spots[Math.floor(Math.random() * spots.length)];
        this.coinPos.set(spot[0], TRACK_Y + 0.35, spot[1]);
        this.bonusCoinGroup.position.copy(this.coinPos);
        this.bonusCoinGroup.visible = true;
        this.coinActive = true;
        this.coinLife = 9.5;
      }
    } else {
      this.coinLife -= dt;
      this.bonusCoinGroup.rotation.y += dt * 2.4;
      this.bonusCoinGroup.position.y = this.coinPos.y + Math.sin(this.elapsed * 4.2) * 0.14;
      if (this.coinLife <= 0) {
        this.coinActive = false;
        this.bonusCoinGroup.visible = false;
        this.coinTimer = 11 + Math.random() * 5;
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = pt.life / pt.maxLife;
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.rotation.x += dt * 6;
      pt.mesh.rotation.y += dt * 5;
      pt.mesh.scale.setScalar(pt.scale0 * (1 - t * 0.85));
      (pt.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.scene.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.5 + t * sw.maxScale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = 0.92 * (1 - t);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].life -= dt;
      if (this.popups[i].life <= 0) this.popups.splice(i, 1);
    }
  }

  // --- Input & Raycasting ---

  private updateAimFromClient(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.raycaster.ray.intersectPlane(_rayPlane, _rayHit)) {
      const dx = _rayHit.x - this.frogRig.group.position.x;
      const dz = _rayHit.z - this.frogRig.group.position.z;
      if (dx * dx + dz * dz > 0.04) {
        this.targetFrogAngle = Math.atan2(dx, dz);
        this.hasAimedOnce = true;
      }
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.phase !== 'PLAYING') return;
    this.updateAimFromClient(e.clientX, e.clientY);
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.phase !== 'PLAYING') return;
    if (e.button === 2) {
      e.preventDefault();
      this.swapMarble();
      return;
    }
    this.updateAimFromClient(e.clientX, e.clientY);
    if (!this.hasAimedOnce) return;
    // Snap frog closer on instant tap for mobile crispness
    this.frogAngle = this.targetFrogAngle;
    this.frogRig.setAimAngle(this.frogAngle);
    this.shoot();
  }

  private onKeyDown(e: KeyboardEvent): void {
    this.keysHeld.add(e.code);

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }
    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (this.phase === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.startGame('rescue');
      return;
    }
    if (this.phase === 'LEVEL_CLEAR' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.nextLevel();
      return;
    }
    if ((this.phase === 'GAME_OVER' || this.phase === 'VICTORY') && e.code === 'Enter') {
      e.preventDefault();
      this.startGame(this.mode);
      return;
    }
    if (this.phase === 'PLAYING') {
      if (e.code === 'Space' || e.code === 'KeyS') {
        e.preventDefault();
        this.swapMarble();
      } else if (e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.shoot();
      }
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private onResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.updateCameraFraming(w, h, this.elapsed);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    canvas.addEventListener('contextmenu', this.handleContextMenuBound);
    canvas.addEventListener('webglcontextlost', this.handleContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
  }

  private projectPopups(): ScorePopup[] {
    if (this.popups.length === 0) return [];
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return this.popups.map((p) => {
      _vProj.copy(p.worldPos).project(this.camera);
      return {
        id: p.id,
        text: p.text,
        subText: p.subText,
        x: ((_vProj.x + 1) / 2) * w,
        y: (-(_vProj.y - 1) / 2) * h,
        color: p.color,
      };
    });
  }

  private emitHud(): void {
    const target = this.getTargetMarbles();
    const progress = Math.min(1, this.clearedInLevel / Math.max(1, target));
    const starsEarned = this.isZuma ? 3 : progress >= 0.66 ? 2 : progress >= 0.33 ? 1 : 0;
    const activeLevels = this.getActiveLevels();
    this.onHud({
      phase: this.phase,
      mode: this.mode,
      difficulty: this.difficulty,
      levelIndex: this.levelIndex,
      levelNumber: this.stageNumber + 1,
      levelName: this.levelDef.name,
      totalLevels: activeLevels.length,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: this.maxLives,
      progress,
      starsEarned,
      chargeProgress: this.chargeProgress,
      isZuma: this.isZuma,
      dangerLevel: this.dangerLevel,
      ropeHealth: Math.max(0, 1 - this.dangerLevel),
      rescueOutcome: this.rescueOutcome,
      combo: this.currentCombo,
      bestCombo: this.bestCombo,
      clearedCount: this.clearedInLevel,
      coinsHit: this.coinsHit,
      levelBonus: this.levelBonus,
      slowTimer: this.slowTimer,
      accuracyTimer: this.accuracyTimer,
      reverseTimer: this.reverseTimer,
      muted: this.audio.isMuted(),
      musicTrack: this.audio.getMusicTrack(),
      bannerText: this.bannerText,
      bannerKey: this.bannerKey,
      nextColorId: this.nextColorId,
      currentColorId: this.currentColorId,
      canSwap: this.currentColorId !== this.nextColorId,
      popups: this.projectPopups(),
      webglError: null,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    const canvas = this.renderer?.domElement;
    if (canvas) {
      canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
      canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
      canvas.removeEventListener('contextmenu', this.handleContextMenuBound);
      canvas.removeEventListener('webglcontextlost', this.handleContextLostBound);
      canvas.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
      if (canvas.parentElement) canvas.parentElement.removeChild(canvas);
    }

    this.clearEntities();
    this.disposeArena();
    this.marbleGeo?.dispose();
    this.marbleOutlineGeo?.dispose();
    this.marbleOutlineMat?.dispose();
    this.particleGeo?.dispose();
    this.shockwaveGeo?.dispose();
    this.marbleBump?.dispose();
    this.stoneBump?.dispose();
    this.marbleTextures.forEach((t) => t.dispose());
    this.marbleMaterials.forEach((m) => m.dispose());
    Object.values(this.powerUpTextures).forEach((t) => t.dispose());
    this.pmremGenerator?.dispose();
    this.audio.dispose();
    this.renderer?.dispose();
  }
}
