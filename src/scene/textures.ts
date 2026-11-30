import * as THREE from 'three';

export const TEXTURE_URLS = {
  wallPlaster: '/src/assets/images/tex_wall_plaster_1795858693253.jpg',
  floorLinoleum: '/src/assets/images/tex_floor_linoleum_1795858693290.jpg',
  ceilingConcrete: '/src/assets/images/tex_ceiling_concrete_1795858697436.jpg',
} as const;

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function configureRepeatedTexture(
  tex: THREE.Texture,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor: boolean,
  markReady = false
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (markReady) {
    tex.needsUpdate = true;
  }
  return tex;
}

export function createSurfaceBumpTexture(
  kind: 'plaster' | 'tile' | 'metal',
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (kind === 'plaster') {
    for (let i = 0; i < 1400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 6;
      const v = Math.floor(96 + Math.random() * 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, r, r * 0.7);
    }
    ctx.strokeStyle = 'rgba(40,40,40,0.45)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      const sx = Math.random() * size;
      const sy = Math.random() * size;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (Math.random() - 0.5) * 48, sy + Math.random() * 58);
      ctx.stroke();
    }
  } else if (kind === 'tile') {
    const step = size / 4;
    for (let i = 0; i < 800; i++) {
      const v = Math.floor(115 + Math.random() * 35);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }
  } else {
    for (let y = 0; y < size; y += 2) {
      const v = Math.floor(110 + Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureRepeatedTexture(
    tex,
    repeatX,
    repeatY,
    maxAnisotropy,
    false,
    true
  ) as THREE.CanvasTexture;
}

/** Unique weathered institutional door textures per room identity */
export function createDoorTexture(
  label: string,
  variant: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const palettes = [
    '#3e453d', // 001 weathered institutional green-wood
    '#3f3a36', // 002 bruised charcoal timber
    '#49524c', // 003 clinical hospital grey-sage
    '#4c473e', // 004 faded warm nursery oak
    '#32393a', // 005 steel security slate
    '#525856', // 006 elevator brushed steel
    '#4a2626', // 007 dark dried-crimson painted door
    '#4b3d32', // 008 domestic mahogany-brown door
    '#353e42', // 009 cold slate mirror-room door
    '#2f3430', // 010 stark concrete-grey endless corridor door
  ];

  ctx.fillStyle = palettes[variant % palettes.length];
  ctx.fillRect(0, 0, 256, 512);

  // Grime & vertical aging streaks
  for (let x = 0; x < 256; x += 3) {
    const shade = 44 + ((x * 13 + variant * 19) % 24);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade}, 0.28)`;
    ctx.fillRect(x, 0, 2, 512);
  }
  const grad = ctx.createLinearGradient(0, 320, 0, 512);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(10,11,10,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 320, 256, 192);

  // Recessed moldings (vary slightly by door archetype)
  ctx.strokeStyle = 'rgba(18,20,18,0.78)';
  ctx.lineWidth = 6;
  if (variant === 2 || variant === 4) {
    // Observation slit frame at top
    ctx.fillStyle = '#0e1312';
    ctx.fillRect(72, 54, 112, 92);
    ctx.strokeRect(72, 54, 112, 92);
    ctx.strokeRect(28, 224, 200, 240);
  } else {
    ctx.strokeRect(28, 34, 200, 208);
    ctx.strokeRect(28, 276, 200, 196);
  }

  ctx.strokeStyle = 'rgba(165,175,162,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(33, 39, 190, 198);

  // Number plaque
  if (label) {
    const isCorrupted = label === '404' || label === 'ERR' || label === '-0';
    ctx.fillStyle = '#171a18';
    ctx.fillRect(82, 162, 92, 38);
    ctx.strokeStyle = isCorrupted ? '#993434' : '#737d72';
    ctx.lineWidth = 2;
    ctx.strokeRect(82, 162, 92, 38);
    ctx.fillStyle = isCorrupted ? '#df4b4b' : '#d2dad1';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 182);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/** Backlit institutional EXIT box sign face (normal green -> flipped crimson-red wrong way) */
export function createExitSignTexture(
  flipped: boolean,
  upsideDown = false,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0f0d';
  ctx.fillRect(0, 0, 512, 192);

  if (upsideDown) {
    ctx.translate(256, 96);
    ctx.rotate(Math.PI);
    ctx.translate(-256, -96);
  }

  ctx.strokeStyle = '#2b302c';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  const glowColor = flipped || upsideDown ? '#e33b3b' : '#65c982';
  const dimColor = flipped || upsideDown ? '#4a1212' : '#183620';

  const bgGrad = ctx.createRadialGradient(256, 96, 20, 256, 96, 240);
  bgGrad.addColorStop(0, dimColor);
  bgGrad.addColorStop(1, '#090b0a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(14, 14, 484, 164);

  ctx.fillStyle = glowColor;
  ctx.font = '700 80px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (upsideDown) {
    ctx.fillText('404 // EXIT', 256, 99);
  } else if (flipped) {
    ctx.fillText('↓ EXIT', 256, 99);
  } else {
    ctx.fillText('EXIT ↑', 256, 99);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/** Environmental 404 Wall Writing / Chalkboard / Mirror Etching / Evidence Board / Screens */
export function createEnvironmental404Texture(
  kind:
    | 'bedroom-wall'
    | 'crime-board'
    | 'police-tape'
    | 'hospital-ecg'
    | 'child-drawing'
    | 'security-404'
    | 'security-cam'
    | 'red-room-wall'
    | 'tv-404'
    | 'mirror-404'
    | 'endless-door'
    | 'reception-notice'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'police-tape' ? 512 : 512;
  canvas.height = kind === 'police-tape' ? 96 : 320;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'police-tape') {
    ctx.fillStyle = '#d1a82a';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#141414';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 86, 512, 10);
    ctx.font = '700 34px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE LINE  //  DO NOT CROSS', 256, 50);
  } else if (kind === 'bedroom-wall') {
    ctx.fillStyle = '#252a25';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = 'rgba(18,16,15,0.85)';
    ctx.font = '600 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THIS ROOM', 256, 102);
    ctx.fillText('DOES NOT EXIST', 256, 162);
    ctx.fillStyle = '#8f2c2c';
    ctx.font = '700 66px "IBM Plex Mono", monospace';
    ctx.fillText('404', 256, 250);
  } else if (kind === 'crime-board') {
    ctx.fillStyle = '#1b1d1b';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#474c47';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 304);
    ctx.fillStyle = '#d1a82a';
    ctx.fillRect(28, 28, 170, 42);
    ctx.fillStyle = '#111';
    ctx.font = '700 24px "IBM Plex Mono", monospace';
    ctx.fillText('CASE #404', 42, 57);
    ctx.fillStyle = '#d0d7cf';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    ctx.fillText('LOCATION NOT FOUND', 28, 120);
    ctx.fillStyle = '#8b948b';
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText('ALL EXITS LEAD BACK INSIDE.', 28, 165);
    ctx.fillText('NO RECORD OF FLOOR OR STREET.', 28, 198);
    ctx.fillStyle = '#d45a5a';
    ctx.font = '700 22px "IBM Plex Mono", monospace';
    ctx.fillText('EMERGENCY LINE: DIAL 100', 28, 260);
  } else if (kind === 'hospital-ecg') {
    ctx.fillStyle = '#07120c';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = 'rgba(66,184,114,0.18)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (let y = 0; y < 320; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Flatline ECG waveform
    ctx.strokeStyle = '#4de088';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, 175);
    ctx.lineTo(150, 175);
    ctx.lineTo(165, 130);
    ctx.lineTo(182, 200);
    ctx.lineTo(198, 175);
    ctx.lineTo(492, 175);
    ctx.stroke();

    ctx.fillStyle = '#4de088';
    ctx.font = '700 26px "IBM Plex Mono", monospace';
    ctx.fillText('HR: 000 BPM', 28, 56);
    ctx.fillStyle = '#e65545';
    ctx.font = '700 58px "IBM Plex Mono", monospace';
    ctx.fillText('ERROR 404', 28, 275);
  } else if (kind === 'child-drawing') {
    ctx.fillStyle = '#d6cfb9';
    ctx.fillRect(0, 0, 512, 320);
    // Childish crayon hallway & tall black stick figure
    ctx.strokeStyle = '#242320';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 36, 170, 230);
    ctx.beginPath();
    ctx.arc(130, 110, 22, 0, Math.PI * 2);
    ctx.moveTo(130, 132);
    ctx.lineTo(130, 215);
    ctx.moveTo(130, 155);
    ctx.lineTo(95, 195);
    ctx.moveTo(130, 155);
    ctx.lineTo(165, 195);
    ctx.stroke();
    ctx.fillStyle = '#9c2424';
    ctx.font = '700 64px "IBM Plex Mono", monospace';
    ctx.fillText('404', 275, 128);
    ctx.fillStyle = '#2c2925';
    ctx.font = '700 24px "IBM Plex Mono", monospace';
    ctx.fillText('NO DOOR OUT', 260, 195);
    ctx.fillText('CALL 100', 275, 240);
  } else if (kind === 'security-404') {
    ctx.fillStyle = '#09100c';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#5fd188';
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    ctx.fillText('FACILITY SURVEILLANCE OS // v2.1', 24, 46);
    ctx.fillStyle = '#e04242';
    ctx.font = '700 62px "IBM Plex Mono", monospace';
    ctx.fillText('ERROR 404', 24, 154);
    ctx.fillStyle = '#9bb5a3';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText('EXIT CAMERA NOT FOUND', 24, 212);
    ctx.fillText('OUTSIDE SIGNAL: DISCONNECTED', 24, 250);
  } else if (kind === 'security-cam') {
    ctx.fillStyle = '#0d1310';
    ctx.fillRect(0, 0, 512, 320);
    // Perspective corridor wireframe on monochrome CCTV monitor
    ctx.strokeStyle = '#3b5244';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 476, 284);
    ctx.beginPath();
    ctx.moveTo(18, 18);
    ctx.lineTo(190, 110);
    ctx.moveTo(494, 18);
    ctx.lineTo(322, 110);
    ctx.moveTo(18, 302);
    ctx.lineTo(190, 225);
    ctx.moveTo(494, 302);
    ctx.lineTo(322, 225);
    ctx.stroke();
    ctx.strokeRect(190, 110, 132, 115);
    // Player standing in corridor + taller shadow directly behind them!
    ctx.fillStyle = '#75917e';
    ctx.beginPath();
    ctx.arc(240, 175, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(228, 188, 24, 58);
    // Tall dark entity looming right behind
    ctx.fillStyle = '#050706';
    ctx.beginPath();
    ctx.arc(275, 146, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(256, 162, 38, 92);

    ctx.fillStyle = '#d94545';
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    ctx.fillText('● LIVE  CAM-02 CORRIDOR', 30, 48);
    ctx.fillStyle = '#95b09c';
    ctx.fillText('YOU ARE NOT ALONE', 30, 284);
  } else if (kind === 'red-room-wall') {
    ctx.fillStyle = '#291010';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#0b0505';
    ctx.font = '700 44px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STOP OPENING', 256, 102);
    ctx.fillText('THE DOORS', 256, 158);
    ctx.fillStyle = '#d64545';
    ctx.font = '700 58px "IBM Plex Mono", monospace';
    ctx.fillText('404', 256, 248);
  } else if (kind === 'tv-404') {
    ctx.fillStyle = '#151a1f';
    ctx.fillRect(0, 0, 512, 320);
    // Television scanlines & static
    for (let y = 0; y < 320; y += 4) {
      const v = 25 + ((y * 17) % 35);
      ctx.fillStyle = `rgba(${v},${v + 12},${v + 18},0.65)`;
      ctx.fillRect(0, y, 512, 2);
    }
    // Corridor silhouette behind static
    ctx.fillStyle = 'rgba(8,10,12,0.85)';
    ctx.beginPath();
    ctx.arc(256, 118, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(222, 145, 68, 120);

    ctx.fillStyle = '#e8f0f5';
    ctx.font = '700 44px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAGE NOT FOUND', 256, 72);
    ctx.fillStyle = '#e04848';
    ctx.font = '700 52px "IBM Plex Mono", monospace';
    ctx.fillText('404', 256, 276);
  } else if (kind === 'mirror-404') {
    ctx.fillStyle = '#1c2426';
    ctx.fillRect(0, 0, 512, 320);
    const g = ctx.createLinearGradient(0, 0, 512, 320);
    g.addColorStop(0, 'rgba(130,155,160,0.22)');
    g.addColorStop(0.5, 'rgba(20,28,30,0.1)');
    g.addColorStop(1, 'rgba(120,145,150,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 320);
    // Cracks
    ctx.strokeStyle = 'rgba(220,235,238,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(240, 120);
    ctx.lineTo(310, 210);
    ctx.lineTo(280, 320);
    ctx.moveTo(240, 120);
    ctx.lineTo(130, 185);
    ctx.stroke();

    ctx.fillStyle = '#d4e2e4';
    ctx.font = '700 54px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NOT FOUND', 256, 150);
    ctx.fillStyle = '#c43e3e';
    ctx.font = '700 44px "IBM Plex Mono", monospace';
    ctx.fillText('404', 256, 224);
  } else if (kind === 'endless-door') {
    ctx.fillStyle = '#242925';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#525b54';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 476, 284);
    ctx.fillStyle = '#d94545';
    ctx.font = '700 84px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('404', 256, 132);
    ctx.fillStyle = '#c9d4ca';
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    ctx.fillText('YOU HAVE BEEN HERE BEFORE', 256, 214);
    ctx.fillText('NO EXIT', 256, 258);
  } else if (kind === 'reception-notice') {
    ctx.fillStyle = '#181c19';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#6c766d';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 296);
    ctx.fillStyle = '#c9d3ca';
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FACILITY EMERGENCY NOTICE', 256, 68);
    ctx.fillStyle = '#9aa59b';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText('IF LOCKED INSIDE BUILDING', 256, 132);
    ctx.fillText('USE RECEPTION TELEPHONE', 256, 168);
    ctx.fillStyle = '#df4f4f';
    ctx.font = '700 44px "IBM Plex Mono", monospace';
    ctx.fillText('DIAL 100 — POLICE', 256, 246);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface LoadedArchitectureMaterials {
  wallCorridor: THREE.MeshStandardMaterial;
  wallShort: THREE.MeshStandardMaterial;
  floorCorridor: THREE.MeshStandardMaterial;
  ceilingCorridor: THREE.MeshStandardMaterial;
  baseboard: THREE.MeshStandardMaterial;
  conduitMetal: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  rustedIron: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  fabricMuted: THREE.MeshStandardMaterial;
  mattressStained: THREE.MeshStandardMaterial;
  crimsonWall: THREE.MeshStandardMaterial;
  voidConcrete: THREE.MeshStandardMaterial;
  voidFloor: THREE.MeshStandardMaterial;
  mirrorGlass: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createArchitectureMaterials(
  maxAnisotropy: number
): LoadedArchitectureMaterials {
  const loader = new THREE.TextureLoader();

  const wallMapLong = loader.load(TEXTURE_URLS.wallPlaster);
  configureRepeatedTexture(wallMapLong, 7, 1.35, maxAnisotropy, true, false);

  const wallMapShort = loader.load(TEXTURE_URLS.wallPlaster);
  configureRepeatedTexture(wallMapShort, 1.8, 1.35, maxAnisotropy, true, false);

  const floorMap = loader.load(TEXTURE_URLS.floorLinoleum);
  configureRepeatedTexture(floorMap, 4, 14, maxAnisotropy, true, false);

  const ceilingMap = loader.load(TEXTURE_URLS.ceilingConcrete);
  configureRepeatedTexture(ceilingMap, 3, 12, maxAnisotropy, true, false);

  const plasterBump = createSurfaceBumpTexture('plaster', 5, 1.35, maxAnisotropy);
  const tileBump = createSurfaceBumpTexture('tile', 4, 14, maxAnisotropy);
  const metalBump = createSurfaceBumpTexture('metal', 2, 2, maxAnisotropy);

  const wallCorridor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallMapLong,
    bumpMap: plasterBump,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.04,
  });

  const wallShort = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallMapShort,
    bumpMap: plasterBump,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.04,
  });

  const floorCorridor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorMap,
    bumpMap: tileBump,
    bumpScale: 0.025,
    roughness: 0.56,
    metalness: 0.08,
  });

  const ceilingCorridor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: ceilingMap,
    bumpMap: tileBump,
    bumpScale: 0.02,
    roughness: 0.92,
    metalness: 0.03,
  });

  const baseboard = new THREE.MeshStandardMaterial({
    color: 0x202421,
    roughness: 0.62,
    metalness: 0.12,
  });

  const conduitMetal = new THREE.MeshStandardMaterial({
    color: 0x525954,
    bumpMap: metalBump,
    bumpScale: 0.015,
    roughness: 0.42,
    metalness: 0.72,
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x222624,
    bumpMap: metalBump,
    bumpScale: 0.015,
    roughness: 0.48,
    metalness: 0.68,
  });

  const brushedSteel = new THREE.MeshStandardMaterial({
    color: 0x6c756f,
    bumpMap: metalBump,
    bumpScale: 0.02,
    roughness: 0.34,
    metalness: 0.84,
  });

  const rustedIron = new THREE.MeshStandardMaterial({
    color: 0x3d2d25,
    bumpMap: plasterBump,
    bumpScale: 0.035,
    roughness: 0.82,
    metalness: 0.45,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    color: 0x423328,
    bumpMap: metalBump,
    bumpScale: 0.015,
    roughness: 0.74,
    metalness: 0.06,
  });

  const fabricMuted = new THREE.MeshStandardMaterial({
    color: 0x474a44,
    bumpMap: plasterBump,
    bumpScale: 0.018,
    roughness: 0.94,
    metalness: 0.02,
  });

  const mattressStained = new THREE.MeshStandardMaterial({
    color: 0x8b8677,
    bumpMap: plasterBump,
    bumpScale: 0.02,
    roughness: 0.95,
    metalness: 0.02,
  });

  const crimsonWall = new THREE.MeshStandardMaterial({
    color: 0x3b1717,
    bumpMap: plasterBump,
    bumpScale: 0.032,
    roughness: 0.85,
    metalness: 0.06,
  });

  const voidConcrete = new THREE.MeshStandardMaterial({
    color: 0x1c201f,
    bumpMap: plasterBump,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.08,
  });

  const voidFloor = new THREE.MeshStandardMaterial({
    color: 0x101312,
    roughness: 0.18,
    metalness: 0.62,
  });

  const mirrorGlass = new THREE.MeshStandardMaterial({
    color: 0x7a8a8e,
    roughness: 0.08,
    metalness: 0.92,
  });

  const textures = [
    wallMapLong,
    wallMapShort,
    floorMap,
    ceilingMap,
    plasterBump,
    tileBump,
    metalBump,
  ];
  const materials = [
    wallCorridor,
    wallShort,
    floorCorridor,
    ceilingCorridor,
    baseboard,
    conduitMetal,
    darkSteel,
    brushedSteel,
    rustedIron,
    woodDark,
    fabricMuted,
    mattressStained,
    crimsonWall,
    voidConcrete,
    voidFloor,
    mirrorGlass,
  ];

  return {
    wallCorridor,
    wallShort,
    floorCorridor,
    ceilingCorridor,
    baseboard,
    conduitMetal,
    darkSteel,
    brushedSteel,
    rustedIron,
    woodDark,
    fabricMuted,
    mattressStained,
    crimsonWall,
    voidConcrete,
    voidFloor,
    mirrorGlass,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
