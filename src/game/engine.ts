import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  BASE_LEVELS,
  ENDLESS_LEVEL_CONFIG,
  EnemyType,
  getLevelConfig,
  LevelConfig,
  PlatformDef,
} from './levelData';
import {
  BossRig,
  createAegisDroneModel,
  createBossModel,
  createCheckpointPillar,
  createCinderWispModel,
  createFrostObeliskModel,
  createGrappleAnchorModel,
  createPlayerModel,
  createResonanceCrystal,
  createShardMesh,
  createStoneSentinelModel,
  createVitalityOrbMesh,
  createVoidStalkerModel,
  PlayerRig,
} from './models';
import { ENDLESS_INTRO, STAGE_EPILOGUES, STAGE_INTROS } from './storyData';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { GamePhase, HudSnapshot, SpellId, SpellStatus, StoryBeat } from './types';

// Pre-allocated math helpers (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _ray = new THREE.Ray();
const _box = new THREE.Box3();
const _m4 = new THREE.Matrix4();
const _q1 = new THREE.Quaternion();
const _color = new THREE.Color();

const STORAGE_KEY = 'aether_spire_progress_v2';

interface SavedProgress {
  maxUnlockedLevel: number;
  clearedLevels: number[];
  heroLevel: number;
  heroXp: number;
  bestEndlessWave: number;
  bestEndlessScore: number;
}

interface PlatformRuntime {
  def: PlatformDef;
  mesh: THREE.Mesh;
  trimMesh?: THREE.Mesh;
  cx: number;
  cy: number;
  cz: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  active: boolean;
  crumbleState: 'solid' | 'shaking' | 'broken';
  crumbleTimer: number;
}

interface CheckpointRuntime {
  index: number;
  x: number;
  y: number;
  z: number;
  zoneName: string;
  activated: boolean;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
}

interface CrystalSwitchRuntime {
  id: number;
  x: number;
  y: number;
  z: number;
  bridgeGroup: number;
  duration: number;
  activeTimer: number;
  group: THREE.Group;
  gem: THREE.Mesh;
}

interface GrappleAnchorRuntime {
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
}

interface CollectibleRuntime {
  type: 'shard' | 'vitality';
  x: number;
  y: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

interface EnemyRuntime {
  id: number;
  type: EnemyType;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  homePos: THREE.Vector3;
  patrolRadius: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  attackTimer: number;
  telegraphTimer: number;
  charging: boolean;
  chargeDir: THREE.Vector3;
  stunTimer: number;
  hitFlash: number;
  animTime: number;
  radius: number;
  height: number;
  speedMult: number;
}

interface ProjectileRuntime {
  active: boolean;
  fromPlayer: boolean;
  isMortar: boolean;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  radius: number;
  targetGroundY: number;
}

interface ShockwaveRuntime {
  active: boolean;
  fromPlayer: boolean;
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  radius: number;
  maxRadius: number;
  speed: number;
  damage: number;
  hitPlayer: boolean;
  hitIds: Set<number>;
}

interface SkyStrikeRuntime {
  active: boolean;
  x: number;
  y: number;
  z: number;
  timer: number;
  duration: number;
  erupted: boolean;
  ringMesh: THREE.Mesh;
  beamMesh: THREE.Mesh;
  hitPlayer: boolean;
}

interface ParticleRuntime {
  active: boolean;
  mesh: THREE.Sprite;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  gravity: number;
}

interface BossRuntime {
  active: boolean;
  defeated: boolean;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  state: 'idle' | 'chase' | 'volley' | 'slam' | 'dash_windup' | 'dash' | 'sky_beams';
  stateTimer: number;
  actionCooldown: number;
  dashDir: THREE.Vector3;
  dashLineMesh: THREE.Mesh;
  hitFlash: number;
  summonedPhase2: boolean;
  rig: BossRig;
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  public sound: SoundEngine;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextures;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private keyLight!: THREE.DirectionalLight;
  private skyMesh!: THREE.Mesh;
  private sunOrb!: THREE.Mesh;

  private isSoftwareGl = false;
  private disposed = false;
  private frameId = 0;
  private clock = new THREE.Clock();

  // Campaign, Story & Endless Progression
  private phase: GamePhase = 'title';
  private currentLevelNum = 1;
  private levelConfig: LevelConfig = getLevelConfig(1);
  private maxUnlockedLevel = 1;
  private clearedLevels = new Set<number>();
  private heroLevel = 1;
  private heroXp = 0;
  private activeStory: StoryBeat | null = null;

  // Endless Mode State
  private isEndlessMode = false;
  private endlessWave = 0;
  private endlessWaveCooldown = 0;
  private endlessRiftBeamTimer = 4.5;
  private bestEndlessWave = 0;
  private bestEndlessScore = 0;

  private elapsedSeconds = 0;
  private score = 0;
  private shardsCollected = 0;
  private currentCheckpointIndex = 0;
  private currentZoneName = 'Sunstone Courtyard';
  private bannerText: string | null = null;
  private bannerTimer = 0;

  private levelGroup = new THREE.Group();

  // Player State
  private playerRig!: PlayerRig;
  private playerShadow!: THREE.Mesh;
  private aegisDomeMesh!: THREE.Mesh;
  private tetherBeamMesh!: THREE.Mesh;
  private tetherHookMesh!: THREE.Mesh;
  private playerPos = new THREE.Vector3(0, 0.2, 4.2);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private playerHp = 100;
  private playerMana = 100;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private invulnTimer = 0;
  private galeGlideTimer = 0;
  private aegisTimer = 0;
  private aegisHitCooldown = 0;

  // Astral Tether Swing & Combat Zip State
  private tetherSwinging = false;
  private tetherHeld = false;
  private tetherLength = 8;
  private tetherReleaseWindow = 0;
  private tetherZipActive = false;
  private tetherTarget = new THREE.Vector3();
  private tetherEnemyId: number | null = null;
  private tetherBoss = false;
  private tetherZipTimer = 0;

  private starfallDiving = false;
  private walkAnimTime = 0;
  private castRecoilTimer = 0;
  private standingPlatform: PlatformRuntime | null = null;

  // Camera State
  private camYaw = 0;
  private camPitch = 0.34;
  private camDist = 9.8;
  private currentCamPos = new THREE.Vector3(0, 5, 13);
  private currentCamTarget = new THREE.Vector3(0, 1.5, 0);
  private camShake = 0;
  private targetFov = 62;
  private isPointerLocked = false;
  private isDraggingCamera = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // 6 Spells
  private spellCooldowns: Record<SpellId, number> = {
    bolt: 0,
    blink: 0,
    gale: 0,
    starfall: 0,
    aegis: 0,
    tether: 0,
  };
  private readonly spellMeta: Record<
    SpellId,
    { name: string; keyLabel: string; manaCost: number; cooldown: number; mobilityRole: string; combatRole: string }
  > = {
    bolt: {
      name: 'Arcane Bolt',
      keyLabel: 'LMB / F',
      manaCost: 8,
      cooldown: 0.26,
      mobilityRole: 'Activates sky-bridges',
      combatRole: 'Homing arcane shot',
    },
    blink: {
      name: 'Blink Dash',
      keyLabel: 'Shift / RMB',
      manaCost: 16,
      cooldown: 1.4,
      mobilityRole: '7.8m warp + i-frames',
      combatRole: 'Implosion nova',
    },
    gale: {
      name: 'Gale Updraft',
      keyLabel: 'E',
      manaCost: 20,
      cooldown: 2.5,
      mobilityRole: 'High launch + glide',
      combatRole: 'Radial knockback',
    },
    starfall: {
      name: 'Starfall Slam',
      keyLabel: 'R / Q',
      manaCost: 28,
      cooldown: 3.8,
      mobilityRole: 'Precision aerial dive',
      combatRole: 'Crater shockwave',
    },
    aegis: {
      name: 'Aegis Shield',
      keyLabel: 'C / 1',
      manaCost: 24,
      cooldown: 6.5,
      mobilityRole: '+38% sprint & air speed',
      combatRole: 'Reflects bolts & pulse',
    },
    tether: {
      name: 'Astral Tether',
      keyLabel: 'V / 2',
      manaCost: 12,
      cooldown: 1.2,
      mobilityRole: 'Swing on any platform · Hold retract · 2x tap release',
      combatRole: 'Zip-strike enemies',
    },
  };

  // World Entities
  private platforms: PlatformRuntime[] = [];
  private checkpoints: CheckpointRuntime[] = [];
  private crystalSwitches: CrystalSwitchRuntime[] = [];
  private grappleAnchors: GrappleAnchorRuntime[] = [];
  private collectibles: CollectibleRuntime[] = [];
  private enemies: EnemyRuntime[] = [];
  private nextEnemyId = 1;
  private boss!: BossRuntime;

  // Pools
  private projectiles: ProjectileRuntime[] = [];
  private shockwaves: ShockwaveRuntime[] = [];
  private skyStrikes: SkyStrikeRuntime[] = [];
  private particles: ParticleRuntime[] = [];

  private keys = new Set<string>();
  private hudEmitAccum = 0;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.sound = new SoundEngine();

    this.loadProgress();
    this.initRendererAndScene();
    this.buildBackdropEnvironment();
    this.scene.add(this.levelGroup);
    this.buildPlayer();
    this.buildPools();
    this.loadLevel(this.currentLevelNum, false);
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.startLoop();
  }

