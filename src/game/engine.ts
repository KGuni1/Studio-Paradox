import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { createModelLibrary, type BombRig, type CraterRig, type ModelLibrary } from './models';
import {
  applyQuotaSwallow,
  areAllQuotasComplete,
  BOMB_STUN_SEC,
  canRivalSwallowCategory,
  canSwallowProp,
  COMBO_WINDOW_SEC,
  computeRivalSteering,
  computeStarRating,
  computeSuctionPull,
  computeSwallowReward,
  createInitialQuotas,
  FEVER_COMBO_THRESHOLD,
  FEVER_DURATION_SEC,
  getBoosterDuration,
  getCraterLevelInfo,
  getEffectiveStats,
  GROW_MULTIPLIER,
  radiusFromMass,
  stepBombHazard,
} from './rules';
import { BIOME_THEMES, generateStageLayout, PROP_SPECS, STAGES } from './stages';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type {
  ActiveBoosterTimers,
  BombHazardState,
  BoosterId,
  GameOutcome,
  GamePhase,
  HudSnapshot,
  OverlayTelemetry,
  PlayerProfile,
  PropCategory,
  QuotaProgress,
  RunSummary,
} from './types';

// Module-scope scratch math objects to guarantee zero GC inside the render loop
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scaleVec = new THREE.Vector3();
const _color = new THREE.Color();

interface LiveProp {
  id: number;
  category: PropCategory;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  baseScale: number;
  rotationY: number;
  tiltX: number;
  tiltZ: number;
  rattleTimer: number;
  state: 'idle' | 'falling' | 'swallowed';
  fallProgress: number;
  swallowedBy: 'player' | 'rival' | null;
  isPatrol: boolean;
  patrolAxis: 'x' | 'z';
  patrolMin: number;
  patrolMax: number;
  patrolSpeed: number;
  patrolDir: number;
}

interface LiveBomb {
  state: BombHazardState;
  rig: BombRig;
  telegraphedSoundPlayed: boolean;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  age: number;
  life: number;
  size: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOverlayTelemetry?: (telemetry: OverlayTelemetry) => void;
  onRunEnd: (summary: RunSummary) => void;
  onProfileDelta: (delta: {
    coinsDelta?: number;
    boosterUsed?: BoosterId;
    bestScore?: number;
    stageCleared?: { stageIndex: number; stars: number };
    statsDelta?: {
      swallowedDelta?: number;
      rivalsDelta?: number;
      bestCombo?: number;
      runsDelta?: number;
    };
  }) => void;
}

