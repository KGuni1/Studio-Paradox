import * as THREE from 'three';
import { BIOME_THEMES, CRATER_SKINS } from './stages';
import type { ProceduralTextureSet } from './textures';
import type { BiomeId, CraterSkinId, PropCategory, StageConfig } from './types';

export interface CraterRig {
  group: THREE.Group;
  rimMesh: THREE.Mesh;
  chevronRing: THREE.Mesh;
  auraRing: THREE.Mesh;
  shockwaveRing: THREE.Mesh;
  magnetRing: THREE.Mesh;
  pitMesh: THREE.Mesh;
  orbitGroup: THREE.Group;
  setRadius: (radius: number) => void;
  applySkin: (skinId: CraterSkinId, textures: ProceduralTextureSet) => void;
  updateVisuals: (timeSec: number, dt: number, feverActive: boolean, magnetActive: boolean) => void;
}

export interface BombRig {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  fuseTip: THREE.Mesh;
  dispose: () => void;
}

export interface ModelLibrary {
  createPropMesh: (
    category: PropCategory,
    variant: number,
    shadowTexture: THREE.Texture,
    biome: BiomeId
  ) => THREE.Group;
  createCraterRig: (isRival: boolean, textures: ProceduralTextureSet) => CraterRig;
  createBombRig: () => BombRig;
  createIslandEnvironment: (stage: StageConfig, textures: ProceduralTextureSet) => {
    group: THREE.Group;
    waterMesh: THREE.Mesh;
    foamRing: THREE.Mesh;
    boats: THREE.Group[];
    clouds: THREE.Group[];
    dispose: () => void;
  };
  dispose: () => void;
}

const CAR_PALETTES = [0x2563eb, 0xdc2626, 0x0f766e, 0xd97706];
const VAN_PALETTES = [0xea580c, 0x0284c7, 0x15803d, 0xbe185d];
const UMBRELLA_PALETTES = [0xe11d48, 0x0284c7, 0xd97706, 0x0d9488];