  private loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      if (typeof parsed.maxUnlockedLevel === 'number') {
        this.maxUnlockedLevel = Math.max(1, Math.min(BASE_LEVELS.length, parsed.maxUnlockedLevel));
      }
      if (Array.isArray(parsed.clearedLevels)) {
        this.clearedLevels = new Set(parsed.clearedLevels);
      }
      if (typeof parsed.heroLevel === 'number') {
        this.heroLevel = Math.max(1, parsed.heroLevel);
      }
      if (typeof parsed.heroXp === 'number') {
        this.heroXp = Math.max(0, parsed.heroXp);
      }
      if (typeof parsed.bestEndlessWave === 'number') {
        this.bestEndlessWave = Math.max(0, parsed.bestEndlessWave);
      }
      if (typeof parsed.bestEndlessScore === 'number') {
        this.bestEndlessScore = Math.max(0, parsed.bestEndlessScore);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveProgress() {
    try {
      const data: SavedProgress = {
        maxUnlockedLevel: this.maxUnlockedLevel,
        clearedLevels: Array.from(this.clearedLevels),
        heroLevel: this.heroLevel,
        heroXp: this.heroXp,
        bestEndlessWave: this.bestEndlessWave,
        bestEndlessScore: this.bestEndlessScore,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }

  public isEndlessUnlocked(): boolean {
    return [1, 2, 3, 4].every((n) => this.clearedLevels.has(n));
  }

  private get playerMaxHp(): number {
    return 100 + (this.heroLevel - 1) * 15;
  }

  private get playerMaxMana(): number {
    return 100 + (this.heroLevel - 1) * 12;
  }

  private get heroXpToNext(): number {
    return 120 + (this.heroLevel - 1) * 75;
  }

  private get spellDamageMult(): number {
    return 1 + (this.heroLevel - 1) * 0.12;
  }

  private get endlessDifficulty(): number {
    if (!this.isEndlessMode) return 1.0;
    return 1.0 + Math.max(0, this.endlessWave - 1) * 0.16 + this.elapsedSeconds / 110;
  }

  private grantHeroXp(amount: number) {
    this.heroXp += amount;
    let leveled = false;
    while (this.heroXp >= this.heroXpToNext) {
      this.heroXp -= this.heroXpToNext;
      this.heroLevel += 1;
      leveled = true;
    }
    if (leveled) {
      this.playerHp = this.playerMaxHp;
      this.playerMana = this.playerMaxMana;
      this.sound.playLevelUp();
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z, 0xfde047, 28, 8);
      this.showBanner(`Arcane Rank ${this.heroLevel}! (+HP, +Mana, +Power)`, 3.0);
    }
    this.saveProgress();
  }

  private detectSoftwareGl(): boolean {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initRendererAndScene() {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b2240);
    this.scene.fog = new THREE.FogExp2(0x282b4d, 0.0046);

    const aspect =
      (this.container.clientWidth || window.innerWidth) /
      (this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.15, 550);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    const hemi = new THREE.HemisphereLight(0x88b4ff, 0x3b2c42, 0.85);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffdca8, 1.9);
    this.keyLight.position.set(28, 46, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 120;
    const d = 34;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.65);
    rimLight.position.set(-30, 18, -40);
    this.scene.add(rimLight);
  }

  private buildBackdropEnvironment() {
    const skyGeo = new THREE.SphereGeometry(420, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyDome,
      side: THREE.BackSide,
      fog: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(18, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xffb36b, fog: false })
    );
    this.sunOrb.position.set(-120, 42, -260);
    this.scene.add(this.sunOrb);

    const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d63,
      roughness: 0.95,
      metalness: 0.0,
    });
    const cloudCount = 65;
    const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    for (let i = 0; i < cloudCount; i++) {
      const x = (Math.random() - 0.5) * 280;
      const y = -28 - Math.random() * 24;
      const z = -250 + Math.random() * 290;
      const sx = 12 + Math.random() * 22;
      const sy = 3.5 + Math.random() * 4;
      const sz = 10 + Math.random() * 18;
      _m4.compose(_v1.set(x, y, z), _q1.identity(), _v2.set(sx, sy, sz));
      clouds.setMatrixAt(i, _m4);
      _color.setHSL(0.68 + Math.random() * 0.08, 0.25, 0.26 + Math.random() * 0.14);
      clouds.setColorAt(i, _color);
    }
    clouds.instanceMatrix.needsUpdate = true;
    if (clouds.instanceColor) clouds.instanceColor.needsUpdate = true;
    clouds.computeBoundingSphere();
    this.scene.add(clouds);

    const spireGeo = new THREE.OctahedronGeometry(1, 0);
    const spireMat = new THREE.MeshStandardMaterial({
      color: 0x262d47,
      roughness: 0.55,
      metalness: 0.35,
    });
    const spireCount = 34;
    const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
    for (let i = 0; i < spireCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (38 + Math.random() * 95);
      const y = -10 + Math.random() * 48;
      const z = 15 - Math.random() * 250;
      const s = 2.2 + Math.random() * 4.5;
      _m4.compose(
        _v1.set(x, y, z),
        _q1.setFromEuler(new THREE.Euler(0, Math.random() * Math.PI, 0)),
        _v2.set(s * 0.7, s * 2.6, s * 0.7)
      );
      spires.setMatrixAt(i, _m4);
    }
    spires.instanceMatrix.needsUpdate = true;
    spires.computeBoundingSphere();
    this.scene.add(spires);
  }

  private clearLevelGroup() {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
    this.platforms = [];
    this.checkpoints = [];
    this.crystalSwitches = [];
    this.grappleAnchors = [];
    this.collectibles = [];
    this.enemies = [];

    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const s of this.shockwaves) {
      s.active = false;
      s.mesh.visible = false;
    }
    for (const st of this.skyStrikes) {
      st.active = false;
      st.ringMesh.visible = false;
      st.beamMesh.visible = false;
    }
  }

  private loadLevel(levelNumber: number, endless: boolean) {
    this.clearLevelGroup();
    this.isEndlessMode = endless;
    if (endless) {
      this.levelConfig = ENDLESS_LEVEL_CONFIG;
      this.endlessWave = 1;
      this.endlessWaveCooldown = 0;
      this.endlessRiftBeamTimer = 5.0;
    } else {
      this.currentLevelNum = Math.min(BASE_LEVELS.length, Math.max(1, levelNumber));
      this.levelConfig = getLevelConfig(this.currentLevelNum);
    }

    const cfg = this.levelConfig;
    this.scene.background = new THREE.Color(cfg.skyColors.bg);
    this.scene.fog = new THREE.FogExp2(cfg.skyColors.fog, 0.0044);
    (this.sunOrb.material as THREE.MeshBasicMaterial).color.setHex(cfg.skyColors.sunColor);

    const stoneBaseMat = new THREE.MeshStandardMaterial({
      color: cfg.skyColors.stoneTint,
      map: this.textures.stoneAlbedo,
      roughnessMap: this.textures.stoneRoughness,
      roughness: 0.78,
      metalness: 0.12,
    });

    const crumblingMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.45,
      map: this.textures.stoneAlbedo,
      roughness: 0.62,
      metalness: 0.25,
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xc99640,
      roughness: 0.28,
      metalness: 0.86,
    });

    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });

    for (const def of cfg.platforms) {
      let mesh: THREE.Mesh;
      let trimMesh: THREE.Mesh | undefined;

      if (def.shape === 'cylinder' && def.radius) {
        const arenaMat = new THREE.MeshStandardMaterial({
          color: cfg.skyColors.stoneTint,
          map: this.textures.bossArenaAlbedo,
          roughness: 0.72,
          metalness: 0.18,
        });
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(def.radius, def.radius * 0.9, def.thickness, 40),
          arenaMat
        );
        mesh.position.set(def.x, def.y - def.thickness / 2, def.z);
        mesh.receiveShadow = true;
        this.levelGroup.add(mesh);

        const pillarMat = new THREE.MeshStandardMaterial({
          color: 0x2d3347,
          roughness: 0.75,
          metalness: 0.18,
        });
        const flameMat = new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: cfg.boss.coreColor,
          emissiveIntensity: 2.2,
        });
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          if (!endless && Math.sin(ang) > 0.86) continue;
          const px = def.x + Math.cos(ang) * (def.radius - 1.4);
          const pz = def.z + Math.sin(ang) * (def.radius - 1.4);
          const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.65, 0.82, 5.2, 8),
            pillarMat
          );
          pillar.position.set(px, def.y + 2.6, pz);
          pillar.castShadow = true;
          pillar.receiveShadow = true;
          this.levelGroup.add(pillar);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 1.6), goldTrimMat);
          cap.position.set(px, def.y + 5.3, pz);
          this.levelGroup.add(cap);

          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), flameMat);
          flame.position.set(px, def.y + 6.0, pz);
          this.levelGroup.add(flame);
        }
      } else {
        const isBridge = def.bridgeGroup !== undefined;
        const mat = isBridge
          ? bridgeMat.clone()
          : def.crumbling
            ? crumblingMat.clone()
            : stoneBaseMat.clone();
        if (!isBridge && mat instanceof THREE.MeshStandardMaterial && mat.map) {
          mat.map = this.textures.stoneAlbedo.clone();
          mat.map.repeat.set(Math.max(1, def.width / 5), Math.max(1, def.depth / 5));
          mat.map.needsUpdate = true;
        }

        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(def.width, def.thickness, def.depth),
          mat
        );
        mesh.position.set(def.x, def.y - def.thickness / 2, def.z);
        mesh.receiveShadow = true;
        mesh.castShadow = !isBridge;
        if (isBridge) mesh.visible = false;
        this.levelGroup.add(mesh);

        if (!isBridge) {
          trimMesh = new THREE.Mesh(
            new THREE.BoxGeometry(def.width + 0.25, 0.22, def.depth + 0.25),
            def.crumbling
              ? new THREE.MeshStandardMaterial({
                  color: 0xfb923c,
                  emissive: 0xea580c,
                  emissiveIntensity: 0.9,
                  roughness: 0.3,
                  metalness: 0.6,
                })
              : goldTrimMat
          );
          trimMesh.position.set(def.x, def.y - 0.12, def.z);
          this.levelGroup.add(trimMesh);

          const underHull = new THREE.Mesh(
            new THREE.ConeGeometry(Math.min(def.width, def.depth) * 0.55, def.thickness * 1.35, 6),
            new THREE.MeshStandardMaterial({ color: 0x1e2436, roughness: 0.85, metalness: 0.1 })
          );
          underHull.rotation.x = Math.PI;
          underHull.rotation.y = Math.PI / 6;
          underHull.position.set(0, -def.thickness * 1.15, 0);
          mesh.add(underHull);
        }
      }

      this.platforms.push({
        def,
        mesh,
        trimMesh,
        cx: def.x,
        cy: def.y,
        cz: def.z,
        prevX: def.x,
        prevY: def.y,
        prevZ: def.z,
        active: def.bridgeGroup === undefined,
        crumbleState: 'solid',
        crumbleTimer: 0,
      });
    }

    for (const cp of cfg.checkpoints) {
      const { group, crystal, ring } = createCheckpointPillar();
      group.position.set(cp.x, cp.y, cp.z);
      this.levelGroup.add(group);
      this.checkpoints.push({
        ...cp,
        activated: cp.index === 0,
        group,
        crystal,
        ring,
      });
    }
    this.activateCheckpointVisuals(0, true);

    for (const sw of cfg.crystalSwitches) {
      const { group, gem } = createResonanceCrystal();
      group.position.set(sw.x, sw.y, sw.z);
      this.levelGroup.add(group);
      this.crystalSwitches.push({
        ...sw,
        activeTimer: 0,
        group,
        gem,
      });
    }

    for (const anc of cfg.grappleAnchors) {
      const { group, ring, core } = createGrappleAnchorModel();
      group.position.set(anc.x, anc.y, anc.z);
      this.levelGroup.add(group);
      this.grappleAnchors.push({
        ...anc,
        group,
        ring,
        core,
      });
    }

    for (const col of cfg.collectibles) {
      const mesh = col.type === 'shard' ? createShardMesh() : createVitalityOrbMesh();
      mesh.position.set(col.x, col.y, col.z);
      this.levelGroup.add(mesh);
      this.collectibles.push({
        ...col,
        collected: false,
        mesh,
      });
    }

    for (const sp of cfg.enemies) {
      this.spawnEnemy(sp.type, sp.x, sp.y, sp.z, sp.patrolRadius, 1.0);
    }

    const bossRig = createBossModel();
    bossRig.root.position.set(
      cfg.bossArena.bossSpawn.x,
      cfg.bossArena.bossSpawn.y,
      cfg.bossArena.bossSpawn.z
    );
    (bossRig.coreMesh.material as THREE.MeshStandardMaterial).color.setHex(cfg.boss.coreColor);
    (bossRig.coreMesh.material as THREE.MeshStandardMaterial).emissive.setHex(cfg.boss.coreColor);
    if (endless) {
      bossRig.root.visible = false;
    }
    this.levelGroup.add(bossRig.root);

    const dashLineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    dashLineMesh.rotation.x = -Math.PI / 2;
    dashLineMesh.visible = false;
    this.levelGroup.add(dashLineMesh);

    this.boss = {
      active: false,
      defeated: endless, // In endless mode, boss starts inactive until Wave 3, 6, 9...
      hp: cfg.boss.maxHp,
      maxHp: cfg.boss.maxHp,
      phase: 1,
      pos: new THREE.Vector3(
        cfg.bossArena.bossSpawn.x,
        cfg.bossArena.bossSpawn.y,
        cfg.bossArena.bossSpawn.z
      ),
      vel: new THREE.Vector3(),
      yaw: 0,
      state: 'idle',
      stateTimer: 0,
      actionCooldown: 1.5,
      dashDir: new THREE.Vector3(0, 0, 1),
      dashLineMesh,
      hitFlash: 0,
      summonedPhase2: false,
      rig: bossRig,
    };

    const startCp = cfg.checkpoints[0];
    this.elapsedSeconds = 0;
    this.shardsCollected = 0;
    this.currentCheckpointIndex = 0;
    this.currentZoneName = startCp.zoneName;
    this.playerHp = this.playerMaxHp;
    this.playerMana = this.playerMaxMana;
    this.playerPos.set(startCp.x, startCp.y + 0.25, startCp.z);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.34;
    this.invulnTimer = 0;
    this.galeGlideTimer = 0;
    this.aegisTimer = 0;
    this.tetherSwinging = false;
    this.tetherHeld = false;
    this.tetherReleaseWindow = 0;
    this.tetherZipActive = false;
    this.tetherBeamMesh.visible = false;
    this.tetherHookMesh.visible = false;
    this.starfallDiving = false;
    this.spellCooldowns = {
      bolt: 0,
      blink: 0,
      gale: 0,
      starfall: 0,
      aegis: 0,
      tether: 0,
    };

    if (endless) {
      this.spawnEndlessWave(1);
    }
  }

  private spawnEndlessWave(wave: number) {
    this.endlessWave = wave;
    const diff = this.endlessDifficulty;
    const count = 3 + Math.floor(wave * 1.35);

    const pool: EnemyType[] =
      wave === 1
        ? ['wisp', 'sentinel']
        : wave === 2
          ? ['wisp', 'sentinel', 'drone']
          : ['wisp', 'sentinel', 'drone', 'stalker', 'obelisk'];

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 10 + Math.random() * 11;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const t = pool[Math.floor(Math.random() * pool.length)];
      this.spawnEnemy(t, x, 0, z, 3.2, diff);
      this.spawnBurst(x, 1.2, z, 0xe879f9, 10, 4);
    }

    // Replenish Nexus shards & vitality orbs each wave
    for (const col of this.collectibles) {
      col.collected = false;
      col.mesh.visible = true;
    }

    // Every 3rd wave, summon a scaled Astral Echo Colossus!
    if (wave % 3 === 0) {
      const hp = Math.round(950 * diff);
      this.boss.active = true;
      this.boss.defeated = false;
      this.boss.hp = hp;
      this.boss.maxHp = hp;
      this.boss.phase = 1;
      this.boss.pos.set(0, 0, -14);
      this.boss.state = 'chase';
      this.boss.actionCooldown = 1.4;
      this.boss.summonedPhase2 = false;
      this.boss.rig.root.position.copy(this.boss.pos);
      this.boss.rig.root.visible = true;
      this.sound.playBossPhase();
      this.showBanner(`Endless Wave ${wave}: Echo Colossus Descends!`, 3.2);
    } else {
      this.showBanner(`Endless Wave ${wave} (${diff.toFixed(1)}x Intensity)`, 2.6);
    }
  }

  private spawnEnemy(
    type: EnemyType,
    x: number,
    y: number,
    z: number,
    patrolRadius: number,
    difficultyMult = 1.0
  ) {
    let mesh: THREE.Group;
    let hp = 50;
    let radius = 0.7;
    let height = 2.0;

    const lvlMult = (this.isEndlessMode ? difficultyMult : 1 + (this.currentLevelNum - 1) * 0.16);

    if (type === 'wisp') {
      mesh = createCinderWispModel();
      hp = Math.round(45 * lvlMult);
      radius = 0.75;
      height = 2.0;
    } else if (type === 'sentinel') {
      mesh = createStoneSentinelModel();
      hp = Math.round(92 * lvlMult);
      radius = 0.95;
      height = 2.5;
    } else if (type === 'drone') {
      mesh = createAegisDroneModel();
      hp = Math.round(72 * lvlMult);
      radius = 0.85;
      height = 2.2;
    } else if (type === 'stalker') {
      mesh = createVoidStalkerModel();
      hp = Math.round(68 * lvlMult);
      radius = 0.75;
      height = 2.1;
    } else {
      mesh = createFrostObeliskModel();
      hp = Math.round(82 * lvlMult);
      radius = 0.85;
      height = 2.3;
    }

    mesh.position.set(x, y, z);
    this.levelGroup.add(mesh);

    this.enemies.push({
      id: this.nextEnemyId++,
      type,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      homePos: new THREE.Vector3(x, y, z),
      patrolRadius,
      hp,
      maxHp: hp,
      alive: true,
      attackTimer: 1.0 + Math.random() * 1.3,
      telegraphTimer: 0,
      charging: false,
      chargeDir: new THREE.Vector3(),
      stunTimer: 0,
      hitFlash: 0,
      animTime: Math.random() * 10,
      radius,
      height,
      speedMult: Math.min(1.65, 1 + (difficultyMult - 1) * 0.35),
    });
  }

  private buildPlayer() {
    this.playerRig = createPlayerModel();
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    this.aegisDomeMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.32, 1),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        wireframe: true,
        transparent: true,
        opacity: 0.65,
      })
    );
    this.aegisDomeMesh.position.y = 1.05;
    this.aegisDomeMesh.visible = false;
    this.playerRig.root.add(this.aegisDomeMesh);

    this.tetherBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 1, 8),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.tetherBeamMesh.visible = false;
    this.scene.add(this.tetherBeamMesh);

    this.tetherHookMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
      })
    );
    this.tetherHookMesh.visible = false;
    this.scene.add(this.tetherHookMesh);

    this.playerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.playerShadow);
  }

  private buildPools() {
    const pGeo = new THREE.SphereGeometry(0.24, 10, 8);
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPlayer: true,
        isMortar: false,
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        damage: 20,
        radius: 0.35,
        targetGroundY: 0,
      });
    }

    const sGeo = new THREE.RingGeometry(0.72, 1.0, 36);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({
        active: false,
        fromPlayer: true,
        mesh,
        origin: new THREE.Vector3(),
        radius: 1,
        maxRadius: 8,
        speed: 12,
        damage: 20,
        hitPlayer: false,
        hitIds: new Set(),
      });
    }

    const ringGeo = new THREE.RingGeometry(1.75, 2.15, 28);
    const beamGeo = new THREE.CylinderGeometry(1.5, 1.5, 26, 16, 1, true);
    for (let i = 0; i < 9; i++) {
      const ringMesh = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
        })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.visible = false;
      this.scene.add(ringMesh);

      const beamMesh = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfb7185,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        })
      );
      beamMesh.visible = false;
      this.scene.add(beamMesh);

      this.skyStrikes.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        timer: 0,
        duration: 1.15,
        erupted: false,
        ringMesh,
        beamMesh,
        hitPlayer: false,
      });
    }

    for (let i = 0; i < 150; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.particleGlow,
        color: 0x38bdf8,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.particles.push({
        active: false,
        mesh: sprite,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        startScale: 0.6,
        gravity: 0,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();
  private onContextLost = (e: Event) => e.preventDefault();

  private onPointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;

    if (e.button === 2) {
      this.castSpell('blink');
      return;
    }
    if (e.button === 1) {
      e.preventDefault();
      this.handleTetherPress();
      return;
    }

    if (e.button === 0) {
      this.castSpell('bolt');
      this.isDraggingCamera = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (!this.isPointerLocked) {
        try {
          const maybePromise = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Ignore iframe pointer lock restrictions
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    if (this.isPointerLocked) {
      this.camYaw -= e.movementX * 0.0028;
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + e.movementY * 0.0024,
        0.08,
        1.12
      );
    } else if (this.isDraggingCamera) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0045;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0038, 0.08, 1.12);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.isDraggingCamera = false;
    if (e.button === 1) {
      this.handleTetherRelease();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    this.keys.add(e.code);

    if (this.phase === 'story' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.confirmStory();
      return;
    }

    if (e.code === 'Escape') {
      if (this.phase === 'playing') this.setPhase('paused');
      else if (this.phase === 'paused') this.setPhase('playing');
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'Space') {
      e.preventDefault();
      this.jumpBufferTimer = 0.14;
    } else if (e.code === 'KeyF' || e.code === 'KeyJ') {
      this.castSpell('bolt');
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
      this.castSpell('blink');
    } else if (e.code === 'KeyE' || e.code === 'KeyL') {
      this.castSpell('gale');
    } else if (e.code === 'KeyR' || e.code === 'KeyQ') {
      this.castSpell('starfall');
    } else if (e.code === 'KeyC' || e.code === 'Digit1') {
      this.castSpell('aegis');
    } else if (e.code === 'KeyV' || e.code === 'Digit2') {
      this.handleTetherPress();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyV' || e.code === 'Digit2') {
      this.handleTetherRelease();
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  // ==================== PUBLIC UI ACTIONS ====================
  public startGame(levelNumber?: number, showStory = true) {
    const targetLevel = levelNumber ?? this.currentLevelNum;
    if (targetLevel === 1) this.score = 0;
    this.loadLevel(targetLevel, false);

    const story = STAGE_INTROS[targetLevel];
    if (showStory && story) {
      this.activeStory = story;
      this.phase = 'story';
    } else {
      this.activeStory = null;
      this.phase = 'playing';
      this.showBanner(`Level ${targetLevel}: ${this.levelConfig.name}`, 3.0);
    }
    this.emitHud();
  }

  public startEndlessMode(showStory = true) {
    if (!this.isEndlessUnlocked()) return;
    this.score = 0;
    this.loadLevel(99, true);
    if (showStory) {
      this.activeStory = ENDLESS_INTRO;
      this.phase = 'story';
    } else {
      this.activeStory = null;
      this.phase = 'playing';
      this.showBanner('Endless Wave 1 · The Eternal Spire', 3.0);
    }
    this.emitHud();
  }

  public confirmStory() {
    if (!this.activeStory) {
      this.phase = 'playing';
      this.emitHud();
      return;
    }
    const kind = this.activeStory.kind;
    this.activeStory = null;
    if (kind === 'endless' && !this.isEndlessMode) {
      this.startEndlessMode(false);
      return;
    }
    this.phase = 'playing';
    this.showBanner(
      this.isEndlessMode
        ? 'Endless Wave 1 · Survive & Ascend'
        : `Level ${this.currentLevelNum}: ${this.levelConfig.name}`,
      3.0
    );
    this.emitHud();
  }

  public selectLevel(levelNumber: number) {
    if (levelNumber > this.maxUnlockedLevel) return;
    this.loadLevel(levelNumber, false);
    this.emitHud();
  }

  public advanceNextLevel() {
    const nextLvl = this.currentLevelNum + 1;
    if (nextLvl <= BASE_LEVELS.length) {
      this.startGame(nextLvl, true);
    } else if (this.isEndlessUnlocked()) {
      this.startEndlessMode(true);
    }
  }

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase !== 'playing' && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public triggerSpellFromUi(id: SpellId) {
    if (this.phase !== 'playing') return;
    if (id === 'tether') {
      this.handleTetherPress();
    } else {
      this.castSpell(id);
    }
  }

  public releaseTetherFromUi() {
    this.handleTetherRelease();
  }

  public respawnAtCheckpoint() {
    if (this.isEndlessMode) {
      this.startEndlessMode(false);
      return;
    }
    const cp = this.checkpoints[this.currentCheckpointIndex] || this.checkpoints[0];
    this.playerPos.set(cp.x, cp.y + 0.3, cp.z);
    this.playerVel.set(0, 0, 0);
    this.playerHp = this.playerMaxHp;
    this.playerMana = this.playerMaxMana;
    this.invulnTimer = 1.2;
    this.starfallDiving = false;
    this.galeGlideTimer = 0;
    this.tetherSwinging = false;
    this.tetherHeld = false;
    this.tetherZipActive = false;

    if (this.boss.active && !this.boss.defeated) {
      this.resetBossFight();
    }

    this.phase = 'playing';
    this.showBanner(`Restored at ${cp.zoneName}`, 2.4);
    this.emitHud();
  }

  private resetBossFight() {
    const cfg = this.levelConfig;
    this.boss.active = false;
    this.boss.hp = cfg.boss.maxHp;
    this.boss.maxHp = cfg.boss.maxHp;
    this.boss.phase = 1;
    this.boss.pos.set(
      cfg.bossArena.bossSpawn.x,
      cfg.bossArena.bossSpawn.y,
      cfg.bossArena.bossSpawn.z
    );
    this.boss.vel.set(0, 0, 0);
    this.boss.state = 'idle';
    this.boss.actionCooldown = 1.5;
    this.boss.summonedPhase2 = false;
    this.boss.dashLineMesh.visible = false;
    this.boss.rig.root.position.copy(this.boss.pos);
    const coreMat = this.boss.rig.coreMesh.material as THREE.MeshStandardMaterial;
    coreMat.color.setHex(cfg.boss.coreColor);
    coreMat.emissive.setHex(cfg.boss.coreColor);
  }

  private showBanner(text: string, duration = 2.5) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private activateCheckpointVisuals(index: number, active = true) {
    const cp = this.checkpoints[index];
    if (!cp) return;
    const cMat = cp.crystal.material as THREE.MeshStandardMaterial;
    const rMat = cp.ring.material as THREE.MeshStandardMaterial;
    if (active) {
      cMat.color.setHex(0x34d399);
      cMat.emissive.setHex(0x10b981);
      cMat.emissiveIntensity = 2.0;
      rMat.color.setHex(0x6ee7b7);
      rMat.emissive.setHex(0x34d399);
      rMat.emissiveIntensity = 1.4;
    } else {
      cMat.color.setHex(0x64748b);
      cMat.emissive.setHex(0x334155);
      cMat.emissiveIntensity = 0.5;
      rMat.color.setHex(0x94a3b8);
      rMat.emissive.setHex(0x475569);
      rMat.emissiveIntensity = 0.4;
    }
  }

  // ==================== ASTRAL TETHER SWINGING ====================
  private handleTetherPress() {
    if (this.phase !== 'playing') return;

    // While swinging: holding retracts, and clicking TWICE releases!
    if (this.tetherSwinging) {
      this.tetherHeld = true;
      if (this.tetherReleaseWindow > 0) {
        this.stopTetherSwing(true);
      } else {
        this.tetherReleaseWindow = 0.5;
        this.showBanner('Click Tether again to release', 0.9);
      }
      this.emitHud();
      return;
    }

    // Not swinging: attach to beacon, any platform, or enemy
    const meta = this.spellMeta.tether;
    if (this.spellCooldowns.tether > 0) return;
    if (this.playerMana < meta.manaCost) {
      this.showBanner('Low Mana', 0.9);
      return;
    }

    const hooked = this.tryAttachAstralTether();
    if (!hooked) {
      this.showBanner('Aim toward a platform, anchor, or enemy to hook', 1.2);
      return;
    }

    this.playerMana -= meta.manaCost;
    this.castRecoilTimer = 0.2;
    this.emitHud();
  }

  private handleTetherRelease() {
    this.tetherHeld = false;
  }

  private stopTetherSwing(boost: boolean) {
    this.tetherSwinging = false;
    this.tetherHeld = false;
    this.tetherReleaseWindow = 0;
    this.tetherBeamMesh.visible = false;
    this.tetherHookMesh.visible = false;
    this.spellCooldowns.tether = this.spellMeta.tether.cooldown;
    if (boost && !this.isGrounded) {
      this.playerVel.y = Math.max(this.playerVel.y + 3.2, 6.8);
    }
    this.sound.playJump();
    this.emitHud();
  }

  private tryAttachAstralTether(): boolean {
    const camDir = _v1.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    const camFwdHoriz = _v2.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    const origin = _v3.set(this.playerPos.x, this.playerPos.y + 1.35, this.playerPos.z);

    // 1. Check Enemies & Boss for combat zip-strike first if directly aimed at
    let bestEnemyScore = 0.72;
    let enemyHit: EnemyRuntime | null = null;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      _v4.set(e.pos.x - origin.x, e.pos.y + 1.0 - origin.y, e.pos.z - origin.z);
      const dist = _v4.length();
      if (dist < 2.2 || dist > 26) continue;
      _v4.divideScalar(dist);
      const dot = camFwdHoriz.x * _v4.x + camFwdHoriz.z * _v4.z;
      if (dot > bestEnemyScore) {
        bestEnemyScore = dot;
        enemyHit = e;
      }
    }

    if (enemyHit) {
      this.sound.playTether();
      this.tetherZipActive = true;
      this.tetherTarget.set(enemyHit.pos.x, enemyHit.pos.y + 0.8, enemyHit.pos.z);
      this.tetherEnemyId = enemyHit.id;
      this.tetherBoss = false;
      this.tetherZipTimer = 0.65;
      this.invulnTimer = Math.max(this.invulnTimer, 0.65);
      this.spellCooldowns.tether = this.spellMeta.tether.cooldown;
      this.isGrounded = false;
      this.standingPlatform = null;
      this.targetFov = 72;
      return true;
    }

    if (this.boss.active && !this.boss.defeated) {
      _v4.set(
        this.boss.pos.x - origin.x,
        this.boss.pos.y + 2.5 - origin.y,
        this.boss.pos.z - origin.z
      );
      const dist = _v4.length();
      if (dist > 3.8 && dist < 28) {
        _v4.divideScalar(dist);
        const dot = camFwdHoriz.x * _v4.x + camFwdHoriz.z * _v4.z;
        if (dot > 0.78) {
          this.sound.playTether();
          this.tetherZipActive = true;
          this.tetherTarget.set(this.boss.pos.x, this.boss.pos.y + 1.8, this.boss.pos.z);
          this.tetherEnemyId = null;
          this.tetherBoss = true;
          this.tetherZipTimer = 0.65;
          this.invulnTimer = Math.max(this.invulnTimer, 0.65);
          this.spellCooldowns.tether = this.spellMeta.tether.cooldown;
          this.isGrounded = false;
          this.standingPlatform = null;
          this.targetFov = 72;
          return true;
        }
      }
    }

    // 2. Check Grapple Anchor Beacons (gives optimal high-arc swing!)
    let bestBeaconDist = 999;
    let bestBeacon: GrappleAnchorRuntime | null = null;
    for (const anc of this.grappleAnchors) {
      _v4.set(anc.x - origin.x, anc.y - origin.y, anc.z - origin.z);
      const dist = _v4.length();
      if (dist < 2.2 || dist > 32) continue;
      _v4.divideScalar(dist);
      const dot = camFwdHoriz.x * _v4.x + camFwdHoriz.z * _v4.z;
      if (dot > 0.45 && dist < bestBeaconDist) {
        bestBeaconDist = dist;
        bestBeacon = anc;
      }
    }

    if (bestBeacon) {
      this.beginSwingAt(bestBeacon.x, bestBeacon.y, bestBeacon.z);
      return true;
    }

    // 3. Raycast from player/camera forward against ANY active platform (box or cylinder)
    _ray.set(origin, camDir);
    let closestHitDist = 38;
    let hitPoint: THREE.Vector3 | null = null;
    const tmpHit = new THREE.Vector3();

    for (const p of this.platforms) {
      if (!p.active) continue;
      const hw = p.def.shape === 'cylinder' && p.def.radius ? p.def.radius : p.def.width / 2;
      const hd = p.def.shape === 'cylinder' && p.def.radius ? p.def.radius : p.def.depth / 2;
      _box.min.set(p.cx - hw, p.cy - p.def.thickness, p.cz - hd);
      _box.max.set(p.cx + hw, p.cy, p.cz + hd);

      const res = _ray.intersectBox(_box, tmpHit);
      if (res) {
        const d = origin.distanceTo(res);
        if (d >= 2.2 && d < closestHitDist) {
          closestHitDist = d;
          if (!hitPoint) hitPoint = new THREE.Vector3();
          hitPoint.copy(res);
        }
      }
    }

    // Fallback: if camera is looking above the horizon over a platform, snap to nearest platform edge in forward cone!
    if (!hitPoint) {
      let bestPlatformScore = 0.35;
      for (const p of this.platforms) {
        if (!p.active || p === this.standingPlatform) continue;
        _v4.set(p.cx - origin.x, p.cy - origin.y, p.cz - origin.z);
        const dist = _v4.length();
        if (dist < 2.5 || dist > 36) continue;
        _v4.divideScalar(dist);
        const dot = camFwdHoriz.x * _v4.x + camFwdHoriz.z * _v4.z;
        if (dot > bestPlatformScore) {
          bestPlatformScore = dot;
          const hw = p.def.shape === 'cylinder' && p.def.radius ? p.def.radius * 0.85 : p.def.width * 0.45;
          const hd = p.def.shape === 'cylinder' && p.def.radius ? p.def.radius * 0.85 : p.def.depth * 0.45;
          if (!hitPoint) hitPoint = new THREE.Vector3();
          hitPoint.set(
            THREE.MathUtils.clamp(origin.x, p.cx - hw, p.cx + hw),
            p.cy,
            THREE.MathUtils.clamp(origin.z, p.cz - hd, p.cz + hd)
          );
        }
      }
    }

    if (hitPoint) {
      this.beginSwingAt(hitPoint.x, hitPoint.y, hitPoint.z);
      return true;
    }

    return false;
  }

  private beginSwingAt(x: number, y: number, z: number) {
    this.sound.playTether();
    this.tetherTarget.set(x, y, z);
    const origin = _v4.set(this.playerPos.x, this.playerPos.y + 1.3, this.playerPos.z);
    this.tetherLength = THREE.MathUtils.clamp(origin.distanceTo(this.tetherTarget), 2.5, 34);
    this.tetherSwinging = true;
    this.tetherHeld = true;
    this.tetherReleaseWindow = 0;
    this.starfallDiving = false;

    if (this.isGrounded) {
      this.isGrounded = false;
      this.standingPlatform = null;
      this.playerVel.y = Math.max(this.playerVel.y, 5.2);
    }

    this.tetherHookMesh.position.copy(this.tetherTarget);
    this.tetherHookMesh.visible = true;
    this.spawnBurst(x, y, z, 0xfde047, 12, 5);
  }

  // ==================== OTHER 5 MAGICAL POWERS ====================
  private castSpell(id: SpellId) {
    if (id === 'tether') {
      this.handleTetherPress();
      return;
    }

    const meta = this.spellMeta[id];
    if (this.spellCooldowns[id] > 0) return;
    if (this.playerMana < meta.manaCost) {
      this.showBanner('Low Mana', 0.9);
      return;
    }

    this.playerMana -= meta.manaCost;
    this.spellCooldowns[id] = meta.cooldown;
    this.castRecoilTimer = 0.22;

    if (id === 'bolt') this.castArcaneBolt();
    else if (id === 'blink') this.castBlinkDash();
    else if (id === 'gale') this.castGaleUpdraft();
    else if (id === 'starfall') this.castStarfallSlam();
    else if (id === 'aegis') this.castAegisShield();

    this.emitHud();
  }

  private castArcaneBolt() {
    this.sound.playBolt();

    const camFwd = _v1.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    let bestDir = _v2.copy(camFwd);
    let bestScore = 0.54;

    const origin = _v3.set(this.playerPos.x, this.playerPos.y + 1.35, this.playerPos.z);

    for (const e of this.enemies) {
      if (!e.alive) continue;
      _v4.set(e.pos.x - origin.x, e.pos.y + e.height * 0.5 - origin.y, e.pos.z - origin.z);
      const dist = _v4.length();
      if (dist > 36 || dist < 0.2) continue;
      _v4.divideScalar(dist);
      const dot = camFwd.x * _v4.x + camFwd.z * _v4.z;
      if (dot > bestScore) {
        bestScore = dot;
        bestDir.copy(_v4);
      }
    }

    if (this.boss.active && !this.boss.defeated) {
      _v4.set(
        this.boss.pos.x - origin.x,
        this.boss.pos.y + 3.0 - origin.y,
        this.boss.pos.z - origin.z
      );
      const dist = _v4.length();
      if (dist < 44 && dist > 0.5) {
        _v4.divideScalar(dist);
        const dot = camFwd.x * _v4.x + camFwd.z * _v4.z;
        if (dot > bestScore) {
          bestScore = dot;
          bestDir.copy(_v4);
        }
      }
    }

    for (const sw of this.crystalSwitches) {
      _v4.set(sw.x - origin.x, sw.y + 1.25 - origin.y, sw.z - origin.z);
      const dist = _v4.length();
      if (dist < 32 && dist > 0.5) {
        _v4.divideScalar(dist);
        const dot = camFwd.x * _v4.x + camFwd.z * _v4.z;
        if (dot > bestScore) {
          bestScore = dot;
          bestDir.copy(_v4);
        }
      }
    }

    this.playerYaw = Math.atan2(bestDir.x, bestDir.z);

    const dmg = Math.round(22 * this.spellDamageMult);
    this.spawnProjectile(
      true,
      false,
      origin.x + bestDir.x * 0.7,
      origin.y,
      origin.z + bestDir.z * 0.7,
      bestDir.x * 33,
      bestDir.y * 33,
      bestDir.z * 33,
      dmg,
      0x38bdf8,
      0.42
    );
    this.spawnBurst(origin.x + bestDir.x * 0.8, origin.y, origin.z + bestDir.z * 0.8, 0x38bdf8, 8, 4);
  }

  private castBlinkDash() {
    this.sound.playBlink();
    this.invulnTimer = Math.max(this.invulnTimer, 0.45);
    this.targetFov = 70;

    const dmg = Math.round(24 * this.spellDamageMult);
    this.spawnShockwave(true, this.playerPos.x, this.playerPos.y + 0.35, this.playerPos.z, 4.2, 18, dmg, 0x818cf8);
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 0x818cf8, 16, 6);

    const moveDir = this.getMoveInputDirection(_v1);
    if (moveDir.lengthSq() < 0.01) {
      moveDir.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    }
    this.playerYaw = Math.atan2(moveDir.x, moveDir.z);

    const dashDist = 7.8;
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      this.playerPos.x += moveDir.x * (dashDist / steps);
      this.playerPos.z += moveDir.z * (dashDist / steps);
      if (s % 2 === 0) {
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, 0x67e8f9, 4, 2.5);
      }
    }

    if (this.playerVel.y < 2.2) this.playerVel.y = 2.2;
    this.playerVel.x = moveDir.x * 9.5;
    this.playerVel.z = moveDir.z * 9.5;

    this.spawnShockwave(true, this.playerPos.x, this.playerPos.y + 0.35, this.playerPos.z, 4.5, 22, dmg, 0x38bdf8);
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 0x38bdf8, 18, 7);
  }

  private castGaleUpdraft() {
    this.sound.playGale();
    this.playerVel.y = 13.8;
    this.isGrounded = false;
    this.standingPlatform = null;
    this.galeGlideTimer = 2.8;
    this.targetFov = 68;

    const dmg = Math.round(20 * this.spellDamageMult);
    this.spawnShockwave(true, this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z, 6.4, 18, dmg, 0x34d399);
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.5, this.playerPos.z, 0x34d399, 24, 9);

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = e.pos.x - this.playerPos.x;
      const dz = e.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 6.5 && Math.abs(e.pos.y - this.playerPos.y) < 3.5) {
        const nx = dist > 0.01 ? dx / dist : 0;
        const nz = dist > 0.01 ? dz / dist : 1;
        e.vel.set(nx * 14, 6.5, nz * 14);
        e.stunTimer = 1.25;
        e.charging = false;
        this.damageEnemy(e, dmg);
      }
    }
  }

  private castStarfallSlam() {
    if (this.tetherSwinging) {
      this.stopTetherSwing(false);
    }
    if (!this.isGrounded) {
      this.starfallDiving = true;
      this.playerVel.x *= 0.25;
      this.playerVel.z *= 0.25;
      this.playerVel.y = -32;
      this.invulnTimer = Math.max(this.invulnTimer, 0.45);
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.8, this.playerPos.z, 0xfbbf24, 14, 5);
    } else {
      this.triggerStarfallImpact(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    }
  }

  private triggerStarfallImpact(x: number, y: number, z: number) {
    this.sound.playStarfall();
    this.camShake = 0.55;
    this.starfallDiving = false;
    const dmg = Math.round(48 * this.spellDamageMult);
    this.spawnShockwave(true, x, y + 0.2, z, 7.8, 22, dmg, 0xfbbf24);
    this.spawnBurst(x, y + 0.6, z, 0xfbbf24, 34, 12);

    if (this.boss.active && !this.boss.defeated) {
      const dist = Math.hypot(this.boss.pos.x - x, this.boss.pos.z - z);
      if (dist < 8.0) {
        this.damageBoss(dmg);
      }
    }
  }

  private castAegisShield() {
    this.sound.playAegis();
    this.aegisTimer = 3.8;
    this.aegisHitCooldown = 0;
    this.targetFov = 69;
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z, 0xfacc15, 22, 7);
    const pulseDmg = Math.round(28 * this.spellDamageMult);
    this.spawnShockwave(true, this.playerPos.x, this.playerPos.y + 0.3, this.playerPos.z, 5.2, 19, pulseDmg, 0xfacc15);
  }

  private spawnProjectile(
    fromPlayer: boolean,
    isMortar: boolean,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    colorHex: number,
    radius = 0.35,
    targetGroundY = 0
  ) {
    const p = this.projectiles.find((pr) => !pr.active);
    if (!p) return;
    p.active = true;
    p.fromPlayer = fromPlayer;
    p.isMortar = isMortar;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.life = fromPlayer ? 1.85 : isMortar ? 3.5 : 3.2;
    p.damage = damage;
    p.radius = radius;
    p.targetGroundY = targetGroundY;

    const mat = p.mesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(colorHex);
    mat.emissive.setHex(colorHex);
    p.mesh.scale.setScalar(radius / 0.24);
    p.mesh.position.copy(p.pos);
    p.mesh.visible = true;
  }

  private spawnShockwave(
    fromPlayer: boolean,
    x: number,
    y: number,
    z: number,
    maxRadius: number,
    speed: number,
    damage: number,
    colorHex: number
  ) {
    const sw = this.shockwaves.find((s) => !s.active);
    if (!sw) return;
    sw.active = true;
    sw.fromPlayer = fromPlayer;
    sw.origin.set(x, y, z);
    sw.radius = 0.6;
    sw.maxRadius = maxRadius;
    sw.speed = speed;
    sw.damage = damage;
    sw.hitPlayer = false;
    sw.hitIds.clear();

    const mat = sw.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.9;
    sw.mesh.position.set(x, y, z);
    sw.mesh.scale.setScalar(0.6);
    sw.mesh.visible = true;
  }

  private spawnSkyStrike(x: number, y: number, z: number) {
    const st = this.skyStrikes.find((s) => !s.active);
    if (!st) return;
    st.active = true;
    st.x = x;
    st.y = y;
    st.z = z;
    st.timer = 0;
    st.duration = 1.05;
    st.erupted = false;
    st.hitPlayer = false;
    st.ringMesh.position.set(x, y + 0.08, z);
    st.ringMesh.scale.setScalar(1);
    st.ringMesh.visible = true;
    st.beamMesh.position.set(x, y + 13, z);
    st.beamMesh.visible = false;
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed: number
  ) {
    let spawned = 0;
    for (const pt of this.particles) {
      if (pt.active) continue;
      pt.active = true;
      pt.pos.set(x, y, z);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI - Math.PI * 0.3;
      const spd = speed * (0.4 + Math.random() * 0.8);
      pt.vel.set(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.sin(phi) * spd + 1.5,
        Math.sin(theta) * Math.cos(phi) * spd
      );
      pt.maxLife = 0.35 + Math.random() * 0.35;
      pt.life = pt.maxLife;
      pt.startScale = 0.45 + Math.random() * 0.55;
      pt.gravity = 5.5;

      const mat = pt.mesh.material as THREE.SpriteMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = 1;
      pt.mesh.position.copy(pt.pos);
      pt.mesh.scale.setScalar(pt.startScale);
      pt.mesh.visible = true;

      spawned++;
      if (spawned >= count) break;
    }
  }

  // ==================== UPDATE LOOP ====================
  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private update(dt: number) {
    const time = this.clock.elapsedTime;

    if (this.phase === 'title' || this.phase === 'story') {
      const angle = time * 0.16;
      this.camera.position.set(
        Math.sin(angle) * 20,
        11.5 + Math.sin(time * 0.4) * 1.2,
        -12 + Math.cos(angle) * 22
      );
      this.camera.lookAt(0, 3.5, -24);
      this.updateAmbientAnimations(dt, time);
      return;
    }

    if (this.phase !== 'playing') {
      this.updateAmbientAnimations(dt, time);
      return;
    }

    this.elapsedSeconds += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    const manaRegen = 14.0 + (this.heroLevel - 1) * 1.6;
    this.playerMana = Math.min(this.playerMaxMana, this.playerMana + manaRegen * dt);
    (Object.keys(this.spellCooldowns) as SpellId[]).forEach((k) => {
      if (this.spellCooldowns[k] > 0) {
        this.spellCooldowns[k] = Math.max(0, this.spellCooldowns[k] - dt);
      }
    });
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.castRecoilTimer > 0) this.castRecoilTimer -= dt;
    if (this.galeGlideTimer > 0) this.galeGlideTimer -= dt;
    if (this.aegisTimer > 0) this.aegisTimer -= dt;
    if (this.aegisHitCooldown > 0) this.aegisHitCooldown -= dt;
    if (this.tetherReleaseWindow > 0) this.tetherReleaseWindow = Math.max(0, this.tetherReleaseWindow - dt);

    if (this.keys.has('ArrowLeft')) this.camYaw += 2.2 * dt;
    if (this.keys.has('ArrowRight')) this.camYaw -= 2.2 * dt;
    if (this.keys.has('ArrowUp')) {
      this.camPitch = THREE.MathUtils.clamp(this.camPitch - 1.4 * dt, 0.08, 1.12);
    }
    if (this.keys.has('ArrowDown')) {
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + 1.4 * dt, 0.08, 1.12);
    }

    this.updatePlatformsAndSwitches(dt, time);
    this.updatePlayer(dt, time);
    this.updateCollectiblesAndCheckpoints(dt, time);
    this.updateEnemies(dt, time);
    this.updateBoss(dt, time);
    this.updateEndlessProgression(dt);
    this.updateProjectiles(dt);
    this.updateShockwaves(dt);
    this.updateSkyStrikes(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateEndlessProgression(dt: number) {
    if (!this.isEndlessMode) return;

    // Periodic Astral Rift Sky-Beams starting Wave 2+
    if (this.endlessWave >= 2) {
      this.endlessRiftBeamTimer -= dt;
      if (this.endlessRiftBeamTimer <= 0) {
        this.endlessRiftBeamTimer = Math.max(2.6, 7.2 - this.endlessWave * 0.42);
        const strikeCount = this.endlessWave >= 5 ? 2 : 1;
        for (let i = 0; i < strikeCount; i++) {
          this.spawnSkyStrike(
            THREE.MathUtils.clamp(this.playerPos.x + (Math.random() - 0.5) * 6, -22, 22),
            0,
            THREE.MathUtils.clamp(this.playerPos.z + (Math.random() - 0.5) * 6, -22, 22)
          );
        }
      }
    }

    const aliveEnemies = this.enemies.some((e) => e.alive);
    const bossAlive = this.boss.active && !this.boss.defeated;
    if (!aliveEnemies && !bossAlive) {
      if (this.endlessWaveCooldown <= 0) {
        this.endlessWaveCooldown = 2.4;
        this.score += 350 * this.endlessWave;
        this.grantHeroXp(65 + this.endlessWave * 15);
        this.showBanner(`Wave ${this.endlessWave} Cleared!`, 2.0);
      } else {
        this.endlessWaveCooldown -= dt;
        if (this.endlessWaveCooldown <= 0) {
          this.spawnEndlessWave(this.endlessWave + 1);
        }
      }
    }
  }

  private updateAmbientAnimations(dt: number, time: number) {
    for (const col of this.collectibles) {
      if (!col.collected) {
        col.mesh.rotation.y += dt * 1.8;
        col.mesh.position.y = col.y + Math.sin(time * 2.5 + col.x) * 0.16;
      }
    }
    for (const cp of this.checkpoints) {
      cp.crystal.rotation.y += dt * 1.4;
      cp.ring.rotation.z += dt * 0.9;
    }
    for (const anc of this.grappleAnchors) {
      anc.ring.rotation.y += dt * 1.6;
      anc.core.rotation.y -= dt * 2.5;
    }
  }

  private updatePlatformsAndSwitches(dt: number, time: number) {
    for (const anc of this.grappleAnchors) {
      anc.ring.rotation.y += dt * 1.8;
      anc.core.rotation.y -= dt * 2.8;
    }

    for (const sw of this.crystalSwitches) {
      sw.gem.rotation.y += dt * 2.0;
      if (sw.activeTimer > 0) {
        sw.activeTimer -= dt;
        sw.gem.rotation.y += dt * 5.0;
        const mat = sw.gem.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0x22d3ee);
        mat.emissiveIntensity = 2.6;
        if (sw.activeTimer <= 0) {
          mat.emissive.setHex(0x0284c7);
          mat.emissiveIntensity = 1.4;
        }
      }
    }

    for (const p of this.platforms) {
      p.prevX = p.cx;
      p.prevY = p.cy;
      p.prevZ = p.cz;

      if (p.def.bridgeGroup !== undefined) {
        const sw = this.crystalSwitches.find((s) => s.bridgeGroup === p.def.bridgeGroup);
        const shouldActive = Boolean(sw && sw.activeTimer > 0);
        p.active = shouldActive;
        p.mesh.visible = shouldActive;
      }

      if (p.def.crumbling) {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          const jitter = Math.sin(time * 55) * 0.09;
          p.mesh.position.x = p.cx + jitter;
          if (p.trimMesh) p.trimMesh.position.x = p.cx + jitter;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'broken';
            p.crumbleTimer = 2.4;
            p.active = false;
            p.mesh.visible = false;
            if (p.trimMesh) p.trimMesh.visible = false;
            this.spawnBurst(p.cx, p.cy, p.cz, 0xfb923c, 16, 6);
          }
        } else if (p.crumbleState === 'broken') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'solid';
            p.active = true;
            p.mesh.visible = true;
            p.mesh.position.x = p.cx;
            if (p.trimMesh) {
              p.trimMesh.visible = true;
              p.trimMesh.position.x = p.cx;
            }
            this.spawnBurst(p.cx, p.cy, p.cz, 0xfde047, 8, 3);
          }
        }
      }

      if (p.def.moving) {
        const m = p.def.moving;
        const offset = Math.sin(time * m.speed + m.phase) * m.amplitude;
        p.cx = p.def.x + (m.axis === 'x' ? offset : 0);
        p.cy = p.def.y + (m.axis === 'y' ? offset : 0);
        p.cz = p.def.z + (m.axis === 'z' ? offset : 0);
        p.mesh.position.set(p.cx, p.cy - p.def.thickness / 2, p.cz);
        if (p.trimMesh) {
          p.trimMesh.position.set(p.cx, p.cy - 0.12, p.cz);
        }
      }
    }
  }

  private getMoveInputDirection(out: THREE.Vector3): THREE.Vector3 {
    let fwd = 0;
    let right = 0;
    if (this.keys.has('KeyW')) fwd += 1;
    if (this.keys.has('KeyS')) fwd -= 1;
    if (this.keys.has('KeyD')) right += 1;
    if (this.keys.has('KeyA')) right -= 1;

    if (fwd === 0 && right === 0) return out.set(0, 0, 0);

    const sin = Math.sin(this.camYaw);
    const cos = Math.cos(this.camYaw);
    out.set(-sin * fwd + cos * right, 0, -cos * fwd - sin * right).normalize();
    return out;
  }

  private updateTetherBeamVisual() {
    const startP = _v2.set(this.playerPos.x, this.playerPos.y + 1.25, this.playerPos.z);
    this.tetherBeamMesh.visible = true;
    this.tetherBeamMesh.position.copy(startP).lerp(this.tetherTarget, 0.5);
    const beamLen = startP.distanceTo(this.tetherTarget);
    this.tetherBeamMesh.scale.set(1, Math.max(0.1, beamLen), 1);
    this.tetherBeamMesh.quaternion.setFromUnitVectors(
      _v3.set(0, 1, 0),
      _v4.copy(this.tetherTarget).sub(startP).normalize()
    );
  }

  private updatePlayer(dt: number, time: number) {
    // 1. Combat Zip-Strike Tether (Enemy / Boss)
    if (this.tetherZipActive) {
      this.tetherZipTimer -= dt;
      _v1.set(
        this.tetherTarget.x - this.playerPos.x,
        this.tetherTarget.y - this.playerPos.y,
        this.tetherTarget.z - this.playerPos.z
      );
      const dist = _v1.length();
      this.updateTetherBeamVisual();

      if (dist < 1.9 || this.tetherZipTimer <= 0) {
        this.tetherZipActive = false;
        this.tetherBeamMesh.visible = false;
        this.playerVel.set(0, 8.2, 0);

        const zipDmg = Math.round(38 * this.spellDamageMult);
        if (this.tetherEnemyId !== null) {
          const e = this.enemies.find((en) => en.id === this.tetherEnemyId && en.alive);
          if (e) {
            this.damageEnemy(e, zipDmg);
            e.stunTimer = 1.0;
          }
          this.spawnShockwave(true, this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 4.5, 18, 18, 0x67e8f9);
        } else if (this.tetherBoss && this.boss.active && !this.boss.defeated) {
          this.damageBoss(zipDmg);
          this.spawnShockwave(true, this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 5.2, 20, 20, 0x67e8f9);
        }
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 0x67e8f9, 14, 6);
      } else {
        _v1.divideScalar(dist);
        this.playerYaw = Math.atan2(_v1.x, _v1.z);
        this.playerPos.addScaledVector(_v1, 33 * dt);
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        return;
      }
    }

    // Carry player with moving platform when grounded
    if (this.isGrounded && this.standingPlatform) {
      this.playerPos.x += this.standingPlatform.cx - this.standingPlatform.prevX;
      this.playerPos.y += this.standingPlatform.cy - this.standingPlatform.prevY;
      this.playerPos.z += this.standingPlatform.cz - this.standingPlatform.prevZ;
    }

    const moveDir = this.getMoveInputDirection(_v1);
    const speedMult = this.aegisTimer > 0 ? 1.38 : 1.0;

    if (this.tetherSwinging) {
      // Pendulum Swinging Physics!
      if (this.tetherHeld) {
        this.tetherLength = Math.max(2.2, this.tetherLength - 13.5 * dt);
      }
      // Tangential swing thrust from WASD
      this.playerVel.x += moveDir.x * 21 * speedMult * dt;
      this.playerVel.z += moveDir.z * 21 * speedMult * dt;
      // Air drag keeps swing smooth & controllable
      this.playerVel.x *= Math.pow(0.88, dt);
      this.playerVel.z *= Math.pow(0.88, dt);
      this.playerVel.y -= 26.0 * dt;

      if (moveDir.lengthSq() > 0.01) {
        this.playerYaw = Math.atan2(moveDir.x, moveDir.z);
      } else if (Math.hypot(this.playerVel.x, this.playerVel.z) > 1.0) {
        this.playerYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
      }
    } else {
      const runSpeed = 9.6 * speedMult;
      const accel = this.isGrounded ? 18 : 10.5;
      const targetVx = moveDir.x * runSpeed;
      const targetVz = moveDir.z * runSpeed;
      if (!this.starfallDiving) {
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accel, dt);
      }

      if (moveDir.lengthSq() > 0.01) {
        const targetYaw = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, 14 * dt);
      }

      if (this.isGrounded) this.coyoteTimer = 0.14;
      else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer -= dt;
        if (this.coyoteTimer > 0) {
          this.playerVel.y = 12.2;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.standingPlatform = null;
          this.sound.playJump();
          this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.1, this.playerPos.z, 0x93c5fd, 7, 3.2);
        }
      }

      const holdingGlide =
        !this.isGrounded &&
        this.galeGlideTimer > 0 &&
        this.keys.has('Space') &&
        this.playerVel.y < 0;
      const gravity = holdingGlide ? 7.2 : 28.0;
      this.playerVel.y -= gravity * dt;
      if (holdingGlide && this.playerVel.y < -3.0) {
        this.playerVel.y = -3.0;
      }
    }

    const prevY = this.playerPos.y;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.y += this.playerVel.y * dt;
    this.playerPos.z += this.playerVel.z * dt;

    // Enforce Pendulum Rope Constraint AFTER integrating position
    if (this.tetherSwinging) {
      const handY = this.playerPos.y + 1.25;
      _v2.set(
        this.playerPos.x - this.tetherTarget.x,
        handY - this.tetherTarget.y,
        this.playerPos.z - this.tetherTarget.z
      );
      const dist = _v2.length();
      if (dist > this.tetherLength && dist > 0.001) {
        _v2.divideScalar(dist); // unit vector from anchor -> player
        this.playerPos.x = this.tetherTarget.x + _v2.x * this.tetherLength;
        this.playerPos.y = this.tetherTarget.y + _v2.y * this.tetherLength - 1.25;
        this.playerPos.z = this.tetherTarget.z + _v2.z * this.tetherLength;

        const radialVel = this.playerVel.dot(_v2);
        if (radialVel > 0) {
          this.playerVel.addScaledVector(_v2, -radialVel);
        }
      }

      this.updateTetherBeamVisual();
      this.tetherHookMesh.position.copy(this.tetherTarget);
      this.tetherHookMesh.rotation.y += dt * 4;
      this.tetherHookMesh.visible = true;
    } else if (!this.tetherZipActive) {
      this.tetherBeamMesh.visible = false;
      this.tetherHookMesh.visible = false;
    }

    // Platform Collision
    const playerRadius = 0.42;
    let landedPlatform: PlatformRuntime | null = null;
    let highestGroundY = -999;

    for (const p of this.platforms) {
      if (!p.active) continue;

      let insideFootprint = false;
      if (p.def.shape === 'cylinder' && p.def.radius) {
        const dist = Math.hypot(this.playerPos.x - p.cx, this.playerPos.z - p.cz);
        insideFootprint = dist <= p.def.radius + playerRadius * 0.5;
      } else {
        const hw = p.def.width / 2 + playerRadius * 0.45;
        const hd = p.def.depth / 2 + playerRadius * 0.45;
        insideFootprint =
          Math.abs(this.playerPos.x - p.cx) <= hw &&
          Math.abs(this.playerPos.z - p.cz) <= hd;
      }

      if (insideFootprint) {
        const topY = p.cy;
        if (
          this.playerVel.y <= 0.5 &&
          prevY >= topY - 0.55 &&
          this.playerPos.y <= topY + 0.08
        ) {
          if (topY > highestGroundY) {
            highestGroundY = topY;
            landedPlatform = p;
          }
        }
      }
    }

    if (landedPlatform) {
      const wasAirborne = !this.isGrounded;
      this.playerPos.y = highestGroundY;
      this.playerVel.y = 0;
      this.isGrounded = true;
      this.standingPlatform = landedPlatform;
      this.currentZoneName = landedPlatform.def.zoneName;

      if (landedPlatform.def.crumbling && landedPlatform.crumbleState === 'solid') {
        landedPlatform.crumbleState = 'shaking';
        landedPlatform.crumbleTimer = 1.15;
      }

      if (this.starfallDiving) {
        this.triggerStarfallImpact(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      } else if (wasAirborne) {
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.08, this.playerPos.z, 0xcbd5e1, 5, 2.2);
      }
    } else {
      this.isGrounded = false;
      this.standingPlatform = null;
    }

    // Aegis Chrono-Shield Visuals & Contact Damage
    if (this.aegisTimer > 0) {
      this.aegisDomeMesh.visible = true;
      this.aegisDomeMesh.rotation.y += dt * 3.0;
      this.aegisDomeMesh.rotation.x += dt * 1.4;
      if (this.aegisHitCooldown <= 0) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d = Math.hypot(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z);
          if (d < 2.2 && Math.abs(e.pos.y - this.playerPos.y) < 2.5) {
            this.aegisHitCooldown = 0.55;
            this.damageEnemy(e, Math.round(28 * this.spellDamageMult));
            e.stunTimer = 0.8;
          }
        }
      }
    } else {
      this.aegisDomeMesh.visible = false;
    }

    // Arena Boundary during Story Boss Fight
    const arena = this.levelConfig.bossArena;
    if (!this.isEndlessMode && this.boss.active && !this.boss.defeated) {
      const dx = this.playerPos.x - arena.x;
      const dz = this.playerPos.z - arena.z;
      const dist = Math.hypot(dx, dz);
      const maxR = arena.radius - 0.9;
      if (dist > maxR) {
        this.playerPos.x = arena.x + (dx / dist) * maxR;
        this.playerPos.z = arena.z + (dz / dist) * maxR;
      }
    }

    if (!this.isEndlessMode && !this.boss.active && !this.boss.defeated && this.playerPos.z < arena.triggerZ) {
      this.boss.active = true;
      this.sound.playBossPhase();
      this.showBanner(`${this.levelConfig.boss.name} Awakens!`, 3.2);
    }

    // Abyss Fall
    if (this.playerPos.y < -20) {
      this.tetherSwinging = false;
      this.tetherHeld = false;
      this.tetherBeamMesh.visible = false;
      this.tetherHookMesh.visible = false;
      this.sound.playPlayerHurt();
      this.playerHp = Math.max(0, this.playerHp - 25);
      if (this.playerHp <= 0) {
        this.handleDefeat();
        return;
      } else {
        const cp = this.checkpoints[this.currentCheckpointIndex] || this.checkpoints[0];
        this.playerPos.set(cp.x, cp.y + 0.4, cp.z);
        this.playerVel.set(0, 0, 0);
        this.invulnTimer = 1.2;
        this.starfallDiving = false;
        this.showBanner('Returned to Rune Checkpoint', 2.0);
      }
    }

    // Player Rig Animation
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.isGrounded && horizSpeed > 0.6) {
      this.walkAnimTime += dt * horizSpeed * 1.15;
      const swing = Math.sin(this.walkAnimTime) * 0.55;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.65;
      this.playerRig.rightArm.rotation.x = this.castRecoilTimer > 0 ? -1.1 : swing * 0.45;
      this.playerRig.bodyGroup.position.y = Math.abs(Math.cos(this.walkAnimTime)) * 0.06;
    } else if (!this.isGrounded) {
      this.playerRig.leftLeg.rotation.x = 0.35;
      this.playerRig.rightLeg.rotation.x = -0.25;
      this.playerRig.leftArm.rotation.x = this.tetherSwinging ? -2.2 : -0.5;
      this.playerRig.rightArm.rotation.x =
        this.tetherSwinging ? -2.2 : this.castRecoilTimer > 0 ? -1.1 : -0.35;
      this.playerRig.bodyGroup.position.y = 0;
    } else {
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 10, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 10, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, 0, 10, dt);
      this.playerRig.rightArm.rotation.x =
        this.castRecoilTimer > 0
          ? -1.1
          : THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, 0, 10, dt);
      this.playerRig.bodyGroup.position.y = Math.sin(time * 2.4) * 0.025;
    }

    this.playerRig.capeMesh.rotation.x = 0.16 + Math.min(0.55, horizSpeed * 0.045);
    this.playerRig.runeHalo.rotation.z += dt * (this.castRecoilTimer > 0 ? 7.0 : 1.4);
    this.playerRig.staffCrystal.rotation.y += dt * 3.0;

    this.playerRig.bodyGroup.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    let shadowGroundY = -999;
    for (const p of this.platforms) {
      if (!p.active) continue;
      let over = false;
      if (p.def.shape === 'cylinder' && p.def.radius) {
        over = Math.hypot(this.playerPos.x - p.cx, this.playerPos.z - p.cz) <= p.def.radius;
      } else {
        over =
          Math.abs(this.playerPos.x - p.cx) <= p.def.width / 2 &&
          Math.abs(this.playerPos.z - p.cz) <= p.def.depth / 2;
      }
      if (over && p.cy <= this.playerPos.y + 0.1 && p.cy > shadowGroundY) {
        shadowGroundY = p.cy;
      }
    }
    if (shadowGroundY > -900) {
      this.playerShadow.visible = true;
      this.playerShadow.position.set(this.playerPos.x, shadowGroundY + 0.03, this.playerPos.z);
      const heightDiff = Math.max(0, this.playerPos.y - shadowGroundY);
      this.playerShadow.scale.setScalar(Math.max(0.45, 1.0 - heightDiff * 0.07));
      (this.playerShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0.2,
        0.78 - heightDiff * 0.06
      );
    } else {
      this.playerShadow.visible = false;
    }

    this.keyLight.position.set(
      this.playerPos.x + 26,
      this.playerPos.y + 42,
      this.playerPos.z + 20
    );
    this.keyLight.target.position.copy(this.playerPos);
  }

  private handleDefeat() {
    if (this.isEndlessMode) {
      if (this.endlessWave > this.bestEndlessWave) this.bestEndlessWave = this.endlessWave;
      if (this.score > this.bestEndlessScore) this.bestEndlessScore = this.score;
      this.saveProgress();
    }
    this.setPhase('defeat');
  }

  private updateCollectiblesAndCheckpoints(dt: number, time: number) {
    for (const cp of this.checkpoints) {
      cp.crystal.rotation.y += dt * 1.6;
      cp.ring.rotation.z += dt * 1.1;
      if (!cp.activated) {
        const d = Math.hypot(this.playerPos.x - cp.x, this.playerPos.z - cp.z);
        if (d < 2.6 && Math.abs(this.playerPos.y - cp.y) < 2.5) {
          cp.activated = true;
          this.currentCheckpointIndex = cp.index;
          this.activateCheckpointVisuals(cp.index, true);
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 28);
          this.playerMana = this.playerMaxMana;
          this.sound.playCheckpoint();
          this.spawnBurst(cp.x, cp.y + 2.5, cp.z, 0x34d399, 20, 6);
          this.showBanner(`Checkpoint: ${cp.zoneName}`, 2.4);
        }
      }
    }

    for (const col of this.collectibles) {
      if (col.collected) continue;
      col.mesh.rotation.y += dt * 2.2;
      col.mesh.position.y = col.y + Math.sin(time * 2.8 + col.x) * 0.18;

      const dist = _v1
        .set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z)
        .distanceTo(col.mesh.position);
      if (dist < 1.65) {
        col.collected = true;
        col.mesh.visible = false;
        this.sound.playPickup();

        if (col.type === 'shard') {
          this.shardsCollected += 1;
          this.score += 100;
          this.playerMana = Math.min(this.playerMaxMana, this.playerMana + 28);
          this.grantHeroXp(20);
          this.spawnBurst(col.x, col.y, col.z, 0x67e8f9, 12, 5);
        } else {
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 45);
          this.score += 150;
          this.grantHeroXp(15);
          this.spawnBurst(col.x, col.y, col.z, 0x4ade80, 14, 5);
          this.showBanner('+45 Vitality Restored', 1.4);
        }
      }
    }
  }

  private updateEnemies(dt: number, time: number) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.animTime += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.pos.x += e.vel.x * dt;
        e.pos.z += e.vel.z * dt;
        e.vel.x *= 0.9;
        e.vel.z *= 0.9;
        e.mesh.position.copy(e.pos);
        continue;
      }

      const dx = this.playerPos.x - e.pos.x;
      const dy = this.playerPos.y - e.pos.y;
      const dz = this.playerPos.z - e.pos.z;
      const distHoriz = Math.hypot(dx, dz);
      const distFull = Math.hypot(dx, dy, dz);

      if (e.type === 'wisp') {
        const body = e.mesh.getObjectByName('wispBody');
        if (body) {
          body.position.y = 1.35 + Math.sin(e.animTime * 2.8) * 0.22;
          const r1 = body.getObjectByName('ring1');
          const r2 = body.getObjectByName('ring2');
          if (r1) r1.rotation.y += dt * 2.4;
          if (r2) r2.rotation.z += dt * 3.1;
        }
        if (distFull < 26) {
          e.mesh.rotation.y = Math.atan2(dx, dz);
          e.attackTimer -= dt * e.speedMult;
          if (e.attackTimer <= 0) {
            e.attackTimer = Math.max(1.3, 2.3 - (this.currentLevelNum - 1) * 0.2);
            const aim = _v1.set(dx, dy + 0.8 - 1.35, dz).normalize();
            const spd = 14 * e.speedMult;
            this.spawnProjectile(
              false,
              false,
              e.pos.x,
              e.pos.y + 1.35,
              e.pos.z,
              aim.x * spd,
              aim.y * spd,
              aim.z * spd,
              14,
              0xf97316,
              0.38
            );
          }
        }
      } else if (e.type === 'sentinel') {
        const core = e.mesh.getObjectByName('core') as THREE.Mesh | undefined;
        if (e.charging) {
          e.telegraphTimer -= dt;
          if (e.telegraphTimer > 0) {
            if (core) {
              (core.material as THREE.MeshStandardMaterial).emissiveIntensity =
                2.0 + Math.sin(time * 24) * 1.5;
            }
            e.mesh.rotation.y = Math.atan2(dx, dz);
          } else {
            e.pos.x += e.chargeDir.x * 11.8 * e.speedMult * dt;
            e.pos.z += e.chargeDir.z * 11.8 * e.speedMult * dt;
            const fromHome = Math.hypot(e.pos.x - e.homePos.x, e.pos.z - e.homePos.z);
            if (fromHome > e.patrolRadius + 1.5 || e.telegraphTimer < -0.65) {
              e.charging = false;
              e.attackTimer = 1.9;
            }
          }
        } else if (distFull < 16) {
          e.mesh.rotation.y = Math.atan2(dx, dz);
          if (distHoriz > 2.2) {
            const nx = dx / distHoriz;
            const nz = dz / distHoriz;
            const nextX = e.pos.x + nx * 3.3 * e.speedMult * dt;
            const nextZ = e.pos.z + nz * 3.3 * e.speedMult * dt;
            if (
              this.isEndlessMode ||
              Math.hypot(nextX - e.homePos.x, nextZ - e.homePos.z) <= e.patrolRadius + 0.8
            ) {
              e.pos.x = nextX;
              e.pos.z = nextZ;
            }
          }
          e.attackTimer -= dt * e.speedMult;
          if (e.attackTimer <= 0 && distHoriz < 8.5) {
            e.charging = true;
            e.telegraphTimer = 0.52;
            e.chargeDir.set(dx, 0, dz).normalize();
          }
        } else {
          const px = e.homePos.x + Math.cos(e.animTime * 0.7) * (e.patrolRadius * 0.6);
          const pz = e.homePos.z + Math.sin(e.animTime * 0.7) * (e.patrolRadius * 0.6);
          e.mesh.rotation.y = Math.atan2(px - e.pos.x, pz - e.pos.z);
          e.pos.x = THREE.MathUtils.damp(e.pos.x, px, 2.5, dt);
          e.pos.z = THREE.MathUtils.damp(e.pos.z, pz, 2.5, dt);
        }

        if (distHoriz < 1.35 && Math.abs(dy) < 2.2) {
          this.damagePlayer(18, dx, dz);
        }
      } else if (e.type === 'drone') {
        const body = e.mesh.getObjectByName('droneBody');
        if (body) {
          body.position.y = 1.45 + Math.sin(e.animTime * 2.2) * 0.2;
          const ring = body.getObjectByName('shieldRing');
          if (ring) ring.rotation.z += dt * 2.5;
        }
        e.pos.x = e.homePos.x + Math.cos(e.animTime * 1.1) * e.patrolRadius;
        e.pos.z = e.homePos.z + Math.sin(e.animTime * 1.1) * e.patrolRadius;

        if (distFull < 18) {
          e.attackTimer -= dt * e.speedMult;
          if (e.attackTimer <= 0) {
            e.attackTimer = 2.6;
            this.spawnShockwave(false, e.pos.x, e.pos.y + 0.3, e.pos.z, 6.2, 7.8 * e.speedMult, 16, 0xc084fc);
          }
        }
      } else if (e.type === 'stalker') {
        e.mesh.rotation.y = Math.atan2(dx, dz);
        if (distFull < 18) {
          if (e.charging) {
            e.telegraphTimer -= dt;
            e.pos.x += e.chargeDir.x * 13.5 * e.speedMult * dt;
            e.pos.z += e.chargeDir.z * 13.5 * e.speedMult * dt;
            if (
              (!this.isEndlessMode &&
                Math.hypot(e.pos.x - e.homePos.x, e.pos.z - e.homePos.z) > e.patrolRadius + 1.4) ||
              e.telegraphTimer <= 0
            ) {
              e.charging = false;
              e.attackTimer = 1.6;
            }
          } else {
            const nx = distHoriz > 0.1 ? dx / distHoriz : 0;
            const nz = distHoriz > 0.1 ? dz / distHoriz : 1;
            const nextX = e.pos.x + nx * 4.5 * e.speedMult * dt;
            const nextZ = e.pos.z + nz * 4.5 * e.speedMult * dt;
            if (
              this.isEndlessMode ||
              Math.hypot(nextX - e.homePos.x, nextZ - e.homePos.z) <= e.patrolRadius + 0.9
            ) {
              e.pos.x = nextX;
              e.pos.z = nextZ;
            }
            e.attackTimer -= dt * e.speedMult;
            if (e.attackTimer <= 0 && distHoriz < 8.5) {
              this.spawnBurst(e.pos.x, e.pos.y + 1.0, e.pos.z, 0xdb2777, 10, 4);
              e.charging = true;
              e.telegraphTimer = 0.42;
              e.chargeDir.set(dx, 0, dz).normalize();
            }
          }
        }
        if (distHoriz < 1.3 && Math.abs(dy) < 2.2) {
          this.damagePlayer(17, dx, dz);
        }
      } else if (e.type === 'obelisk') {
        const turret = e.mesh.getObjectByName('obeliskTurret');
        if (turret) turret.rotation.y += dt * 1.9;
        if (distFull < 28) {
          e.attackTimer -= dt * e.speedMult;
          if (e.attackTimer <= 0) {
            e.attackTimer = 2.8;
            const flightTime = 1.15;
            const vx = dx / flightTime;
            const vz = dz / flightTime;
            const vy = (dy + 0.5 * 14 * flightTime * flightTime) / flightTime - 1.5;
            this.spawnProjectile(
              false,
              true,
              e.pos.x,
              e.pos.y + 1.9,
              e.pos.z,
              vx,
              vy,
              vz,
              15,
              0x7dd3fc,
              0.44,
              this.playerPos.y
            );
          }
        }
      }

      e.mesh.position.copy(e.pos);
    }
  }

  private updateBoss(dt: number, time: number) {
    if (this.boss.defeated) return;
    const b = this.boss;
    const cfg = this.levelConfig.boss;
    const arena = this.levelConfig.bossArena;
    const diffMult = this.isEndlessMode ? this.endlessDifficulty : 1.0;

    b.rig.orbitMonoliths.rotation.z += dt * (b.phase === 3 ? 2.8 : 0.95);
    b.rig.coreMesh.rotation.y += dt * 2.1;

    if (!b.active) return;

    const hpRatio = b.hp / b.maxHp;
    if (b.phase === 1 && hpRatio <= 0.65) {
      b.phase = 2;
      this.sound.playBossPhase();
      this.showBanner(`Phase II: ${cfg.name} Calls Reinforcements!`, 3.0);
      if (!b.summonedPhase2) {
        b.summonedPhase2 = true;
        cfg.phase2Summons.forEach((sType, idx) => {
          const offset = (idx - (cfg.phase2Summons.length - 1) / 2) * 10;
          this.spawnEnemy(sType, arena.x + offset, arena.y, arena.z - 6, 3.0, diffMult);
        });
      }
    } else if (b.phase === 2 && hpRatio <= 0.32) {
      b.phase = 3;
      this.sound.playBossPhase();
      this.showBanner(`Phase III: Zenith Fury Unleashed!`, 3.0);
      const coreMat = b.rig.coreMesh.material as THREE.MeshStandardMaterial;
      coreMat.color.setHex(0xfb7185);
      coreMat.emissive.setHex(0xe11d48);
    }

    const dx = this.playerPos.x - b.pos.x;
    const dz = this.playerPos.z - b.pos.z;
    const dist = Math.hypot(dx, dz);
    const targetYaw = Math.atan2(dx, dz);

    b.rig.leftGauntlet.position.y = 3.5 + Math.sin(time * 2.4) * 0.28;
    b.rig.rightGauntlet.position.y = 3.5 + Math.cos(time * 2.4) * 0.28;

    const spdMult = cfg.speedMult * (1 + (diffMult - 1) * 0.25);
    const cdMult = Math.max(0.45, cfg.cooldownMult / (1 + (diffMult - 1) * 0.2));

    if (b.state === 'idle' || b.state === 'chase') {
      b.yaw = targetYaw;
      if (dist > 6.5) {
        const spd = (b.phase === 3 ? 4.4 : 3.2) * spdMult;
        b.pos.x += (dx / dist) * spd * dt;
        b.pos.z += (dz / dist) * spd * dt;
      }

      b.actionCooldown -= dt;
      if (b.actionCooldown <= 0) {
        const roll = Math.random();
        if (b.phase >= 2 && roll < 0.34) {
          b.state = 'dash_windup';
          b.stateTimer = Math.max(0.55, 0.85 * cdMult);
          b.dashDir.set(dx, 0, dz).normalize();
          b.dashLineMesh.position.set(
            b.pos.x + b.dashDir.x * 13,
            arena.y + 0.09,
            b.pos.z + b.dashDir.z * 13
          );
          b.dashLineMesh.rotation.z = -Math.atan2(b.dashDir.x, b.dashDir.z);
          b.dashLineMesh.visible = true;
        } else if (b.phase === 3 && roll < 0.66) {
          b.state = 'sky_beams';
          b.stateTimer = 0.55;
          for (let i = 0; i < cfg.skyBeamCount; i++) {
            const ox = (Math.random() - 0.5) * 11;
            const oz = (Math.random() - 0.5) * 11;
            this.spawnSkyStrike(
              THREE.MathUtils.clamp(this.playerPos.x + ox, arena.x - 20, arena.x + 20),
              arena.y,
              THREE.MathUtils.clamp(this.playerPos.z + oz, arena.z - 20, arena.z + 20)
            );
          }
        } else if (roll < 0.68) {
          b.state = 'volley';
          b.stateTimer = 0.65 * cdMult;
          const count = (b.phase === 3 ? 7 : b.phase === 2 ? 5 : 3) + cfg.volleyBonus;
          const spread = 0.21;
          const baseAngle = Math.atan2(dx, dz);
          for (let i = 0; i < count; i++) {
            const ang = baseAngle + (i - (count - 1) / 2) * spread;
            const spd = 15 * spdMult;
            this.spawnProjectile(
              false,
              false,
              b.pos.x + Math.sin(ang) * 1.8,
              b.pos.y + 3.0,
              b.pos.z + Math.cos(ang) * 1.8,
              Math.sin(ang) * spd,
              -0.9,
              Math.cos(ang) * spd,
              16,
              b.phase === 3 ? 0xf43f5e : cfg.coreColor,
              0.48
            );
          }
        } else {
          b.state = 'slam';
          b.stateTimer = Math.max(0.45, 0.65 * cdMult);
        }
      }
    } else if (b.state === 'volley') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.state = 'chase';
        b.actionCooldown = (b.phase === 3 ? 1.15 : 1.75) * cdMult;
      }
    } else if (b.state === 'slam') {
      b.stateTimer -= dt;
      b.rig.leftGauntlet.position.y = 1.6;
      b.rig.rightGauntlet.position.y = 1.6;
      if (b.stateTimer <= 0) {
        this.camShake = 0.42;
        this.sound.playHit(true);
        this.spawnShockwave(false, b.pos.x, arena.y + 0.18, b.pos.z, arena.radius, 11.5 * spdMult, 22, 0xf43f5e);
        if (cfg.doubleShockwave && b.phase >= 2) {
          this.spawnShockwave(false, b.pos.x, arena.y + 0.18, b.pos.z, arena.radius, 7.5 * spdMult, 18, 0xc084fc);
        }
        this.spawnBurst(b.pos.x, arena.y + 0.5, b.pos.z, cfg.coreColor, 22, 9);
        b.state = 'chase';
        b.actionCooldown = (b.phase === 3 ? 1.3 : 1.9) * cdMult;
      }
    } else if (b.state === 'dash_windup') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.dashLineMesh.visible = false;
        b.state = 'dash';
        b.stateTimer = 0.72;
      }
    } else if (b.state === 'dash') {
      b.stateTimer -= dt;
      b.pos.x += b.dashDir.x * 26 * spdMult * dt;
      b.pos.z += b.dashDir.z * 26 * spdMult * dt;
      if (dist < 2.6) {
        this.damagePlayer(24, dx, dz);
      }
      if (b.stateTimer <= 0) {
        this.spawnShockwave(false, b.pos.x, arena.y + 0.18, b.pos.z, 10, 12, 18, 0xf43f5e);
        b.state = 'chase';
        b.actionCooldown = 1.55 * cdMult;
      }
    } else if (b.state === 'sky_beams') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.state = 'chase';
        b.actionCooldown = 1.35 * cdMult;
      }
    }

    const bdx = b.pos.x - arena.x;
    const bdz = b.pos.z - arena.z;
    const bdist = Math.hypot(bdx, bdz);
    if (bdist > arena.radius - 3.5) {
      b.pos.x = arena.x + (bdx / bdist) * (arena.radius - 3.5);
      b.pos.z = arena.z + (bdz / bdist) * (arena.radius - 3.5);
    }

    b.rig.root.position.copy(b.pos);
    b.rig.root.rotation.y = b.yaw;

    if (dist < 2.4 && Math.abs(this.playerPos.y - b.pos.y) < 3.5) {
      this.damagePlayer(18, dx, dz);
    }
  }

  private updateProjectiles(dt: number) {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (p.isMortar) p.vel.y -= 14 * dt;

      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;
      p.pos.z += p.vel.z * dt;
      p.mesh.position.copy(p.pos);

      if (p.isMortar && p.pos.y <= p.targetGroundY + 0.25) {
        p.active = false;
        p.mesh.visible = false;
        this.spawnShockwave(false, p.pos.x, p.targetGroundY + 0.15, p.pos.z, 4.6, 8.5, 16, 0x7dd3fc);
        this.spawnBurst(p.pos.x, p.targetGroundY + 0.3, p.pos.z, 0x7dd3fc, 12, 5);
        continue;
      }

      if (p.fromPlayer) {
        for (const sw of this.crystalSwitches) {
          const d = Math.hypot(p.pos.x - sw.x, p.pos.y - (sw.y + 1.25), p.pos.z - sw.z);
          if (d < 1.25) {
            p.active = false;
            p.mesh.visible = false;
            sw.activeTimer = sw.duration;
            this.sound.playCheckpoint();
            this.spawnBurst(sw.x, sw.y + 1.25, sw.z, 0x38bdf8, 18, 7);
            this.showBanner('Arcane Bridge Raised!', 2.2);
            break;
          }
        }
        if (!p.active) continue;

        for (const e of this.enemies) {
          if (!e.alive) continue;
          const dHoriz = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
          if (dHoriz < e.radius + p.radius && p.pos.y >= e.pos.y - 0.3 && p.pos.y <= e.pos.y + e.height + 0.5) {
            p.active = false;
            p.mesh.visible = false;
            this.damageEnemy(e, p.damage);
            this.spawnBurst(p.pos.x, p.pos.y, p.pos.z, 0x38bdf8, 10, 5);
            break;
          }
        }
        if (!p.active) continue;

        if (this.boss.active && !this.boss.defeated) {
          const dHoriz = Math.hypot(p.pos.x - this.boss.pos.x, p.pos.z - this.boss.pos.z);
          if (dHoriz < 2.3 && p.pos.y >= this.boss.pos.y && p.pos.y <= this.boss.pos.y + 6.5) {
            p.active = false;
            p.mesh.visible = false;
            this.damageBoss(p.damage);
            this.spawnBurst(p.pos.x, p.pos.y, p.pos.z, 0xc084fc, 12, 6);
          }
        }
      } else {
        const dHoriz = Math.hypot(p.pos.x - this.playerPos.x, p.pos.z - this.playerPos.z);
        if (
          dHoriz < 0.75 + p.radius &&
          p.pos.y >= this.playerPos.y &&
          p.pos.y <= this.playerPos.y + 2.0
        ) {
          if (this.aegisTimer > 0 && !p.isMortar) {
            p.fromPlayer = true;
            p.vel.multiplyScalar(-1.5);
            p.damage = Math.round(p.damage * 1.6 * this.spellDamageMult);
            p.life = 1.6;
            const mat = p.mesh.material as THREE.MeshStandardMaterial;
            mat.color.setHex(0xfacc15);
            mat.emissive.setHex(0xfacc15);
            this.sound.playAegis();
            this.spawnBurst(p.pos.x, p.pos.y, p.pos.z, 0xfacc15, 8, 4);
            continue;
          }

          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer(p.damage, p.vel.x, p.vel.z);
        }
      }
    }
  }

  private updateShockwaves(dt: number) {
    for (const s of this.shockwaves) {
      if (!s.active) continue;
      s.radius += s.speed * dt;
      if (s.radius >= s.maxRadius) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }

      const progress = s.radius / s.maxRadius;
      s.mesh.scale.setScalar(s.radius);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.9;

      if (s.fromPlayer) {
        for (const e of this.enemies) {
          if (!e.alive || s.hitIds.has(e.id)) continue;
          const d = Math.hypot(e.pos.x - s.origin.x, e.pos.z - s.origin.z);
          if (Math.abs(d - s.radius) < 1.35 && Math.abs(e.pos.y - s.origin.y) < 3.2) {
            s.hitIds.add(e.id);
            this.damageEnemy(e, s.damage);
          }
        }
        if (this.boss.active && !this.boss.defeated && !s.hitIds.has(9999)) {
          const d = Math.hypot(this.boss.pos.x - s.origin.x, this.boss.pos.z - s.origin.z);
          if (Math.abs(d - s.radius) < 2.6) {
            s.hitIds.add(9999);
            this.damageBoss(s.damage);
          }
        }
      } else if (!s.hitPlayer) {
        const d = Math.hypot(this.playerPos.x - s.origin.x, this.playerPos.z - s.origin.z);
        if (Math.abs(d - s.radius) < 0.85 && this.playerPos.y - s.origin.y < 1.05) {
          s.hitPlayer = true;
          this.damagePlayer(s.damage, this.playerPos.x - s.origin.x, this.playerPos.z - s.origin.z);
        }
      }
    }
  }

  private updateSkyStrikes(dt: number) {
    for (const st of this.skyStrikes) {
      if (!st.active) continue;
      st.timer += dt;

      if (!st.erupted) {
        const pulse = 0.85 + Math.sin(st.timer * 18) * 0.15;
        st.ringMesh.scale.setScalar(pulse);
        if (st.timer >= st.duration) {
          st.erupted = true;
          st.beamMesh.visible = true;
          this.sound.playStarfall();
          this.camShake = Math.max(this.camShake, 0.28);
          this.spawnBurst(st.x, st.y + 0.8, st.z, 0xfb7185, 16, 8);
        }
      } else {
        if (!st.hitPlayer) {
          const d = Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z);
          if (d < 2.0 && Math.abs(this.playerPos.y - st.y) < 6) {
            st.hitPlayer = true;
            this.damagePlayer(22, this.playerPos.x - st.x, this.playerPos.z - st.z);
          }
        }
        if (st.timer >= st.duration + 0.45) {
          st.active = false;
          st.ringMesh.visible = false;
          st.beamMesh.visible = false;
        }
      }
    }
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      pt.vel.y -= pt.gravity * dt;
      pt.pos.x += pt.vel.x * dt;
      pt.pos.y += pt.vel.y * dt;
      pt.pos.z += pt.vel.z * dt;
      pt.mesh.position.copy(pt.pos);
      const t = pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(pt.startScale * t);
      (pt.mesh.material as THREE.SpriteMaterial).opacity = t;
    }
  }

  private damageEnemy(e: EnemyRuntime, dmg: number) {
    if (!e.alive) return;
    e.hp -= dmg;
    e.hitFlash = 0.15;
    this.sound.playHit(false);
    this.score += 15;

    if (e.hp <= 0) {
      e.alive = false;
      e.mesh.visible = false;
      this.score += e.type === 'sentinel' ? 260 : e.type === 'stalker' ? 240 : 190;
      this.playerMana = Math.min(this.playerMaxMana, this.playerMana + 20);
      this.grantHeroXp(e.type === 'sentinel' || e.type === 'obelisk' ? 45 : 35);
      this.sound.playHit(true);
      this.spawnBurst(e.pos.x, e.pos.y + 1.1, e.pos.z, 0xfbbf24, 24, 8);
    }
  }

  private damageBoss(dmg: number) {
    if (!this.boss.active || this.boss.defeated) return;
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.hitFlash = 0.12;
    this.sound.playHit(false);
    this.score += 25;

    if (this.boss.hp <= 0) {
      this.boss.defeated = true;
      this.boss.active = false;
      this.boss.dashLineMesh.visible = false;
      this.boss.rig.root.visible = false;
      this.score += 2500 + (this.isEndlessMode ? this.endlessWave * 500 : this.currentLevelNum * 750);
      this.camShake = 0.85;
      this.sound.playVictory();
      this.spawnBurst(this.boss.pos.x, this.boss.pos.y + 3.0, this.boss.pos.z, 0xfde047, 50, 14);
      this.spawnBurst(this.boss.pos.x, this.boss.pos.y + 3.0, this.boss.pos.z, 0xc084fc, 40, 12);

      if (this.isEndlessMode) {
        this.grantHeroXp(180 + this.endlessWave * 25);
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 40);
        this.showBanner(`Echo Colossus Defeated! +40 HP`, 2.6);
        return;
      }

      // Story Mode Boss Victory!
      this.clearedLevels.add(this.currentLevelNum);
      if (this.currentLevelNum < BASE_LEVELS.length && this.currentLevelNum + 1 > this.maxUnlockedLevel) {
        this.maxUnlockedLevel = this.currentLevelNum + 1;
      }
      this.grantHeroXp(140 + this.currentLevelNum * 45);
      this.saveProgress();

      this.activeStory = STAGE_EPILOGUES[this.currentLevelNum] || null;
      this.setPhase('victory');
    }
  }

  private damagePlayer(dmg: number, knockX: number, knockZ: number) {
    if (this.invulnTimer > 0 || this.phase !== 'playing') return;

    const finalDmg = this.aegisTimer > 0 ? Math.ceil(dmg * 0.45) : dmg;
    this.playerHp = Math.max(0, this.playerHp - finalDmg);
    this.invulnTimer = 0.85;
    this.camShake = 0.35;
    this.sound.playPlayerHurt();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 0xf43f5e, 14, 6);

    const len = Math.hypot(knockX, knockZ) || 1;
    this.playerVel.x = (knockX / len) * 9.5;
    this.playerVel.z = (knockZ / len) * 9.5;
    this.playerVel.y = Math.max(this.playerVel.y, 4.8);

    if (this.playerHp <= 0) {
      this.handleDefeat();
    } else {
      this.emitHud();
    }
  }

  private updateCamera(dt: number) {
    const targetX = this.playerPos.x;
    const targetY = this.playerPos.y + 1.65;
    const targetZ = this.playerPos.z;

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;

    const desiredX = targetX + Math.sin(this.camYaw) * horizDist;
    const desiredY = targetY + vertDist;
    const desiredZ = targetZ + Math.cos(this.camYaw) * horizDist;

    this.currentCamPos.x = THREE.MathUtils.damp(this.currentCamPos.x, desiredX, 12, dt);
    this.currentCamPos.y = THREE.MathUtils.damp(this.currentCamPos.y, desiredY, 12, dt);
    this.currentCamPos.z = THREE.MathUtils.damp(this.currentCamPos.z, desiredZ, 12, dt);

    this.currentCamTarget.x = THREE.MathUtils.damp(this.currentCamTarget.x, targetX, 16, dt);
    this.currentCamTarget.y = THREE.MathUtils.damp(this.currentCamTarget.y, targetY, 16, dt);
    this.currentCamTarget.z = THREE.MathUtils.damp(this.currentCamTarget.z, targetZ, 16, dt);

    this.camera.position.copy(this.currentCamPos);
    if (this.camShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
      this.camShake = Math.max(0, this.camShake - dt * 2.2);
    }
    this.camera.lookAt(this.currentCamTarget);

    this.targetFov = THREE.MathUtils.damp(this.targetFov, this.tetherSwinging ? 67 : 62, 6, dt);
    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov = this.targetFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud() {
    const spells: SpellStatus[] = (
      ['bolt', 'blink', 'gale', 'starfall', 'aegis', 'tether'] as SpellId[]
    ).map((id) => {
      const meta = this.spellMeta[id];
      const rem = this.spellCooldowns[id];
      return {
        id,
        name: meta.name,
        keyLabel: meta.keyLabel,
        mobilityRole: meta.mobilityRole,
        combatRole: meta.combatRole,
        manaCost: meta.manaCost,
        cooldown: meta.cooldown,
        remainingCooldown: rem,
        ready:
          id === 'tether' && this.tetherSwinging
            ? true
            : rem <= 0.02 && this.playerMana >= meta.manaCost,
        activeRemaining: id === 'aegis' && this.aegisTimer > 0 ? this.aegisTimer : undefined,
      };
    });

    const enemiesRemaining = this.enemies.filter((e) => e.alive).length;

    this.onHudUpdate({
      phase: this.phase,
      currentLevel: this.currentLevelNum,
      maxUnlockedLevel: this.maxUnlockedLevel,
      levelName: this.levelConfig.name,
      levelSubtitle: this.levelConfig.subtitle,
      totalLevels: BASE_LEVELS.length,
      heroLevel: this.heroLevel,
      heroXp: this.heroXp,
      heroXpToNext: this.heroXpToNext,
      hp: Math.ceil(this.playerHp),
      maxHp: this.playerMaxHp,
      mana: Math.floor(this.playerMana),
      maxMana: this.playerMaxMana,
      score: this.score,
      shards: this.shardsCollected,
      totalShards: this.levelConfig.collectibles.filter((c) => c.type === 'shard').length,
      checkpointIndex: this.currentCheckpointIndex,
      totalCheckpoints: this.checkpoints.length,
      zoneName: this.currentZoneName,
      elapsedSeconds: this.elapsedSeconds,
      isPointerLocked: this.isPointerLocked,
      isGrounded: this.isGrounded,
      glideActive: this.galeGlideTimer > 0,
      aegisActive: this.aegisTimer > 0,
      tetherSwinging: this.tetherSwinging,
      tetherLength: this.tetherLength,
      tetherPendingRelease: this.tetherReleaseWindow > 0,
      isEndlessMode: this.isEndlessMode,
      endlessUnlocked: this.isEndlessUnlocked(),
      endlessWave: this.endlessWave,
      endlessDifficulty: this.endlessDifficulty,
      bestEndlessWave: this.bestEndlessWave,
      bestEndlessScore: this.bestEndlessScore,
      activeStory: this.activeStory,
      bannerText: this.bannerText,
      spells,
      enemiesRemaining,
      enemiesTotal: this.enemies.length,
      clearedLevels: Array.from(this.clearedLevels),
      boss: {
        active: this.boss.active,
        name: this.levelConfig.boss.name,
        subtitle:
          this.boss.phase === 3
            ? 'Phase III · Zenith Fury'
            : this.boss.phase === 2
              ? 'Phase II · Tempest Call'
              : 'Phase I · Sanctum Warden',
        hp: Math.ceil(this.boss.hp),
        maxHp: this.boss.maxHp,
        phase: this.boss.phase,
        defeated: this.boss.defeated,
      },
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.textures.dispose();
    if (this.envRT) this.envRT.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