const SKY_DOME_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_DOME_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  varying vec3 vWorldPos;
  void main() {
    float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
    col = mix(col, uTopColor, smoothstep(0.2, 0.72, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const PARTICLE_COUNT = 120;

export class CraterGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremEnvTexture: THREE.Texture;
  private textures: ProceduralTextureSet;
  private models: ModelLibrary;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private worldGroup: THREE.Group | null = null;
  private worldDispose: (() => void) | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private foamRing: THREE.Mesh | null = null;
  private boats: THREE.Group[] = [];
  private clouds: THREE.Group[] = [];
  private skyDome: THREE.Mesh;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
  };
  private props: LiveProp[] = [];
  private bombs: LiveBomb[] = [];

  private playerCrater: CraterRig;
  private rivalCrater: CraterRig;

  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Game state
  private profile: PlayerProfile;
  private phase: GamePhase = 'title';
  private outcome: GameOutcome = null;
  private stageIndex = 0;
  private totalTime = 65;
  private timeLeft = 65;
  private elapsedInRun = 0;
  private score = 0;
  private runCoins = 0;
  private gainedMass = 0;
  private startRadius = 1.55;
  private baseRadius = 1.55;
  private displayRadius = 1.55;
  private craterLevel = 1;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private feverTimer = 0;
  private endlessWave = 1;
  private swallowedCount = 0;
  private rivalsSwallowedInRun = 0;
  private quotas: QuotaProgress[] = [];
  private activeBoosters: ActiveBoosterTimers = { magnet: 0, freeze: 0, grow: 0 };
  private revivedOnce = false;

  // Player kinematics
  private playerX = 0;
  private playerZ = 0;
  private playerVx = 0;
  private playerVz = 0;
  private stunTimer = 0;
  private shockwaveProgress = 1;

  // Rival kinematics
  private rivalAlive = false;
  private rivalX = 16;
  private rivalZ = -14;
  private rivalMass = 0;
  private rivalStartRadius = 1.6;
  private rivalRadius = 1.6;

  // Juice & Camera
  private hitstopTimer = 0;
  private trauma = 0;
  private fovKick = 0;
  private titleAngle = 0.45;
  private calloutText = '';
  private calloutTimer = 0;
  private calloutId = 0;
  private endBeatTimer = 0;
  private pendingOutcome: Exclude<GameOutcome, null> | null = null;
  private bumpSoundCooldown = 0;

  // Input & external ad state
  private modalBlocked = false;
  private adAudioMuted = false;
  private keys = new Set<string>();
  private pointerActive = false;
  private pointerOriginX = 0;
  private pointerOriginY = 0;
  private pointerCurrentX = 0;
  private pointerCurrentY = 0;
  private pointerDirX = 0;
  private pointerDirZ = 0;
  private telemetryScratch: OverlayTelemetry = {
    thumbActive: false,
    thumbOriginX: 0,
    thumbOriginY: 0,
    thumbCurrentX: 0,
    thumbCurrentY: 0,
    targetVisible: false,
    targetX: 0,
    targetY: 0,
    targetAngleRad: 0,
    targetLabel: '',
  };

  // Loop & lifecycle
  private running = true;
  private frameId = 0;
  private lastNow = 0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver | null = null;
  private contextLostHandler: (e: Event) => void;

  constructor(
    container: HTMLElement,
    initialProfile: PlayerProfile,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.profile = {
      ...initialProfile,
      upgrades: { ...initialProfile.upgrades },
      boosters: { ...initialProfile.boosters },
      stageStars: { ...initialProfile.stageStars },
      unlockedSkins: [...initialProfile.unlockedSkins],
      stats: { ...initialProfile.stats },
      claimedQuests: [...initialProfile.claimedQuests],
    };
    this.callbacks = callbacks;
    this.sound = new SoundEngine(initialProfile.muted);

    // Detect software WebGL strictly via GPU renderer string
    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'game-canvas');
    container.replaceChildren(canvas);

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', this.contextLostHandler, false);

    // Scene & Studio PBR environment reflections (consistent across GPU & software WebGL)
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnvTexture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 320);

    // Warm/cool daylight studio 3-point lighting rig (1 shadow caster on GPU)
    this.hemiLight = new THREE.HemisphereLight(0x9bd0ff, 0x8f6f52, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe9c7, 1.48);
    this.sunLight.position.set(28, 48, 22);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 135;
    const d = 44;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    this.rimLight.position.set(-34, 24, -30);
    this.scene.add(this.rimLight);

    // 3-stop atmospheric sky gradient dome (driven per biome)
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(BIOME_THEMES.harbor.skyTopHex) },
      uMidColor: { value: new THREE.Color(BIOME_THEMES.harbor.skyMidHex) },
      uHorizonColor: { value: new THREE.Color(BIOME_THEMES.harbor.skyHorizonHex) },
    };
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(260, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        vertexShader: SKY_DOME_VERTEX_SHADER,
        fragmentShader: SKY_DOME_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    this.scene.add(this.skyDome);

    // Textures & Model Library
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.models = createModelLibrary();

    // Player & Rival craters
    this.playerCrater = this.models.createCraterRig(false, this.textures);
    this.playerCrater.applySkin(this.profile.equippedSkin, this.textures);
    this.scene.add(this.playerCrater.group);

    this.rivalCrater = this.models.createCraterRig(true, this.textures);
    this.rivalCrater.group.visible = false;
    this.scene.add(this.rivalCrater.group);

    // Zero-GC Pooled InstancedMesh particles
    const pGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.15,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        age: 0,
        life: 0.5,
        size: 0,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xfbbf24));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Load Stage 0 into live world backdrop immediately
    this.loadStageWorld(0);

    // Pre-warm shaders once on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind input & resize listeners
    this.bindEvents();
    this.updateTitleCamera(0);
    this.renderer.render(this.scene, this.camera);
    this.emitHudNow();

    this.lastNow = performance.now();
    this.scheduleNextFrame();
  }

  public syncProfile(nextProfile: PlayerProfile): void {
    this.profile = {
      ...nextProfile,
      upgrades: { ...nextProfile.upgrades },
      boosters: { ...nextProfile.boosters },
      stageStars: { ...nextProfile.stageStars },
      unlockedSkins: [...nextProfile.unlockedSkins],
      stats: { ...nextProfile.stats },
      claimedQuests: [...nextProfile.claimedQuests],
    };
    this.sound.setMuted(nextProfile.muted || this.adAudioMuted);
    this.playerCrater.applySkin(this.profile.equippedSkin, this.textures);
    if (this.phase === 'title') {
      const stats = getEffectiveStats(this.profile.upgrades);
      this.startRadius = stats.startRadius;
      this.baseRadius = stats.startRadius;
      this.displayRadius = stats.startRadius;
      this.playerCrater.setRadius(this.displayRadius);
      this.renderer.render(this.scene, this.camera);
    }
    this.emitHudNow();
  }

  public setAdAudioMuted(muted: boolean): void {
    this.adAudioMuted = muted;
    this.sound.setMuted(this.profile.muted || this.adAudioMuted);
  }

  public setModalBlocking(blocked: boolean): void {
    this.modalBlocked = blocked;
    if (blocked) {
      this.clearInputs();
    }
  }

  public setStagePreview(stageIndex: number): void {
    const clamped = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    if (clamped === this.stageIndex && this.worldGroup) return;
    this.loadStageWorld(clamped);
    this.renderer.render(this.scene, this.camera);
    this.emitHudNow();
  }

  public startRun(stageIndex?: number, silent = false): void {
    if (!silent) {
      this.sound.unlock();
      this.sound.playClick();
    }
    const targetStage = stageIndex !== undefined ? stageIndex : this.stageIndex;
    this.loadStageWorld(targetStage);

    const stage = STAGES[this.stageIndex];
    const stats = getEffectiveStats(this.profile.upgrades);
    this.startRadius = stats.startRadius;
    this.baseRadius = stats.startRadius;
    this.displayRadius = stats.startRadius;
    this.gainedMass = 0;
    this.craterLevel = getCraterLevelInfo(this.baseRadius).level;

    this.totalTime = stage.baseTimeSec + stats.bonusTimeSec;
    this.timeLeft = this.totalTime;
    this.elapsedInRun = 0;
    this.score = 0;
    this.runCoins = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.feverTimer = 0;
    this.endlessWave = 1;
    this.swallowedCount = 0;
    this.rivalsSwallowedInRun = 0;
    this.quotas = createInitialQuotas(this.stageIndex);
    this.activeBoosters = { magnet: 0, freeze: 0, grow: 0 };
    this.revivedOnce = false;

    this.playerX = 0;
    this.playerZ = 0;
    this.playerVx = 0;
    this.playerVz = 0;
    this.stunTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.fovKick = 0;
    this.pendingOutcome = null;
    this.endBeatTimer = 0;
    this.outcome = null;
    this.calloutText = '';
    this.calloutTimer = 0;

    this.playerCrater.group.position.set(0, 0, 0);
    this.playerCrater.setRadius(this.displayRadius);

    // Clear held inputs & blur any focused button
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    // Place camera smoothly behind player facing the tall landmark spire (-Z)
    const portraitScale = this.camera.aspect < 0.9 ? Math.min(1.85, 0.95 / Math.max(0.42, this.camera.aspect)) : 1.0;
    this.camera.position.set(0, 18 * portraitScale, 20 * portraitScale);
    this.camera.lookAt(0, 0, -2);

    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.renderer.render(this.scene, this.camera);
    this.emitHudNow();
  }

  public setPaused(paused: boolean): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.phase;
    this.clearInputs();
    this.emitHudNow();
  }

  public goToTitle(): void {
    this.phase = 'title';
    this.outcome = null;
    this.pendingOutcome = null;
    document.body.dataset.state = 'title';
    this.clearInputs();
    this.loadStageWorld(this.stageIndex);
    this.emitHudNow();
  }

  public continueWithSecondChance(): void {
    if (this.phase !== 'gameover' || this.outcome !== 'timeout' || this.revivedOnce) return;
    this.sound.unlock();
    this.sound.playBooster('freeze');
    this.revivedOnce = true;
    this.timeLeft = 18;
    this.outcome = null;
    this.pendingOutcome = null;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.triggerCallout('+18s SECOND CHANCE!');
    this.shockwaveProgress = 0;
    this.clearInputs();
    this.emitHudNow();
  }

  public activateBooster(id: BoosterId): boolean {
    if (this.phase !== 'playing') return false;
    if (this.profile.boosters[id] <= 0) return false;
    if (this.activeBoosters[id] > 0.5) return false;

    this.sound.unlock();
    this.sound.playBooster(id);
    this.profile.boosters[id] -= 1;
    this.activeBoosters[id] = getBoosterDuration(id);
    this.callbacks.onProfileDelta({ boosterUsed: id });

    if (id === 'magnet') {
      this.triggerCallout('MAGNET SURGE!');
    } else if (id === 'freeze') {
      this.triggerCallout('TIME FROZEN!');
    } else {
      this.triggerCallout('MEGA VORTEX!');
      this.shockwaveProgress = 0;
      this.fovKick = 5;
    }

    this.emitHudNow();
    return true;
  }

  private loadStageWorld(stageIndex: number): void {
    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    const stage = STAGES[this.stageIndex];

    // Tear down old world and free stage-owned GPU resources cleanly
    if (this.worldGroup) {
      this.scene.remove(this.worldGroup);
      this.worldGroup = null;
    }
    if (this.worldDispose) {
      this.worldDispose();
      this.worldDispose = null;
    }
    for (let i = 0; i < this.bombs.length; i++) {
      this.bombs[i].rig.dispose();
    }
    this.props = [];
    this.bombs = [];
    this.boats = [];
    this.clouds = [];
    this.foamRing = null;

    // Biome atmospheric sky gradient, horizon fog & sunlight calibration
    const theme = BIOME_THEMES[stage.biome];
    this.skyUniforms.uTopColor.value.set(theme.skyTopHex);
    this.skyUniforms.uMidColor.value.set(theme.skyMidHex);
    this.skyUniforms.uHorizonColor.value.set(theme.skyHorizonHex);

    const fogColor = new THREE.Color(theme.fogHex);
    this.scene.background = fogColor;
    this.scene.fog = new THREE.Fog(fogColor, 58, 156);

    this.sunLight.color.set(theme.sunColorHex);
    this.sunLight.intensity = theme.sunIntensity;
    this.hemiLight.color.set(theme.hemiSkyHex);
    this.hemiLight.groundColor.set(theme.hemiGroundHex);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.rimLight.color.set(theme.isTwilight ? '#F9A8D4' : '#93C5FD');
    this.rimLight.intensity = theme.isTwilight ? 0.72 : 0.48;

    const env = this.models.createIslandEnvironment(stage, this.textures);
    this.worldGroup = env.group;
    this.worldDispose = env.dispose;
    this.waterMesh = env.waterMesh;
    this.foamRing = env.foamRing;
    this.boats = env.boats;
    this.clouds = env.clouds;
    this.scene.add(this.worldGroup);

    // Deterministic stage layout
    const layout = generateStageLayout(this.stageIndex);
    for (const spawn of layout.props) {
      const mesh = this.models.createPropMesh(
        spawn.category,
        spawn.variant,
        this.textures.contactShadow,
        stage.biome
      );
      mesh.position.set(spawn.x, 0, spawn.z);
      mesh.rotation.y = spawn.rotationY;
      mesh.scale.setScalar(spawn.scale);
      this.worldGroup.add(mesh);

      this.props.push({
        id: spawn.id,
        category: spawn.category,
        mesh,
        x: spawn.x,
        y: 0,
        z: spawn.z,
        vx: 0,
        vz: 0,
        baseScale: spawn.scale,
        rotationY: spawn.rotationY,
        tiltX: 0,
        tiltZ: 0,
        rattleTimer: 0,
        state: 'idle',
        fallProgress: 0,
        swallowedBy: null,
        isPatrol: Boolean(spawn.isPatrol),
        patrolAxis: spawn.patrolAxis ?? 'x',
        patrolMin: spawn.patrolMin ?? -18,
        patrolMax: spawn.patrolMax ?? 18,
        patrolSpeed: spawn.patrolSpeed ?? 4,
        patrolDir: spawn.patrolDir ?? 1,
      });
    }

    for (const b of layout.bombs) {
      const rig = this.models.createBombRig();
      rig.group.position.set(b.x, 0, b.z);
      this.worldGroup.add(rig.group);
      this.bombs.push({
        state: {
          id: b.id,
          x: b.x,
          z: b.z,
          radius: 1.3,
          armed: true,
          telegraphTimer: 0,
          cooldownTimer: 0,
        },
        rig,
        telegraphedSoundPlayed: false,
      });
    }

    // Configure player & rival positions
    const stats = getEffectiveStats(this.profile.upgrades);
    this.startRadius = stats.startRadius;
    this.baseRadius = stats.startRadius;
    this.displayRadius = stats.startRadius;
    this.playerX = 0;
    this.playerZ = 0;
    this.playerCrater.group.position.set(0, 0, 0);
    this.playerCrater.setRadius(this.displayRadius);

    if (stage.hasRival) {
      this.rivalAlive = true;
      this.rivalX = 18;
      this.rivalZ = -14;
      this.rivalMass = 0;
      this.rivalStartRadius = stage.rivalStartRadius;
      this.rivalRadius = stage.rivalStartRadius;
      this.rivalCrater.group.visible = true;
      this.rivalCrater.group.position.set(this.rivalX, 0, this.rivalZ);
      this.rivalCrater.setRadius(this.rivalRadius);
    } else {
      this.rivalAlive = false;
      this.rivalCrater.group.visible = false;
    }

    this.quotas = createInitialQuotas(this.stageIndex);
  }

  private getEffectivePlayerRadius(): number {
    return this.activeBoosters.grow > 0 ? this.baseRadius * GROW_MULTIPLIER : this.baseRadius;
  }

  private triggerCallout(text: string): void {
    this.calloutText = text;
    this.calloutTimer = 1.65;
    this.calloutId += 1;
  }

  private spawnParticles(x: number, y: number, z: number, count: number, hexColor: string): void {
    _color.set(hexColor);
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_COUNT;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.6 + Math.random() * 5.8;
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.8;
      slot.y = y + 0.35 + Math.random() * 0.5;
      slot.z = z + (Math.random() - 0.5) * 0.8;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 4.2 + Math.random() * 4.8;
      slot.vz = Math.sin(angle) * speed;
      slot.rx = Math.random() * Math.PI;
      slot.ry = Math.random() * Math.PI;
      slot.age = 0;
      slot.life = 0.42 + Math.random() * 0.34;
      slot.size = 0.55 + Math.random() * 0.75;
      this.particleMesh.setColorAt(this.particleCursor === 0 ? PARTICLE_COUNT - 1 : this.particleCursor - 1, _color);
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private scheduleNextFrame(): void {
    if (!this.running) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    if (!this.running) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!this.running) {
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

  private tick(): void {
    if (!this.running) return;
    const now = performance.now();
    const rawDt = (now - this.lastNow) / 1000;
    this.lastNow = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    // Ambient ocean shimmer & bobbing boats run in every non-paused state
    if (this.phase !== 'paused') {
      this.updateAmbientWorld(dt, now * 0.001);
    }

    if (this.phase === 'title') {
      this.updateTitleCamera(dt);
      this.updatePatrolTraffic(dt);
      this.updateCraterVisuals(dt, now * 0.001);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt, now * 0.001);
    } else if (this.phase === 'gameover') {
      this.updateParticles(dt);
      this.updateCraterVisuals(dt, now * 0.001);
      this.updateGameplayCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private updateAmbientWorld(dt: number, tSec: number): void {
    if (this.waterMesh) {
      const mat = this.waterMesh.material as THREE.MeshStandardMaterial;
      if (mat.map) {
        mat.map.offset.x = (tSec * 0.022) % 1;
        mat.map.offset.y = (tSec * 0.015) % 1;
      }
      if (mat.bumpMap) {
        mat.bumpMap.offset.x = (-tSec * 0.018) % 1;
        mat.bumpMap.offset.y = (tSec * 0.014) % 1;
      }
    }
    if (this.foamRing) {
      const pulse = 1 + Math.sin(tSec * 1.5) * 0.013;
      this.foamRing.scale.set(pulse, pulse, 1);
      (this.foamRing.material as THREE.MeshBasicMaterial).opacity =
        0.24 + Math.sin(tSec * 1.5) * 0.07;
    }
    for (let i = 0; i < this.boats.length; i++) {
      const boat = this.boats[i];
      const phase = (boat.userData.phase as number) || 0;
      boat.position.y = -1.42 + Math.sin(tSec * 1.6 + phase) * 0.14;
      boat.rotation.z = Math.sin(tSec * 1.3 + phase) * 0.055;
      boat.rotation.x = Math.cos(tSec * 1.1 + phase) * 0.035;
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      const speed = (cloud.userData.speed as number) || 0.008;
      const dist = (cloud.userData.dist as number) || 72;
      const nextAngle = ((cloud.userData.angle as number) || 0) + dt * speed;
      cloud.userData.angle = nextAngle;
      cloud.position.x = Math.cos(nextAngle) * dist;
      cloud.position.z = Math.sin(nextAngle) * dist;
      cloud.rotation.y = -nextAngle + Math.PI * 0.5;
    }
  }

  private updateTitleCamera(dt: number): void {
    this.titleAngle += dt * 0.14;
    const dist = 42;
    const targetX = Math.sin(this.titleAngle) * dist;
    const targetZ = Math.cos(this.titleAngle) * dist;
    this.camera.position.set(targetX, 24, targetZ);
    // Offset lookAt slightly right so the sunny harbor town balances the left-side title emblem
    this.camera.lookAt(5, 1.5, -4);
  }

  private updatePatrolTraffic(dt: number): void {
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (!p.isPatrol || p.state !== 'idle') continue;
      const step = p.patrolSpeed * p.patrolDir * dt;
      if (p.patrolAxis === 'x') {
        p.x += step;
        if (p.x > p.patrolMax) {
          p.x = p.patrolMax;
          p.patrolDir = -1;
        } else if (p.x < p.patrolMin) {
          p.x = p.patrolMin;
          p.patrolDir = 1;
        }
        p.rotationY = p.patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.z += step;
        if (p.z > p.patrolMax) {
          p.z = p.patrolMax;
          p.patrolDir = -1;
        } else if (p.z < p.patrolMin) {
          p.z = p.patrolMin;
          p.patrolDir = 1;
        }
        p.rotationY = p.patrolDir > 0 ? 0 : Math.PI;
      }
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = p.rotationY;
    }
  }

  private updatePlaying(dt: number, tSec: number): void {
    // Handle end-of-run beat cleanly before popping modal
    if (this.pendingOutcome) {
      this.endBeatTimer -= dt;
      this.updateParticles(dt);
      this.updateCraterVisuals(dt, tSec);
      this.updateGameplayCamera(dt);
      if (this.endBeatTimer <= 0) {
        this.finalizeRun(this.pendingOutcome);
      }
      return;
    }

    // Hitstop pauses gameplay sim while keeping camera shake & particles crisp
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateParticles(dt);
      this.updateGameplayCamera(dt);
      return;
    }

    const stage = STAGES[this.stageIndex];
    const stats = getEffectiveStats(this.profile.upgrades);

    // 1. Timers (boosters, combo, stun, stage clock)
    this.elapsedInRun += dt;
    this.bumpSoundCooldown = Math.max(0, this.bumpSoundCooldown - dt);

    if (this.activeBoosters.magnet > 0) {
      this.activeBoosters.magnet = Math.max(0, this.activeBoosters.magnet - dt);
    }
    if (this.activeBoosters.freeze > 0) {
      this.activeBoosters.freeze = Math.max(0, this.activeBoosters.freeze - dt);
    }
    if (this.activeBoosters.grow > 0) {
      this.activeBoosters.grow = Math.max(0, this.activeBoosters.grow - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
    }

    if (this.calloutTimer > 0) {
      this.calloutTimer -= dt;
      if (this.calloutTimer <= 0) {
        this.calloutText = '';
      }
    }

    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
    }

    if (this.activeBoosters.freeze <= 0) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        if (stage.isEndless) {
          this.sound.playVictory();
          this.pendingOutcome = 'victory';
        } else {
          this.sound.playTimeout();
          this.pendingOutcome = 'timeout';
        }
        this.endBeatTimer = 0.45;
        this.emitHudNow();
        return;
      }
    }

    // 2. Player crater steering (Keyboard WASD/Arrows + Touch/Mouse Drag)
    let inputX = 0;
    let inputZ = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;

    if (this.pointerActive) {
      inputX += this.pointerDirX;
      inputZ += this.pointerDirZ;
    }

    const inputLen = Math.hypot(inputX, inputZ);
    if (inputLen > 1) {
      inputX /= inputLen;
      inputZ /= inputLen;
    }

    const speedFactor = (this.stunTimer > 0 ? 0.35 : 1.0) * (this.feverTimer > 0 ? 1.2 : 1.0);
    const effectiveRadius = this.getEffectivePlayerRadius();
    const maxSpeed = stats.moveSpeed * (1 + Math.min(0.18, (effectiveRadius - 1.5) * 0.03)) * speedFactor;
    const dampAlpha = 1 - Math.exp(-11 * dt);
    this.playerVx += (inputX * maxSpeed - this.playerVx) * dampAlpha;
    this.playerVz += (inputZ * maxSpeed - this.playerVz) * dampAlpha;

    this.playerX += this.playerVx * dt;
    this.playerZ += this.playerVz * dt;

    // Clamp player smoothly inside the coastal stone seawall perimeter
    const maxPlayerDist = Math.max(4, stage.arenaRadius - effectiveRadius - 0.65);
    const curDist = Math.hypot(this.playerX, this.playerZ);
    if (curDist > maxPlayerDist && curDist > 0.001) {
      const inv = maxPlayerDist / curDist;
      this.playerX *= inv;
      this.playerZ *= inv;
    }

    this.displayRadius = THREE.MathUtils.damp(this.displayRadius, effectiveRadius, 9, dt);
    this.playerCrater.group.position.set(this.playerX, 0, this.playerZ);
    this.playerCrater.setRadius(this.displayRadius);

    // 3. Patrol vehicles movement & collision bump if crater is still too small
    this.updatePatrolTraffic(dt);
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (!p.isPatrol || p.state !== 'idle') continue;
      if (!canSwallowProp(effectiveRadius, p.category)) {
        const dx = this.playerX - p.x;
        const dz = this.playerZ - p.z;
        const dist = Math.hypot(dx, dz);
        const minDist = effectiveRadius + 1.45;
        if (dist < minDist && dist > 0.001) {
          const push = (minDist - dist) * 1.1;
          this.playerX += (dx / dist) * push;
          this.playerZ += (dz / dist) * push;
          this.playerVx += (dx / dist) * 7;
          this.playerVz += (dz / dist) * 7;
          this.trauma = Math.min(1, this.trauma + 0.25);
          if (this.bumpSoundCooldown <= 0) {
            this.sound.playBump();
            this.spawnParticles(p.x, 0.5, p.z, 6, '#FBBF24');
            this.bumpSoundCooldown = 0.3;
          }
        }
      }
    }

    // 4. Rival Mini-Crater AI
    if (this.rivalAlive) {
      this.updateRivalCrater(dt, tSec, stage.arenaRadius, effectiveRadius);
    }

    // 5. Telegraphed Bomb Hazards
    for (let i = 0; i < this.bombs.length; i++) {
      const b = this.bombs[i];
      const wasTelegraphing = b.state.telegraphTimer > 0;
      const res = stepBombHazard(b.state, this.playerX, this.playerZ, effectiveRadius, dt);

      if (b.state.telegraphTimer > 0 && !wasTelegraphing) {
        this.sound.playTelegraph();
        b.telegraphedSoundPlayed = true;
      }

      if (res.detonated) {
        this.sound.playExplosion();
        this.playerVx += res.knockX;
        this.playerVz += res.knockZ;
        this.stunTimer = BOMB_STUN_SEC;
        this.combo = 0;
        this.comboTimer = 0;
        this.trauma = Math.min(1, this.trauma + 0.72);
        this.hitstopTimer = 0.045;
        this.spawnParticles(b.state.x, 0.8, b.state.z, 24, '#EF4444');
        this.spawnParticles(b.state.x, 1.0, b.state.z, 12, '#FACC15');
        this.triggerCallout('BLAST STUN!');
        this.emitHudNow();
      }

      // Visual bomb animation
      const armed = b.state.armed;
      b.rig.group.visible = armed || b.state.cooldownTimer < 0.8;
      const matCore = b.rig.coreMesh.material as THREE.MeshStandardMaterial;
      const matRing = b.rig.ringMesh.material as THREE.MeshBasicMaterial;
      if (b.state.telegraphTimer > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(tSec * 36);
        matCore.emissiveIntensity = 0.9 + pulse * 1.4;
        matRing.opacity = 0.65 + pulse * 0.35;
        const s = 1.05 + pulse * 0.28;
        b.rig.ringMesh.scale.set(s, s, 1);
        b.rig.coreMesh.scale.set(1.24 * (1 + pulse * 0.12), 1.24 * (1 + pulse * 0.12), 1.24 * (1 + pulse * 0.12));
      } else {
        const idlePulse = 0.5 + 0.5 * Math.sin(tSec * 4.5 + b.state.id);
        matCore.emissiveIntensity = armed ? 0.2 + idlePulse * 0.25 : 0.05;
        matRing.opacity = armed ? 0.35 + idlePulse * 0.2 : 0.12;
        b.rig.ringMesh.scale.set(1, 1, 1);
        b.rig.coreMesh.scale.set(1.24, 1.24, 1.24);
      }
      b.rig.fuseTip.scale.setScalar(0.24 + 0.08 * Math.sin(tSec * 16 + b.state.id));
    }

    // 6. Prop suction, solid pushback for too-large props, full-height sinking & swallowing
    const magnetOn = this.activeBoosters.magnet > 0;
    const feverOn = this.feverTimer > 0;
    let quotaJustCompleted = false;

    // Count idle props per category so rival protection prevents stage soft-locks
    const idleCounts: Partial<Record<PropCategory, number>> = {};
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.state === 'idle') {
        idleCounts[p.category] = (idleCounts[p.category] ?? 0) + 1;
      }
    }

    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.state === 'swallowed') continue;

      if (p.state === 'falling') {
        const targetX = p.swallowedBy === 'rival' ? this.rivalX : this.playerX;
        const targetZ = p.swallowedBy === 'rival' ? this.rivalZ : this.playerZ;
        const fallDepth = Math.max(3.2, PROP_SPECS[p.category].visualHeight * 1.18);
        const fallRate = p.category === 'landmark' ? 2.4 : p.category === 'house' ? 3.0 : 3.8;
        p.fallProgress += dt * fallRate;
        const ease = Math.min(1, p.fallProgress);
        // Spiral inward around the black hole singularity as the object drops
        const relX = p.x - targetX;
        const relZ = p.z - targetZ;
        const swirlAngle = dt * 5.2;
        const cosA = Math.cos(swirlAngle);
        const sinA = Math.sin(swirlAngle);
        const rotX = relX * cosA - relZ * sinA;
        const rotZ = relX * sinA + relZ * cosA;
        const pullK = Math.max(0, 1 - dt * 10.5);
        p.x = targetX + rotX * pullK;
        p.z = targetZ + rotZ * pullK;
        p.y = -ease * ease * fallDepth;
        p.tiltX += dt * 5.2;
        p.tiltZ += dt * 4.2;
        const s = Math.max(0.02, p.baseScale * (1 - ease * 0.74));
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.set(p.tiltX, p.rotationY + ease * 3.2, p.tiltZ);
        p.mesh.scale.setScalar(s);

        if (p.fallProgress >= 1) {
          p.state = 'swallowed';
          p.mesh.visible = false;
        }
        continue;
      }

      // Decay rattle animation on large un-swallowable props
      if (p.rattleTimer > 0) {
        p.rattleTimer = Math.max(0, p.rattleTimer - dt);
        const shakeAmt = p.rattleTimer * 0.32;
        p.mesh.rotation.set(
          Math.sin(tSec * 45) * shakeAmt,
          p.rotationY,
          Math.cos(tSec * 40) * shakeAmt
        );
      }

      // Check player suction & swallow OR tactile solid bump when too big
      if (canSwallowProp(effectiveRadius, p.category)) {
        const pull = computeSuctionPull(p.x, p.z, this.playerX, this.playerZ, effectiveRadius, magnetOn, feverOn);
        if (pull.pulling) {
          p.x += pull.vx * dt;
          p.z += pull.vz * dt;
          const dx = this.playerX - p.x;
          const dz = this.playerZ - p.z;
          const lean = Math.min(0.45, (1 - pull.dist / (effectiveRadius * 1.6 + 0.1)) * 0.55);
          p.tiltX = THREE.MathUtils.damp(p.tiltX, (dz / (pull.dist + 0.01)) * lean, 12, dt);
          p.tiltZ = THREE.MathUtils.damp(p.tiltZ, -(dx / (pull.dist + 0.01)) * lean, 12, dt);
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.rotation.set(p.tiltX, p.rotationY, p.tiltZ);

          if (pull.dist < effectiveRadius * 0.78) {
            this.onPropSwallowedByPlayer(p);
            idleCounts[p.category] = Math.max(0, (idleCounts[p.category] ?? 1) - 1);
            if (areAllQuotasComplete(this.quotas)) {
              quotaJustCompleted = true;
            }
            continue;
          }
        }
      } else if (!p.isPatrol) {
        // Gentle physical resistance + prop rattle when bumping a structure still too large to eat
        const dx = this.playerX - p.x;
        const dz = this.playerZ - p.z;
        const dist = Math.hypot(dx, dz);
        const solidDist = effectiveRadius * 0.55 + PROP_SPECS[p.category].solidRadius;
        if (dist < solidDist && dist > 0.001) {
          const push = (solidDist - dist) * 0.65;
          this.playerX += (dx / dist) * push;
          this.playerZ += (dz / dist) * push;
          p.rattleTimer = 0.22;
          if (this.bumpSoundCooldown <= 0) {
            this.sound.playBump();
            this.bumpSoundCooldown = 0.38;
          }
        }
      }

      // Check rival suction & swallow (with quota-protection guard)
      if (
        this.rivalAlive &&
        canSwallowProp(this.rivalRadius, p.category) &&
        canRivalSwallowCategory(p.category, this.quotas, idleCounts[p.category] ?? 0)
      ) {
        const rPull = computeSuctionPull(p.x, p.z, this.rivalX, this.rivalZ, this.rivalRadius, false, false);
        if (rPull.pulling && rPull.dist < this.rivalRadius * 0.72) {
          p.state = 'falling';
          p.swallowedBy = 'rival';
          p.fallProgress = 0;
          idleCounts[p.category] = Math.max(0, (idleCounts[p.category] ?? 1) - 1);
          const shadow = p.mesh.getObjectByName('contactShadow');
          if (shadow) shadow.visible = false;
          this.rivalMass += PROP_SPECS[p.category].mass * 0.65;
          this.rivalRadius = radiusFromMass(this.rivalStartRadius, this.rivalMass);
        }
      }
    }

    // Check victory (or Endless Frenzy Wave Clear!)
    if (quotaJustCompleted && !this.pendingOutcome) {
      if (stage.isEndless) {
        this.endlessWave += 1;
        this.score += 1200;
        this.runCoins += 140;
        this.timeLeft = Math.min(this.totalTime + 20, this.timeLeft + 15);
        this.quotas = createInitialQuotas(this.stageIndex);
        // Respawn swallowed props for continuous high-score frenzy
        for (let i = 0; i < this.props.length; i++) {
          const pr = this.props[i];
          if (pr.state !== 'idle') {
            pr.state = 'idle';
            pr.y = 0;
            pr.fallProgress = 0;
            pr.tiltX = 0;
            pr.tiltZ = 0;
            pr.mesh.visible = true;
            pr.mesh.position.set(pr.x, 0, pr.z);
            pr.mesh.rotation.set(0, pr.rotationY, 0);
            pr.mesh.scale.setScalar(pr.baseScale);
            const shadow = pr.mesh.getObjectByName('contactShadow');
            if (shadow) shadow.visible = true;
          }
        }
        this.sound.playLevelUp();
        this.shockwaveProgress = 0;
        this.spawnParticles(this.playerX, 1.0, this.playerZ, 28, '#FACC15');
        this.triggerCallout(`WAVE ${this.endlessWave}! +15s & +140 COINS`);
        this.emitHudNow();
      } else {
        this.sound.playVictory();
        this.triggerCallout('STAGE CLEAR!');
        this.shockwaveProgress = 0;
        this.spawnParticles(this.playerX, 1.2, this.playerZ, 28, '#FACC15');
        this.pendingOutcome = 'victory';
        this.endBeatTimer = 0.55;
        this.emitHudNow();
        return;
      }
    }

    // 7. Particles, crater rings, camera follow & zero-GC overlay telemetry
    this.updateParticles(dt);
    this.updateCraterVisuals(dt, tSec);
    this.updateGameplayCamera(dt);
    this.emitOverlayTelemetry(effectiveRadius);

    // Throttled HUD sync (~8 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.125) {
      this.hudEmitAccum = 0;
      this.emitHudNow();
    }
  }

  private emitOverlayTelemetry(effectiveRadius: number): void {
    const cb = this.callbacks.onOverlayTelemetry;
    if (!cb) return;

    const t = this.telemetryScratch;
    t.thumbActive = this.pointerActive && this.phase === 'playing';
    t.thumbOriginX = this.pointerOriginX;
    t.thumbOriginY = this.pointerOriginY;
    t.thumbCurrentX = this.pointerCurrentX;
    t.thumbCurrentY = this.pointerCurrentY;

    // Project nearest remaining swallowable quota prop when off-screen so player never hunts blindly
    t.targetVisible = false;
    if (this.phase === 'playing') {
      let bestProp: LiveProp | null = null;
      let bestDistSq = Infinity;
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (p.state !== 'idle') continue;
        if (!canSwallowProp(effectiveRadius, p.category)) continue;
        const q = this.quotas.find((item) => item.category === p.category && item.current < item.target);
        if (!q) continue;
        const dx = p.x - this.playerX;
        const dz = p.z - this.playerZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestProp = p;
        }
      }

      if (bestProp && bestDistSq > 110) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        _vec3.set(bestProp.x, 1.2, bestProp.z).project(this.camera);
        // Only treat as on-screen if inside NDC bounds
        const onScreen =
          _vec3.z >= -1 &&
          _vec3.z <= 1 &&
          Math.abs(_vec3.x) < 0.86 &&
          Math.abs(_vec3.y) < 0.8;

        if (!onScreen) {
          let nx = _vec3.x;
          let ny = -_vec3.y;
          if (_vec3.z > 1) {
            nx = -nx;
            ny = -ny;
          }
          const angle = Math.atan2(ny, nx);
          const marginX = Math.max(46, w * 0.08);
          const marginY = Math.max(92, h * 0.14);
          const halfW = w * 0.5 - marginX;
          const halfH = h * 0.5 - marginY;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const scaleX = Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : Infinity;
          const scaleY = Math.abs(sin) > 0.001 ? halfH / Math.abs(sin) : Infinity;
          const distEdge = Math.min(scaleX, scaleY);

          t.targetVisible = true;
          t.targetX = w * 0.5 + cos * distEdge;
          t.targetY = h * 0.5 + sin * distEdge;
          t.targetAngleRad = angle;
          t.targetLabel = PROP_SPECS[bestProp.category].label;
        }
      }
    }

    cb(t);
  }

  private updateRivalCrater(dt: number, tSec: number, arenaRadius: number, playerRadius: number): void {
    // Count idle props per category for rival targeting guard
    const idleCounts: Partial<Record<PropCategory, number>> = {};
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.state === 'idle') idleCounts[p.category] = (idleCounts[p.category] ?? 0) + 1;
    }

    // Find nearest swallowable prop for the rival (respecting quota protection)
    let nearest: { x: number; z: number } | null = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.state !== 'idle') continue;
      if (!canSwallowProp(this.rivalRadius, p.category)) continue;
      if (!canRivalSwallowCategory(p.category, this.quotas, idleCounts[p.category] ?? 0)) continue;
      const dx = p.x - this.rivalX;
      const dz = p.z - this.rivalZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = { x: p.x, z: p.z };
      }
    }

    const steer = computeRivalSteering({
      rivalX: this.rivalX,
      rivalZ: this.rivalZ,
      rivalRadius: this.rivalRadius,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerRadius,
      arenaRadius,
      nearestTarget: nearest,
    });

    const rivalSpeed = steer.mode === 'flee' ? 8.2 : 6.4;
    this.rivalX += steer.dirX * rivalSpeed * dt;
    this.rivalZ += steer.dirZ * rivalSpeed * dt;
    this.rivalCrater.group.position.set(this.rivalX, 0, this.rivalZ);
    this.rivalCrater.setRadius(this.rivalRadius);
    this.rivalCrater.updateVisuals(tSec, dt, false, false);

    // Can player swallow the rival crater?
    const dist = Math.hypot(this.playerX - this.rivalX, this.playerZ - this.rivalZ);
    if (playerRadius > this.rivalRadius * 1.08 && dist < playerRadius * 0.85) {
      this.rivalAlive = false;
      this.rivalCrater.group.visible = false;
      this.rivalsSwallowedInRun += 1;
      this.gainedMass += 26;
      this.baseRadius = radiusFromMass(this.startRadius, this.gainedMass);
      this.score += 750;
      this.runCoins += 85;
      this.sound.playLevelUp();
      this.hitstopTimer = 0.055;
      this.trauma = Math.min(1, this.trauma + 0.6);
      this.shockwaveProgress = 0;
      this.spawnParticles(this.rivalX, 0.8, this.rivalZ, 28, '#F43F5E');
      this.triggerCallout('RIVAL SWALLOWED! +85 COINS');
      this.emitHudNow();
    }
  }

  private onPropSwallowedByPlayer(prop: LiveProp): void {
    prop.state = 'falling';
    prop.swallowedBy = 'player';
    prop.fallProgress = 0;
    const shadow = prop.mesh.getObjectByName('contactShadow');
    if (shadow) shadow.visible = false;

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = COMBO_WINDOW_SEC;
    this.swallowedCount += 1;

    const wasFever = this.feverTimer > 0;
    if (this.combo >= FEVER_COMBO_THRESHOLD && !wasFever) {
      this.feverTimer = FEVER_DURATION_SEC;
      this.sound.playFever();
      this.shockwaveProgress = 0;
      this.fovKick = 5.0;
      this.triggerCallout('VORTEX FEVER! 1.5× SCORE');
    } else if (wasFever) {
      this.feverTimer = Math.min(FEVER_DURATION_SEC, this.feverTimer + 0.35);
    }

    const reward = computeSwallowReward(prop.category, this.combo, this.feverTimer > 0);
    this.score += reward.score;
    this.runCoins += reward.coins;
    this.gainedMass += reward.mass;

    const prevLevel = this.craterLevel;
    this.baseRadius = radiusFromMass(this.startRadius, this.gainedMass);
    const nextLevelInfo = getCraterLevelInfo(this.baseRadius);
    this.craterLevel = nextLevelInfo.level;

    this.quotas = applyQuotaSwallow(this.quotas, prop.category);

    // Weight-scaled juice (sound, particles, camera shake, hitstop)
    const spec = PROP_SPECS[prop.category];
    this.sound.playSwallow(this.combo, reward.mass);
    const isHeavy = reward.mass >= 7.5;
    this.spawnParticles(
      this.playerX,
      0.25,
      this.playerZ,
      isHeavy ? 16 : 6,
      spec.accentHex
    );

    if (isHeavy) {
      this.hitstopTimer = reward.mass >= 20 ? 0.05 : 0.028;
      this.trauma = Math.min(1, this.trauma + (reward.mass >= 20 ? 0.52 : 0.28));
      this.fovKick = Math.min(7, this.fovKick + (reward.mass >= 20 ? 4.2 : 2.0));
      this.shockwaveProgress = 0;
    }

    if (this.craterLevel > prevLevel) {
      this.sound.playLevelUp();
      this.shockwaveProgress = 0;
      this.fovKick = 5.5;
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.spawnParticles(this.playerX, 0.5, this.playerZ, 22, '#FACC15');
      this.triggerCallout(`CRATER TIER ${this.craterLevel}!`);
    }

    this.emitHudNow();
  }

  private updateCraterVisuals(dt: number, tSec: number): void {
    const feverOn = this.feverTimer > 0;
    const magOn = this.activeBoosters.magnet > 0;
    this.playerCrater.updateVisuals(tSec, dt, feverOn, magOn);

    // Keep rival shader alive on title screen preview too
    if (this.rivalCrater.group.visible && this.phase !== 'playing') {
      this.rivalCrater.updateVisuals(tSec, dt, false, false);
    }

    // Magnet visual field ring
    this.playerCrater.magnetRing.visible = magOn;
    if (magOn) {
      const wave = (tSec * 1.9) % 1;
      const s = 1.15 - wave * 0.5;
      this.playerCrater.magnetRing.scale.set(s, s, 1);
      (this.playerCrater.magnetRing.material as THREE.MeshBasicMaterial).opacity = Math.sin(wave * Math.PI) * 0.65;
    }

    // Shockwave burst ring
    if (this.shockwaveProgress < 1) {
      this.shockwaveProgress = Math.min(1, this.shockwaveProgress + dt * 2.4);
      const scale = 1.0 + this.shockwaveProgress * 1.85;
      this.playerCrater.shockwaveRing.scale.set(scale, scale, 1);
      (this.playerCrater.shockwaveRing.material as THREE.MeshBasicMaterial).opacity =
        (1 - this.shockwaveProgress) * 0.85;
    } else {
      (this.playerCrater.shockwaveRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  private updateParticles(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 16.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += dt * 7;
      p.ry += dt * 6;
      const fade = 1 - p.age / p.life;
      const s = p.size * fade;
      _vec3.set(p.x, Math.max(0.05, p.y), p.z);
      _euler.set(p.rx, p.ry, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updateGameplayCamera(dt: number): void {
    // Dynamic zoom-out proportional to crater radius + portrait aspect compensation
    const portraitScale = this.camera.aspect < 0.9 ? Math.min(1.85, 0.95 / Math.max(0.42, this.camera.aspect)) : 1.0;
    const zoom = (1.0 + Math.max(0, this.displayRadius - 1.55) * 0.28) * portraitScale;
    const desiredX = this.playerX;
    const desiredY = 17.5 * zoom;
    const desiredZ = this.playerZ + 18.5 * zoom;

    const k = 1 - Math.exp(-6.5 * dt);
    this.camera.position.x += (desiredX - this.camera.position.x) * k;
    this.camera.position.y += (desiredY - this.camera.position.y) * k;
    this.camera.position.z += (desiredZ - this.camera.position.z) * k;

    // Trauma-squared micro camera shake & FOV kick
    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    const shake = this.trauma * this.trauma * 0.85;
    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake;

    _vec3B.set(this.playerX + shakeX, 0.2 + shakeY, this.playerZ - 1.6);
    this.camera.lookAt(_vec3B);

    this.fovKick = THREE.MathUtils.damp(this.fovKick, 0, 7, dt);
    const targetFov = 46 + this.fovKick;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private finalizeRun(outcome: Exclude<GameOutcome, null>): void {
    this.pendingOutcome = null;
    this.phase = 'gameover';
    this.outcome = outcome;
    document.body.dataset.state = 'gameover';
    this.clearInputs();

    const stage = STAGES[this.stageIndex];
    const stars = outcome === 'victory' ? computeStarRating(this.timeLeft, this.totalTime) : 0;
    const bonusCoins = outcome === 'victory' ? stage.completionBonusCoins + stars * 25 : 0;
    const totalEarned = this.runCoins + bonusCoins;
    const isNewBest = this.score > this.profile.bestScore;
    const nextBest = Math.max(this.score, this.profile.bestScore);

    this.profile.coins += totalEarned;
    this.profile.bestScore = nextBest;

    this.callbacks.onProfileDelta({
      coinsDelta: totalEarned,
      bestScore: isNewBest ? nextBest : undefined,
      stageCleared: outcome === 'victory' ? { stageIndex: this.stageIndex, stars } : undefined,
      statsDelta: {
        swallowedDelta: this.swallowedCount,
        rivalsDelta: this.rivalsSwallowedInRun,
        bestCombo: this.maxCombo,
        runsDelta: 1,
      },
    });

    const summary: RunSummary = {
      outcome,
      stageIndex: this.stageIndex,
      stageName: stage.name,
      biome: stage.biome,
      isEndless: Boolean(stage.isEndless),
      score: this.score,
      bestScore: nextBest,
      isNewBest,
      runCoins: this.runCoins,
      bonusCoins,
      stars,
      timeRemaining: Math.max(0, Math.round(this.timeLeft)),
      clearTimeSec: Math.max(1, Math.round(this.elapsedInRun)),
      swallowedCount: this.swallowedCount,
      maxCombo: this.maxCombo,
      quotas: this.quotas.map((q) => ({ ...q })),
      doubledClaimed: false,
      revivedOnce: this.revivedOnce,
    };

    this.emitHudNow();
    this.callbacks.onRunEnd(summary);
  }

  private emitHudNow(): void {
    const stage = STAGES[this.stageIndex];
    const lvl = getCraterLevelInfo(this.baseRadius);
    this.callbacks.onHudUpdate({
      phase: this.phase,
      outcome: this.outcome,
      stageIndex: this.stageIndex,
      stageName: stage.name,
      biome: stage.biome,
      isEndless: Boolean(stage.isEndless),
      score: this.score,
      runCoins: this.runCoins,
      totalCoins: this.profile.coins,
      timeLeft: this.timeLeft,
      maxTime: this.totalTime,
      craterLevel: lvl.level,
      levelProgress: lvl.progress,
      craterRadius: this.getEffectivePlayerRadius(),
      combo: this.combo,
      maxCombo: this.maxCombo,
      feverTimer: this.feverTimer,
      swallowedCount: this.swallowedCount,
      quotas: this.quotas.map((q) => ({ ...q })),
      boosters: { ...this.profile.boosters },
      activeBoosters: { ...this.activeBoosters },
      stunTimer: this.stunTimer,
      rivalAlive: this.rivalAlive,
      rivalRadius: this.rivalRadius,
      calloutText: this.calloutText,
      calloutId: this.calloutId,
    });
  }

  private clearInputs(): void {
    this.keys.clear();
    this.pointerActive = false;
    this.pointerDirX = 0;
    this.pointerDirZ = 0;
    if (this.callbacks.onOverlayTelemetry) {
      this.telemetryScratch.thumbActive = false;
      this.telemetryScratch.targetVisible = false;
      this.callbacks.onOverlayTelemetry(this.telemetryScratch);
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat || this.modalBlocked) return;
    this.keys.add(e.code);

    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startRun(this.stageIndex);
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') {
        e.preventDefault();
        this.setPaused(true);
      } else if (this.phase === 'paused') {
        e.preventDefault();
        this.setPaused(false);
      }
      return;
    }

    if (e.code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      e.preventDefault();
      this.startRun(this.stageIndex);
      return;
    }

    if (this.phase === 'playing') {
      if (e.code === 'Digit1') this.activateBooster('magnet');
      if (e.code === 'Digit2') this.activateBooster('freeze');
      if (e.code === 'Digit3') this.activateBooster('grow');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.modalBlocked) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.sound.unlock();
    this.pointerActive = true;
    this.pointerOriginX = e.clientX;
    this.pointerOriginY = e.clientY;
    this.pointerCurrentX = e.clientX;
    this.pointerCurrentY = e.clientY;
    this.pointerDirX = 0;
    this.pointerDirZ = 0;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive || this.phase !== 'playing') return;
    this.pointerCurrentX = e.clientX;
    this.pointerCurrentY = e.clientY;
    const dx = e.clientX - this.pointerOriginX;
    const dy = e.clientY - this.pointerOriginY;
    const maxDrag = 64;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      this.pointerDirX = 0;
      this.pointerDirZ = 0;
      return;
    }
    const mag = Math.min(1, dist / maxDrag);
    this.pointerDirX = (dx / dist) * mag;
    this.pointerDirZ = (dy / dist) * mag;

    // Soft floating thumbstick recentering so long drags reverse direction immediately
    if (dist > maxDrag * 1.45) {
      this.pointerOriginX = e.clientX - (dx / dist) * maxDrag;
      this.pointerOriginY = e.clientY - (dy / dist) * maxDrag;
    }
  };

  private onPointerUp = (): void => {
    this.pointerActive = false;
    this.pointerDirX = 0;
    this.pointerDirZ = 0;
    if (this.callbacks.onOverlayTelemetry) {
      this.telemetryScratch.thumbActive = false;
      this.callbacks.onOverlayTelemetry(this.telemetryScratch);
    }
  };

  private onWindowBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
      if (this.phase === 'playing') {
        this.setPaused(true);
      }
    }
  };

  private handleResize = (): void => {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.handleResize);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  public dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('webglcontextlost', this.contextLostHandler);

    this.resizeObserver?.disconnect();
    if (this.worldDispose) {
      this.worldDispose();
      this.worldDispose = null;
    }
    for (let i = 0; i < this.bombs.length; i++) {
      this.bombs[i].rig.dispose();
    }
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.models.dispose();
    this.textures.dispose();
    this.pmremEnvTexture.dispose();
    this.sound.dispose();
    this.renderer.dispose();
  }
}
