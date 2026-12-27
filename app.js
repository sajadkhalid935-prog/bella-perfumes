/* ==========================================================================
   بيلا للعطور | BELLA PERFUMES
   المنطق التفاعلي الكامل: السلايدر، الفلترة، التدوير 3D، السلة، الطلبات، الأدمن
   ========================================================================== */

(function () {
  'use strict';

  const Data = window.BellaData;
  const {
    STORAGE_KEYS,
    STORE_CONFIG,
    IRAQ_GOVERNORATES,
    CATEGORIES,
    CATEGORY_LABELS,
    TRAIT_PRESETS,
    ORDER_STATUS_META,
    INSTAGRAM_POSTS,
    formatIQD,
    formatDateAr,
    escapeHtml,
    sanitizeImageUrl,
    compressImageFile,
    generateOrderId
  } = Data;

  const IS_WEB = /^https?:$/i.test(window.location.protocol);

  const state = {
    products: Data.loadProducts(),
    slides: Data.loadSlides(),
    orders: IS_WEB ? [] : Data.loadOrders(),
    cart: Data.loadCart(),
    settings: Data.loadSettings(),
    activeCategory: 'all',
    searchQuery: '',
    heroIndex: 0,
    heroTimer: null,
    sliderControlsBound: false,
    // Slide admin form
    editingSlideId: null,
    uploadedSlideImage: '',
    // Product detail modal
    detailProductId: null,
    detailSizeIndex: 0,
    detailQty: 1,
    rotY: 0,
    rotX: 0,
    cardOpenTimer: null,
    // Order modal
    pendingOrderItems: [],
    orderFromCart: false,
    // Offer perfume picker modal
    offerSlide: null,
    offerTier: 'pair',
    offerRequiredCount: 2,
    offerPrice: 35000,
    offerTitle: 'عرض شهر 12 للكريسماس',
    offerSelectedIds: [],
    offerFilter: 'all',
    offerSearch: '',
    // Admin
    adminOrderFilter: 'all',
    adminOrderSearch: '',
    editingProductId: null,
    pricingMode: 'standard',
    selectedTraits: new Set(['فواح وقوي']),
    uploadedImageData: '',
    // Cloud Sync (Firebase Firestore & Auth)
    cloudConnected: false,
    ordersUnsub: null,
    ordersLoadedOnce: false,
    ordersLoading: false,
    ordersPollTimer: null,
    knownOrderIds: new Set(),
    seededCloud: false
  };

  const $ = function (id) { return document.getElementById(id); };

  /* ------------------------------------------------------------------------
     1. Toasts
     ------------------------------------------------------------------------ */
  function showToast(message, type) {
    const container = $('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (type === 'error' ? ' toast-error' : '');
    toast.innerHTML = '<span class="toast-dot"></span><span>' + escapeHtml(message) + '</span>';
    container.appendChild(toast);
    setTimeout(function () {
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(function () { toast.remove(); }, 320);
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     2. Full-Screen 360° 3D Opening Stage
     ------------------------------------------------------------------------ */
  function getActiveThemeMode() {
    if (window.__BELLA_THEME_PENDING__) return 'pending';
    if (state.settings.halloweenMode) return 'halloween';
    if (state.settings.christmasMode) return 'christmas';
    return 'classic';
  }

  function syncIntro3DMode() {
    if (window.BellaIntro3D && typeof window.BellaIntro3D.setMode === 'function') {
      window.BellaIntro3D.setMode(getActiveThemeMode());
    }
  }

  let storeHydrated = false;
  let cloudScriptInjected = false;

  function loadCloudScriptOnce() {
    if (cloudScriptInjected) return;
    cloudScriptInjected = true;
    const s = document.createElement('script');
    s.type = 'module';
    s.src = 'cloud.js?v=20261226m';
    document.body.appendChild(s);
  }

  function hydrateStoreAndCloud() {
    if (storeHydrated) return;
    storeHydrated = true;
    initHeroSlider();
    renderFilters();
    renderProducts();
    renderInstagramGrid();
    observeReveals(document);
    loadCloudScriptOnce();
    connectCloudSync();
  }

  function initIntro3D() {
    const stage = $('intro-3d-stage');
    const enterBtn = $('intro-enter-btn');
    if (!stage) {
      document.body.classList.remove('intro-active');
      hydrateStoreAndCloud();
      return;
    }

    syncIntro3DMode();
    window.addEventListener('bella-intro3d-ready', syncIntro3DMode);

    let entered = false;
    const enterStore = function () {
      if (entered) return;
      entered = true;
      stage.classList.add('is-hidden');
      document.body.classList.remove('intro-active');
      if (state.settings.halloweenMode) {
        buildHalloweenGarland();
        HalloweenEngine.start();
      } else if (state.settings.christmasMode) {
        buildChristmasGarland();
        SnowEngine.start();
      }
      hydrateStoreAndCloud();
      document.removeEventListener('keydown', onIntroKey);
      setTimeout(function () {
        stage.style.display = 'none';
        if (window.BellaIntro3D && typeof window.BellaIntro3D.pause === 'function') {
          window.BellaIntro3D.pause();
        }
      }, 680);
    };

    const onIntroKey = function (e) {
      if (e.key === 'Enter' && !entered) {
        enterStore();
      }
    };

    if (enterBtn) {
      enterBtn.addEventListener('click', enterStore);
    }
    document.addEventListener('keydown', onIntroKey);

    // Defer background store images & Firebase SDK until 3D intro paints
    const scheduleHydrate = function () {
      setTimeout(hydrateStoreAndCloud, 350);
    };
    if (window.BellaIntro3D && window.BellaIntro3D.isReady) {
      scheduleHydrate();
    } else {
      window.addEventListener('bella-intro3d-ready', scheduleHydrate, { once: true });
      setTimeout(hydrateStoreAndCloud, 1400);
    }
  }

  /* ------------------------------------------------------------------------
     3. Global Gold Click FX (#cd9534 Ripple + Sparkles)
     ------------------------------------------------------------------------ */
  function initClickFx() {
    const layer = $('click-fx-layer');
    if (!layer) return;
    let activeCount = 0;

    document.addEventListener('pointerdown', function (e) {
      if (e.button === 2 || activeCount > 24) return;
      activeCount++;

      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.left = e.clientX + 'px';
      ripple.style.top = e.clientY + 'px';
      layer.appendChild(ripple);

      const sparkleCount = 9;
      for (let i = 0; i < sparkleCount; i++) {
        const sp = document.createElement('span');
        const isSnow = state.settings && state.settings.christmasMode && i % 3 === 0;
        const isHw = state.settings && state.settings.halloweenMode && i % 2 === 0;
        sp.className = 'click-sparkle' + (isSnow ? ' is-snow' : (isHw ? (i % 4 === 0 ? ' is-halloween-violet' : ' is-halloween') : ''));
        const angle = (Math.PI * 2 * i) / sparkleCount + (Math.random() - 0.5) * 0.45;
        const dist = 26 + Math.random() * 42;
        const size = 4 + Math.random() * 5;
        sp.style.left = e.clientX + 'px';
        sp.style.top = e.clientY + 'px';
        sp.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
        sp.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
        sp.style.setProperty('--sz', size.toFixed(1) + 'px');
        layer.appendChild(sp);
        setTimeout(function () { sp.remove(); }, 680);
      }

      setTimeout(function () {
        ripple.remove();
        activeCount = Math.max(0, activeCount - 1);
      }, 700);
    });
  }

  /* ------------------------------------------------------------------------
     3b. Christmas Mode Engine (Fairy Lights, Snow Canvas & Toggle)
     ------------------------------------------------------------------------ */
  function buildChristmasGarland() {
    const garland = $('christmas-garland');
    if (!garland || garland.childElementCount > 0) return;
    const classes = ['bulb-champagne', 'bulb-crimson', 'bulb-snow', 'bulb-gold'];
    const count = 22;
    let html = '';
    for (let i = 0; i < count; i++) {
      const cls = classes[i % classes.length];
      const delay = ((i * 0.37) % 2.6).toFixed(2) + 's';
      const dur = (2.2 + (i % 4) * 0.45).toFixed(2) + 's';
      html += '<span class="garland-bulb ' + cls + '" style="--tw-delay:' + delay + ';--tw-dur:' + dur + ';"></span>';
    }
    garland.innerHTML = html;
  }

  const SnowEngine = (function () {
    let canvas = null;
    let ctx = null;
    let flakes = [];
    let rafId = null;
    let running = false;
    let width = 0;
    let height = 0;

    function createFlake(startTop) {
      const isGold = Math.random() < 0.25;
      const r = 1.2 + Math.random() * 3.0;
      return {
        x: Math.random() * width,
        y: startTop ? -Math.random() * 40 : Math.random() * height,
        r: r,
        vy: 0.45 + Math.random() * 0.95,
        vx: (Math.random() - 0.5) * 0.38,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.015,
        opacity: 0.38 + Math.random() * 0.55,
        gold: isGold,
        crystal: r > 3.1
      };
    }

    function resize() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const targetCount = width < 600 ? 24 : (width < 900 ? 36 : 62);
      if (flakes.length === 0) {
        for (let i = 0; i < targetCount; i++) {
          flakes.push(createFlake(false));
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(false));
        }
      }
    }

    function drawCrystal(x, y, r, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 1.35, 0);
        ctx.lineTo(r * 1.35, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    }

    function frame() {
      if (!running || !ctx) return;
      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.driftPhase += f.driftSpeed;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.driftPhase) * 0.32;

        if (f.y > height + 16) {
          f.y = -12;
          f.x = Math.random() * width;
        }
        if (f.x > width + 16) f.x = -12;
        else if (f.x < -16) f.x = width + 12;

        const color = f.gold ? '#ecc880' : '#ffffff';
        if (f.crystal) {
          drawCrystal(f.x, f.y, f.r, color, f.opacity);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = f.opacity;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }

    function ensureInit() {
      if (canvas) return true;
      canvas = $('christmas-snow-canvas');
      if (!canvas) return false;
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize, { passive: true });
      return Boolean(ctx);
    }

    return {
      start: function () {
        if (!ensureInit() || running) return;
        running = true;
        resize();
        rafId = requestAnimationFrame(frame);
      },
      stop: function () {
        running = false;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (ctx && canvas) {
          ctx.clearRect(0, 0, width || canvas.width, height || canvas.height);
        }
      }
    };
  })();

  function updateChristmasAdminUI(enabled) {
    const toggle = $('admin-christmas-toggle');
    const badge = $('admin-xmas-status-badge');
    const btn = $('admin-christmas-btn');
    if (toggle) toggle.checked = enabled;
    if (badge) {
      badge.textContent = enabled ? 'مُفعّل حالياً ❄' : 'مُطفأ — الوضع الكلاسيكي';
      badge.classList.toggle('xmas-status-on', enabled);
      badge.classList.toggle('xmas-status-off', !enabled);
    }
    if (btn) {
      btn.textContent = enabled ? 'إطفاء وضع الكريسماس' : 'تشغيل وضع الكريسماس';
    }
  }

  function applyChristmasMode(enabled, persist, notify) {
    const on = Boolean(enabled);
    state.settings.christmasMode = on;
    if (on && state.settings.halloweenMode) {
      state.settings.halloweenMode = false;
      document.body.classList.remove('halloween-mode');
      HalloweenEngine.stop();
      updateHalloweenAdminUI(false);
    }
    document.body.classList.toggle('christmas-mode', on);
    if (on) {
      buildChristmasGarland();
      if (!document.body.classList.contains('intro-active')) {
        SnowEngine.start();
      }
    } else {
      SnowEngine.stop();
    }
    updateChristmasAdminUI(on);
    syncIntro3DMode();
    if (storeHydrated) renderHeroSlider();
    if (persist) {
      Data.saveSettings(state.settings);
      if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        window.BellaCloud.saveSettings(state.settings).catch(function () {
          showToast('تعذر حفظ إعداد الأجواء سحابياً', 'error');
        });
      }
    }
    if (notify) {
      showToast(on ? 'تم تفعيل أجواء الكريسماس في المتجر ❄' : 'تم إطفاء وضع الكريسماس وعاد المتجر للوضع الكلاسيكي');
    }
  }

  /* ------------------------------------------------------------------------
     3c. Halloween Mode Engine — Couture High-DPI Gothic Atmosphere
     ------------------------------------------------------------------------ */
  function buildHalloweenGarland() {
    const garland = $('halloween-garland');
    if (!garland || garland.childElementCount > 0) return;
    const classes = ['bulb-pumpkin', 'bulb-violet', 'bulb-ember', 'bulb-moon'];
    const count = 22;
    let html = '';
    for (let i = 0; i < count; i++) {
      const cls = classes[i % classes.length];
      const delay = ((i * 0.33) % 2.5).toFixed(2) + 's';
      const dur = (2.1 + (i % 4) * 0.42).toFixed(2) + 's';
      const sway = (3.4 + (i % 5) * 0.48).toFixed(2) + 's';
      html += '<span class="garland-bulb hw-bulb ' + cls + '" style="--tw-delay:' + delay + ';--tw-dur:' + dur + ';--sway-dur:' + sway + ';"></span>';
    }
    garland.innerHTML = html;
  }

  const HalloweenEngine = (function () {
    let canvas = null;
    let ctx = null;
    let embers = [];
    let bats = [];
    let fogOrbs = [];
    let rafId = null;
    let running = false;
    let width = 0;
    let height = 0;

    function createEmber(startBottom) {
      const palette = [
        { core: '#fff5dc', mid: '#ff8a24', outer: 'rgba(255, 114, 24, 0)' },
        { core: '#f8ebff', mid: '#b86bff', outer: 'rgba(168, 85, 247, 0)' },
        { core: '#fff9e6', mid: '#ecc880', outer: 'rgba(205, 149, 52, 0)' }
      ];
      const swatch = palette[Math.floor(Math.random() * palette.length)];
      return {
        x: Math.random() * width,
        y: startBottom ? height + Math.random() * 40 : Math.random() * height,
        r: 0.9 + Math.random() * 1.4,
        vy: 0.24 + Math.random() * 0.56,
        vx: (Math.random() - 0.5) * 0.24,
        phase: Math.random() * Math.PI * 2,
        speed: 0.012 + Math.random() * 0.018,
        opacity: 0.35 + Math.random() * 0.37,
        swatch: swatch,
        isStar: Math.random() < 0.42,
        rot: Math.random() * Math.PI
      };
    }

    function createFogOrb() {
      const isViolet = Math.random() < 0.55;
      return {
        x: Math.random() < 0.5 ? Math.random() * width * 0.26 : width * 0.74 + Math.random() * width * 0.26,
        y: Math.random() * height,
        r: 90 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 0.11,
        vy: (Math.random() - 0.5) * 0.08,
        color: isViolet ? 'rgba(124, 58, 237, 0.035)' : 'rgba(255, 122, 24, 0.028)'
      };
    }

    function createBat() {
      const fromLeft = Math.random() < 0.5;
      const far = Math.random() < 0.44;
      const scale = far ? (0.24 + Math.random() * 0.14) : (0.42 + Math.random() * 0.22);
      return {
        x: fromLeft ? -40 - Math.random() * 140 : width + 40 + Math.random() * 140,
        y: 80 + Math.random() * Math.max(180, height * 0.65),
        vx: (fromLeft ? 1 : -1) * (far ? (0.48 + Math.random() * 0.38) : (0.78 + Math.random() * 0.65)),
        vyBase: (Math.random() - 0.5) * 0.14,
        flapPhase: Math.random() * Math.PI * 2,
        flapSpeed: far ? (0.11 + Math.random() * 0.04) : (0.14 + Math.random() * 0.06),
        bobPhase: Math.random() * Math.PI * 2,
        scale: scale,
        far: far,
        opacity: far ? (0.2 + Math.random() * 0.14) : (0.44 + Math.random() * 0.22)
      };
    }

    function resize() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const emberTarget = width < 600 ? 14 : 28;
      const batTarget = width < 600 ? 4 : 7;
      const fogTarget = width < 600 ? 2 : 3;

      while (embers.length < emberTarget) embers.push(createEmber(false));
      if (embers.length > emberTarget) embers.length = emberTarget;

      while (bats.length < batTarget) bats.push(createBat());
      if (bats.length > batTarget) bats.length = batTarget;

      while (fogOrbs.length < fogTarget) fogOrbs.push(createFogOrb());
      if (fogOrbs.length > fogTarget) fogOrbs.length = fogTarget;
    }

    function drawEmber(e) {
      const pulse = 0.62 + 0.38 * Math.sin(e.phase * 1.9);
      const alpha = e.opacity * pulse;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.globalAlpha = alpha;

      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, e.r * 2.1);
      grad.addColorStop(0, e.swatch.core);
      grad.addColorStop(0.35, e.swatch.mid);
      grad.addColorStop(1, e.swatch.outer);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      if (e.isStar) {
        ctx.rotate(e.rot + e.phase * 0.4);
        ctx.fillStyle = e.swatch.core;
        const arm = e.r * 1.45;
        const waist = e.r * 0.24;
        ctx.beginPath();
        ctx.moveTo(0, -arm);
        ctx.quadraticCurveTo(waist, -waist, arm, 0);
        ctx.quadraticCurveTo(waist, waist, 0, arm);
        ctx.quadraticCurveTo(-waist, waist, -arm, 0);
        ctx.quadraticCurveTo(-waist, -waist, 0, -arm);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawBat(b) {
      const f = Math.sin(b.flapPhase);
      const lift = f * 12;
      const tip = f * 16;
      const bank = Math.cos(b.bobPhase) * 0.08 * (b.vx > 0 ? 1 : -1);

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(bank);
      ctx.scale(b.scale, b.scale);
      ctx.globalAlpha = b.opacity;

      const wingGrad = ctx.createLinearGradient(0, -14, 0, 10);
      wingGrad.addColorStop(0, b.far ? '#231336' : '#31164d');
      wingGrad.addColorStop(1, '#09040f');
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = b.far ? 'rgba(184, 107, 255, 0.28)' : 'rgba(255, 162, 74, 0.52)';
      ctx.lineWidth = b.far ? 0.7 : 0.95;

      ctx.beginPath();
      // Left sculpted scalloped wing
      ctx.moveTo(-2, -1);
      ctx.bezierCurveTo(-10, -14 - lift * 0.8, -20, -12 - tip * 0.85, -31, -2 - tip);
      ctx.quadraticCurveTo(-22, 1 - lift * 0.4, -19, 7 - lift * 0.2);
      ctx.quadraticCurveTo(-13, 2, -10, 8);
      ctx.quadraticCurveTo(-6, 3, -3, 7);
      // Tail point
      ctx.lineTo(0, 11);
      // Right sculpted scalloped wing
      ctx.lineTo(3, 7);
      ctx.quadraticCurveTo(6, 3, 10, 8);
      ctx.quadraticCurveTo(13, 2, 19, 7 - lift * 0.2);
      ctx.quadraticCurveTo(22, 1 - lift * 0.4, 31, -2 - tip);
      ctx.bezierCurveTo(20, -12 - tip * 0.85, 10, -14 - lift * 0.8, 2, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head & sleek pointed ears
      ctx.fillStyle = '#12081c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3.2, -2.5);
      ctx.lineTo(-1.8, -8.5);
      ctx.lineTo(-0.2, -3.8);
      ctx.lineTo(0.2, -3.8);
      ctx.lineTo(1.8, -8.5);
      ctx.lineTo(3.2, -2.5);
      ctx.closePath();
      ctx.fill();

      // Crisp warm ember eyes on foreground bats
      if (!b.far) {
        ctx.fillStyle = '#ffb347';
        ctx.shadowColor = '#ff7a18';
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(-1.25, -2.2, 0.85, 0, Math.PI * 2);
        ctx.arc(1.25, -2.2, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame() {
      if (!running || !ctx) return;
      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      // Soft ambient edge fog orbs
      for (let i = 0; i < fogOrbs.length; i++) {
        const f = fogOrbs[i];
        f.x += f.vx;
        f.y += f.vy;
        if (f.x < -f.r) f.x = width + f.r;
        else if (f.x > width + f.r) f.x = -f.r;
        if (f.y < -f.r) f.y = height + f.r;
        else if (f.y > height + f.r) f.y = -f.r;

        const fg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        fg.addColorStop(0, f.color);
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far bats first for depth layering
      for (let i = 0; i < bats.length; i++) {
        const b = bats[i];
        b.flapPhase += b.flapSpeed;
        b.bobPhase += 0.028;
        b.x += b.vx;
        b.y += b.vyBase + Math.sin(b.bobPhase) * 0.5;
        if ((b.vx > 0 && b.x > width + 75) || (b.vx < 0 && b.x < -75)) {
          bats[i] = createBat();
        } else if (b.far) {
          drawBat(b);
        }
      }

      // Rising glowing embers & starlight glints
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.phase += e.speed;
        e.y -= e.vy;
        e.x += e.vx + Math.sin(e.phase) * 0.34;
        if (e.y < -22) {
          e.y = height + 16;
          e.x = Math.random() * width;
        }
        if (e.x > width + 18) e.x = -14;
        else if (e.x < -18) e.x = width + 14;
        drawEmber(e);
      }

      // Foreground crisp bats
      for (let i = 0; i < bats.length; i++) {
        if (!bats[i].far) drawBat(bats[i]);
      }

      rafId = requestAnimationFrame(frame);
    }

    function ensureInit() {
      if (canvas) return true;
      canvas = $('halloween-fx-canvas');
      if (!canvas) return false;
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize, { passive: true });
      return Boolean(ctx);
    }

    return {
      start: function () {
        if (!ensureInit() || running) return;
        running = true;
        resize();
        rafId = requestAnimationFrame(frame);
      },
      stop: function () {
        running = false;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (ctx && canvas) {
          ctx.clearRect(0, 0, width || canvas.width, height || canvas.height);
        }
      }
    };
  })();

  function updateHalloweenAdminUI(enabled) {
    const toggle = $('admin-halloween-toggle');
    const badge = $('admin-hw-status-badge');
    const btn = $('admin-halloween-btn');
    if (toggle) toggle.checked = enabled;
    if (badge) {
      badge.textContent = enabled ? 'مُفعّل حالياً 🎃' : 'مُطفأ — الوضع الكلاسيكي';
      badge.classList.toggle('hw-status-on', enabled);
      badge.classList.toggle('xmas-status-off', !enabled);
    }
    if (btn) {
      btn.textContent = enabled ? 'إطفاء وضع الهالوين' : 'تشغيل وضع الهالوين';
    }
  }

  function applyHalloweenMode(enabled, persist, notify) {
    const on = Boolean(enabled);
    state.settings.halloweenMode = on;
    if (on && state.settings.christmasMode) {
      state.settings.christmasMode = false;
      document.body.classList.remove('christmas-mode');
      SnowEngine.stop();
      updateChristmasAdminUI(false);
    }
    document.body.classList.toggle('halloween-mode', on);
    if (on) {
      buildHalloweenGarland();
      if (!document.body.classList.contains('intro-active')) {
        HalloweenEngine.start();
      }
    } else {
      HalloweenEngine.stop();
    }
    updateHalloweenAdminUI(on);
    syncIntro3DMode();
    if (storeHydrated) renderHeroSlider();
    if (persist) {
      Data.saveSettings(state.settings);
      if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        window.BellaCloud.saveSettings(state.settings).catch(function () {
          showToast('تعذر حفظ إعداد الأجواء سحابياً', 'error');
        });
      }
    }
    if (notify) {
      showToast(on ? 'تم تفعيل أجواء الهالوين الغامضة في المتجر 🎃' : 'تم إطفاء وضع الهالوين وعاد المتجر للوضع الكلاسيكي');
    }
  }

  /* ------------------------------------------------------------------------
     4. Navbar & Scroll Reveal
     ------------------------------------------------------------------------ */
  function initNavbar() {
    const navbar = $('navbar');
    const mobileBtn = $('mobile-menu-btn');
    const mobileMenu = $('mobile-menu');
    const openIcon = mobileBtn && mobileBtn.querySelector('.menu-icon-open');
    const closeIcon = mobileBtn && mobileBtn.querySelector('.menu-icon-close');

    const updateScroll = function () {
      if (!navbar) return;
      navbar.classList.toggle('is-scrolled', window.scrollY > 30);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });

    const toggleMenu = function (forceClose) {
      if (!mobileMenu || !mobileBtn) return;
      const shouldOpen = forceClose === true ? false : mobileMenu.hidden;
      mobileMenu.hidden = !shouldOpen;
      mobileBtn.setAttribute('aria-expanded', String(shouldOpen));
      if (openIcon) openIcon.hidden = shouldOpen;
      if (closeIcon) closeIcon.hidden = !shouldOpen;
    };

    if (mobileBtn) {
      mobileBtn.addEventListener('click', function () { toggleMenu(); });
    }

    document.querySelectorAll('[data-nav-filter]').forEach(function (el) {
      el.addEventListener('click', function () {
        const filter = el.getAttribute('data-nav-filter');
        if (filter) {
          state.activeCategory = filter;
          renderFilters();
          renderProducts();
        }
        toggleMenu(true);
      });
    });

    document.querySelectorAll('.mobile-link').forEach(function (el) {
      el.addEventListener('click', function () { toggleMenu(true); });
    });

    const yearEl = $('current-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  let revealObserver = null;
  function observeReveals(root) {
    const els = (root || document).querySelectorAll('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1 });
    }
    els.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ------------------------------------------------------------------------
     5. Dynamic Hero Slider (Supports Christmas-Only Slides & Admin CRUD)
     ------------------------------------------------------------------------ */
  function getVisibleSlides() {
    return (state.slides || []).filter(function (s) {
      return !s.christmasOnly || Boolean(state.settings && state.settings.christmasMode);
    });
  }

  function renderHeroSlider() {
    const slidesWrap = $('hero-slides');
    const dotsWrap = $('hero-dots');
    const prevBtn = $('hero-prev');
    const nextBtn = $('hero-next');
    const heroSection = $('hero');
    if (!slidesWrap || !dotsWrap) return;

    const visible = getVisibleSlides();
    if (visible.length === 0) {
      slidesWrap.innerHTML = '';
      dotsWrap.innerHTML = '';
      if (prevBtn) prevBtn.hidden = true;
      if (nextBtn) nextBtn.hidden = true;
      return;
    }

    if (state.heroIndex >= visible.length) state.heroIndex = 0;

    slidesWrap.innerHTML = visible.map(function (s, idx) {
      const isActive = idx === state.heroIndex ? ' is-active' : '';
      const badgeHtml = s.badge
        ? '<div class="hero-pill' + (s.theme === 'rose' ? ' hero-pill-rose' : '') + '"><span class="pulse-dot"></span><span>' + escapeHtml(s.badge) + '</span></div>'
        : '';
      const titleTag = idx === 0 ? 'h1' : 'h2';
      const titleGoldHtml = s.titleGold
        ? '<br /><span class="gold-gradient-text">' + escapeHtml(s.titleGold) + '</span>'
        : '';
      const descHtml = s.description ? '<p class="hero-desc">' + escapeHtml(s.description) + '</p>' : '';

      let metaOrPriceHtml = '';
      if (s.priceNow) {
        metaOrPriceHtml =
          '<div class="hero-price-showcase">' +
            '<span class="price-now">' + escapeHtml(s.priceNow) + '</span>' +
            (s.priceOld ? '<span class="price-old">' + escapeHtml(s.priceOld) + '</span>' : '') +
            (s.priceSave ? '<span class="price-save">' + escapeHtml(s.priceSave) + '</span>' : '') +
          '</div>';
      } else if (s.metaLine) {
        metaOrPriceHtml = '<div class="hero-meta-prices"><span>' + escapeHtml(s.metaLine) + '</span></div>';
      }

      const arrowSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
      const primaryBtn =
        '<button type="button" class="btn btn-gold" data-slide-cta="' + idx + '">' +
          '<span>' + escapeHtml(s.ctaLabel || 'تسوق الآن') + '</span>' +
          arrowSvg +
        '</button>';

      let secondaryBtn = '';
      if (s.secondaryLabel) {
        if (s.secondaryUrl) {
          secondaryBtn = '<a href="' + escapeHtml(s.secondaryUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline-gold">' + escapeHtml(s.secondaryLabel) + '</a>';
        } else {
          secondaryBtn = '<a href="#products" class="btn btn-outline-gold" data-slide-filter="' + escapeHtml(s.secondaryTarget || 'all') + '">' + escapeHtml(s.secondaryLabel) + '</a>';
        }
      }

      const safeImg = escapeHtml(sanitizeImageUrl(s.image));

      if (s.layout === 'full') {
        return (
          '<article class="hero-slide' + isActive + '" data-slide-index="' + idx + '">' +
            '<div class="hero-bg hero-bg-full" style="background-image: url(\'' + safeImg + '\');"></div>' +
            '<div class="hero-overlay"></div>' +
            '<div class="container hero-content hero-content-single">' +
              '<div class="hero-text">' +
                badgeHtml +
                '<' + titleTag + ' class="hero-title">' + escapeHtml(s.title) + titleGoldHtml + '</' + titleTag + '>' +
                descHtml +
                metaOrPriceHtml +
                '<div class="hero-ctas">' + primaryBtn + secondaryBtn + '</div>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }

      const bgThemeClass = s.theme === 'xmas' ? 'hero-bg-xmas' : (s.theme === 'vip' ? 'hero-bg-vip' : '');
      const auraClass = s.theme === 'rose' ? ' aura-rose' : '';
      const imgFrameClass = s.isPhotoFrame ? ' is-photo-frame' : '';

      return (
        '<article class="hero-slide' + isActive + '" data-slide-index="' + idx + '">' +
          '<div class="hero-bg hero-bg-split ' + bgThemeClass + '"></div>' +
          '<div class="container hero-content hero-content-split">' +
            '<div class="hero-text">' +
              badgeHtml +
              '<' + titleTag + ' class="hero-title">' + escapeHtml(s.title) + titleGoldHtml + '</' + titleTag + '>' +
              descHtml +
              metaOrPriceHtml +
              '<div class="hero-ctas">' + primaryBtn + secondaryBtn + '</div>' +
            '</div>' +
            '<div class="hero-visual">' +
              '<div class="hero-visual-aura' + auraClass + '"></div>' +
              '<img src="' + safeImg + '" alt="' + escapeHtml(s.title) + '" class="hero-visual-img' + imgFrameClass + '"' + (idx > 0 ? ' loading="lazy"' : '') + ' decoding="async" />' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    dotsWrap.innerHTML = visible.map(function (s, idx) {
      return '<button type="button" class="hero-dot' + (idx === state.heroIndex ? ' is-active' : '') + '" data-goto-slide="' + idx + '" aria-label="الشريحة ' + (idx + 1) + '"></button>';
    }).join('');

    const showNav = visible.length > 1;
    if (prevBtn) prevBtn.hidden = !showNav;
    if (nextBtn) nextBtn.hidden = !showNav;
    dotsWrap.hidden = !showNav;

    const goTo = function (idx) {
      const curSlides = Array.from(slidesWrap.querySelectorAll('.hero-slide'));
      const curDots = Array.from(dotsWrap.querySelectorAll('.hero-dot'));
      if (!curSlides.length) return;
      state.heroIndex = (idx + curSlides.length) % curSlides.length;
      curSlides.forEach(function (el, i) { el.classList.toggle('is-active', i === state.heroIndex); });
      curDots.forEach(function (d, i) { d.classList.toggle('is-active', i === state.heroIndex); });
    };

    const stopAuto = function () {
      if (state.heroTimer) { clearInterval(state.heroTimer); state.heroTimer = null; }
    };

    const startAuto = function () {
      stopAuto();
      if (visible.length <= 1) return;
      state.heroTimer = setInterval(function () { goTo(state.heroIndex + 1); }, 6500);
    };

    dotsWrap.querySelectorAll('.hero-dot').forEach(function (dot) {
      dot.addEventListener('click', function () {
        goTo(Number(dot.getAttribute('data-goto-slide')) || 0);
        startAuto();
      });
    });

    slidesWrap.querySelectorAll('[data-slide-cta]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const s = visible[Number(btn.getAttribute('data-slide-cta'))];
        if (!s) return;
        if (s.actionType === 'product' && s.actionTarget) {
          openProductModal(s.actionTarget);
        } else if (s.actionType === 'directOffer') {
          openOfferPickerModal(s);
        } else {
          state.activeCategory = s.actionTarget || 'all';
          renderFilters();
          renderProducts();
          const sec = $('products');
          if (sec) sec.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    slidesWrap.querySelectorAll('[data-slide-filter]').forEach(function (link) {
      link.addEventListener('click', function () {
        state.activeCategory = link.getAttribute('data-slide-filter') || 'all';
        renderFilters();
        renderProducts();
      });
    });

    if (!state.sliderControlsBound) {
      state.sliderControlsBound = true;
      if (prevBtn) prevBtn.addEventListener('click', function () { goTo(state.heroIndex - 1); startAuto(); });
      if (nextBtn) nextBtn.addEventListener('click', function () { goTo(state.heroIndex + 1); startAuto(); });
      if (heroSection) {
        heroSection.addEventListener('mouseenter', stopAuto);
        heroSection.addEventListener('mouseleave', startAuto);
        let startX = 0;
        heroSection.addEventListener('touchstart', function (e) {
          if (e.touches && e.touches[0]) startX = e.touches[0].clientX;
        }, { passive: true });
        heroSection.addEventListener('touchend', function (e) {
          if (!e.changedTouches || !e.changedTouches[0]) return;
          const dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 55) {
            goTo(dx > 0 ? state.heroIndex - 1 : state.heroIndex + 1);
            startAuto();
          }
        }, { passive: true });
      }
    }

    startAuto();
  }

  function initHeroSlider() {
    renderHeroSlider();
  }

  /* ------------------------------------------------------------------------
     6. Filters & Product Grid
     ------------------------------------------------------------------------ */
  function renderFilters() {
    const container = $('category-filters');
    if (!container) return;
    container.innerHTML = CATEGORIES.map(function (cat) {
      const active = state.activeCategory === cat.id ? ' is-active' : '';
      return '<button type="button" class="filter-tab' + active + '" data-cat="' + escapeHtml(cat.id) + '" role="tab" aria-selected="' + (state.activeCategory === cat.id) + '">' + escapeHtml(cat.label) + '</button>';
    }).join('');

    container.querySelectorAll('.filter-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeCategory = btn.getAttribute('data-cat') || 'all';
        renderFilters();
        renderProducts();
      });
    });
  }

  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.products.filter(function (p) {
      if (state.activeCategory !== 'all' && p.category !== state.activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        p.name,
        p.subtitle,
        p.description,
        CATEGORY_LABELS[p.category] || '',
        (p.traits || []).join(' '),
        (p.notes || []).join(' ')
      ].join(' ').toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function spawnPerfumeMist(stageEl, nozzleY) {
    if (!stageEl) return;
    const oldBurst = stageEl.querySelector('.perfume-mist-burst');
    if (oldBurst) oldBurst.remove();

    const burst = document.createElement('div');
    burst.className = 'perfume-mist-burst';
    burst.style.setProperty('--mist-y', nozzleY || '34%');

    const c1 = document.createElement('span');
    c1.className = 'mist-cloud';
    const c2 = document.createElement('span');
    c2.className = 'mist-cloud mist-cloud-2';
    const ring = document.createElement('span');
    ring.className = 'mist-ring';
    burst.appendChild(c1);
    burst.appendChild(c2);
    burst.appendChild(ring);

    const dropCount = 14;
    for (let i = 0; i < dropCount; i++) {
      const d = document.createElement('span');
      d.className = 'mist-droplet';
      const spread = (i / (dropCount - 1) - 0.5) * 1.65;
      const angle = -Math.PI / 2 + spread * 0.95 + (Math.random() - 0.5) * 0.25;
      const dist = 42 + Math.random() * 68;
      const size = 3.5 + Math.random() * 4.5;
      d.style.setProperty('--mx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      d.style.setProperty('--my', (Math.sin(angle) * dist).toFixed(1) + 'px');
      d.style.setProperty('--md', (Math.random() * 0.14).toFixed(2) + 's');
      d.style.setProperty('--ms', size.toFixed(1) + 'px');
      burst.appendChild(d);
    }

    stageEl.appendChild(burst);
    setTimeout(function () { burst.remove(); }, 860);
  }

  function renderProducts() {
    const grid = $('products-grid');
    const empty = $('products-empty');
    if (!grid) return;

    const list = getFilteredProducts();
    if (list.length === 0) {
      grid.innerHTML = '';
      if (empty) {
        const emptyMsg = empty.querySelector('p');
        if (emptyMsg) {
          emptyMsg.textContent = 'لم يتم العثور على عطور مطابقة لبحثك حالياً.';
        }
        empty.hidden = false;
      }
      return;
    }
    if (empty) empty.hidden = true;

    grid.innerHTML = list.map(function (p) {
      const sizes = Array.isArray(p.sizes) && p.sizes.length ? p.sizes : Data.DEFAULT_PERFUME_SIZES;
      const minPrice = Math.min.apply(null, sizes.map(function (s) { return Number(s.price) || 0; }));
      const catLabel = CATEGORY_LABELS[p.category] || 'عطر';
      const traitsHtml = (p.traits || []).slice(0, 3).map(function (t) {
        return '<span class="trait-chip">' + escapeHtml(t) + '</span>';
      }).join('');
      const oldPriceHtml = p.originalPrice && Number(p.originalPrice) > minPrice
        ? '<span class="card-price-old">' + formatIQD(p.originalPrice) + '</span>'
        : '';
      const badgeHtml = p.badge
        ? '<span class="badge badge-gold">' + escapeHtml(p.badge) + '</span>'
        : '<span class="badge badge-longevity">ثبات ' + escapeHtml(p.longevity || '48 ساعة') + '</span>';
      const pricePrefix = sizes.length > 1 ? 'يبدأ من' : 'سعر البكج';

      return (
        '<article class="product-card reveal" data-product-id="' + escapeHtml(p.id) + '">' +
          '<div class="card-xmas-top" aria-hidden="true">' +
            '<svg class="cx-garland-svg" viewBox="0 0 320 26" preserveAspectRatio="none">' +
              '<path d="M0 0 H320 V8 Q285 18 250 10 Q210 2 160 12 Q110 2 70 10 Q35 18 0 8 Z" fill="rgba(255,250,242,0.14)"/>' +
              '<path d="M0 5 Q80 18 160 8 Q240 18 320 5" fill="none" stroke="rgba(236,200,128,0.55)" stroke-width="1.2"/>' +
            '</svg>' +
            '<span class="cx-bulbs">' +
              '<i class="cx-bulb cx-b1"></i><i class="cx-bulb cx-b2"></i><i class="cx-bulb cx-b3"></i><i class="cx-bulb cx-b4"></i><i class="cx-bulb cx-b5"></i>' +
            '</span>' +
            '<span class="cx-charm">' +
              '<svg viewBox="0 0 20 22" width="14" height="16"><line x1="10" y1="0" x2="10" y2="7" stroke="#ecc880" stroke-width="0.9"/><polygon points="10,6 11.9,10.6 16.8,11 13,14.2 14.2,19 10,16.4 5.8,19 7,14.2 3.2,11 8.1,10.6" fill="#f7d582" stroke="#fff7df" stroke-width="0.6"/></svg>' +
            '</span>' +
            '<span class="cx-flake cx-f1"></span><span class="cx-flake cx-f2"></span><span class="cx-flake cx-f3"></span>' +
          '</div>' +
          '<div class="card-badges">' +
            '<span class="badge badge-category">' + escapeHtml(catLabel) + '</span>' +
            badgeHtml +
          '</div>' +
          '<div class="bottle-stage">' +
            '<div class="bottle-aura"></div>' +
            '<div class="bottle-3d">' +
              '<img src="' + escapeHtml(sanitizeImageUrl(p.image)) + '" alt="' + escapeHtml(p.name) + '" class="bottle-img' + (p.hasSceneBg ? ' is-scene' : '') + '" loading="lazy" decoding="async" />' +
            '</div>' +
            '<span class="spin-badge-hint">رشّ العطر • ثبات ' + escapeHtml(p.longevity || '48 ساعة') + '</span>' +
          '</div>' +
          '<div class="card-body">' +
            '<h3 class="card-title">' + escapeHtml(p.name) + '</h3>' +
            (p.subtitle ? '<p class="card-subtitle">' + escapeHtml(p.subtitle) + '</p>' : '') +
            '<div class="traits-row">' + traitsHtml + '</div>' +
            '<div class="card-meta-row">' +
              '<div>' +
                '<span class="card-price-label">' + pricePrefix + '</span>' +
                '<span class="card-price">' + formatIQD(minPrice) + '</span>' +
                oldPriceHtml +
              '</div>' +
            '</div>' +
            '<div class="card-actions">' +
              '<button type="button" class="card-btn-detail" data-action="detail">التفاصيل والطلب</button>' +
              '<button type="button" class="card-btn-cart" data-action="quick-add" title="أضف إلى السلة" aria-label="أضف ' + escapeHtml(p.name) + ' إلى السلة">' +
                '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    grid.querySelectorAll('.product-card').forEach(function (card) {
      const id = card.getAttribute('data-product-id');
      const bottle3d = card.querySelector('.bottle-3d');
      const bottleStage = card.querySelector('.bottle-stage');

      // Sculptural hover 3D tilt (always keeps bottle volumetric, never edge-on)
      if (bottle3d) {
        card.addEventListener('pointermove', function (e) {
          if (e.pointerType === 'touch') return;
          const rect = card.getBoundingClientRect();
          const rx = (e.clientX - rect.left) / rect.width - 0.5;
          const ry = (e.clientY - rect.top) / rect.height - 0.5;
          bottle3d.style.setProperty('--tilt-y', (rx * 22).toFixed(1) + 'deg');
          bottle3d.style.setProperty('--tilt-x', (-ry * 14).toFixed(1) + 'deg');
        });
        card.addEventListener('pointerleave', function () {
          bottle3d.style.setProperty('--tilt-y', '0deg');
          bottle3d.style.setProperty('--tilt-x', '0deg');
        });
      }

      card.addEventListener('click', function (e) {
        const quickAddBtn = e.target.closest('[data-action="quick-add"]');
        if (quickAddBtn) {
          e.stopPropagation();
          spawnPerfumeMist(bottleStage, '36%');
          card.classList.remove('is-spraying');
          void card.offsetWidth;
          card.classList.add('is-spraying');
          setTimeout(function () { card.classList.remove('is-spraying'); }, 740);
          const prod = state.products.find(function (item) { return item.id === id; });
          if (prod) {
            const firstSize = prod.sizes && prod.sizes[0] ? prod.sizes[0] : Data.DEFAULT_PERFUME_SIZES[0];
            addToCart(prod, firstSize, 1);
          }
          return;
        }
        // New click FX: golden perfume mist spray + levitation halo pulse
        card.classList.remove('is-spraying');
        void card.offsetWidth;
        card.classList.add('is-spraying');
        spawnPerfumeMist(bottleStage, '36%');
        if (state.cardOpenTimer) {
          clearTimeout(state.cardOpenTimer);
        }
        state.cardOpenTimer = setTimeout(function () {
          state.cardOpenTimer = null;
          openProductModal(id);
          card.classList.remove('is-spraying');
        }, 300);
      });
    });

    observeReveals(grid);
  }

  function renderInstagramGrid() {
    const grid = $('instagram-grid');
    if (!grid) return;
    grid.innerHTML = INSTAGRAM_POSTS.map(function (post) {
      return (
        '<button type="button" class="ig-card reveal" data-ig-product="' + escapeHtml(post.productId) + '">' +
          '<img src="' + escapeHtml(post.image) + '" alt="' + escapeHtml(post.caption) + '" loading="lazy" />' +
          '<div class="ig-overlay">' +
            '<span class="ig-tag">' + escapeHtml(post.tag) + '</span>' +
            '<span class="ig-caption">' + escapeHtml(post.caption) + '</span>' +
            '<span class="ig-likes">♥ ' + escapeHtml(post.likes) + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    grid.querySelectorAll('[data-ig-product]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const pid = btn.getAttribute('data-ig-product');
        const exists = state.products.some(function (p) { return p.id === pid; });
        if (exists) {
          openProductModal(pid);
        } else {
          window.open(STORE_CONFIG.instagramUrl, '_blank', 'noopener,noreferrer');
        }
      });
    });

    observeReveals(grid);
  }

  /* ------------------------------------------------------------------------
     7. Modal Management
     ------------------------------------------------------------------------ */
  function openModal(id) {
    const modal = $(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('no-scroll');
  }

  function closeModal(id) {
    const modal = $(id);
    if (!modal) return;
    modal.hidden = true;
    if (id === 'admin-dashboard-modal') {
      stopAdminOrdersPoll();
    }
    const anyOpen = document.querySelector('.modal:not([hidden])');
    const drawerOpen = $('cart-drawer') && $('cart-drawer').classList.contains('is-open');
    if (!anyOpen && !drawerOpen) {
      document.body.classList.remove('no-scroll');
    }
  }

  function initModalClosers() {
    document.querySelectorAll('[data-close-modal]').forEach(function (el) {
      el.addEventListener('click', function () {
        closeModal(el.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('[data-open-product]').forEach(function (el) {
      el.addEventListener('click', function () {
        openProductModal(el.getAttribute('data-open-product'));
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if ($('order-modal') && !$('order-modal').hidden) { closeModal('order-modal'); return; }
      if ($('admin-login-modal') && !$('admin-login-modal').hidden) { closeModal('admin-login-modal'); return; }
      if ($('product-modal') && !$('product-modal').hidden) { closeModal('product-modal'); return; }
      if ($('cart-drawer') && $('cart-drawer').classList.contains('is-open')) { closeCartDrawer(); return; }
    });
  }

  /* ------------------------------------------------------------------------
     8. Product Detail Modal & Interactive 3D Turntable
     ------------------------------------------------------------------------ */
  function openProductModal(productId) {
    const prod = state.products.find(function (p) { return p.id === productId; });
    if (!prod) {
      showToast('هذا المنتج غير متوفر حالياً', 'error');
      return;
    }

    state.detailProductId = prod.id;
    state.detailSizeIndex = 0;
    state.detailQty = 1;
    state.rotY = 0;
    state.rotX = 0;

    const stage = $('pm-turntable');
    if (stage) {
      stage.style.setProperty('--rot-y', '0deg');
      stage.style.setProperty('--rot-x', '0deg');
    }

    const pmImg = $('pm-image');
    pmImg.src = sanitizeImageUrl(prod.image);
    pmImg.alt = prod.name;
    pmImg.classList.toggle('is-scene', Boolean(prod.hasSceneBg));
    $('pm-category-badge').textContent = CATEGORY_LABELS[prod.category] || 'عطر';
    $('pm-longevity-badge').textContent = 'ثبات يدوم ' + (prod.longevity || '48 ساعة');

    const featured = $('pm-featured-badge');
    if (prod.badge) {
      featured.textContent = prod.badge;
      featured.hidden = false;
    } else {
      featured.hidden = true;
    }

    $('pm-title').textContent = prod.name;
    $('pm-subtitle').textContent = prod.subtitle || '';
    $('pm-description').textContent = prod.description || '';

    $('pm-traits').innerHTML = (prod.traits || []).map(function (t) {
      return '<span class="trait-chip">' + escapeHtml(t) + '</span>';
    }).join('');

    const notesBlock = $('pm-notes-block');
    if (Array.isArray(prod.notes) && prod.notes.length) {
      notesBlock.hidden = false;
      $('pm-notes').innerHTML = prod.notes.map(function (n) {
        return '<span class="note-pill">' + escapeHtml(n) + '</span>';
      }).join('');
    } else {
      notesBlock.hidden = true;
    }

    renderDetailSizes(prod);
    updateDetailPrice(prod, false);
    openModal('product-modal');
  }

  function renderDetailSizes(prod) {
    const sizes = Array.isArray(prod.sizes) && prod.sizes.length ? prod.sizes : Data.DEFAULT_PERFUME_SIZES;
    const container = $('pm-sizes');
    container.innerHTML = sizes.map(function (s, idx) {
      const selected = idx === state.detailSizeIndex ? ' is-selected' : '';
      return (
        '<button type="button" class="size-option-btn' + selected + '" data-size-idx="' + idx + '">' +
          '<span class="size-opt-label">' + escapeHtml(s.label) + '</span>' +
          '<span class="size-opt-price">' + formatIQD(s.price) + '</span>' +
        '</button>'
      );
    }).join('');

    container.querySelectorAll('[data-size-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.detailSizeIndex = Number(btn.getAttribute('data-size-idx')) || 0;
        renderDetailSizes(prod);
        updateDetailPrice(prod, true);
      });
    });
  }

  function updateDetailPrice(prod, animate) {
    const sizes = Array.isArray(prod.sizes) && prod.sizes.length ? prod.sizes : Data.DEFAULT_PERFUME_SIZES;
    const currentSize = sizes[state.detailSizeIndex] || sizes[0];
    const total = (Number(currentSize.price) || 0) * state.detailQty;
    const priceEl = $('pm-price');
    priceEl.textContent = formatIQD(total);
    $('pm-qty-val').textContent = String(state.detailQty);

    const oldEl = $('pm-original-price');
    if (prod.originalPrice && Number(prod.originalPrice) > Number(currentSize.price)) {
      oldEl.textContent = formatIQD(Number(prod.originalPrice) * state.detailQty);
      oldEl.hidden = false;
    } else {
      oldEl.hidden = true;
    }

    if (animate) {
      priceEl.classList.remove('price-pop');
      void priceEl.offsetWidth;
      priceEl.classList.add('price-pop');
    }
  }

  function initTurntableAndDetailEvents() {
    const stage = $('pm-turntable');
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    if (stage) {
      stage.addEventListener('pointerdown', function (e) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      });
      stage.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        state.rotY = Math.max(-38, Math.min(38, state.rotY + dx * 0.45));
        state.rotX = Math.max(-18, Math.min(18, state.rotX - dy * 0.35));
        stage.style.setProperty('--rot-y', state.rotY.toFixed(1) + 'deg');
        stage.style.setProperty('--rot-x', state.rotX.toFixed(1) + 'deg');
      });
      const stopDrag = function () { dragging = false; };
      stage.addEventListener('pointerup', stopDrag);
      stage.addEventListener('pointercancel', stopDrag);
    }

    const spinBtn = $('pm-spin-btn');
    if (spinBtn && stage) {
      spinBtn.addEventListener('click', function () {
        stage.classList.remove('is-showcasing');
        void stage.offsetWidth;
        stage.classList.add('is-showcasing');
        spawnPerfumeMist(stage, '32%');
        setTimeout(function () { stage.classList.remove('is-showcasing'); }, 1080);
      });
    }

    $('pm-qty-minus').addEventListener('click', function () {
      const prod = state.products.find(function (p) { return p.id === state.detailProductId; });
      if (!prod || state.detailQty <= 1) return;
      state.detailQty--;
      updateDetailPrice(prod, true);
    });

    $('pm-qty-plus').addEventListener('click', function () {
      const prod = state.products.find(function (p) { return p.id === state.detailProductId; });
      if (!prod || state.detailQty >= 20) return;
      state.detailQty++;
      updateDetailPrice(prod, true);
    });

    $('pm-add-cart-btn').addEventListener('click', function () {
      const prod = state.products.find(function (p) { return p.id === state.detailProductId; });
      if (!prod) return;
      const sizes = prod.sizes && prod.sizes.length ? prod.sizes : Data.DEFAULT_PERFUME_SIZES;
      const chosen = sizes[state.detailSizeIndex] || sizes[0];
      addToCart(prod, chosen, state.detailQty);
      closeModal('product-modal');
    });

    $('pm-order-now-btn').addEventListener('click', function () {
      const prod = state.products.find(function (p) { return p.id === state.detailProductId; });
      if (!prod) return;
      const sizes = prod.sizes && prod.sizes.length ? prod.sizes : Data.DEFAULT_PERFUME_SIZES;
      const chosen = sizes[state.detailSizeIndex] || sizes[0];
      state.pendingOrderItems = [{
        productId: prod.id,
        name: prod.name,
        sizeLabel: chosen.label,
        unitPrice: Number(chosen.price) || 0,
        quantity: state.detailQty,
        image: sanitizeImageUrl(prod.image)
      }];
      state.orderFromCart = false;
      closeModal('product-modal');
      openOrderModal();
    });
  }

  /* ------------------------------------------------------------------------
     9. Shopping Cart Drawer
     ------------------------------------------------------------------------ */
  function updateCartBadge() {
    const countEl = $('cart-count');
    if (!countEl) return;
    const totalQty = state.cart.reduce(function (sum, item) { return sum + (Number(item.quantity) || 0); }, 0);
    countEl.textContent = String(totalQty);
    countEl.hidden = totalQty === 0;
  }

  function addToCart(product, size, qty) {
    const key = product.id + '__' + size.id;
    const existing = state.cart.find(function (item) { return item.key === key; });
    if (existing) {
      existing.quantity += qty;
    } else {
      state.cart.push({
        key: key,
        productId: product.id,
        name: product.name,
        sizeLabel: size.label,
        unitPrice: Number(size.price) || 0,
        quantity: qty,
        image: sanitizeImageUrl(product.image)
      });
    }
    Data.saveCart(state.cart);
    updateCartBadge();
    renderCart();
    showToast('تمت إضافة "' + product.name + '" (' + size.label + ') إلى السلة');
  }

  function renderCart() {
    const container = $('cart-items-container');
    const footer = $('cart-footer');
    const subtotalEl = $('cart-subtotal');
    if (!container) return;

    if (state.cart.length === 0) {
      container.innerHTML = '<div class="cart-empty"><p>سلة المشتريات فارغة حالياً.</p><p>أضف عطورك المفضلة واستمتع بثبات 48 ساعة!</p></div>';
      if (footer) footer.hidden = true;
      return;
    }

    if (footer) footer.hidden = false;
    let total = 0;

    container.innerHTML = state.cart.map(function (item, idx) {
      const lineTotal = (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
      total += lineTotal;
      return (
        '<div class="cart-item">' +
          '<img src="' + escapeHtml(sanitizeImageUrl(item.image)) + '" alt="' + escapeHtml(item.name) + '" />' +
          '<div class="cart-item-info">' +
            '<span class="cart-item-name">' + escapeHtml(item.name) + '</span>' +
            '<span class="cart-item-size">الحجم: ' + escapeHtml(item.sizeLabel) + '</span>' +
            '<div class="cart-item-bottom">' +
              '<span class="cart-item-price">' + formatIQD(lineTotal) + '</span>' +
              '<div class="cart-item-controls">' +
                '<button type="button" class="cart-mini-btn" data-cart-dec="' + idx + '" aria-label="تقليل">−</button>' +
                '<span>' + item.quantity + '</span>' +
                '<button type="button" class="cart-mini-btn" data-cart-inc="' + idx + '" aria-label="زيادة">+</button>' +
                '<button type="button" class="cart-remove-btn" data-cart-del="' + idx + '">حذف</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    if (subtotalEl) subtotalEl.textContent = formatIQD(total);

    container.querySelectorAll('[data-cart-dec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-cart-dec'));
        if (state.cart[idx].quantity > 1) state.cart[idx].quantity--;
        else state.cart.splice(idx, 1);
        Data.saveCart(state.cart);
        updateCartBadge();
        renderCart();
      });
    });

    container.querySelectorAll('[data-cart-inc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-cart-inc'));
        state.cart[idx].quantity++;
        Data.saveCart(state.cart);
        updateCartBadge();
        renderCart();
      });
    });

    container.querySelectorAll('[data-cart-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-cart-del'));
        state.cart.splice(idx, 1);
        Data.saveCart(state.cart);
        updateCartBadge();
        renderCart();
      });
    });
  }

  function openCartDrawer() {
    renderCart();
    $('cart-drawer').classList.add('is-open');
    $('cart-drawer').setAttribute('aria-hidden', 'false');
    $('cart-backdrop').hidden = false;
    document.body.classList.add('no-scroll');
  }

  function closeCartDrawer() {
    $('cart-drawer').classList.remove('is-open');
    $('cart-drawer').setAttribute('aria-hidden', 'true');
    $('cart-backdrop').hidden = true;
    if (!document.querySelector('.modal:not([hidden])')) {
      document.body.classList.remove('no-scroll');
    }
  }

  function initCartEvents() {
    $('cart-open-btn').addEventListener('click', openCartDrawer);
    $('cart-close-btn').addEventListener('click', closeCartDrawer);
    $('cart-backdrop').addEventListener('click', closeCartDrawer);
    $('cart-checkout-btn').addEventListener('click', function () {
      if (state.cart.length === 0) return;
      state.pendingOrderItems = state.cart.map(function (c) {
        return {
          productId: c.productId,
          name: c.name,
          sizeLabel: c.sizeLabel,
          unitPrice: c.unitPrice,
          quantity: c.quantity,
          image: c.image
        };
      });
      state.orderFromCart = true;
      closeCartDrawer();
      openOrderModal();
    });
  }

  /* ------------------------------------------------------------------------
     9b. Interactive Offer Perfume Picker Modal (December Offer & Direct Offers)
     ------------------------------------------------------------------------ */
  function getOfferEligibleProducts() {
    return (state.products || []).filter(function (p) {
      return !p.isPackage && p.category !== 'packages';
    });
  }

  function applyOfferTier(tier) {
    const isDecember = state.offerSlide && state.offerSlide.id === 'slide-december-xmas';
    const pairPrice = (state.offerSlide && Number(state.offerSlide.offerPrice)) || 35000;
    const baseTitle = isDecember
      ? 'عرض شهر 12 للكريسماس'
      : ((state.offerSlide && (state.offerSlide.offerTitle || state.offerSlide.title)) || 'عرض خاص');

    if (isDecember && tier === 'single') {
      state.offerTier = 'single';
      state.offerRequiredCount = 1;
      state.offerPrice = 20000;
      state.offerTitle = 'عرض شهر 12 (قطعة 50 مل)';
    } else {
      state.offerTier = 'pair';
      state.offerRequiredCount = 2;
      state.offerPrice = pairPrice;
      state.offerTitle = isDecember ? 'عرض شهر 12 (قطعتين 50 مل)' : baseTitle;
    }

    if (state.offerSelectedIds.length > state.offerRequiredCount) {
      state.offerSelectedIds = state.offerSelectedIds.slice(0, state.offerRequiredCount);
    }

    const subtitleEl = $('op-subtitle');
    if (subtitleEl) {
      if (state.offerRequiredCount === 2) {
        subtitleEl.textContent = 'اختر عطرين بحجم 50 مل من تشكيلتنا الفاخرة بسعر ' + formatIQD(state.offerPrice) + ' فقط';
      } else {
        subtitleEl.textContent = 'اختر عطراً واحداً بحجم 50 مل من تشكيلتنا الفاخرة بسعر ' + formatIQD(state.offerPrice) + ' فقط';
      }
    }

    renderOfferTierBar();
    renderOfferSlots();
    renderOfferGrid();
    updateOfferFooter();
  }

  function renderOfferTierBar() {
    const bar = $('op-tier-bar');
    if (!bar) return;
    const isDecember = state.offerSlide && state.offerSlide.id === 'slide-december-xmas';
    bar.hidden = !isDecember;
    bar.querySelectorAll('[data-offer-tier]').forEach(function (btn) {
      const t = btn.getAttribute('data-offer-tier');
      const active = t === state.offerTier;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function renderOfferSlots() {
    const tray = $('op-slots-tray');
    if (!tray) return;
    const req = state.offerRequiredCount;
    tray.classList.toggle('is-single', req === 1);

    const labels = req === 1 ? ['العطر المختار'] : ['العطر الأول', 'العطر الثاني'];
    let html = '';
    for (let i = 0; i < req; i++) {
      const pid = state.offerSelectedIds[i];
      const prod = pid ? state.products.find(function (p) { return p.id === pid; }) : null;
      if (prod) {
        html +=
          '<div class="op-slot is-filled">' +
            '<img class="op-slot-thumb" src="' + escapeHtml(sanitizeImageUrl(prod.image)) + '" alt="' + escapeHtml(prod.name) + '" />' +
            '<div class="op-slot-text">' +
              '<span class="op-slot-kicker">' + labels[i] + '</span>' +
              '<span class="op-slot-name">' + escapeHtml(prod.name) + '</span>' +
            '</div>' +
            '<button type="button" class="op-slot-remove" data-op-remove="' + i + '" aria-label="إزالة ' + escapeHtml(prod.name) + '">✕</button>' +
          '</div>';
      } else {
        html +=
          '<div class="op-slot">' +
            '<span class="op-slot-num">' + (i + 1) + '</span>' +
            '<div class="op-slot-text">' +
              '<span class="op-slot-kicker">' + labels[i] + '</span>' +
              '<span class="op-slot-empty-label">اختر من القائمة أدناه</span>' +
            '</div>' +
          '</div>';
      }
    }
    tray.innerHTML = html;

    tray.querySelectorAll('[data-op-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-op-remove'));
        if (!Number.isNaN(idx) && idx >= 0 && idx < state.offerSelectedIds.length) {
          state.offerSelectedIds.splice(idx, 1);
          renderOfferSlots();
          renderOfferGrid();
          updateOfferFooter();
        }
      });
    });
  }

  function renderOfferFilters() {
    const container = $('op-filters');
    if (!container) return;
    const offerCats = CATEGORIES.filter(function (c) { return c.id !== 'packages'; });
    container.innerHTML = offerCats.map(function (cat) {
      const active = state.offerFilter === cat.id;
      const shortLabel = cat.id === 'men' ? 'رجالي' : (cat.id === 'women' ? 'نسائي' : cat.label);
      return '<button type="button" class="op-filter-btn' + (active ? ' is-active' : '') + '" data-op-cat="' + escapeHtml(cat.id) + '" role="tab" aria-selected="' + active + '">' + escapeHtml(shortLabel) + '</button>';
    }).join('');

    container.querySelectorAll('[data-op-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.offerFilter = btn.getAttribute('data-op-cat') || 'all';
        renderOfferFilters();
        renderOfferGrid();
      });
    });
  }

  function renderOfferGrid() {
    const grid = $('op-grid');
    const emptyEl = $('op-empty');
    if (!grid) return;

    const q = state.offerSearch.trim().toLowerCase();
    const list = getOfferEligibleProducts().filter(function (p) {
      if (state.offerFilter !== 'all' && p.category !== state.offerFilter) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.subtitle,
        CATEGORY_LABELS[p.category] || '',
        (p.traits || []).join(' ')
      ].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (list.length === 0) {
      grid.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;

    const counts = {};
    state.offerSelectedIds.forEach(function (id) {
      counts[id] = (counts[id] || 0) + 1;
    });

    grid.innerHTML = list.map(function (p) {
      const count = counts[p.id] || 0;
      const isSelected = count > 0;
      const badgeText = count > 1 ? '×' + count : (count === 1 ? '✓' : '');
      const primaryTrait = (p.traits && p.traits[0]) ? '<span class="op-mini-tag is-trait">' + escapeHtml(p.traits[0]) + '</span>' : '';
      const catTag = '<span class="op-mini-tag">' + escapeHtml(CATEGORY_LABELS[p.category] || p.category) + '</span>';

      return (
        '<button type="button" class="op-card' + (isSelected ? ' is-selected' : '') + '" data-op-pick="' + escapeHtml(p.id) + '" aria-pressed="' + isSelected + '">' +
          '<span class="op-card-check" aria-hidden="true">' + badgeText + '</span>' +
          '<div class="op-card-img-wrap">' +
            '<img class="op-card-img" src="' + escapeHtml(sanitizeImageUrl(p.image)) + '" alt="' + escapeHtml(p.name) + '" loading="lazy" />' +
          '</div>' +
          '<div class="op-card-body">' +
            '<span class="op-card-title">' + escapeHtml(p.name) + '</span>' +
            '<div class="op-card-meta">' + catTag + primaryTrait + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    grid.querySelectorAll('[data-op-pick]').forEach(function (card) {
      card.addEventListener('click', function () {
        const pid = card.getAttribute('data-op-pick');
        if (!pid) return;
        if (state.offerSelectedIds.length < state.offerRequiredCount) {
          state.offerSelectedIds.push(pid);
        } else {
          const existingIdx = state.offerSelectedIds.lastIndexOf(pid);
          if (existingIdx !== -1) {
            state.offerSelectedIds.splice(existingIdx, 1);
          } else {
            showToast('لقد اخترت العدد المطلوب — اضغط ✕ على أحد العطور المختارة لتغييره');
            return;
          }
        }
        renderOfferSlots();
        renderOfferGrid();
        updateOfferFooter();
      });
    });
  }

  function updateOfferFooter() {
    const progressEl = $('op-progress-text');
    const priceEl = $('op-total-price');
    const confirmBtn = $('op-confirm-btn');
    const count = state.offerSelectedIds.length;
    const req = state.offerRequiredCount;

    if (progressEl) {
      if (count === req) {
        progressEl.textContent = 'اكتمل الاختيار (' + count + ' من ' + req + ') — جاهز للطلب!';
      } else {
        progressEl.textContent = 'تم اختيار ' + count + ' من ' + req;
      }
    }
    if (priceEl) {
      priceEl.textContent = formatIQD(state.offerPrice);
    }
    if (confirmBtn) {
      confirmBtn.disabled = count !== req;
    }
  }

  function openOfferPickerModal(slide) {
    state.offerSlide = slide || null;
    state.offerSelectedIds = [];
    state.offerFilter = 'all';
    state.offerSearch = '';

    const searchInput = $('op-search');
    if (searchInput) searchInput.value = '';

    const eyebrowEl = $('op-eyebrow');
    const titleEl = $('op-title');
    const isDecember = slide && slide.id === 'slide-december-xmas';
    if (eyebrowEl) {
      eyebrowEl.textContent = isDecember
        ? '❄ عرض شهر 12 للكريسماس'
        : ((slide && slide.badge) || 'عرض خاص من بيلا للعطور');
    }
    if (titleEl) {
      titleEl.textContent = isDecember
        ? 'اختر عطور عرض شهر 12 المفضلة'
        : 'اختر عطور العرض المفضلة';
    }

    renderOfferFilters();
    applyOfferTier('pair');
    openModal('offer-picker-modal');

    const grid = $('op-grid');
    if (grid) grid.scrollTop = 0;
  }

  function initOfferPickerEvents() {
    const tierBar = $('op-tier-bar');
    if (tierBar) {
      tierBar.querySelectorAll('[data-offer-tier]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          applyOfferTier(btn.getAttribute('data-offer-tier') || 'pair');
        });
      });
    }

    const searchInput = $('op-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.offerSearch = e.target.value || '';
        renderOfferGrid();
      });
    }

    const confirmBtn = $('op-confirm-btn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', function () {
        if (state.offerSelectedIds.length !== state.offerRequiredCount) return;
        const chosenProducts = state.offerSelectedIds.map(function (id) {
          return state.products.find(function (p) { return p.id === id; });
        }).filter(Boolean);

        if (chosenProducts.length !== state.offerRequiredCount) return;

        let formattedName = state.offerTitle;
        if (chosenProducts.length === 2) {
          if (chosenProducts[0].id === chosenProducts[1].id) {
            formattedName = state.offerTitle + ': ' + chosenProducts[0].name + ' (×2)';
          } else {
            formattedName = state.offerTitle + ': ' + chosenProducts[0].name + ' + ' + chosenProducts[1].name;
          }
        } else if (chosenProducts.length === 1) {
          formattedName = state.offerTitle + ': ' + chosenProducts[0].name;
        }

        const slide = state.offerSlide;
        state.pendingOrderItems = [{
          productId: (slide && slide.id) || 'offer-december',
          name: formattedName,
          sizeLabel: state.offerRequiredCount === 2 ? '50 مل × 2' : '50 مل',
          unitPrice: Number(state.offerPrice) || 35000,
          quantity: 1,
          image: sanitizeImageUrl((slide && slide.image) || chosenProducts[0].image)
        }];
        state.orderFromCart = false;
        closeModal('offer-picker-modal');
        openOrderModal();
      });
    }
  }

  /* ------------------------------------------------------------------------
     10. Quick Order Modal & Persistence
     ------------------------------------------------------------------------ */
  function populateGovernorates() {
    const sel = $('ord-gov');
    if (!sel) return;
    sel.innerHTML = '<option value="">اختر المحافظة</option>' + IRAQ_GOVERNORATES.map(function (g) {
      return '<option value="' + escapeHtml(g) + '">' + escapeHtml(g) + '</option>';
    }).join('');
  }

  function openOrderModal() {
    $('order-form-view').hidden = false;
    $('order-confirmation-view').hidden = true;
    $('order-form-error').hidden = true;

    let total = 0;
    const summaryHtml = state.pendingOrderItems.map(function (item) {
      const sub = (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
      total += sub;
      return (
        '<div class="order-sum-item">' +
          '<span>' + escapeHtml(item.name) + ' — ' + escapeHtml(item.sizeLabel) + ' (×' + item.quantity + ')</span>' +
          '<strong>' + formatIQD(sub) + '</strong>' +
        '</div>'
      );
    }).join('');

    $('order-summary-box').innerHTML = summaryHtml +
      '<div class="order-sum-total"><span>الإجمالي الكلي</span><strong>' + formatIQD(total) + '</strong></div>';

    openModal('order-modal');
  }

  function initOrderForm() {
    populateGovernorates();
    const form = $('order-form');
    const errEl = $('order-form-error');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;

      const fullName = $('ord-name').value.trim();
      const phone = $('ord-phone').value.trim();
      const governorate = $('ord-gov').value.trim();
      const address = $('ord-address').value.trim();
      const notes = $('ord-notes').value.trim();

      if (fullName.length < 3) {
        errEl.textContent = 'يرجى كتابة الاسم الكامل بشكل صحيح.';
        errEl.hidden = false;
        return;
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10) {
        errEl.textContent = 'يرجى إدخال رقم هاتف عراقي صحيح (10 أرقام على الأقل).';
        errEl.hidden = false;
        return;
      }
      if (!governorate) {
        errEl.textContent = 'يرجى اختيار المحافظة من القائمة.';
        errEl.hidden = false;
        return;
      }
      if (address.length < 5) {
        errEl.textContent = 'يرجى إدخال العنوان التفصيلي لإتمام التوصيل.';
        errEl.hidden = false;
        return;
      }

      const total = state.pendingOrderItems.reduce(function (sum, item) {
        return sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
      }, 0);

      const newOrder = {
        id: generateOrderId(),
        createdAt: new Date().toISOString(),
        status: 'pending',
        customer: { fullName: fullName, phone: phone, governorate: governorate, address: address, notes: notes },
        items: state.pendingOrderItems.slice(),
        total: total,
        paymentMethod: STORE_CONFIG.paymentMethod
      };

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'جاري إرسال الطلب...';
      }

      const finishSuccess = function () {
        if (state.orderFromCart) {
          state.cart = [];
          Data.saveCart(state.cart);
          updateCartBadge();
          renderCart();
        }

        $('order-form-view').hidden = true;
        $('order-confirmation-view').hidden = false;
        $('confirm-details').innerHTML =
          '<div><strong>رقم الطلب:</strong> <span class="gold-text">' + escapeHtml(newOrder.id) + '</span></div>' +
          '<div><strong>الاسم:</strong> ' + escapeHtml(fullName) + '</div>' +
          '<div><strong>الهاتف:</strong> <span dir="ltr">' + escapeHtml(phone) + '</span></div>' +
          '<div><strong>المحافظة:</strong> ' + escapeHtml(governorate) + ' — ' + escapeHtml(address) + '</div>' +
          '<div><strong>المبلغ المطلوب:</strong> <strong class="gold-text">' + formatIQD(total) + '</strong></div>';

        form.reset();
        showToast('تم إرسال طلبك بنجاح إلى لوحة الإدارة!');
      };

      const restoreBtn = function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      };

      const doLocalFallback = function () {
        state.orders.unshift(newOrder);
        Data.saveOrders(state.orders);
        finishSuccess();
        restoreBtn();
      };

      if (!IS_WEB) {
        doLocalFallback();
        return;
      }

      waitForCloudReady(10000)
        .then(function (Cloud) {
          return Cloud.createOrder(newOrder);
        })
        .then(function () {
          if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
            if (!state.orders.some(function (o) { return o.id === newOrder.id; })) {
              state.orders.unshift(newOrder);
            }
            Data.saveOrders(state.orders);
            renderAdminStats();
            renderAdminOrders();
          }
          finishSuccess();
        })
        .catch(function () {
          errEl.textContent = 'تعذر إرسال الطلب إلى السحابة، يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.';
          errEl.hidden = false;
        })
        .finally(restoreBtn);
    });
  }

  /* ------------------------------------------------------------------------
     11. Admin Authentication & Dashboard
     ------------------------------------------------------------------------ */
  function handleOpenAdmin() {
    const authed = (window.BellaCloud && window.BellaCloud.isReady)
      ? window.BellaCloud.isAdminSignedIn()
      : Data.isAdminAuthenticated();
    if (authed) {
      openAdminDashboard();
    } else {
      $('admin-login-error').hidden = true;
      const userInp = $('admin-user-input');
      if (userInp) userInp.value = '';
      $('admin-code-input').value = '';
      openModal('admin-login-modal');
      setTimeout(function () {
        if (userInp) userInp.focus();
        else $('admin-code-input').focus();
      }, 180);
    }
  }

  function openAdminDashboard() {
    if (!IS_WEB) {
      state.orders = Data.loadOrders();
      state.products = Data.loadProducts();
      state.slides = Data.loadSlides();
      state.settings = Data.loadSettings();
    }
    const cloudBadge = $('admin-cloud-badge');
    if (cloudBadge) {
      cloudBadge.hidden = !(window.BellaCloud && window.BellaCloud.isAdminSignedIn());
    }
    updateChristmasAdminUI(state.settings.christmasMode);
    updateHalloweenAdminUI(state.settings.halloweenMode);
    renderAdminStats();
    renderAdminOrders();
    renderAdminProductsList();
    populateSlideProductSelect();
    renderAdminSlidesList();
    openModal('admin-dashboard-modal');

    if (IS_WEB && window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
      refreshCloudOrders(true);
      startAdminOrdersPoll();
    }
  }

  function renderAdminStats() {
    const grid = $('admin-stats-grid');
    if (!grid) return;

    const totalOrders = state.orders.length;
    const pendingCount = state.orders.filter(function (o) { return o.status === 'pending'; }).length;
    const acceptedOrDelivered = state.orders.filter(function (o) { return o.status === 'accepted' || o.status === 'delivered'; }).length;
    const revenue = state.orders
      .filter(function (o) { return o.status === 'accepted' || o.status === 'delivered'; })
      .reduce(function (s, o) { return s + (Number(o.total) || 0); }, 0);

    const badge = $('admin-pending-badge');
    if (badge) {
      badge.textContent = String(pendingCount);
      badge.hidden = pendingCount === 0;
    }

    grid.innerHTML =
      '<div class="stat-card"><span class="stat-label">إجمالي الطلبات</span><div class="stat-value">' + totalOrders + '</div></div>' +
      '<div class="stat-card"><span class="stat-label">طلبات قيد الانتظار</span><div class="stat-value">' + pendingCount + '</div></div>' +
      '<div class="stat-card"><span class="stat-label">مقبولة / تم التوصيل</span><div class="stat-value">' + acceptedOrDelivered + '</div></div>' +
      '<div class="stat-card"><span class="stat-label">المبيعات المؤكدة</span><div class="stat-value">' + formatIQD(revenue) + '</div></div>' +
      '<div class="stat-card"><span class="stat-label">عدد العطور والبكجات</span><div class="stat-value">' + state.products.length + '</div></div>';
  }

  function renderAdminOrders() {
    const container = $('admin-orders-list');
    if (!container) return;

    const q = state.adminOrderSearch.trim().toLowerCase();
    const filtered = state.orders.filter(function (o) {
      if (state.adminOrderFilter !== 'all' && o.status !== state.adminOrderFilter) return false;
      if (!q) return true;
      const hay = [
        o.id,
        o.customer.fullName,
        o.customer.phone,
        o.customer.governorate,
        o.customer.address
      ].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (filtered.length === 0) {
      if (state.ordersLoading && !state.ordersLoadedOnce) {
        container.innerHTML = '<div class="empty-state"><p>جاري تحميل الطلبات من السحابة...</p></div>';
      } else {
        container.innerHTML = '<div class="empty-state"><p>لا توجد طلبات ضمن هذا الفلتر حالياً.</p></div>';
      }
      return;
    }

    container.innerHTML = filtered.map(function (order) {
      const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
      const itemsHtml = (order.items || []).map(function (it) {
        return (
          '<div class="order-item-line">' +
            '<span>' + escapeHtml(it.name) + ' — ' + escapeHtml(it.sizeLabel) + ' (×' + (it.quantity || 1) + ')</span>' +
            '<strong>' + formatIQD((Number(it.unitPrice) || 0) * (Number(it.quantity) || 1)) + '</strong>' +
          '</div>'
        );
      }).join('');

      return (
        '<article class="order-card" data-order-id="' + escapeHtml(order.id) + '">' +
          '<div class="order-card-head">' +
            '<div>' +
              '<span class="order-id">' + escapeHtml(order.id) + '</span>' +
              '<span class="order-date">' + escapeHtml(formatDateAr(order.createdAt)) + '</span>' +
            '</div>' +
            '<span class="status-badge ' + meta.className + '">' + escapeHtml(meta.label) + '</span>' +
          '</div>' +
          '<div class="order-card-body">' +
            '<div class="order-customer-info">' +
              '<div><strong>الزبون:</strong> ' + escapeHtml(order.customer.fullName) + '</div>' +
              '<div><strong>الهاتف:</strong> <a href="tel:' + escapeHtml(order.customer.phone) + '" class="order-phone-link">' + escapeHtml(order.customer.phone) + '</a></div>' +
              '<div><strong>المحافظة:</strong> ' + escapeHtml(order.customer.governorate) + '</div>' +
              '<div><strong>العنوان:</strong> ' + escapeHtml(order.customer.address) + '</div>' +
              (order.customer.notes ? '<div><strong>ملاحظة:</strong> ' + escapeHtml(order.customer.notes) + '</div>' : '') +
            '</div>' +
            '<div class="order-items-info">' + itemsHtml + '</div>' +
          '</div>' +
          '<div class="order-card-foot">' +
            '<div><span style="color:var(--text-muted);font-size:0.8rem;">الإجمالي (' + escapeHtml(order.paymentMethod || 'الدفع عند الاستلام') + '): </span><span class="order-total-display">' + formatIQD(order.total) + '</span></div>' +
            '<div class="order-actions-row">' +
              '<button type="button" class="act-btn act-accept" data-order-action="accepted">قبول الطلب</button>' +
              '<button type="button" class="act-btn act-deliver" data-order-action="delivered">تم التوصيل</button>' +
              '<button type="button" class="act-btn act-reject" data-order-action="rejected">رفض الطلب</button>' +
              '<button type="button" class="act-btn act-delete" data-order-action="delete">حذف</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    container.querySelectorAll('.order-card').forEach(function (card) {
      const oid = card.getAttribute('data-order-id');
      card.querySelectorAll('[data-order-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const action = btn.getAttribute('data-order-action');
          if (action === 'delete') {
            if (!confirm('هل تريد حذف هذا الطلب نهائياً؟')) return;
            state.orders = state.orders.filter(function (o) { return o.id !== oid; });
            Data.saveOrders(state.orders);
            if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
              window.BellaCloud.deleteOrder(oid).catch(function () {
                showToast('تعذر حذف الطلب من السحابة', 'error');
              });
            }
            showToast('تم حذف الطلب');
          } else {
            const target = state.orders.find(function (o) { return o.id === oid; });
            if (target) {
              target.status = action;
              Data.saveOrders(state.orders);
              if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
                window.BellaCloud.updateOrderStatus(oid, action).catch(function () {
                  showToast('تعذر تحديث حالة الطلب في السحابة', 'error');
                });
              }
              showToast('تم تحديث حالة الطلب إلى: ' + ORDER_STATUS_META[action].label);
            }
          }
          renderAdminStats();
          renderAdminOrders();
        });
      });
    });
  }

  /* Product Admin Form */
  function renderTraitPresets() {
    const container = $('pf-traits-presets');
    if (!container) return;
    container.innerHTML = TRAIT_PRESETS.map(function (trait) {
      const sel = state.selectedTraits.has(trait) ? ' is-selected' : '';
      return '<button type="button" class="trait-toggle' + sel + '" data-trait="' + escapeHtml(trait) + '">' + escapeHtml(trait) + '</button>';
    }).join('');

    container.querySelectorAll('[data-trait]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const t = btn.getAttribute('data-trait');
        if (state.selectedTraits.has(t)) state.selectedTraits.delete(t);
        else state.selectedTraits.add(t);
        btn.classList.toggle('is-selected');
      });
    });
  }

  function setPricingMode(mode) {
    state.pricingMode = mode === 'package' ? 'package' : 'standard';
    document.querySelectorAll('[data-pricing-mode]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-pricing-mode') === state.pricingMode);
    });
    $('pf-standard-prices').hidden = state.pricingMode !== 'standard';
    $('pf-package-prices').hidden = state.pricingMode !== 'package';
  }

  function resetProductForm() {
    state.editingProductId = null;
    state.uploadedImageData = '';
    state.selectedTraits = new Set(['فواح وقوي']);
    $('pf-id').value = '';
    $('admin-product-form').reset();
    $('pf-longevity').value = '48 ساعة';
    $('pf-price-33').value = '15000';
    $('pf-price-60').value = '25000';
    $('pf-price-100').value = '40000';
    $('pf-pkg-label').value = 'بكج كامل فاخر';
    $('pf-pkg-price').value = '30000';
    $('pf-image-preview').src = 'assets/images/perfume-dior-homme.jpg';
    $('product-form-title').textContent = 'إضافة عطر أو بكج جديد';
    $('pf-submit-btn').textContent = 'إضافة العطر إلى المتجر';
    $('cancel-edit-btn').hidden = true;
    setPricingMode('standard');
    renderTraitPresets();
  }
  function fillFormForEdit(prod) {
    state.editingProductId = prod.id;
    state.uploadedImageData = '';
    $('pf-id').value = prod.id;
    $('pf-name').value = prod.name || '';
    $('pf-subtitle').value = prod.subtitle || '';
    $('pf-category').value = prod.category || 'men';
    $('pf-longevity').value = prod.longevity || '48 ساعة';
    $('pf-badge').value = prod.badge || '';
    $('pf-image-url').value = prod.image || '';
    $('pf-image-preview').src = sanitizeImageUrl(prod.image);
    $('pf-description').value = prod.description || '';
    $('pf-notes').value = (prod.notes || []).join('، ');

    state.selectedTraits = new Set();
    const customTraits = [];
    (prod.traits || []).forEach(function (t) {
      if (TRAIT_PRESETS.indexOf(t) !== -1) state.selectedTraits.add(t);
      else customTraits.push(t);
    });
    $('pf-traits-custom').value = customTraits.join('، ');
    renderTraitPresets();

    if (prod.isPackage || (prod.sizes && prod.sizes.length === 1)) {
      setPricingMode('package');
      const s = prod.sizes[0] || { label: 'بكج كامل', price: 30000 };
      $('pf-pkg-label').value = s.label || 'بكج كامل';
      $('pf-pkg-price').value = String(s.price || 30000);
      $('pf-pkg-old-price').value = prod.originalPrice ? String(prod.originalPrice) : '';
    } else {
      setPricingMode('standard');
      const sizes = prod.sizes || Data.DEFAULT_PERFUME_SIZES;
      $('pf-price-33').value = String((sizes[0] && sizes[0].price) || 15000);
      $('pf-price-60').value = String((sizes[1] && sizes[1].price) || 25000);
      $('pf-price-100').value = String((sizes[2] && sizes[2].price) || 40000);
    }

    $('product-form-title').textContent = 'تعديل: ' + prod.name;
    $('pf-submit-btn').textContent = 'حفظ التعديلات';
    $('cancel-edit-btn').hidden = false;
    $('admin-product-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderAdminProductsList() {
    const list = $('admin-products-list');
    const countEl = $('admin-products-count');
    if (countEl) countEl.textContent = String(state.products.length);
    if (!list) return;

    list.innerHTML = state.products.map(function (p) {
      const sizes = p.sizes && p.sizes.length ? p.sizes : Data.DEFAULT_PERFUME_SIZES;
      const minPrice = Math.min.apply(null, sizes.map(function (s) { return Number(s.price) || 0; }));
      return (
        '<div class="admin-product-row" data-pid="' + escapeHtml(p.id) + '">' +
          '<img src="' + escapeHtml(sanitizeImageUrl(p.image)) + '" alt="' + escapeHtml(p.name) + '" />' +
          '<div>' +
            '<div class="apr-name">' + escapeHtml(p.name) + '</div>' +
            '<div class="apr-meta">' + escapeHtml(CATEGORY_LABELS[p.category] || '') + ' • ' + formatIQD(minPrice) + ' • ثبات ' + escapeHtml(p.longevity || '48 ساعة') + '</div>' +
          '</div>' +
          '<div class="apr-actions">' +
            '<button type="button" class="act-btn act-accept" data-prod-act="edit">تعديل</button>' +
            '<button type="button" class="act-btn act-reject" data-prod-act="delete">حذف</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    list.querySelectorAll('.admin-product-row').forEach(function (row) {
      const pid = row.getAttribute('data-pid');
      row.querySelector('[data-prod-act="edit"]').addEventListener('click', function () {
        const prod = state.products.find(function (p) { return p.id === pid; });
        if (prod) fillFormForEdit(prod);
      });
      row.querySelector('[data-prod-act="delete"]').addEventListener('click', function () {
        if (!confirm('هل تريد حذف هذا العطر من المتجر؟')) return;
        state.products = state.products.filter(function (p) { return p.id !== pid; });
        Data.saveProducts(state.products);
        if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
          window.BellaCloud.deleteProduct(pid).catch(function () {
            showToast('تعذر حذف العطر من السحابة', 'error');
          });
        }
        renderAdminProductsList();
        renderAdminStats();
        renderProducts();
        showToast('تم حذف العطر من المتجر');
      });
    });
  }

  function initAdminEvents() {
    $('admin-open-btn').addEventListener('click', handleOpenAdmin);
    document.querySelectorAll('[data-open-admin]').forEach(function (el) {
      el.addEventListener('click', handleOpenAdmin);
    });

    $('toggle-admin-code').addEventListener('click', function () {
      const inp = $('admin-code-input');
      const isPw = inp.type === 'password';
      inp.type = isPw ? 'text' : 'password';
      this.textContent = isPw ? 'إخفاء' : 'إظهار';
    });

    $('admin-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const userEl = $('admin-user-input');
      const passEl = $('admin-code-input');
      const errEl = $('admin-login-error');
      const submitBtn = $('admin-login-submit');
      const username = userEl ? userEl.value.trim() : '';
      const password = passEl ? passEl.value : '';

      const failLogin = function (msg) {
        errEl.textContent = msg || 'اسم المستخدم أو كلمة المرور غير صحيحة، يرجى المحاولة مرة أخرى.';
        errEl.hidden = false;
        const card = $('admin-login-card');
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      };

      if (!username || !password) {
        failLogin('يرجى إدخال اسم المستخدم وكلمة المرور.');
        return;
      }

      errEl.hidden = true;
      const origText = submitBtn ? submitBtn.textContent : 'دخول إلى لوحة التحكم';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'جاري التحقق...';
      }

      waitForCloudReady(10000)
        .then(function (Cloud) {
          return Cloud.signInAdmin(username, password);
        })
        .then(function () {
          Data.setAdminAuthenticated(true);
          closeModal('admin-login-modal');
          showToast('أهلاً بك، ' + STORE_CONFIG.adminName);
          openAdminDashboard();
          refreshCloudOrders(true);
        })
        .catch(function (err) {
          if (err && err.message === 'CLOUD_TIMEOUT') {
            failLogin('تعذر الاتصال بخدمة السحابة، تحقق من الإنترنت ثم حاول مجدداً.');
          } else {
            failLogin('اسم المستخدم أو كلمة المرور غير صحيحة، يرجى المحاولة مرة أخرى.');
          }
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = origText;
          }
        });
    });

    $('admin-logout-btn').addEventListener('click', function () {
      Data.setAdminAuthenticated(false);
      stopAdminOrdersPoll();
      if (state.ordersUnsub) {
        state.ordersUnsub();
        state.ordersUnsub = null;
      }
      state.ordersLoadedOnce = false;
      state.ordersLoading = false;
      state.knownOrderIds = new Set();
      state.orders = [];
      const cloudBadge = $('admin-cloud-badge');
      if (cloudBadge) cloudBadge.hidden = true;
      if (window.BellaCloud && window.BellaCloud.isReady) {
        window.BellaCloud.signOutAdmin().catch(function () {});
      }
      closeModal('admin-dashboard-modal');
      showToast('تم تسجيل الخروج من لوحة الأدمن');
    });

    const refreshOrdersBtn = $('admin-refresh-orders-btn');
    if (refreshOrdersBtn) {
      refreshOrdersBtn.addEventListener('click', function () {
        refreshCloudOrders(false);
      });
    }

    const xmasToggle = $('admin-christmas-toggle');
    if (xmasToggle) {
      xmasToggle.addEventListener('change', function () {
        applyChristmasMode(this.checked, true, true);
      });
    }

    const xmasBtn = $('admin-christmas-btn');
    if (xmasBtn) {
      xmasBtn.addEventListener('click', function () {
        applyChristmasMode(!state.settings.christmasMode, true, true);
      });
    }

    const hwToggle = $('admin-halloween-toggle');
    if (hwToggle) {
      hwToggle.addEventListener('change', function () {
        applyHalloweenMode(this.checked, true, true);
      });
    }

    const hwBtn = $('admin-halloween-btn');
    if (hwBtn) {
      hwBtn.addEventListener('click', function () {
        applyHalloweenMode(!state.settings.halloweenMode, true, true);
      });
    }

    // Admin Tabs
    document.querySelectorAll('[data-admin-tab]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        const target = tab.getAttribute('data-admin-tab');
        document.querySelectorAll('[data-admin-tab]').forEach(function (t) {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        $('admin-tab-orders').hidden = target !== 'orders';
        $('admin-tab-products').hidden = target !== 'products';
        const slidesTab = $('admin-tab-slides');
        if (slidesTab) slidesTab.hidden = target !== 'slides';
        if (target === 'slides') {
          populateSlideProductSelect();
          renderAdminSlidesList();
        }
      });
    });

    // Order Filters & Search
    document.querySelectorAll('[data-order-filter]').forEach(function (pill) {
      pill.addEventListener('click', function () {
        state.adminOrderFilter = pill.getAttribute('data-order-filter') || 'all';
        document.querySelectorAll('[data-order-filter]').forEach(function (p) {
          p.classList.toggle('is-active', p === pill);
        });
        renderAdminOrders();
      });
    });

    $('admin-order-search').addEventListener('input', function (e) {
      state.adminOrderSearch = e.target.value || '';
      renderAdminOrders();
    });

    // Pricing mode
    document.querySelectorAll('[data-pricing-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPricingMode(btn.getAttribute('data-pricing-mode'));
      });
    });

    // Image file upload with Canvas compression
    $('pf-image-file').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      compressImageFile(file, 800, 0.82)
        .then(function (dataUrl) {
          state.uploadedImageData = dataUrl;
          $('pf-image-preview').src = dataUrl;
          showToast('تم تجهيز الصورة بنجاح');
        })
        .catch(function (err) {
          showToast(err.message || 'تعذر قراءة الصورة', 'error');
        });
    });

    $('pf-image-url').addEventListener('input', function (e) {
      const val = e.target.value.trim();
      if (val) {
        state.uploadedImageData = '';
        $('pf-image-preview').src = sanitizeImageUrl(val);
      }
    });

    $('pf-category').addEventListener('change', function (e) {
      if (e.target.value === 'packages' && !state.editingProductId) {
        setPricingMode('package');
      }
    });

    $('cancel-edit-btn').addEventListener('click', resetProductForm);

    $('restore-defaults-btn').addEventListener('click', function () {
      if (!confirm('هل تريد استعادة الكتالوج الافتراضي لعطور بيلا؟')) return;
      state.products = Data.resetProducts();
      if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        window.BellaCloud.replaceAllProducts(state.products).catch(function () {
          showToast('تعذر تحديث الكتالوج في السحابة', 'error');
        });
      }
      renderAdminProductsList();
      renderAdminStats();
      renderProducts();
      showToast('تمت استعادة الكتالوج الافتراضي بنجاح');
    });

    // Product Add / Edit Submit
    $('admin-product-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const name = $('pf-name').value.trim();
      const subtitle = $('pf-subtitle').value.trim();
      const category = $('pf-category').value;
      const longevity = $('pf-longevity').value.trim() || '48 ساعة';
      const badge = $('pf-badge').value.trim();
      const description = $('pf-description').value.trim();
      const notesRaw = $('pf-notes').value.trim();
      const customTraitsRaw = $('pf-traits-custom').value.trim();

      if (!name || !description) {
        showToast('يرجى إدخال اسم العطر والوصف التفصيلي', 'error');
        return;
      }

      const image = state.uploadedImageData || sanitizeImageUrl($('pf-image-url').value || 'assets/images/perfume-dior-homme.jpg');
      const notes = notesRaw ? notesRaw.split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
      const customTraits = customTraitsRaw ? customTraitsRaw.split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
      const traits = Array.from(state.selectedTraits).concat(customTraits);

      let sizes = [];
      let isPackage = false;
      let originalPrice = 0;

      if (state.pricingMode === 'package') {
        isPackage = true;
        const pkgLabel = $('pf-pkg-label').value.trim() || 'بكج كامل فاخر';
        const pkgPrice = Number($('pf-pkg-price').value) || 30000;
        originalPrice = Number($('pf-pkg-old-price').value) || 0;
        sizes = [{ id: 'pkg-' + Date.now(), label: pkgLabel, price: pkgPrice }];
      } else {
        sizes = [
          { id: '33ml', label: '33 مل', price: Number($('pf-price-33').value) || 15000 },
          { id: '60ml', label: '60 مل', price: Number($('pf-price-60').value) || 25000 },
          { id: '100ml', label: '100 مل', price: Number($('pf-price-100').value) || 40000 }
        ];
      }

      const productPayload = {
        id: state.editingProductId || ('p-' + Date.now()),
        name: name,
        subtitle: subtitle,
        category: category,
        isPackage: isPackage,
        image: image,
        longevity: longevity,
        badge: badge,
        originalPrice: originalPrice || undefined,
        traits: traits.length ? traits : ['فواح وقوي'],
        description: description,
        notes: notes,
        sizes: sizes
      };

      if (state.editingProductId) {
        const idx = state.products.findIndex(function (p) { return p.id === state.editingProductId; });
        if (idx !== -1) state.products[idx] = productPayload;
        showToast('تم تحديث "' + name + '" في المتجر بنجاح');
      } else {
        state.products.unshift(productPayload);
        showToast('تمت إضافة "' + name + '" وإظهاره فوراً في المتجر!');
      }

      const saved = Data.saveProducts(state.products);
      if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        const sortIdx = state.products.findIndex(function (p) { return p.id === productPayload.id; });
        window.BellaCloud.saveProduct(productPayload, sortIdx >= 0 ? sortIdx : 0).catch(function () {
          showToast('تعذر حفظ العطر سحابياً', 'error');
        });
      }
      if (!saved) {
        showToast('تحذير: المساحة التخزينية ممتلئة، استخدم صورة أصغر أو رابطاً مباشراً', 'error');
      }

      renderAdminProductsList();
      renderAdminStats();
      renderProducts();
      resetProductForm();
    });

    renderTraitPresets();
    initAdminSlidesEvents();
  }

  /* Slides Admin Manager */
  function populateSlideProductSelect() {
    const sel = $('sf-product-select');
    if (!sel) return;
    sel.innerHTML = state.products.map(function (p) {
      return '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</option>';
    }).join('');
  }

  function updateSlideActionFields() {
    const type = $('sf-action-type').value;
    $('sf-offer-price-group').hidden = type !== 'directOffer';
    $('sf-product-select-group').hidden = type !== 'product';
  }

  function resetSlideForm() {
    state.editingSlideId = null;
    state.uploadedSlideImage = '';
    const form = $('admin-slide-form');
    if (form) form.reset();
    $('sf-id').value = '';
    $('sf-cta-label').value = 'تسوق الآن';
    $('sf-action-type').value = 'filter';
    $('sf-xmas-only').checked = false;
    $('sf-image-preview').src = 'assets/images/offer-december.jpg';
    $('slide-form-title').textContent = 'إضافة سلايد جديد للواجهة';
    $('sf-submit-btn').textContent = 'إضافة السلايد إلى الواجهة';
    $('cancel-slide-edit-btn').hidden = true;
    updateSlideActionFields();
  }

  function fillSlideFormForEdit(slide) {
    state.editingSlideId = slide.id;
    state.uploadedSlideImage = '';
    $('sf-id').value = slide.id;
    $('sf-title').value = slide.title || '';
    $('sf-title-gold').value = slide.titleGold || '';
    $('sf-badge').value = slide.badge || '';
    $('sf-description').value = slide.description || '';
    $('sf-image-url').value = slide.image || '';
    $('sf-image-preview').src = sanitizeImageUrl(slide.image);
    $('sf-price-now').value = slide.priceNow || '';
    $('sf-price-old').value = slide.priceOld || '';
    $('sf-price-save').value = slide.priceSave || '';
    $('sf-cta-label').value = slide.ctaLabel || 'تسوق الآن';

    let uiType = slide.actionType || 'filter';
    if (uiType === 'filter' && slide.actionTarget === 'packages') uiType = 'packages';
    $('sf-action-type').value = uiType;
    $('sf-offer-title').value = slide.offerTitle || '';
    $('sf-offer-price').value = slide.offerPrice ? String(slide.offerPrice) : '';
    populateSlideProductSelect();
    if (slide.actionType === 'product' && slide.actionTarget) {
      $('sf-product-select').value = slide.actionTarget;
    }
    $('sf-xmas-only').checked = Boolean(slide.christmasOnly);
    updateSlideActionFields();

    $('slide-form-title').textContent = 'تعديل سلايد: ' + slide.title;
    $('sf-submit-btn').textContent = 'حفظ تعديلات السلايد';
    $('cancel-slide-edit-btn').hidden = false;
    $('admin-slide-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderAdminSlidesList() {
    const list = $('admin-slides-list');
    const countEl = $('admin-slides-count');
    if (countEl) countEl.textContent = String(state.slides.length);
    if (!list) return;

    if (state.slides.length === 0) {
      list.innerHTML = '<div class="empty-state"><p>لا توجد سلايدات حالياً. أضف سلايداً جديداً من النموذج.</p></div>';
      return;
    }

    list.innerHTML = state.slides.map(function (s) {
      const visPill = s.christmasOnly
        ? '<span class="xmas-only-pill">❄ الكريسماس فقط</span>'
        : '<span class="apr-meta">دائم طوال الوقت</span>';
      return (
        '<div class="admin-product-row" data-sid="' + escapeHtml(s.id) + '">' +
          '<img src="' + escapeHtml(sanitizeImageUrl(s.image)) + '" alt="' + escapeHtml(s.title) + '" />' +
          '<div>' +
            '<div class="apr-name">' + escapeHtml(s.title) + '</div>' +
            (s.titleGold ? '<div class="apr-meta">' + escapeHtml(s.titleGold) + '</div>' : '') +
            visPill +
          '</div>' +
          '<div class="apr-actions">' +
            '<button type="button" class="act-btn act-accept" data-slide-act="edit">تعديل</button>' +
            '<button type="button" class="act-btn act-reject" data-slide-act="delete">حذف</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    list.querySelectorAll('.admin-product-row').forEach(function (row) {
      const sid = row.getAttribute('data-sid');
      row.querySelector('[data-slide-act="edit"]').addEventListener('click', function () {
        const target = state.slides.find(function (s) { return s.id === sid; });
        if (target) fillSlideFormForEdit(target);
      });
      row.querySelector('[data-slide-act="delete"]').addEventListener('click', function () {
        if (!confirm('هل تريد حذف هذا السلايد من الواجهة الرئيسية؟')) return;
        state.slides = state.slides.filter(function (s) { return s.id !== sid; });
        Data.saveSlides(state.slides);
        if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
          window.BellaCloud.deleteSlide(sid).catch(function () {
            showToast('تعذر حذف السلايد من السحابة', 'error');
          });
        }
        state.heroIndex = 0;
        renderAdminSlidesList();
        renderHeroSlider();
        showToast('تم حذف السلايد بنجاح');
      });
    });
  }

  function initAdminSlidesEvents() {
    const form = $('admin-slide-form');
    if (!form) return;

    $('sf-action-type').addEventListener('change', updateSlideActionFields);
    $('cancel-slide-edit-btn').addEventListener('click', resetSlideForm);

    $('sf-image-file').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      compressImageFile(file, 1100, 0.84)
        .then(function (dataUrl) {
          state.uploadedSlideImage = dataUrl;
          $('sf-image-preview').src = dataUrl;
          showToast('تم تجهيز صورة السلايد بنجاح');
        })
        .catch(function (err) {
          showToast(err.message || 'تعذر قراءة الصورة', 'error');
        });
    });

    $('sf-image-url').addEventListener('input', function (e) {
      const val = e.target.value.trim();
      if (val) {
        state.uploadedSlideImage = '';
        $('sf-image-preview').src = sanitizeImageUrl(val);
      }
    });

    $('restore-slides-btn').addEventListener('click', function () {
      if (!confirm('هل تريد استعادة السلايدات الافتراضية؟')) return;
      state.slides = Data.resetSlides();
      if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        window.BellaCloud.replaceAllSlides(state.slides).catch(function () {
          showToast('تعذر تحديث السلايدات في السحابة', 'error');
        });
      }
      state.heroIndex = 0;
      renderAdminSlidesList();
      renderHeroSlider();
      showToast('تمت استعادة السلايدات الافتراضية');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const title = $('sf-title').value.trim();
      if (!title) {
        showToast('يرجى إدخال عنوان السلايد', 'error');
        return;
      }

      const rawType = $('sf-action-type').value;
      let actionType = 'filter';
      let actionTarget = 'all';
      let offerTitle = '';
      let offerPrice = 0;

      if (rawType === 'packages') { actionType = 'filter'; actionTarget = 'packages'; }
      else if (rawType === 'directOffer') {
        actionType = 'directOffer';
        actionTarget = '';
        offerTitle = $('sf-offer-title').value.trim() || title;
        offerPrice = Number($('sf-offer-price').value) || 0;
      } else if (rawType === 'product') {
        actionType = 'product';
        actionTarget = $('sf-product-select').value;
      }

      const xmasOnly = $('sf-xmas-only').checked;
      const existing = state.editingSlideId ? state.slides.find(function (s) { return s.id === state.editingSlideId; }) : null;
      const image = state.uploadedSlideImage || sanitizeImageUrl($('sf-image-url').value || (existing && existing.image) || 'assets/images/offer-december.jpg');

      const slidePayload = {
        id: state.editingSlideId || ('slide-' + Date.now()),
        layout: existing ? (existing.layout || 'split') : 'split',
        theme: xmasOnly ? 'xmas' : (existing ? (existing.theme || 'vip') : 'vip'),
        christmasOnly: xmasOnly,
        isPhotoFrame: existing ? Boolean(existing.isPhotoFrame) : true,
        badge: $('sf-badge').value.trim(),
        title: title,
        titleGold: $('sf-title-gold').value.trim(),
        description: $('sf-description').value.trim(),
        metaLine: existing ? (existing.metaLine || '') : '',
        priceNow: $('sf-price-now').value.trim(),
        priceOld: $('sf-price-old').value.trim(),
        priceSave: $('sf-price-save').value.trim(),
        image: image,
        ctaLabel: $('sf-cta-label').value.trim() || 'تسوق الآن',
        actionType: actionType,
        actionTarget: actionTarget,
        offerTitle: offerTitle,
        offerPrice: offerPrice,
        secondaryLabel: existing ? (existing.secondaryLabel || '') : '',
        secondaryTarget: existing ? (existing.secondaryTarget || '') : '',
        secondaryUrl: existing ? (existing.secondaryUrl || '') : ''
      };

      if (state.editingSlideId) {
        const idx = state.slides.findIndex(function (s) { return s.id === state.editingSlideId; });
        if (idx !== -1) state.slides[idx] = slidePayload;
        showToast('تم حفظ تعديلات السلايد بنجاح');
      } else {
        state.slides.push(slidePayload);
        showToast('تمت إضافة السلايد "' + title + '" إلى الواجهة!');
      }

      const saved = Data.saveSlides(state.slides);
      if (window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        const sortIdx = state.slides.findIndex(function (s) { return s.id === slidePayload.id; });
        window.BellaCloud.saveSlide(slidePayload, sortIdx >= 0 ? sortIdx : state.slides.length).catch(function () {
          showToast('تعذر حفظ السلايد سحابياً', 'error');
        });
      }
      if (!saved) {
        showToast('تحذير: المساحة التخزينية ممتلئة، استخدم صورة أصغر أو رابطاً مباشراً', 'error');
      }

      renderAdminSlidesList();
      renderHeroSlider();
      resetSlideForm();
    });

    updateSlideActionFields();
  }

  /* ------------------------------------------------------------------------
     12. Search & Cross-Tab Sync
     ------------------------------------------------------------------------ */
  function initSearchAndSync() {
    const searchInput = $('product-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.searchQuery = e.target.value || '';
        renderProducts();
      });
    }

    const resetBtn = $('reset-filters-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.activeCategory = 'all';
        state.searchQuery = '';
        if (searchInput) searchInput.value = '';
        renderFilters();
        renderProducts();
      });
    }

    window.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEYS.PRODUCTS) {
        state.products = Data.loadProducts();
        renderProducts();
        if (!$('admin-dashboard-modal').hidden) {
          renderAdminProductsList();
          renderAdminStats();
        }
      } else if (e.key === STORAGE_KEYS.ORDERS) {
        if (!IS_WEB) {
          state.orders = Data.loadOrders();
          if (!$('admin-dashboard-modal').hidden) {
            renderAdminOrders();
            renderAdminStats();
          }
        }
      } else if (e.key === STORAGE_KEYS.CART) {
        state.cart = Data.loadCart();
        updateCartBadge();
        renderCart();
      } else if (e.key === STORAGE_KEYS.SETTINGS) {
        state.settings = Data.loadSettings();
        applyChristmasMode(state.settings.christmasMode, false, false);
        applyHalloweenMode(state.settings.halloweenMode, false, false);
      } else if (e.key === STORAGE_KEYS.SLIDES) {
        state.slides = Data.loadSlides();
        renderHeroSlider();
        if (!$('admin-dashboard-modal').hidden) {
          renderAdminSlidesList();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     12b. Live Cloud Sync Connection (Firebase Firestore & Auth)
     ------------------------------------------------------------------------ */
  function waitForCloudReady(timeoutMs) {
    if (window.BellaCloud && window.BellaCloud.isReady) {
      return Promise.resolve(window.BellaCloud);
    }
    return new Promise(function (resolve, reject) {
      const ms = timeoutMs || 10000;
      let done = false;
      const timer = setTimeout(function () {
        if (done) return;
        done = true;
        window.removeEventListener('bella-cloud-ready', onReady);
        reject(new Error('CLOUD_TIMEOUT'));
      }, ms);
      function onReady() {
        if (done) return;
        if (window.BellaCloud && window.BellaCloud.isReady) {
          done = true;
          clearTimeout(timer);
          window.removeEventListener('bella-cloud-ready', onReady);
          resolve(window.BellaCloud);
        }
      }
      window.addEventListener('bella-cloud-ready', onReady);
    });
  }

  function applyIncomingOrders(orders) {
    if (state.ordersLoadedOnce) {
      orders.forEach(function (o) {
        if (o && o.id && !state.knownOrderIds.has(o.id) && o.status === 'pending') {
          showToast('وصل طلب جديد من السحابة! #' + o.id);
        }
      });
    }
    state.ordersLoadedOnce = true;
    state.ordersLoading = false;
    state.knownOrderIds = new Set(orders.map(function (o) { return o.id; }));
    state.orders = orders;
    Data.saveOrders(orders);

    const cloudBadge = $('admin-cloud-badge');
    if (cloudBadge && window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      cloudBadge.textContent = '● متصل بالسحابة • ' + hh + ':' + mm;
      cloudBadge.hidden = false;
    }

    renderAdminStats();
    renderAdminOrders();
  }

  function refreshCloudOrders(silent) {
    if (!window.BellaCloud || !window.BellaCloud.isAdminSignedIn()) return;
    if (!state.ordersLoadedOnce) {
      state.ordersLoading = true;
      renderAdminOrders();
    }
    const btn = $('admin-refresh-orders-btn');
    if (btn && !silent) {
      btn.disabled = true;
      btn.textContent = 'جاري التحديث...';
    }
    window.BellaCloud.fetchOrdersOnce()
      .then(function (orders) {
        applyIncomingOrders(orders);
        if (!silent) {
          showToast('تم تحديث الطلبات من السحابة (' + orders.length + ')');
        }
      })
      .catch(function () {
        state.ordersLoading = false;
        renderAdminOrders();
        if (!silent) {
          showToast('تعذر تحديث الطلبات من السحابة، تحقق من الإنترنت', 'error');
        }
      })
      .finally(function () {
        if (btn && !silent) {
          btn.disabled = false;
          btn.textContent = 'تحديث الطلبات ↻';
        }
      });
  }

  function startAdminOrdersPoll() {
    stopAdminOrdersPoll();
    state.ordersPollTimer = setInterval(function () {
      const dash = $('admin-dashboard-modal');
      if (dash && !dash.hidden && window.BellaCloud && window.BellaCloud.isAdminSignedIn()) {
        refreshCloudOrders(true);
      }
    }, 12000);
  }

  function stopAdminOrdersPoll() {
    if (state.ordersPollTimer) {
      clearInterval(state.ordersPollTimer);
      state.ordersPollTimer = null;
    }
  }

  function connectCloudSync() {
    if (state.cloudConnected || !window.BellaCloud || !window.BellaCloud.isReady) return;
    state.cloudConnected = true;
    const Cloud = window.BellaCloud;

    // Public real-time catalog & settings
    Cloud.subscribeProducts(function (items, meta) {
      if (!meta.empty && items.length > 0) {
        state.products = items;
        Data.saveProducts(items);
        renderProducts();
        if (!$('admin-dashboard-modal').hidden) {
          renderAdminProductsList();
          renderAdminStats();
        }
        if ($('offer-picker-modal') && !$('offer-picker-modal').hidden) {
          renderOfferGrid();
        }
      }
    });

    Cloud.subscribeSlides(function (items, meta) {
      if (!meta.empty && items.length > 0) {
        state.slides = items;
        Data.saveSlides(items);
        renderHeroSlider();
        if (!$('admin-dashboard-modal').hidden) {
          renderAdminSlidesList();
        }
      }
    });

    Cloud.subscribeSettings(function (data, meta) {
      if (meta.exists && data) {
        const hw = typeof data.halloweenMode === 'boolean' ? data.halloweenMode : false;
        let xmas = typeof data.christmasMode === 'boolean' ? data.christmasMode : false;
        if (hw && xmas) xmas = false;
        window.__BELLA_THEME_PENDING__ = false;
        document.body.classList.remove('theme-pending');
        state.settings.christmasMode = xmas;
        state.settings.halloweenMode = hw;
        Data.saveSettings(state.settings);
        applyChristmasMode(xmas, false, false);
        applyHalloweenMode(hw, false, false);
      }
    });

    // Admin authentication & private live orders stream
    Cloud.onAuthChange(function (user) {
      const cloudBadge = $('admin-cloud-badge');
      if (user) {
        Data.setAdminAuthenticated(true);
        if (cloudBadge) cloudBadge.hidden = false;

        if (!state.seededCloud) {
          state.seededCloud = true;
          Cloud.seedIfEmpty(Data.DEFAULT_PRODUCTS, Data.DEFAULT_SLIDES, Data.DEFAULT_SETTINGS).catch(function () {});
        }

        if (state.ordersUnsub) {
          state.ordersUnsub();
          state.ordersUnsub = null;
        }
        state.ordersLoadedOnce = false;
        state.ordersLoading = true;
        state.knownOrderIds = new Set();

        // Direct HTTPS REST fetch immediately guarantees orders appear even if streaming lags
        refreshCloudOrders(true);

        // Live streaming listener stays active for instant sub-second updates
        state.ordersUnsub = Cloud.subscribeOrders(function (orders) {
          applyIncomingOrders(orders);
        }, function () {
          // Silent fallback handled by REST polling
        });
      } else {
        Data.setAdminAuthenticated(false);
        stopAdminOrdersPoll();
        if (cloudBadge) cloudBadge.hidden = true;
        if (state.ordersUnsub) {
          state.ordersUnsub();
          state.ordersUnsub = null;
        }
        state.ordersLoadedOnce = false;
        state.ordersLoading = false;
        state.knownOrderIds = new Set();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', function () {
    if (window.__BELLA_LIVE_SETTINGS__) {
      state.settings.christmasMode = Boolean(window.__BELLA_LIVE_SETTINGS__.christmasMode);
      state.settings.halloweenMode = Boolean(window.__BELLA_LIVE_SETTINGS__.halloweenMode);
    }
    if (!window.__BELLA_THEME_PENDING__) {
      applyChristmasMode(state.settings.christmasMode, false, false);
      applyHalloweenMode(state.settings.halloweenMode, false, false);
    }
    window.addEventListener('bella-fast-settings', function (ev) {
      const s = ev && ev.detail;
      if (!s) return;
      state.settings.christmasMode = Boolean(s.christmasMode);
      state.settings.halloweenMode = Boolean(s.halloweenMode);
      applyChristmasMode(state.settings.christmasMode, false, false);
      applyHalloweenMode(state.settings.halloweenMode, false, false);
    });
    initIntro3D();
    initClickFx();
    initNavbar();
    updateCartBadge();
    initModalClosers();
    initTurntableAndDetailEvents();
    initCartEvents();
    initOfferPickerEvents();
    initOrderForm();
    initAdminEvents();
    initSearchAndSync();
    window.addEventListener('bella-cloud-ready', connectCloudSync);
  });
})();
