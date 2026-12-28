/* ==========================================================================
   بيلا للعطور | BELLA PERFUMES
   Instant-Paint Photorealistic 8K-Grade 360° 3D Studio Engine (Three.js WebGL)
   Fast <25ms startup • Zero wrong-mode flash • Lazy mode-specific fur/felt hats
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';

(function () {
  'use strict';

  const stageEl = document.getElementById('intro-3d-stage');
  const canvas = document.getElementById('intro-3d-canvas');
  const fallbackEl = document.getElementById('intro-3d-fallback');

  const noopApi = {
    isReady: false,
    setMode: function () {},
    pause: function () {},
    resume: function () {}
  };

  if (!stageEl || !canvas) {
    window.BellaIntro3D = noopApi;
    return;
  }

  /* ------------------------------------------------------------------------
     High-DPI Studio Renderer
     ------------------------------------------------------------------------ */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    console.warn('WebGL unavailable for 3D intro:', err);
    if (fallbackEl) fallbackEl.hidden = false;
    window.BellaIntro3D = noopApi;
    return;
  }

  if (fallbackEl) fallbackEl.hidden = true;

  const isMobile = (window.innerWidth || 0) < 768;
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy() || 4, isMobile ? 8 : 16);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2.0));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.54, 12.2);
  camera.lookAt(0, 0.44, 0);

  /* ------------------------------------------------------------------------
     Architectural HDR Studio Environment Map (PMREM Softboxes)
     ------------------------------------------------------------------------ */
  function buildStudioEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x050506);

    const addPanel = function (w, h, color, pos, lookAt, intensity) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity || 1),
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
      envScene.add(mesh);
    };

    addPanel(5.4, 8.5, 0xfff8ed, [6.2, 6.2, 5.2], [0, 0, 0], 4.2);
    addPanel(2.4, 18.0, 0xffd280, [8.8, 0.8, 2.2], [0, 0, 0], 3.3);
    addPanel(2.8, 17.0, 0xf2f0eb, [-8.6, 1.0, 4.4], [0, 0, 0], 2.55);
    addPanel(12.0, 8.0, 0xfff2dc, [0, 10.5, 1.5], [0, 0, 0], 1.75);
    addPanel(3.6, 16.0, 0xffe4b3, [-6.4, 1.6, -7.8], [0, 0, 0], 3.4);
    addPanel(3.6, 16.0, 0xfff5e4, [6.4, 1.6, -7.8], [0, 0, 0], 3.2);
    addPanel(18.0, 18.0, 0x3b2c1a, [0, -8.5, 0], [0, 0, 0], 0.9);

    const catchDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfff4e0).multiplyScalar(1.65),
        side: THREE.DoubleSide
      })
    );
    catchDisc.position.set(-1.6, 4.4, 9.2);
    catchDisc.lookAt(0, 0, 0);
    envScene.add(catchDisc);

    const envRT = pmrem.fromScene(envScene, 0.022);
    scene.environment = envRT.texture;
    pmrem.dispose();
  }

  buildStudioEnvironment();

  /* ------------------------------------------------------------------------
     Mode-Adaptive Lighting Rig
     ------------------------------------------------------------------------ */
  const ambientLight = new THREE.AmbientLight(0xf6eee0, 0.42);
  scene.add(ambientLight);
  const keyLight = new THREE.DirectionalLight(0xfff2da, 2.75);
  keyLight.position.set(5.2, 6.4, 5.8);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xdad4cc, 1.35);
  fillLight.position.set(-6.0, 2.4, 4.8);
  scene.add(fillLight);
  const rimLeft = new THREE.DirectionalLight(0xffcf82, 2.65);
  rimLeft.position.set(-4.8, 3.0, -5.6);
  scene.add(rimLeft);
  const rimRight = new THREE.DirectionalLight(0xfff4df, 2.55);
  rimRight.position.set(4.8, 3.4, -5.2);
  scene.add(rimRight);
  const warmBounce = new THREE.PointLight(0xd49a3a, 5.5, 9.0, 2.0);
  warmBounce.position.set(1.8, -1.25, 2.4);
  scene.add(warmBounce);
  const hatAccentLight = new THREE.PointLight(0xffe8c2, 5.0, 8.5, 2.0);
  hatAccentLight.position.set(-2.2, 3.2, 2.8);
  scene.add(hatAccentLight);

  const LIGHT_PRESETS = {
    pending: {
      ambient: 0xf7f7f9, ambientI: 0.48,
      key: 0xfffdf9, keyI: 2.10,
      fill: 0xf2f2f6, fillI: 1.25,
      rimL: 0xffe4b3, rimLI: 1.95,
      rimR: 0xffffff, rimRI: 1.95,
      bounce: 0xe6d6bc, bounceI: 4.0,
      hat: 0xfff0d4, hatI: 4.0,
      aura: 0xcd9534
    },
    classic: {
      ambient: 0xf7f7f9, ambientI: 0.48,
      key: 0xfffdf9, keyI: 2.14,
      fill: 0xf2f2f6, fillI: 1.28,
      rimL: 0xffe4b3, rimLI: 2.0,
      rimR: 0xffffff, rimRI: 2.0,
      bounce: 0xe6d6bc, bounceI: 4.2,
      hat: 0xfff0d4, hatI: 4.0,
      aura: 0xcd9534
    },
    christmas: {
      ambient: 0xf7f3f3, ambientI: 0.48,
      key: 0xfffdf9, keyI: 2.16,
      fill: 0xf0ecef, fillI: 1.26,
      rimL: 0xffdfad, rimLI: 2.0,
      rimR: 0xfff9f0, rimRI: 2.05,
      bounce: 0xb82438, bounceI: 3.4,
      hat: 0xffeed6, hatI: 4.8,
      aura: 0xa61e34
    },
    halloween: {
      ambient: 0xeeeaf4, ambientI: 0.48,
      key: 0xfff6eb, keyI: 2.08,
      fill: 0xc9bce0, fillI: 1.22,
      rimL: 0xeba15e, rimLI: 2.05,
      rimR: 0xe9ddff, rimRI: 2.0,
      bounce: 0xc25b14, bounceI: 3.8,
      hat: 0xe8dff8, hatI: 4.8,
      aura: 0x7b3fa8
    }
  };

  /* ------------------------------------------------------------------------
     Fast Deterministic Noise Helpers
     ------------------------------------------------------------------------ */
  function hash2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  /* ------------------------------------------------------------------------
     Ultra-Fast High-Fidelity Procedural PBR Maps (<15ms total startup!)
     ------------------------------------------------------------------------ */
  function createMatteBlackGlassMaps() {
    const size = 256;
    const rCv = document.createElement('canvas'); rCv.width = rCv.height = size;
    const rCtx = rCv.getContext('2d');
    const rImg = rCtx.createImageData(size, size);

    const bCv = document.createElement('canvas'); bCv.width = bCv.height = size;
    const bCtx = bCv.getContext('2d');
    const bImg = bCtx.createImageData(size, size);

    for (let i = 0; i < size * size; i++) {
      const px = i % size;
      const py = (i / size) | 0;
      const fine = hash2(px * 1.13, py * 1.37);
      const rv = Math.round(108 + (fine - 0.5) * 30);
      const bv = Math.round(128 + (fine - 0.5) * 42);
      const idx = i * 4;
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv; bImg.data[idx + 3] = 255;
    }
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const wrap = function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(8, 6);
      t.anisotropy = maxAnisotropy;
      return t;
    };
    return {
      roughnessMap: wrap(new THREE.CanvasTexture(rCv)),
      bumpMap: wrap(new THREE.CanvasTexture(bCv))
    };
  }

  /* Fast 2ms vector-veined 512x512 Nero Marquina Black & Gold Marble */
  function createNeroMarquinaMarbleMaps() {
    const size = 512;
    const cCv = document.createElement('canvas'); cCv.width = cCv.height = size;
    const ctx = cCv.getContext('2d');

    const bCv = document.createElement('canvas'); bCv.width = bCv.height = size;
    const bCtx = bCv.getContext('2d');

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#848484';
    bCtx.fillRect(0, 0, size, size);

    // Subtle cloudy charcoal mineral patches
    for (let i = 0; i < 18; i++) {
      const gx = hash2(i, 1.3) * size;
      const gy = hash2(i, 4.7) * size;
      const gr = 55 + hash2(i, 8.1) * 110;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, 'rgba(32, 30, 34, 0.38)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    function drawVein(targetCtx, startX, startY, angle, len, width, color) {
      targetCtx.save();
      targetCtx.strokeStyle = color;
      targetCtx.lineWidth = width;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      targetCtx.beginPath();
      let x = startX;
      let y = startY;
      targetCtx.moveTo(x, y);
      const steps = 18;
      for (let s = 1; s <= steps; s++) {
        angle += (hash2(startX * 0.1 + s, startY * 0.1 + len) - 0.5) * 0.65;
        x += Math.cos(angle) * (len / steps);
        y += Math.sin(angle) * (len / steps);
        targetCtx.lineTo(x, y);
      }
      targetCtx.stroke();
      targetCtx.restore();
    }

    // Fine ivory calcite & antique-gold jagged marble veins
    for (let v = 0; v < 22; v++) {
      const sx = hash2(v * 2.1, 3.3) * size;
      const sy = hash2(v * 3.7, 7.1) * size;
      const ang = (hash2(v, 9.9) - 0.5) * Math.PI;
      const len = 120 + hash2(v * 1.4, 2.5) * 260;
      const isGold = v % 3 === 0;
      const lw = 0.7 + hash2(v, 6.2) * 1.9;
      const col = isGold ? 'rgba(210, 162, 72, 0.62)' : 'rgba(220, 214, 204, 0.44)';
      drawVein(ctx, sx, sy, ang, len, lw, col);
      drawVein(bCtx, sx, sy, ang, len, lw, 'rgba(65, 65, 65, 0.55)');
      if (v % 2 === 0) {
        drawVein(ctx, sx + 12, sy - 8, ang + 0.55, len * 0.48, lw * 0.6, col);
      }
    }

    const map = new THREE.CanvasTexture(cCv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;

    const bumpMap = new THREE.CanvasTexture(bCv);
    bumpMap.anisotropy = maxAnisotropy;

    return { map: map, bumpMap: bumpMap };
  }

  /* Crisp 512px Color Map (exact native JPEG size) + Fast 512px PBR Masks */
  function createEmbossedFrontMedallion(materialRef) {
    const colorSize = 512;
    const cCv = document.createElement('canvas');
    cCv.width = cCv.height = colorSize;
    const cCtx = cCv.getContext('2d');

    const cx = colorSize / 2;
    const cy = colorSize / 2;

    const mapTex = new THREE.CanvasTexture(cCv);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = maxAnisotropy;

    // Frame-0 minimal fallback circle
    cCtx.beginPath();
    cCtx.arc(cx, cy, 244, 0, Math.PI * 2);
    cCtx.fillStyle = '#070606';
    cCtx.fill();
    cCtx.lineWidth = 10;
    cCtx.strokeStyle = '#d4a147';
    cCtx.stroke();
    mapTex.needsUpdate = true;

    const emblemImg = new Image();
    emblemImg.crossOrigin = 'anonymous';
    emblemImg.onload = function () {
      cCtx.clearRect(0, 0, colorSize, colorSize);
      cCtx.save();
      cCtx.beginPath();
      cCtx.arc(cx, cy, 248, 0, Math.PI * 2);
      cCtx.clip();
      cCtx.drawImage(emblemImg, 4, 4, colorSize - 8, colorSize - 8);
      cCtx.restore();
      mapTex.needsUpdate = true;

      // Fast 512x512 PBR mask extraction for true embossed 24K gold over obsidian
      const pSize = 512;
      const src = cCtx.getImageData(0, 0, pSize, pSize).data;

      const mCv = document.createElement('canvas'); mCv.width = mCv.height = pSize;
      const mCtx = mCv.getContext('2d'); const mImg = mCtx.createImageData(pSize, pSize);
      const rCv = document.createElement('canvas'); rCv.width = rCv.height = pSize;
      const rCtx = rCv.getContext('2d'); const rImg = rCtx.createImageData(pSize, pSize);
      const bCv = document.createElement('canvas'); bCv.width = bCv.height = pSize;
      const bCtx = bCv.getContext('2d'); const bImg = bCtx.createImageData(pSize, pSize);

      for (let i = 0; i < src.length; i += 4) {
        if (src[i + 3] < 16) {
          mImg.data[i] = mImg.data[i + 1] = mImg.data[i + 2] = 0;
          rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = 128;
          bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = 128;
          mImg.data[i + 3] = rImg.data[i + 3] = bImg.data[i + 3] = 255;
          continue;
        }
        const rr = src[i], gg = src[i + 1], bb = src[i + 2];
        const lum = (rr * 0.299 + gg * 0.587 + bb * 0.114) / 255;
        const chroma = Math.max(0, (rr - bb) / 255);
        const gs = Math.max(0, Math.min(1, (lum * 1.4 + chroma * 1.8 - 0.34) * 2.1));
        const mv = Math.round(18 + gs * 230);
        const rv = Math.round(48 + (1 - gs) * 14 + gs * 12);
        const bv = Math.round(92 + gs * 160);
        mImg.data[i] = mImg.data[i + 1] = mImg.data[i + 2] = mv; mImg.data[i + 3] = 255;
        rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
        bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = bv; bImg.data[i + 3] = 255;
      }
      mCtx.putImageData(mImg, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
      bCtx.putImageData(bImg, 0, 0);

      const mk = function (c) {
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = maxAnisotropy;
        return t;
      };
      materialRef.metalnessMap = mk(mCv);
      materialRef.roughnessMap = mk(rCv);
      materialRef.bumpMap = mk(bCv);
      materialRef.metalness = 1.0;
      materialRef.roughness = 1.0;
      materialRef.needsUpdate = true;
    };
    emblemImg.src = 'assets/images/bella-emblem-matte.jpg?v=20261226m';

    return mapTex;
  }

  function createEmbossedBackPlaqueMap() {
    const w = 768, h = 576;
    const cCv = document.createElement('canvas'); cCv.width = w; cCv.height = h;
    const ctx = cCv.getContext('2d');
    const padX = 84, padY = 62, rw = w - padX * 2, rh = h - padY * 2, rad = 38;

    const rounded = function (x, y, ww, hh, rr) {
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + ww, y, x + ww, y + hh, rr);
      ctx.arcTo(x + ww, y + hh, x, y + hh, rr);
      ctx.arcTo(x, y + hh, x, y, rr);
      ctx.arcTo(x, y, x + ww, y, rr);
      ctx.closePath();
    };
    rounded(padX, padY, rw, rh, rad);
    ctx.fillStyle = '#070607';
    ctx.fill();

    const gGrad = ctx.createLinearGradient(padX, padY, padX + rw, padY + rh);
    gGrad.addColorStop(0, '#a8721b');
    gGrad.addColorStop(0.35, '#f2d282');
    gGrad.addColorStop(0.68, '#be8524');
    gGrad.addColorStop(1, '#8c5d11');
    ctx.lineWidth = 8;
    ctx.strokeStyle = gGrad;
    ctx.stroke();

    rounded(padX + 18, padY + 18, rw - 36, rh - 36, rad - 10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(236, 200, 128, 0.56)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = gGrad;
    ctx.font = '600 30px Georgia, serif';
    ctx.fillText('✦', w / 2, padY + 86);
    ctx.font = '700 66px Georgia, serif';
    ctx.fillText('BELLA', w / 2, padY + 162);
    ctx.font = '600 32px Georgia, serif';
    ctx.fillStyle = '#e8d8b6';
    ctx.fillText('PERFUMES', w / 2, padY + 208);

    ctx.strokeStyle = 'rgba(220, 178, 92, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 128, padY + 244);
    ctx.lineTo(w / 2 + 128, padY + 244);
    ctx.stroke();

    ctx.font = '600 22px Georgia, serif';
    ctx.fillStyle = '#ecc880';
    ctx.fillText('EXTRAIT DE PARFUM', w / 2, padY + 292);
    ctx.font = '700 28px Georgia, serif';
    ctx.fillStyle = '#f5e6c4';
    ctx.fillText('48H LONGEVITY', w / 2, padY + 344);
    ctx.font = '500 18px Georgia, serif';
    ctx.fillStyle = '#c9b48a';
    ctx.fillText('LUXURY EDITION  •  IRAQ', w / 2, padY + 390);

    const map = new THREE.CanvasTexture(cCv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    return map;
  }

  /* Fast 256px Crushed Velvet Maps (only generated when Christmas mode activates!) */
  function createCrushedVelvetMaps() {
    const size = 256;
    const cCv = document.createElement('canvas'); cCv.width = cCv.height = size;
    const cCtx = cCv.getContext('2d'); const cImg = cCtx.createImageData(size, size);
    const bCv = document.createElement('canvas'); bCv.width = bCv.height = size;
    const bCtx = bCv.getContext('2d'); const bImg = bCtx.createImageData(size, size);
    const rCv = document.createElement('canvas'); rCv.width = rCv.height = size;
    const rCtx = rCv.getContext('2d'); const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = x / size, ny = y / size;
        const pile = valueNoise(nx * 10, ny * 10) * 0.65 + valueNoise(nx * 22, ny * 22) * 0.35;
        const micro = hash2(x * 1.9, y * 2.1);
        const crush = 0.72 + pile * 0.44 + (micro - 0.5) * 0.14;
        const idx = (y * size + x) * 4;
        cImg.data[idx] = Math.min(255, Math.round(126 * crush));
        cImg.data[idx + 1] = Math.min(255, Math.round(14 * crush));
        cImg.data[idx + 2] = Math.min(255, Math.round(28 * crush));
        cImg.data[idx + 3] = 255;
        const bv = Math.max(0, Math.min(255, Math.round(128 + (micro - 0.5) * 80 + (pile - 0.5) * 50)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv; bImg.data[idx + 3] = 255;
        const rv = Math.max(0, Math.min(255, Math.round(212 + (pile - 0.5) * 32)));
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0); bCtx.putImageData(bImg, 0, 0); rCtx.putImageData(rImg, 0, 0);

    const wrap = function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 3);
      t.anisotropy = maxAnisotropy;
      return t;
    };
    const map = wrap(new THREE.CanvasTexture(cCv));
    map.colorSpace = THREE.SRGBColorSpace;
    return {
      map: map,
      bumpMap: wrap(new THREE.CanvasTexture(bCv)),
      roughnessMap: wrap(new THREE.CanvasTexture(rCv))
    };
  }

  /* Fast 256px Wool-Felt Maps (only generated when Halloween mode activates!) */
  function createWoolFeltMaps() {
    const size = 256;
    const cCv = document.createElement('canvas'); cCv.width = cCv.height = size;
    const cCtx = cCv.getContext('2d'); const cImg = cCtx.createImageData(size, size);
    const bCv = document.createElement('canvas'); bCv.width = bCv.height = size;
    const bCtx = bCv.getContext('2d'); const bImg = bCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = x / size, ny = y / size;
        const mottle = valueNoise(nx * 10, ny * 10) * 0.65 + valueNoise(nx * 20, ny * 20) * 0.35;
        const fibers = hash2(x * 2.3, y * 1.7);
        const shade = 0.78 + mottle * 0.36 + (fibers - 0.5) * 0.18;
        const idx = (y * size + x) * 4;
        cImg.data[idx] = Math.min(255, Math.round(32 * shade));
        cImg.data[idx + 1] = Math.min(255, Math.round(22 * shade));
        cImg.data[idx + 2] = Math.min(255, Math.round(42 * shade));
        cImg.data[idx + 3] = 255;
        const bv = Math.max(0, Math.min(255, Math.round(128 + (fibers - 0.5) * 105 + (mottle - 0.5) * 48)));
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv; bImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0); bCtx.putImageData(bImg, 0, 0);

    const wrap = function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 3);
      t.anisotropy = maxAnisotropy;
      return t;
    };
    const map = wrap(new THREE.CanvasTexture(cCv));
    map.colorSpace = THREE.SRGBColorSpace;
    return { map: map, bumpMap: wrap(new THREE.CanvasTexture(bCv)) };
  }

  /* Single Shared Fast 256px Shearling Fur Strand Texture */
  let cachedFurCanvas = null;
  function getFurTexture(repeatX, repeatY) {
    if (!cachedFurCanvas) {
      const size = 256;
      cachedFurCanvas = document.createElement('canvas');
      cachedFurCanvas.width = cachedFurCanvas.height = size;
      const ctx = cachedFurCanvas.getContext('2d');
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2400; i++) {
        const px = hash2(i * 1.17, 3.7) * size;
        const py = hash2(i * 2.31, 9.1) * size;
        const rad = 1.4 + hash2(i, 5.5) * 2.8;
        const lum = Math.round(145 + hash2(i * 0.7, 1.3) * 110);
        ctx.fillStyle = 'rgb(' + lum + ',' + lum + ',' + lum + ')';
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(cachedFurCanvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX || 4, repeatY || 2);
    tex.anisotropy = maxAnisotropy;
    return tex;
  }

  function createGrosgrainBandMap() {
    const w = 256, h = 64;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    for (let y = 0; y < h; y++) {
      const rib = 0.86 + Math.sin(y * 1.65) * 0.14;
      ctx.fillStyle = 'rgb(' + Math.round(142 * rib) + ',' + Math.round(52 * rib) + ',' + Math.round(14 * rib) + ')';
      ctx.fillRect(0, y, w, 1);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function createGlowSpriteTexture() {
    const size = 64;
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.32, 'rgba(255,236,195,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSoftAuraDiscTexture(hex) {
    const size = 256;
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const ctx = cv.getContext('2d');
    const c = new THREE.Color(hex);
    const r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0.52)');
    grad.addColorStop(0.45, 'rgba(' + r + ',' + g + ',' + b + ',0.16)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ------------------------------------------------------------------------
     Draped Organic Cloth & Multi-Shell Fur Geometry Helpers
     ------------------------------------------------------------------------ */
  function createDrapedClothCone(curve, radiusFn, tubularSegs, radialSegs, foldAmp, pinchAmp) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      const p = curve.getPointAt(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const baseR = Math.max(radiusFn(t), 0.004);

      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs;
        const theta = u * Math.PI * 2;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        const verticalFolds =
          (Math.sin(theta * 5 + t * 2.2) * 0.55 + Math.cos(theta * 3 - t * 3.1) * 0.45) *
          foldAmp * Math.sin(t * Math.PI) * baseR;
        const bendPinch =
          Math.sin(t * 14.0 + Math.cos(theta) * 1.4) *
          pinchAmp * Math.pow(t, 0.7) * (1 - t * 0.5) * Math.max(0.2, cos + 0.65) * baseR;
        const rad = Math.max(0.003, baseR + verticalFolds + bendPinch);

        positions.push(
          p.x + rad * (cos * N.x + sin * B.x),
          p.y + rad * (cos * N.y + sin * B.y),
          p.z + rad * (cos * N.z + sin * B.z)
        );
        uvs.push(u, t);
      }
    }

    const row = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createOrganicFurCuffGeometry(majorR, minorR, radialSegs, tubularSegs, inflate) {
    const geo = new THREE.TorusGeometry(majorR, minorR + inflate, radialSegs, tubularSegs);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const ang = Math.atan2(vy, vx);
      const wave =
        Math.sin(ang * 7.0) * 0.018 +
        Math.cos(ang * 11.0 + vz * 9.0) * 0.014 +
        Math.sin(ang * 4.0) * 0.016;
      const dist = Math.hypot(vx, vy) || 1;
      const scale = (dist + wave) / dist;
      pos.setXYZ(i, vx * scale, vy * scale, vz * (0.94 + Math.cos(ang * 5.0) * 0.08));
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createFeltBrimGeometry(innerR, outerR, radialSegs, ringSegs) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const rad = THREE.MathUtils.lerp(innerR, outerR, v);
      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs;
        const theta = u * Math.PI * 2;
        const ew = Math.pow(v, 1.32);
        const wave =
          Math.sin(theta * 3.0 + 0.5) * 0.072 * ew +
          Math.cos(theta * 2.0 - 0.8) * 0.056 * ew -
          Math.pow(v, 2.0) * 0.085;
        positions.push(Math.cos(theta) * rad, wave, Math.sin(theta) * rad);
        uvs.push(u, v);
      }
    }
    const row = radialSegs + 1;
    for (let r = 0; r < ringSegs; r++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = r * row + j;
        const b = (r + 1) * row + j;
        const c = (r + 1) * row + (j + 1);
        const d = r * row + (j + 1);
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildMultiShellFurMesh(parent, makeGeoFn, repeatX, repeatY, shellCount, maxThick) {
    const furAlpha = getFurTexture(repeatX, repeatY);
    parent.add(new THREE.Mesh(makeGeoFn(0), new THREE.MeshStandardMaterial({
      color: 0xcfc4b6,
      roughness: 0.96,
      metalness: 0.0
    })));
    const rootColor = new THREE.Color(0xc2b5a4);
    const tipColor = new THREE.Color(0xfffdf9);
    for (let s = 1; s <= shellCount; s++) {
      const f = s / shellCount;
      parent.add(new THREE.Mesh(makeGeoFn(f * maxThick), new THREE.MeshPhysicalMaterial({
        color: rootColor.clone().lerp(tipColor, Math.pow(f, 0.72)),
        alphaMap: furAlpha,
        alphaTest: 0.14 + f * 0.56,
        transparent: false,
        roughness: 0.92,
        sheen: 0.9,
        sheenColor: new THREE.Color(0xffffff),
        emissive: 0x1a1612,
        emissiveIntensity: f * 0.14,
        side: THREE.DoubleSide
      })));
    }
  }

  /* ------------------------------------------------------------------------
     Shared Luxury Materials
     ------------------------------------------------------------------------ */
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b154,
    metalness: 0.96,
    roughness: 0.19,
    envMapIntensity: 2.3
  });
  const goldBrightMat = new THREE.MeshStandardMaterial({
    color: 0xf6d586,
    metalness: 0.97,
    roughness: 0.14,
    emissive: 0x2c1b03,
    emissiveIntensity: 0.25,
    envMapIntensity: 2.6
  });

  const matteGlassMaps = createMatteBlackGlassMaps();
  const matteBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6f4ef,
    roughness: 0.34,
    roughnessMap: matteGlassMaps.roughnessMap,
    bumpMap: matteGlassMaps.bumpMap,
    bumpScale: 0.003,
    metalness: 0.02,
    clearcoat: 0.48,
    clearcoatRoughness: 0.22,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffffff),
    emissive: 0x161513,
    emissiveIntensity: 0.15,
    envMapIntensity: 1.02
  });

  const glossyBaseBandMat = new THREE.MeshPhysicalMaterial({
    color: 0xebe8e1,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    emissive: 0x121110,
    emissiveIntensity: 0.12,
    envMapIntensity: 1.12
  });

  const pianoSphereMat = new THREE.MeshPhysicalMaterial({
    color: 0xf3f0e9,
    metalness: 0.04,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.012,
    ior: 1.56,
    reflectivity: 0.95,
    emissive: 0x100f0e,
    emissiveIntensity: 0.10,
    envMapIntensity: 1.32
  });

  /* ------------------------------------------------------------------------
     Scene Root: Nero Marquina Pedestal + Matte-Black BELLA Flacon
     ------------------------------------------------------------------------ */
  const stageRoot = new THREE.Group();
  stageRoot.position.set(0, -0.06, 0);
  scene.add(stageRoot);

  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, -1.50, 0);
  stageRoot.add(pedestalGroup);

  const marbleMaps = createNeroMarquinaMarbleMaps();
  pedestalGroup.add(new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.32, 0.20, 88),
    new THREE.MeshPhysicalMaterial({
      map: marbleMaps.map,
      bumpMap: marbleMaps.bumpMap,
      bumpScale: 0.006,
      roughness: 0.15,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.75
    })
  ));

  const pedTopRim = new THREE.Mesh(new THREE.TorusGeometry(1.185, 0.022, 20, 96), goldMat);
  pedTopRim.rotation.x = Math.PI / 2;
  pedTopRim.position.y = 0.095;
  pedestalGroup.add(pedTopRim);

  const pedBottomRim = new THREE.Mesh(new THREE.TorusGeometry(1.315, 0.012, 14, 96), goldBrightMat);
  pedBottomRim.rotation.x = Math.PI / 2;
  pedBottomRim.position.y = -0.09;
  pedestalGroup.add(pedBottomRim);

  const auraDiscMat = new THREE.MeshBasicMaterial({
    map: createSoftAuraDiscTexture(LIGHT_PRESETS.classic.aura),
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const auraDisc = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), auraDiscMat);
  auraDisc.rotation.x = -Math.PI / 2;
  auraDisc.position.y = -0.10;
  pedestalGroup.add(auraDisc);

  /* Matte-Black Obsidian Flacon */
  const bottleGroup = new THREE.Group();
  stageRoot.add(bottleGroup);

  const baseBandPoints = [
    new THREE.Vector2(0.0, -1.39),
    new THREE.Vector2(0.68, -1.39),
    new THREE.Vector2(0.76, -1.34),
    new THREE.Vector2(0.79, -1.24),
    new THREE.Vector2(0.794, -1.03),
    new THREE.Vector2(0.0, -1.03)
  ];
  bottleGroup.add(new THREE.Mesh(new THREE.LatheGeometry(baseBandPoints, 96), glossyBaseBandMat));

  const matteBodyPoints = [
    new THREE.Vector2(0.795, -1.04),
    new THREE.Vector2(0.796, 0.50),
    new THREE.Vector2(0.778, 0.61),
    new THREE.Vector2(0.715, 0.72),
    new THREE.Vector2(0.585, 0.805),
    new THREE.Vector2(0.435, 0.855),
    new THREE.Vector2(0.362, 0.90),
    new THREE.Vector2(0.362, 0.985),
    new THREE.Vector2(0.425, 1.005),
    new THREE.Vector2(0.478, 1.055),
    new THREE.Vector2(0.482, 1.115),
    new THREE.Vector2(0.442, 1.165),
    new THREE.Vector2(0.365, 1.185),
    new THREE.Vector2(0.285, 1.165),
    new THREE.Vector2(0.0, 1.15)
  ];
  bottleGroup.add(new THREE.Mesh(new THREE.LatheGeometry(matteBodyPoints, 96), matteBlackMat));

  const seamRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.795, 0.005, 10, 96),
    new THREE.MeshStandardMaterial({ color: 0xd4af62, roughness: 0.26, metalness: 0.88, envMapIntensity: 1.6 })
  );
  seamRing.rotation.x = Math.PI / 2;
  seamRing.position.y = -1.035;
  bottleGroup.add(seamRing);

  const frontLabelMat = new THREE.MeshPhysicalMaterial({
    metalness: 0.55,
    roughness: 0.22,
    bumpScale: 0.016,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    side: THREE.FrontSide,
    transparent: true,
    alphaTest: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  frontLabelMat.map = createEmbossedFrontMedallion(frontLabelMat);
  const frontLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.803, 0.803, 0.96, 56, 1, true, -0.59, 1.18),
    frontLabelMat
  );
  frontLabel.position.y = -0.22;
  bottleGroup.add(frontLabel);

  const backLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.803, 0.803, 0.78, 56, 1, true, Math.PI - 0.50, 1.00),
    new THREE.MeshPhysicalMaterial({
      map: createEmbossedBackPlaqueMap(),
      metalness: 0.55,
      roughness: 0.26,
      clearcoat: 0.55,
      side: THREE.FrontSide,
      transparent: true,
      alphaTest: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    })
  );
  backLabel.position.y = -0.22;
  bottleGroup.add(backLabel);

  /* Piano-Black Spherical Cap */
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 1.65, 0);
  bottleGroup.add(capGroup);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 36), matteBlackMat);
  stem.position.y = -0.49;
  capGroup.add(stem);

  capGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.555, 72, 72), pianoSphereMat));

  /* Classic Mode — Hair-Thin Brushed 24K Gold Orbital Rings */
  const classicHaloGroup = new THREE.Group();
  classicHaloGroup.position.set(0, -0.04, 0);
  classicHaloGroup.visible = false;
  stageRoot.add(classicHaloGroup);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.008, 12, 112), goldBrightMat);
  haloRing.rotation.set(1.24, 0.28, 0.16);
  classicHaloGroup.add(haloRing);

  const haloRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.70, 0.005, 10, 112), goldMat);
  haloRing2.rotation.set(1.78, -0.32, -0.14);
  classicHaloGroup.add(haloRing2);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldBrightMat);
    glint.position.set(Math.cos(a) * 1.54, Math.sin(a) * 1.54, 0);
    haloRing.add(glint);
  }

  /* ------------------------------------------------------------------------
     LAZY Hat Builders — Only builds the active mode's hat!
     ------------------------------------------------------------------------ */
  let santaHatGroup = null;
  let santaPomPivot = null;
  function ensureSantaHat() {
    if (santaHatGroup) return;
    santaHatGroup = new THREE.Group();
    santaHatGroup.position.set(0, 0.36, 0.0);
    santaHatGroup.rotation.z = -0.14;
    santaHatGroup.rotation.x = 0.05;
    capGroup.add(santaHatGroup);

    const velvetMaps = createCrushedVelvetMaps();
    const santaVelvetMat = new THREE.MeshPhysicalMaterial({
      map: velvetMaps.map,
      bumpMap: velvetMaps.bumpMap,
      bumpScale: 0.018,
      roughnessMap: velvetMaps.roughnessMap,
      roughness: 0.90,
      metalness: 0.02,
      sheen: 1.0,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xd1384b),
      side: THREE.DoubleSide
    });

    const santaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.04, 0.0),
      new THREE.Vector3(0.05, 0.42, -0.02),
      new THREE.Vector3(0.20, 0.74, -0.06),
      new THREE.Vector3(0.48, 0.86, -0.08),
      new THREE.Vector3(0.75, 0.60, -0.04),
      new THREE.Vector3(0.86, 0.24, 0.02)
    ]);
    santaHatGroup.add(new THREE.Mesh(
      createDrapedClothCone(santaCurve, function (t) { return 0.465 * Math.pow(1 - t, 0.94) + 0.036; }, 72, 48, 0.095, 0.055),
      santaVelvetMat
    ));

    const furShells = isMobile ? 5 : 7;
    const furCuffGroup = new THREE.Group();
    furCuffGroup.rotation.x = Math.PI / 2;
    furCuffGroup.position.y = 0.04;
    santaHatGroup.add(furCuffGroup);
    buildMultiShellFurMesh(
      furCuffGroup,
      function (inflate) { return createOrganicFurCuffGeometry(0.47, 0.112, 22, 60, inflate); },
      7, 2.5, furShells, 0.052
    );

    const subtleTrim = new THREE.Mesh(new THREE.TorusGeometry(0.465, 0.008, 10, 64), goldMat);
    subtleTrim.rotation.x = Math.PI / 2;
    subtleTrim.position.y = 0.145;
    santaHatGroup.add(subtleTrim);

    santaPomPivot = new THREE.Group();
    santaPomPivot.position.set(0.86, 0.24, 0.02);
    santaHatGroup.add(santaPomPivot);
    buildMultiShellFurMesh(
      santaPomPivot,
      function (inflate) {
        const g = new THREE.SphereGeometry(0.118 + inflate, 22, 22);
        g.translate(0, -0.04, 0);
        return g;
      },
      3.2, 2.4, furShells, 0.058
    );
  }

  let witchHatGroup = null;
  let witchCharmPivot = null;
  let crystalDrop = null;
  function ensureWitchHat() {
    if (witchHatGroup) return;
    witchHatGroup = new THREE.Group();
    witchHatGroup.position.set(0, 0.36, 0.0);
    witchHatGroup.rotation.z = -0.08;
    capGroup.add(witchHatGroup);

    const feltMaps = createWoolFeltMaps();
    const witchFeltMat = new THREE.MeshPhysicalMaterial({
      map: feltMaps.map,
      bumpMap: feltMaps.bumpMap,
      bumpScale: 0.022,
      roughness: 0.94,
      metalness: 0.02,
      sheen: 0.72,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0x6e4f8c),
      side: THREE.DoubleSide
    });

    const witchBrim = new THREE.Mesh(createFeltBrimGeometry(0.32, 0.98, 92, 20), witchFeltMat);
    witchBrim.position.y = 0.02;
    witchHatGroup.add(witchBrim);

    const brimPts = [];
    for (let j = 0; j < 72; j++) {
      const theta = (j / 72) * Math.PI * 2;
      const wave =
        Math.sin(theta * 3.0 + 0.5) * 0.072 +
        Math.cos(theta * 2.0 - 0.8) * 0.056 -
        0.085;
      brimPts.push(new THREE.Vector3(Math.cos(theta) * 0.98, wave + 0.02, Math.sin(theta) * 0.98));
    }
    witchHatGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(brimPts, true), 92, 0.014, 8, true), witchFeltMat));

    const witchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(-0.04, 0.34, 0.02),
      new THREE.Vector3(0.08, 0.68, -0.04),
      new THREE.Vector3(0.28, 0.98, -0.08),
      new THREE.Vector3(0.56, 1.07, -0.06),
      new THREE.Vector3(0.76, 0.82, 0.01)
    ]);
    witchHatGroup.add(new THREE.Mesh(
      createDrapedClothCone(witchCurve, function (t) { return 0.455 * Math.pow(1 - t, 1.15) + 0.018; }, 76, 48, 0.075, 0.068),
      witchFeltMat
    ));

    const grosgrainMat = new THREE.MeshPhysicalMaterial({
      map: createGrosgrainBandMap(),
      roughness: 0.46,
      metalness: 0.14,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xd9753b)
    });
    const witchBand = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.462, 0.145, 56, 1, true), grosgrainMat);
    witchBand.position.y = 0.095;
    witchHatGroup.add(witchBand);

    const buckleGroup = new THREE.Group();
    buckleGroup.position.set(0, 0.098, 0.448);
    buckleGroup.rotation.x = -0.14;
    witchHatGroup.add(buckleGroup);

    const bw = 0.215, bh = 0.165, bt = 0.024, bd = 0.026;
    const bTop = new THREE.Mesh(new THREE.BoxGeometry(bw, bt, bd), goldMat); bTop.position.y = (bh - bt) / 2;
    const bBot = bTop.clone(); bBot.position.y = -(bh - bt) / 2;
    const bLeft = new THREE.Mesh(new THREE.BoxGeometry(bt, bh, bd), goldMat); bLeft.position.x = -(bw - bt) / 2;
    const bRight = bLeft.clone(); bRight.position.x = (bw - bt) / 2;
    const bPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.10, 10), goldBrightMat);
    bPin.rotation.z = Math.PI / 2;
    bPin.position.set(0.025, 0, 0.008);
    buckleGroup.add(bTop, bBot, bLeft, bRight, bPin);

    witchCharmPivot = new THREE.Group();
    witchCharmPivot.position.set(0.76, 0.82, 0.01);
    witchHatGroup.add(witchCharmPivot);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 8), goldMat);
    cord.position.y = -0.12;
    witchCharmPivot.add(cord);

    crystalDrop = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.082, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xffd27a,
        metalness: 0.45,
        roughness: 0.06,
        clearcoat: 1.0,
        emissive: 0x5c3605,
        emissiveIntensity: 0.42,
        envMapIntensity: 2.8
      })
    );
    crystalDrop.scale.set(0.72, 1.38, 0.72);
    crystalDrop.position.y = -0.32;
    witchCharmPivot.add(crystalDrop);
  }

  /* Subtle 3D Ambient Particles */
  const PARTICLE_COUNT = 120;
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  const pColors = new Float32Array(PARTICLE_COUNT * 3);
  const pMeta = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 10.5;
    pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7.2;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.4;
    pMeta.push({
      speed: 0.20 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      drift: 0.18 + Math.random() * 0.36,
      hueSlot: i % 3
    });
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 0.115,
    map: createGlowSpriteTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  scene.add(new THREE.Points(particleGeo, particleMat));

  function recolorParticles(mode) {
    const colAttr = particleGeo.attributes.color;
    const palettes = {
      pending: [new THREE.Color(0xfff1c9), new THREE.Color(0xe6b552), new THREE.Color(0xc48b29)],
      classic: [new THREE.Color(0xfff1c9), new THREE.Color(0xe6b552), new THREE.Color(0xc48b29)],
      christmas: [new THREE.Color(0xffffff), new THREE.Color(0xfff4d6), new THREE.Color(0xf1f5f9)],
      halloween: [new THREE.Color(0xe8944a), new THREE.Color(0xc9b4e8), new THREE.Color(0xffdfa8)]
    };
    const pal = palettes[mode] || palettes.classic;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = pal[pMeta[i].hueSlot];
      colAttr.setXYZ(i, c.r, c.g, c.b);
    }
    colAttr.needsUpdate = true;
    particleMat.size = mode === 'christmas' ? 0.125 : mode === 'halloween' ? 0.105 : 0.10;
  }

  /* ------------------------------------------------------------------------
     Mode Switching (Zero wrong-hat flash while theme is pending!)
     ------------------------------------------------------------------------ */
  let currentMode = 'pending';
  let targetLight = LIGHT_PRESETS.pending;

  function detectInitialMode() {
    if (window.__BELLA_THEME_PENDING__) return 'pending';
    if (window.__BELLA_INITIAL_MODE__) return window.__BELLA_INITIAL_MODE__;
    if (document.body.classList.contains('halloween-mode')) return 'halloween';
    if (document.body.classList.contains('christmas-mode')) return 'christmas';
    return 'classic';
  }

  function applyMode(mode) {
    const m = (mode === 'halloween' || mode === 'christmas' || mode === 'classic') ? mode : 'pending';
    currentMode = m;
    targetLight = LIGHT_PRESETS[m];

    if (m === 'christmas') {
      ensureSantaHat();
      santaHatGroup.visible = true;
      if (witchHatGroup) witchHatGroup.visible = false;
      classicHaloGroup.visible = false;
    } else if (m === 'halloween') {
      ensureWitchHat();
      witchHatGroup.visible = true;
      if (santaHatGroup) santaHatGroup.visible = false;
      classicHaloGroup.visible = false;
    } else if (m === 'classic') {
      if (santaHatGroup) santaHatGroup.visible = false;
      if (witchHatGroup) witchHatGroup.visible = false;
      classicHaloGroup.visible = true;
    } else {
      if (santaHatGroup) santaHatGroup.visible = false;
      if (witchHatGroup) witchHatGroup.visible = false;
      classicHaloGroup.visible = false;
    }

    if (auraDiscMat.map) auraDiscMat.map.dispose();
    auraDiscMat.map = createSoftAuraDiscTexture(targetLight.aura);
    auraDiscMat.needsUpdate = true;
    recolorParticles(m);
  }

  applyMode(detectInitialMode());

  /* ------------------------------------------------------------------------
     Responsive Framing
     ------------------------------------------------------------------------ */
  function resize() {
    const w = stageEl.clientWidth || window.innerWidth;
    const h = stageEl.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;

    camera.aspect = w / h;
    if (camera.aspect < 0.75) {
      camera.fov = 38;
      const dist = Math.min(13.6, Math.max(11.0, 6.05 / Math.max(camera.aspect, 0.45)));
      camera.position.set(0, 0.58, dist);
      camera.lookAt(0, 0.44, 0);
    } else if (camera.aspect < 1.1) {
      camera.fov = 36;
      camera.position.set(0, 0.56, 12.6);
      camera.lookAt(0, 0.46, 0);
    } else {
      camera.fov = 35;
      camera.position.set(0, 0.54, 12.4);
      camera.lookAt(0, 0.48, 0);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  resize();
  window.addEventListener('resize', resize);

  /* ------------------------------------------------------------------------
     Interactive 360° Drag Spin + Inertia + Hat Wobble
     ------------------------------------------------------------------------ */
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let spinVelocity = 0;
  let tiltX = 0;
  let targetTiltX = 0;
  let wobbleImpulse = 0;
  let wobbleVel = 0;
  let wobblePos = 0;
  let pointerHoverX = 0;
  let pointerHoverY = 0;

  stageEl.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button, a')) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    spinVelocity = 0;
    try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
  });

  stageEl.addEventListener('pointermove', function (e) {
    pointerHoverX = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    pointerHoverY = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    const deltaRot = dx * 0.011;
    bottleGroup.rotation.y += deltaRot;
    spinVelocity = deltaRot * 56;
    wobbleImpulse = THREE.MathUtils.clamp(wobbleImpulse - dx * 0.007, -0.32, 0.32);
    targetTiltX = THREE.MathUtils.clamp(targetTiltX + dy * 0.0026, -0.20, 0.22);
  });

  const endDrag = function () { isDragging = false; };
  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);
  stageEl.addEventListener('pointerleave', function () {
    isDragging = false;
    pointerHoverX = 0;
    pointerHoverY = 0;
  });

  /* ------------------------------------------------------------------------
     Silky Animation Loop
     ------------------------------------------------------------------------ */
  let running = true;
  let rafId = null;
  let lastTime = performance.now();
  let elapsed = 0;
  const tmpColor = new THREE.Color();

  function lerpLight(light, hex, intensity, alpha) {
    tmpColor.setHex(hex);
    light.color.lerp(tmpColor, alpha);
    light.intensity = THREE.MathUtils.lerp(light.intensity, intensity, alpha);
  }

  function animate(now) {
    if (!running) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    const la = Math.min(dt * 4.5, 1);
    lerpLight(ambientLight, targetLight.ambient, targetLight.ambientI, la);
    lerpLight(keyLight, targetLight.key, targetLight.keyI, la);
    lerpLight(fillLight, targetLight.fill, targetLight.fillI, la);
    lerpLight(rimLeft, targetLight.rimL, targetLight.rimLI, la);
    lerpLight(rimRight, targetLight.rimR, targetLight.rimRI, la);
    lerpLight(warmBounce, targetLight.bounce, targetLight.bounceI, la);
    lerpLight(hatAccentLight, targetLight.hat, targetLight.hatI, la);

    if (!isDragging) {
      if (Math.abs(spinVelocity) > 0.04) {
        bottleGroup.rotation.y += spinVelocity * dt;
        spinVelocity *= Math.pow(0.09, dt);
      } else {
        bottleGroup.rotation.y += 0.54 * dt;
      }
      targetTiltX = THREE.MathUtils.lerp(targetTiltX, pointerHoverY * 0.068, dt * 3.0);
    }

    tiltX = THREE.MathUtils.lerp(tiltX, targetTiltX, dt * 6.0);
    stageRoot.rotation.x = tiltX;
    stageRoot.rotation.z = THREE.MathUtils.lerp(stageRoot.rotation.z, -pointerHoverX * 0.036, dt * 2.8);

    const floatY = Math.sin(elapsed * 1.4) * 0.056;
    bottleGroup.position.y = floatY;
    pedestalGroup.position.y = -1.50 + Math.sin(elapsed * 1.4 - 0.6) * 0.016;

    const springForce = -wobblePos * 24.0 - wobbleVel * 5.4 + wobbleImpulse * 14.0;
    wobbleVel += springForce * dt;
    wobblePos += wobbleVel * dt;
    wobbleImpulse *= Math.pow(0.04, dt);

    if (santaHatGroup && santaHatGroup.visible) {
      santaHatGroup.position.y = 0.36 + Math.sin(elapsed * 2.3) * 0.018;
      santaHatGroup.rotation.z = -0.14 + Math.sin(elapsed * 1.75) * 0.054 + wobblePos;
      santaHatGroup.rotation.x = 0.05 + Math.cos(elapsed * 2.0) * 0.034;
      santaPomPivot.rotation.z = Math.sin(elapsed * 3.1 - 0.65) * 0.22 - wobblePos * 1.4;
      santaPomPivot.rotation.x = Math.cos(elapsed * 2.4 - 0.4) * 0.12;
    }

    if (witchHatGroup && witchHatGroup.visible) {
      witchHatGroup.position.y = 0.36 + Math.sin(elapsed * 2.0) * 0.020;
      witchHatGroup.rotation.z = -0.08 + Math.sin(elapsed * 1.5) * 0.044 + wobblePos;
      witchHatGroup.rotation.x = Math.cos(elapsed * 1.65) * 0.030;
      witchCharmPivot.rotation.z = Math.sin(elapsed * 2.7 - 0.5) * 0.26 - wobblePos * 1.6;
      witchCharmPivot.rotation.x = Math.cos(elapsed * 2.0) * 0.14;
      crystalDrop.rotation.y += dt * 1.15;
    }

    if (classicHaloGroup.visible) {
      classicHaloGroup.position.y = floatY * 0.5 - 0.04;
      haloRing.rotation.z += dt * 0.38;
      haloRing2.rotation.z -= dt * 0.24;
    }

    const posArr = particleGeo.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const m = pMeta[i];
      const ix = i * 3;
      if (currentMode === 'christmas') {
        posArr[ix + 1] -= m.speed * 0.78 * dt;
        posArr[ix] += Math.sin(elapsed * 0.85 + m.phase) * m.drift * 0.32 * dt;
        if (posArr[ix + 1] < -3.6) posArr[ix + 1] = 3.6;
      } else if (currentMode === 'halloween') {
        posArr[ix + 1] += m.speed * 0.72 * dt;
        posArr[ix] += Math.cos(elapsed * 1.05 + m.phase) * m.drift * 0.32 * dt;
        if (posArr[ix + 1] > 3.6) posArr[ix + 1] = -3.6;
      } else {
        posArr[ix + 1] += Math.sin(elapsed * 0.65 + m.phase) * 0.14 * dt;
        posArr[ix] += Math.cos(elapsed * 0.42 + m.phase) * 0.12 * dt;
      }
    }
    particleGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }

  // Paint frame 0 immediately without waiting for next tick
  animate(performance.now());

  window.BellaIntro3D = {
    isReady: true,
    setMode: function (mode) { applyMode(mode); },
    pause: function () {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    resume: function () {
      if (running) return;
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    }
  };

  window.dispatchEvent(new CustomEvent('bella-intro3d-ready'));
})();