const BLACK_HOLE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BLACK_HOLE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorHot;
  uniform vec3 uColorOuter;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x);

    // 1. Pitch-black gravitational event horizon abyss (r < 0.56)
    float horizonEdge = smoothstep(0.51, 0.62, r);
    // Subtle dark-void depth swirl just inside the event horizon throat
    float innerAngle = angle + 4.8 * (0.62 - r) - uTime * 2.6;
    float innerWisps = (0.5 + 0.5 * sin(innerAngle * 4.0)) * smoothstep(0.18, 0.58, r) * (1.0 - horizonEdge);

    // 2. Razor-bright gravitational photon ring right at the lip (r ~ 0.60 - 0.72)
    float photonRing = exp(-pow((r - 0.635) * 16.5, 2.0));
    float shimmer = 0.82 + 0.18 * sin(angle * 7.0 - uTime * 5.2 + r * 12.0);
    float photonHot = photonRing * shimmer * (1.05 + 0.45 * uIntensity);

    // 3. Swirling logarithmic accretion disk arms spiraling inward (r ~ 0.60 - 0.96)
    float spiralCoord = angle * 3.0 + log(max(r, 0.05)) * 8.5 - uTime * (3.2 + 1.8 * uIntensity);
    float swirl1 = 0.5 + 0.5 * sin(spiralCoord);
    float swirl2 = 0.5 + 0.5 * sin(spiralCoord * 2.0 - uTime * 2.1 + 1.7);
    float turb = noise(vec2(angle * 2.5 + uTime * 0.6, r * 9.0 - uTime * 1.4));
    float diskMask = smoothstep(0.57, 0.67, r) * (1.0 - smoothstep(0.79, 0.99, r));
    float filaments = (swirl1 * 0.62 + swirl2 * 0.38) * (0.55 + 0.65 * turb) * diskMask;

    // 4. Outer darkened gravitational scorched depression collar so hole feels recessed in ground
    float shadowCollar = smoothstep(0.58, 0.74, r) * (1.0 - smoothstep(0.84, 1.0, r));

    vec3 col = vec3(0.01, 0.015, 0.028);
    col += uColorPrimary * innerWisps * 0.16;
    col = mix(col, vec3(0.02, 0.025, 0.04), shadowCollar * 0.82);
    col += mix(uColorOuter, uColorPrimary, swirl1) * filaments * (1.15 + 0.55 * uIntensity);
    col += mix(uColorPrimary, uColorHot, 0.72) * photonHot * 1.15;

    // Alpha: fully opaque inside event horizon & inner rim, buttery smooth radial feather outside
    float edgeFeather = 1.0 - smoothstep(0.82, 0.99, r);
    float coreAlpha = 1.0 - smoothstep(0.66, 0.92, r);
    float outerAlpha = clamp(shadowCollar * 0.62 + filaments * 0.95 + photonHot * 0.95, 0.0, 1.0);
    float alpha = clamp(max(coreAlpha, outerAlpha) * edgeFeather, 0.0, 1.0);

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createModelLibrary(): ModelLibrary {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared materials with natural earthy & architectural PBR contrast
  const matWood = trackMat(new THREE.MeshStandardMaterial({ color: 0xa6703d, roughness: 0.84, metalness: 0.03 }));
  const matWoodDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4222, roughness: 0.88, metalness: 0.04 }));
  const matBark = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3e28, roughness: 0.92, metalness: 0.02 }));
  const matSakuraBark = trackMat(new THREE.MeshStandardMaterial({ color: 0x473335, roughness: 0.9, metalness: 0.02 }));
  const matPalmTrunk = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f6b46, roughness: 0.9, metalness: 0.02 }));
  const matMetalDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.36, metalness: 0.72 }));
  const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.28, metalness: 0.84 }));
  const matChrome = trackMat(new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.18, metalness: 0.88 }));
  const matGlass = trackMat(new THREE.MeshStandardMaterial({ color: 0x6bb7d8, roughness: 0.12, metalness: 0.38 }));
  const matTwilightWindow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffefc2,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  const matRubber = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b2129, roughness: 0.92, metalness: 0.02 }));
  const matWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5f5f2, roughness: 0.72, metalness: 0.03 }));
  const matSnow = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f7fc, roughness: 0.82, metalness: 0.02 }));
  const matStone = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4ccbe, roughness: 0.88, metalness: 0.02 }));
  const matStoneDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f877b, roughness: 0.91, metalness: 0.03 }));
  const matSandstone = trackMat(new THREE.MeshStandardMaterial({ color: 0xdab98a, roughness: 0.9, metalness: 0.02 }));
  const matOrangeCone = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.44, metalness: 0.04 }));
  const matLanternGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.0,
      roughness: 0.22,
      metalness: 0.08,
    })
  );
  const matHeadlight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    })
  );
  const matTaillight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    })
  );
  const matCopperRoof = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a7d6d, roughness: 0.4, metalness: 0.56 }));
  const matCrimsonPagoda = trackMat(new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.58, metalness: 0.12 }));
  const matSlateRoof = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4958, roughness: 0.72, metalness: 0.12 }));
  const matCloud = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
    })
  );

  const carMats = CAR_PALETTES.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, metalness: 0.48 }))
  );
  const vanMats = VAN_PALETTES.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.32 }))
  );
  const umbrellaMats = UMBRELLA_PALETTES.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.76, metalness: 0.03 }))
  );

  // Biome-specific natural architecture palettes
  const biomeHouseWalls: Record<BiomeId, THREE.MeshStandardMaterial[]> = {
    harbor: [0xf5ebd6, 0xf3dfd0, 0xe8eff2, 0xf2e6d0].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, metalness: 0.02 }))
    ),
    alpine: [0xd9cbb8, 0xc9b498, 0xe5e7eb, 0xb89c7a].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0.02 }))
    ),
    desert: [0xe6c99f, 0xdcb482, 0xebd7b7, 0xd1a371].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.02 }))
    ),
    sakura: [0xece4e1, 0xdcd5db, 0xf3e8e6, 0xd2cad4].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.84, metalness: 0.02 }))
    ),
  };

  const biomeHouseRoofs: Record<BiomeId, THREE.MeshStandardMaterial[]> = {
    harbor: [0xb84a27, 0xa83226, 0x226d61, 0x9b4520].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.05 }))
    ),
    alpine: [0x3d4d5c, 0x5c3d2e, 0x2d4a53, 0x4b5563].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.06 }))
    ),
    desert: [0xb45309, 0x9a3412, 0x0f766e, 0x92400e].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.84, metalness: 0.04 }))
    ),
    sakura: [0x374151, 0x881337, 0x312e81, 0x4b5563].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.14 }))
    ),
  };

  // Biome-specific natural foliage palettes
  const harborFoliageMats = [0x3c7a3e, 0x4d8b46, 0x2f6938, 0x59944c].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.02 }))
  );
  const alpineFoliageMats = [0x26543d, 0x1e4735, 0x2e6146, 0x1b3d2f].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, metalness: 0.02 }))
  );
  const palmFoliageMats = [0x4c8a36, 0x5f9c3f, 0x3f782f, 0x6ea644].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0.02 }))
  );
  const sakuraFoliageMats = [0xf7a8c4, 0xfbc2d5, 0xf48fb1, 0xfde2ec].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.02 }))
  );

  // Shared unit geometries (including organic dodecahedron for natural foliage puffs & boulders)
  const shadowCircleGeo = trackGeo(new THREE.CircleGeometry(1, 20));
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cylGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.5, 1, 10));
  const sphereGeo = trackGeo(new THREE.SphereGeometry(0.5, 14, 12));
  const puffGeo = trackGeo(new THREE.DodecahedronGeometry(0.5, 1));

  const pitchedRoofGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.56, 0);
    s.lineTo(0.56, 0);
    s.lineTo(0, 0.48);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.06,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    g.center();
    return trackGeo(g);
  })();

  const contactShadowMats = new WeakMap<THREE.Texture, THREE.MeshBasicMaterial>();
  const bombRingGeo = trackGeo(new THREE.RingGeometry(1.05, 1.38, 28));
  const bombFuseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    })
  );

  const addContactShadow = (parent: THREE.Group, radius: number, shadowTex: THREE.Texture) => {
    let mat = contactShadowMats.get(shadowTex);
    if (!mat) {
      mat = trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      contactShadowMats.set(shadowTex, mat);
    }
    const disc = new THREE.Mesh(shadowCircleGeo, mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    disc.scale.setScalar(radius);
    disc.name = 'contactShadow';
    parent.add(disc);
  };

  const addPart = (
    parent: THREE.Group,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    px: number,
    py: number,
    pz: number,
    sx = 1,
    sy = 1,
    sz = 1,
    rx = 0,
    ry = 0,
    rz = 0
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const createPropMesh = (
    category: PropCategory,
    variant: number,
    shadowTexture: THREE.Texture,
    biome: BiomeId
  ): THREE.Group => {
    const g = new THREE.Group();
    const v = Math.abs(variant) % 4;
    const isTwilight = Boolean(BIOME_THEMES[biome].isTwilight);
    const winMat = isTwilight ? matTwilightWindow : matGlass;

    switch (category) {
      case 'crate': {
        addContactShadow(g, 0.78, shadowTexture);
        addPart(g, boxGeo, matWood, 0, 0.42, 0, 0.84, 0.84, 0.84);
        addPart(g, boxGeo, matWoodDark, 0, 0.78, 0, 0.9, 0.12, 0.9);
        addPart(g, boxGeo, matWoodDark, 0, 0.06, 0, 0.9, 0.12, 0.9);
        addPart(g, boxGeo, matWoodDark, 0, 0.42, 0.42, 0.88, 0.11, 0.05, 0, 0, Math.PI / 4);
        addPart(g, boxGeo, matWoodDark, 0, 0.42, -0.42, 0.88, 0.11, 0.05, 0, 0, -Math.PI / 4);
        addPart(g, boxGeo, matMetalDark, 0.42, 0.78, 0.42, 0.14, 0.14, 0.14);
        addPart(g, boxGeo, matMetalDark, -0.42, 0.78, -0.42, 0.14, 0.14, 0.14);
        break;
      }

      case 'cone': {
        addContactShadow(g, 0.58, shadowTexture);
        addPart(g, boxGeo, matRubber, 0, 0.06, 0, 0.72, 0.12, 0.72);
        addPart(g, coneGeo, matOrangeCone, 0, 0.52, 0, 0.56, 0.88, 0.56);
        addPart(g, cylGeo, matWhite, 0, 0.46, 0, 0.36, 0.14, 0.36);
        addPart(g, cylGeo, matWhite, 0, 0.7, 0, 0.22, 0.11, 0.22);
        break;
      }

      case 'lamp': {
        addContactShadow(g, 0.65, shadowTexture);
        addPart(g, cylGeo, matStoneDark, 0, 0.16, 0, 0.52, 0.32, 0.52);
        addPart(g, cylGeo, matMetalDark, 0, 1.32, 0, 0.14, 2.08, 0.14);
        addPart(g, boxGeo, matMetalDark, 0.22, 2.34, 0, 0.52, 0.09, 0.09);
        addPart(g, sphereGeo, matLanternGlow, 0.44, 2.24, 0, 0.4, 0.44, 0.4);
        addPart(g, coneGeo, biome === 'sakura' ? matCrimsonPagoda : matBrass, 0.44, 2.52, 0, 0.46, 0.24, 0.46);
        break;
      }

      case 'umbrella': {
        addContactShadow(g, 1.35, shadowTexture);
        const canopyMat = umbrellaMats[v];
        addPart(g, cylGeo, matMetalDark, 0, 0.08, 0, 0.65, 0.16, 0.65);
        addPart(g, cylGeo, matBrass, 0, 1.05, 0, 0.1, 1.9, 0.1);
        addPart(g, cylGeo, matWhite, 0, 0.72, 0, 1.08, 0.08, 1.08);
        addPart(g, coneGeo, canopyMat, 0, 2.06, 0, 2.38, 0.64, 2.38);
        addPart(g, coneGeo, matWhite, 0, 2.18, 0, 1.45, 0.42, 1.45, 0, Math.PI / 10, 0);
        addPart(g, sphereGeo, matBrass, 0, 2.44, 0, 0.18, 0.18, 0.18);
        addPart(g, cylGeo, matWood, 0.72, 0.28, 0, 0.34, 0.52, 0.34);
        addPart(g, cylGeo, matWood, -0.72, 0.28, 0, 0.34, 0.52, 0.34);
        break;
      }

      case 'scooter': {
        addContactShadow(g, 1.15, shadowTexture);
        const bodyMat = carMats[(v + 2) % 4];
        addPart(g, cylGeo, matRubber, 0, 0.26, 0.62, 0.5, 0.18, 0.5, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, 0, 0.26, -0.58, 0.5, 0.18, 0.5, 0, 0, Math.PI / 2);
        addPart(g, boxGeo, bodyMat, 0, 0.34, 0, 0.44, 0.14, 1.1);
        addPart(g, boxGeo, bodyMat, 0, 0.58, -0.45, 0.56, 0.42, 0.66);
        addPart(g, boxGeo, matWoodDark, 0, 0.84, -0.38, 0.46, 0.14, 0.62);
        addPart(g, boxGeo, bodyMat, 0, 0.74, 0.52, 0.46, 0.72, 0.16, -0.18, 0, 0);
        addPart(g, cylGeo, matChrome, 0, 1.12, 0.48, 0.08, 0.78, 0.08, 0, 0, Math.PI / 2);
        addPart(g, sphereGeo, matHeadlight, 0, 1.12, 0.58, 0.22, 0.22, 0.18);
        break;
      }

      case 'tree': {
        addContactShadow(g, 1.7, shadowTexture);
        if (biome === 'desert') {
          // Natural curved Oasis Date Palm with segmented trunk & drooping radial fronds
          addPart(g, cylGeo, matPalmTrunk, 0, 0.35, 0, 0.62, 0.7, 0.62);
          addPart(g, cylGeo, matPalmTrunk, 0.08, 1.15, 0.04, 0.48, 1.0, 0.48, 0.05, 0, -0.09);
          addPart(g, cylGeo, matPalmTrunk, 0.22, 2.05, 0.08, 0.4, 1.0, 0.4, 0.06, 0, -0.12);
          addPart(g, cylGeo, matPalmTrunk, 0.34, 2.9, 0.12, 0.34, 0.85, 0.34, 0.04, 0, -0.08);
          const frondMat = palmFoliageMats[v];
          for (let f = 0; f < 6; f++) {
            const ang = (f / 6) * Math.PI * 2 + v * 0.35;
            const fx = 0.38 + Math.cos(ang) * 0.95;
            const fz = 0.14 + Math.sin(ang) * 0.95;
            addPart(g, puffGeo, frondMat, fx, 3.25, fz, 1.55, 0.28, 0.68, 0, -ang, -0.35);
          }
          addPart(g, puffGeo, palmFoliageMats[(v + 1) % 4], 0.38, 3.55, 0.14, 0.95, 0.55, 0.95);
        } else if (biome === 'alpine') {
          // Natural snow-dusted Alpine Mountain Spruce
          const pineMat = alpineFoliageMats[v];
          addPart(g, cylGeo, matBark, 0, 0.22, 0, 0.72, 0.44, 0.72);
          addPart(g, cylGeo, matBark, 0, 0.92, 0, 0.42, 1.25, 0.42);
          addPart(g, coneGeo, pineMat, 0, 1.9, 0, 2.45, 1.55, 2.45);
          addPart(g, coneGeo, matSnow, 0, 2.18, 0, 1.85, 0.62, 1.85, 0, 0.3, 0);
          addPart(g, coneGeo, pineMat, 0, 2.88, 0, 1.92, 1.4, 1.92, 0, 0.45, 0);
          addPart(g, coneGeo, matSnow, 0, 3.16, 0, 1.38, 0.54, 1.38, 0, 0.7, 0);
          addPart(g, coneGeo, pineMat, 0, 3.72, 0, 1.25, 1.15, 1.25, 0, 0.9, 0);
          addPart(g, coneGeo, matSnow, 0, 3.98, 0, 0.78, 0.45, 0.78);
        } else if (biome === 'sakura') {
          // Natural multi-puff Cherry Blossom tree with curved dark trunk
          const blossomA = sakuraFoliageMats[v];
          const blossomB = sakuraFoliageMats[(v + 1) % 4];
          addPart(g, cylGeo, matSakuraBark, 0, 0.24, 0, 0.72, 0.48, 0.72);
          addPart(g, cylGeo, matSakuraBark, 0.06, 1.15, 0, 0.42, 1.6, 0.42, 0, 0, -0.07);
          addPart(g, cylGeo, matSakuraBark, -0.35, 2.0, 0.2, 0.24, 0.9, 0.24, 0.25, 0, 0.48);
          addPart(g, cylGeo, matSakuraBark, 0.42, 2.05, -0.18, 0.24, 0.9, 0.24, -0.22, 0, -0.45);
          addPart(g, puffGeo, blossomA, 0, 2.95, 0, 2.15, 1.45, 2.15);
          addPart(g, puffGeo, blossomB, -0.78, 2.55, 0.42, 1.45, 1.15, 1.45);
          addPart(g, puffGeo, blossomB, 0.82, 2.65, -0.38, 1.48, 1.15, 1.48);
          addPart(g, puffGeo, blossomA, 0.12, 3.55, 0.18, 1.38, 1.05, 1.38);
        } else {
          // Natural Mediterranean broad-canopy Olive/Oak tree with multi-puff organic crown
          const leafA = harborFoliageMats[v];
          const leafB = harborFoliageMats[(v + 1) % 4];
          addPart(g, cylGeo, matBark, 0, 0.22, 0, 0.74, 0.44, 0.74);
          addPart(g, cylGeo, matBark, 0, 1.12, 0, 0.44, 1.55, 0.44);
          addPart(g, puffGeo, leafA, 0, 2.65, 0, 2.1, 1.55, 2.1);
          addPart(g, puffGeo, leafB, -0.72, 2.38, 0.45, 1.42, 1.15, 1.42);
          addPart(g, puffGeo, leafB, 0.76, 2.45, -0.36, 1.45, 1.18, 1.45);
          addPart(g, puffGeo, leafA, 0.15, 3.32, 0.12, 1.35, 1.08, 1.35);
        }
        break;
      }

      case 'car': {
        addContactShadow(g, 1.95, shadowTexture);
        const paint = carMats[v];
        addPart(g, boxGeo, paint, 0, 0.56, 0, 1.54, 0.54, 3.08);
        addPart(g, boxGeo, paint, 0, 1.03, -0.14, 1.32, 0.46, 1.62);
        addPart(g, boxGeo, matGlass, 0, 1.03, -0.13, 1.36, 0.35, 1.44);
        addPart(g, boxGeo, matChrome, 0, 0.36, 1.55, 1.48, 0.14, 0.12);
        addPart(g, boxGeo, matChrome, 0, 0.36, -1.55, 1.48, 0.14, 0.12);
        const wx = 0.79;
        const wz = 0.96;
        addPart(g, cylGeo, matRubber, wx, 0.3, wz, 0.62, 0.24, 0.62, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, -wx, 0.3, wz, 0.62, 0.24, 0.62, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, wx, 0.3, -wz, 0.62, 0.24, 0.62, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, -wx, 0.3, -wz, 0.62, 0.24, 0.62, 0, 0, Math.PI / 2);
        addPart(g, boxGeo, matHeadlight, 0.48, 0.58, 1.54, 0.28, 0.18, 0.08);
        addPart(g, boxGeo, matHeadlight, -0.48, 0.58, 1.54, 0.28, 0.18, 0.08);
        addPart(g, boxGeo, matTaillight, 0.48, 0.58, -1.54, 0.28, 0.16, 0.08);
        addPart(g, boxGeo, matTaillight, -0.48, 0.58, -1.54, 0.28, 0.16, 0.08);
        break;
      }

      case 'kiosk': {
        addContactShadow(g, 2.15, shadowTexture);
        const awningMat = umbrellaMats[v];
        addPart(g, boxGeo, matStone, 0, 0.12, 0, 2.8, 0.24, 2.2);
        addPart(g, boxGeo, matWood, 0, 0.64, 0.45, 2.55, 0.86, 1.0);
        addPart(g, boxGeo, matWoodDark, 0, 1.12, 0.45, 2.68, 0.12, 1.12);
        addPart(g, boxGeo, matWoodDark, -1.18, 1.35, -0.88, 0.14, 2.25, 0.14);
        addPart(g, boxGeo, matWoodDark, 1.18, 1.35, -0.88, 0.14, 2.25, 0.14);
        addPart(g, boxGeo, matWoodDark, -1.18, 1.35, 0.88, 0.14, 2.1, 0.14);
        addPart(g, boxGeo, matWoodDark, 1.18, 1.35, 0.88, 0.14, 2.1, 0.14);
        addPart(g, boxGeo, awningMat, 0, 2.48, 0, 2.95, 0.18, 2.45, 0.12, 0, 0);
        addPart(g, boxGeo, matWhite, 0, 2.52, 0, 1.0, 0.2, 2.47, 0.12, 0, 0);
        addPart(g, boxGeo, matOrangeCone, -0.65, 1.32, 0.45, 0.62, 0.34, 0.56);
        addPart(g, boxGeo, harborFoliageMats[0], 0.55, 1.32, 0.45, 0.62, 0.34, 0.56);
        break;
      }

      case 'van': {
        addContactShadow(g, 2.35, shadowTexture);
        const paint = vanMats[v];
        addPart(g, boxGeo, matWhite, 0, 1.24, -0.58, 1.88, 1.56, 2.48);
        addPart(g, boxGeo, paint, 0, 0.82, -0.58, 1.92, 0.54, 2.52);
        addPart(g, boxGeo, paint, 0, 0.96, 1.18, 1.78, 1.06, 1.18);
        addPart(g, boxGeo, matGlass, 0, 1.18, 1.48, 1.62, 0.52, 0.62);
        addPart(g, boxGeo, matMetalDark, 0, 2.1, -0.58, 1.52, 0.12, 1.95);
        addPart(g, boxGeo, matChrome, 0, 0.38, 1.82, 1.8, 0.16, 0.14);
        const wx = 0.96;
        addPart(g, cylGeo, matRubber, wx, 0.36, 1.18, 0.74, 0.26, 0.74, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, -wx, 0.36, 1.18, 0.74, 0.26, 0.74, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, wx, 0.36, -1.08, 0.74, 0.26, 0.74, 0, 0, Math.PI / 2);
        addPart(g, cylGeo, matRubber, -wx, 0.36, -1.08, 0.74, 0.26, 0.74, 0, 0, Math.PI / 2);
        addPart(g, boxGeo, matHeadlight, 0.62, 0.7, 1.79, 0.32, 0.2, 0.08);
        addPart(g, boxGeo, matHeadlight, -0.62, 0.7, 1.79, 0.32, 0.2, 0.08);
        break;
      }

      case 'house': {
        addContactShadow(g, 3.35, shadowTexture);
        const wall = biomeHouseWalls[biome][v];
        const roof = biomeHouseRoofs[biome][v];
        addPart(g, boxGeo, matStoneDark, 0, 0.22, 0, 4.18, 0.44, 3.68);
        addPart(g, boxGeo, wall, 0, 1.85, 0, 3.85, 2.86, 3.35);

        if (biome === 'desert') {
          // Flat sandstone terraced adobe villa with crenellated parapet & upper domelet
          addPart(g, boxGeo, wall, 0, 3.46, 0, 4.02, 0.38, 3.52);
          addPart(g, boxGeo, matSandstone, 0, 3.36, 0, 3.55, 0.14, 3.05);
          addPart(g, sphereGeo, roof, -0.85, 3.8, -0.45, 1.45, 1.1, 1.45);
        } else {
          addPart(g, pitchedRoofGeo, roof, 0, 4.05, 0, 3.92, 3.1, 3.48);
          if (biome === 'alpine') {
            // Crisp snow blanket along alpine chalet roof ridge
            addPart(g, pitchedRoofGeo, matSnow, 0, 4.16, 0, 3.72, 2.95, 3.38);
          }
          addPart(g, boxGeo, matStone, 1.1, 4.55, -0.6, 0.56, 1.25, 0.56);
        }

        // Front door + awning
        addPart(g, boxGeo, matWoodDark, 0, 0.96, 1.68, 0.84, 1.38, 0.14);
        addPart(g, boxGeo, roof, 0, 1.72, 1.88, 1.24, 0.16, 0.52, 0.24, 0, 0);
        // Framed windows (glow warmly in Sakura Twilight!)
        addPart(g, boxGeo, winMat, -1.05, 2.48, 1.69, 0.68, 0.78, 0.1);
        addPart(g, boxGeo, winMat, 1.05, 2.48, 1.69, 0.68, 0.78, 0.1);
        addPart(g, boxGeo, winMat, -1.94, 2.48, 0, 0.1, 0.78, 0.78);
        addPart(g, boxGeo, winMat, 1.94, 2.48, 0, 0.1, 0.78, 0.78);
        break;
      }

      case 'landmark': {
        addContactShadow(g, 4.15, shadowTexture);
        const wall = biomeHouseWalls[biome][v % 2];
        if (biome === 'sakura') {
          // Multi-tiered Japanese Sakura Pagoda Tower with warm lantern glow
          addPart(g, boxGeo, matStoneDark, 0, 0.45, 0, 4.6, 0.9, 4.6);
          addPart(g, boxGeo, wall, 0, 2.15, 0, 3.4, 2.5, 3.4);
          addPart(g, boxGeo, matCrimsonPagoda, 0, 3.55, 0, 4.4, 0.34, 4.4);
          addPart(g, boxGeo, wall, 0, 4.85, 0, 2.8, 2.3, 2.8);
          addPart(g, boxGeo, matCrimsonPagoda, 0, 6.15, 0, 3.8, 0.32, 3.8);
          addPart(g, boxGeo, matTwilightWindow, 0, 7.35, 0, 2.2, 2.1, 2.2);
          addPart(g, coneGeo, matSlateRoof, 0, 9.75, 0, 3.5, 2.8, 3.5, 0, Math.PI / 4, 0);
          addPart(g, cylGeo, matBrass, 0, 11.55, 0, 0.24, 1.4, 0.24);
        } else if (biome === 'desert') {
          // Golden Oasis Sun Obelisk & Gilded Dome Temple
          addPart(g, boxGeo, matSandstone, 0, 0.5, 0, 4.6, 1.0, 4.6);
          addPart(g, boxGeo, wall, 0, 3.6, 0, 3.3, 5.2, 3.3);
          addPart(g, boxGeo, matBrass, 0, 6.35, 0, 3.6, 0.32, 3.6);
          addPart(g, cylGeo, matLanternGlow, 0, 7.55, 0, 2.35, 2.1, 2.35);
          addPart(g, sphereGeo, matBrass, 0, 9.2, 0, 2.85, 2.4, 2.85);
          addPart(g, coneGeo, matBrass, 0, 11.0, 0, 0.72, 1.8, 0.72);
        } else {
          // Harbor / Alpine Iconic Clocktower & Spire
          addPart(g, boxGeo, matStoneDark, 0, 0.42, 0, 4.5, 0.84, 4.5);
          addPart(g, boxGeo, matStone, 0, 1.22, 0, 3.9, 0.8, 3.9);
          addPart(g, boxGeo, wall, 0, 4.4, 0, 3.15, 5.6, 3.15);
          addPart(g, boxGeo, matStoneDark, 0, 3.2, 0, 3.35, 0.26, 3.35);
          addPart(g, boxGeo, matStoneDark, 0, 6.2, 0, 3.45, 0.3, 3.45);
          addPart(g, boxGeo, matStone, 0, 7.25, 0, 3.85, 0.34, 3.85);
          addPart(g, cylGeo, matWhite, 0, 5.5, 1.6, 1.45, 0.12, 1.45, Math.PI / 2, 0, 0);
          addPart(g, cylGeo, matWhite, 0, 5.5, -1.6, 1.45, 0.12, 1.45, Math.PI / 2, 0, 0);
          addPart(g, cylGeo, matBrass, 0, 5.5, 1.67, 0.24, 0.08, 0.24, Math.PI / 2, 0, 0);
          addPart(g, cylGeo, matLanternGlow, 0, 8.2, 0, 2.05, 1.65, 2.05);
          addPart(
            g,
            coneGeo,
            biome === 'alpine' ? matSlateRoof : matCopperRoof,
            0,
            10.35,
            0,
            2.8,
            2.95,
            2.8
          );
          if (biome === 'alpine') {
            addPart(g, coneGeo, matSnow, 0, 11.15, 0, 1.55, 1.25, 1.55);
          }
          addPart(g, sphereGeo, matBrass, 0, 11.95, 0, 0.42, 0.42, 0.42);
        }
        break;
      }
    }

    return g;
  };

  const createCraterRig = (isRival: boolean, textures: ProceduralTextureSet): CraterRig => {
    const group = new THREE.Group();

    const defaultSpec = CRATER_SKINS.solar;
    const initPrimary = new THREE.Color(isRival ? '#F43F5E' : defaultSpec.rimHex);
    const initHot = new THREE.Color(isRival ? '#FFE4E6' : defaultSpec.chevronHighlight);
    const initOuter = new THREE.Color(isRival ? '#881337' : defaultSpec.emissiveHex);

    // 1. Opaque deep pitch-black abyssal throat disc (masks ground cleanly underneath)
    const pitGeo = trackGeo(new THREE.CircleGeometry(0.95, 42));
    const pitMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: isRival ? 0x130612 : 0x020307,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const pitMesh = new THREE.Mesh(pitGeo, pitMat);
    pitMesh.rotation.x = -Math.PI / 2;
    pitMesh.position.y = 0.036;
    group.add(pitMesh);

    // 2. Animated GLSL Swirling Accretion Disk + Photon Lensing Ring + Ground Distortion Collar
    const shaderUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColorPrimary: { value: initPrimary.clone() },
      uColorHot: { value: initHot.clone() },
      uColorOuter: { value: initOuter.clone() },
    };

    const vortexShaderMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: shaderUniforms,
        vertexShader: BLACK_HOLE_VERTEX_SHADER,
        fragmentShader: BLACK_HOLE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    );
    const vortexDiskGeo = trackGeo(new THREE.CircleGeometry(1.52, 48));
    const vortexDisk = new THREE.Mesh(vortexDiskGeo, vortexShaderMat);
    vortexDisk.rotation.x = -Math.PI / 2;
    vortexDisk.position.y = 0.052;
    group.add(vortexDisk);

    // 3. Sculpted inner beveled gravitational event-horizon lip torus
    const rimGeo = trackGeo(new THREE.TorusGeometry(0.98, 0.052, 14, 44));
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initPrimary,
        emissive: initOuter,
        emissiveIntensity: 0.72,
        roughness: 0.2,
        metalness: 0.8,
      })
    );
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.068;
    group.add(rimMesh);

    // 4. Subtle low-profile rotating energy chevron collar (accent ring)
    const chevGeo = trackGeo(new THREE.CylinderGeometry(1.06, 1.12, 0.055, 40, 1, true));
    const chevMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: isRival ? textures.rivalRing : textures.vortexRing,
        roughness: 0.35,
        metalness: 0.4,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      })
    );
    const chevronRing = new THREE.Mesh(chevGeo, chevMat);
    chevronRing.position.y = 0.056;
    group.add(chevronRing);

    // 5. Orbiting gravitational dust & luminous singularity motes hovering above the rim
    const orbitGroup = new THREE.Group();
    const moteMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initHot,
        transparent: true,
        opacity: 0.88,
      })
    );
    const moteCount = 12;
    for (let i = 0; i < moteCount; i++) {
      const ang = (i / moteCount) * Math.PI * 2;
      const rad = 1.04 + (i % 3) * 0.14;
      const mote = new THREE.Mesh(puffGeo, moteMat);
      const sz = 0.07 + (i % 3) * 0.032;
      mote.scale.set(sz * 1.4, sz * 0.65, sz);
      mote.position.set(Math.cos(ang) * rad, 0.12 + (i % 4) * 0.06, Math.sin(ang) * rad);
      mote.rotation.y = -ang;
      orbitGroup.add(mote);
    }
    group.add(orbitGroup);

    // 6. Soft feathered radial gravitational aura halo (uses radial shadow alpha so zero hard outer ring)
    const auraGeo = trackGeo(new THREE.CircleGeometry(1.62, 44));
    const auraMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        color: initPrimary,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    const auraRing = new THREE.Mesh(auraGeo, auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.028;
    group.add(auraRing);

    // 7. Magnet active ring (hidden unless magnet booster is active)
    const magGeo = trackGeo(new THREE.RingGeometry(2.15, 2.38, 40));
    const magMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    const magnetRing = new THREE.Mesh(magGeo, magMat);
    magnetRing.rotation.x = -Math.PI / 2;
    magnetRing.position.y = 0.036;
    magnetRing.visible = false;
    group.add(magnetRing);

    // 8. Expanding shockwave ring for level-ups & heavy swallows
    const shockGeo = trackGeo(new THREE.RingGeometry(0.94, 1.1, 40));
    const shockMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initHot,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const shockwaveRing = new THREE.Mesh(shockGeo, shockMat);
    shockwaveRing.rotation.x = -Math.PI / 2;
    shockwaveRing.position.y = 0.058;
    group.add(shockwaveRing);

    const setRadius = (radius: number) => {
      group.scale.set(radius, 1, radius);
    };

    const applySkin = (skinId: CraterSkinId, texSet: ProceduralTextureSet) => {
      if (isRival) return;
      const spec = CRATER_SKINS[skinId] ?? CRATER_SKINS.solar;
      rimMat.color.set(spec.rimHex);
      rimMat.emissive.set(spec.emissiveHex);
      chevMat.map = texSet.skinRings[skinId] ?? texSet.vortexRing;
      chevMat.needsUpdate = true;
      auraMat.color.set(spec.auraHex);
      shockMat.color.set(spec.chevronHighlight);
      moteMat.color.set(spec.chevronHighlight);
      shaderUniforms.uColorPrimary.value.set(spec.rimHex);
      shaderUniforms.uColorHot.value.set(spec.chevronHighlight);
      shaderUniforms.uColorOuter.value.set(spec.emissiveHex);
    };

    const updateVisuals = (
      timeSec: number,
      dt: number,
      feverActive: boolean,
      magnetActive: boolean
    ) => {
      shaderUniforms.uTime.value = timeSec;
      const targetIntensity = feverActive ? 1.0 : magnetActive ? 0.55 : 0.0;
      shaderUniforms.uIntensity.value +=
        (targetIntensity - shaderUniforms.uIntensity.value) * Math.min(1, dt * 6);
      const spinMult = feverActive ? 2.4 : magnetActive ? 1.65 : 1.0;
      chevronRing.rotation.y += dt * 1.45 * spinMult;
      orbitGroup.rotation.y -= dt * 2.35 * spinMult;
      orbitGroup.position.y = Math.sin(timeSec * 3.1) * 0.03;
      rimMat.emissiveIntensity = 0.65 + Math.sin(timeSec * 4.2) * 0.14 + targetIntensity * 0.45;
    };

    return {
      group,
      rimMesh,
      chevronRing,
      auraRing,
      shockwaveRing,
      magnetRing,
      pitMesh,
      orbitGroup,
      setRadius,
      applySkin,
      updateVisuals,
    };
  };

  const createBombRig = (): BombRig => {
    const group = new THREE.Group();

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(bombRingGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.035;
    group.add(ringMesh);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x991b1b,
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.72,
    });
    const coreMesh = addPart(group, sphereGeo, coreMat, 0, 0.64, 0, 1.24, 1.24, 1.24);
    addPart(group, cylGeo, matOrangeCone, 0, 0.64, 0, 1.28, 0.22, 1.28);
    addPart(group, cylGeo, matBrass, 0, 1.24, 0, 0.36, 0.26, 0.36);
    const fuseTip = addPart(group, sphereGeo, bombFuseMat, 0, 1.48, 0, 0.28, 0.28, 0.28);

    return {
      group,
      coreMesh,
      ringMesh,
      fuseTip,
      dispose: () => {
        ringMat.dispose();
        coreMat.dispose();
      },
    };
  };

  const createIslandEnvironment = (stage: StageConfig, textures: ProceduralTextureSet) => {
    const group = new THREE.Group();
    const r = stage.arenaRadius;
    const theme = BIOME_THEMES[stage.biome];
    const worldGeos: THREE.BufferGeometry[] = [];
    const worldMats: THREE.Material[] = [];
    const trackWorldGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      worldGeos.push(g);
      return g;
    };
    const trackWorldMat = <T extends THREE.Material>(m: T): T => {
      worldMats.push(m);
      return m;
    };

    // 1. Natural sunlit ocean surface with bump ripples & biome marine tint (wide enough to blend into horizon fog)
    const waterGeo = trackWorldGeo(new THREE.PlaneGeometry(680, 680));
    const waterMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        map: textures.waterColor,
        bumpMap: textures.waterBump,
        bumpScale: 0.08,
        color: new THREE.Color(theme.waterHex),
        roughness: 0.2,
        metalness: 0.16,
      })
    );
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -1.45;
    waterMesh.receiveShadow = true;
    group.add(waterMesh);

    // 2. Animated coastal shoreline sea-foam collar hugging the island base
    const foamGeo = trackWorldGeo(new THREE.RingGeometry(r + 3.2, r + 5.8, 56));
    const foamMat = trackWorldMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(theme.waterFoamHex),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    const foamRing = new THREE.Mesh(foamGeo, foamMat);
    foamRing.rotation.x = -Math.PI / 2;
    foamRing.position.y = -1.38;
    group.add(foamRing);

    // 3. Textured masonry coastal cliff / seawall base
    const islandGeo = trackWorldGeo(new THREE.CylinderGeometry(r + 1.15, r + 4.0, 2.25, 52));
    const islandMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        map: textures.seawallColor,
        color: new THREE.Color(theme.seawallHex),
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const islandMesh = new THREE.Mesh(islandGeo, islandMat);
    islandMesh.position.y = -1.14;
    islandMesh.receiveShadow = true;
    group.add(islandMesh);

    // 4. Playable natural stone plaza surface tinted cleanly by biome
    const plazaGeo = trackWorldGeo(new THREE.CircleGeometry(r + 0.6, 56));
    const plazaMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        map: textures.plazaColor,
        bumpMap: textures.plazaBump,
        bumpScale: 0.055,
        color: new THREE.Color(theme.groundTileHex),
        roughness: 0.84,
        metalness: 0.02,
      })
    );
    const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
    plazaMesh.rotation.x = -Math.PI / 2;
    plazaMesh.position.y = 0;
    plazaMesh.receiveShadow = true;
    group.add(plazaMesh);

    // 5. Natural Lush Park Grass Lawns nestled in the 4 outer city quadrants for organic warmth
    const grassMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        map: textures.grassColor,
        bumpMap: textures.grassBump,
        bumpScale: 0.04,
        color: new THREE.Color(theme.parkGrassHex),
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    const lawnSize = Math.max(9.5, r * 0.27);
    const lawnGeo = trackWorldGeo(new THREE.PlaneGeometry(lawnSize, lawnSize));
    const lawnOffset = 13 + 3.0 + lawnSize * 0.5;
    const lawnCorners: Array<[number, number]> = [
      [-lawnOffset, -lawnOffset],
      [lawnOffset, -lawnOffset],
      [-lawnOffset, lawnOffset],
      [lawnOffset, lawnOffset],
    ];
    lawnCorners.forEach(([lx, lz]) => {
      if (Math.hypot(lx, lz) + lawnSize * 0.55 < r - 0.8) {
        const lawn = new THREE.Mesh(lawnGeo, grassMat);
        lawn.rotation.x = -Math.PI / 2;
        lawn.position.set(lx, 0.012, lz);
        lawn.receiveShadow = true;
        group.add(lawn);
      }
    });

    // 6. Elevated stone harbor seawall parapet ring around the island rim
    const rimWallGeo = trackWorldGeo(new THREE.TorusGeometry(r + 0.55, 0.45, 12, 60));
    const rimWallMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme.groundBaseHex),
        roughness: 0.86,
        metalness: 0.03,
      })
    );
    const rimWall = new THREE.Mesh(rimWallGeo, rimWallMat);
    rimWall.rotation.x = Math.PI / 2;
    rimWall.position.y = 0.22;
    rimWall.receiveShadow = true;
    group.add(rimWall);

    // 7. Natural weathered asphalt cross-avenues with bump grain & crisp crosswalk intersections
    const roadLen = r * 1.48;
    const roadMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        map: textures.roadColor,
        bumpMap: textures.roadBump,
        bumpScale: 0.03,
        color: 0xffffff,
        roughness: 0.8,
        metalness: 0.04,
      })
    );
    const roadGeo = trackWorldGeo(new THREE.PlaneGeometry(5.2, roadLen));
    [-13, 13].forEach((x) => {
      const m = new THREE.Mesh(roadGeo, roadMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.022, 0);
      m.receiveShadow = true;
      group.add(m);
    });
    [-13, 13].forEach((z) => {
      const m = new THREE.Mesh(roadGeo, roadMat);
      m.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      m.position.set(0, 0.028, z);
      m.receiveShadow = true;
      group.add(m);
    });

    const interGeo = trackWorldGeo(new THREE.PlaneGeometry(5.32, 5.32));
    const interMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        map: textures.intersectionColor,
        bumpMap: textures.roadBump,
        bumpScale: 0.025,
        color: 0xffffff,
        roughness: 0.8,
        metalness: 0.04,
      })
    );
    [-13, 13].forEach((x) => {
      [-13, 13].forEach((z) => {
        const pad = new THREE.Mesh(interGeo, interMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(x, 0.032, z);
        pad.receiveShadow = true;
        group.add(pad);
      });
    });

    // 8. Central stone plaza medallion at spawn (0, 0)
    const compassGeo = trackWorldGeo(new THREE.RingGeometry(2.65, 3.25, 36));
    const compassMat = trackWorldMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme.seawallHex),
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const compass = new THREE.Mesh(compassGeo, compassMat);
    compass.rotation.x = -Math.PI / 2;
    compass.position.y = 0.016;
    compass.receiveShadow = true;
    group.add(compass);

    // 9. Wooden coastal piers + natural sculpted distant rocky islands with foliage/snow caps
    const pierAngles = [0.35, 2.25, 3.9, 5.45];
    pierAngles.forEach((ang) => {
      const pier = new THREE.Group();
      addPart(pier, boxGeo, matWood, 0, -0.35, 0, 3.4, 0.24, 9.5);
      addPart(pier, cylGeo, matWoodDark, -1.4, -0.95, 3.8, 0.34, 1.5, 0.34);
      addPart(pier, cylGeo, matWoodDark, 1.4, -0.95, 3.8, 0.34, 1.5, 0.34);
      addPart(pier, cylGeo, matWoodDark, -1.4, -0.95, -2.5, 0.34, 1.5, 0.34);
      addPart(pier, cylGeo, matWoodDark, 1.4, -0.95, -2.5, 0.34, 1.5, 0.34);
      const dist = r + 4.4;
      pier.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      pier.rotation.y = -ang + Math.PI / 2;
      group.add(pier);
    });

    const isletFoliage =
      stage.biome === 'alpine'
        ? matSnow
        : stage.biome === 'desert'
          ? matSandstone
          : stage.biome === 'sakura'
            ? sakuraFoliageMats[0]
            : harborFoliageMats[0];

    const isletSpecs = [
      { ang: -0.9, dist: r + 35, sx: 17, sy: 7.5, sz: 12 },
      { ang: -2.1, dist: r + 42, sx: 22, sy: 10.5, sz: 16 },
      { ang: 1.25, dist: r + 37, sx: 15, sy: 6.5, sz: 13 },
      { ang: 2.75, dist: r + 46, sx: 24, sy: 11.2, sz: 17 },
      { ang: -0.1, dist: r + 44, sx: 16, sy: 8.0, sz: 13 },
    ];
    isletSpecs.forEach((isl, idx) => {
      const rock = new THREE.Group();
      // Multi-boulder natural headland instead of a single geometric cone
      addPart(rock, puffGeo, islandMat, 0, isl.sy * 0.22 - 1.6, 0, isl.sx, isl.sy * 0.78, isl.sz, 0, idx * 0.7, 0);
      addPart(
        rock,
        puffGeo,
        islandMat,
        isl.sx * 0.28,
        isl.sy * 0.12 - 1.6,
        isl.sz * 0.18,
        isl.sx * 0.62,
        isl.sy * 0.56,
        isl.sz * 0.64,
        0,
        idx * 1.1,
        0
      );
      addPart(
        rock,
        puffGeo,
        isletFoliage,
        -isl.sx * 0.08,
        isl.sy * 0.45 - 1.1,
        0,
        isl.sx * 0.64,
        isl.sy * 0.44,
        isl.sz * 0.62,
        0,
        idx * 0.5,
        0
      );
      rock.position.set(Math.cos(isl.ang) * isl.dist, 0, Math.sin(isl.ang) * isl.dist);
      group.add(rock);
    });

    // 10. Ambient sailboats gently bobbing on the water
    const boats: THREE.Group[] = [];
    const boatAngles = [-1.45, -0.25, 1.15, 2.85, 4.35];
    boatAngles.forEach((ang, idx) => {
      const boat = new THREE.Group();
      addPart(boat, boxGeo, matWhite, 0, 0.25, 0, 1.45, 0.55, 3.4);
      addPart(boat, boxGeo, matWood, 0, 0.54, 0, 1.15, 0.12, 2.9);
      addPart(boat, cylGeo, matBrass, 0, 2.1, 0.2, 0.1, 3.2, 0.1);
      addPart(
        boat,
        coneGeo,
        idx % 2 === 0 ? matWhite : umbrellaMats[idx % 4],
        0,
        2.15,
        -0.28,
        0.14,
        2.6,
        1.75
      );
      const dist = r + 14 + (idx % 3) * 5.5;
      boat.position.set(Math.cos(ang) * dist, -1.42, Math.sin(ang) * dist);
      boat.rotation.y = -ang;
      boat.userData = { baseAngle: ang, dist, phase: idx * 1.3 };
      group.add(boat);
      boats.push(boat);
    });

    // 11. Soft multi-puff sunlit clouds drifting smoothly high across the sky
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const cloud = new THREE.Group();
      const ang = (i / 8) * Math.PI * 2 + 0.35;
      const dist = r + 38 + (i % 3) * 20;
      const y = 26 + (i % 3) * 5.5;
      const scale = 1.0 + (i % 3) * 0.32;
      const p1 = new THREE.Mesh(puffGeo, matCloud);
      p1.scale.set(8.5 * scale, 3.2 * scale, 5.5 * scale);
      const p2 = new THREE.Mesh(puffGeo, matCloud);
      p2.position.set(4.5 * scale, 0.6 * scale, 0.8 * scale);
      p2.scale.set(6.2 * scale, 2.6 * scale, 4.4 * scale);
      const p3 = new THREE.Mesh(puffGeo, matCloud);
      p3.position.set(-4.4 * scale, 0.4 * scale, -0.6 * scale);
      p3.scale.set(5.8 * scale, 2.4 * scale, 4.2 * scale);
      cloud.add(p1, p2, p3);
      cloud.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
      cloud.userData = { angle: ang, dist, baseY: y, speed: 0.008 + (i % 3) * 0.003 };
      group.add(cloud);
      clouds.push(cloud);
    }

    return {
      group,
      waterMesh,
      foamRing,
      boats,
      clouds,
      dispose: () => {
        worldGeos.forEach((g) => g.dispose());
        worldMats.forEach((m) => m.dispose());
      },
    };
  };

  return {
    createPropMesh,
    createCraterRig,
    createBombRig,
    createIslandEnvironment,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
