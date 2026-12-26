/* ==========================================================================
   بيلا للعطور | BELLA PERFUMES
   Ultra-High-Resolution Real-Time 360° 3D Intro Engine (Three.js WebGL)
   Supports: Classic Luxury | Christmas (Animated Santa Hat) | Halloween (Animated Witch Hat)
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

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
     Renderer Setup (High-DPI Studio Quality)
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
    console.warn('WebGL unavailable for 3D intro, showing fallback:', err);
    window.BellaIntro3D = noopApi;
    return;
  }

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy() || 4, 16);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.26;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.28, 7.6);
  camera.lookAt(0, 0.18, 0);

  /* ------------------------------------------------------------------------
     Procedural Luxury Studio Environment Map (PMREM Softboxes)
     ------------------------------------------------------------------------ */
  function buildStudioEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x090807);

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

    // Overhead warm champagne key softbox
    addPanel(14, 10, 0xfff4d9, [0, 9.5, 2.5], [0, 0, 0], 2.2);
    // Tall front-right crisp white strip (iconic glass bottle vertical specular highlight)
    addPanel(2.0, 15, 0xffffff, [8.2, 1.5, 6.2], [0, 0, 0], 2.9);
    // Tall front-left champagne gold strip
    addPanel(1.9, 14, 0xffd27a, [-8.4, 1.2, 5.2], [0, 0, 0], 2.4);
    // Rear left & right rim strips for razor-sharp crystal silhouette
    addPanel(3.4, 15, 0xffe4ad, [-6.5, 2.0, -7.2], [0, 0, 0], 2.8);
    addPanel(3.4, 15, 0xfff7e6, [6.8, 1.8, -7.0], [0, 0, 0], 2.6);
    // Lower subtle golden bounce
    addPanel(16, 16, 0x6e4710, [0, -8, 0], [0, 0, 0], 1.1);
    // Front soft fill ring card
    addPanel(6, 5, 0xfff0cc, [0, 2.8, 10], [0, 0, 0], 1.45);

    const envRT = pmrem.fromScene(envScene, 0.032);
    scene.environment = envRT.texture;
    pmrem.dispose();
  }

  buildStudioEnvironment();

  /* ------------------------------------------------------------------------
     Dynamic Mode-Adaptive Lighting Rig
     ------------------------------------------------------------------------ */
  const ambientLight = new THREE.AmbientLight(0xfff1d6, 0.55);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff4dc, 2.6);
  keyLight.position.set(4.5, 6.8, 6.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffcb74, 1.35);
  fillLight.position.set(-5.8, 2.8, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffe09c, 2.1);
  rimLight.position.set(-2.5, 4.2, -6.5);
  scene.add(rimLight);

  const underGlowLight = new THREE.PointLight(0xcd9534, 6.0, 9.0, 2.0);
  underGlowLight.position.set(0, -1.65, 1.4);
  scene.add(underGlowLight);

  const accentLight = new THREE.PointLight(0xffd27a, 4.5, 10.0, 2.0);
  accentLight.position.set(2.4, 2.2, 2.2);
  scene.add(accentLight);

  const LIGHT_PRESETS = {
    classic: {
      ambient: 0xfff1d6, ambientI: 0.58,
      key: 0xfff4dc, keyI: 2.65,
      fill: 0xffcb74, fillI: 1.4,
      rim: 0xffe2a0, rimI: 2.2,
      under: 0xcd9534, underI: 6.2,
      accent: 0xffd27a, accentI: 4.0,
      aura: 0xcd9534
    },
    christmas: {
      ambient: 0xffeae4, ambientI: 0.62,
      key: 0xfff4e0, keyI: 2.75,
      fill: 0xf43f5e, fillI: 1.55,
      rim: 0xffe5a8, rimI: 2.5,
      under: 0xe11d48, underI: 5.8,
      accent: 0xffd782, accentI: 5.2,
      aura: 0xc9253f
    },
    halloween: {
      ambient: 0xe6d4ff, ambientI: 0.60,
      key: 0xffe6c4, keyI: 2.55,
      fill: 0xa855f7, fillI: 2.1,
      rim: 0xff8a24, rimI: 2.7,
      under: 0xff6e14, underI: 6.8,
      accent: 0xb86bff, accentI: 5.8,
      aura: 0x8b3dff
    }
  };

  /* ------------------------------------------------------------------------
     Procedural High-DPI Textures
     ------------------------------------------------------------------------ */
  function createWalnutWoodTextures() {
    const w = 1024;
    const h = 512;
    const colCanvas = document.createElement('canvas');
    colCanvas.width = w;
    colCanvas.height = h;
    const c = colCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const b = bumpCanvas.getContext('2d');

    const grad = c.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#5a2f12');
    grad.addColorStop(0.35, '#763e18');
    grad.addColorStop(0.65, '#4b240d');
    grad.addColorStop(1, '#683615');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);

    b.fillStyle = '#808080';
    b.fillRect(0, 0, w, h);

    // Rich curved walnut grain lines
    for (let i = 0; i < 190; i++) {
      const yBase = (i / 190) * h;
      const amp = 4 + Math.sin(i * 0.37) * 9 + (i % 7) * 1.4;
      const freq = 0.008 + (i % 5) * 0.002;
      const phase = i * 0.72;
      const dark = i % 3 === 0;
      c.strokeStyle = dark ? 'rgba(42, 18, 6, 0.32)' : 'rgba(182, 114, 54, 0.22)';
      c.lineWidth = 1.2 + (i % 4) * 0.9;
      b.strokeStyle = dark ? 'rgba(35, 35, 35, 0.35)' : 'rgba(215, 215, 215, 0.28)';
      b.lineWidth = c.lineWidth;

      c.beginPath();
      b.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = yBase + Math.sin(x * freq + phase) * amp + Math.cos(x * 0.022 + i) * 2.5;
        if (x === 0) {
          c.moveTo(x, yy);
          b.moveTo(x, yy);
        } else {
          c.lineTo(x, yy);
          b.lineTo(x, yy);
        }
      }
      c.stroke();
      b.stroke();
    }

    // Subtle warm wood knot highlights
    for (let k = 0; k < 4; k++) {
      const kx = 180 + k * 230;
      const ky = 110 + (k % 2) * 240;
      const kr = c.createRadialGradient(kx, ky, 4, kx, ky, 52);
      kr.addColorStop(0, 'rgba(35, 14, 4, 0.42)');
      kr.addColorStop(0.55, 'rgba(80, 38, 14, 0.16)');
      kr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = kr;
      c.beginPath();
      c.ellipse(kx, ky, 58, 22, 0.15, 0, Math.PI * 2);
      c.fill();
    }

    const map = new THREE.CanvasTexture(colCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    map.wrapS = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.anisotropy = maxAnisotropy;
    bumpMap.wrapS = THREE.RepeatWrapping;

    return { map: map, bumpMap: bumpMap };
  }

  function createFrontMedallionTexture() {
    const size = 1024;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const rOuter = 438;

    function drawFrame(img) {
      ctx.clearRect(0, 0, size, size);

      // Soft outer metallic drop shadow
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter + 18, 0, Math.PI * 2);
      const shadowG = ctx.createRadialGradient(cx, cy, rOuter - 20, cx, cy, rOuter + 24);
      shadowG.addColorStop(0, 'rgba(0,0,0,0.65)');
      shadowG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shadowG;
      ctx.fill();
      ctx.restore();

      // Brushed gold outer medallion rim
      const goldRim = ctx.createLinearGradient(cx - rOuter, cy - rOuter, cx + rOuter, cy + rOuter);
      goldRim.addColorStop(0, '#9c6711');
      goldRim.addColorStop(0.28, '#f9e39e');
      goldRim.addColorStop(0.55, '#be8019');
      goldRim.addColorStop(0.82, '#fff0bd');
      goldRim.addColorStop(1, '#8a590c');

      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.fillStyle = goldRim;
      ctx.fill();

      // Inner obsidian velvet disc
      const rInner = rOuter - 20;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
      ctx.clip();

      const bgG = ctx.createRadialGradient(cx, cy - 80, 40, cx, cy, rInner);
      bgG.addColorStop(0, '#171410');
      bgG.addColorStop(0.65, '#070605');
      bgG.addColorStop(1, '#020202');
      ctx.fillStyle = bgG;
      ctx.fillRect(cx - rInner, cy - rInner, rInner * 2, rInner * 2);

      if (img) {
        const pad = 26;
        const drawSize = (rInner - pad) * 2;
        ctx.drawImage(img, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
      } else {
        // Immediate elegant fallback monogram before logo.png finishes decoding
        ctx.fillStyle = '#ecc880';
        ctx.font = '700 220px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('B', cx, cy - 42);
        ctx.font = '700 66px Georgia, serif';
        ctx.fillText('BELLA', cx, cy + 128);
        ctx.fillStyle = '#d4cec3';
        ctx.font = '500 32px Georgia, serif';
        ctx.fillText('PERFUMES', cx, cy + 190);
      }
      ctx.restore();

      // Crisp inner hairline gold border
      ctx.beginPath();
      ctx.arc(cx, cy, rInner - 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(236, 200, 128, 0.78)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Glass sheen highlight sweep across top-left of medallion
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.clip();
      const sheen = ctx.createLinearGradient(cx - rOuter, cy - rOuter, cx + rOuter * 0.6, cy + rOuter * 0.3);
      sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
      sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
    }

    drawFrame(null);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;

    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.onload = function () {
      drawFrame(logoImg);
      tex.needsUpdate = true;
    };
    logoImg.src = 'assets/images/logo.png';

    return tex;
  }

  function createBackPlaqueTexture() {
    const w = 1024;
    const h = 768;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');

    ctx.clearRect(0, 0, w, h);

    // Luxury rounded gold-bordered obsidian rear plaque
    const padX = 112;
    const padY = 82;
    const rw = w - padX * 2;
    const rh = h - padY * 2;
    const radius = 58;

    function roundedRect(x, y, ww, hh, rr) {
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + ww, y, x + ww, y + hh, rr);
      ctx.arcTo(x + ww, y + hh, x, y + hh, rr);
      ctx.arcTo(x, y + hh, x, y, rr);
      ctx.arcTo(x, y, x + ww, y, rr);
      ctx.closePath();
    }

    roundedRect(padX, padY, rw, rh, radius);
    const bgG = ctx.createLinearGradient(padX, padY, padX + rw, padY + rh);
    bgG.addColorStop(0, 'rgba(18, 15, 11, 0.94)');
    bgG.addColorStop(0.5, 'rgba(7, 6, 5, 0.96)');
    bgG.addColorStop(1, 'rgba(20, 16, 10, 0.94)');
    ctx.fillStyle = bgG;
    ctx.fill();

    const goldG = ctx.createLinearGradient(padX, padY, padX + rw, padY + rh);
    goldG.addColorStop(0, '#be8019');
    goldG.addColorStop(0.35, '#f6de99');
    goldG.addColorStop(0.68, '#cd9534');
    goldG.addColorStop(1, '#8d5c0d');
    ctx.lineWidth = 10;
    ctx.strokeStyle = goldG;
    ctx.stroke();

    roundedRect(padX + 22, padY + 22, rw - 44, rh - 44, radius - 14);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(236, 200, 128, 0.52)';
    ctx.stroke();

    // Ornamental crest dot
    ctx.fillStyle = '#ecc880';
    ctx.font = '600 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', w / 2, padY + 115);

    ctx.font = '700 88px Georgia, serif';
    ctx.fillStyle = goldG;
    ctx.fillText('BELLA', w / 2, padY + 215);

    ctx.font = '600 42px Georgia, serif';
    ctx.fillStyle = '#f3ece0';
    ctx.fillText('PERFUMES', w / 2, padY + 275);

    // Gold divider
    ctx.strokeStyle = 'rgba(236, 200, 128, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 170, padY + 322);
    ctx.lineTo(w / 2 + 170, padY + 322);
    ctx.stroke();

    ctx.font = '600 32px Georgia, serif';
    ctx.fillStyle = '#ecc880';
    ctx.fillText('EXTRAIT DE PARFUM', w / 2, padY + 388);

    ctx.font = '700 36px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('48H LONGEVITY', w / 2, padY + 454);

    ctx.font = '500 26px Georgia, serif';
    ctx.fillStyle = '#c9bfae';
    ctx.fillText('LUXURY EDITION  •  IRAQ', w / 2, padY + 516);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  }

  function createOilGradientTexture() {
    const w = 128;
    const h = 512;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#f3bf54');
    g.addColorStop(0.14, '#dc8d16');
    g.addColorStop(0.50, '#b56108');
    g.addColorStop(0.84, '#7d3b04');
    g.addColorStop(1.0, '#4d2202');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGlowSpriteTexture(innerColor, midColor) {
    const size = 128;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, innerColor || 'rgba(255, 252, 240, 1)');
    g.addColorStop(0.32, midColor || 'rgba(236, 200, 128, 0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSoftAuraDiscTexture(hex) {
    const size = 512;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    const c = new THREE.Color(hex);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0.68)');
    grad.addColorStop(0.42, 'rgba(' + r + ',' + g + ',' + b + ',0.24)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ------------------------------------------------------------------------
     Custom Sculpted Geometry Helpers (Tapered Spline Cones & Wavy Hat Brims)
     ------------------------------------------------------------------------ */
  function createTaperedSplineCone(curve, radiusFn, tubularSegs, radialSegs) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      const p = curve.getPointAt(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const rad = Math.max(radiusFn(t), 0.002);

      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs;
        const theta = u * Math.PI * 2;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        const vx = p.x + rad * (cos * N.x + sin * B.x);
        const vy = p.y + rad * (cos * N.y + sin * B.y);
        const vz = p.z + rad * (cos * N.z + sin * B.z);
        positions.push(vx, vy, vz);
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

  function createWavyBrimGeometry(innerR, outerR, radialSegs, ringSegs) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const rad = THREE.MathUtils.lerp(innerR, outerR, v);
      for (let j = 0; j <= radialSegs; j++) {
        const u = j / radialSegs;
        const theta = u * Math.PI * 2;
        // Elegant couture 3-lobe undulating wave rising gently toward the edges
        const edgeWeight = Math.pow(v, 1.35);
        const wave =
          Math.sin(theta * 3 + 0.4) * 0.085 * edgeWeight +
          Math.cos(theta * 2 - 0.5) * 0.048 * edgeWeight -
          v * v * 0.055;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad;
        positions.push(x, wave, z);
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

  function createWavyRimTube(outerR, radialSegs) {
    const pts = [];
    for (let j = 0; j < radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const wave =
        Math.sin(theta * 3 + 0.4) * 0.085 +
        Math.cos(theta * 2 - 0.5) * 0.048 -
        0.055;
      pts.push(new THREE.Vector3(Math.cos(theta) * outerR, wave, Math.sin(theta) * outerR));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 128, 0.014, 12, true);
  }

  /* ------------------------------------------------------------------------
     Shared Luxury Materials
     ------------------------------------------------------------------------ */
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8b95b,
    metalness: 0.96,
    roughness: 0.16,
    clearcoat: 0.45,
    clearcoatRoughness: 0.1,
    envMapIntensity: 2.35
  });

  const goldBrightMat = new THREE.MeshPhysicalMaterial({
    color: 0xffdf8c,
    metalness: 0.98,
    roughness: 0.12,
    emissive: 0x3b2403,
    emissiveIntensity: 0.35,
    envMapIntensity: 2.6
  });

  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x09080a,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6
  });

  /* ------------------------------------------------------------------------
     Scene Root: Turntable + Pedestal + Bottle
     ------------------------------------------------------------------------ */
  const stageRoot = new THREE.Group();
  stageRoot.position.set(0, -0.06, 0);
  scene.add(stageRoot);

  // Sculpted Floating Obsidian & Gold Pedestal
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, -1.48, 0);
  stageRoot.add(pedestalGroup);

  const pedBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.32, 0.20, 88),
    obsidianMat
  );
  pedestalGroup.add(pedBody);

  const pedTopRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.026, 24, 108),
    goldMat
  );
  pedTopRim.rotation.x = Math.PI / 2;
  pedTopRim.position.y = 0.095;
  pedestalGroup.add(pedTopRim);

  const pedBottomRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.31, 0.014, 16, 108),
    goldBrightMat
  );
  pedBottomRim.rotation.x = Math.PI / 2;
  pedBottomRim.position.y = -0.09;
  pedestalGroup.add(pedBottomRim);

  const auraDiscMat = new THREE.MeshBasicMaterial({
    map: createSoftAuraDiscTexture(LIGHT_PRESETS.classic.aura),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const auraDisc = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), auraDiscMat);
  auraDisc.rotation.x = -Math.PI / 2;
  auraDisc.position.y = -0.10;
  pedestalGroup.add(auraDisc);

  /* ------------------------------------------------------------------------
     BELLA PERFUMES Ultra-High-Res 3D Flacon
     ------------------------------------------------------------------------ */
  const bottleGroup = new THREE.Group();
  stageRoot.add(bottleGroup);

  // Inner Golden Perfume Oil Liquid (warm amber glow from all 360°)
  const oilPoints = [
    new THREE.Vector2(0.0, -1.03),
    new THREE.Vector2(0.71, -1.03),
    new THREE.Vector2(0.77, -0.96),
    new THREE.Vector2(0.79, -0.82),
    new THREE.Vector2(0.79, 0.34),
    new THREE.Vector2(0.76, 0.39),
    new THREE.Vector2(0.62, 0.405),
    new THREE.Vector2(0.0, 0.395)
  ];
  const oilGeo = new THREE.LatheGeometry(oilPoints, 96);
  const oilMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: createOilGradientTexture(),
    metalness: 0.24,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    emissive: 0x421d02,
    emissiveIntensity: 0.44,
    transparent: false,
    envMapIntensity: 2.05
  });
  const oilMesh = new THREE.Mesh(oilGeo, oilMat);
  oilMesh.renderOrder = 1;
  bottleGroup.add(oilMesh);

  // Radiant golden inner core for luscious internal backlight shimmer
  const coreGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.08, 48);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffb338,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = -0.32;
  bottleGroup.add(coreMesh);

  // Thick Chamfered Crystal Base Slab (signature luxury heavy bottom)
  const baseGlassPoints = [
    new THREE.Vector2(0.0, -1.36),
    new THREE.Vector2(0.76, -1.36),
    new THREE.Vector2(0.86, -1.30),
    new THREE.Vector2(0.88, -1.16),
    new THREE.Vector2(0.88, -1.03),
    new THREE.Vector2(0.77, -1.03),
    new THREE.Vector2(0.0, -1.03)
  ];
  const baseGlassGeo = new THREE.LatheGeometry(baseGlassPoints, 96);
  const baseGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffdf9e,
    metalness: 0.18,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 2.6,
    emissive: 0x3a2003,
    emissiveIntensity: 0.25
  });
  const baseGlassMesh = new THREE.Mesh(baseGlassGeo, baseGlassMat);
  baseGlassMesh.renderOrder = 2;
  bottleGroup.add(baseGlassMesh);

  // Curved Internal Glass Dip-Tube
  const dipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.88, 0),
    new THREE.Vector3(0.02, 0.25, 0.02),
    new THREE.Vector3(0.08, -0.45, 0.05),
    new THREE.Vector3(0.24, -1.01, 0.09)
  ]);
  const dipTube = new THREE.Mesh(
    new THREE.TubeGeometry(dipCurve, 42, 0.024, 14, false),
    new THREE.MeshPhysicalMaterial({
      color: 0xfff8ea,
      transparent: true,
      opacity: 0.48,
      roughness: 0.06,
      metalness: 0.1,
      envMapIntensity: 2.0
    })
  );
  dipTube.renderOrder = 2;
  bottleGroup.add(dipTube);

  // Outer Crystal Glass Flacon Shell (96 radial segments)
  const glassPoints = [
    new THREE.Vector2(0.0, -1.365),
    new THREE.Vector2(0.76, -1.365),
    new THREE.Vector2(0.86, -1.30),
    new THREE.Vector2(0.882, -1.16),
    new THREE.Vector2(0.885, 0.34),
    new THREE.Vector2(0.855, 0.49),
    new THREE.Vector2(0.74, 0.62),
    new THREE.Vector2(0.55, 0.72),
    new THREE.Vector2(0.36, 0.78),
    new THREE.Vector2(0.285, 0.83),
    new THREE.Vector2(0.285, 0.99),
    new THREE.Vector2(0.335, 1.02),
    new THREE.Vector2(0.335, 1.07),
    new THREE.Vector2(0.27, 1.09)
  ];
  const glassGeo = new THREE.LatheGeometry(glassPoints, 96);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff7e8,
    metalness: 0.06,
    roughness: 0.028,
    ior: 1.54,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    envMapIntensity: 2.85
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.renderOrder = 3;
  bottleGroup.add(glassMesh);

  // Crisp subtle Fresnel-like rim outline glass glow
  const shoulderRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.855, 0.008, 12, 96),
    goldBrightMat
  );
  shoulderRing.rotation.x = Math.PI / 2;
  shoulderRing.position.y = 0.44;
  shoulderRing.material = goldBrightMat.clone();
  shoulderRing.material.transparent = true;
  shoulderRing.material.opacity = 0.28;
  bottleGroup.add(shoulderRing);

  // 24K Brushed Gold Neck Collar & Ribbed Atomizer
  const collarPoints = [
    new THREE.Vector2(0.27, 0.82),
    new THREE.Vector2(0.365, 0.82),
    new THREE.Vector2(0.385, 0.86),
    new THREE.Vector2(0.385, 0.94),
    new THREE.Vector2(0.355, 0.96),
    new THREE.Vector2(0.368, 0.985),
    new THREE.Vector2(0.368, 1.06),
    new THREE.Vector2(0.34, 1.095),
    new THREE.Vector2(0.39, 1.11),
    new THREE.Vector2(0.39, 1.145),
    new THREE.Vector2(0.29, 1.16)
  ];
  const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarPoints, 84), goldMat);
  collarMesh.renderOrder = 4;
  bottleGroup.add(collarMesh);

  // Curved Front Medallion Label (+Z facing camera)
  const frontTex = createFrontMedallionTexture();
  const frontLabelGeo = new THREE.CylinderGeometry(0.898, 0.898, 0.96, 56, 1, true, -0.56, 1.12);
  const frontLabelMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    roughness: 0.22,
    metalness: 0.34,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const frontLabel = new THREE.Mesh(frontLabelGeo, frontLabelMat);
  frontLabel.position.y = -0.26;
  frontLabel.renderOrder = 5;
  bottleGroup.add(frontLabel);

  // Curved Back Luxury Gold Plaque (-Z rear side)
  const backTex = createBackPlaqueTexture();
  const backLabelGeo = new THREE.CylinderGeometry(0.898, 0.898, 0.78, 56, 1, true, Math.PI - 0.48, 0.96);
  const backLabelMat = new THREE.MeshPhysicalMaterial({
    map: backTex,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    roughness: 0.24,
    metalness: 0.38,
    clearcoat: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const backLabel = new THREE.Mesh(backLabelGeo, backLabelMat);
  backLabel.position.y = -0.26;
  backLabel.renderOrder = 5;
  bottleGroup.add(backLabel);

  /* ------------------------------------------------------------------------
     Signature Spherical Wooden Cap (capGroup)
     ------------------------------------------------------------------------ */
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 1.50, 0);
  bottleGroup.add(capGroup);

  const woodTextures = createWalnutWoodTextures();
  const woodCapMat = new THREE.MeshPhysicalMaterial({
    map: woodTextures.map,
    bumpMap: woodTextures.bumpMap,
    bumpScale: 0.015,
    roughness: 0.32,
    metalness: 0.03,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.05
  });
  const capSphere = new THREE.Mesh(new THREE.SphereGeometry(0.49, 72, 72), woodCapMat);
  capSphere.renderOrder = 4;
  capGroup.add(capSphere);

  // Gleaming 24K gold collar seat ring beneath the wooden sphere
  const capSeatRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.028, 20, 72),
    goldBrightMat
  );
  capSeatRing.rotation.x = Math.PI / 2;
  capSeatRing.position.y = -0.37;
  capGroup.add(capSeatRing);

  /* ------------------------------------------------------------------------
     Classic Mode — 3D Floating 24K Gold Orbital Halo Ring
     ------------------------------------------------------------------------ */
  const classicHaloGroup = new THREE.Group();
  classicHaloGroup.position.set(0, -0.05, 0);
  stageRoot.add(classicHaloGroup);

  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.012, 16, 128),
    goldBrightMat
  );
  haloRing.rotation.set(1.22, 0.28, 0.18);
  classicHaloGroup.add(haloRing);

  const haloRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.72, 0.006, 12, 128),
    goldMat
  );
  haloRing2.rotation.set(1.78, -0.35, -0.14);
  classicHaloGroup.add(haloRing2);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bead = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.042, 0),
      goldBrightMat
    );
    bead.position.set(Math.cos(a) * 1.56, Math.sin(a) * 1.56, 0);
    haloRing.add(bead);
  }

  /* ------------------------------------------------------------------------
     Christmas Mode — 3D Royal Velvet Santa Hat (Animated on Bottle Cap)
     ------------------------------------------------------------------------ */
  const santaHatGroup = new THREE.Group();
  santaHatGroup.position.set(0, 0.34, 0.01);
  santaHatGroup.rotation.z = -0.15;
  santaHatGroup.rotation.x = 0.05;
  capGroup.add(santaHatGroup);

  const santaVelvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x8a0c1b,
    roughness: 0.82,
    metalness: 0.02,
    sheen: 1.0,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xe63950),
    emissive: 0x1a0205,
    emissiveIntensity: 0.24,
    side: THREE.DoubleSide
  });

  const santaFurMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8f0,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xffffff),
    emissive: 0x241c14,
    emissiveIntensity: 0.14
  });

  // Plush snowy-white fur brim
  const furBrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.43, 0.118, 28, 72),
    santaFurMat
  );
  furBrim.rotation.x = Math.PI / 2;
  furBrim.position.y = 0.02;
  santaHatGroup.add(furBrim);

  // Soft sculpted micro-puffs ringing the fur brim for ultra-plush 3D realism
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.088 + (i % 3) * 0.012, 18, 18),
      santaFurMat
    );
    puff.position.set(Math.cos(a) * 0.44, 0.025 + Math.sin(i * 1.9) * 0.016, Math.sin(a) * 0.44);
    santaHatGroup.add(puff);
  }

  // Thin 24K gold satin piping tucked along the fur-to-velvet seam
  const santaGoldPiping = new THREE.Mesh(
    new THREE.TorusGeometry(0.415, 0.016, 14, 72),
    goldBrightMat
  );
  santaGoldPiping.rotation.x = Math.PI / 2;
  santaGoldPiping.position.y = 0.10;
  santaHatGroup.add(santaGoldPiping);

  // Gracefully curved drooping royal crimson velvet cone
  const santaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.06, 0.0),
    new THREE.Vector3(0.04, 0.44, -0.02),
    new THREE.Vector3(0.18, 0.78, -0.06),
    new THREE.Vector3(0.46, 0.90, -0.09),
    new THREE.Vector3(0.72, 0.68, -0.05),
    new THREE.Vector3(0.84, 0.34, 0.02)
  ]);
  const santaBodyGeo = createTaperedSplineCone(
    santaCurve,
    function (t) {
      return 0.415 * Math.pow(1 - t, 0.94) + 0.036;
    },
    64,
    40
  );
  const santaBody = new THREE.Mesh(santaBodyGeo, santaVelvetMat);
  santaHatGroup.add(santaBody);

  // Animated drooping pearl-white fluffy pom-pom at tip
  const santaPomPivot = new THREE.Group();
  santaPomPivot.position.set(0.84, 0.34, 0.02);
  santaHatGroup.add(santaPomPivot);

  const santaPomCore = new THREE.Mesh(new THREE.SphereGeometry(0.138, 28, 28), santaFurMat);
  santaPomCore.position.y = -0.02;
  santaPomPivot.add(santaPomCore);

  for (let i = 0; i < 8; i++) {
    const phi = (i / 8) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), santaFurMat);
    tuft.position.set(Math.cos(phi) * 0.095, Math.sin(i * 1.4) * 0.055 - 0.02, Math.sin(phi) * 0.095);
    santaPomPivot.add(tuft);
  }

  // Tiny sculpted golden star accent near front-right brim
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 0.072 : 0.031;
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const sx = Math.cos(ang) * rad;
    const sy = Math.sin(ang) * rad;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();
  const miniStarGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2
  });
  miniStarGeo.center();

  const santaAccentStar = new THREE.Mesh(miniStarGeo, goldBrightMat);
  santaAccentStar.position.set(-0.24, 0.16, 0.40);
  santaAccentStar.rotation.set(-0.2, -0.45, 0.18);
  santaHatGroup.add(santaAccentStar);

  /* ------------------------------------------------------------------------
     Halloween Mode — 3D Couture Gothic Witch Hat (Animated on Bottle Cap)
     ------------------------------------------------------------------------ */
  const witchHatGroup = new THREE.Group();
  witchHatGroup.position.set(0, 0.34, 0.0);
  witchHatGroup.rotation.z = -0.09;
  capGroup.add(witchHatGroup);

  const witchVelvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e0d36,
    roughness: 0.68,
    metalness: 0.08,
    sheen: 1.0,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xc084fc),
    side: THREE.DoubleSide
  });

  const witchBandMat = new THREE.MeshPhysicalMaterial({
    color: 0xe85d0c,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0x5c2004,
    emissiveIntensity: 0.55,
    clearcoat: 0.65
  });

  // Wide undulating couture velvet brim
  const witchBrim = new THREE.Mesh(
    createWavyBrimGeometry(0.32, 0.94, 96, 18),
    witchVelvetMat
  );
  witchBrim.position.y = 0.02;
  witchHatGroup.add(witchBrim);

  // Delicate luminous pumpkin-orange/gold rim along brim edge
  const witchBrimTrim = new THREE.Mesh(
    createWavyRimTube(0.94, 96),
    witchBandMat
  );
  witchBrimTrim.position.y = 0.02;
  witchHatGroup.add(witchBrimTrim);

  // Tall crooked S-curved gothic spire
  const witchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(-0.04, 0.34, 0.02),
    new THREE.Vector3(0.09, 0.68, -0.04),
    new THREE.Vector3(0.28, 0.98, -0.09),
    new THREE.Vector3(0.56, 1.08, -0.07),
    new THREE.Vector3(0.76, 0.88, 0.01)
  ]);
  const witchBody = new THREE.Mesh(
    createTaperedSplineCone(
      witchCurve,
      function (t) {
        return 0.43 * Math.pow(1 - t, 1.16) + 0.016;
      },
      72,
      44
    ),
    witchVelvetMat
  );
  witchHatGroup.add(witchBody);

  // Molten pumpkin-orange silk hat band wrapped around cone base
  const witchBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.435, 0.14, 64, 1, true),
    witchBandMat
  );
  witchBand.position.y = 0.095;
  witchHatGroup.add(witchBand);

  // Sculpted 3D rectangular 24K gold buckle on the front (+Z)
  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0, 0.098, 0.425);
  buckleGroup.rotation.x = -0.14;
  witchHatGroup.add(buckleGroup);

  const bOuterW = 0.21;
  const bOuterH = 0.165;
  const bBar = 0.026;
  const buckleTop = new THREE.Mesh(new THREE.BoxGeometry(bOuterW, bBar, 0.028), goldBrightMat);
  buckleTop.position.y = (bOuterH - bBar) / 2;
  const buckleBot = buckleTop.clone();
  buckleBot.position.y = -(bOuterH - bBar) / 2;
  const buckleLeft = new THREE.Mesh(new THREE.BoxGeometry(bBar, bOuterH, 0.028), goldBrightMat);
  buckleLeft.position.x = -(bOuterW - bBar) / 2;
  const buckleRight = buckleLeft.clone();
  buckleRight.position.x = (bOuterW - bBar) / 2;
  const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(bOuterW - bBar * 1.4, bOuterH - bBar * 1.4, 0.016), obsidianMat);
  buckleGroup.add(buckleTop, buckleBot, buckleLeft, buckleRight, buckleInner);

  // Animated dangling glowing golden star charm from spire tip
  const witchCharmPivot = new THREE.Group();
  witchCharmPivot.position.set(0.76, 0.88, 0.01);
  witchHatGroup.add(witchCharmPivot);

  const charmThread = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.24, 8),
    goldBrightMat
  );
  charmThread.position.y = -0.12;
  witchCharmPivot.add(charmThread);

  const charmStar = new THREE.Mesh(miniStarGeo, goldBrightMat);
  charmStar.scale.setScalar(1.35);
  charmStar.position.y = -0.26;
  witchCharmPivot.add(charmStar);

  /* ------------------------------------------------------------------------
     Distant Orbiting 3D Silhouetted Bats (Halloween Mode Only)
     ------------------------------------------------------------------------ */
  const batsGroup = new THREE.Group();
  stageRoot.add(batsGroup);
  const batMat = new THREE.MeshBasicMaterial({
    color: 0x160a24,
    side: THREE.DoubleSide
  });
  const batInstances = [];

  function createMiniBat() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), batMat);
    body.scale.set(0.7, 1.0, 1.4);
    g.add(body);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.14, 0.10, 0.26, 0.02);
    wingShape.quadraticCurveTo(0.19, -0.05, 0.12, -0.02);
    wingShape.quadraticCurveTo(0.06, -0.09, 0, -0.04);
    wingShape.closePath();
    const wingGeo = new THREE.ShapeGeometry(wingShape);

    const leftWing = new THREE.Mesh(wingGeo, batMat);
    const rightWing = new THREE.Mesh(wingGeo, batMat);
    rightWing.scale.x = -1;
    g.add(leftWing, rightWing);

    return { group: g, leftWing: leftWing, rightWing: rightWing };
  }

  for (let i = 0; i < 3; i++) {
    const bat = createMiniBat();
    bat.radius = 2.35 + i * 0.48;
    bat.yBase = 0.65 + (i - 1) * 0.72;
    bat.angle = i * 2.15;
    bat.speed = 0.46 + i * 0.11;
    bat.flapOffset = i * 1.9;
    bat.group.scale.setScalar(0.85 + i * 0.14);
    batsGroup.add(bat.group);
    batInstances.push(bat);
  }

  /* ------------------------------------------------------------------------
     3D Depth Particles (Classic Stardust | Christmas Snow | Halloween Embers)
     ------------------------------------------------------------------------ */
  const PARTICLE_COUNT = 190;
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  const pColors = new Float32Array(PARTICLE_COUNT * 3);
  const pMeta = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const x = (Math.random() - 0.5) * 10.5;
    const y = (Math.random() - 0.5) * 7.2;
    const z = (Math.random() - 0.5) * 6.8;
    pPositions[i * 3] = x;
    pPositions[i * 3 + 1] = y;
    pPositions[i * 3 + 2] = z;
    pMeta.push({
      speed: 0.25 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      drift: 0.22 + Math.random() * 0.48,
      hueSlot: i % 3
    });
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

  const particleMat = new THREE.PointsMaterial({
    size: 0.135,
    map: createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(255,235,190,0.52)'),
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const particlePoints = new THREE.Points(particleGeo, particleMat);
  scene.add(particlePoints);

  function recolorParticles(mode) {
    const colAttr = particleGeo.attributes.color;
    const palettes = {
      classic: [new THREE.Color(0xfff1c9), new THREE.Color(0xe6b552), new THREE.Color(0xbe8019)],
      christmas: [new THREE.Color(0xffffff), new THREE.Color(0xffeec2), new THREE.Color(0xf8fafc)],
      halloween: [new THREE.Color(0xff8a24), new THREE.Color(0xc084fc), new THREE.Color(0xffd27a)]
    };
    const pal = palettes[mode] || palettes.classic;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = pal[pMeta[i].hueSlot];
      colAttr.setXYZ(i, c.r, c.g, c.b);
    }
    colAttr.needsUpdate = true;
    particleMat.size = mode === 'christmas' ? 0.145 : mode === 'halloween' ? 0.13 : 0.115;
  }

  /* ------------------------------------------------------------------------
     Mode Switching (Smooth Live Transitions)
     ------------------------------------------------------------------------ */
  let currentMode = 'classic';
  let targetLight = LIGHT_PRESETS.classic;

  function detectInitialMode() {
    if (document.body.classList.contains('halloween-mode')) return 'halloween';
    if (document.body.classList.contains('christmas-mode')) return 'christmas';
    return 'classic';
  }

  function applyMode(mode) {
    const m = (mode === 'halloween' || mode === 'christmas') ? mode : 'classic';
    currentMode = m;
    targetLight = LIGHT_PRESETS[m];

    santaHatGroup.visible = (m === 'christmas');
    witchHatGroup.visible = (m === 'halloween');
    batsGroup.visible = (m === 'halloween');
    classicHaloGroup.visible = (m === 'classic');

    // Update aura tint texture beneath pedestal
    if (auraDiscMat.map) auraDiscMat.map.dispose();
    auraDiscMat.map = createSoftAuraDiscTexture(targetLight.aura);
    auraDiscMat.needsUpdate = true;

    recolorParticles(m);
  }

  applyMode(detectInitialMode());

  /* ------------------------------------------------------------------------
     Responsive Sizing & Full-Height Framing (Desktop & Mobile Portrait)
     ------------------------------------------------------------------------ */
  function resize() {
    const w = stageEl.clientWidth || window.innerWidth;
    const h = stageEl.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;

    camera.aspect = w / h;
    // Frame entire silhouette (pedestal -> bottle -> tall animated hat) cleanly between header & CTA
    if (camera.aspect < 0.75) {
      camera.fov = 38;
      const dist = Math.min(13.4, Math.max(10.8, 5.95 / Math.max(camera.aspect, 0.45)));
      camera.position.set(0, 0.58, dist);
      camera.lookAt(0, 0.42, 0);
    } else if (camera.aspect < 1.1) {
      camera.fov = 36;
      camera.position.set(0, 0.56, 12.6);
      camera.lookAt(0, 0.44, 0);
    } else {
      camera.fov = 35;
      camera.position.set(0, 0.54, 12.4);
      camera.lookAt(0, 0.46, 0);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  resize();
  window.addEventListener('resize', resize);

  /* ------------------------------------------------------------------------
     Interactive 360° Drag Spin + Inertia + Hover Parallax + Hat Wobble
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
    const nx = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    const ny = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
    pointerHoverX = nx;
    pointerHoverY = ny;

    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    const deltaRot = dx * 0.0115;
    bottleGroup.rotation.y += deltaRot;
    spinVelocity = deltaRot * 58;
    wobbleImpulse = THREE.MathUtils.clamp(wobbleImpulse - dx * 0.008, -0.35, 0.35);
    targetTiltX = THREE.MathUtils.clamp(targetTiltX + dy * 0.0028, -0.22, 0.24);
  });

  function endDrag() {
    isDragging = false;
  }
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
  let firstFrameRendered = false;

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

    // Smooth lighting transitions across modes
    const la = Math.min(dt * 4.5, 1);
    lerpLight(ambientLight, targetLight.ambient, targetLight.ambientI, la);
    lerpLight(keyLight, targetLight.key, targetLight.keyI, la);
    lerpLight(fillLight, targetLight.fill, targetLight.fillI, la);
    lerpLight(rimLight, targetLight.rim, targetLight.rimI, la);
    lerpLight(underGlowLight, targetLight.under, targetLight.underI, la);
    lerpLight(accentLight, targetLight.accent, targetLight.accentI, la);

    // Continuous majestic 360° spin + drag inertia
    if (!isDragging) {
      if (Math.abs(spinVelocity) > 0.04) {
        bottleGroup.rotation.y += spinVelocity * dt;
        spinVelocity *= Math.pow(0.09, dt);
      } else {
        bottleGroup.rotation.y += 0.58 * dt;
      }
      targetTiltX = THREE.MathUtils.lerp(targetTiltX, pointerHoverY * 0.075, dt * 3.0);
    }

    tiltX = THREE.MathUtils.lerp(tiltX, targetTiltX, dt * 6.0);
    stageRoot.rotation.x = tiltX;
    stageRoot.rotation.z = THREE.MathUtils.lerp(
      stageRoot.rotation.z,
      -pointerHoverX * 0.04,
      dt * 2.8
    );

    // Delicate luxury levitation bobbing
    const floatY = Math.sin(elapsed * 1.45) * 0.068;
    bottleGroup.position.y = floatY;
    pedestalGroup.position.y = -1.48 + Math.sin(elapsed * 1.45 - 0.6) * 0.02;

    // Responsive spring physics for playful hat wobble
    const springForce = -wobblePos * 26.0 - wobbleVel * 5.2 + wobbleImpulse * 16.0;
    wobbleVel += springForce * dt;
    wobblePos += wobbleVel * dt;
    wobbleImpulse *= Math.pow(0.04, dt);

    // Living Santa Hat animation (Christmas)
    if (santaHatGroup.visible) {
      santaHatGroup.position.y = 0.34 + Math.sin(elapsed * 2.5) * 0.022;
      santaHatGroup.rotation.z = -0.15 + Math.sin(elapsed * 1.9) * 0.065 + wobblePos;
      santaHatGroup.rotation.x = 0.05 + Math.cos(elapsed * 2.2) * 0.045;
      santaPomPivot.rotation.z = Math.sin(elapsed * 3.4 - 0.65) * 0.24 - wobblePos * 1.5;
      santaPomPivot.rotation.x = Math.cos(elapsed * 2.7 - 0.4) * 0.14;
      santaAccentStar.rotation.z = 0.18 + Math.sin(elapsed * 3.1) * 0.25;
    }

    // Living Couture Witch Hat animation (Halloween)
    if (witchHatGroup.visible) {
      witchHatGroup.position.y = 0.34 + Math.sin(elapsed * 2.15) * 0.024;
      witchHatGroup.rotation.z = -0.09 + Math.sin(elapsed * 1.65) * 0.052 + wobblePos;
      witchHatGroup.rotation.x = Math.cos(elapsed * 1.8) * 0.038;
      witchCharmPivot.rotation.z = Math.sin(elapsed * 2.9 - 0.5) * 0.30 - wobblePos * 1.8;
      witchCharmPivot.rotation.x = Math.cos(elapsed * 2.1) * 0.16;
    }

    // Classic Orbital Gold Halo Ring animation
    if (classicHaloGroup.visible) {
      classicHaloGroup.position.y = floatY * 0.55 - 0.04;
      haloRing.rotation.z += dt * 0.42;
      haloRing2.rotation.z -= dt * 0.28;
    }

    // Distant Orbiting Halloween Bats
    if (batsGroup.visible) {
      for (let i = 0; i < batInstances.length; i++) {
        const b = batInstances[i];
        b.angle += b.speed * dt;
        b.group.position.set(
          Math.cos(b.angle) * b.radius,
          b.yBase + Math.sin(elapsed * 2.3 + b.flapOffset) * 0.18,
          Math.sin(b.angle) * b.radius * 0.68 - 0.85
        );
        b.group.rotation.y = -b.angle;
        const flap = Math.sin(elapsed * 10.5 + b.flapOffset) * 0.62;
        b.leftWing.rotation.y = flap;
        b.rightWing.rotation.y = -flap;
      }
    }

    // 3D Depth Particle Animation
    const posArr = particleGeo.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const m = pMeta[i];
      const ix = i * 3;
      if (currentMode === 'christmas') {
        // Softly falling glistening snow
        posArr[ix + 1] -= m.speed * 0.88 * dt;
        posArr[ix] += Math.sin(elapsed * 0.9 + m.phase) * m.drift * 0.35 * dt;
        if (posArr[ix + 1] < -3.6) posArr[ix + 1] = 3.6;
      } else if (currentMode === 'halloween') {
        // Rising glowing pumpkin embers & violet dust
        posArr[ix + 1] += m.speed * 0.82 * dt;
        posArr[ix] += Math.cos(elapsed * 1.15 + m.phase) * m.drift * 0.38 * dt;
        if (posArr[ix + 1] > 3.6) posArr[ix + 1] = -3.6;
      } else {
        // Floating champagne-gold stardust
        posArr[ix + 1] += Math.sin(elapsed * 0.7 + m.phase) * 0.16 * dt;
        posArr[ix] += Math.cos(elapsed * 0.45 + m.phase) * 0.14 * dt;
      }
    }
    particleGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);

    if (!firstFrameRendered) {
      firstFrameRendered = true;
      if (fallbackEl) fallbackEl.classList.add('is-hidden');
    }
  }

  rafId = requestAnimationFrame(animate);

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  window.BellaIntro3D = {
    isReady: true,
    setMode: function (mode) {
      applyMode(mode);
    },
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
