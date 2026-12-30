import * as THREE from 'three';
import { CRATER_SKINS } from './stages';
import type { CraterSkinId } from './types';

export interface ProceduralTextureSet {
  plazaColor: THREE.CanvasTexture;
  plazaBump: THREE.CanvasTexture;
  grassColor: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  seawallColor: THREE.CanvasTexture;
  roadColor: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  intersectionColor: THREE.CanvasTexture;
  waterColor: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  vortexRing: THREE.CanvasTexture;
  skinRings: Record<CraterSkinId, THREE.CanvasTexture>;
  rivalRing: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const plazaColor = buildPlazaColorTexture(maxAnisotropy);
  const plazaBump = buildPlazaBumpTexture(maxAnisotropy);
  const grassColor = buildGrassColorTexture(maxAnisotropy);
  const grassBump = buildGrassBumpTexture(maxAnisotropy);
  const seawallColor = buildSeawallTexture(maxAnisotropy);
  const roadColor = buildRoadTexture(maxAnisotropy);
  const roadBump = buildRoadBumpTexture(maxAnisotropy);
  const intersectionColor = buildIntersectionTexture(maxAnisotropy);
  const waterColor = buildWaterTexture(maxAnisotropy);
  const waterBump = buildWaterBumpTexture(maxAnisotropy);
  const contactShadow = buildContactShadowTexture();
  const skinRings: Record<CraterSkinId, THREE.CanvasTexture> = {
    solar: buildChevronRingTexture(CRATER_SKINS.solar.chevronPrimary, CRATER_SKINS.solar.chevronHighlight, '#1A2332'),
    cobalt: buildChevronRingTexture(CRATER_SKINS.cobalt.chevronPrimary, CRATER_SKINS.cobalt.chevronHighlight, '#0D1C31'),
    magma: buildChevronRingTexture(CRATER_SKINS.magma.chevronPrimary, CRATER_SKINS.magma.chevronHighlight, '#261111'),
    emerald: buildChevronRingTexture(CRATER_SKINS.emerald.chevronPrimary, CRATER_SKINS.emerald.chevronHighlight, '#0D241C'),
    nebula: buildChevronRingTexture(CRATER_SKINS.nebula.chevronPrimary, CRATER_SKINS.nebula.chevronHighlight, '#1B1130'),
    sakura: buildChevronRingTexture(CRATER_SKINS.sakura.chevronPrimary, CRATER_SKINS.sakura.chevronHighlight, '#281325'),
  };
  const vortexRing = skinRings.solar;
  const rivalRing = buildChevronRingTexture('#F43F5E', '#FFE4E6', '#1F1625');

  return {
    plazaColor,
    plazaBump,
    grassColor,
    grassBump,
    seawallColor,
    roadColor,
    roadBump,
    intersectionColor,
    waterColor,
    waterBump,
    contactShadow,
    vortexRing,
    skinRings,
    rivalRing,
    dispose: () => {
      plazaColor.dispose();
      plazaBump.dispose();
      grassColor.dispose();
      grassBump.dispose();
      seawallColor.dispose();
      roadColor.dispose();
      roadBump.dispose();
      intersectionColor.dispose();
      waterColor.dispose();
      waterBump.dispose();
      contactShadow.dispose();
      Object.values(skinRings).forEach((t) => t.dispose());
      rivalRing.dispose();
    },
  };
}

function buildPlazaColorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Neutral-warm natural travertine base so biome tinting multiplies cleanly
  ctx.fillStyle = '#D5CEC0';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 8;
  const step = 512 / tiles;
  const palette = ['#EAE4D8', '#E2DBD0', '#D9D1C3', '#F0EAE0', '#DDD5C7'];

  for (let row = 0; row < tiles; row++) {
    const offsetX = row % 2 === 0 ? 0 : step * 0.5;
    for (let col = -1; col <= tiles; col++) {
      const idx = Math.abs(row * 7 + col * 13 + 37) % palette.length;
      const x = col * step + offsetX;
      const y = row * step;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // Subtle inner stone highlight & lower weathered bevel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(x + 3, y + 3, step - 6, 3);
      ctx.fillStyle = 'rgba(72, 62, 48, 0.12)';
      ctx.fillRect(x + 3, y + step - 5, step - 6, 3);
    }
  }

  // Organic mineral speckles & soft weathering patches
  for (let i = 0; i < 3600; i++) {
    const x = (i * 97 + (i % 7) * 19) % 512;
    const y = (i * 193 + (i % 11) * 13) % 512;
    const sz = i % 5 === 0 ? 3 : 2;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(84, 74, 58, 0.12)'
        : i % 3 === 1
          ? 'rgba(255, 253, 246, 0.14)'
          : 'rgba(128, 118, 98, 0.09)';
    ctx.fillRect(x, y, sz, sz);
  }

  // Soft mortar grout lines
  ctx.strokeStyle = 'rgba(86, 76, 62, 0.34)';
  ctx.lineWidth = 2;
  for (let row = 0; row <= tiles; row++) {
    ctx.beginPath();
    ctx.moveTo(0, row * step);
    ctx.lineTo(512, row * step);
    ctx.stroke();
    const ox = row % 2 === 0 ? 0 : step * 0.5;
    for (let col = 0; col <= tiles; col++) {
      ctx.beginPath();
      ctx.moveTo(col * step + ox, row * step);
      ctx.lineTo(col * step + ox, (row + 1) * step);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildPlazaBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#DCDCDC';
  ctx.fillRect(0, 0, 256, 256);

  // Fine stone surface grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 151) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(90,90,90,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tiles = 8;
  const step = 256 / tiles;
  ctx.strokeStyle = '#505050';
  ctx.lineWidth = 2.2;
  for (let r = 0; r <= tiles; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * step);
    ctx.lineTo(256, r * step);
    ctx.stroke();
    const ox = r % 2 === 0 ? 0 : step * 0.5;
    for (let c = 0; c <= tiles; c++) {
      ctx.beginPath();
      ctx.moveTo(c * step + ox, r * step);
      ctx.lineTo(c * step + ox, (r + 1) * step);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildGrassColorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Neutral-bright organic turf base so biome parkGrassHex multiplies cleanly
  ctx.fillStyle = '#C8DFB4';
  ctx.fillRect(0, 0, 256, 256);

  // Soft sunlit meadow patches
  for (let i = 0; i < 42; i++) {
    const x = (i * 67) % 256;
    const y = (i * 113) % 256;
    const rad = 16 + (i % 4) * 10;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(240, 252, 224, 0.22)' : 'rgba(92, 128, 72, 0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Crisp grass blade flecks
  for (let i = 0; i < 2400; i++) {
    const x = (i * 53 + (i % 13) * 7) % 256;
    const y = (i * 139 + (i % 5) * 11) % 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(242, 255, 226, 0.25)'
        : i % 3 === 1
          ? 'rgba(78, 114, 62, 0.24)'
          : 'rgba(154, 186, 120, 0.2)';
    ctx.fillRect(x, y, 2, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildGrassBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1200; i++) {
    const x = (i * 41) % 128;
    const y = (i * 89) % 128;
    ctx.fillStyle = i % 2 === 0 ? '#B8B8B8' : '#525252';
    ctx.fillRect(x, y, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildSeawallTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C7C1B5';
  ctx.fillRect(0, 0, 256, 128);

  const rows = 4;
  const rowH = 128 / rows;
  const cols = 6;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const ox = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = 185 + ((r * 17 + c * 29) % 28);
      ctx.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 12})`;
      ctx.fillRect(c * colW + ox + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }

  // Dark wet waterline darkening near bottom
  const waterGrad = ctx.createLinearGradient(0, 70, 0, 128);
  waterGrad.addColorStop(0, 'rgba(20, 42, 48, 0)');
  waterGrad.addColorStop(1, 'rgba(20, 42, 48, 0.42)');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 70, 256, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(18, 1);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Weathered natural asphalt base
  ctx.fillStyle = '#525C68';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle darker wheel-track lanes
  ctx.fillStyle = 'rgba(24, 30, 40, 0.14)';
  ctx.fillRect(44, 0, 44, 256);
  ctx.fillRect(168, 0, 44, 256);

  // Fine mineral asphalt aggregate speckle
  for (let i = 0; i < 1600; i++) {
    const x = (i * 53 + (i % 7) * 5) % 256;
    const y = (i * 131 + (i % 11) * 7) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.075)' : 'rgba(15,23,42,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Natural cut-stone curbs with joints
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(242, 0, 14, 256);
  ctx.fillStyle = 'rgba(51, 65, 85, 0.35)';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 14, 2);
    ctx.fillRect(242, y, 14, 2);
  }

  // Warm painted center dashes
  ctx.fillStyle = '#F7E7B7';
  for (let y = 16; y < 256; y += 64) {
    ctx.fillRect(123, y, 10, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildRoadBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) {
    const x = (i * 37) % 128;
    const y = (i * 97) % 128;
    ctx.fillStyle = i % 2 === 0 ? '#A8A8A8' : '#585858';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Neutral-bright water texture so biome waterHex colors it naturally
  ctx.fillStyle = '#B8E3EE';
  ctx.fillRect(0, 0, 512, 512);

  // Layered organic swells & sunlit caustic bands
  for (let i = 0; i < 70; i++) {
    const x = (i * 83) % 512;
    const y = (i * 149) % 512;
    const rad = 28 + (i % 5) * 14;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(18, 72, 96, 0.16)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 110; i++) {
    const x = (i * 89) % 512;
    const y = (i * 137) % 512;
    const w = 38 + (i % 4) * 18;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(24, 92, 120, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 7, x + w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildWaterBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 95; i++) {
    const x = (i * 71) % 256;
    const y = (i * 127) % 256;
    const w = 26 + (i % 4) * 12;
    ctx.strokeStyle = i % 2 === 0 ? '#C4C4C4' : '#4E4E4E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 6, x + w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = anisotropy;
  return tex;
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 18, 30, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 18, 30, 0.28)');
  grad.addColorStop(1, 'rgba(10, 18, 30, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildChevronRingTexture(
  primaryHex: string,
  highlightHex: string,
  darkHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 512, 64);

  const stripes = 16;
  const stripeW = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? primaryHex : highlightHex;
    ctx.beginPath();
    ctx.moveTo(i * stripeW, 8);
    ctx.lineTo(i * stripeW + stripeW * 0.52, 8);
    ctx.lineTo(i * stripeW + stripeW * 0.78, 56);
    ctx.lineTo(i * stripeW + stripeW * 0.26, 56);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildIntersectionTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#525C68';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 850; i++) {
    const x = (i * 59) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp weathered crosswalk bars along all 4 edges
  ctx.fillStyle = 'rgba(241, 245, 249, 0.84)';
  for (let i = 0; i < 5; i++) {
    const pos = 30 + i * 44;
    ctx.fillRect(pos, 12, 24, 24);
    ctx.fillRect(pos, 220, 24, 24);
    ctx.fillRect(12, pos, 24, 24);
    ctx.fillRect(220, pos, 24, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}
