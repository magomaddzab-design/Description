/**
 * Talos Engine Core (talos.js)
 * Чистое полноэкранное 3D-ядро для ИИ-вайбкодинга (Open Source).
 * Работает поверх Three.js r128. Автоматически создаёт canvas, HUD,
 * мобильный джойстик, экран финала и компактную шестерёнку графики.
 */
(function () {
  if (typeof THREE === 'undefined') {
    console.error('[Talos] Ошибка: библиотека Three.js не подключена перед talos.js');
    return;
  }

  // === 1. АВТОМАТИЧЕСКИЕ СТИЛИ И МИНИМАЛЬНЫЙ UI ===
  const style = document.createElement('style');
  style.textContent = `
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      overflow: hidden; background: #090b14; color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
      touch-action: none;
    }
    #talosCanvas { position: fixed; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
    .talos-glass {
      background: rgba(13, 17, 30, 0.78);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(148, 163, 184, 0.22);
    }
    #talosHud {
      position: fixed; top: 12px; left: 12px; z-index: 20;
      padding: 6px 12px; border-radius: 12px;
      font: 800 12px/1.2 'JetBrains Mono', monospace;
      color: #a5f3fc; pointer-events: none; display: none;
      box-shadow: 0 6px 20px rgba(0,0,0,0.35);
    }
    #talosGfxBtn {
      position: fixed; top: 12px; right: 12px; z-index: 30;
      width: 36px; height: 36px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      color: #e2e8f0; cursor: pointer; font-size: 16px;
      box-shadow: 0 6px 20px rgba(0,0,0,0.35);
    }
    #talosGfxPanel {
      position: fixed; top: 56px; right: 12px; z-index: 30;
      width: 220px; padding: 12px; border-radius: 14px;
      display: none; flex-direction: column; gap: 10px;
      font-size: 11px; color: #e2e8f0;
      box-shadow: 0 12px 32px rgba(0,0,0,0.5);
    }
    #talosGfxPanel.open { display: flex; }
    .talos-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .talos-presets { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .talos-preset-btn {
      padding: 5px 4px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.14);
      background: rgba(30,41,59,0.85); color: #e2e8f0; font-size: 10px; font-weight: 700; cursor: pointer;
    }
    .talos-preset-btn.active { background: rgba(56,189,248,0.28); border-color: #38bdf8; color: #e0f2fe; }
    #talosQaBadge {
      position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%); z-index: 25;
      padding: 5px 12px; border-radius: 999px; font-size: 10px; font-weight: 700;
      background: rgba(127, 29, 29, 0.9); border: 1px solid rgba(248, 113, 113, 0.5);
      color: #fee2e2; display: none; max-width: 90%; text-align: center;
      pointer-events: none;
    }
    #talosMobileUI { position: fixed; inset: 0; pointer-events: none; z-index: 20; display: none; }
    #talosMobileUI.active { display: block; }
    #talosJoyBase {
      position: fixed; left: 16px; bottom: 16px; width: 96px; height: 96px;
      border-radius: 50%; background: rgba(15,23,42,0.52);
      border: 1.5px solid rgba(255,255,255,0.28);
      display: flex; align-items: center; justify-content: center;
      pointer-events: auto; touch-action: none;
    }
    #talosJoyKnob {
      width: 40px; height: 40px; border-radius: 50%;
      background: rgba(56,232,255,0.85);
      box-shadow: 0 4px 16px rgba(56,232,255,0.4);
      pointer-events: none;
    }
    #talosActionBtns {
      position: fixed; right: 16px; bottom: 16px;
      display: flex; flex-direction: column; gap: 8px; align-items: flex-end;
      pointer-events: auto;
    }
    .talos-action-btn {
      padding: 10px 16px; border-radius: 14px;
      background: rgba(79,70,229,0.88); border: 1.5px solid rgba(103,232,249,0.65);
      color: #fff; font-weight: 800; font-size: 12px; cursor: pointer;
      box-shadow: 0 6px 18px rgba(0,0,0,0.4); touch-action: none;
    }
    .talos-action-btn:active { transform: scale(0.94); }
    #talosEndScreen {
      position: fixed; inset: 0; z-index: 40;
      background: rgba(9, 11, 20, 0.82); backdrop-filter: blur(6px);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    #talosEndScreen.active { display: flex; }
    .talos-end-card {
      width: 100%; max-width: 300px; padding: 22px; border-radius: 18px;
      text-align: center; box-shadow: 0 18px 40px rgba(0,0,0,0.55);
    }
    #talosRestartBtn {
      margin-top: 14px; width: 100%; padding: 10px; border-radius: 12px; border: none;
      background: linear-gradient(90deg, #34d399, #22d3ee);
      color: #0f172a; font-weight: 900; font-size: 13px; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  // Создаём минимальный DOM-слой при готовности body
  function createEl(tag, id, className, html) {
    const el = document.createElement(tag);
    if (id) el.id = id;
    if (className) el.className = className;
    if (html !== undefined) el.innerHTML = html;
    return el;
  }

  const canvas = createEl('canvas', 'talosCanvas');
  const hudEl = createEl('div', 'talosHud', 'talos-glass');
  const gfxBtn = createEl('button', 'talosGfxBtn', 'talos-glass', '⚙');
  gfxBtn.type = 'button';
  gfxBtn.title = 'Настройки графики';

  const gfxPanel = createEl('div', 'talosGfxPanel', 'talos-glass', `
    <div style="font-weight:800;font-size:11px;color:#7dd3fc;">Графика</div>
    <div class="talos-presets">
      <button type="button" data-q="low" class="talos-preset-btn">Низкое</button>
      <button type="button" data-q="medium" class="talos-preset-btn active">Среднее</button>
      <button type="button" data-q="high" class="talos-preset-btn">Высокое</button>
    </div>
    <div>
      <div class="talos-row"><span>Масштаб</span><strong id="tValScale">100%</strong></div>
      <input id="tOptScale" type="range" min="50" max="150" step="10" value="100" style="width:100%;" />
    </div>
    <div>
      <div class="talos-row"><span>Дальность</span><strong id="tValDist">140м</strong></div>
      <input id="tOptDist" type="range" min="40" max="260" step="10" value="140" style="width:100%;" />
    </div>
    <div>
      <div class="talos-row"><span>Туман</span><strong id="tValFog">0.008</strong></div>
      <input id="tOptFog" type="range" min="0" max="0.03" step="0.002" value="0.008" style="width:100%;" />
    </div>
    <label class="talos-row" style="cursor:pointer;"><span>Frustum Culling</span><input id="tOptFrustum" type="checkbox" checked /></label>
    <label class="talos-row" style="cursor:pointer;"><span>Тени</span><input id="tOptShadows" type="checkbox" /></label>
    <label class="talos-row" style="cursor:pointer;"><span>Свечение (FX)</span><input id="tOptFx" type="checkbox" checked /></label>
    <div id="tFpsLine" style="font-size:10px;color:#94a3b8;text-align:right;font-family:monospace;">FPS: 60</div>
  `);

  const qaBadgeEl = createEl('div', 'talosQaBadge');
  const mobileUI = createEl('div', 'talosMobileUI');
  const joyBase = createEl('div', 'talosJoyBase');
  const joyKnob = createEl('div', 'talosJoyKnob');
  joyBase.appendChild(joyKnob);
  const actionBtns = createEl('div', 'talosActionBtns');
  mobileUI.appendChild(joyBase);
  mobileUI.appendChild(actionBtns);

  const endScreen = createEl('div', 'talosEndScreen', '', `
    <div class="talos-end-card talos-glass">
      <div id="talosEndTitle" style="font-weight:900;font-size:18px;margin-bottom:6px;">ИГРА ОКОНЧЕНА</div>
      <div id="talosEndText" style="font-size:12px;color:#cbd5e1;"></div>
      <button id="talosRestartBtn" type="button">Заново</button>
    </div>
  `);

  document.body.appendChild(canvas);
  document.body.appendChild(hudEl);
  document.body.appendChild(gfxBtn);
  document.body.appendChild(gfxPanel);
  document.body.appendChild(qaBadgeEl);
  document.body.appendChild(mobileUI);
  document.body.appendChild(endScreen);

  // === 2. ЯДРО THREE.JS, ОСВЕЩЕНИЕ И НАСТРОЙКИ ГРАФИКИ ===
  const gfx = {
    scale: 1.0,
    viewDist: 140,
    fogDensity: 0.008,
    frustumCulling: true,
    shadows: false, // оптимизировано под мобильные GPU (Adreno 618 и аналоги)
    fx: true
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f1429);
  scene.fog = new THREE.FogExp2(0x0f1429, gfx.fogDensity);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / Math.max(1, window.innerHeight), 0.2, gfx.viewDist);
  let camYaw = 0.65, camPitch = 0.36, camDist = 24;
  const camTarget = new THREE.Vector3(0, 2, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = gfx.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const userGroup = new THREE.Group();
  scene.add(userGroup);

  const hemiLight = new THREE.HemisphereLight(0xffeaa7, 0x1e1b4b, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1c9, 1.35);
  sunLight.position.set(35, 60, 25);
  sunLight.castShadow = gfx.shadows;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.left = -45;
  sunLight.shadow.camera.right = 45;
  sunLight.shadow.camera.top = 45;
  sunLight.shadow.camera.bottom = -45;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
  rimLight.position.set(-30, 20, -35);
  scene.add(rimLight);

  // Процедурная карта окружения (IBL) для отражений без внешних HDR
  function buildEnvMap() {
    try {
      if (!THREE.PMREMGenerator) return;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x161b33);
      envScene.add(new THREE.Mesh(
        new THREE.SphereGeometry(20, 14, 10),
        new THREE.MeshBasicMaterial({ color: 0x3b4d8a, side: THREE.BackSide })
      ));
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(12, 1, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      s1.position.set(0, 10, 0);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(10, 2, 1), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
      s2.position.set(0, 3, -12);
      const s3 = new THREE.Mesh(new THREE.BoxGeometry(10, 2, 1), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      s3.position.set(0, 3, 12);
      envScene.add(s1, s2, s3);
      scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      pmrem.dispose();
    } catch (e) {}
  }
  buildEnvMap();

  // === 3. ПРОЦЕДУРНЫЕ ТЕКСТУРЫ И УМНЫЕ PBR-МАТЕРИАЛЫ ===
  const textureCache = {};
  function getProceduralTexture(type, baseColorHex) {
    const key = `${type}_${baseColorHex}`;
    if (textureCache[key]) return textureCache[key];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const css = '#' + new THREE.Color(baseColorHex || 0x38bdf8).getHexString();

    if (type === 'grid') {
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = css;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.78;
      for (let i = 0; i <= 256; i += 32) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
      }
    } else if (type === 'bricks') {
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      for (let y = 0; y < 256; y += 32) {
        const offset = (y / 32) % 2 === 0 ? 0 : 16;
        for (let x = 0; x < 256; x += 48) {
          ctx.fillRect((x + offset) % 256, y + 4, 38, 22);
          if (((x + y) % 96) === 0) {
            ctx.fillStyle = 'rgba(253,224,71,0.85)';
            ctx.fillRect((x + offset + 6) % 256, y + 8, 10, 14);
            ctx.fillRect((x + offset + 22) % 256, y + 8, 10, 14);
            ctx.fillStyle = 'rgba(15,23,42,0.55)';
          }
        }
      }
    } else {
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (type === 'grid' || type === 'noise') tex.repeat.set(6, 6);
    textureCache[key] = tex;
    return tex;
  }

  let safeWarnings = [];

  function safeNum(val, fallback, min, max, label) {
    const n = Number(val);
    if (!Number.isFinite(n)) {
      if (label) safeWarnings.push(`${label}: некорректное число (${val}), подставлено ${fallback}`);
      return fallback;
    }
    if (n < min) {
      if (label) safeWarnings.push(`${label}: ${n} увеличено до минимума ${min}`);
      return min;
    }
    if (n > max) {
      if (label) safeWarnings.push(`${label}: ${n} ограничено максимумом ${max}`);
      return max;
    }
    return n;
  }

  function safeColor(val, fallbackHex) {
    try {
      if (val === undefined || val === null || val === '') return fallbackHex;
      return new THREE.Color(val).getHex();
    } catch (e) {
      safeWarnings.push(`Некорректный цвет (${val}), использован резервный.`);
      return fallbackHex;
    }
  }

  function createMaterial(matInput, glowLegacy = false) {
    const d = {
      color: 0x38bdf8, roughness: 0.45, metalness: 0.15,
      emissive: 0x000000, emissiveIntensity: 0,
      transparent: false, opacity: 1, texture: null
    };
    if (typeof matInput === 'string' && ['neon', 'metal', 'chrome', 'glass', 'matte'].includes(matInput)) {
      if (matInput === 'neon') {
        d.color = 0x38e8ff; d.emissive = 0x38e8ff; d.emissiveIntensity = gfx.fx ? 1.35 : 0.25; d.roughness = 0.2; d.metalness = 0.3;
      } else if (matInput === 'metal') {
        d.color = 0x94a3b8; d.metalness = 0.88; d.roughness = 0.28;
      } else if (matInput === 'chrome') {
        d.color = 0xe2e8f0; d.metalness = 1.0; d.roughness = 0.08;
      } else if (matInput === 'glass') {
        d.color = 0xbae6fd; d.metalness = 0.1; d.roughness = 0.06; d.transparent = true; d.opacity = 0.42;
      } else if (matInput === 'matte') {
        d.color = 0x475569; d.roughness = 0.92; d.metalness = 0.02;
      }
    } else if (matInput && typeof matInput === 'object') {
      if (matInput.color !== undefined) d.color = safeColor(matInput.color, d.color);
      if (matInput.roughness !== undefined) d.roughness = safeNum(matInput.roughness, 0.45, 0, 1, 'mat.roughness');
      if (matInput.metalness !== undefined) d.metalness = safeNum(matInput.metalness, 0.15, 0, 1, 'mat.metalness');
      if (matInput.emissive !== undefined) {
        d.emissive = safeColor(matInput.emissive, 0x000000);
        d.emissiveIntensity = gfx.fx ? 1.15 : 0.2;
      }
      if (matInput.opacity !== undefined) {
        d.opacity = safeNum(matInput.opacity, 1, 0.05, 1, 'mat.opacity');
        d.transparent = d.opacity < 1;
      }
      if (matInput.texture) d.texture = matInput.texture;
    } else {
      d.color = safeColor(matInput, 0x38bdf8);
      if (glowLegacy && gfx.fx) {
        d.emissive = d.color;
        d.emissiveIntensity = 0.65;
      }
    }
    const params = {
      color: d.color, roughness: d.roughness, metalness: d.metalness,
      emissive: d.emissive, emissiveIntensity: d.emissiveIntensity,
      transparent: d.transparent, opacity: d.opacity
    };
    if (d.texture) params.map = getProceduralTexture(d.texture, d.color);
    return new THREE.MeshStandardMaterial(params);
  }

  // === 4. СОСТОЯНИЕ ИГРЫ И ПРОСТРАНСТВЕННЫЕ СИСТЕМЫ ===
  let updateCallbacks = [];
  let dynamicMeshes = [];
  let physicsObjects = [];
  let collisionPairs = [];
  let pointLights = [];
  let tapCallbacks = [];
  let playerState = null;
  let gameEnded = false;
  let frameCounter = 0;

  const frustum = new THREE.Frustum();
  const projScreenMatrix = new THREE.Matrix4();
  const joyInput = { x: 0, y: 0, active: false, id: null };
  const keys = {};

  function applyGraphicsSettings() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.far = gfx.viewDist;
    camera.updateProjectionMatrix();

    // Оптимизация DPR ≤ 1.5 для стабильных 60 FPS на смартфонах
    const baseDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(baseDpr * gfx.scale);
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = gfx.shadows;
    sunLight.castShadow = gfx.shadows;

    // Принудительный Distance Fog при низкой дальности прорисовки (≤ 90м)
    const forcedFog = gfx.viewDist <= 90;
    const effectiveFog = forcedFog ? Math.max(gfx.fogDensity, 0.016) : gfx.fogDensity;
    scene.fog = new THREE.FogExp2(scene.background.getHex(), effectiveFog);
  }

  // === 5. ПУБЛИЧНЫЙ API WINDOW.TALOS ===
  window.Talos = {
    clear() {
      while (userGroup.children.length > 0) {
        const obj = userGroup.children.pop();
        obj.traverse?.(child => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
          }
        });
      }
      pointLights.forEach(l => scene.remove(l));
      pointLights = [];
      updateCallbacks = [];
      dynamicMeshes = [];
      physicsObjects = [];
      collisionPairs = [];
      tapCallbacks = [];
      safeWarnings = [];
      frameCounter = 0;
      gameEnded = false;
      playerState = null;
      hudEl.style.display = 'none';
      hudEl.textContent = '';
      actionBtns.innerHTML = '';
      mobileUI.classList.remove('active');
      endScreen.classList.remove('active');
      qaBadgeEl.style.display = 'none';
    },

    sky(colorHex) {
      const col = new THREE.Color(safeColor(colorHex, 0x0f1429));
      scene.background = col;
      if (scene.fog) scene.fog.color.copy(col);
    },

    fog(density, colorHex) {
      gfx.fogDensity = safeNum(density, 0.008, 0, 0.03, 'fog.density');
      const optFog = document.getElementById('tOptFog');
      const valFog = document.getElementById('tValFog');
      if (optFog) optFog.value = gfx.fogDensity;
      if (valFog) valFog.textContent = gfx.fogDensity.toFixed(3);
      if (colorHex !== undefined) scene.fog.color.setHex(safeColor(colorHex, scene.background.getHex()));
      applyGraphicsSettings();
    },

    ground(matInput = { color: 0x262938, texture: 'noise', roughness: 0.9 }, size = 180) {
      const s = safeNum(size, 180, 10, 400, 'ground.size');
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), createMaterial(matInput));
      m.rotation.x = -Math.PI / 2;
      m.receiveShadow = true;
      m.name = 'Ground';
      userGroup.add(m);
      return m;
    },

    box(x = 0, y = 0, z = 0, w = 2, h = 2, d = 2, matInput = 0x38bdf8, glow = false) {
      const px = safeNum(x, 0, -250, 250, 'box.x');
      const py = safeNum(y, 0, -50, 200, 'box.y');
      const pz = safeNum(z, 0, -250, 250, 'box.z');
      const bw = safeNum(w, 2, 0.1, 80, 'box.w');
      const bh = safeNum(h, 2, 0.1, 120, 'box.h');
      const bd = safeNum(d, 2, 0.1, 80, 'box.d');

      const geo = new THREE.BoxGeometry(bw, bh, bd);
      geo.translate(0, bh / 2, 0); // Pivot Bottom
      const m = new THREE.Mesh(geo, createMaterial(matInput, glow));
      m.position.set(px, py, pz);
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = 'Box';
      userGroup.add(m);
      dynamicMeshes.push(m);
      return m;
    },

    sphere(x = 0, y = 0, z = 0, r = 1, matInput = 0xfacc15, glow = false) {
      const px = safeNum(x, 0, -250, 250, 'sphere.x');
      const py = safeNum(y, 0, -50, 200, 'sphere.y');
      const pz = safeNum(z, 0, -250, 250, 'sphere.z');
      const rad = safeNum(r, 1, 0.1, 40, 'sphere.r');

      const geo = new THREE.SphereGeometry(rad, 20, 16);
      geo.translate(0, rad, 0); // Pivot Bottom
      const m = new THREE.Mesh(geo, createMaterial(matInput, glow));
      m.position.set(px, py, pz);
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = 'Sphere';
      userGroup.add(m);
      dynamicMeshes.push(m);
      return m;
    },

    light(x = 0, y = 5, z = 0, colorHex = 0x38e8ff, intensity = 2.0) {
      if (pointLights.length >= 6) {
        safeWarnings.push('Лимит точечных огней (6) достигнут для защиты FPS.');
        return null;
      }
      const l = new THREE.PointLight(
        safeColor(colorHex, 0x38e8ff),
        safeNum(intensity, 2, 0.1, 8, 'light.intensity'),
        32, 1.5
      );
      l.position.set(safeNum(x, 0, -200, 200), safeNum(y, 5, 0.2, 80), safeNum(z, 0, -200, 200));
      scene.add(l);
      pointLights.push(l);
      return l;
    },

    player(type = 'tps', opts = {}) {
      const mode = ['fps', 'tps', 'car'].includes(type) ? type : 'tps';
      const color = opts.color || (mode === 'car' ? '#ef4444' : '#38e8ff');
      const speed = safeNum(opts.speed, mode === 'car' ? 14 : 8, 2, 40, 'player.speed');
      const mesh = mode === 'car'
        ? this.box(opts.x || 0, 0, opts.z || 10, 2.0, 1.0, 3.8, { color, roughness: 0.25, metalness: 0.65 })
        : this.box(opts.x || 0, 0, opts.z || 10, 1.0, 2.0, 1.0, { color, roughness: 0.35, metalness: 0.3 });
      mesh.name = 'Player_' + mode;
      mesh.visible = mode !== 'fps';
      mesh.vy = 0;
      mesh.grounded = true;
      playerState = { mesh, mode, speed, yaw: 0 };
      this.physics(mesh, { gravity: true, solid: false });
      mobileUI.classList.add('active');
      return mesh;
    },

    physics(obj, opts = {}) {
      if (!obj) return obj;
      physicsObjects.push({
        obj,
        gravity: Boolean(opts.gravity),
        solid: Boolean(opts.solid),
        vy: 0
      });
      return obj;
    },

    onCollide(objA, objB, fn) {
      if (!objA || !objB || typeof fn !== 'function') return;
      collisionPairs.push({ a: objA, b: objB, fn, cooldown: 0 });
    },

    button(label, fn) {
      if (typeof fn !== 'function') return null;
      mobileUI.classList.add('active');
      const btn = createEl('button', '', 'talos-action-btn');
      btn.type = 'button';
      btn.textContent = label || 'ДЕЙСТВИЕ';
      btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); fn(); });
      actionBtns.appendChild(btn);
      return btn;
    },

    onTap(fn) {
      if (typeof fn === 'function') tapCallbacks.push(fn);
    },

    hud(text) {
      hudEl.textContent = String(text ?? '');
      hudEl.style.display = 'block';
    },

    win(text = 'Победа!') {
      gameEnded = true;
      const t = document.getElementById('talosEndTitle');
      t.textContent = 'ПОБЕДА!';
      t.style.color = '#6ee7b7';
      document.getElementById('talosEndText').textContent = text;
      endScreen.classList.add('active');
    },

    gameOver(text = 'Попробуйте ещё раз!') {
      gameEnded = true;
      const t = document.getElementById('talosEndTitle');
      t.textContent = 'ИГРА ОКОНЧЕНА';
      t.style.color = '#fb7185';
      document.getElementById('talosEndText').textContent = text;
      endScreen.classList.add('active');
    },

    placeOnTop(objA, objB, gap = 0) {
      if (!objA || !objB) {
        safeWarnings.push('placeOnTop: не передан objA или objB');
        return objA;
      }
      objB.updateMatrixWorld(true);
      const boxB = new THREE.Box3().setFromObject(objB);
      objA.position.set(objB.position.x, boxB.max.y + safeNum(gap, 0, -10, 50, 'placeOnTop.gap'), objB.position.z);
      return objA;
    },

    spawnNear(objA, target, distance = 4, angle = 0) {
      if (!objA || !target) {
        safeWarnings.push('spawnNear: не передан objA или target');
        return objA;
      }
      const d = safeNum(distance, 4, 0.5, 100, 'spawnNear.distance');
      const a = safeNum(angle, 0, -Math.PI * 4, Math.PI * 4, 'spawnNear.angle');
      objA.position.set(
        target.position.x + Math.sin(a) * d,
        target.position.y,
        target.position.z + Math.cos(a) * d
      );
      return objA;
    },

    city(blocks = 4, spacing = 14) {
      const safeBlocks = Math.floor(safeNum(blocks, 4, 1, 10, 'city.blocks'));
      const safeSpacing = safeNum(spacing, 14, 6, 40, 'city.spacing');
      const colors = [0x334155, 0x475569, 0x1e293b, 0x3b3556, 0x2d3b4e];
      const half = Math.floor(safeBlocks / 2);
      let count = 0;
      for (let gx = -half; gx <= half; gx++) {
        for (let gz = -half; gz <= half; gz++) {
          if (gx === 0 && gz === 0) continue;
          if (count >= 100) {
            safeWarnings.push(`city(${blocks}) урезано до 100 зданий для защиты FPS`);
            return;
          }
          const h = 6 + ((Math.abs(gx * 7 + gz * 13)) % 14);
          const col = colors[Math.abs(gx + gz * 2) % colors.length];
          this.box(gx * safeSpacing, 0, gz * safeSpacing, 6.5, h, 6.5, {
            color: col, texture: 'bricks', roughness: 0.72, metalness: 0.12
          });
          count++;
        }
      }
    },

    getSceneSummary() {
      camera.updateMatrixWorld(true);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projScreenMatrix);

      let visibleCount = 0;
      let floatingCount = 0;
      const items = [];
      const sampleLimit = 18;

      for (let i = 0; i < dynamicMeshes.length; i++) {
        const m = dynamicMeshes[i];
        m.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(m);
        const inView = frustum.intersectsBox(bb);
        if (inView) visibleCount++;
        if (bb.min.y > 15) floatingCount++;
        if (i < sampleLimit) {
          items.push(`- ${m.name}#${i}: pos(${m.position.x.toFixed(1)}, ${m.position.y.toFixed(1)}, ${m.position.z.toFixed(1)}) boxY[${bb.min.y.toFixed(1)}..${bb.max.y.toFixed(1)}] ${inView ? '[В КАДРЕ]' : '[СКРЫТ]'}`);
        }
      }
      if (dynamicMeshes.length > sampleLimit) {
        items.push(`... и ещё ${dynamicMeshes.length - sampleLimit} объектов`);
      }

      return [
        `КАМЕРА: pos(${camera.position.x.toFixed(1)}, ${camera.position.y.toFixed(1)}, ${camera.position.z.toFixed(1)}) dir(${dir.x.toFixed(2)}, ${dir.y.toFixed(2)}, ${dir.z.toFixed(2)})`,
        `ОБЪЕКТЫ: всего=${dynamicMeshes.length}, в_кадре=${visibleCount}, высоко_в_воздухе(>15м)=${floatingCount}`,
        `ПРЕДУПРЕЖДЕНИЯ_API: ${safeWarnings.length}`,
        ...safeWarnings.map(w => `! ${w}`),
        'СПИСОК:',
        ...items
      ].join('\n');
    },

    onUpdate(fn) {
      if (typeof fn === 'function') updateCallbacks.push({ fn, active: true });
    },

    safeNum,
    safeColor
  };

  // === 6. ВСТРОЕННЫЙ АВТОМАТИЧЕСКИЙ QA-ИНСПЕКТОР ПРИ ЗАПУСКЕ ===
  function runAutoQA() {
    const warnings = [...safeWarnings];
    if (dynamicMeshes.length === 0) {
      warnings.push('Сцена пуста: создано 0 объектов.');
    }
    if (warnings.length > 0) {
      console.warn('[Talos QA] Отчёт сцены:\n' + window.Talos.getSceneSummary());
      qaBadgeEl.textContent = `QA: ${warnings[0]}`;
      qaBadgeEl.style.display = 'block';
    } else {
      console.info('[Talos QA] OK — ' + window.Talos.getSceneSummary().split('\n')[1]);
      qaBadgeEl.style.display = 'none';
    }
  }

  // === 7. ВВОД: КАМЕРА, ДЖОЙСТИК И КЛАВИАТУРА ===
  let dragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
    tapCallbacks.forEach(fn => { try { fn(e); } catch (_) {} });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    camYaw -= (e.clientX - lastX) * 0.007;
    camPitch = Math.max(0.08, Math.min(1.42, camPitch + (e.clientY - lastY) * 0.007));
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    camDist = Math.max(6, Math.min(75, camDist + e.deltaY * 0.03));
  }, { passive: true });

  function updateJoy(cxIn, cyIn) {
    const r = joyBase.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const maxR = r.width * 0.35;
    let dx = cxIn - cx, dy = cyIn - cy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
    joyInput.x = dx / maxR;
    joyInput.y = dy / maxR;
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  const resetJoy = () => {
    joyInput.active = false; joyInput.id = null; joyInput.x = 0; joyInput.y = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
  };
  joyBase.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    joyInput.active = true; joyInput.id = e.pointerId;
    joyBase.setPointerCapture?.(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (!joyInput.active || e.pointerId !== joyInput.id) return;
    e.stopPropagation();
    updateJoy(e.clientX, e.clientY);
  });
  joyBase.addEventListener('pointerup', resetJoy);
  joyBase.addEventListener('pointercancel', resetJoy);

  window.addEventListener('keydown', (e) => { keys[e.code] = true; });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Кнопка «Заново» перезагружает страницу, чтобы чисто перезапустить игру из index.html
  document.getElementById('talosRestartBtn').addEventListener('click', () => window.location.reload());

  // === 8. ПАНЕЛЬ НАСТРОЕК ГРАФИКИ (ШЕСТЕРЁНКА) ===
  gfxBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    gfxPanel.classList.toggle('open');
  });

  document.getElementById('tOptScale').addEventListener('input', (e) => {
    gfx.scale = Number(e.target.value) / 100;
    document.getElementById('tValScale').textContent = e.target.value + '%';
    applyGraphicsSettings();
  });
  document.getElementById('tOptDist').addEventListener('input', (e) => {
    gfx.viewDist = Number(e.target.value);
    document.getElementById('tValDist').textContent = e.target.value + 'м';
    applyGraphicsSettings();
  });
  document.getElementById('tOptFog').addEventListener('input', (e) => {
    gfx.fogDensity = Number(e.target.value);
    document.getElementById('tValFog').textContent = gfx.fogDensity.toFixed(3);
    applyGraphicsSettings();
  });
  document.getElementById('tOptFrustum').addEventListener('change', (e) => { gfx.frustumCulling = e.target.checked; });
  document.getElementById('tOptShadows').addEventListener('change', (e) => { gfx.shadows = e.target.checked; applyGraphicsSettings(); });
  document.getElementById('tOptFx').addEventListener('change', (e) => { gfx.fx = e.target.checked; });

  gfxPanel.querySelectorAll('.talos-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q;
      gfxPanel.querySelectorAll('.talos-preset-btn').forEach(b => b.classList.toggle('active', b === btn));
      if (q === 'low') {
        gfx.scale = 0.6; gfx.viewDist = 70; gfx.fogDensity = 0.018; gfx.shadows = false; gfx.fx = false;
      } else if (q === 'medium') {
        gfx.scale = 1.0; gfx.viewDist = 140; gfx.fogDensity = 0.008; gfx.shadows = false; gfx.fx = true;
      } else {
        gfx.scale = 1.3; gfx.viewDist = 240; gfx.fogDensity = 0.004; gfx.shadows = true; gfx.fx = true;
      }
      document.getElementById('tOptScale').value = Math.round(gfx.scale * 100);
      document.getElementById('tValScale').textContent = Math.round(gfx.scale * 100) + '%';
      document.getElementById('tOptDist').value = gfx.viewDist;
      document.getElementById('tValDist').textContent = gfx.viewDist + 'м';
      document.getElementById('tOptFog').value = gfx.fogDensity;
      document.getElementById('tValFog').textContent = gfx.fogDensity.toFixed(3);
      document.getElementById('tOptShadows').checked = gfx.shadows;
      document.getElementById('tOptFx').checked = gfx.fx;
      applyGraphicsSettings();
    });
  });

  // === 9. ГЛАВНЫЙ ЦИКЛ РЕНДЕРА И ФИЗИКИ ===
  const clock = new THREE.Clock();
  let fpsFrames = 0, fpsTimer = 0;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (playerState && !gameEnded) {
      const p = playerState.mesh;
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
      const moveFwd = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0) - joyInput.y;
      const moveSide = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0) + joyInput.x;
      if (Math.abs(moveFwd) > 0.05 || Math.abs(moveSide) > 0.05) {
        p.position.x += (fx * moveFwd + rx * moveSide) * playerState.speed * dt;
        p.position.z += (fz * moveFwd + rz * moveSide) * playerState.speed * dt;
        p.rotation.y = camYaw;
      }
      if (playerState.mode === 'fps') {
        camera.position.set(p.position.x, p.position.y + 1.75, p.position.z);
        camera.lookAt(
          p.position.x - Math.sin(camYaw) * 10,
          p.position.y + 1.75 - Math.sin(camPitch - 0.36) * 6,
          p.position.z - Math.cos(camYaw) * 10
        );
      } else {
        const dist = playerState.mode === 'car' ? 11 : 9;
        camera.position.set(
          p.position.x + Math.sin(camYaw) * Math.cos(camPitch) * dist,
          p.position.y + 2.2 + Math.sin(camPitch) * dist,
          p.position.z + Math.cos(camYaw) * Math.cos(camPitch) * dist
        );
        camera.lookAt(p.position.x, p.position.y + 1.2, p.position.z);
      }
    } else {
      camera.position.set(
        camTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        camTarget.y + Math.sin(camPitch) * camDist,
        camTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
      );
      camera.lookAt(camTarget);
    }

    if (!gameEnded) {
      for (let i = 0; i < physicsObjects.length; i++) {
        const po = physicsObjects[i];
        if (!po.gravity) continue;
        const o = po.obj;
        const curVy = (o.vy !== undefined ? o.vy : po.vy) - 24 * dt;
        o.position.y += curVy * dt;
        if (o.position.y <= 0) {
          o.position.y = 0; po.vy = 0;
          if (o.vy !== undefined) o.vy = 0;
          o.grounded = true;
        } else {
          po.vy = curVy;
          if (o.vy !== undefined) o.vy = curVy;
          o.grounded = false;
        }
      }

      for (let i = 0; i < collisionPairs.length; i++) {
        const cp = collisionPairs[i];
        if (cp.cooldown > 0) { cp.cooldown -= dt; continue; }
        if (new THREE.Box3().setFromObject(cp.a).intersectsBox(new THREE.Box3().setFromObject(cp.b))) {
          cp.cooldown = 0.25;
          try { cp.fn(cp.a, cp.b); } catch (err) {
            safeWarnings.push('Ошибка в onCollide: ' + err.message);
          }
        }
      }

      for (let i = 0; i < updateCallbacks.length; i++) {
        const entry = updateCallbacks[i];
        if (!entry.active) continue;
        try {
          entry.fn(t, dt);
        } catch (err) {
          entry.active = false;
          const msg = `Ошибка на кадре ${frameCounter}: ${err.message}`;
          safeWarnings.push(msg);
          console.error('[Talos]', msg);
          qaBadgeEl.textContent = msg;
          qaBadgeEl.style.display = 'block';
        }
      }
      frameCounter++;
    }

    // Frustum Culling
    if (gfx.frustumCulling) {
      camera.updateMatrixWorld();
      projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projScreenMatrix);
      for (let i = 0; i < dynamicMeshes.length; i++) {
        const m = dynamicMeshes[i];
        if (playerState && playerState.mode === 'fps' && m === playerState.mesh) continue;
        m.visible = frustum.intersectsBox(new THREE.Box3().setFromObject(m));
      }
    }

    renderer.render(scene, camera);

    fpsFrames++; fpsTimer += dt;
    if (fpsTimer >= 0.4) {
      const fpsEl = document.getElementById('tFpsLine');
      if (fpsEl) fpsEl.textContent = 'FPS: ' + Math.round(fpsFrames / fpsTimer);
      fpsFrames = 0; fpsTimer = 0;
    }
  }

  window.addEventListener('resize', applyGraphicsSettings);
  applyGraphicsSettings();
  animate();

  // Автозапуск QA-проверки после выполнения кода игры в index.html
  window.addEventListener('load', () => {
    setTimeout(runAutoQA, 50);
  });
})();
