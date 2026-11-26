import * as THREE from 'three';

export interface ProceduralTextures {
  stoneAlbedo: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  bossArenaAlbedo: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  runeCircle: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Carved ancient stone paver albedo + roughness
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sctx = stoneCanvas.getContext('2d')!;

  sctx.fillStyle = '#2d3345';
  sctx.fillRect(0, 0, 512, 512);

  // Subtle weathered stone grain
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3;
    const v = 35 + Math.floor(Math.random() * 28);
    sctx.fillStyle = `rgba(${v + 12}, ${v + 18}, ${v + 34}, 0.35)`;
    sctx.fillRect(x, y, r, r);
  }

  // Carved tile seams & gold inlay lines
  sctx.strokeStyle = '#1b202e';
  sctx.lineWidth = 4;
  const step = 128;
  for (let gx = 0; gx <= 512; gx += step) {
    sctx.beginPath();
    sctx.moveTo(gx, 0);
    sctx.lineTo(gx, 512);
    sctx.stroke();
  }
  for (let gy = 0; gy <= 512; gy += step) {
    sctx.beginPath();
    sctx.moveTo(0, gy);
    sctx.lineTo(512, gy);
    sctx.stroke();
  }

  // Inner chamfer highlight + subtle arcane gold trim
  sctx.strokeStyle = 'rgba(218, 178, 102, 0.24)';
  sctx.lineWidth = 2;
  for (let gx = 0; gx < 512; gx += step) {
    for (let gy = 0; gy < 512; gy += step) {
      sctx.strokeRect(gx + 10, gy + 10, step - 20, step - 20);
    }
  }

  const stoneAlbedo = new THREE.CanvasTexture(stoneCanvas);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.wrapS = THREE.RepeatWrapping;
  stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.anisotropy = maxAnisotropy;

  // Roughness map (linear NoColorSpace)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const shade = 150 + Math.floor(Math.random() * 80);
    rctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const stoneRoughness = new THREE.CanvasTexture(roughCanvas);
  stoneRoughness.wrapS = THREE.RepeatWrapping;
  stoneRoughness.wrapT = THREE.RepeatWrapping;

  // 2. Boss Arena carved radial mandala floor
  const arenaCanvas = document.createElement('canvas');
  arenaCanvas.width = 1024;
  arenaCanvas.height = 1024;
  const actx = arenaCanvas.getContext('2d')!;
  actx.fillStyle = '#222638';
  actx.fillRect(0, 0, 1024, 1024);

  // Subtle noise speckles
  for (let i = 0; i < 4000; i++) {
    const v = 26 + Math.floor(Math.random() * 32);
    actx.fillStyle = `rgba(${v + 8}, ${v + 12}, ${v + 28}, 0.4)`;
    actx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }

  const cx = 512;
  const cy = 512;
  const radii = [470, 410, 310, 200, 105];
  radii.forEach((rad, i) => {
    actx.beginPath();
    actx.arc(cx, cy, rad, 0, Math.PI * 2);
    actx.strokeStyle = i % 2 === 0 ? 'rgba(232, 185, 92, 0.45)' : 'rgba(94, 210, 240, 0.25)';
    actx.lineWidth = i === 0 ? 8 : 4;
    actx.stroke();
  });

  // Radial spoke slabs
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    actx.beginPath();
    actx.moveTo(cx + Math.cos(ang) * 105, cy + Math.sin(ang) * 105);
    actx.lineTo(cx + Math.cos(ang) * 470, cy + Math.sin(ang) * 470);
    actx.strokeStyle = 'rgba(15, 18, 30, 0.8)';
    actx.lineWidth = 4;
    actx.stroke();
  }

  const bossArenaAlbedo = new THREE.CanvasTexture(arenaCanvas);
  bossArenaAlbedo.colorSpace = THREE.SRGBColorSpace;
  bossArenaAlbedo.anisotropy = maxAnisotropy;

  // 3. Twilight Sky Dome Gradient + Stars
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024;
  skyCanvas.height = 512;
  const kctx = skyCanvas.getContext('2d')!;
  const grad = kctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#0a0f24');
  grad.addColorStop(0.32, '#162144');
  grad.addColorStop(0.56, '#2b315d');
  grad.addColorStop(0.72, '#5a4369');
  grad.addColorStop(0.84, '#b86d57');
  grad.addColorStop(1.0, '#2a223a');
  kctx.fillStyle = grad;
  kctx.fillRect(0, 0, 1024, 512);

  // Subtle stars in upper hemisphere
  for (let i = 0; i < 420; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 250;
    const alpha = 0.25 + Math.random() * 0.7;
    const size = Math.random() < 0.15 ? 2 : 1.2;
    kctx.fillStyle = `rgba(240, 246, 255, ${alpha})`;
    kctx.fillRect(sx, sy, size, size);
  }

  const skyDome = new THREE.CanvasTexture(skyCanvas);
  skyDome.colorSpace = THREE.SRGBColorSpace;

  // 4. Arcane Rune Ring decal texture
  const runeCanvas = document.createElement('canvas');
  runeCanvas.width = 256;
  runeCanvas.height = 256;
  const nctx = runeCanvas.getContext('2d')!;
  nctx.clearRect(0, 0, 256, 256);
  nctx.strokeStyle = '#ffffff';
  nctx.lineWidth = 5;
  nctx.beginPath();
  nctx.arc(128, 128, 112, 0, Math.PI * 2);
  nctx.stroke();

  nctx.lineWidth = 3;
  nctx.beginPath();
  nctx.arc(128, 128, 86, 0, Math.PI * 2);
  nctx.stroke();

  // Geometric star glyph
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2;
    const a2 = ((i + 2) / 6) * Math.PI * 2;
    nctx.beginPath();
    nctx.moveTo(128 + Math.cos(a1) * 86, 128 + Math.sin(a1) * 86);
    nctx.lineTo(128 + Math.cos(a2) * 86, 128 + Math.sin(a2) * 86);
    nctx.stroke();
  }

  const runeCircle = new THREE.CanvasTexture(runeCanvas);
  runeCircle.colorSpace = THREE.SRGBColorSpace;

  // 5. Soft Radial Contact Shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const hctx = shCanvas.getContext('2d')!;
  const shGrad = hctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(6, 8, 16, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(6, 8, 16, 0.32)');
  shGrad.addColorStop(1, 'rgba(6, 8, 16, 0.0)');
  hctx.fillStyle = shGrad;
  hctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Soft Particle Glow
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 64;
  pCanvas.height = 64;
  const pctx = pCanvas.getContext('2d')!;
  const pGrad = pctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  pGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.55)');
  pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pctx.fillStyle = pGrad;
  pctx.fillRect(0, 0, 64, 64);
  const particleGlow = new THREE.CanvasTexture(pCanvas);
  particleGlow.colorSpace = THREE.SRGBColorSpace;

  return {
    stoneAlbedo,
    stoneRoughness,
    bossArenaAlbedo,
    skyDome,
    runeCircle,
    contactShadow,
    particleGlow,
    dispose: () => {
      stoneAlbedo.dispose();
      stoneRoughness.dispose();
      bossArenaAlbedo.dispose();
      skyDome.dispose();
      runeCircle.dispose();
      contactShadow.dispose();
      particleGlow.dispose();
    },
  };
}
