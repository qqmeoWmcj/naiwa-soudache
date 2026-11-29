/**
 * 《奶蛙异常区》纯 Canvas 2D 暖纸等距微缩街区 · 双模式核心引擎
 *  - 模式 1【搜打撤模式】：完整仓库/军械库战备带入、设施升级、6 类恶心敌人、4 大街区小关卡、3 撤离点、护肚安全袋保底
 *  - 模式 2【无尽闯关模式】：肉鸽独立开局（仅初始普通泡泡+拍掌）、层层切换茂悦·东荟战区、清层赚金币进商店买枪/升级/词条、收益折算仓库资金
 *  - 战斗重构：对标《逃离鸭科夫 / 挺进地牢》硬核 TTK + 弹匣与完美换弹（Active Reload）+ 敌人韧性防无限晕
 */

import { IsoCamera, screenInputToWorldDir, worldToIso } from './world/isoMath.js';
import {
  RAID_MODES,
  EXTRACTION_POINTS,
  MAP_CHEST_SPOTS,
  MICRO_STAGES,
  TRAFFIC_LANES,
  TREES,
  UMBRELLAS,
  STREET_PROPS,
  ENEMY_SPAWNS,
  SPAWN_POINTS,
  WORLD_HALF,
  BUILDINGS,
  INDOOR_PROPS,
  getZoneAt,
  resolveCircleBuildings,
  pointHitsBuilding,
  getWaterPoolAt,
  getInteriorBuildingAt,
  setMapRuntimeState,
  isBuildingOpenEnterable,
} from './world/maoyueMap.js';
import { loadControlPrefs, saveControlPrefs } from './config/keybinds.js';
import { ArchRenderer } from './world/archRenderer.js';
import {
  drawNaiwaPuppet,
  drawEnemy,
  drawVehicle,
  drawChest,
  drawMicroStageProps,
  drawStreetProp,
  drawInteractTargetHighlight,
  drawExtractionZone,
  drawGroundDrop,
  drawTacticalOverviewPins,
  drawDashGhosts,
  drawCombatVFX,
  drawEnemyTethersAndLasers,
  drawAutoLockOverlay,
} from './world/naiwaPuppet.js';
import {
  BASE_WEAPONS,
  PARRY_CONFIG,
  ULTIMATE_CONFIG,
  RARITIES,
  createWeaponState,
  isHigherRarity,
  getNextRarity,
} from './config/weapons.js';
import {
  LOOT_POOL,
  LOOT_RARITY_META,
  CONSUMABLES,
  CHARMS,
  rollLootItem,
} from './config/loot.js';
import {
  FACILITY_UPGRADES,
  ARMORY_WEAPONS_SHOP,
  ARMORY_SUPPLIES_SHOP,
  ENDLESS_SECTORS,
  ENDLESS_PERK_POOL,
  loadProfile,
  saveProfile,
  getFacilityStat,
} from './config/stash.js';
import { getModById, MOD_SLOTS } from './config/mods.js';
import {
  getBountyById,
  ensureActiveBounties,
  getSafehouseBonusMult,
} from './config/bounties.js';
import {
  CHARACTERS,
  EMOTE_ACTIONS,
  getCharacterById,
  getSkinForCharacter,
} from './config/characters.js';
import { preloadSprites } from './world/spriteCache.js';
import { preloadHero3DModels, setHeroRenderProfile } from './world/hero3DRenderer.js';
import { sfx } from './systems/sfx.js';
import { JuiceSystem } from './systems/juice.js';

const RUN_DURATION = 180;
const CAR_COLORS = ['#E8DEC8', '#5287A8', '#D96E4C', '#D8B256', '#729A7D'];

const ENEMY_TEMPLATES = {
  popup: { name: '1KB 摸鱼负鼠贼', hp: 76, speed: 6.8, range: 2.5, dmg: 12, cd: 1.35, gold: 48 },
  healer: { name: '丝瓜汤阿姨机', hp: 108, speed: 4.9, range: 12.5, dmg: 11, cd: 2.1, healer: true, potMaxHp: 46, gold: 82 },
  clock: { name: '被迫鼓掌捧哏怪', hp: 124, speed: 5.5, range: 10.5, dmg: 14, cd: 1.45, clapper: true, gold: 74 },
  lag: { name: '你已急哭大喇叭', hp: 74, speed: 5.2, range: 13.8, dmg: 10, cd: 1.65, ranged: true, megaphone: true, gold: 56 },
  shield: { name: '403 拒收门神盾卫', hp: 148, speed: 4.8, range: 2.8, dmg: 18, cd: 1.55, shielded: true, gold: 78 },
  enforcer: { name: '996 画饼大闹钟', hp: 540, speed: 5.9, range: 12.5, dmg: 19, cd: 1.45, elite: true, ranged: true, bossKind: 'clock996', gold: 240 },
  stitch_king: { name: '开源缝合怪王', hp: 560, speed: 6.2, range: 13.5, dmg: 18, cd: 1.40, elite: true, ranged: true, bossKind: 'stitch', gold: 280 },
};

const MEGAPHONE_BARRAGE_TEXTS = ['你急了', '就这?', '破防啦', '急急急', '真典啊'];

const POPUP_AD_COPY = [
  { title: '飙车十路特惠洗车!', body: '限时 ¥0.01，点 × 也不一定关得掉~' },
  { title: '恭喜中奖：404 黄金大奖', body: '再拉 999 位好友砍一刀即可提现!' },
  { title: '系统检测到蛙速过快', body: '建议立即原地发呆 3 秒领取罚单!' },
  { title: '摸鱼歪汇城自动续费', body: '已为您开通“每天多吃一碗加蛋粉”会员!' },
];

export class AnomalyGame extends EventTarget {
  constructor(containerEl, shellEl) {
    super();
    this.containerEl = containerEl;
    this.shellEl = shellEl;

    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.containerEl.replaceChildren(this.canvas);

    // Input state, Quality Profile & Mobile Auto-Lock
    const ctrlPrefs = loadControlPrefs();
    this.autoLockMode = ctrlPrefs.autoLockMode || 'auto'; // 'auto' | 'on' | 'off'
    this.qualityMode = ctrlPrefs.qualityMode || 'auto'; // 'auto' | 'cool' | 'high'
    this.isTouchDevice = typeof window !== 'undefined'
      && (Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) || (navigator.maxTouchPoints || 0) > 0);

    const renderProf = this.isMobileCoolMode() ? 'mobile' : 'high';
    setHeroRenderProfile(renderProf);

    this.camera = new IsoCamera();
    this.arch = new ArchRenderer(renderProf);
    this.juice = new JuiceSystem(shellEl);

    // Unified Warehouse / Armory / Progression Profile
    this.profile = loadProfile();
    this.foundBestiary = new Set(this.profile.foundBestiary);
    this.collectedMuseum = new Set(this.profile.collectedMuseum);

    this.gameMode = 'extraction'; // 'extraction' | 'endless'
    this.modeId = 'spring';
    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'shop' | 'result'
    this.elapsed = 0;
    this.runElapsed = 0;
    this.timeLeft = RUN_DURATION;
    this.alert = 0.06;
    this.hudTick = 0;
    this.enemyIdSeq = 1;

    this.lockedEnemyId = null;
    this.lastMouseAimAt = -99;
    this.moveInput = { x: 0, y: 0 };
    this.aimWorld = null;
    this.fireHeld = false;
    this.interactHeld = false;
    this.dashBuffer = 0;
    this.ultBuffer = 0;

    // Dynamic weather & indoor state
    this.weatherState = {
      phase: 'clear',
      rainPower: 0,
      puddles: [],
      lightningCd: 15,
      lightningFlash: 0,
      breezeNoticeSent: false,
      showerNoticeSent: false,
      stormNoticeSent: false,
    };
    this.indoorPropStates = new Map();
    this.currentInteriorId = null;

    // Player & Run entities
    this.player = this._makeDefaultPlayer();
    this.weapons = BASE_WEAPONS.map((_, i) => createWeaponState(i, 'common', i < 2));
    this.weaponIndex = 0;
    this.maxBag = 6;
    this.maxSafe = 1;
    this.bag = [];
    this.safeItems = [];
    this.keycards = 0;
    this.charms = [];
    this.consumables = { soda: 1, mint: 1 };

    // Endless Mode state
    this.endlessFloor = 1;
    this.endlessGold = 0;
    this.endlessTotalScore = 0;
    this.endlessPerks = {};
    this.endlessSector = ENDLESS_SECTORS[0];
    this.endlessShopStock = null;
    this.endlessRerollCost = 40;
    this.endlessFloorClearDelay = 0;

    this.chests = [];
    this.enemies = [];
    this.vehicles = [];
    this.projectiles = [];
    this.particles = [];
    this.rings = [];
    this.slowZones = [];
    this.hazardZones = [];
    this.drops = [];
    this.dashGhosts = [];
    this.slapArcs = [];
    this.impactStars = [];
    this.confetti = [];
    this.dashGhostTick = 0;
    this.rummageSparkTick = 0;
    this.extractSparkTick = 0;
    this.latestLootUid = null;
    this.microStages = this._makeMicroStages();
    this.streetPropStates = new Map();
    this.treeStates = [];
    this.umbrellaStates = [];
    this.visitedShops = new Set();
    this._lastDrawCount = 0;

    this.activeTarget = null;
    this.lootProgress = 0;
    this.extractProgress = 0;
    this.vendingProgress = 0;
    this.shutterProgress = 0;
    this.extractAmbushTriggered = false;
    this.bossSpawned = false;
    this.waveBanner = null;
    this.kills = 0;
    this.parryCount = 0;
    this.slapCombo = 0;
    this.slapResetTimer = 0;

    this._initTraffic();
    this._resetWorldProps();
    // Preload all M1 hero/weapon & M2 dual-pose enemy hand-drawn sprites asynchronously
    const spriteUrls = [
      './assets/art/bubble_pistol.webp',
      './assets/art/mega_slap.webp',
      './assets/art/glitch_beam.webp',
      './assets/art/lychee_mortar.webp',
    ];
    for (const ek of Object.keys(ENEMY_TEMPLATES)) {
      spriteUrls.push(`./assets/art/enemy_${ek}_idle.webp`, `./assets/art/enemy_${ek}_action.webp`);
    }
    for (const ch of CHARACTERS) {
      if (ch.art) Object.values(ch.art).forEach((u) => spriteUrls.push(u));
      for (const sk of ch.skins) if (sk.artIdle) spriteUrls.push(sk.artIdle);
    }
    preloadSprites([...new Set(spriteUrls)]);
    preloadHero3DModels(this.profile?.selectedChar || 'naiwa');
    this.resize();
    this.camera.snapTo(8, 22, false);
    this.camera.zoom = Math.max(this.camera.isPortrait ? 8.2 : 8.2, this.camera.baseCombatZoom * 0.72);
    this._menuDirty = true;

    this._onResize = () => {
      if (this._resizeTid) window.clearTimeout(this._resizeTid);
      this.resize();
      this._resizeTid = window.setTimeout(() => this.resize(), 120);
    };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    window.visualViewport?.addEventListener('resize', this._onResize);

    this._lastTs = performance.now();
    this._lastRenderTs = 0;
    this._raf = requestAnimationFrame((ts) => this._loop(ts));

    queueMicrotask(() => {
      this.dispatchEvent(new CustomEvent('loaded', { detail: { engine: 'canvas2d-iso-v3' } }));
    });
  }

  _makeDefaultPlayer() {
    const charId = this.profile?.selectedChar || 'naiwa';
    const skinId = this.profile?.selectedSkins?.[charId] || `${charId}_default`;
    return {
      charId,
      skinId,
      x: 0,
      y: 0,
      z: 52.5,
      vx: 0,
      vz: 0,
      facing: -Math.PI * 0.5,
      moveSpeed: 0,
      hp: 100,
      maxHp: 100,
      radius: 0.95,
      fireCd: 0,
      dashCd: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVz: 0,
      dashHitIds: new Set(),
      invuln: 0,
      hitFlash: 0,
      parryFlash: 0,
      laughTimer: 0,
      emoteState: null,
      emoteTimer: 0,
      emoteCds: { laugh: 0, think: 0, glimpse: 0 },
      idleSec: 0,
      thinkScanTimer: 0,
      inWater: false,
      wetTimer: 0,
      burnTimer: 0,
      burnTickCd: 0,
      attackAnim: 0,
      weaponSwapPop: 0,
      reloadTimer: 0,
      reloadTotal: 0,
      reloadAttempted: false,
      overloadTimer: 0,
      slowedTimer: 0,
      shieldTimer: 0,
      speedBoostTimer: 0,
      stealthTimer: 0,
      squashX: 1,
      squashY: 1,
      ultAirborne: false,
      ultTimer: 0,
      ultOriginX: 0,
      ultOriginZ: 0,
      ultTargetX: 0,
      ultTargetZ: 0,
      bounceTimer: 0,
      weapon: null,
    };
  }

  _makeMicroStages() {
    return {
      shutter: { ...MICRO_STAGES.shutter, opened: false, hitsLeft: MICRO_STAGES.shutter.hitsNeeded },
      trafficPoles: MICRO_STAGES.trafficPoles.map((p) => ({ ...p })),
      trafficMode: 'normal',
      trafficTimer: 0,
      duck: {
        switchX: MICRO_STAGES.duckBuoy.x,
        switchZ: MICRO_STAGES.duckBuoy.z,
        x: MICRO_STAGES.duckBuoy.poolCenterX,
        z: MICRO_STAGES.duckBuoy.poolCenterZ,
        dockX: MICRO_STAGES.duckBuoy.dockX,
        dockZ: MICRO_STAGES.duckBuoy.dockZ,
        radius: MICRO_STAGES.duckBuoy.radius,
        summoned: false,
        docked: false,
        claimed: false,
      },
      vending: { ...MICRO_STAGES.vending, usesLeft: MICRO_STAGES.vending.maxUses, shakeTimer: 0 },
    };
  }

  _initTraffic() {
    this.vehicles = [];
    for (let li = 0; li < TRAFFIC_LANES.length; li++) {
      const lane = TRAFFIC_LANES[li];
      for (let k = 0; k < 3; k++) {
        const kind = lane.typePool[(li + k) % lane.typePool.length];
        this.vehicles.push({
          laneIdx: li,
          x: -136 + k * 84 + (li % 2) * 24,
          z: lane.z,
          dir: lane.dir,
          baseSpeed: lane.speed,
          kind,
          color: CAR_COLORS[(li * 3 + k) % CAR_COLORS.length],
          hitCd: 0,
          braking: false,
          turbo: false,
        });
      }
    }
  }

  _computePtDepth(px, pz) {
    let d = worldToIso(px, 0, pz).depth;
    for (let i = 0; i < this.arch.buildingStamps.length; i++) {
      const st = this.arch.buildingStamps[i];
      const b = st.b;
      const roofSpanX = b.h * 0.72 + 2.5;
      const roofSpanZ = b.h * 1.65 + 4.0;
      if (px >= b.x0 - 0.4 && px <= b.x1 + roofSpanX && pz >= b.z0 - roofSpanZ && pz < b.z1 - 0.1) {
        d = Math.min(d, st.baseDepth - 0.25);
      } else if (
        (pz >= b.z1 - 0.1 && pz <= b.z1 + 6 && px >= b.x0 - 2 && px <= b.x1 + 2)
        || (px <= b.x0 + 0.1 && px >= b.x0 - 6 && pz >= b.z0 - 2 && pz <= b.z1 + 2)
      ) {
        d = Math.max(d, st.baseDepth + 0.25);
      }
    }
    return d;
  }

  _bakeStaticDepths() {
    for (let i = 0; i < TREES.length; i++) {
      TREES[i]._depth = this._computePtDepth(TREES[i].x, TREES[i].z);
    }
    for (let i = 0; i < UMBRELLAS.length; i++) {
      UMBRELLAS[i]._depth = this._computePtDepth(UMBRELLAS[i].x, UMBRELLAS[i].z);
    }
    for (let i = 0; i < STREET_PROPS.length; i++) {
      STREET_PROPS[i]._depth = this._computePtDepth(STREET_PROPS[i].x, STREET_PROPS[i].z);
    }
    for (let i = 0; i < this.chests.length; i++) {
      this.chests[i]._depth = this._computePtDepth(this.chests[i].x, this.chests[i].z);
    }
  }

  _resetWorldProps() {
    setMapRuntimeState({ shutterOpened: false });
    this.currentInteriorId = null;
    this.lockedEnemyId = null;
    this.indoorPropStates.clear();
    for (const pr of INDOOR_PROPS) {
      this.indoorPropStates.set(pr.id, { usesLeft: pr.maxUses || 1 });
    }
    this.streetPropStates.clear();
    for (const sp of STREET_PROPS) {
      const usesLeft = (sp.kind === 'rummage_bin' || sp.kind === 'tea_stall') ? 1 : sp.kind === 'bench' ? 2 : Infinity;
      this.streetPropStates.set(sp.id, { usesLeft, cd: 0, activeTimer: 0, popTimer: 0 });
    }
    this.treeStates = TREES.map(() => ({ looted: false, shakeTimer: 0 }));
    this.umbrellaStates = UMBRELLAS.map(() => ({ collapsed: this.modeId === 'rain', looted: false, popTimer: 0 }));
    this.visitedShops.clear();
    this.player.bounceTimer = 0;
    this._initWeatherState();
    this.chests = this.gameMode === 'endless'
      ? []
      : MAP_CHEST_SPOTS
        .filter((c) => !c.modeOnly || c.modeOnly === this.modeId)
        .map((c) => ({ ...c, opened: false, alarmTriggered: false, item: rollLootItem(c.tier, this.modeId) }));
    this.microStages = this._makeMicroStages();
    this._bakeStaticDepths();
    this.drops = [];
    this.projectiles = [];
    this.particles = [];
    this.rings = [];
    this.slowZones = [];
    this.hazardZones = [];
    this.dashGhosts = [];
    this.slapArcs = [];
    this.impactStars = [];
    this.confetti = [];
    this.latestLootUid = null;
  }

  isMobileCoolMode() {
    if (this.qualityMode === 'cool') return true;
    if (this.qualityMode === 'high') return false;
    return this.isTouchDevice;
  }

  _syncRenderProfile(rebakeNow = true) {
    const prof = this.isMobileCoolMode() ? 'mobile' : 'high';
    setHeroRenderProfile(prof);
    this.arch.setRenderProfile(prof, rebakeNow);
    this._bakeStaticDepths();
    this._menuDirty = true;
    this.resize();
  }

  setQualityMode(mode) {
    if (!['auto', 'cool', 'high'].includes(mode)) return;
    this.qualityMode = mode;
    const prev = loadControlPrefs();
    saveControlPrefs({ ...prev, qualityMode: mode });
    this._syncRenderProfile(true);
    this.emitHud();
  }

  resize() {
    this._freezeRendered = false;
    this._menuDirty = true;
    const vv = window.visualViewport;
    const rect = this.containerEl.getBoundingClientRect();
    const rawW = vv?.width || rect.width || window.innerWidth;
    const rawH = vv?.height || rect.height || window.innerHeight;
    const w = Math.max(320, Math.round(rawW));
    const h = Math.max(240, Math.round(rawH));
    if (this.shellEl) {
      this.shellEl.style.width = `${w}px`;
      this.shellEl.style.height = `${h}px`;
      this.shellEl.style.top = `${Math.max(0, Math.round(vv?.offsetTop || 0))}px`;
    }
    const dprCap = this.isMobileCoolMode() ? 1.35 : 2;
    const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera.resize(w, h);
    if (this.shellEl) {
      const isShortLand = !this.camera.isPortrait && h <= 440;
      const changedShort = this._prevShortLand !== isShortLand;
      this._prevShortLand = isShortLand;
      this.shellEl.classList.toggle('is-portrait', Boolean(this.camera.isPortrait));
      this.shellEl.classList.toggle('is-touch', Boolean(this.isTouchDevice));
      this.shellEl.classList.toggle('is-short-landscape', isShortLand);
      if (changedShort && this.state === 'playing') this.emitHud();
    }
  }

  setGameMode(gm) {
    if (gm !== 'extraction' && gm !== 'endless') return;
    this.gameMode = gm;
    this._menuDirty = true;
    sfx.uiClick();
    this.dispatchEvent(new CustomEvent('profile-change', { detail: this.getProfileSnapshot() }));
  }

  setMode(modeId) {
    if (!RAID_MODES[modeId] || this.modeId === modeId) return;
    this.modeId = modeId;
    this.arch.bakeAll(modeId);
    this._menuDirty = true;
    if (this.state === 'menu') {
      this._resetWorldProps();
      sfx.uiClick();
    }
    this.dispatchEvent(new CustomEvent('mode-change', { detail: modeId }));
  }

  setSoundEnabled(enabled) {
    sfx.setEnabled(enabled);
    if (enabled && this.state === 'playing') sfx.startMusic(this.modeId);
  }

  setReducedMotion(val) {
    this.juice.setReducedMotion(val);
  }

  // ===================== 手机端自动锁敌与目标切换 =====================
  markTouchUsed() {
    if (!this.isTouchDevice) {
      this.isTouchDevice = true;
      this.shellEl?.classList.add('is-touch');
      if (this.qualityMode === 'auto') {
        this._syncRenderProfile(this.state === 'menu');
      }
      this.emitHud();
    }
  }

  isAutoLockActive() {
    if (this.autoLockMode === 'on') return true;
    if (this.autoLockMode === 'off') return false;
    return this.isTouchDevice;
  }

  setAutoLockMode(mode) {
    if (!['auto', 'on', 'off'].includes(mode)) return;
    this.autoLockMode = mode;
    const prev = loadControlPrefs();
    saveControlPrefs({ ...prev, autoLockMode: mode });
    if (!this.isAutoLockActive()) {
      this.lockedEnemyId = null;
      for (const e of this.enemies) e.isLockedTarget = false;
    }
    this.emitHud();
  }

  toggleAutoLockQuick() {
    const next = this.isAutoLockActive() ? 'off' : 'on';
    this.setAutoLockMode(next);
    sfx.uiClick();
    this.toast(next === 'on' ? '自动锁敌已开启：开火自动追踪锁定目标！' : '自动锁敌已关闭：切回手动瞄准');
  }

  getLockedEnemy() {
    if (!this.lockedEnemyId || !this.isAutoLockActive()) return null;
    return this.enemies.find((e) => e.id === this.lockedEnemyId && e.hp > 0) || null;
  }

  cycleLockTarget() {
    if (this.state !== 'playing') return;
    if (!this.isAutoLockActive()) this.setAutoLockMode('on');
    const p = this.player;
    const candidates = this.enemies
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.z - p.z) <= 25)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    if (!candidates.length) {
      this.toast('25m 范围内暂无可锁定异常体');
      return;
    }
    const curIdx = candidates.findIndex((e) => e.id === this.lockedEnemyId);
    const next = candidates[(curIdx + 1) % candidates.length];
    this.lockedEnemyId = next.id;
    for (const e of this.enemies) e.isLockedTarget = e.id === next.id;
    sfx.uiClick();
    this.toast(`锁定目标：${next.name}`);
    this.emitHud();
  }

  _updateAutoLockTarget() {
    for (const e of this.enemies) e.isLockedTarget = false;
    if (!this.isAutoLockActive() || !this.enemies.length) {
      this.lockedEnemyId = null;
      return null;
    }
    const p = this.player;
    let best = null;
    let bestScore = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dist = Math.hypot(e.x - p.x, e.z - p.z);
      if (dist > 24.5) continue;
      let score = dist;
      if (e.stolenItem) score -= 6.5;
      if (e.chargeWindup > 0 || e.sniperLockTimer > 0) score -= 3.2;
      if (e.isClone) score += 8.5;
      if (e.id === this.lockedEnemyId && dist <= 23) score -= 2.6; // Sticky hysteresis
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (best) {
      this.lockedEnemyId = best.id;
      best.isLockedTarget = true;
    } else {
      this.lockedEnemyId = null;
    }
    return best;
  }

  // ===================== 动态实时天气演进 & 积水洼 =====================
  _initWeatherState() {
    const rainPuddlePts = [
      [-64, 52], [-42, 52.5], [-10, 52], [18, 52.5], [46, 52],
      [-58, 18], [-12, 18], [32, 18], [-36, -6], [6, -10],
      [34, -18], [108, -22], [104, 16], [-32, -106],
    ].map(([x, z], idx) => ({ x, z, r: 2.1 + (idx % 3) * 0.65 }));

    if (this.modeId === 'rain') {
      this.weatherState = {
        phase: 'shower',
        rainPower: 0.85,
        puddles: rainPuddlePts,
        lightningCd: 13.5,
        lightningFlash: 0,
        breezeNoticeSent: true,
        showerNoticeSent: true,
        stormNoticeSent: false,
      };
    } else if (this.modeId === 'nianli') {
      this.weatherState = {
        phase: 'night',
        rainPower: 0,
        puddles: [],
        lightningCd: 999,
        lightningFlash: 0,
        breezeNoticeSent: true,
        showerNoticeSent: true,
        stormNoticeSent: true,
      };
    } else {
      this.weatherState = {
        phase: 'clear',
        rainPower: 0,
        puddles: [],
        lightningCd: 999,
        lightningFlash: 0,
        breezeNoticeSent: false,
        showerNoticeSent: false,
        stormNoticeSent: false,
      };
    }
  }

  _isInRainPuddle(x, z) {
    const puddles = this.weatherState?.puddles;
    if (!puddles?.length) return false;
    for (let i = 0; i < puddles.length; i++) {
      const pd = puddles[i];
      if (Math.hypot(x - pd.x, z - pd.z) <= pd.r + 0.5) return true;
    }
    return false;
  }

  _updateWeather(dt) {
    const ws = this.weatherState;
    if (!ws) return;
    ws.lightningFlash = Math.max(0, ws.lightningFlash - dt);

    if (this.modeId === 'spring') {
      if (this.runElapsed >= 65 && this.runElapsed < 115 && !ws.breezeNoticeSent) {
        ws.breezeNoticeSent = true;
        ws.phase = 'breeze_petals';
        this.toast('微风拂街：珊瑚木棉花瓣漫天飞舞！');
      } else if (this.runElapsed >= 115 && !ws.showerNoticeSent) {
        ws.showerNoticeSent = true;
        ws.phase = 'light_shower';
        ws.rainPower = 0.48;
        ws.puddles = [
          { x: -12, z: 52, r: 2.3 }, { x: 18, z: -12, r: 2.6 },
          { x: -46, z: 18, r: 2.2 }, { x: 108, z: -18, r: 2.4 },
          { x: -18, z: -108, r: 2.3 }, { x: 40, z: -20, r: 2.5 },
        ];
        this.toast('天气变化：午后突降小阵雨！踩水洼获得湿身，闪身更丝滑！');
      }
    } else if (this.modeId === 'rain') {
      if (this.runElapsed >= 35 && ws.phase !== 'storm') {
        ws.phase = 'storm';
        ws.rainPower = 1.0;
        if (!ws.stormNoticeSent) {
          ws.stormNoticeSent = true;
          this.toast('雷暴预警！引盾牌怪进紫金落雷圈可 ×1.5 感电炸盾！躲进室内免伤！');
        }
      }
      if (ws.phase === 'storm') {
        ws.lightningCd -= dt;
        if (ws.lightningCd <= 0) {
          ws.lightningCd = 12.5 + Math.random() * 4.5;
          const p = this.player;
          // Target outdoor enemy first if nearby, else near outdoor area
          const candidate = this.enemies.find((e) => Math.hypot(e.x - p.x, e.z - p.z) < 22 && !getInteriorBuildingAt(e.x, e.z));
          const tx = candidate ? candidate.x + (Math.random() - 0.5) * 2.5 : p.x + (Math.random() - 0.5) * 9;
          const tz = candidate ? candidate.z + (Math.random() - 0.5) * 2.5 : p.z + (Math.random() - 0.5) * 9;
          this.hazardZones.push({
            kind: 'lightning',
            x: Math.max(-WORLD_HALF + 6, Math.min(WORLD_HALF - 6, tx)),
            z: Math.max(-WORLD_HALF + 6, Math.min(WORLD_HALF - 6, tz)),
            r: 4.2,
            timer: 2.15,
            maxTimer: 2.15,
          });
        }
      }
    }
  }

  hasCharm(id) {
    return this.charms.some((c) => c.id === id);
  }

  toggleOverview(force) {
    if (this.state !== 'playing') return;
    const next = typeof force === 'boolean' ? force : !this.camera.overviewMode;
    this.camera.setOverview(next);
    sfx.uiClick();
    this.emitHud();
  }

  // ===================== 局外仓库 & 军械库系统 =====================
  _commitProfile() {
    this.profile.foundBestiary = [...this.foundBestiary];
    this.profile.collectedMuseum = [...this.collectedMuseum];
    saveProfile(this.profile);
    this.dispatchEvent(new CustomEvent('profile-change', { detail: this.getProfileSnapshot() }));
  }

  getProfileSnapshot() {
    const p = this.profile;
    ensureActiveBounties(p);
    const activeBountyDetails = p.activeBounties
      .map((id) => {
        const cfg = getBountyById(id);
        if (!cfg) return null;
        const progress = Math.min(cfg.target, p.bountyProgress[id] || 0);
        return { ...cfg, progress, completed: progress >= cfg.target };
      })
      .filter(Boolean);
    const claimableBountyCount = activeBountyDetails.filter((b) => b.completed).length;
    const safehouseBonus = getSafehouseBonusMult([...this.collectedMuseum]);
    const activeChar = getCharacterById(p.selectedChar || 'naiwa');
    const activeSkin = getSkinForCharacter(activeChar.id, p.selectedSkins?.[activeChar.id]);
    return {
      ...p,
      gameMode: this.gameMode,
      modeId: this.modeId,
      activeChar,
      activeSkin,
      stats: {
        bag: getFacilityStat(p, 'bag'),
        safe: getFacilityStat(p, 'safe'),
        armory: getFacilityStat(p, 'armory'),
        training: getFacilityStat(p, 'training'),
      },
      stashTotalValue: p.stashLoot.reduce((s, i) => s + i.value, 0),
      activeBountyDetails,
      claimableBountyCount,
      safehouseBonus,
    };
  }

  selectOrBuyCharacter(charId) {
    const ch = getCharacterById(charId);
    if (!ch) return false;
    if (!this.profile.unlockedChars.includes(ch.id)) {
      if (this.profile.cash < ch.price) {
        this.toast(`仓库资金不足！解锁【${ch.name}】需要 ¥ ${ch.price.toLocaleString('zh-CN')}`);
        return false;
      }
      this.profile.cash -= ch.price;
      this.profile.unlockedChars.push(ch.id);
      sfx.shopBuy();
      this.toast(`欢迎加入奶蛙宇宙！已解锁并切换出战角色【${ch.name}】！`);
    } else {
      sfx.uiClick();
    }
    this.profile.selectedChar = ch.id;
    this._commitProfile();
    return true;
  }

  selectOrBuySkin(charId, skinId) {
    const ch = getCharacterById(charId);
    const sk = getSkinForCharacter(charId, skinId);
    if (!ch || !sk) return false;
    if (!this.profile.unlockedChars.includes(ch.id)) {
      this.toast(`请先解锁角色【${ch.name}】再换装！`);
      return false;
    }
    if (!this.profile.unlockedSkins.includes(sk.id)) {
      if (this.profile.cash < sk.price) {
        this.toast(`资金不足！购买皮肤【${sk.name}】需要 ¥ ${sk.price.toLocaleString('zh-CN')}`);
        return false;
      }
      this.profile.cash -= sk.price;
      this.profile.unlockedSkins.push(sk.id);
      sfx.shopBuy();
      this.toast(`换装成功！已购入【${sk.name}】并立即穿戴！`);
    } else {
      sfx.uiClick();
    }
    this.profile.selectedSkins[ch.id] = sk.id;
    this.profile.selectedChar = ch.id;
    this._commitProfile();
    return true;
  }

  upgradeFacility(key) {
    const stat = getFacilityStat(this.profile, key);
    if (!stat.nextCost) return false;
    if (this.profile.cash < stat.nextCost) {
      this.toast(`仓库资金不足！需要 ¥ ${stat.nextCost.toLocaleString('zh-CN')}`);
      return false;
    }
    this.profile.cash -= stat.nextCost;
    this.profile.facilities[key] += 1;
    sfx.shopBuy();
    this.toast(`升级成功！【${FACILITY_UPGRADES[key].name}】已升至 Lv.${this.profile.facilities[key]}！`);
    this._commitProfile();
    return true;
  }

  buyArmoryWeapon(itemId) {
    const item = ARMORY_WEAPONS_SHOP.find((x) => x.id === itemId);
    if (!item) return false;
    const armoryLv = this.profile.facilities.armory || 1;
    if (armoryLv < item.reqArmory) {
      this.toast(`需要【歪汇黑市军械库】达到 Lv.${item.reqArmory} 才可采购！`);
      return false;
    }
    const alreadyUnlocked = this.profile.unlockedWeapons[item.weaponIdx];
    const currTier = this.profile.equippedWeaponTiers[item.weaponIdx] || 'common';
    if (alreadyUnlocked && !isHigherRarity(item.tier, currTier)) {
      this.toast('你的战备武器已达到同阶或更高稀有度！');
      return false;
    }
    if (this.profile.cash < item.price) {
      this.toast(`仓库资金不足！需要 ¥ ${item.price.toLocaleString('zh-CN')}`);
      return false;
    }
    this.profile.cash -= item.price;
    this.profile.unlockedWeapons[item.weaponIdx] = true;
    this.profile.equippedWeaponTiers[item.weaponIdx] = item.tier;
    sfx.shopBuy();
    this.toast(`采购成功！已装配【${item.name}】到搜打撤出击战备！`);
    this._commitProfile();
    return true;
  }

  buyArmorySupply(supplyId) {
    const item = ARMORY_SUPPLIES_SHOP.find((x) => x.id === supplyId);
    if (!item) return false;
    const armoryLv = this.profile.facilities.armory || 1;
    if (armoryLv < item.reqArmory) {
      this.toast(`需要【歪汇黑市军械库】达到 Lv.${item.reqArmory}！`);
      return false;
    }
    if (this.profile.cash < item.price) {
      this.toast(`仓库资金不足！需要 ¥ ${item.price.toLocaleString('zh-CN')}`);
      return false;
    }
    this.profile.cash -= item.price;
    this.profile.stashSupplies[supplyId] = (this.profile.stashSupplies[supplyId] || 0) + 1;
    const curBring = this.profile.bringSupplies[supplyId] || 0;
    if (curBring < item.maxBring) {
      this.profile.bringSupplies[supplyId] = Math.min(this.profile.stashSupplies[supplyId], curBring + 1);
    }
    sfx.shopBuy();
    this.toast(`已购入 1 件【${item.name}】并加入战备！`);
    this._commitProfile();
    return true;
  }

  buyWeaponMod(modId) {
    const mod = getModById(modId);
    if (!mod) return false;
    if (this.profile.ownedMods.includes(modId)) return true;
    const armoryLv = this.profile.facilities.armory || 1;
    if (armoryLv < mod.reqArmory) {
      this.toast(`需要【歪汇黑市军械库】Lv.${mod.reqArmory} 才可采购该改装件！`);
      return false;
    }
    if (this.profile.cash < mod.price) {
      this.toast(`仓库资金不足！需要 ¥ ${mod.price.toLocaleString('zh-CN')}`);
      return false;
    }
    this.profile.cash -= mod.price;
    this.profile.ownedMods.push(modId);
    sfx.shopBuy();
    this.toast(`已购入战术配件【${mod.name}】（永久入库，全武器通用装配）！`);
    this._commitProfile();
    return true;
  }

  equipWeaponMod(weaponIdx, slotId, modId) {
    if (weaponIdx < 0 || weaponIdx >= 4) return false;
    if (!MOD_SLOTS.some((s) => s.id === slotId)) return false;
    if (modId) {
      const mod = getModById(modId);
      if (!mod || mod.slot !== slotId) return false;
      if (!this.profile.ownedMods.includes(modId)) {
        if (!this.buyWeaponMod(modId)) return false;
      }
      this.profile.weaponMods[weaponIdx][slotId] = modId;
      sfx.uiCardSnap(true);
      this.toast(`已为【${BASE_WEAPONS[weaponIdx].shortName}】装配【${mod.name}】！`);
    } else {
      this.profile.weaponMods[weaponIdx][slotId] = null;
      sfx.uiClick();
    }
    this._commitProfile();
    return true;
  }

  claimBounty(bountyId) {
    ensureActiveBounties(this.profile);
    const idx = this.profile.activeBounties.indexOf(bountyId);
    if (idx < 0) return false;
    const cfg = getBountyById(bountyId);
    if (!cfg) return false;
    const prog = this.profile.bountyProgress[bountyId] || 0;
    if (prog < cfg.target) return false;

    this.profile.cash += cfg.rewardCash;
    let extraTxt = '';
    if (cfg.rewardSupply) {
      const sid = cfg.rewardSupply.id;
      const cnt = cfg.rewardSupply.count || 1;
      this.profile.stashSupplies[sid] = (this.profile.stashSupplies[sid] || 0) + cnt;
      const sCfg = ARMORY_SUPPLIES_SHOP.find((x) => x.id === sid);
      extraTxt = sCfg ? ` + ${sCfg.name}×${cnt}` : '';
    }
    this.profile.activeBounties.splice(idx, 1);
    this.profile.claimedBounties.push(bountyId);
    delete this.profile.bountyProgress[bountyId];
    ensureActiveBounties(this.profile);
    sfx.receiptTick(true);
    this.toast(`领奖成功！【${cfg.title}】入账 ¥ ${cfg.rewardCash}${extraTxt}！`);
    this._commitProfile();
    return true;
  }

  _recordBountyEvent(eventName, amount = 1) {
    ensureActiveBounties(this.profile);
    let changed = false;
    for (const id of this.profile.activeBounties) {
      const cfg = getBountyById(id);
      if (!cfg || cfg.event !== eventName) continue;
      const prev = this.profile.bountyProgress[id] || 0;
      if (prev >= cfg.target) continue;
      const next = cfg.mode === 'max'
        ? Math.max(prev, amount)
        : Math.min(cfg.target, prev + amount);
      if (next !== prev) {
        this.profile.bountyProgress[id] = next;
        changed = true;
        if (next >= cfg.target) {
          sfx.lootReveal('epic');
          this.toast(`悬赏达成！【${cfg.title}】已可回仓库领奖 ¥ ${cfg.rewardCash}！`);
        }
      }
    }
    if (changed) this._commitProfile();
  }

  adjustBringSupply(supplyId, delta) {
    const cfg = ARMORY_SUPPLIES_SHOP.find((x) => x.id === supplyId);
    if (!cfg) return;
    const owned = this.profile.stashSupplies[supplyId] || 0;
    const next = Math.max(0, Math.min(owned, cfg.maxBring, (this.profile.bringSupplies[supplyId] || 0) + delta));
    this.profile.bringSupplies[supplyId] = next;
    sfx.uiClick();
    this._commitProfile();
  }

  sellStashItem(uid) {
    const idx = this.profile.stashLoot.findIndex((i) => i.uid === uid);
    if (idx < 0) return false;
    const [sold] = this.profile.stashLoot.splice(idx, 1);
    this.profile.cash += sold.value;
    sfx.shopBuy();
    this.toast(`卖出【${sold.name}】入账 ¥ ${sold.value.toLocaleString('zh-CN')}！`);
    this._commitProfile();
    return true;
  }

  sellAllStashLoot() {
    if (!this.profile.stashLoot.length) {
      this.toast('仓库里没有待变现的藏品哦！');
      return 0;
    }
    const total = this.profile.stashLoot.reduce((s, i) => s + i.value, 0);
    const count = this.profile.stashLoot.length;
    this.profile.stashLoot = [];
    this.profile.cash += total;
    sfx.receiptTick(true);
    this.toast(`一键变现 ${count} 件藏品，入账 ¥ ${total.toLocaleString('zh-CN')}！`);
    this._commitProfile();
    return total;
  }

  // ===================== 开始行动（搜打撤 / 无尽双模式） =====================
  startRun() {
    if (this.gameMode === 'endless') {
      this._startEndlessRun();
      return;
    }

    const sp = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
    const bagStat = getFacilityStat(this.profile, 'bag');
    const safeStat = getFacilityStat(this.profile, 'safe');
    const trainStat = getFacilityStat(this.profile, 'training');

    // Consume brought-in supplies from Warehouse Stash
    const bring = this.profile.bringSupplies;
    const stash = this.profile.stashSupplies;
    const takeSupply = (id) => {
      const n = Math.min(bring[id] || 0, stash[id] || 0);
      stash[id] = Math.max(0, (stash[id] || 0) - n);
      bring[id] = Math.min(bring[id] || 0, stash[id]);
      return n;
    };
    const broughtSoda = takeSupply('soda');
    const broughtMint = takeSupply('mint');
    const broughtVest = takeSupply('vest');
    const broughtKeycard = takeSupply('keycard');
    this._commitProfile();

    this.state = 'playing';
    this.runElapsed = 0;
    this.timeLeft = RUN_DURATION;
    this.alert = this.modeId === 'nianli' ? 0.14 : 0.06;
    this.kills = 0;
    this.parryCount = 0;
    this.extractAmbushTriggered = false;
    this.bossSpawned = false;
    this.waveBanner = null;
    this.lootProgress = 0;
    this.extractProgress = 0;
    this.vendingProgress = 0;
    this.shutterProgress = 0;
    this.activeTarget = null;
    this.slapCombo = 0;

    const chCfg = getCharacterById(this.profile.selectedChar || 'naiwa');
    this.maxBag = bagStat.value + (chCfg.bonusBagSlots || 0);
    this.maxSafe = safeStat.value;
    this.bag = [];
    this.safeItems = [];
    this.charms = [];
    this.consumables = { soda: broughtSoda, mint: broughtMint };
    this.keycards = broughtKeycard;

    this.player = this._makeDefaultPlayer();
    const p = this.player;
    p.x = sp.x;
    p.z = sp.z;
    p.maxHp = chCfg.baseHp + trainStat.hpBonus + (broughtVest > 0 ? 35 : 0);
    p.hp = this.player.maxHp;

    // Load actual Warehouse weapons WITH 3-slot tactical mods!
    this.weapons = BASE_WEAPONS.map((_, i) => createWeaponState(
      i,
      this.profile.equippedWeaponTiers[i] || 'common',
      Boolean(this.profile.unlockedWeapons[i]),
      1.0,
      this.profile.weaponMods?.[i] || null,
    ));
    this.weaponIndex = 0;
    this.player.weapon = this.weapons[0];

    this.juice.resetRun();
    this.juice.frenzy = 15; // Rebalanced starter frenzy (earned by skill!)
    this.arch.bakeAll(this.modeId);
    this._resetWorldProps();
    this._spawnInitialEnemies();
    this.camera.snapTo(this.player.x, this.player.z, false);

    sfx.ensure();
    sfx.startMusic(this.modeId);
    sfx.frogRibbit(true);

    this.dispatchEvent(new CustomEvent('run-start', { detail: { gameMode: 'extraction' } }));
    const modeInfo = RAID_MODES[this.modeId];
    this.toast(`战备空降 300m 摸鱼歪汇城！${modeInfo.name}（${modeInfo.tag}）· 5处室内空间已开放！`);
    this.emitHud();
  }

  // ===================== 无尽模式：层层挑战 + 层间商店 =====================
  _startEndlessRun() {
    this.state = 'playing';
    this.endlessFloor = 1;
    this.endlessGold = 120;
    this.endlessTotalScore = 0;
    this.endlessPerks = {};
    this.kills = 0;
    this.parryCount = 0;
    this.runElapsed = 0;
    this.alert = 0.25;
    this.maxBag = 6;
    this.maxSafe = 1;
    this.bag = [];
    this.safeItems = [];
    this.charms = [];
    this.keycards = 0;
    this.consumables = { soda: 1, mint: 1 };

    const chCfg = getCharacterById(this.profile.selectedChar || 'naiwa');
    this.player = this._makeDefaultPlayer();
    this.player.maxHp = chCfg.baseHp;
    this.player.hp = chCfg.baseHp;

    // Endless Mode ALWAYS starts with simple basic weapons (Bubble + Slap only; slots 3 & 4 must be bought!)
    this.weapons = BASE_WEAPONS.map((_, i) => createWeaponState(i, 'common', i < 2, 1.0));
    this.weaponIndex = 0;
    this.player.weapon = this.weapons[0];

    this.juice.resetRun();
    this.juice.frenzy = 15;
    this._setupEndlessFloor(1);

    sfx.ensure();
    sfx.startMusic(this.modeId);
    sfx.frogRibbit(true);

    this.dispatchEvent(new CustomEvent('run-start', { detail: { gameMode: 'endless' } }));
    this.emitHud();
  }

  _setupEndlessFloor(floor) {
    this.endlessFloor = floor;
    this.endlessFloorClearDelay = 0;
    this.endlessRerollCost = 40;
    const sector = ENDLESS_SECTORS[(floor - 1) % ENDLESS_SECTORS.length];
    this.endlessSector = sector;
    this.modeId = sector.mode;
    this.arch.bakeAll(this.modeId);
    this._resetWorldProps();

    const p = this.player;
    p.x = sector.spawnX;
    p.z = sector.spawnZ;
    p.y = 0;
    p.ultAirborne = false;
    p.reloadTimer = 0;
    p.slowedTimer = 0;
    p.invuln = 1.2;
    this.camera.snapTo(p.x, p.z, false);

    // Build escalating enemy squad for this floor
    this.enemies = [];
    this.hazardZones = [];
    const totalCount = 4 + floor * 2;
    const isBossFloor = floor % 3 === 0;
    const pool = floor === 1
      ? ['popup', 'popup', 'lag', 'clock']
      : floor === 2
        ? ['popup', 'lag', 'shield', 'clock', 'healer']
        : ['popup', 'lag', 'shield', 'healer', 'clock'];

    for (let i = 0; i < totalCount; i++) {
      const kind = pool[i % pool.length];
      const pos = this._pickEndlessSpawnPos(sector, p.x, p.z);
      const e = this._createEnemy(kind, pos.x, pos.z, floor);
      e.aggro = true;
    }

    if (isBossFloor) {
      const bossKind = floor % 6 === 0 ? 'stitch_king' : 'enforcer';
      const bPos = this._pickEndlessSpawnPos(sector, p.x, p.z);
      const boss = this._createEnemy(bossKind, bPos.x, bPos.z, floor);
      boss.aggro = true;
      this.waveBanner = {
        text: `第 ${floor} 层 BOSS 战 · ${boss.name}降临！`,
        timer: 4.2,
      };
      sfx.bossAlarm(bossKind === 'stitch_king');
      sfx.playMemeVoice('gaga', 0.85, 800);
    } else {
      this.waveBanner = { text: `第 ${floor} 层 · ${sector.name}（共 ${this.enemies.length} 只异常体）`, timer: 3.4 };
    }
    this.toast(`深入第 ${floor} 层【${sector.name}】：${sector.flavor}`);
  }

  _pickEndlessSpawnPos(sector, px, pz) {
    for (let tries = 0; tries < 24; tries++) {
      const x = sector.arenaX0 + 6 + Math.random() * (sector.arenaX1 - sector.arenaX0 - 12);
      const z = sector.arenaZ0 + 6 + Math.random() * (sector.arenaZ1 - sector.arenaZ0 - 12);
      if (Math.hypot(x - px, z - pz) > 16 && !pointHitsBuilding(x, z, 1.5)) {
        return { x, z };
      }
    }
    return resolveCircleBuildings(px + 18, pz - 12, 1.4);
  }

  _openEndlessShop() {
    this.state = 'shop';
    this._freezeRendered = false;
    this.cancelHoldActions();
    const clearBonus = 95 + this.endlessFloor * 38;
    const goldMult = 1 + (this.endlessPerks.gold_greed || 0) * 0.35;
    const gained = Math.round(clearBonus * goldMult);
    this.endlessGold += gained;
    this.endlessTotalScore += gained;
    sfx.floorClearFanfare();
    this._generateEndlessShopStock();
    this.dispatchEvent(new CustomEvent('endless-shop', {
      detail: {
        floor: this.endlessFloor,
        gold: this.endlessGold,
        clearBonus: gained,
        rerollCost: this.endlessRerollCost,
        weapons: this.weapons,
        stock: this.endlessShopStock,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        perks: this.endlessPerks,
      },
    }));
  }

  _generateEndlessShopStock() {
    // 3 random roguelike perks
    const shuffled = [...ENDLESS_PERK_POOL].sort(() => Math.random() - 0.5);
    const perks = shuffled.slice(0, 3).map((pk) => ({
      ...pk,
      price: Math.round(pk.price * (1 + (this.endlessFloor - 1) * 0.14)),
      sold: false,
    }));

    // Weapon unlock / upgrade offers
    const weaponOffers = this.weapons.map((wp, idx) => {
      if (!wp.unlocked) {
        return {
          idx,
          action: 'unlock',
          name: `解锁 ${wp.name}`,
          tierLabel: '普通',
          tierColor: RARITIES.common.color,
          price: idx === 2 ? 210 : 260,
          desc: wp.role,
          sold: false,
        };
      }
      const nextTier = getNextRarity(wp.tier);
      if (!nextTier) {
        return { idx, action: 'maxed', name: `${wp.name} (已满阶)`, tierLabel: '传说', tierColor: RARITIES.legendary.color, price: 0, desc: '已达最高传说金阶', sold: true };
      }
      const priceMap = { rare: 185, epic: 310, legendary: 490 };
      return {
        idx,
        action: 'upgrade',
        nextTier,
        name: `升级 ${wp.shortName} → ${RARITIES[nextTier].label}`,
        tierLabel: RARITIES[nextTier].label,
        tierColor: RARITIES[nextTier].color,
        price: priceMap[nextTier] || 220,
        desc: `伤害与射速全面跃升至${RARITIES[nextTier].label}阶！`,
        sold: false,
      };
    });

    this.endlessShopStock = {
      perks,
      weaponOffers,
      supplies: [
        { id: 'heal', name: '歪汇满血急救餐', price: 85 + this.endlessFloor * 12, desc: '立即回复 60% 生命值', sold: false },
        { id: 'soda', name: '冰镇快乐水 +1', price: 75, desc: '补充 1 瓶快乐水（回血+泡盾）', sold: false },
        { id: 'mint', name: '清凉薄荷糖 +1', price: 65, desc: '补充 1 颗薄荷糖（疾跑）', sold: false },
      ],
    };
  }

  buyEndlessOffer(category, key) {
    if (this.state !== 'shop' || !this.endlessShopStock) return false;
    if (category === 'weapon') {
      const offer = this.endlessShopStock.weaponOffers[Number(key)];
      if (!offer || offer.sold || this.endlessGold < offer.price) {
        if (offer && !offer.sold) this.toast('局内金币不足！');
        return false;
      }
      this.endlessGold -= offer.price;
      offer.sold = true;
      const magMult = 1 + (this.endlessPerks.mag_plus || 0) * 0.35;
      const newTier = offer.action === 'unlock' ? 'common' : offer.nextTier;
      this.weapons[offer.idx] = createWeaponState(offer.idx, newTier, true, magMult);
      // Endless upgraded weapons have infinite durability for the run!
      this.weapons[offer.idx].durability = Infinity;
      this.weapons[offer.idx].maxDurability = Infinity;
      this.player.weapon = this.weapons[this.weaponIndex];
      sfx.shopBuy();
      this.toast(`已购入【${offer.name}】！`);
    } else if (category === 'perk') {
      const pk = this.endlessShopStock.perks.find((x) => x.id === key);
      if (!pk || pk.sold || this.endlessGold < pk.price) {
        if (pk && !pk.sold) this.toast('局内金币不足！');
        return false;
      }
      this.endlessGold -= pk.price;
      pk.sold = true;
      this.endlessPerks[pk.id] = (this.endlessPerks[pk.id] || 0) + 1;
      if (pk.id === 'max_hp') {
        this.player.maxHp += 30;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
      } else if (pk.id === 'mag_plus') {
        const magMult = 1 + this.endlessPerks.mag_plus * 0.35;
        this.weapons.forEach((wp, i) => {
          if (wp.magSize > 0) {
            wp.maxAmmo = Math.max(1, Math.round(BASE_WEAPONS[i].magSize * magMult));
            wp.ammo = wp.maxAmmo;
          }
        });
      }
      sfx.shopBuy();
      this.toast(`获得强化【${pk.name}】！`);
    } else if (category === 'supply') {
      const sp = this.endlessShopStock.supplies.find((x) => x.id === key);
      if (!sp || sp.sold || this.endlessGold < sp.price) {
        if (sp && !sp.sold) this.toast('局内金币不足！');
        return false;
      }
      this.endlessGold -= sp.price;
      sp.sold = true;
      if (sp.id === 'heal') {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.6));
      } else {
        this.consumables[sp.id] = (this.consumables[sp.id] || 0) + 1;
      }
      sfx.shopBuy();
      this.toast(`已补给【${sp.name}】！`);
    }

    this.dispatchEvent(new CustomEvent('endless-shop-update', {
      detail: {
        floor: this.endlessFloor,
        gold: this.endlessGold,
        rerollCost: this.endlessRerollCost,
        weapons: this.weapons,
        stock: this.endlessShopStock,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        perks: this.endlessPerks,
      },
    }));
    this.emitHud();
    return true;
  }

  rerollEndlessShop() {
    if (this.state !== 'shop') return false;
    if (this.endlessGold < this.endlessRerollCost) {
      this.toast(`刷新需要 ¥ ${this.endlessRerollCost} 局内金币！`);
      return false;
    }
    this.endlessGold -= this.endlessRerollCost;
    this.endlessRerollCost += 30;
    const shuffled = [...ENDLESS_PERK_POOL].sort(() => Math.random() - 0.5);
    this.endlessShopStock.perks = shuffled.slice(0, 3).map((pk) => ({
      ...pk,
      price: Math.round(pk.price * (1 + (this.endlessFloor - 1) * 0.14)),
      sold: false,
    }));
    sfx.uiClick();
    this.dispatchEvent(new CustomEvent('endless-shop-update', {
      detail: {
        floor: this.endlessFloor,
        gold: this.endlessGold,
        rerollCost: this.endlessRerollCost,
        weapons: this.weapons,
        stock: this.endlessShopStock,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        perks: this.endlessPerks,
      },
    }));
    return true;
  }

  startNextEndlessFloor() {
    if (this.state !== 'shop') return;
    this.state = 'playing';
    this._setupEndlessFloor(this.endlessFloor + 1);
    this._lastTs = performance.now();
    this.emitHud();
  }

  cashOutEndless() {
    this._finishEndlessRun(true, `见好就收！你在第 ${this.endlessFloor} 层带着丰厚奖金圆满撤出深渊！`);
  }

  _finishEndlessRun(voluntary, copy) {
    this.state = 'result';
    this._freezeRendered = false;
    this.camera.setOverview(false);
    this.cancelHoldActions();
    sfx.stopMusic();

    const cleared = voluntary ? this.endlessFloor : Math.max(0, this.endlessFloor - 1);
    const shBonus = getSafehouseBonusMult([...this.collectedMuseum]);
    const rawPayout = Math.round((this.endlessTotalScore + this.endlessGold * 0.6) * 0.45) + cleared * 90;
    const warehousePayout = Math.round(rawPayout * shBonus.mult);
    this.profile.cash += warehousePayout;
    this.profile.runCount += 1;
    if (this.endlessFloor > (this.profile.bestEndlessFloor || 0)) {
      this.profile.bestEndlessFloor = this.endlessFloor;
    }
    this._recordBountyEvent('endless_floor', this.endlessFloor);
    this._commitProfile();

    if (voluntary || cleared >= 2) sfx.playMemeVoice('belly_laugh', 0.9, 500);
    else sfx.frogRibbit(false);

    this.dispatchEvent(new CustomEvent('result', {
      detail: {
        isEndless: true,
        floorReached: this.endlessFloor,
        success: voluntary || cleared >= 1,
        runNumber: this.profile.runCount,
        mode: { shortName: `无尽第${this.endlessFloor}层`, mult: 1.0 },
        copy,
        items: [],
        lost: [],
        safeItems: [],
        value: warehousePayout,
        kills: this.kills,
        parryCount: this.parryCount,
        maxCombo: this.juice.maxCombo,
        totalBank: this.profile.cash,
        bestValue: this.profile.bestValue,
        bestEndlessFloor: this.profile.bestEndlessFloor,
        newlyUnlocked: 0,
      },
    }));
  }

  // ===================== 敌人生成（支持无尽层数缩放 + 夜战双 Boss） =====================
  _spawnInitialEnemies() {
    this.enemies = [];
    const mode = RAID_MODES[this.modeId];
    for (const sp of ENEMY_SPAWNS) {
      const spawnKind = sp.kind === 'enforcer' && this.modeId === 'nianli' ? 'stitch_king' : sp.kind;
      this._createEnemy(spawnKind, sp.x, sp.z, 1);
    }
    const extras = [
      { kind: 'shield', x: 8, z: -6 },
      { kind: 'healer', x: -30, z: -12 },
      { kind: 'clock', x: 42, z: -8 },
    ];
    for (let i = 0; i < (mode.extraEnemies || 0) && i < extras.length; i++) {
      this._createEnemy(extras[i].kind, extras[i].x, extras[i].z, 1);
    }
  }

  _createEnemy(kind, x, z, floorScale = 1, opts = {}) {
    const isMini = typeof opts === 'boolean' ? opts : Boolean(opts.isMini);
    const isClone = typeof opts === 'object' ? Boolean(opts.isClone) : false;
    const ownerId = typeof opts === 'object' ? (opts.ownerId || null) : null;
    const tpl = ENEMY_TEMPLATES[kind] || ENEMY_TEMPLATES.popup;
    const modeMult = this.gameMode === 'extraction' && this.modeId === 'nianli' ? 1.15 : 1.0;
    const hpMult = modeMult * (1 + (floorScale - 1) * 0.18) * (isMini ? 0.36 : 1.0);
    const spdMult = 1 + Math.min(0.45, (floorScale - 1) * 0.045) + (isMini ? 0.16 : 0);
    const baseHp = isClone ? Math.round(34 * (1 + (floorScale - 1) * 0.12)) : Math.round(tpl.hp * hpMult);

    const e = {
      id: this.enemyIdSeq++,
      kind,
      name: isClone ? '缝合幻影分身' : isMini ? '贪吃负鼠崽' : tpl.name,
      isMini,
      isClone,
      ownerId,
      hasSplit: isMini,
      x,
      z,
      homeX: x,
      homeZ: z,
      facing: 0,
      hp: baseHp,
      maxHp: baseHp,
      speed: tpl.speed * spdMult,
      range: tpl.range,
      dmg: isClone ? 10 : Math.round(tpl.dmg * (1 + (floorScale - 1) * 0.08) * (isMini ? 0.65 : 1)),
      gold: isClone ? 0 : isMini ? 14 : tpl.gold,
      ranged: Boolean(tpl.ranged) || isClone,
      aoe: Boolean(tpl.aoe),
      clapper: Boolean(tpl.clapper),
      megaphone: Boolean(tpl.megaphone),
      elite: Boolean(tpl.elite) && !isClone,
      shielded: Boolean(tpl.shielded),
      healer: Boolean(tpl.healer),
      radius: isClone ? 1.15 : (tpl.elite ? 1.45 : isMini ? 0.68 : 1.0),
      cd: isClone ? 0.9 : (0.55 + Math.random() * 0.65),
      baseCd: tpl.cd,
      shotCount: 0,
      telegraph: 0,
      telegraphMax: 0.72,
      attackPoseTimer: 0,
      parryable: false,
      stunTimer: 0,
      poiseCd: 0,
      slowTimer: 0,
      wetCd: 0,
      hitFlash: 0,
      bubbleStacks: 0,
      blinkCd: 0,
      howlCd: 5.5 + Math.random() * 2.5,
      enragedTimer: 0,
      shieldBrokenTimer: 0,
      healTarget: null,
      healShellCd: 4.5,
      healShieldTimer: 0,
      // Possum thief M2 fields
      stolenItem: null,
      fleeTimer: 0,
      fleeTargetX: x,
      fleeTargetZ: z,
      // Luffa aunt M2 fields
      potMaxHp: tpl.potMaxHp || 0,
      potHp: tpl.potMaxHp || 0,
      potBroken: false,
      soupCd: 2.0 + Math.random() * 1.4,
      // Clapper M2 fields
      clapCount: 0,
      thirdClapWindup: false,
      embarrassedTimer: 0,
      // Megaphone M2 barrage fields
      burstLeft: 0,
      burstCd: 0,
      burstAngle: 0,
      // Shield guard bull-charge fields
      chargeCd: 3.4 + Math.random() * 1.4,
      chargeWindup: 0,
      chargeTimer: 0,
      chargeDx: 0,
      chargeDz: 0,
      chargeHitDone: false,
      // Dual Boss fields
      bossPhase2: false,
      bossPatternIdx: 0,
      summonedWorkforce: false,
      sniperCd: 5.0,
      sniperLockTimer: 0,
      sniperTx: 0,
      sniperTz: 0,
      cloneCd: 4.2,
      hasWatermarkTell: false,
      patrolAng: Math.random() * Math.PI * 2,
      aggro: false,
    };
    this.enemies.push(e);
    return e;
  }

  returnToMenu() {
    this.state = 'menu';
    this.camera.setOverview(false);
    sfx.stopMusic();
    this.juice.clearFloaters();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this._freezeRendered = false;
    this.cancelHoldActions();
    this.dispatchEvent(new CustomEvent('pause'));
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this._freezeRendered = false;
    this._lastTs = performance.now();
    this.dispatchEvent(new CustomEvent('resume'));
  }

  cancelHoldActions() {
    this.fireHeld = false;
    this.interactHeld = false;
    this.moveInput.x = 0;
    this.moveInput.y = 0;
  }

  setMove(ux, uy) {
    this.moveInput.x = ux;
    this.moveInput.y = uy;
  }

  setAimScreen(sx, sy) {
    if (this.state !== 'playing' || this.camera.overviewMode) return;
    this.aimWorld = this.camera.screenToWorld(sx, sy);
    this.lastMouseAimAt = this.elapsed;
  }

  setFireHeld(held) {
    const wasHeld = this.fireHeld;
    this.fireHeld = Boolean(held);
    if (held) {
      sfx.ensure();
      // Active Reload trigger when tapping Fire mid-reload!
      if (!wasHeld && this.state === 'playing' && this.player.reloadTimer > 0) {
        this._tryActiveReload();
      }
    }
  }

  setInteractHeld(held) {
    this.interactHeld = Boolean(held);
    if (held) {
      sfx.ensure();
      this._tryInstantInteract();
    }
  }

  manualReload() {
    if (this.state !== 'playing') return;
    const wp = this.weapons[this.weaponIndex];
    if (!wp || !wp.unlocked || wp.magSize <= 0 || wp.ammo >= wp.maxAmmo || this.player.reloadTimer > 0) return;
    this._beginReload(wp);
  }

  _beginReload(wp) {
    const trainBonus = this.gameMode === 'extraction' ? getFacilityStat(this.profile, 'training').reloadBonus : 0;
    const modBonus = wp.mod?.reloadSpeedAdd || 0;
    const perkBonus = (this.endlessPerks.reload_fast || 0) * 0.28;
    const speedMult = 1 + trainBonus + modBonus + perkBonus;
    this.player.reloadTotal = Math.max(0.42, wp.reloadSec / speedMult);
    this.player.reloadTimer = this.player.reloadTotal;
    this.player.reloadAttempted = false;
    sfx.reloadStart();
    this.emitHud();
  }

  _tryActiveReload() {
    const p = this.player;
    if (p.reloadTimer <= 0 || p.reloadTotal <= 0 || p.reloadAttempted) return;
    const wp = this.weapons[this.weaponIndex];
    const prog = 1 - p.reloadTimer / p.reloadTotal;
    const swBonus = wp?.mod?.sweetSpotBonus || 0;
    const swStart = Math.max(0.32, 0.48 - swBonus * 0.5);
    const swEnd = Math.min(0.90, 0.78 + swBonus * 0.5);
    p.reloadAttempted = true;
    if (prog >= swStart && prog <= swEnd) {
      // PERFECT ACTIVE RELOAD!
      const chCfg = getCharacterById(p.charId || 'naiwa');
      wp.ammo = wp.maxAmmo;
      p.reloadTimer = 0;
      p.overloadTimer = (3.2 + (wp.mod?.overloadDurAdd || 0)) * (chCfg.overloadDurMult || 1.0);
      p.squashX = 1.24;
      p.squashY = 0.82;
      sfx.activeReloadPerfect();
      this._recordBountyEvent('perfect_reload', 1);
      this._spawnRing(p.x, p.z, 2.5, '#FFD166', 0.25);
      const ovPct = Math.round((0.25 + (wp.mod?.overloadDmgBonus || 0)) * 100);
      this.juice.feedback('small', { x: p.x, y: 2.3, z: p.z }, this.camera, {
        callout: '完美换弹!', text: `过载 +${ovPct}%`, color: '#FFD166', isCrit: true,
      });
    } else {
      p.reloadTimer += 0.26;
      sfx.uiCardSnap(false);
      this.juice.spawnFloater({ x: p.x, y: 2.3, z: p.z }, this.camera, {
        callout: '换弹卡壳!', color: '#D64538', tier: 'small',
      });
    }
    this.emitHud();
  }

  // ===================== 经典互动动作 (Z 捧腹大笑 / X 疑问思考 / V 惊鸿一瞥) =====================
  triggerEmote(emoteId) {
    if (this.state !== 'playing') return false;
    const cfg = EMOTE_ACTIONS.find((e) => e.id === emoteId);
    if (!cfg) return false;
    const p = this.player;
    if ((p.emoteCds?.[emoteId] || 0) > 0) return false;

    const chCfg = getCharacterById(p.charId || 'naiwa');
    p.emoteState = emoteId;
    p.emoteTimer = cfg.duration;
    p.emoteCds[emoteId] = cfg.cooldown;
    p.idleSec = 0;
    p.squashX = 1.2;
    p.squashY = 0.85;

    if (emoteId === 'laugh') {
      p.laughTimer = cfg.duration;
      const gain = p.charId === 'naiwa' ? 14 : 8;
      this.juice.addFrenzy(gain);
      sfx.playMemeVoice(chCfg.voiceLaugh || 'belly_laugh', 0.88, 250);
      this._spawnRing(p.x, p.z, 5.5, '#FFD166', 0.35);
      this._spawnConfetti(p.x, p.z, 10, ['#FFD166', '#FFB608', '#FBF7EC']);
      for (const e of this.enemies) {
        if (Math.hypot(e.x - p.x, e.z - p.z) <= 14) e.aggro = true;
      }
      this.juice.feedback('small', { x: p.x, y: 2.5, z: p.z }, this.camera, {
        callout: '捧腹大笑!', text: `狂热 +${gain}%`, color: '#FFD166', isCrit: true,
      });
    } else if (emoteId === 'think') {
      p.thinkScanTimer = 1.8;
      sfx.uiCardSnap(true);
      // Naikang passive: 1KB Mental Pollution stuns nearby enemies!
      if (chCfg.thinkStunRadius > 0) {
        let stunned = 0;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - p.x, e.z - p.z) <= chCfg.thinkStunRadius) {
            e.stunTimer = Math.max(e.stunTimer, 1.55);
            e.telegraph = 0;
            e.parryable = false;
            stunned += 1;
            this.juice.spawnFloater({ x: e.x, y: 2.3, z: e.z }, this.camera, {
              callout: '1KB 死机!', color: '#1BC173', tier: 'small',
            });
          }
        }
        this._spawnRing(p.x, p.z, chCfg.thinkStunRadius, '#1BC173', 0.42);
        this.toast(stunned > 0 ? `奶康【精神污染】触发！震懵 ${stunned} 只异常体！` : '1KB 小脑扫描中…周围暂未发现贴脸怪');
      } else {
        // Scan nearest unopened high-value chest or vault within 38m!
        let best = null;
        let bestD = 38;
        for (const ch of this.chests) {
          if (ch.opened) continue;
          const d = Math.hypot(ch.x - p.x, ch.z - p.z);
          if (d < bestD && (ch.tier !== 'normal' || !best)) { bestD = d; best = ch; }
        }
        if (best) {
          const dirN = best.z < p.z - 4 ? '北' : best.z > p.z + 4 ? '南' : '';
          const dirE = best.x > p.x + 4 ? '东' : best.x < p.x - 4 ? '西' : '';
          this.toast(`疑问思考扫描：${dirE}${dirN || '附近'}约 ${Math.round(bestD)}m 处发现【${best.zone}】未开物资箱！`);
        } else {
          this.toast('1KB 小脑扫描完毕：附近宝箱已搜空，快去歪汇广场或撤离点！');
        }
      }
    } else if (emoteId === 'glimpse') {
      p.speedBoostTimer = Math.max(p.speedBoostTimer, 1.8);
      sfx.reflectShot();
      this._spawnImpactStar(p.x, p.z, 2.0, '#FF3B7F', null);
      for (const e of this.enemies) {
        const dx = e.x - p.x;
        const dz = e.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 6.8 && !e.elite) {
          const moved = resolveCircleBuildings(e.x + (dx / (dist || 1)) * 2.4, e.z + (dz / (dist || 1)) * 2.4, e.radius);
          e.x = moved.x;
          e.z = moved.z;
          e.stunTimer = Math.max(e.stunTimer, 0.55);
        }
      }
      this.juice.feedback('small', { x: p.x, y: 2.5, z: p.z }, this.camera, {
        callout: '惊鸿一瞥!', text: '移速 +18%', color: '#FF3B7F', isCrit: true,
      });
    }
    this.emitHud();
    return true;
  }

  setWeapon(idx) {
    if (idx < 0 || idx >= this.weapons.length || idx === this.weaponIndex) return;
    const targetWp = this.weapons[idx];
    if (!targetWp.unlocked) {
      this.toast(
        this.gameMode === 'endless'
          ? `【${targetWp.name}】未解锁！清完本层在层间商店购买！`
          : `【${targetWp.name}】未配备！先在大厅「军械库」购买或在局内高价箱摸出！`,
      );
      sfx.uiCardSnap(false);
      return;
    }
    this.weaponIndex = idx;
    this.player.weapon = targetWp;
    this.player.reloadTimer = 0; // cancel reload cleanly on quick-switch to melee slap!
    this.player.squashX = 1.2;
    this.player.squashY = 0.84;
    this.player.weaponSwapPop = 1.0;
    sfx.weaponSwapFoley(targetWp.id);
    this.dispatchEvent(new CustomEvent('weapon-swap', { detail: { index: idx, weapon: targetWp } }));
    this.emitHud();
  }

  cycleWeapon() {
    for (let step = 1; step <= this.weapons.length; step++) {
      const next = (this.weaponIndex + step) % this.weapons.length;
      if (this.weapons[next].unlocked) {
        this.setWeapon(next);
        return;
      }
    }
  }

  dash() {
    if (this.state !== 'playing') return;
    this.dashBuffer = 0.16;
    sfx.ensure();
  }

  triggerUltimate() {
    if (this.state !== 'playing') return;
    if (this.juice.frenzy < 100) {
      const hint = this.isTouchDevice ? '蓄满后点大招键轰全屏！' : '蓄满后按 Q 轰全屏！';
      this.toast(`狂热值 ${Math.floor(this.juice.frenzy)}% · 弹反/撞墙/击杀${hint}`);
      return;
    }
    this.ultBuffer = 0.18;
    sfx.ensure();
  }

  useConsumable(id) {
    if (this.state !== 'playing') return;
    const count = this.consumables[id] || 0;
    if (count <= 0) {
      this.toast(id === 'soda' ? '冰镇快乐水已用完！' : '清凉薄荷糖已用完！');
      return;
    }
    const cfg = CONSUMABLES[id];
    this.consumables[id] -= 1;
    sfx.drink();
    this.player.squashX = 1.24;
    this.player.squashY = 0.82;
    if (id === 'soda') {
      const healAmt = 32; // Rebalanced heal so health stays tense
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
      this.player.shieldTimer = cfg.shieldDuration;
      this.juice.feedback('small', { x: this.player.x, y: 2.2, z: this.player.z }, this.camera, {
        callout: '吸溜回血!', text: `+${healAmt} HP & 泡盾`, color: '#00C8EA',
      });
    } else {
      this.alert = Math.max(0.05, this.alert - cfg.alertReduce);
      this.player.speedBoostTimer = cfg.speedDuration;
      this.player.slowedTimer = 0; // Mint clears Lag slow debuff!
      this.juice.feedback('small', { x: this.player.x, y: 2.2, z: this.player.z }, this.camera, {
        callout: '透心凉解控!', text: '警戒 -25%', color: '#1F9D6D',
      });
    }
    this.emitHud();
  }

  lockItemToSafe(uid) {
    const idx = this.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return false;
    const picked = this.bag.splice(idx, 1)[0];
    if (this.safeItems.length >= this.maxSafe) {
      // Swap out cheapest safe item back to normal bag
      this.safeItems.sort((a, b) => a.value - b.value);
      const swapped = this.safeItems.shift();
      if (swapped) this.bag.push(swapped);
    }
    this.safeItems.push(picked);
    sfx.uiCardSnap(true);
    this.toast(`已将【${picked.name}】锁入护肚安全袋（${this.safeItems.length}/${this.maxSafe}）！`);
    this.emitHud();
    return true;
  }

  quickLockLatestToSafe() {
    if (!this.latestLootUid) return false;
    return this.lockItemToSafe(this.latestLootUid);
  }

  discardBagItem(uid) {
    const idx = this.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const [removed] = this.bag.splice(idx, 1);
    this.drops.push({
      id: `drop_${Date.now()}_${Math.random()}`,
      kind: 'loot',
      item: removed,
      x: this.player.x + (Math.random() - 0.5) * 1.6,
      z: this.player.z + (Math.random() - 0.5) * 1.6,
      rarity: removed.rarity,
      color: LOOT_RARITY_META[removed.rarity]?.color || '#1F9D6D',
      label: removed.name,
      pickupDelay: 1.4,
    });
    sfx.uiCardSnap(false);
    this.toast(`已丢下【${removed.name}】腾出背包格`);
    this.emitHud();
  }

  autoSecureBestLoot() {
    const all = [...this.bag, ...this.safeItems];
    if (!all.length) {
      this.toast('背包里还没有藏品可保护哦！');
      return;
    }
    all.sort((a, b) => b.value - a.value);
    this.safeItems = all.slice(0, this.maxSafe);
    this.bag = all.slice(this.maxSafe, this.maxSafe + this.maxBag);
    sfx.uiCardSnap(true);
    this.toast(`护肚袋已自动保护最贵的 ${this.safeItems.length} 件藏品！`);
    this.emitHud();
  }

  toast(msg) {
    this.dispatchEvent(new CustomEvent('toast', { detail: msg }));
  }

  emitHud() {
    this.dispatchEvent(new CustomEvent('hud', { detail: this.getStatus() }));
  }

  // ===================== 主循环 =====================
  _loop(ts) {
    this._raf = requestAnimationFrame((n) => this._loop(n));
    const minFrameMs = this.isMobileCoolMode() ? 15.8 : 0;
    if (minFrameMs > 0 && this._lastRenderTs && (ts - this._lastRenderTs) < minFrameMs) {
      return;
    }
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
    this.elapsed += rawDt;

    if (this.state === 'menu') {
      this._freezeRendered = false;
      const modalOpen = typeof document !== 'undefined'
        && (
          !document.getElementById('stash-screen')?.hidden
          || !document.getElementById('bestiary-screen')?.hidden
          || !document.getElementById('settings-screen')?.hidden
          || !document.getElementById('tutorial-screen')?.hidden
        );
      if (modalOpen) return;
      if (this.isMobileCoolMode()) {
        // Mobile Lobby Cool Mode: draw cleanly on resize/mode change & refresh gently at ~2.5fps max to prevent idle heat!
        if (!this._menuDirty && this._lastMenuDrawMs && ts - this._lastMenuDrawMs < 380) {
          return;
        }
      }
      this._menuDirty = false;
      const panX = Math.sin(this.elapsed * 0.22) * 24;
      const panZ = 4 + Math.cos(this.elapsed * 0.16) * 14;
      this._updateTraffic(rawDt);
      this.camera.update(rawDt, panX, panZ, 0, 0, null, 0);
      this.camera.zoom += (Math.max(8.2, this.camera.baseCombatZoom * 0.72) - this.camera.zoom) * (1 - Math.exp(-3 * rawDt));
      if (!this._lastMenuDrawMs || ts - this._lastMenuDrawMs >= 32) {
        this._lastMenuDrawMs = ts;
        this._lastRenderTs = ts;
        this._render(rawDt);
      }
      return;
    }

    if (this.state === 'paused' || this.state === 'shop' || this.state === 'result') {
      if (!this._freezeRendered) {
        this._freezeRendered = true;
        this._lastRenderTs = ts;
        this._render(0);
      }
      return;
    }
    this._freezeRendered = false;
    this._lastRenderTs = ts;

    const simDt = this.juice.step(rawDt, this.camera, true);
    if (simDt > 0) {
      this._stepGame(simDt);
    }

    const shake = this.juice.getCameraShakeOffset();
    this.camera.update(rawDt, this.player.x, this.player.z, Math.cos(this.player.facing), Math.sin(this.player.facing), shake, this.juice.zoomPunch);
    this.arch.updateBuildingFade(rawDt, this.camera, this.player.x, this.player.z);

    this._render(rawDt);

    this.hudTick += rawDt;
    if (this.hudTick >= 0.085) {
      this.hudTick = 0;
      this.emitHud();
    }
  }

  _stepGame(dt) {
    this.runElapsed += dt;
    if (this.gameMode === 'extraction') {
      this.timeLeft = Math.max(0, RUN_DURATION - this.runElapsed);
      if (this.timeLeft <= 0) {
        this._finishRun(false, '三分钟倒计时结束，没能及时踏上歪汇撤离点！');
        return;
      }
    }

    const p = this.player;
    const rec = 1 - Math.exp(-14 * dt);
    p.squashX += (1 - p.squashX) * rec;
    p.squashY += (1 - p.squashY) * rec;
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.parryFlash = Math.max(0, p.parryFlash - dt);
    p.laughTimer = Math.max(0, p.laughTimer - dt);
    if (p.emoteTimer > 0) {
      p.emoteTimer = Math.max(0, p.emoteTimer - dt);
      if (p.emoteTimer <= 0) p.emoteState = null;
    }
    p.thinkScanTimer = Math.max(0, p.thinkScanTimer - dt);
    p.wetTimer = Math.max(0, p.wetTimer - dt);
    for (const k of ['laugh', 'think', 'glimpse']) {
      p.emoteCds[k] = Math.max(0, (p.emoteCds[k] || 0) - dt);
    }
    p.attackAnim = Math.max(0, p.attackAnim - dt * 4.5);
    p.weaponSwapPop = Math.max(0, p.weaponSwapPop - dt * 5.2);
    p.overloadTimer = Math.max(0, p.overloadTimer - dt);
    p.slowedTimer = Math.max(0, p.slowedTimer - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    p.stealthTimer = Math.max(0, p.stealthTimer - dt);
    this.dashBuffer = Math.max(0, this.dashBuffer - dt);
    this.ultBuffer = Math.max(0, this.ultBuffer - dt);

    // Reload timer completion
    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        const wp = this.weapons[this.weaponIndex];
        if (wp && wp.magSize > 0) wp.ammo = wp.maxAmmo;
        sfx.uiClick();
      }
    }

    if (this.slapResetTimer > 0) {
      this.slapResetTimer -= dt;
      if (this.slapResetTimer <= 0) this.slapCombo = 0;
    }
    if (this.microStages.vending.shakeTimer > 0) {
      this.microStages.vending.shakeTimer = Math.max(0, this.microStages.vending.shakeTimer - dt);
    }
    if (this.waveBanner) {
      this.waveBanner.timer -= dt;
      if (this.waveBanner.timer <= 0) this.waveBanner = null;
    }

    // Consume Q Ultimate
    if (this.ultBuffer > 0 && !p.ultAirborne && this.juice.consumeFrenzy()) {
      this.ultBuffer = 0;
      this._startUltimate();
    }

    if (p.ultAirborne) {
      p.ultTimer += dt;
      const t = Math.min(1, p.ultTimer / ULTIMATE_CONFIG.leapDuration);
      p.x = p.ultOriginX + (p.ultTargetX - p.ultOriginX) * t;
      p.z = p.ultOriginZ + (p.ultTargetZ - p.ultOriginZ) * t;
      p.y = Math.sin(t * Math.PI) * 5.8;
      if (t >= 1) {
        p.ultAirborne = false;
        p.y = 0;
        this._executeUltimateSlam();
      }
      this._updateTraffic(dt);
      this._updateParticles(dt);
      return;
    }

    if (this.dashBuffer > 0 && p.dashCd <= 0) {
      this.dashBuffer = 0;
      this._executeDashOrParry();
    }

    const chCfg = getCharacterById(p.charId || 'naiwa');
    const rank = this.juice.getComboRank();
    const bagEncumbrance = this.hasCharm('magnet_pouch') ? 1.0 : Math.max(0.86, 1 - this.bag.length * 0.018);
    const boostMult = p.speedBoostTimer > 0 ? CONSUMABLES.mint.speedMult : 1.0;
    const perkSpd = 1 + (this.endlessPerks.speed_shoes || 0) * 0.15;
    const lagSlow = p.slowedTimer > 0 ? 0.56 : 1.0;
    const waterSlow = p.inWater ? 0.74 : 1.0;
    const baseSpeed = 10.6 * (chCfg.speedMult || 1.0) * rank.speedMult * bagEncumbrance * boostMult * perkSpd * lagSlow * waterSlow;

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashVx;
      p.vz = p.dashVz;
      p.moveSpeed = Math.hypot(p.vx, p.vz);
      this.dashGhostTick += dt;
      if (this.dashGhostTick >= 0.042) {
        this.dashGhostTick = 0;
        this.dashGhosts.push({ x: p.x, z: p.z, life: 0.24, maxLife: 0.24, color: this.hasCharm('mosaic_cloak') ? '#7D55D6' : chCfg.accentColor || '#FFB608' });
      }
      // Naidan passive: Bowling Ball Dash rams & shatters 403 Riot Shields!
      if (chCfg.dashBowling) {
        for (const e of [...this.enemies]) {
          if (p.dashHitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.z - p.z) <= p.radius + e.radius + 0.75) {
            p.dashHitIds.add(e.id);
            const len = Math.hypot(p.dashVx, p.dashVz) || 1;
            this._damageEnemy(e, 34, {
              kx: (p.dashVx / len) * 5.2,
              kz: (p.dashVz / len) * 5.2,
              stun: 1.4,
              tier: 'heavy',
              callout: '滚蛋撞飞!!',
              color: '#FFD166',
              breaksShield: true,
              pierceShield: true,
            });
          }
        }
      }
    } else {
      const dir = screenInputToWorldDir(this.moveInput.x, this.moveInput.y);
      p.vx = dir.x * baseSpeed;
      p.vz = dir.z * baseSpeed;
      p.moveSpeed = Math.hypot(p.vx, p.vz);
    }

    if (p.moveSpeed < 0.25 && !this.fireHeld && !this.interactHeld) p.idleSec += dt;
    else p.idleSec = 0;

    let nextX = p.x + p.vx * dt;
    let nextZ = p.z + p.vz * dt;
    // Soft sector clamp in Endless Mode so player fights inside the active district
    if (this.gameMode === 'endless' && this.endlessSector) {
      const s = this.endlessSector;
      nextX = Math.max(s.arenaX0, Math.min(s.arenaX1, nextX));
      nextZ = Math.max(s.arenaZ0, Math.min(s.arenaZ1, nextZ));
    }
    const res = resolveCircleBuildings(nextX, nextZ, p.radius);
    p.x = res.x;
    p.z = res.z;

    this._updateWeather(dt);

    // Tick street interactive props, trees, umbrellas & active bounce parabola
    for (const st of this.streetPropStates.values()) {
      if (st.cd > 0) st.cd = Math.max(0, st.cd - dt);
      if (st.activeTimer > 0) st.activeTimer = Math.max(0, st.activeTimer - dt);
      if (st.popTimer > 0) st.popTimer = Math.max(0, st.popTimer - dt);
    }
    for (let i = 0; i < this.treeStates.length; i++) {
      if (this.treeStates[i].shakeTimer > 0) this.treeStates[i].shakeTimer = Math.max(0, this.treeStates[i].shakeTimer - dt);
    }
    for (let i = 0; i < this.umbrellaStates.length; i++) {
      if (this.umbrellaStates[i].popTimer > 0) this.umbrellaStates[i].popTimer = Math.max(0, this.umbrellaStates[i].popTimer - dt);
    }
    if (!p.ultAirborne) {
      if (p.bounceTimer > 0) {
        p.bounceTimer = Math.max(0, p.bounceTimer - dt);
        const tB = 1 - p.bounceTimer / 0.62;
        p.y = p.bounceTimer > 0 ? Math.sin(Math.min(1, tB) * Math.PI) * 4.4 : 0;
      } else if (p.y > 0) {
        p.y = 0;
      }
      if (this.state === 'playing' && p.bounceTimer <= 0) {
        for (let i = 0; i < STREET_PROPS.length; i++) {
          const sp = STREET_PROPS[i];
          if (sp.kind !== 'bounce_pad') continue;
          const st = this.streetPropStates.get(sp.id);
          if (st && st.cd <= 0 && Math.hypot(sp.x - p.x, sp.z - p.z) <= 1.65) {
            this._triggerStreetProp(sp, st, false);
            break;
          }
        }
      }
    }

    // Interior entry / exit detection (5 enterable interiors)
    const insideB = getInteriorBuildingAt(p.x, p.z);
    const nextIntId = insideB ? insideB.id : null;
    if (nextIntId && nextIntId !== this.currentInteriorId) {
      this.toast(`已进入【${insideB.interior?.label || insideB.name}】室内 · 货架桌椅可挡弹并免疫落雷！`);
    }
    this.currentInteriorId = nextIntId;

    const nowInWater = Boolean(getWaterPoolAt(p.x, p.z));
    const inPuddle = !nowInWater && this._isInRainPuddle(p.x, p.z);
    if (nowInWater && !p.inWater) {
      sfx.poolSplash();
      this._spawnRing(p.x, p.z, 2.2, '#88ECFF', 0.38);
      this._spawnParticles(p.x, p.z, 8, '#88ECFF');
    } else if (inPuddle && p.moveSpeed > 2 && Math.random() < dt * 6) {
      this._spawnRing(p.x, p.z, 1.3, '#B8F2FF', 0.32);
      this._spawnParticles(p.x, p.z, 3, '#B8F2FF');
    }
    p.inWater = nowInWater;
    if (nowInWater || inPuddle) {
      p.wetTimer = 4.0;
      if (p.burnTimer > 0) {
        p.burnTimer = 0;
        p.burnTickCd = 0;
        this.juice.spawnFloater({ x: p.x, y: 2.3, z: p.z }, this.camera, {
          callout: nowInWater ? '池水灭火!' : '积水灭火!', color: '#00C8EA', tier: 'small',
        });
      }
      if (nowInWater && Math.random() < dt * 7 && p.moveSpeed > 1) {
        this._spawnRing(p.x, p.z, 1.8, '#FFFFFF', 0.42);
      }
    } else if (p.wetTimer > 0 && Math.random() < dt * 5) {
      this._spawnParticles(p.x, p.z, 1, '#88ECFF');
    }
    if (p.burnTimer > 0) {
      p.burnTimer = Math.max(0, p.burnTimer - dt);
      p.burnTickCd -= dt;
      if (p.burnTickCd <= 0) {
        p.burnTickCd = 0.78;
        this._damagePlayer(4, p.x, p.z, '滚烫丝瓜汤!');
      }
    }

    const lockedTarget = this._updateAutoLockTarget();
    const mouseAimFresh = (this.elapsed - this.lastMouseAimAt) < 0.45 && Boolean(this.aimWorld);
    const useLockAim = Boolean(lockedTarget && (this.isTouchDevice || !mouseAimFresh));
    const autoTarget = lockedTarget || this._findNearestEnemy(p.x, p.z, 18.5);
    if (useLockAim && (this.fireHeld || p.attackAnim > 0.05 || Math.hypot(lockedTarget.x - p.x, lockedTarget.z - p.z) <= 18)) {
      p.facing = Math.atan2(lockedTarget.z - p.z, lockedTarget.x - p.x);
    } else if ((this.fireHeld || p.attackAnim > 0.05) && this.aimWorld && !this.camera.overviewMode) {
      p.facing = Math.atan2(this.aimWorld.z - p.z, this.aimWorld.x - p.x);
    } else if ((this.fireHeld || p.attackAnim > 0.05) && autoTarget) {
      p.facing = Math.atan2(autoTarget.z - p.z, autoTarget.x - p.x);
    } else if (p.moveSpeed > 0.4) {
      p.facing = Math.atan2(p.vz, p.vx);
    } else if (this.aimWorld && !this.camera.overviewMode) {
      p.facing = Math.atan2(this.aimWorld.z - p.z, this.aimWorld.x - p.x);
    }

    if (this.fireHeld && p.fireCd <= 0 && p.reloadTimer <= 0 && !this.camera.overviewMode) {
      this._fireCurrentWeapon();
    }

    if (this.microStages.trafficTimer > 0) {
      this.microStages.trafficTimer -= dt;
      if (this.microStages.trafficTimer <= 0) this.microStages.trafficMode = 'normal';
    }
    this._updateTraffic(dt);

    const duck = this.microStages.duck;
    if (duck.summoned && !duck.docked) {
      const dx = duck.dockX - duck.x;
      const dz = duck.dockZ - duck.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.6) {
        duck.x = duck.dockX;
        duck.z = duck.dockZ;
        duck.docked = true;
        sfx.rubberDuckHonk();
        this.toast(this.isTouchDevice ? '巨型小黄鸭靠岸啦！点互动领鸭背紫箱！' : '巨型小黄鸭靠岸啦！快按 E 领取鸭背紫箱！');
      } else {
        duck.x += (dx / dist) * 6.5 * dt;
        duck.z += (dz / dist) * 6.5 * dt;
      }
    }

    this._updateEnemies(dt);
    this._updateProjectiles(dt);
    this._updateSlowZones(dt);
    this._updateHazardZones(dt);
    this._updateDrops(dt);
    this._updateInteract(dt);
    this._updateParticles(dt);

    // Extraction Mode Boss alert trigger (996 Clock by day/rain, Stitch King by Night Raid!)
    if (this.gameMode === 'extraction' && this.alert >= 0.72 && !this.bossSpawned) {
      this.bossSpawned = true;
      const bossKind = this.modeId === 'nianli' ? 'stitch_king' : 'enforcer';
      if (!this.enemies.some((e) => e.kind === bossKind && !e.isClone)) {
        const b = this._createEnemy(bossKind, 17, -24, 1);
        b.aggro = true;
      }
      this.waveBanner = {
        text: bossKind === 'stitch_king'
          ? '高警戒夜袭 · 开源缝合怪王携分身降临！'
          : '高警戒警告 · 996 画饼大闹钟全城追击中！',
        timer: 4.5,
      };
      sfx.bossAlarm(bossKind === 'stitch_king');
      sfx.playMemeVoice('gaga', 0.8, 2500);
    }

    // Endless Mode floor-clear detection
    if (this.gameMode === 'endless' && this.enemies.length === 0) {
      this.endlessFloorClearDelay += dt;
      if (this.endlessFloorClearDelay >= 0.85) {
        this._openEndlessShop();
        return;
      }
    }

    const nearbyThreats = this.enemies.filter((e) => Math.hypot(e.x - p.x, e.z - p.z) < 22).length;
    sfx.setCombatIntensity(Math.min(1, this.alert * 0.65 + nearbyThreats * 0.14 + (this.juice.combo > 4 ? 0.25 : 0)));
  }

  // ===================== 武器开火（含弹匣、三槽改装与过载伤害加成） =====================
  _getDamageMult(wp = this.weapons[this.weaponIndex]) {
    const ovBonus = 0.25 + (wp?.mod?.overloadDmgBonus || 0);
    const overload = this.player.overloadTimer > 0 ? (1 + ovBonus) : 1.0;
    const perkDmg = 1 + (this.endlessPerks.dmg_up || 0) * 0.20;
    return overload * perkDmg;
  }

  _fireCurrentWeapon() {
    const p = this.player;
    const wp = this.weapons[this.weaponIndex];
    if (!wp || !wp.unlocked) return;

    // Magazine check -> trigger reload cleanly if dry
    if (wp.magSize > 0) {
      if (wp.ammo <= 0) {
        this._beginReload(wp);
        return;
      }
      wp.ammo -= 1;
    }

    const locked = this.getLockedEnemy();
    const mouseFresh = (this.elapsed - this.lastMouseAimAt) < 0.45 && Boolean(this.aimWorld);
    if (locked && (this.isTouchDevice || !mouseFresh)) {
      p.facing = Math.atan2(locked.z - p.z, locked.x - p.x);
    }

    const rank = this.juice.getComboRank();
    p.fireCd = wp.effectiveCooldown / rank.fireMult;
    p.attackAnim = 1.0;
    p.squashX = 1.15;
    p.squashY = 0.88;

    const dirX = Math.cos(p.facing);
    const dirZ = Math.sin(p.facing);
    const dmgMult = this._getDamageMult(wp);
    const range = wp.effectiveRange || wp.range;

    if (wp.id === 'bubble_pistol') {
      sfx.bubble();
      this._spawnPlayerBullet(wp, p.x + dirX * 1.1, p.z + dirZ * 1.1, dirX, dirZ, dmgMult);
      this._spawnParticles(p.x + dirX * 0.7 - dirZ * 0.4, p.z + dirZ * 0.7 + dirX * 0.4, 2, '#8BF3FF');
      if (wp.tier === 'epic' || wp.tier === 'legendary') {
        for (const off of [-0.14, 0.14]) {
          const a = p.facing + off;
          this._spawnPlayerBullet(wp, p.x + Math.cos(a), p.z + Math.sin(a), Math.cos(a), Math.sin(a), dmgMult * 0.7);
        }
      }
    } else if (wp.id === 'mega_slap') {
      this._fireMegaSlap(wp, dirX, dirZ, dmgMult);
    } else if (wp.id === 'glitch_beam') {
      sfx.beam();
      this.projectiles.push({
        team: 'player',
        kind: 'beam',
        x: p.x + dirX * 1.2,
        z: p.z + dirZ * 1.2,
        vx: dirX * wp.speed,
        vz: dirZ * wp.speed,
        life: range / wp.speed,
        dmg: Math.round(wp.effectiveDamage * dmgMult),
        radius: wp.radius,
        color: wp.color,
        pierce: true,
        pierceShield: true,
        hitIds: new Set(),
        trail: [{ x: p.x + dirX * 1.2, z: p.z + dirZ * 1.2 }],
        wp,
      });
    } else if (wp.id === 'lychee_mortar') {
      sfx.slurpPop();
      const maxMortar = range * (wp.mod?.rangeMult || 1);
      const targetDist = locked && (this.isTouchDevice || !mouseFresh)
        ? Math.min(maxMortar, Math.max(2.5, Math.hypot(locked.x - p.x, locked.z - p.z)))
        : Math.min(range, 11.5 * (wp.mod?.rangeMult || 1));
      this.projectiles.push({
        team: 'player',
        kind: 'mortar',
        x: p.x + dirX * 0.9,
        y: 1.4,
        z: p.z + dirZ * 0.9,
        startX: p.x,
        startZ: p.z,
        tx: p.x + dirX * targetDist,
        tz: p.z + dirZ * targetDist,
        t: 0,
        dur: 0.52,
        dmg: Math.round(wp.effectiveDamage * dmgMult),
        color: '#D64538',
        wp,
      });
    }

    // Auto-start reload as soon as last round leaves the magazine
    if (wp.magSize > 0 && wp.ammo <= 0) {
      this._beginReload(wp);
    }

    if (Number.isFinite(wp.durability)) {
      wp.durability -= 1;
      if (wp.durability <= 0) {
        this.weapons[this.weaponIndex] = createWeaponState(
          this.weaponIndex,
          'rare',
          true,
          1.0,
          this.gameMode === 'extraction' ? this.profile.weaponMods?.[this.weaponIndex] : null,
        );
        this.player.weapon = this.weapons[this.weaponIndex];
        this.toast(`【${wp.name}】高阶耐久耗尽，回落为精良级！`);
      }
    }
  }

  _spawnPlayerBullet(wp, x, z, dx, dz, dmgScale = 1) {
    const range = wp.effectiveRange || wp.range;
    this.projectiles.push({
      team: 'player',
      kind: 'bubble',
      x,
      z,
      vx: dx * wp.speed,
      vz: dz * wp.speed,
      life: range / wp.speed,
      dmg: Math.max(1, Math.round(wp.effectiveDamage * dmgScale)),
      radius: wp.radius,
      color: this.player.overloadTimer > 0 ? '#FFD166' : wp.tier === 'legendary' ? '#FFD166' : wp.color,
      pierceShield: false,
      wp,
    });
  }

  _fireMegaSlap(wp, dirX, dirZ, dmgMult = 1) {
    const p = this.player;
    this.slapCombo = (this.slapCombo % 3) + 1;
    p.slapCombo = this.slapCombo;
    this.slapResetTimer = 1.3;
    const isFinisher = this.slapCombo === 3;
    const baseRange = wp.effectiveRange || wp.range;
    const range = baseRange * (isFinisher ? wp.finisherRangeMult : 1);
    const halfArc = ((wp.arcDeg * Math.PI) / 180) * 0.5;
    const dmg = Math.round(wp.effectiveDamage * dmgMult * (isFinisher ? wp.finisherDmgMult : 1));

    sfx.slap();
    this._spawnRing(p.x + dirX * 2.2, p.z + dirZ * 2.2, range * 0.72, isFinisher ? '#FFD166' : '#FFB608', 0.22);
    this.slapArcs.push({ x: p.x, z: p.z, facing: p.facing, range, isFinisher, age: 0, dur: isFinisher ? 0.26 : 0.19 });

    const sh = this.microStages.shutter;
    if (this.gameMode === 'extraction' && !sh.opened && Math.hypot(sh.x - p.x, sh.z - p.z) <= range + 1.5) {
      sh.hitsLeft -= 1;
      sfx.vendingBang();
      this.juice.feedback('medium', { x: sh.x, y: 2.2, z: sh.z }, this.camera, {
        callout: sh.hitsLeft <= 0 ? '拍飞卷帘门!' : '咣当!', text: sh.hitsLeft > 0 ? `还差 ${sh.hitsLeft} 掌` : '暗库大开!', color: '#FFD166',
      });
      if (sh.hitsLeft <= 0) this._openArcadeShutter();
    }
    // Slapping the giant gacha machine inside the blind-box shop triggers it too!
    for (const pr of INDOOR_PROPS) {
      if (pr.kind === 'gacha_machine' && Math.hypot(pr.x - p.x, pr.z - p.z) <= range + 1.2) {
        const st = this.indoorPropStates.get(pr.id);
        if (st && st.usesLeft > 0) this._triggerIndoorProp(pr);
      }
    }
    this._hitWorldPropsInRadius(p.x + dirX * 1.4, p.z + dirZ * 1.4, range, true);

    const reflectBonus = 1 + (this.endlessPerks.parry_god || 0) * 0.45;
    for (const proj of this.projectiles) {
      if (proj.team !== 'enemy') continue;
      if (Math.hypot(proj.x - p.x, proj.z - p.z) <= range + 1.2) {
        proj.team = 'player';
        proj.reflected = true;
        proj.pierceShield = true;
        if (proj.kind === 'text_bullet') {
          proj.reflectedText = true;
          proj.text = '反骂回去!';
        }
        proj.vx = -proj.vx * 1.75;
        proj.vz = -proj.vz * 1.75;
        proj.dmg = Math.round(Math.max(44, wp.effectiveDamage * 2.2) * reflectBonus);
        proj.color = '#FFD166';
        proj.life = 1.4;
        sfx.reflectShot();
        this.juice.registerCombo(2, 14 * (1 + (this.endlessPerks.parry_god || 0)));
        this.juice.feedback('heavy', { x: proj.x, y: 1.8, z: proj.z }, this.camera, {
          callout: proj.kind === 'text_bullet' ? '反喷棒球!' : '棒球反弹!', text: 'HOME RUN!', color: '#FFD166', isCrit: true,
        });
      }
    }

    let hitAny = false;
    for (const e of [...this.enemies]) {
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + e.radius) continue;
      const dot = (dx * dirX + dz * dirZ) / (dist || 1);
      if (dot < Math.cos(halfArc) && dist > 2.2) continue;

      hitAny = true;
      let extraCallout = isFinisher ? '嘎嘎大耳光!' : '';
      let extraStun = (wp.effectiveStun || wp.stun) + (wp.tier === 'epic' || wp.tier === 'legendary' ? wp.epicStunBonus : 0);
      if (e.kind === 'clock' && e.thirdClapWindup) {
        e.thirdClapWindup = false;
        e.telegraph = 0;
        e.parryable = false;
        e.clapCount = 0;
        e.embarrassedTimer = 3.4;
        extraStun = Math.max(extraStun, 2.4);
        extraCallout = '打断捧哏 · 社死!';
      }
      const kb = (wp.effectiveKnockback || wp.knockback) * (isFinisher ? 1.55 : 1.0);
      this._damageEnemy(e, dmg, {
        kx: (dx / (dist || 1)) * kb,
        kz: (dz / (dist || 1)) * kb,
        stun: extraStun,
        tier: isFinisher ? 'heavy' : 'medium',
        callout: extraCallout,
        color: '#FFB608',
        srcX: p.x,
        srcZ: p.z,
        breaksShield: isFinisher,
        sourceWeapon: wp,
      });
    }
    if (hitAny && isFinisher) p.laughTimer = 0.65;
  }

  // ===================== 闪身与肚皮弹反 =====================
  _executeDashOrParry() {
    const p = this.player;
    const chCfg = getCharacterById(p.charId || 'naiwa');
    const mode = RAID_MODES[this.modeId];
    const cdMult = Math.max(0.5, 1 - (this.endlessPerks.speed_shoes || 0) * 0.2);
    const detectR = PARRY_CONFIG.detectRadius * (chCfg.parryRadiusMult || 1.0);

    const parryEnemies = this.enemies.filter(
      (e) => (e.parryable || (e.sniperLockTimer > 0 && e.sniperLockTimer <= 0.36))
        && Math.hypot(e.x - p.x, e.z - p.z) <= (e.sniperLockTimer > 0 ? 18 : detectR + e.radius),
    );
    const parryBullets = this.projectiles.filter(
      (b) => b.team === 'enemy' && Math.hypot(b.x - p.x, b.z - p.z) <= detectR,
    );

    if (parryEnemies.length > 0 || parryBullets.length > 0) {
      this.parryCount += 1;
      this._recordBountyEvent('parry', 1);
      p.parryFlash = 0.34;
      p.laughTimer = 0.9;
      p.invuln = 0.55;
      p.dashCd = 0.95 * cdMult * (1 - PARRY_CONFIG.cdRefundRatio);
      p.squashX = 1.38;
      p.squashY = 0.74;

      const parryMult = 1 + (this.endlessPerks.parry_god || 0) * 0.45;
      sfx.parryDuang();
      this._spawnRing(p.x, p.z, PARRY_CONFIG.shockRadius, '#FFD166', 0.35);
      this._spawnRing(p.x, p.z, PARRY_CONFIG.shockRadius * 0.65, '#FBF7EC', 0.25);
      this._spawnImpactStar(p.x, p.z, 2.2, '#FFD166', null);
      this._spawnConfetti(p.x, p.z, 14, ['#FFD166', '#FFB608', '#FBF7EC']);
      this.juice.triggerSpeedlines('#FFD166', 0.24);
      this.juice.registerCombo(3, 24 * (1 + (this.endlessPerks.parry_god || 0)));
      this.juice.feedback('heavy', { x: p.x, y: 2.4, z: p.z }, this.camera, {
        callout: '肚皮弹反 DUANG!', text: '完美反制!', color: '#FFD166', isCrit: true,
      });

      for (const b of parryBullets) {
        b.team = 'player';
        b.reflected = true;
        b.pierceShield = true;
        if (b.kind === 'text_bullet') {
          b.reflectedText = true;
          b.text = '弹你一嘴!';
        }
        b.vx = -b.vx * 1.9;
        b.vz = -b.vz * 1.9;
        b.dmg = Math.round(48 * parryMult);
        b.color = '#FFD166';
        b.life = 1.5;
      }

      for (const e of [...this.enemies]) {
        const dist = Math.hypot(e.x - p.x, e.z - p.z);
        const sniperParry = e.sniperLockTimer > 0 && e.sniperLockTimer <= 0.36;
        if (dist <= PARRY_CONFIG.shockRadius + e.radius || sniperParry) {
          const pct = e.elite ? PARRY_CONFIG.eliteHpPercent : PARRY_CONFIG.normalHpPercent;
          const dmg = Math.round(Math.max(32, e.maxHp * pct) * parryMult);
          const nx = (e.x - p.x) / (dist || 1);
          const nz = (e.z - p.z) / (dist || 1);
          const wasClap3 = e.kind === 'clock' && e.thirdClapWindup;
          const wasCharge = e.kind === 'shield' && (e.chargeWindup > 0 || e.chargeTimer > 0);
          e.telegraph = 0;
          e.parryable = false;
          e.sniperLockTimer = 0;
          e.thirdClapWindup = false;
          e.chargeWindup = 0;
          e.chargeTimer = 0;
          if (wasClap3) {
            e.clapCount = 0;
            e.embarrassedTimer = 3.4;
          }
          this._damageEnemy(e, dmg, {
            kx: nx * PARRY_CONFIG.knockback,
            kz: nz * PARRY_CONFIG.knockback,
            stun: PARRY_CONFIG.stunDuration,
            tier: 'heavy',
            callout: sniperParry ? '激光反杀!' : wasClap3 ? '打断捧哏 · 社死!' : wasCharge ? '弹反撞牛!' : '弹反破防!',
            color: '#FFD166',
            breaksShield: true,
            pierceShield: true,
            isParryFinish: true,
          });
        }
      }
      this.emitHud();
      return;
    }

    const dir = screenInputToWorldDir(this.moveInput.x, this.moveInput.y);
    const dx = Math.hypot(dir.x, dir.z) > 0.1 ? dir.x : Math.cos(p.facing);
    const dz = Math.hypot(dir.x, dir.z) > 0.1 ? dir.z : Math.sin(p.facing);
    const dashSpeed = 24.5 * (mode.dashDistMult || 1.0);
    p.dashTimer = 0.19;
    p.dashCd = 0.94 * cdMult;
    p.invuln = 0.25;
    p.dashVx = dx * dashSpeed;
    p.dashVz = dz * dashSpeed;
    p.dashHitIds = new Set();
    p.squashX = 1.28;
    p.squashY = 0.78;
    // Near-miss dodge triggers signature "惊鸿一瞥" glance!
    if (this.projectiles.some((b) => b.team === 'enemy' && Math.hypot(b.x - p.x, b.z - p.z) < 7.5)) {
      p.emoteState = 'glimpse';
      p.emoteTimer = 0.65;
    }
    if (this.hasCharm('mosaic_cloak')) p.stealthTimer = 2.5;
    sfx.frogRibbit(false);
    this._spawnParticles(p.x, p.z, 6, '#FBF7EC');
  }

  // ===================== Q 键大招【嘎嘎千斤坠】 =====================
  _startUltimate() {
    const p = this.player;
    const nearest = this._findNearestEnemy(p.x, p.z, 13.5);
    const tx = nearest ? nearest.x : p.x + Math.cos(p.facing) * 5.2;
    const tz = nearest ? nearest.z : p.z + Math.sin(p.facing) * 5.2;
    const clamped = resolveCircleBuildings(tx, tz, p.radius);
    p.ultAirborne = true;
    p.ultTimer = 0;
    p.ultOriginX = p.x;
    p.ultOriginZ = p.z;
    p.ultTargetX = clamped.x;
    p.ultTargetZ = clamped.z;
    p.invuln = 0.8;
    sfx.cartoonBoing();
  }

  _executeUltimateSlam() {
    const p = this.player;
    p.squashX = 1.5;
    p.squashY = 0.62;
    p.laughTimer = 1.4;
    p.hp = Math.min(p.maxHp, p.hp + ULTIMATE_CONFIG.healAmount);

    sfx.ultimateSlam();
    this._spawnRing(p.x, p.z, ULTIMATE_CONFIG.radius, '#FFD166', 0.45);
    this._spawnRing(p.x, p.z, ULTIMATE_CONFIG.radius * 0.72, '#D64538', 0.34);
    this._spawnImpactStar(p.x, p.z, 3.1, '#FFD166', null);
    this._spawnConfetti(p.x, p.z, 26, ['#FFD166', '#FFB608', '#D64538', '#1F9D6D', '#FBF7EC']);
    this._spawnParticles(p.x, p.z, 24, '#FFB608');
    this.juice.triggerSpeedlines('#FFB608', 0.3);
    this.juice.feedback('ultimate', { x: p.x, y: 2.5, z: p.z }, this.camera, {
      callout: '嘎嘎千斤坠!!', text: `+${ULTIMATE_CONFIG.healAmount} HP`, color: '#FFD166', isCrit: true,
    });

    this.projectiles = this.projectiles.filter(
      (b) => b.team !== 'enemy' || Math.hypot(b.x - p.x, b.z - p.z) > ULTIMATE_CONFIG.radius + 1.5,
    );

    let ultHits = 0;
    for (const e of [...this.enemies]) {
      const dist = Math.hypot(e.x - p.x, e.z - p.z);
      if (dist <= ULTIMATE_CONFIG.radius + e.radius) {
        ultHits += 1;
        const dmg = ULTIMATE_CONFIG.baseDamage + (e.elite ? Math.round(e.maxHp * ULTIMATE_CONFIG.eliteMaxHpBonus) : 0);
        this._damageEnemy(e, dmg, {
          kx: ((e.x - p.x) / (dist || 1)) * ULTIMATE_CONFIG.knockback,
          kz: ((e.z - p.z) / (dist || 1)) * ULTIMATE_CONFIG.knockback,
          stun: ULTIMATE_CONFIG.stunDuration,
          tier: 'heavy',
          callout: '泰山压蛙!',
          color: '#FFD166',
          breaksShield: true,
          pierceShield: true,
        });
      }
    }
    if (ultHits > 0) this._recordBountyEvent('ult_hit', ultHits);
    if (this.gameMode === 'extraction' && !this.microStages.shutter.opened && Math.hypot(this.microStages.shutter.x - p.x, this.microStages.shutter.z - p.z) <= ULTIMATE_CONFIG.radius + 1.5) {
      this._openArcadeShutter();
    }
    this.emitHud();
  }

  // ===================== 敌人受击（盾牌格挡/破盾/改枪暴击/汤锅炸裂/社死易伤/负鼠掉赃物/盗版水印全碎） =====================
  _damageEnemy(e, dmg, {
    kx = 0, kz = 0, stun = 0, tier = 'small', callout = '', color = '#FBF7EC',
    fromTraffic = false, srcX = null, srcZ = null, pierceShield = false, breaksShield = false, isParryFinish = false,
    isReflectedText = false, sourceWeapon = null,
  } = {}) {
    if (e.hp <= 0) return;
    this.foundBestiary.add(e.kind);
    this._commitProfile();

    const mod = sourceWeapon?.mod || null;
    let extraCallout = callout;
    let totalDmg = dmg;
    const waxBreak = mod?.shieldBypass > 0 && Math.random() < 0.24;

    // 1. Frontal Shield Block (403 Shield Guard OR Clapper 3rd-clap windup shield!)
    const clapperGuarding = e.kind === 'clock' && e.thirdClapWindup && !breaksShield && !pierceShield;
    if ((e.shielded && e.shieldBrokenTimer <= 0) || clapperGuarding) {
      if (breaksShield || waxBreak) {
        if (e.shielded) {
          e.shieldBrokenTimer = 6.5;
          sfx.shieldBreak();
          this._recordBountyEvent('shield_break', 1);
          this._spawnConfetti(e.x, e.z, 12, ['#4E667A', '#FFD166', '#8BF3FF']);
        }
        e.stunTimer = Math.max(e.stunTimer, 2.0);
        e.poiseCd = 0;
        extraCallout = waxBreak && !breaksShield ? '涂蜡撬盾!' : '破盾击飞!';
        color = '#FFD166';
        tier = 'heavy';
      } else if (!pierceShield && srcX !== null && srcZ !== null) {
        const toSrcAng = Math.atan2(srcZ - e.z, srcX - e.x);
        const angDiff = Math.abs(Math.atan2(Math.sin(toSrcAng - e.facing), Math.cos(toSrcAng - e.facing)));
        if (angDiff < 1.32) {
          const passRatio = clapperGuarding ? 0.35 : Math.min(0.85, 0.2 + (mod?.shieldBypass || 0));
          const chip = Math.max(1, Math.round(dmg * passRatio));
          e.hp -= chip;
          e.hitFlash = 0.08;
          e.aggro = true;
          sfx.shieldClang();
          this._spawnParticles(e.x + Math.cos(e.facing) * 0.9, e.z + Math.sin(e.facing) * 0.9, 5, '#FFD166');
          this.juice.spawnFloater({ x: e.x, y: 2.1, z: e.z }, this.camera, {
            callout: clapperGuarding ? '敷衍挡弹!' : (mod?.shieldBypass ? '涂蜡穿盾!' : '403拒收!'),
            text: `-${chip}`, color: '#8BF3FF', tier: 'small',
          });
          if (e.hp <= 0) this._killEnemy(e, sourceWeapon);
          return;
        }
      }
    }

    // 1.5 Core Mod: 爆裂啵啵核喜剧暴击 + 捧哏怪社死易伤 ×1.6 + 急哭大喇叭反喷 ×2.6 + 吸管炮对湿身感电 ×1.5
    if (sourceWeapon?.id === 'glitch_beam' && ((e.wetTimer || 0) > 0 || getWaterPoolAt(e.x, e.z) || this._isInRainPuddle(e.x, e.z))) {
      totalDmg = Math.round(totalDmg * 1.5);
      if (!extraCallout) extraCallout = '湿身感电×1.5!';
      color = '#00E5FF';
      if (tier === 'small') tier = 'medium';
    }
    if (mod?.critChance > 0 && Math.random() < mod.critChance) {
      totalDmg = Math.round(totalDmg * 1.55);
      if (!extraCallout) extraCallout = '喜剧暴击!';
      color = '#FFD166';
      if (tier === 'small') tier = 'medium';
    }
    if (e.embarrassedTimer > 0) {
      totalDmg = Math.round(totalDmg * 1.6);
      if (!extraCallout) extraCallout = '社死暴击!';
      color = '#FF8FA8';
      if (tier === 'small') tier = 'medium';
    }
    if (isReflectedText && e.kind === 'lag') {
      totalDmg = Math.round(totalDmg * 2.6);
      extraCallout = '反喷破防!!';
      color = '#FFD166';
      tier = 'heavy';
    }

    // 2. Healer protective shell reduces incoming damage by 45%
    if (e.healShieldTimer > 0 && !pierceShield) {
      totalDmg = Math.max(1, Math.round(totalDmg * 0.55));
    }

    e.hp -= totalDmg;
    e.hitFlash = 0.14;
    e.aggro = true;

    // 2.5 Luffa Aunt Ceramic Soup Pot Break -> AoE Stun Counterplay!
    if (e.kind === 'healer' && !e.potBroken && e.potMaxHp > 0) {
      e.potHp -= totalDmg;
      if (e.potHp <= 0) {
        e.potHp = 0;
        e.potBroken = true;
        e.healTarget = null;
        sfx.soupSplash(true);
        this._spawnRing(e.x, e.z, 5.5, '#2EE6A6', 0.42);
        this._spawnConfetti(e.x, e.z, 16, ['#2EE6A6', '#A6FFE0', '#FBF7EC']);
        for (const ally of this.enemies) {
          if (Math.hypot(ally.x - e.x, ally.z - e.z) <= 5.5) {
            ally.stunTimer = Math.max(ally.stunTimer, ally.id === e.id ? 2.4 : 1.9);
            ally.telegraph = 0;
            ally.parryable = false;
          }
        }
        this.juice.feedback('heavy', { x: e.x, y: 2.4, z: e.z }, this.camera, {
          callout: '打碎丝瓜汤锅 · 全场反晕!', text: '中断回血!', color: '#2EE6A6', isCrit: true,
        });
      }
    }

    // 2.6 Stitch King Real-Body "Pirated Watermark" Shatter Clones!
    if (e.kind === 'stitch_king' && !e.isClone && e.hasWatermarkTell && (totalDmg >= 22 || stun > 0)) {
      e.hasWatermarkTell = false;
      this.enemies = this.enemies.filter((x) => !(x.isClone && x.ownerId === e.id));
      e.stunTimer = Math.max(e.stunTimer, 2.2);
      e.poiseCd = 2.6;
      sfx.bossAlarm(true);
      this._spawnConfetti(e.x, e.z, 22, ['#FF3B7F', '#00E5FF', '#FFD166']);
      this.juice.feedback('heavy', { x: e.x, y: 2.8, z: e.z }, this.camera, {
        callout: '识破盗版水印 · 分身全碎!', text: '真身破防!', color: '#FFD166', isCrit: true,
      });
    }

    // 3. Anti-stunlock Poise system + Possum Stolen Loot Recovery on Stun!
    if (stun > 0 && (e.poiseCd <= 0 || breaksShield || isParryFinish || fromTraffic)) {
      const actualStun = e.elite ? stun * 0.65 : stun;
      e.stunTimer = Math.max(e.stunTimer, actualStun);
      e.poiseCd = actualStun + 2.2;
      e.telegraph = 0;
      e.parryable = false;
    }
    if (e.kind === 'popup' && e.stolenItem && e.stunTimer > 0) {
      this._dropPossumStolenLoot(e);
    }

    // 4. Knockback + 壁咚暴击 + 落水湿身暴击
    if (Math.hypot(kx, kz) > 0.2) {
      const kbScale = e.elite ? 0.45 : 1.0;
      const moved = resolveCircleBuildings(e.x + kx * kbScale, e.z + kz * kbScale, e.radius);
      e.x = moved.x;
      e.z = moved.z;
      if (moved.hitWall && Math.hypot(kx, kz) >= 2.1) {
        const wallBonus = Math.round(totalDmg * 0.48);
        e.hp -= wallBonus;
        totalDmg += wallBonus;
        e.stunTimer = Math.max(e.stunTimer, 1.15);
        extraCallout = '壁咚暴击!';
        sfx.wallSplat();
        this._spawnParticles(e.x, e.z, 10, '#FFD166');
        this.juice.addFrenzy(12);
      }
      if (e.wetCd <= 0 && getWaterPoolAt(e.x, e.z)) {
        e.wetCd = 1.8;
        const wetBonus = Math.round(totalDmg * 0.45 + 16);
        e.hp -= wetBonus;
        totalDmg += wetBonus;
        e.slowTimer = Math.max(e.slowTimer, 2.4);
        e.stunTimer = Math.max(e.stunTimer, 0.95);
        e.enragedTimer = 0;
        extraCallout = '落水湿身暴击!';
        color = '#00C8EA';
        sfx.poolSplash();
        this._recordBountyEvent('pool_splash', 1);
        this._spawnRing(e.x, e.z, 3.6, '#88ECFF', 0.42);
        this._spawnParticles(e.x, e.z, 12, '#88ECFF');
        this.juice.addFrenzy(12);
      }
      // 粉馆后厨沸腾大汤锅：击退落锅直接触发「爆炒异常体!!」
      const bistro = BUILDINGS.find((b) => b.id === 'arc_w2');
      const sz = bistro?.interior?.stoveZone;
      if (sz && (e.stoveCd || 0) <= 0 && e.x >= sz.x0 && e.x <= sz.x1 && e.z >= sz.z0 && e.z <= sz.z1) {
        e.stoveCd = 3.5;
        const boilDmg = 65;
        e.hp -= boilDmg;
        totalDmg += boilDmg;
        e.stunTimer = Math.max(e.stunTimer, 1.6);
        extraCallout = '爆炒异常体!!';
        color = '#FF7E4F';
        sfx.soupSplash(true);
        this._spawnRing(e.x, e.z, 4.0, '#FFB608', 0.45);
        this._spawnConfetti(e.x, e.z, 14, ['#FFD166', '#D64538', '#FF7E4F']);
        if (Math.random() < 0.75) this._spawnConsumableDrop(e.x, e.z + 1.4, 'soda');
      }
    }

    // 5. Dual Boss Phase 2 Enrage at <= 55% HP!
    if (e.elite && !e.bossPhase2 && e.hp > 0 && e.hp <= e.maxHp * 0.55) {
      e.bossPhase2 = true;
      e.speed *= 1.16;
      e.baseCd *= 0.82;
      e.sniperCd = 1.4;
      sfx.bossAlarm(e.kind === 'stitch_king');
      sfx.playMemeVoice('gaga', 0.9, 600);
      this._spawnRing(e.x, e.z, 7.5, '#D62839', 0.45);
      if (e.kind === 'enforcer') {
        this.waveBanner = { text: '996 大闹钟二阶段 · 全员加班：激光锁头 + 召唤负鼠偷包！', timer: 4.2 };
        if (!e.summonedWorkforce) {
          e.summonedWorkforce = true;
          for (const ox of [-3.4, 3.4]) {
            const pPos = resolveCircleBuildings(e.x + ox, e.z + 2.2, 1.0);
            const possum = this._createEnemy('popup', pPos.x, pPos.z, this.gameMode === 'endless' ? this.endlessFloor : 1);
            possum.aggro = true;
          }
        }
      } else {
        this.waveBanner = { text: '开源缝合怪王二阶段 · 马赛克矩阵乱舞开启！', timer: 4.2 };
        e.cloneCd = 0.6;
      }
    }

    // 6. Megaphone 999ms Panic Blink on hit!
    if (e.kind === 'lag' && e.hp > 0 && e.stunTimer <= 0 && e.blinkCd <= 0) {
      e.blinkCd = 5.6;
      const sideAng = Math.atan2(this.player.z - e.z, this.player.x - e.x) + (Math.random() < 0.5 ? 1.35 : -1.35);
      this._spawnParticles(e.x, e.z, 8, '#8965F5');
      const moved = resolveCircleBuildings(e.x + Math.cos(sideAng) * 6.0, e.z + Math.sin(sideAng) * 6.0, e.radius);
      e.x = moved.x;
      e.z = moved.z;
      sfx.lagBlink();
      this.juice.spawnFloater({ x: e.x, y: 2.3, z: e.z }, this.camera, {
        callout: '急眼瞬移!', color: '#8965F5', tier: 'small',
      });
    }

    if (!fromTraffic) {
      this.juice.registerCombo(1, tier === 'heavy' ? 8 : 3);
    }
    if (tier === 'medium' || tier === 'heavy') {
      const pScr = this.camera.worldToScreen(e.x, 1.4, e.z);
      const kScr = this.camera.worldToScreen(e.x + kx, 1.4, e.z + kz);
      const dirAng = Math.hypot(kx, kz) > 0.2 ? Math.atan2(kScr.sy - pScr.sy, kScr.sx - pScr.sx) : null;
      this._spawnImpactStar(e.x, e.z, tier === 'heavy' ? 1.85 : 1.2, extraCallout ? '#FFD166' : color, dirAng);
    }
    sfx.enemyHit(tier === 'heavy');
    this.juice.feedback(tier, { x: e.x, y: 2.0, z: e.z }, this.camera, {
      callout: extraCallout, text: `-${totalDmg}`, color, isCrit: tier === 'heavy' || extraCallout !== '',
    });

    if (e.hp <= 0) this._killEnemy(e, sourceWeapon);
  }

  _dropPossumStolenLoot(e) {
    if (!e.stolenItem) return;
    const item = e.stolenItem;
    e.stolenItem = null;
    e.fleeTimer = 0;
    this.drops.push({
      id: `recover_${Date.now()}_${Math.random()}`,
      kind: 'loot',
      item,
      x: e.x,
      z: e.z,
      rarity: item.rarity,
      color: '#FFD166',
      label: `追回·${item.name}`,
      pickupDelay: 0.08,
    });
    this.drops.push({
      id: `bonus_${Date.now()}_${Math.random()}`,
      kind: 'coin',
      amount: 120,
      x: e.x + 0.9,
      z: e.z + 0.6,
      rarity: 'rare',
      color: '#FFD166',
      label: '+¥120',
      pickupDelay: 0.12,
    });
    sfx.lootReveal(item.rarity);
    this.toast(`成功拦截负鼠贼！已掉回【${item.name}】+ 额外赏金 ¥120！`);
    this.juice.feedback('heavy', { x: e.x, y: 2.3, z: e.z }, this.camera, {
      callout: '大金追回!', color: '#FFD166', isCrit: true,
    });
  }

  _killEnemy(e, sourceWeapon = null) {
    if (e.kind === 'popup' && e.stolenItem) {
      this._dropPossumStolenLoot(e);
    }
    if (e.isClone) {
      this.enemies = this.enemies.filter((x) => x.id !== e.id);
      this._spawnParticles(e.x, e.z, 10, '#8965F5');
      return;
    }
    this.enemies = this.enemies.filter((x) => x.id !== e.id && !(x.isClone && x.ownerId === e.id));
    this.kills += 1;
    if (e.kind === 'healer') this._recordBountyEvent('kill_healer', 1);
    if (e.elite) this._recordBountyEvent('kill_boss', 1);
    this.juice.addFrenzy(e.elite ? 28 : e.isMini ? 4 : 9);
    this._spawnParticles(e.x, e.z, e.elite ? 22 : 12, e.elite ? '#FFD166' : '#FF5E8A');
    this._spawnRing(e.x, e.z, e.elite ? 4.5 : 2.6, '#FFD166', 0.3);

    const modHeal = sourceWeapon?.mod?.killHeal || this.weapons[this.weaponIndex]?.mod?.killHeal || 0;
    const totalHeal = (this.endlessPerks.vamp_kill || 0) * 7 + modHeal;
    if (totalHeal > 0) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + totalHeal);
    }

    if (this.gameMode === 'endless') {
      const goldMult = 1 + (this.endlessPerks.gold_greed || 0) * 0.35;
      const amt = Math.round((e.gold || 40) * goldMult);
      this.drops.push({
        id: `coin_${Date.now()}_${Math.random()}`,
        kind: 'coin',
        amount: amt,
        x: e.x,
        z: e.z,
        rarity: e.elite ? 'legendary' : 'rare',
        color: '#FFD166',
        label: `+¥${amt}`,
        pickupDelay: 0.12,
      });
      if (e.elite || Math.random() < 0.14) {
        this._spawnConsumableDrop(e.x + 0.9, e.z, Math.random() < 0.6 ? 'soda' : 'mint');
      }
      return;
    }

    if (e.elite) {
      sfx.playMemeVoice('belly_laugh', 0.9, 900);
      this._spawnKeycardDrop(e.x - 0.8, e.z);
      this._spawnWeaponDrop(e.x + 0.9, e.z, 'legendary');
      this.toast(`击倒 Boss【${e.name}】！掉落 404 门禁卡 + 传说金武器！`);
    } else if (!e.isMini) {
      if (e.kind === 'clock' && Math.random() < 0.58) {
        this._spawnKeycardDrop(e.x, e.z);
      } else if (Math.random() < 0.28) {
        this._spawnWeaponDrop(e.x, e.z, Math.random() < 0.3 ? 'epic' : 'rare');
      } else if (Math.random() < 0.24) {
        this._spawnConsumableDrop(e.x, e.z, Math.random() < 0.55 ? 'soda' : 'mint');
      }
    }
  }

  // ===================== 7 类异常体 AI + 双 Boss 机制调度 =====================
  _updateEnemies(dt) {
    const p = this.player;
    for (const e of [...this.enemies]) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.wetCd = Math.max(0, e.wetCd - dt);
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      e.poiseCd = Math.max(0, e.poiseCd - dt);
      e.blinkCd = Math.max(0, e.blinkCd - dt);
      e.howlCd = Math.max(0, e.howlCd - dt);
      e.enragedTimer = Math.max(0, e.enragedTimer - dt);
      e.decoyTimer = Math.max(0, (e.decoyTimer || 0) - dt);
      e.shieldBrokenTimer = Math.max(0, e.shieldBrokenTimer - dt);
      e.healShieldTimer = Math.max(0, e.healShieldTimer - dt);
      e.attackPoseTimer = Math.max(0, (e.attackPoseTimer || 0) - dt);
      e.embarrassedTimer = Math.max(0, (e.embarrassedTimer || 0) - dt);
      // Update wet status on active enemies from pools/puddles
      if (getWaterPoolAt(e.x, e.z) || this._isInRainPuddle(e.x, e.z)) {
        e.wetTimer = 4.0;
      } else {
        e.wetTimer = Math.max(0, (e.wetTimer || 0) - dt);
      }
      e.stoveCd = Math.max(0, (e.stoveCd || 0) - dt);
      e.healTarget = null;

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.sniperLockTimer = 0;
        e.chargeWindup = 0;
        e.chargeTimer = 0;
        e.burstLeft = 0;
        e.thirdClapWindup = false;
        continue;
      }

      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const dist = Math.hypot(dx, dz);

      // 1) Stolen Loot Fleeing Possum Thief -> sprints to edge/manhole within 10s!
      if (e.kind === 'popup' && e.stolenItem) {
        e.fleeTimer -= dt;
        if (e.fleeTimer <= 0) {
          this.enemies = this.enemies.filter((x) => x.id !== e.id);
          this._spawnParticles(e.x, e.z, 12, '#8E887F');
          this.toast(`坏了！1KB 负鼠带着【${e.stolenItem.name}】钻进下水道溜走了！`);
          e.stolenItem = null;
          continue;
        }
        const fdx = e.fleeTargetX - e.x;
        const fdz = e.fleeTargetZ - e.z;
        const fd = Math.hypot(fdx, fdz) || 1;
        e.facing = Math.atan2(fdz, fdx);
        const fleeSpd = e.speed * 1.25 * (e.slowTimer > 0 ? 0.6 : 1);
        const moved = resolveCircleBuildings(e.x + (fdx / fd) * fleeSpd * dt, e.z + (fdz / fd) * fleeSpd * dt, e.radius);
        e.x = moved.x;
        e.z = moved.z;
        if (fd < 3.5) {
          // Pick a farther corner manhole across 300m block to keep chasing fun until timer runs out
          e.fleeTargetX = e.x < 0 ? 112 : -112;
          e.fleeTargetZ = e.z < 0 ? 104 : -104;
        }
        continue;
      }

      e.facing = Math.atan2(dz, dx);
      const inSpawnGrace = this.gameMode === 'extraction' && this.runElapsed < 4.5 && !e.aggro;
      const detectRange = (p.stealthTimer > 0 || inSpawnGrace) ? 3.0 : (e.elite || e.isClone || this.gameMode === 'endless' ? 60 : 21 + this.alert * 14);
      if (dist < detectRange) {
        e.aggro = true;
        this.foundBestiary.add(e.kind);
      }

      // 2) Megaphone 5-Shot Chinese Text Barrage burst stream
      if (e.burstLeft > 0) {
        e.burstCd -= dt;
        if (e.burstCd <= 0) {
          e.burstCd = 0.11;
          e.burstLeft -= 1;
          e.attackPoseTimer = 0.25;
          const spread = (2 - e.burstLeft) * 0.08 * (e.burstLeft % 2 === 0 ? 1 : -1);
          const a = e.burstAngle + spread;
          const txt = MEGAPHONE_BARRAGE_TEXTS[(e.shotCount + e.burstLeft) % MEGAPHONE_BARRAGE_TEXTS.length];
          this.projectiles.push({
            team: 'enemy',
            kind: 'text_bullet',
            text: txt,
            x: e.x + Math.cos(a) * 1.15,
            z: e.z + Math.sin(a) * 1.15,
            vx: Math.cos(a) * 14.8,
            vz: Math.sin(a) * 14.8,
            life: 2.3,
            dmg: e.dmg,
            radius: 0.62,
            color: '#E03C31',
          });
          sfx.adPopupDing();
        }
      }

      // 3) 403 Shield Guard Bull-Charge Windup -> Dash -> Wall Self-Stun!
      if (e.kind === 'shield' && e.chargeWindup > 0) {
        e.chargeWindup -= dt;
        e.parryable = e.chargeWindup <= 0.42;
        if (e.chargeWindup <= 0) {
          e.parryable = false;
          e.chargeTimer = 0.56;
          e.chargeHitDone = false;
          sfx.shieldClang();
        }
        continue;
      }
      if (e.kind === 'shield' && e.chargeTimer > 0) {
        e.chargeTimer -= dt;
        const dashSpd = e.speed * 3.15;
        const moved = resolveCircleBuildings(e.x + e.chargeDx * dashSpd * dt, e.z + e.chargeDz * dashSpd * dt, e.radius);
        e.x = moved.x;
        e.z = moved.z;
        if (moved.hitWall) {
          e.chargeTimer = 0;
          e.stunTimer = 1.9;
          e.shieldBrokenTimer = Math.max(e.shieldBrokenTimer, 4.2);
          e.poiseCd = 2.4;
          sfx.wallSplat();
          sfx.shieldBreak();
          this._spawnParticles(e.x, e.z, 14, '#FFD166');
          this.juice.feedback('heavy', { x: e.x, y: 2.2, z: e.z }, this.camera, {
            callout: '一头撞墙破防!', text: '眩晕!', color: '#FFD166', isCrit: true,
          });
          continue;
        }
        if (!e.chargeHitDone && Math.hypot(p.x - e.x, p.z - e.z) <= e.radius + p.radius + 0.5) {
          e.chargeHitDone = true;
          this._damagePlayer(20, e.x, e.z, '403 门神冲撞!');
        }
        continue;
      }

      // 4) Boss 1 (996 Clock) Red Sniper Laser Lock-On!
      if (e.sniperLockTimer > 0) {
        e.sniperLockTimer -= dt;
        if (e.sniperLockTimer > 0.36) {
          e.sniperTx = p.x;
          e.sniperTz = p.z;
          sfx.sniperLock();
        }
        if (e.sniperLockTimer <= 0) {
          this._fireBossSniper(e);
        }
        continue;
      }

      // 5) Luffa Aunt AI: stays back, throws boiling luffa soup pots & heals allies while pot intact!
      if (e.healer && e.aggro) {
        if (!e.potBroken) {
          e.soupCd -= dt;
          if (e.soupCd <= 0 && dist < 14.5 && p.stealthTimer <= 0) {
            e.soupCd = 3.5;
            e.attackPoseTimer = 0.45;
            const leadX = p.x + p.vx * 0.45;
            const leadZ = p.z + p.vz * 0.45;
            this.projectiles.push({
              team: 'enemy',
              kind: 'enemy_soup',
              startX: e.x,
              startZ: e.z,
              x: e.x,
              y: 1.6,
              z: e.z,
              tx: Math.max(-WORLD_HALF + 3, Math.min(WORLD_HALF - 3, leadX)),
              tz: Math.max(-WORLD_HALF + 3, Math.min(WORLD_HALF - 3, leadZ)),
              t: 0,
              dur: 0.72,
              dmg: 10,
              color: '#2EE6A6',
            });
            sfx.soupSplash(false);
          }

          let bestAlly = null;
          let lowestRatio = 1.01;
          for (const ally of this.enemies) {
            if (ally.id === e.id || ally.healer || ally.isClone) continue;
            const ad = Math.hypot(ally.x - e.x, ally.z - e.z);
            if (ad <= 17 && ally.hp / ally.maxHp < lowestRatio) {
              lowestRatio = ally.hp / ally.maxHp;
              bestAlly = ally;
            }
          }
          if (bestAlly) {
            e.healTarget = bestAlly;
            bestAlly.hp = Math.min(bestAlly.maxHp, bestAlly.hp + 14 * dt);
            e.healShellCd -= dt;
            if (e.healShellCd <= 0) {
              e.healShellCd = 6.0;
              bestAlly.healShieldTimer = 3.5;
              this._spawnRing(bestAlly.x, bestAlly.z, 2.2, '#2EE6A6', 0.3);
            }
            if (dist < 8.5) {
              const away = resolveCircleBuildings(e.x - (dx / (dist || 1)) * e.speed * dt, e.z - (dz / (dist || 1)) * e.speed * dt, e.radius);
              e.x = away.x;
              e.z = away.z;
            } else {
              const adx = bestAlly.x - e.x;
              const adz = bestAlly.z - e.z;
              const ad = Math.hypot(adx, adz);
              if (ad > 7.5) {
                const mv = resolveCircleBuildings(e.x + (adx / ad) * e.speed * dt, e.z + (adz / ad) * e.speed * dt, e.radius);
                e.x = mv.x;
                e.z = mv.z;
              }
            }
            continue;
          }
        }
      }

      // 6) Boss 2 (Stitch King) Clone Matrix Teleport + 3 Illusion Clones
      if (e.kind === 'stitch_king' && !e.isClone && e.aggro && p.stealthTimer <= 0) {
        e.cloneCd -= dt;
        const activeClones = this.enemies.filter((x) => x.isClone && x.ownerId === e.id).length;
        if (e.cloneCd <= 0 && activeClones === 0 && dist < 24) {
          e.cloneCd = e.bossPhase2 ? 7.5 : 9.5;
          e.attackPoseTimer = 0.6;
          e.hasWatermarkTell = true;
          sfx.bossAlarm(true);
          this._spawnConfetti(e.x, e.z, 14, ['#FF3B7F', '#00E5FF', '#FFD166']);
          const blinkA = Math.atan2(e.z - p.z, e.x - p.x) + (Math.random() < 0.5 ? 1.0 : -1.0);
          const blinkPos = resolveCircleBuildings(p.x + Math.cos(blinkA) * 8.5, p.z + Math.sin(blinkA) * 8.5, e.radius);
          e.x = blinkPos.x;
          e.z = blinkPos.z;
          for (let c = 0; c < 3; c++) {
            const ca = blinkA + ((c + 1) * Math.PI * 2) / 4;
            const cp = resolveCircleBuildings(p.x + Math.cos(ca) * 8.5, p.z + Math.sin(ca) * 8.5, 1.15);
            const cl = this._createEnemy('stitch_king', cp.x, cp.z, this.gameMode === 'endless' ? this.endlessFloor : 1, { isClone: true, ownerId: e.id });
            cl.aggro = true;
            cl.attackPoseTimer = 0.5;
          }
          this.waveBanner = { text: '开源缝合怪王召唤分身！认准真身头顶【盗版水印】破除矩阵！', timer: 3.8 };
        }
      }

      // 7) Standard telegraph countdown
      if (e.telegraph > 0) {
        e.telegraph -= dt;
        e.parryable = e.thirdClapWindup ? (e.telegraph <= 0.78) : (e.telegraph <= 0.44);
        if (e.telegraph <= 0) {
          e.parryable = false;
          this._executeEnemyAttack(e, dx, dz, dist);
        }
        continue;
      }

      // 8) Active pursuit & attack cooldowns (square-dance speaker lures non-boss mobs!)
      const slowMult = e.slowTimer > 0 ? 0.52 : 1.0;
      const rageMult = e.enragedTimer > 0 ? 1.35 : 1.0;
      if (e.decoyTimer > 0 && !e.elite && !e.stolenItem) {
        const ldx = e.decoyX - e.x;
        const ldz = e.decoyZ - e.z;
        const ld = Math.hypot(ldx, ldz);
        if (ld > 2.2) {
          e.facing = Math.atan2(ldz, ldx);
          const moved = resolveCircleBuildings(
            e.x + (ldx / (ld || 1)) * e.speed * 0.9 * slowMult * dt,
            e.z + (ldz / (ld || 1)) * e.speed * 0.9 * slowMult * dt,
            e.radius,
          );
          e.x = moved.x;
          e.z = moved.z;
        } else {
          e.facing += dt * 4.2;
        }
      } else if (e.aggro && p.stealthTimer <= 0) {
        // Trigger 403 Shield Bull-Charge periodically
        if (e.kind === 'shield' && e.shieldBrokenTimer <= 0) {
          e.chargeCd -= dt;
          if (e.chargeCd <= 0 && dist >= 4.2 && dist <= 13.5) {
            e.chargeCd = 5.2;
            e.chargeWindup = 0.78;
            e.chargeDx = dx / (dist || 1);
            e.chargeDz = dz / (dist || 1);
            sfx.carHornDidi(false);
            continue;
          }
        }

        if (dist > e.range * 0.88) {
          const moved = resolveCircleBuildings(
            e.x + (dx / (dist || 1)) * e.speed * slowMult * rageMult * dt,
            e.z + (dz / (dist || 1)) * e.speed * slowMult * rageMult * dt,
            e.radius,
          );
          e.x = moved.x;
          e.z = moved.z;
        }
        e.cd -= dt;
        if (e.cd <= 0 && dist <= e.range + 1.2) {
          if (e.kind === 'clock' && e.clapCount === 2) {
            e.thirdClapWindup = true;
            e.telegraphMax = 0.96;
            e.telegraph = 0.96;
            sfx.clapWave(true);
          } else {
            e.thirdClapWindup = false;
            e.telegraphMax = e.elite ? 0.62 : 0.66;
            e.telegraph = e.telegraphMax;
          }
          e.cd = e.baseCd / rageMult;
        }
      } else {
        e.patrolAng += dt * 0.65;
        const tx = e.homeX + Math.cos(e.patrolAng) * 4.5;
        const tz = e.homeZ + Math.sin(e.patrolAng) * 4.5;
        const pdx = tx - e.x;
        const pdz = tz - e.z;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.3) {
          const moved = resolveCircleBuildings(e.x + (pdx / pd) * 2.2 * dt, e.z + (pdz / pd) * 2.2 * dt, e.radius);
          e.x = moved.x;
          e.z = moved.z;
        }
      }
    }
  }

  _fireBossSniper(e) {
    const dx = e.sniperTx - e.x;
    const dz = e.sniperTz - e.z;
    const d = Math.hypot(dx, dz) || 1;
    this.projectiles.push({
      team: 'enemy',
      kind: 'sniper',
      x: e.x + (dx / d) * 1.4,
      z: e.z + (dz / d) * 1.4,
      vx: (dx / d) * 32,
      vz: (dz / d) * 32,
      life: 1.2,
      dmg: 28,
      radius: 0.5,
      color: '#FF2442',
    });
    e.attackPoseTimer = 0.45;
    sfx.beam();
  }

  _executeEnemyAttack(e, dx, dz, dist) {
    const p = this.player;
    const nx = dx / (dist || 1);
    const nz = dz / (dist || 1);
    e.attackPoseTimer = 0.45;

    if (e.kind === 'lag') {
      // High-frequency 5-shot Chinese text-block barrage!
      e.shotCount += 1;
      e.burstLeft = 5;
      e.burstCd = 0;
      e.burstAngle = Math.atan2(dz, dx);
      return;
    }

    if (e.kind === 'clock') {
      // Forced Clapper: 3-clap rhythm -> 3-way fan soundwaves; 3rd clap shields all nearby allies!
      const baseAng = Math.atan2(dz, dx);
      if (e.thirdClapWindup) {
        e.thirdClapWindup = false;
        e.clapCount = 0;
        sfx.clapWave(true);
        this._spawnRing(e.x, e.z, 13.5, '#FFD166', 0.45);
        for (const ally of this.enemies) {
          if (Math.hypot(ally.x - e.x, ally.z - e.z) <= 15) {
            ally.enragedTimer = 4.2;
            ally.healShieldTimer = Math.max(ally.healShieldTimer, 3.0);
          }
        }
        this.juice.spawnFloater({ x: e.x, y: 2.4, z: e.z }, this.camera, {
          callout: '捧哏第3拍 · 全员叠盾!', color: '#FFD166', tier: 'medium',
        });
      } else {
        e.clapCount = Math.min(2, (e.clapCount || 0) + 1);
        sfx.clapWave(false);
      }
      for (const off of [-0.28, 0, 0.28]) {
        const a = baseAng + off;
        this.projectiles.push({
          team: 'enemy',
          kind: 'clap_wave',
          x: e.x + Math.cos(a) * 1.1,
          z: e.z + Math.sin(a) * 1.1,
          vx: Math.cos(a) * 13.2,
          vz: Math.sin(a) * 13.2,
          life: 1.8,
          dmg: e.dmg,
          radius: 0.56,
          color: '#FFD166',
        });
      }
      return;
    }

    if (e.kind === 'enforcer') {
      // Boss 1: 996 画饼大闹钟 3-stage pattern rotation
      e.bossPatternIdx = (e.bossPatternIdx + 1) % 3;
      const baseAng = Math.atan2(dz, dx);
      if (e.bossPatternIdx === 1) {
        // Pattern 1: 「早会站位绿圈」 -> must stand inside green circle before countdown hits 0!
        const rA = Math.random() * Math.PI * 2;
        const distSafe = 6.5 + Math.random() * 5.0;
        const rawX = Math.max(-WORLD_HALF + 6, Math.min(WORLD_HALF - 6, p.x + Math.cos(rA) * distSafe));
        const rawZ = Math.max(-WORLD_HALF + 6, Math.min(WORLD_HALF - 6, p.z + Math.sin(rA) * distSafe));
        const safePos = resolveCircleBuildings(rawX, rawZ, 3.8);
        this.hazardZones.push({
          kind: 'meeting_safe',
          x: safePos.x,
          z: safePos.z,
          r: 4.5,
          timer: 2.75,
          maxTimer: 2.75,
        });
        sfx.bossAlarm(false);
        this.waveBanner = { text: '996 早会点名！2.7s 内站进绿色站位圈躲避全屏冲击波！', timer: 2.8 };
      } else if (e.bossPatternIdx === 2 && e.bossPhase2) {
        // Pattern 2 (Phase 2): Red sniper lock-on
        e.sniperLockTimer = 1.25;
        e.sniperTx = p.x;
        e.sniperTz = p.z;
        sfx.sniperLock();
        this.juice.spawnFloater({ x: e.x, y: 2.8, z: e.z }, this.camera, {
          callout: '加班激光锁头! 快躲/弹反!', color: '#FF2442', tier: 'medium',
        });
      } else {
        // Pattern 0: 「需求变更」 5-way sweeping fan
        for (const off of [-0.44, -0.22, 0, 0.22, 0.44]) {
          const a = baseAng + off;
          this.projectiles.push({
            team: 'enemy',
            kind: 'orb',
            x: e.x + Math.cos(a) * 1.3,
            z: e.z + Math.sin(a) * 1.3,
            vx: Math.cos(a) * 16.5,
            vz: Math.sin(a) * 16.5,
            life: 2.2,
            dmg: e.dmg,
            radius: 0.48,
            color: '#E03C31',
          });
        }
      }
      return;
    }

    if (e.kind === 'stitch_king') {
      // Boss 2 (and clones): Multi-angle mosaic glitch volley!
      const baseAng = Math.atan2(dz, dx);
      const fan = e.isClone ? [-0.18, 0.18] : [-0.36, -0.12, 0.12, 0.36];
      const colors = ['#FF3B7F', '#00E5FF', '#FFD166', '#8965F5'];
      fan.forEach((off, idx) => {
        const a = baseAng + off;
        this.projectiles.push({
          team: 'enemy',
          kind: 'orb',
          x: e.x + Math.cos(a) * 1.2,
          z: e.z + Math.sin(a) * 1.2,
          vx: Math.cos(a) * (e.isClone ? 13.5 : 16.2),
          vz: Math.sin(a) * (e.isClone ? 13.5 : 16.2),
          life: 2.1,
          dmg: e.dmg,
          radius: e.isClone ? 0.42 : 0.5,
          color: colors[idx % colors.length],
        });
      });
      return;
    }

    if (e.ranged || e.healer) {
      e.shotCount += 1;
      const a = Math.atan2(dz, dx);
      this.projectiles.push({
        team: 'enemy',
        kind: 'orb',
        x: e.x + Math.cos(a) * 1.1,
        z: e.z + Math.sin(a) * 1.1,
        vx: Math.cos(a) * 13.5,
        vz: Math.sin(a) * 13.5,
        life: 2.0,
        dmg: e.dmg,
        radius: 0.44,
        color: e.healer ? '#2EE6A6' : '#E03C31',
      });
      return;
    }

    // Melee lunge (1KB Possum Thief / 403 Shield Guard)
    const lunge = resolveCircleBuildings(e.x + nx * 3.1, e.z + nz * 3.1, e.radius);
    e.x = lunge.x;
    e.z = lunge.z;
    if (Math.hypot(p.x - e.x, p.z - e.z) <= 2.45 + p.radius) {
      if (e.kind === 'popup' && !e.stolenItem && this.gameMode === 'extraction' && this.bag.length > 0) {
        // Steal the MOST valuable item from regular backpack (NEVER safeItems!)
        let bestIdx = 0;
        for (let i = 1; i < this.bag.length; i++) {
          if (this.bag[i].value > this.bag[bestIdx].value) bestIdx = i;
        }
        const [stolen] = this.bag.splice(bestIdx, 1);
        e.stolenItem = stolen;
        e.fleeTimer = 10.0;
        e.fleeTargetX = e.x < 0 ? -76 : 76;
        e.fleeTargetZ = e.z < 0 ? -74 : 74;
        sfx.thiefSteal();
        this.toast(`1KB 负鼠偷走了背包最贵的【${stolen.name}】！10 秒内击晕或击倒追回！`);
        this.juice.feedback('medium', { x: p.x, y: 2.2, z: p.z }, this.camera, {
          callout: `顺走【${stolen.name}】!`, color: '#FFD166',
        });
        this._damagePlayer(Math.max(4, Math.round(e.dmg * 0.5)), e.x, e.z, '钱包被摸!');
        this.emitHud();
      } else {
        this._damagePlayer(e.dmg, e.x, e.z, e.kind === 'popup' ? '广告糊脸!' : '');
        if (e.kind === 'popup') {
          const ad = POPUP_AD_COPY[Math.floor(Math.random() * POPUP_AD_COPY.length)];
          sfx.adPopupDing();
          this.dispatchEvent(new CustomEvent('ad-spam', { detail: ad }));
        }
      }
    }
  }

  _damagePlayer(dmg, srcX, srcZ, label = '', slowHit = false) {
    const p = this.player;
    if (p.invuln > 0 || p.ultAirborne) return;

    if (p.shieldTimer > 0) {
      p.shieldTimer = 0;
      p.invuln = 0.5;
      sfx.bubblePop();
      this._spawnRing(p.x, p.z, 2.4, '#00C8EA', 0.28);
      this.juice.feedback('medium', { x: p.x, y: 2.2, z: p.z }, this.camera, {
        callout: '泡盾抵挡!', text: 'MISS', color: '#00C8EA',
      });
      return;
    }

    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = 0.62;
    p.hitFlash = 0.28;
    p.squashX = 1.25;
    p.squashY = 0.78;
    if (slowHit) {
      p.slowedTimer = 2.1;
      label = '丢包减速!';
    }
    const dx = p.x - srcX;
    const dz = p.z - srcZ;
    const d = Math.hypot(dx, dz) || 1;
    const pushed = resolveCircleBuildings(p.x + (dx / d) * 1.4, p.z + (dz / d) * 1.4, p.radius);
    p.x = pushed.x;
    p.z = pushed.z;

    sfx.hit();
    this.juice.feedback('medium', { x: p.x, y: 2.2, z: p.z }, this.camera, {
      callout: label, text: `-${dmg}`, color: slowHit ? '#9D6DF5' : '#D64538',
    });
    this.dispatchEvent(new CustomEvent('hit'));

    if (p.hp <= 0) {
      if (this.gameMode === 'endless') {
        this._finishEndlessRun(false, `你在无尽深渊第 ${this.endlessFloor} 层力竭倒下，战绩已折算为仓库资金！`);
      } else {
        this._finishRun(false, '奶蛙在歪汇街头被异常体拍扁！护肚安全袋物资已保底带回，其余带入装遗失。');
      }
    }
  }

  // ===================== 飙车十路动态车流 =====================
  _updateTraffic(dt) {
    const sig = this.microStages.trafficMode;
    const p = this.player;
    for (const v of this.vehicles) {
      v.hitCd = Math.max(0, v.hitCd - dt);
      v.honkBoost = Math.max(0, (v.honkBoost || 0) - dt);
      v.braking = sig === 'stop';
      v.turbo = sig === 'turbo' || v.honkBoost > 0;
      const mult = sig === 'stop' ? 0 : sig === 'turbo' ? 1.85 : v.honkBoost > 0 ? 1.45 : 1.0;
      v.x += v.dir * v.baseSpeed * mult * dt;
      if (v.x > 118) v.x = -144;
      if (v.x < -144) v.x = 118;

      if (this.state !== 'playing' || mult <= 0.05) continue;

      for (const e of [...this.enemies]) {
        if (Math.abs(e.x - v.x) < 2.2 && Math.abs(e.z - v.z) < 1.35 && v.hitCd <= 0) {
          v.hitCd = 0.45;
          sfx.carHornDidi(true);
          this.juice.addFrenzy(12);
          this._recordBountyEvent('taxi_hit', 1);
          this._damageEnemy(e, v.turbo ? 64 : 44, {
            kx: v.dir * 5.2,
            kz: (e.z >= v.z ? 1 : -1) * 2.2,
            stun: 1.75,
            tier: 'heavy',
            callout: v.kind === 'taxi' ? '出租车嘀嘀撞飞!' : '马路杀手撞飞!',
            color: '#1F9D6D',
            fromTraffic: true,
            breaksShield: true,
            pierceShield: true,
          });
        }
      }

      if (Math.abs(p.x - v.x) < 1.9 && Math.abs(p.z - v.z) < 1.15 && p.invuln <= 0 && p.dashTimer <= 0) {
        sfx.carHornDidi(false);
        this._damagePlayer(14, v.x, v.z, '过马路看车!');
      }
    }
  }

  // ===================== 投射物、丝瓜汤地面与早会站位圈 =====================
  _updateProjectiles(dt) {
    const p = this.player;
    const keep = [];
    for (const b of this.projectiles) {
      if (b.kind === 'mortar' || b.kind === 'enemy_soup') {
        b.t += dt / b.dur;
        b.x = b.startX + (b.tx - b.startX) * Math.min(1, b.t);
        b.z = b.startZ + (b.tz - b.startZ) * Math.min(1, b.t);
        b.y = Math.sin(Math.min(1, b.t) * Math.PI) * (b.kind === 'enemy_soup' ? 4.2 : 5.2) + 0.3;
        if (Math.random() < 0.55) {
          this.particles.push({
            x: b.x, y: b.y, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 1.5, vz: (Math.random() - 0.5) * 2,
            r: 0.14, color: b.kind === 'enemy_soup' ? '#2EE6A6' : '#FFD166', life: 0.22, maxLife: 0.22,
          });
        }
        if (b.t >= 1) {
          if (b.kind === 'enemy_soup') this._detonateEnemySoup(b);
          else this._detonateLycheeMortar(b);
          continue;
        }
        keep.push(b);
        continue;
      }

      b.life -= dt;
      if (b.life <= 0) {
        if (b.kind === 'beam') this._detonateBeam(b);
        continue;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if (b.kind === 'beam' && b.trail) {
        b.trail.push({ x: b.x, z: b.z });
        if (b.trail.length > 7) b.trail.shift();
      }

      if (pointHitsBuilding(b.x, b.z, 0.15)) {
        if (b.kind === 'beam') this._detonateBeam(b);
        this._spawnParticles(b.x, b.z, 4, b.color);
        continue;
      }

      const duck = this.microStages.duck;
      if (this.gameMode === 'extraction' && b.team === 'player' && !duck.summoned && Math.hypot(b.x - duck.switchX, b.z - duck.switchZ) < 1.6) {
        this._summonPoolDuck();
      }

      if (b.team === 'player') {
        if (this._hitWorldPropsInRadius(b.x, b.z, b.radius + 0.65, true, true) && b.kind === 'bubble') {
          this._spawnParticles(b.x, b.z, 5, '#FFF5CC');
          continue;
        }
        let consumed = false;
        for (const e of [...this.enemies]) {
          if (b.hitIds?.has(e.id)) continue;
          if (Math.hypot(e.x - b.x, e.z - b.z) <= e.radius + b.radius) {
            if (b.kind === 'bubble') {
              const blockedFront = e.shielded && e.shieldBrokenTimer <= 0
                && Math.abs(Math.atan2(Math.sin(Math.atan2(b.z - e.z, b.x - e.x) - e.facing), Math.cos(Math.atan2(b.z - e.z, b.x - e.x) - e.facing))) < 1.32;
              if (!blockedFront) {
                e.bubbleStacks = (e.bubbleStacks || 0) + 1;
              }
              if (e.bubbleStacks >= b.wp.burstStacks) {
                e.bubbleStacks = 0;
                sfx.bubblePop();
                this._spawnRing(e.x, e.z, b.wp.burstRadius, '#00D8F5', 0.3);
                const burstScale = b.wp.mod?.burstDmgMult || 1.0;
                for (const other of [...this.enemies]) {
                  if (Math.hypot(other.x - e.x, other.z - e.z) <= b.wp.burstRadius + other.radius) {
                    this._damageEnemy(other, Math.round(b.wp.burstBonusDamage * burstScale * this._getDamageMult(b.wp)), {
                      tier: 'medium', callout: '啵啵破防!', color: '#00C8EA', pierceShield: true, sourceWeapon: b.wp,
                    });
                  }
                }
              } else {
                const kbScale = b.wp.mod?.knockbackMult || 1.0;
                this._damageEnemy(e, b.dmg, {
                  kx: (b.vx / 35) * 0.35 * kbScale, kz: (b.vz / 35) * 0.35 * kbScale,
                  stun: b.wp.mod?.stunAdd || 0,
                  tier: 'small', color: '#00C8EA', srcX: b.x - b.vx * 0.05, srcZ: b.z - b.vz * 0.05, sourceWeapon: b.wp,
                });
              }
              consumed = true;
              break;
            } else if (b.kind === 'beam') {
              b.hitIds.add(e.id);
              this._damageEnemy(e, b.dmg, { stun: 0.4 + (b.wp.mod?.stunAdd || 0), tier: 'medium', color: '#E03E73', pierceShield: true, sourceWeapon: b.wp });
            } else {
              this._damageEnemy(e, b.dmg, {
                stun: 0.9,
                tier: 'heavy',
                callout: b.reflectedText ? '反喷秒杀!' : '反弹命中!',
                color: '#FFD166',
                pierceShield: true,
                breaksShield: true,
                isReflectedText: Boolean(b.reflectedText),
              });
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) keep.push(b);
      } else {
        if (Math.hypot(p.x - b.x, p.z - b.z) <= p.radius + b.radius) {
          this._damagePlayer(b.dmg, b.x, b.z, b.kind === 'sniper' ? '红线爆头!' : b.kind === 'text_bullet' ? `${b.text}!` : '', Boolean(b.slowHit));
          continue;
        }
        keep.push(b);
      }
    }
    this.projectiles = keep;
  }

  _detonateEnemySoup(b) {
    sfx.soupSplash(false);
    this._spawnRing(b.tx, b.tz, 3.1, '#2EE6A6', 0.35);
    this._spawnParticles(b.tx, b.tz, 12, '#A6FFE0');
    this.hazardZones.push({ kind: 'soup', x: b.tx, z: b.tz, r: 3.1, timer: 6.5, tickCd: 0 });
  }

  _updateHazardZones(dt) {
    const p = this.player;
    const keep = [];
    for (const hz of this.hazardZones) {
      hz.timer -= dt;
      if (hz.kind === 'soup') {
        hz.tickCd -= dt;
        if (Math.hypot(p.x - hz.x, p.z - hz.z) <= hz.r + p.radius * 0.5) {
          p.slowedTimer = Math.max(p.slowedTimer, 0.35);
          if (!p.inWater) p.burnTimer = Math.max(p.burnTimer || 0, 2.5);
          if (hz.tickCd <= 0) {
            hz.tickCd = 0.65;
            this._damagePlayer(6, hz.x, hz.z, '滚烫丝瓜汤!');
          }
        }
        if (hz.timer > 0) keep.push(hz);
      } else if (hz.kind === 'meeting_safe') {
        if (hz.timer <= 0) {
          const inCircle = Math.hypot(p.x - hz.x, p.z - hz.z) <= hz.r + 0.4;
          sfx.ultimateSlam();
          this._spawnRing(hz.x, hz.z, 26, inCircle ? '#2EE6A6' : '#D62839', 0.45);
          if (inCircle) {
            this.juice.addFrenzy(15);
            this.juice.feedback('medium', { x: p.x, y: 2.3, z: p.z }, this.camera, {
              callout: '准时打卡 +15%狂热!', color: '#2EE6A6', isCrit: true,
            });
          } else {
            this._damagePlayer(26, hz.x, hz.z, '早会迟到扣薪!');
          }
          continue;
        }
        keep.push(hz);
      } else if (hz.kind === 'lightning') {
        if (hz.timer <= 0) {
          this.weatherState.lightningFlash = 0.25;
          sfx.shieldBreak();
          this._spawnRing(hz.x, hz.z, hz.r + 1.2, '#00E5FF', 0.38);
          this._spawnParticles(hz.x, hz.z, 18, '#FFD166');
          // Lightning strikes outdoor targets; indoor roofs shield cleanly!
          for (const e of [...this.enemies]) {
            if (getInteriorBuildingAt(e.x, e.z)) continue;
            if (Math.hypot(e.x - hz.x, e.z - hz.z) <= hz.r + e.radius) {
              const isWet = (e.wetTimer || 0) > 0 || Boolean(getWaterPoolAt(e.x, e.z)) || this._isInRainPuddle(e.x, e.z);
              const lDmg = isWet ? 102 : 68;
              this._damageEnemy(e, lDmg, {
                stun: isWet ? 1.85 : 1.0,
                tier: 'heavy',
                callout: isWet ? '感电落雷×1.5!' : '天雷轰顶!',
                color: '#00E5FF',
                breaksShield: true,
                pierceShield: true,
              });
            }
          }
          if (!getInteriorBuildingAt(p.x, p.z) && Math.hypot(p.x - hz.x, p.z - hz.z) <= hz.r + p.radius * 0.4) {
            if (p.dashTimer > 0 || p.invuln > 0) {
              this.juice.addFrenzy(10);
              this.juice.spawnFloater({ x: p.x, y: 2.3, z: p.z }, this.camera, {
                callout: '极限避雷 +10%狂热!', color: '#00E5FF', tier: 'small',
              });
            } else {
              this._damagePlayer(p.wetTimer > 0 ? 30 : 22, hz.x, hz.z, p.wetTimer > 0 ? '湿身触电!' : '被雷劈了!');
            }
          }
          continue;
        }
        keep.push(hz);
      }
    }
    this.hazardZones = keep;
  }

  _detonateBeam(b) {
    const wp = b.wp;
    this._spawnRing(b.x, b.z, wp.aoeRadius, '#E03E73', 0.35);
    this._spawnParticles(b.x, b.z, 12, '#00D8F5');
    this.slowZones.push({ x: b.x, z: b.z, r: wp.aoeRadius, timer: wp.slowZoneDuration });
    for (const e of [...this.enemies]) {
      const dx = b.x - e.x;
      const dz = b.z - e.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= wp.aoeRadius + e.radius) {
        const pull = Math.min(dist * 0.65, wp.pullStrength);
        const moved = resolveCircleBuildings(e.x + (dx / (dist || 1)) * pull, e.z + (dz / (dist || 1)) * pull, e.radius);
        e.x = moved.x;
        e.z = moved.z;
        this._damageEnemy(e, Math.round(wp.aoeDamage * this._getDamageMult()), {
          stun: wp.aoeStun, tier: 'medium', callout: '吸管聚怪!', color: '#E03E73', pierceShield: true,
        });
      }
    }
  }

  _detonateLycheeMortar(b) {
    const wp = b.wp;
    sfx.firecrackerPop();
    this._spawnRing(b.x, b.z, wp.aoeRadius, '#D64538', 0.35);
    this._spawnImpactStar(b.x, b.z, 2.3, '#FFD166', null);
    this._spawnConfetti(b.x, b.z, 18, ['#D64538', '#FFD166', '#FFB608', '#FBF7EC']);
    this._spawnParticles(b.x, b.z, 16, '#FFD166');
    this._hitWorldPropsInRadius(b.x, b.z, wp.aoeRadius, true, false);
    for (const e of [...this.enemies]) {
      const dist = Math.hypot(e.x - b.x, e.z - b.z);
      if (dist <= wp.aoeRadius + e.radius) {
        const kb = wp.effectiveKnockback || wp.knockback;
        this._damageEnemy(e, b.dmg, {
          kx: ((e.x - b.x) / (dist || 1)) * kb,
          kz: ((e.z - b.z) / (dist || 1)) * kb,
          stun: wp.effectiveStun || wp.stun,
          tier: 'heavy',
          callout: '荔枝轰炸!',
          color: '#D64538',
          pierceShield: true,
          breaksShield: true,
          sourceWeapon: wp,
        });
      }
    }
    for (let i = 0; i < wp.clusterCount; i++) {
      const a = (i / wp.clusterCount) * Math.PI * 2 + Math.random() * 0.6;
      const cx = b.x + Math.cos(a) * 2.7;
      const cz = b.z + Math.sin(a) * 2.7;
      this._spawnRing(cx, cz, wp.clusterRadius, '#FFD166', 0.25);
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - cx, e.z - cz) <= wp.clusterRadius + e.radius) {
          this._damageEnemy(e, Math.round(wp.clusterDamage * this._getDamageMult(wp)), { tier: 'small', color: '#FFB608', pierceShield: true, sourceWeapon: wp });
        }
      }
    }
  }

  _updateSlowZones(dt) {
    for (const z of this.slowZones) {
      z.timer -= dt;
      for (const e of this.enemies) {
        if (Math.hypot(e.x - z.x, e.z - z.z) <= z.r + e.radius) e.slowTimer = Math.max(e.slowTimer, 0.3);
      }
    }
    this.slowZones = this.slowZones.filter((z) => z.timer > 0);
  }

  // ===================== 掉落物与金币磁吸 =====================
  _updateDrops(dt) {
    const p = this.player;
    const magnetRange = this.gameMode === 'endless' || this.hasCharm('magnet_pouch') ? 9.0 : 2.8;
    const keep = [];
    for (const d of this.drops) {
      if (d.pickupDelay > 0) {
        d.pickupDelay -= dt;
        keep.push(d);
        continue;
      }
      const dx = p.x - d.x;
      const dz = p.z - d.z;
      const dist = Math.hypot(dx, dz);
      if (dist < magnetRange) {
        d.x += (dx / (dist || 1)) * 13 * dt;
        d.z += (dz / (dist || 1)) * 13 * dt;
      }
      if (dist < 1.35 && this._collectDrop(d)) continue;
      keep.push(d);
    }
    this.drops = keep;
  }

  _collectDrop(d) {
    if (d.kind === 'coin') {
      if (this.gameMode === 'endless') {
        this.endlessGold += d.amount;
        this.endlessTotalScore += d.amount;
      } else {
        this.profile.cash += d.amount;
        this._commitProfile();
      }
      sfx.uiClick();
      this.juice.spawnFloater({ x: this.player.x, y: 2.2, z: this.player.z }, this.camera, {
        text: `+¥${d.amount}`, color: '#FFD166', tier: 'small',
      });
      return true;
    }
    if (d.kind === 'keycard') {
      this.keycards += 1;
      sfx.lootReveal('epic');
      this.toast('拾取【404 门禁金卡】！可刷开 404 摸鱼金库或泡脚苑秘密撤离点！');
      this.emitHud();
      return true;
    }
    if (d.kind === 'consumable') {
      this.consumables[d.consumableId] = (this.consumables[d.consumableId] || 0) + 1;
      sfx.pickup(false);
      this.toast(`拾取【${CONSUMABLES[d.consumableId].name}】！`);
      this.emitHud();
      return true;
    }
    if (d.kind === 'weapon') {
      const curr = this.weapons[d.weaponIdx];
      if (!curr.unlocked || isHigherRarity(d.tier, curr.tier) || d.tier === curr.tier) {
        this.weapons[d.weaponIdx] = createWeaponState(
          d.weaponIdx,
          d.tier,
          true,
          1.0,
          this.gameMode === 'extraction' ? this.profile.weaponMods?.[d.weaponIdx] : null,
        );
        if (this.weaponIndex === d.weaponIdx) this.player.weapon = this.weapons[d.weaponIdx];
        sfx.lootReveal(d.tier);
        this.dispatchEvent(new CustomEvent('loot-reveal', {
          detail: {
            isWeapon: true,
            weapon: this.weapons[d.weaponIdx],
            note: !curr.unlocked ? `战局摸出新武器！按 ${d.weaponIdx + 1} 切换，成功撤离即永久解锁！` : `按 ${d.weaponIdx + 1} 立即切换使用！`,
          },
        }));
      } else {
        sfx.uiClick();
        this.toast(`已有更高阶【${curr.name}】，已折算狂热能量 +18%`);
        this.juice.addFrenzy(18);
      }
      this.emitHud();
      return true;
    }
    if (d.kind === 'loot') {
      if (this.bag.length >= this.maxBag) {
        this.toast(this.isTouchDevice ? `背包已满（${this.maxBag}/${this.maxBag}）！点顶栏背包整理` : `背包已满（${this.maxBag}/${this.maxBag}）！按 B 整理或丢弃低价物`);
        d.pickupDelay = 1.6;
        return false;
      }
      this._grantLootItem(d.item);
      return true;
    }
    return true;
  }

  _grantLootItem(item, note = this.isTouchDevice ? '已收入背包 · 点按钮快塞安全袋' : '已收入背包 · 按 G 或点按钮快塞护肚安全袋') {
    let lockedToSafe = false;
    if (this.bag.length < this.maxBag) {
      this.bag.push(item);
      this.latestLootUid = item.uid;
    } else if (this.safeItems.length < this.maxSafe) {
      this.safeItems.push(item);
      lockedToSafe = true;
      this.latestLootUid = null;
      note = '背包已满，已自动锁入护肚安全袋！';
    } else {
      this.drops.push({
        id: `drop_${Date.now()}_${Math.random()}`,
        kind: 'loot',
        item,
        x: this.player.x + 1.2,
        z: this.player.z + 0.8,
        rarity: item.rarity,
        color: LOOT_RARITY_META[item.rarity]?.color || '#1F9D6D',
        label: item.name,
        pickupDelay: 1.2,
      });
      this.toast(this.isTouchDevice ? `背包已满！【${item.name}】掉在脚边，点顶栏背包腾格` : `背包已满！【${item.name}】掉落在脚边，按 B 腾格拾取`);
      return;
    }
    if (item.rarity === 'legendary') {
      this.juice.triggerLegendaryReveal();
      this._spawnConfetti(this.player.x, this.player.z, 28, ['#FFD166', '#FFB608', '#D64538', '#FFF4D2']);
      this._spawnRing(this.player.x, this.player.z, 5.2, '#FFD166', 0.45);
      this.player.laughTimer = 1.4;
    } else if (item.rarity === 'epic') {
      this._spawnConfetti(this.player.x, this.player.z, 14, ['#9D6DF5', '#FFD166', '#FBF7EC']);
      this._spawnRing(this.player.x, this.player.z, 3.4, '#9D6DF5', 0.35);
    }
    sfx.lootReveal(item.rarity);
    const originScreen = this.camera.worldToScreen(this.player.x, 1.8, this.player.z);
    this.dispatchEvent(new CustomEvent('loot-reveal', {
      detail: { isWeapon: false, item, note, lockedToSafe, originScreen },
    }));
    this.emitHud();
  }

  // ===================== 地图小关卡与搜撤交互 =====================
  _findNearestInteractable() {
    const p = this.player;
    let best = null;
    let bestDist = Infinity;

    // Tier 1A: Traffic signal poles & enterable indoor props work in BOTH modes
    for (const pole of this.microStages.trafficPoles) {
      const d = Math.hypot(pole.x - p.x, pole.z - p.z);
      if (d <= pole.radius + 0.5 && d < bestDist) { bestDist = d; best = { kind: 'traffic_pole', pole }; }
    }
    for (const pr of INDOOR_PROPS) {
      const st = this.indoorPropStates.get(pr.id);
      if (!st || st.usesLeft <= 0) continue;
      const d = Math.hypot(pr.x - p.x, pr.z - p.z);
      if (d <= pr.radius && d < bestDist) { bestDist = d; best = { kind: 'indoor_prop', prop: pr, usesLeft: st.usesLeft }; }
    }

    // Tier 1B: Extraction core interactables (never stolen by ambient props!)
    if (this.gameMode === 'extraction') {
      for (const ex of EXTRACTION_POINTS) {
        const d = Math.hypot(ex.x - p.x, ex.z - p.z);
        if (d <= ex.radius + 0.8 && d < bestDist) { bestDist = d; best = { kind: 'extract', ex }; }
      }
      for (const ch of this.chests) {
        if (ch.opened) continue;
        const d = Math.hypot(ch.x - p.x, ch.z - p.z);
        if (d <= 3.1 && d < bestDist) { bestDist = d; best = { kind: 'chest', chest: ch }; }
      }
      const sh = this.microStages.shutter;
      if (!sh.opened) {
        const d = Math.hypot(sh.x - p.x, sh.z - p.z);
        if (d <= sh.radius + 0.5 && d < bestDist) { bestDist = d; best = { kind: 'shutter', shutter: sh }; }
      }
      const duck = this.microStages.duck;
      if (!duck.claimed) {
        const d = Math.hypot(duck.switchX - p.x, duck.switchZ - p.z);
        if (d <= duck.radius + 0.6 && d < bestDist) { bestDist = d; best = { kind: 'duck_buoy', duck }; }
      }
      const vm = this.microStages.vending;
      if (vm.usesLeft > 0) {
        const d = Math.hypot(vm.x - p.x, vm.z - p.z);
        if (d <= vm.radius + 0.4 && d < bestDist) { bestDist = d; best = { kind: 'vending', vending: vm }; }
      }
    }
    if (best) return best;

    // Tier 2: 35 interactive street props across all 6 districts
    for (let i = 0; i < STREET_PROPS.length; i++) {
      const sp = STREET_PROPS[i];
      const st = this.streetPropStates.get(sp.id);
      if (!st || st.usesLeft <= 0 || st.cd > 0) continue;
      const d = Math.hypot(sp.x - p.x, sp.z - p.z);
      if (d <= sp.radius + 0.5 && d < bestDist) {
        bestDist = d;
        best = { kind: 'street_prop', prop: sp, state: st };
      }
    }
    if (best) return best;

    // Tier 3: Trees, café umbrellas, nearby cars/taxis & non-enterable shopfront doors
    for (let i = 0; i < TREES.length; i++) {
      const tr = TREES[i];
      const st = this.treeStates[i];
      const d = Math.hypot(tr.x - p.x, tr.z - p.z);
      if (d <= 3.0) {
        const score = d - (st && !st.looted ? 0.6 : 0);
        if (score < bestDist) {
          bestDist = score;
          best = { kind: 'tree', idx: i, tree: tr, looted: Boolean(st?.looted) };
        }
      }
    }
    for (let i = 0; i < UMBRELLAS.length; i++) {
      const um = UMBRELLAS[i];
      const st = this.umbrellaStates[i];
      const d = Math.hypot(um.x - p.x, um.z - p.z);
      if (d <= 2.6 && d < bestDist) {
        bestDist = d;
        best = { kind: 'umbrella', idx: i, umbrella: um, collapsed: Boolean(st?.collapsed) };
      }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const d = Math.hypot(v.x - p.x, v.z - p.z);
      if (d <= 3.3 && v.hitCd <= 0 && d < bestDist) {
        bestDist = d;
        best = { kind: 'vehicle', vehicle: v };
      }
    }
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      if (!b.sign || b.enterable || this.visitedShops.has(b.id)) continue;
      const doorX = (b.x0 + b.x1) * 0.5;
      const doorZ = b.z1 + 1.2;
      const d = Math.hypot(doorX - p.x, doorZ - p.z);
      if (d <= 3.3 && d < bestDist) {
        bestDist = d;
        best = { kind: 'shopfront', building: b };
      }
    }
    return best;
  }

  _giveBonusCash(amt, wx, wz, callout = '') {
    if (this.gameMode === 'endless') {
      this.endlessGold += amt;
      this.endlessTotalScore += amt;
    } else {
      this.profile.cash += amt;
      this._commitProfile();
    }
    this.juice.spawnFloater({ x: wx, y: 2.3, z: wz }, this.camera, {
      callout: callout || `摸出 ¥${amt}!`, text: `+¥${amt}`, color: '#FFD166', tier: 'medium',
    });
  }

  _hitWorldPropsInRadius(wx, wz, rad, fromAttack = true, solidOnly = false) {
    let hitSolid = false;
    for (let i = 0; i < STREET_PROPS.length; i++) {
      const sp = STREET_PROPS[i];
      if (!['hydrant', 'power_box', 'speaker', 'rummage_bin', 'tea_stall', 'bounce_pad'].includes(sp.kind)) continue;
      const st = this.streetPropStates.get(sp.id);
      if (!st || st.usesLeft <= 0 || st.cd > 0) continue;
      if (Math.hypot(sp.x - wx, sp.z - wz) <= rad + 0.95) {
        this._triggerStreetProp(sp, st, fromAttack);
        hitSolid = true;
        if (solidOnly) break;
      }
    }
    if (!solidOnly) {
      for (let i = 0; i < TREES.length; i++) {
        const st = this.treeStates[i];
        if (!st || st.shakeTimer > 0) continue;
        if (Math.hypot(TREES[i].x - wx, TREES[i].z - wz) <= rad + 1.15) {
          this._triggerTree(i, true);
        }
      }
      for (let i = 0; i < UMBRELLAS.length; i++) {
        const st = this.umbrellaStates[i];
        if (!st || st.popTimer > 0) continue;
        if (Math.hypot(UMBRELLAS[i].x - wx, UMBRELLAS[i].z - wz) <= rad + 0.95) {
          this._triggerUmbrella(i, true);
        }
      }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.hitCd > 0) continue;
      if (Math.abs(v.x - wx) <= rad + 1.8 && Math.abs(v.z - wz) <= rad + 1.1) {
        this._triggerVehicleInteract(v, true);
        hitSolid = true;
      }
    }
    return hitSolid;
  }

  _triggerStreetProp(sp, st, fromAttack = false) {
    if (!sp || !st || st.usesLeft <= 0 || st.cd > 0) return;
    const p = this.player;

    if (sp.kind === 'hydrant') {
      st.cd = 22;
      st.activeTimer = 3.2;
      sfx.poolSplash();
      this._spawnRing(sp.x, sp.z, 6.5, '#56B8FF', 0.42);
      this._spawnParticles(sp.x, sp.z, 18, '#8BF3FF');
      if (Math.hypot(p.x - sp.x, p.z - sp.z) <= 6.5) {
        if (p.burnTimer > 0) {
          p.burnTimer = 0;
          p.burnTickCd = 0;
        }
        p.wetTimer = 4.0;
      }
      for (const e of [...this.enemies]) {
        const dx = e.x - sp.x;
        const dz = e.z - sp.z;
        const d = Math.hypot(dx, dz);
        if (d <= 6.5 + e.radius) {
          e.wetTimer = 5.0;
          this._damageEnemy(e, 18, {
            kx: (dx / (d || 1)) * 4.5, kz: (dz / (d || 1)) * 4.5,
            stun: 1.1, tier: 'medium', callout: '水栓爆喷!', color: '#56B8FF', pierceShield: false,
          });
        }
      }
      this.toast('消防水栓爆喷高压水柱！范围湿身+感电翻倍！');
    } else if (sp.kind === 'rummage_bin') {
      st.usesLeft = 0;
      sfx.lootReveal('rare');
      this._spawnParticles(sp.x, sp.z, 12, '#FFD166');
      const roll = Math.random();
      if (roll < 0.32) {
        const cid = Math.random() < 0.55 ? 'soda' : 'mint';
        this.consumables[cid] = (this.consumables[cid] || 0) + 1;
        this.juice.spawnFloater({ x: sp.x, y: 2.3, z: sp.z }, this.camera, {
          callout: '翻出补给!', text: `+1 ${CONSUMABLES[cid].name}`, color: '#2EE6A6', tier: 'medium',
        });
        this.toast(`翻开【${sp.name}】，捡到 1 份【${CONSUMABLES[cid].name}】！`);
      } else {
        const cash = 180 + Math.floor(Math.random() * 170);
        this._giveBonusCash(cash, sp.x, sp.z, '翻出摸鱼私房钱!');
        this.toast(`从【${sp.name}】里掏出前同事藏的私房钱 +¥${cash}！`);
      }
    } else if (sp.kind === 'tea_stall') {
      st.usesLeft = 0;
      if (fromAttack) {
        sfx.soupSplash(false);
        this._spawnRing(sp.x, sp.z, 3.6, '#1F9D6D', 0.36);
        this._spawnParticles(sp.x, sp.z, 12, '#87E8B5');
        this.slowZones.push({ x: sp.x, z: sp.z, r: 3.6, timer: 4.0 });
        this.toast('一巴掌打翻免费凉茶桶！洒出一地冰凉茶黏住追兵！');
      } else {
        sfx.soda();
        const heal = 18;
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.burnTimer = 0;
        p.slowedTimer = 0;
        this.alert = Math.max(0, this.alert - 0.10);
        this._spawnParticles(p.x, p.z, 10, '#2EE6A6');
        this.juice.spawnFloater({ x: p.x, y: 2.3, z: p.z }, this.camera, {
          callout: '咕咚一口凉茶!', text: `+${heal} HP · -10%警戒`, color: '#2EE6A6', tier: 'medium',
        });
        this.toast(`饮用【${sp.name}】，回血 +${heal} 并降火退警戒！`);
      }
    } else if (sp.kind === 'speaker') {
      st.cd = 20;
      st.activeTimer = 7.0;
      sfx.uiClick();
      this._spawnRing(sp.x, sp.z, 18.0, '#FFD166', 0.52);
      let lured = 0;
      for (const e of this.enemies) {
        if (e.elite || e.stolenItem) continue;
        if (Math.hypot(e.x - sp.x, e.z - sp.z) <= 18.5) {
          e.aggro = true;
          e.decoyX = sp.x;
          e.decoyZ = sp.z;
          e.decoyTimer = 5.0;
          lured++;
        }
      }
      this.juice.spawnFloater({ x: sp.x, y: 2.4, z: sp.z }, this.camera, {
        callout: '广场舞神曲启动!', text: lured > 0 ? `吸引 ${lured} 怪!` : '全街晃脑中!', color: '#FFD166', tier: 'medium',
      });
      this.toast(`【${sp.name}】外放最强BGM！周边异常体全被吸引过去扭秧歌！`);
    } else if (sp.kind === 'bounce_pad') {
      st.cd = 3.5;
      st.popTimer = 0.45;
      sfx.slurpPop();
      this._spawnRing(sp.x, sp.z, 4.2, '#FFB608', 0.35);
      p.bounceTimer = 0.62;
      p.y = Math.max(p.y || 0, 0.35);
      p.speedBoostTimer = Math.max(p.speedBoostTimer, 1.8);
      p.invuln = Math.max(p.invuln, 0.65);
      for (const e of [...this.enemies]) {
        const dx = e.x - sp.x;
        const dz = e.z - sp.z;
        const d = Math.hypot(dx, dz);
        if (d <= 4.2 + e.radius) {
          this._damageEnemy(e, 14, {
            kx: (dx / (d || 1)) * 4.8, kz: (dz / (d || 1)) * 4.8,
            stun: 0.9, tier: 'small', callout: '气垫弹飞!', color: '#FFB608',
          });
        }
      }
      this.juice.spawnFloater({ x: p.x, y: 2.6, z: p.z }, this.camera, {
        callout: '弹簧飞蛙!', text: '凌空免伤+提速!', color: '#FFB608', tier: 'medium',
      });
    } else if (sp.kind === 'bench') {
      st.usesLeft -= 1;
      sfx.uiClick();
      p.hp = Math.min(p.maxHp, p.hp + 10);
      p.speedBoostTimer = Math.max(p.speedBoostTimer, 1.2);
      this.juice.addFrenzy(12);
      this._spawnParticles(sp.x, sp.z, 8, '#FFD166');
      this.juice.spawnFloater({ x: p.x, y: 2.3, z: p.z }, this.camera, {
        callout: '长椅摸鱼小憩!', text: '+10 HP · +12%狂热', color: '#2EE6A6', tier: 'medium',
      });
      this.toast(`在【${sp.name}】坐着发了 1 秒呆，回 10 血 + 12% 狂热！`);
    } else if (sp.kind === 'power_box') {
      st.cd = 24;
      st.activeTimer = 1.4;
      sfx.shieldBreak();
      this._spawnRing(sp.x, sp.z, 7.0, '#00E5FF', 0.44);
      this._spawnParticles(sp.x, sp.z, 18, '#FFD166');
      for (const e of [...this.enemies]) {
        const d = Math.hypot(e.x - sp.x, e.z - sp.z);
        if (d <= 7.0 + e.radius) {
          const isWet = (e.wetTimer || 0) > 0 || Boolean(getWaterPoolAt(e.x, e.z)) || this._isInRainPuddle(e.x, e.z);
          this._damageEnemy(e, isWet ? 88 : 36, {
            stun: isWet ? 2.8 : 1.8, tier: 'heavy',
            callout: isWet ? '电箱感电×2!' : '高压麻痹!', color: '#00E5FF',
            breaksShield: true, pierceShield: isWet,
          });
        }
      }
      this.toast('街头配电箱过载放电！湿身目标直接双倍感电僵直！');
    }
    this.emitHud();
  }

  _triggerTree(idx, fromAttack = false) {
    const tr = TREES[idx];
    const st = this.treeStates[idx];
    if (!tr || !st) return;
    st.shakeTimer = 0.48;
    const col = tr.kind === 'kapok' ? '#EA8B71' : tr.kind === 'bauhinia' ? '#F0B2C5' : '#87C16B';
    this._spawnParticles(tr.x, tr.z, 10, col);
    if (!st.looted) {
      st.looted = true;
      sfx.lootReveal('common');
      this.juice.addFrenzy(8);
      const wp = this.weapons[this.weaponIndex];
      if (wp && wp.magSize > 0 && wp.ammo < wp.magSize) {
        const addAmmo = Math.max(2, Math.ceil(wp.magSize * 0.25));
        wp.ammo = Math.min(wp.magSize, wp.ammo + addAmmo);
      }
      if (Math.random() < 0.22) {
        this._spawnConsumableDrop(tr.x + 1.0, tr.z + 1.0, 'soda');
        this.toast('摇大树掉下 1 瓶路人藏的冰阔落！');
      } else {
        this._giveBonusCash(100, tr.x, tr.z, '树冠震出私房钱!');
      }
      this.emitHud();
    } else if (!fromAttack) {
      this.juice.spawnFloater({ x: tr.x, y: 2.5, z: tr.z }, this.camera, {
        text: '沙沙落花~', color: col, tier: 'small',
      });
    }
  }

  _triggerUmbrella(idx, fromAttack = false) {
    const um = UMBRELLAS[idx];
    const st = this.umbrellaStates[idx];
    if (!um || !st) return;
    st.collapsed = !st.collapsed;
    st.popTimer = 0.45;
    sfx.slurpPop();
    this._spawnRing(um.x, um.z, 3.0, '#FBF7EC', 0.28);
    for (const e of [...this.enemies]) {
      const dx = e.x - um.x;
      const dz = e.z - um.z;
      const d = Math.hypot(dx, dz);
      if (d <= 3.0 + e.radius) {
        this._damageEnemy(e, 8, {
          kx: (dx / (d || 1)) * 2.8, kz: (dz / (d || 1)) * 2.8,
          stun: 0.4, tier: 'small', callout: '雨伞弹开!', color: '#FBF7EC',
        });
      }
    }
    if (!st.looted) {
      st.looted = true;
      this._giveBonusCash(80, um.x, um.z, '伞座底摸出 ¥80!');
    } else if (!fromAttack) {
      this.toast(st.collapsed ? '收起阳伞' : '弹开阳伞');
    }
    this.emitHud();
  }

  _triggerShopfront(b) {
    if (!b || this.visitedShops.has(b.id)) return;
    this.visitedShops.add(b.id);
    sfx.uiClick();
    const doorX = (b.x0 + b.x1) * 0.5;
    const doorZ = b.z1 + 1.0;
    const roll = Math.random();
    if (roll < 0.34) {
      const heal = 10;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      this.juice.spawnFloater({ x: doorX, y: 2.4, z: doorZ }, this.camera, {
        callout: '门店免费试吃!', text: `+${heal} HP`, color: '#2EE6A6', tier: 'medium',
      });
      this.toast(`敲开【${b.sign || b.name}】老板窗，白嫖一口试吃 +10 血！`);
    } else if (roll < 0.68) {
      this.juice.addFrenzy(10);
      this.juice.spawnFloater({ x: doorX, y: 2.4, z: doorZ }, this.camera, {
        callout: '店员呐喊助威!', text: '+10% 狂热', color: '#FFB608', tier: 'medium',
      });
      this.toast(`路过【${b.sign || b.name}】，店员喊了一声加油 +10% 狂热！`);
    } else {
      this._giveBonusCash(150, doorX, doorZ, '薅到店庆红包!');
      this.toast(`在【${b.sign || b.name}】门口薅到店庆代金券 +¥150！`);
    }
    this.emitHud();
  }

  _triggerVehicleInteract(v, fromAttack = false) {
    if (!v || v.hitCd > 0) return;
    v.hitCd = 0.85;
    sfx.carHornDidi(fromAttack);
    if (fromAttack) {
      v.honkBoost = 1.6;
      this._spawnParticles(v.x, v.z, 6, '#FFD166');
      this.juice.spawnFloater({ x: v.x, y: 2.0, z: v.z }, this.camera, {
        text: v.kind === 'taxi' ? '打招呼嘀嘀!' : '别拍引擎盖!', color: '#FFD166', tier: 'small',
      });
    } else {
      this.juice.addFrenzy(5);
      this.juice.spawnFloater({ x: this.player.x, y: 2.2, z: this.player.z }, this.camera, {
        callout: '礼貌让行!', text: '+5% 狂热', color: '#2EE6A6', tier: 'small',
      });
      this.toast('礼貌冲路过司机挥手致意，获得 +5% 狂热好心情！');
      this.emitHud();
    }
  }

  _tryInstantInteract() {
    const target = this._findNearestInteractable();
    if (!target) return;
    if (target.kind === 'traffic_pole') {
      const cur = this.microStages.trafficMode;
      const next = cur === 'normal' ? 'turbo' : cur === 'turbo' ? 'stop' : 'normal';
      this.microStages.trafficMode = next;
      this.microStages.trafficTimer = next === 'turbo' ? 12 : next === 'stop' ? 10 : 0;
      sfx.carHornDidi(next === 'turbo');
      this.toast(next === 'turbo' ? '绿灯狂飙（12s）！引盾牌怪上路让出租车撞飞！' : next === 'stop' ? '红灯全停（10s）！安心过街！' : '红绿灯恢复正常');
      this.emitHud();
    } else if (target.kind === 'duck_buoy') {
      const duck = target.duck;
      if (!duck.summoned) this._summonPoolDuck();
      else if (duck.docked && !duck.claimed) {
        duck.claimed = true;
        this._grantLootItem(rollLootItem('duck', this.modeId), '小黄鸭私藏紫/金大货！');
        this._spawnWeaponDrop(duck.switchX + 1.5, duck.switchZ, 'epic');
        sfx.rubberDuckHonk();
      }
    } else if (target.kind === 'indoor_prop') {
      this._triggerIndoorProp(target.prop);
    } else if (target.kind === 'street_prop') {
      this._triggerStreetProp(target.prop, target.state, false);
    } else if (target.kind === 'tree') {
      this._triggerTree(target.idx, false);
    } else if (target.kind === 'umbrella') {
      this._triggerUmbrella(target.idx, false);
    } else if (target.kind === 'shopfront') {
      this._triggerShopfront(target.building);
    } else if (target.kind === 'vehicle') {
      this._triggerVehicleInteract(target.vehicle, false);
    }
  }

  _triggerIndoorProp(pr) {
    const st = this.indoorPropStates.get(pr.id);
    if (!st || st.usesLeft <= 0) return;
    st.usesLeft -= 1;

    if (pr.kind === 'fridge_soda') {
      this.consumables.soda = (this.consumables.soda || 0) + 1;
      sfx.lootReveal('rare');
      this._spawnParticles(pr.x, pr.z, 10, '#8BF3FF');
      this.toast('叮咚！从【404便利店冷柜】免费顺出 1 瓶冰镇快乐水！');
    } else if (pr.kind === 'soup_stove') {
      const heal = 25;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      sfx.soupSplash(false);
      this._spawnParticles(pr.x, pr.z, 10, '#FFD166');
      this.juice.spawnFloater({ x: this.player.x, y: 2.3, z: this.player.z }, this.camera, {
        callout: '免费加蛋老汤!', text: `+${heal} HP`, color: '#2EE6A6', tier: 'medium',
      });
      this.toast('喝了一大口【加蛋不加价汤锅】热汤，回复 25 血！也可把怪拍进锅触发爆炒！');
    } else if (pr.kind === 'gacha_machine') {
      sfx.vendingBang();
      this._spawnConfetti(pr.x, pr.z, 18, ['#FFD166', '#2EE6A6', '#FF6B9D', '#8965F5']);
      if (Math.random() < 0.22) {
        const ambush = this._createEnemy('popup', pr.x + 1.8, pr.z + 2.0, this.gameMode === 'endless' ? this.endlessFloor : 1);
        ambush.aggro = true;
        this.toast('哎呀扭蛋机炸出 1 只偷藏盲盒的负鼠！快拍晕它抢红包！');
      } else if (this.gameMode === 'extraction') {
        this._grantLootItem(rollLootItem('high', this.modeId), '盲盒扭蛋机一发入魂！');
      } else {
        this.endlessGold += 110;
        this.endlessTotalScore += 110;
        this.toast('巨型扭蛋机欧皇爆发：+¥110 局内金币！');
      }
    }
    this.emitHud();
  }

  _summonPoolDuck() {
    const duck = this.microStages.duck;
    if (duck.summoned) return;
    duck.summoned = true;
    sfx.rubberDuckHonk();
    this.toast('嘎嘤~ 巨型小黄鸭正载着稀有紫箱向岸边游来！');
    this.emitHud();
  }

  _openArcadeShutter() {
    const sh = this.microStages.shutter;
    if (sh.opened) return;
    sh.opened = true;
    setMapRuntimeState({ shutterOpened: true });
    sfx.shutterOpen();
    this._spawnParticles(sh.x, sh.z, 18, '#FFD166');
    this._grantLootItem(rollLootItem('shutter', this.modeId), '骑楼密码暗库破译成功！');
    this._spawnWeaponDrop(sh.x - 1.2, sh.z + 1.4, Math.random() < 0.45 ? 'epic' : 'rare');
    this._spawnConsumableDrop(sh.x + 1.2, sh.z + 1.4, 'soda');
    this._addAlert(0.08);
    this.toast('骑楼密码暗库已敞开大门！可直接走进室内搜刮隐藏大箱！');
    this.emitHud();
  }

  _updateInteract(dt) {
    const target = this._findNearestInteractable();
    this.activeTarget = target;
    const chCfg = getCharacterById(this.player.charId || 'naiwa');
    const speedMult = (this.hasCharm('speed_sticker') ? 1.45 : 1.0) * (chCfg.lootSpeedMult || 1.0);

    if (!target || !this.interactHeld) {
      this.lootProgress = Math.max(0, this.lootProgress - dt * 2.5);
      this.extractProgress = Math.max(0, this.extractProgress - dt * 2.5);
      this.vendingProgress = Math.max(0, this.vendingProgress - dt * 2.5);
      this.shutterProgress = Math.max(0, this.shutterProgress - dt * 2.5);
      return;
    }

    if (target.kind === 'chest') {
      const ch = target.chest;
      if (ch.tier === 'vault' && this.keycards <= 0) {
        this.toast('404 黄金大金库需要【404 门禁金卡】！打大闹钟、拍贩卖机或在军械库采购！');
        this.interactHeld = false;
        return;
      }
      this.lootProgress += (dt * speedMult) / ch.duration;
      sfx.searchZipperTick(this.lootProgress);
      this.rummageSparkTick += dt;
      if (this.rummageSparkTick >= 0.24) {
        this.rummageSparkTick = 0;
        const gCol = ch.tier === 'vault' || ch.tier === 'nianli_vault' ? '#FFD166' : ch.tier === 'high' ? '#B57CFF' : '#FBF7EC';
        this.confetti.push({
          x: ch.x + (Math.random() - 0.5) * 0.9, y: 1.4, z: ch.z + (Math.random() - 0.5) * 0.6,
          vx: (Math.random() - 0.5) * 2.2, vy: 4.5, vz: (Math.random() - 0.5) * 1.8,
          w: 0.35, h: 0.25, rot: 0, spin: 0, vRot: 0, glyph: Math.random() < 0.65 ? '?' : '✦', color: gCol, life: 0.55, maxLife: 0.55,
        });
      }

      const alarmThreshold = this.hasCharm('quiet_headset') ? 0.68 : 0.34;
      if ((ch.tier === 'high' || ch.tier === 'vault' || ch.tier === 'nianli_vault') && !ch.alarmTriggered && this.lootProgress >= alarmThreshold) {
        ch.alarmTriggered = true;
        this._addAlert(ch.tier === 'high' ? 0.16 : 0.24);
        this._spawnAmbushWave(ch.x, ch.z, ch.tier === 'high' ? 2 : 3);
      }

      if (this.lootProgress >= 1) {
        this.lootProgress = 0;
        ch.opened = true;
        if (ch.tier === 'vault') { this.keycards -= 1; sfx.playMemeVoice('belly_laugh', 0.9, 800); }
        if (ch.tier === 'normal' && !this.hasCharm('quiet_headset')) this._addAlert(0.04);
        this._grantLootItem(ch.item);
        if (ch.tier === 'vault' || ch.tier === 'nianli_vault') {
          this._spawnWeaponDrop(ch.x + 1.5, ch.z + 1.2, 'legendary');
          this._spawnConsumableDrop(ch.x - 1.5, ch.z + 1.2, 'soda');
        } else if (ch.tier === 'high') {
          this._spawnWeaponDrop(ch.x + 1.2, ch.z + 1.0, Math.random() < 0.35 ? 'legendary' : 'epic');
        } else if (Math.random() < 0.35) {
          this._spawnWeaponDrop(ch.x + 1.0, ch.z + 0.9, 'rare');
        }
      }
    } else if (target.kind === 'shutter') {
      this.shutterProgress += (dt * speedMult) / target.shutter.holdDuration;
      sfx.searchZipperTick(this.shutterProgress);
      if (this.shutterProgress >= 1) { this.shutterProgress = 0; this._openArcadeShutter(); }
    } else if (target.kind === 'vending') {
      const vm = target.vending;
      this.vendingProgress += (dt * speedMult) / vm.holdDuration;
      if (this.vendingProgress >= 1) {
        this.vendingProgress = 0;
        vm.usesLeft -= 1;
        vm.shakeTimer = 0.45;
        sfx.vendingBang();
        this._spawnParticles(vm.x, vm.z, 10, '#FFD166');
        const unowned = CHARMS.filter((c) => !this.hasCharm(c.id));
        if (unowned.length > 0 && Math.random() < 0.7) {
          const picked = unowned[Math.floor(Math.random() * unowned.length)];
          this.charms.push(picked);
          sfx.lootReveal('epic');
          this.toast(`拍出异常挂件【${picked.name}】：${picked.desc}`);
        } else if (this.keycards === 0) {
          this._spawnKeycardDrop(vm.x + 1.6, vm.z + 1.2);
          this.toast('叮当！故障贩卖机吐出一张【404 门禁金卡】！');
        } else {
          this._spawnConsumableDrop(vm.x + 1.6, vm.z + 1.2, Math.random() < 0.5 ? 'soda' : 'mint');
        }
        this.emitHud();
      }
    } else if (target.kind === 'extract') {
      const ex = target.ex;
      const unlocked = this.runElapsed >= ex.unlockAtElapsed || (ex.earlyUnlockWithKeycard && this.keycards > 0);
      if (!unlocked) {
        this.toast(`【${ex.name}】还需 ${Math.ceil(ex.unlockAtElapsed - this.runElapsed)} 秒开放！`);
        this.interactHeld = false;
        return;
      }
      if (this.alert >= 0.65 && !this.extractAmbushTriggered) {
        this.extractAmbushTriggered = true;
        this._spawnAmbushWave(ex.x, ex.z, 2);
      }
      this.extractProgress += (dt * speedMult) / ex.holdDuration;
      sfx.extractHeartbeat(this.extractProgress);
      this.extractSparkTick += dt;
      if (this.extractSparkTick >= 0.08) {
        this.extractSparkTick = 0;
        const ang = Math.random() * Math.PI * 2;
        this.particles.push({
          x: ex.x + Math.cos(ang) * ex.radius * 0.9, y: 0.4, z: ex.z + Math.sin(ang) * ex.radius * 0.9,
          vx: -Math.cos(ang) * 4.2, vy: 3.4, vz: -Math.sin(ang) * 4.2,
          r: 0.2, color: this.extractProgress > 0.65 ? '#FFD166' : '#2EE6A6', life: 0.45, maxLife: 0.45,
        });
      }
      if (this.extractProgress >= 1) {
        this.extractProgress = 0;
        this._finishRun(true, `成功经由【${ex.name}】平安脱身！全部战利品与武器已入库！`);
      }
    }
  }

  _addAlert(delta) {
    const mode = RAID_MODES[this.modeId];
    const noiseMult = this.weapons[this.weaponIndex]?.mod?.alertNoiseMult || 1.0;
    this.alert = Math.min(1, this.alert + delta * (mode.alertGainMult || 1.0) * noiseMult);
  }

  _spawnAmbushWave(cx, cz, count = 2) {
    this.waveBanner = { text: '警报响起 · 盾牌/奶妈小队正在合围！', timer: 3.6 };
    const kinds = ['popup', 'lag', 'shield', 'healer', 'clock'];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random();
      const pos = resolveCircleBuildings(cx + Math.cos(a) * 13, cz + Math.sin(a) * 13, 1.2);
      const e = this._createEnemy(kinds[Math.floor(Math.random() * kinds.length)], pos.x, pos.z, 1);
      e.aggro = true;
    }
  }

  _spawnKeycardDrop(x, z) {
    this.drops.push({ id: `kc_${Date.now()}_${Math.random()}`, kind: 'keycard', x, z, rarity: 'epic', color: '#FFD166', label: '404门禁卡', pickupDelay: 0.25 });
  }

  _spawnWeaponDrop(x, z, tier = 'rare') {
    const weaponIdx = Math.floor(Math.random() * BASE_WEAPONS.length);
    const wp = BASE_WEAPONS[weaponIdx];
    const r = RARITIES[tier] || RARITIES.rare;
    this.drops.push({ id: `wp_${Date.now()}_${Math.random()}`, kind: 'weapon', weaponIdx, tier, x, z, rarity: tier, color: r.color, label: `[${r.label}]${wp.shortName}`, pickupDelay: 0.25 });
  }

  _spawnConsumableDrop(x, z, consumableId) {
    this.drops.push({ id: `con_${Date.now()}_${Math.random()}`, kind: 'consumable', consumableId, x, z, rarity: 'common', color: consumableId === 'soda' ? '#00C8EA' : '#1F9D6D', label: CONSUMABLES[consumableId].shortName, pickupDelay: 0.25 });
  }

  // ===================== 搜打撤结算（真实入库/风险损毁！） =====================
  _finishRun(success, copy) {
    this.state = 'result';
    this._freezeRendered = false;
    this.camera.setOverview(false);
    this.cancelHoldActions();
    sfx.stopMusic();

    const mode = RAID_MODES[this.modeId];
    const shBonus = getSafehouseBonusMult([...this.collectedMuseum]);
    const totalMult = mode.mult * shBonus.mult;
    const securedItems = success ? [...this.safeItems, ...this.bag] : [...this.safeItems];
    const lostItems = success ? [] : [...this.bag];

    const rawValue = securedItems.reduce((sum, i) => sum + i.value, 0);
    const finalValue = Math.round(rawValue * totalMult);

    let newlyUnlocked = 0;
    let highLootCount = 0;
    for (const item of securedItems) {
      if (item.rarity === 'epic' || item.rarity === 'legendary') highLootCount += 1;
      if (!this.collectedMuseum.has(item.id)) {
        this.collectedMuseum.add(item.id);
        newlyUnlocked += 1;
      }
      // Put extracted collectibles into Warehouse Stash (with raid + safehouse multiplier applied!)
      this.profile.stashLoot.push({ ...item, value: Math.round(item.value * totalMult) });
    }
    if (highLootCount > 0) this._recordBountyEvent('extract_high_loot', highLootCount);

    if (success) {
      // Return unused supplies & keep upgraded/discovered weapons permanently in Armory!
      this.profile.stashSupplies.soda = (this.profile.stashSupplies.soda || 0) + (this.consumables.soda || 0);
      this.profile.stashSupplies.mint = (this.profile.stashSupplies.mint || 0) + (this.consumables.mint || 0);
      this.profile.stashSupplies.keycard = (this.profile.stashSupplies.keycard || 0) + (this.keycards || 0);
      this.weapons.forEach((wp, i) => {
        if (wp.unlocked) {
          this.profile.unlockedWeapons[i] = true;
          if (isHigherRarity(wp.tier, this.profile.equippedWeaponTiers[i] || 'common')) {
            this.profile.equippedWeaponTiers[i] = wp.tier;
          }
        }
      });
      // Extraction kill bounty cash (boosted by Safehouse trophies!)
      this.profile.cash += Math.round(this.kills * 35 * totalMult);
    } else {
      // REAL EXTRACTION PENALTY: lose upgraded weapon tiers brought into raid (drop back to common backup!)
      // Purchased weapon mods remain safely owned in the workbench!
      this.profile.equippedWeaponTiers = ['common', 'common', 'common', 'common'];
    }

    this.profile.runCount += 1;
    if (finalValue > this.profile.bestValue) this.profile.bestValue = finalValue;
    this._commitProfile();

    if (success) sfx.playMemeVoice('belly_laugh', 0.94, 400);
    else sfx.frogRibbit(false);

    this.dispatchEvent(new CustomEvent('result', {
      detail: {
        isEndless: false,
        success,
        runNumber: this.profile.runCount,
        mode,
        copy,
        items: securedItems,
        lost: lostItems,
        safeItems: this.safeItems,
        rawValue,
        value: finalValue,
        kills: this.kills,
        parryCount: this.parryCount,
        maxCombo: this.juice.maxCombo,
        totalBank: this.profile.cash,
        stashValue: this.profile.stashLoot.reduce((s, i) => s + i.value, 0),
        bestValue: this.profile.bestValue,
        newlyUnlocked,
      },
    }));
  }

  _findNearestEnemy(x, z, maxR) {
    let best = null;
    let bestD = maxR;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  // ===================== 特效粒子 =====================
  _spawnParticles(x, z, count, color) {
    const isMobile = this.isMobileCoolMode();
    const maxCap = isMobile ? 65 : 180;
    const n = isMobile ? Math.max(1, Math.ceil(count * 0.65)) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      this.particles.push({
        x, y: 0.9 + Math.random() * 0.7, z,
        vx: Math.cos(a) * spd, vy: 3.5 + Math.random() * 4.5, vz: Math.sin(a) * spd,
        r: 0.16 + Math.random() * 0.18, color, life: 0.35 + Math.random() * 0.3, maxLife: 0.65,
      });
    }
    if (this.particles.length > maxCap) {
      this.particles.splice(0, this.particles.length - maxCap);
    }
  }

  _spawnRing(x, z, maxR, color, dur = 0.3) {
    this.rings.push({ x, z, maxR, color, age: 0, dur });
  }

  _spawnImpactStar(x, z, size = 1.4, color = '#FFD166', dirAng = null) {
    this.impactStars.push({ x, y: 1.5, z, size, color, dirAng, rot: Math.random() * Math.PI, age: 0, dur: 0.24 });
  }

  _spawnConfetti(x, z, count = 16, palette = ['#FFD166', '#D64538', '#1F9D6D', '#2487B5', '#FBF7EC']) {
    const isMobile = this.isMobileCoolMode();
    const maxCap = isMobile ? 40 : 120;
    const n = isMobile ? Math.max(2, Math.ceil(count * 0.6)) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      this.confetti.push({
        x, y: 1.5 + Math.random() * 0.8, z,
        vx: Math.cos(a) * spd, vy: 5.5 + Math.random() * 5.0, vz: Math.sin(a) * spd,
        w: 0.28 + Math.random() * 0.22, h: 0.18 + Math.random() * 0.16,
        rot: Math.random() * Math.PI * 2, spin: Math.random() * Math.PI, vRot: (Math.random() - 0.5) * 11,
        color: palette[i % palette.length], life: 0.75 + Math.random() * 0.45, maxLife: 1.2,
      });
    }
    if (this.confetti.length > maxCap) {
      this.confetti.splice(0, this.confetti.length - maxCap);
    }
  }

  _updateParticles(dt) {
    for (const pt of this.particles) { pt.life -= dt; pt.x += pt.vx * dt; pt.z += pt.vz * dt; pt.y = Math.max(0, pt.y + pt.vy * dt); pt.vy -= 14 * dt; }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.dur);
    for (const g of this.dashGhosts) g.life -= dt;
    this.dashGhosts = this.dashGhosts.filter((g) => g.life > 0);
    for (const arc of this.slapArcs) arc.age += dt;
    this.slapArcs = this.slapArcs.filter((arc) => arc.age < arc.dur);
    for (const st of this.impactStars) st.age += dt;
    this.impactStars = this.impactStars.filter((st) => st.age < st.dur);
    for (const c of this.confetti) {
      c.life -= dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y = Math.max(0.1, c.y + c.vy * dt);
      c.vy -= (c.glyph ? 4.5 : 10.5) * dt; c.vx *= 1 - Math.min(0.9, 1.8 * dt); c.vz *= 1 - Math.min(0.9, 1.8 * dt);
      c.rot += c.vRot * dt; c.spin += dt * 9;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0);
  }

  // ===================== 渲染管线 =====================
  _render(dt) {
    const ctx = this.ctx;
    const cam = this.camera;

    ctx.save();
    if (Math.abs(cam.shakeRoll) > 0.0002) {
      ctx.translate(cam.viewW * 0.5, cam.viewH * 0.5);
      ctx.rotate(cam.shakeRoll);
      ctx.translate(-cam.viewW * 0.5, -cam.viewH * 0.5);
    }

    this.arch.drawGroundLayer(ctx, cam, this.elapsed, this.weatherState);

    for (const sz of this.slowZones) {
      const p = cam.worldToScreen(sz.x, 0, sz.z);
      ctx.save();
      ctx.fillStyle = 'rgba(224, 62, 115, 0.22)';
      ctx.strokeStyle = '#E03E73';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, sz.r * cam.zoom, sz.r * cam.zoom * 0.56, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    for (const hz of this.hazardZones) {
      const p = cam.worldToScreen(hz.x, 0.04, hz.z);
      const u = cam.zoom;
      ctx.save();
      if (hz.kind === 'soup') {
        ctx.fillStyle = 'rgba(34, 197, 114, 0.26)';
        ctx.strokeStyle = '#2EE6A6';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, hz.r * u, hz.r * u * 0.56, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Boiling luffa bubbles
        for (let b = 0; b < 3; b++) {
          const ang = this.elapsed * 3 + b * 2.1;
          ctx.fillStyle = '#A6FFE0';
          ctx.beginPath();
          ctx.arc(p.sx + Math.cos(ang) * hz.r * 0.45 * u, p.sy + Math.sin(ang) * hz.r * 0.24 * u, u * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hz.kind === 'meeting_safe') {
        const pulse = 0.85 + Math.sin(this.elapsed * 10) * 0.15;
        ctx.fillStyle = `rgba(46, 230, 166, ${0.18 * pulse})`;
        ctx.strokeStyle = '#1F9D6D';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, hz.r * u, hz.r * u * 0.56, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.font = `900 ${Math.max(11, Math.round(u * 0.8))}px "PingFang SC", sans-serif`;
        ctx.fillStyle = '#1F9D6D';
        ctx.strokeStyle = '#FBF7EC';
        ctx.lineWidth = 3;
        ctx.textAlign = 'center';
        const mTxt = `早会站位圈 ${Math.max(0, hz.timer).toFixed(1)}s`;
        ctx.strokeText(mTxt, p.sx, p.sy);
        ctx.fillText(mTxt, p.sx, p.sy);
      } else if (hz.kind === 'lightning') {
        const prog = 1 - Math.max(0, hz.timer / (hz.maxTimer || 2.15));
        ctx.fillStyle = `rgba(137, 101, 245, ${0.16 + prog * 0.22})`;
        ctx.strokeStyle = prog > 0.72 ? '#FFD166' : '#00E5FF';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, hz.r * u, hz.r * u * 0.56, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, hz.r * prog * u, hz.r * prog * u * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = `900 ${Math.max(10, Math.round(u * 0.75))}px "PingFang SC", sans-serif`;
        ctx.fillStyle = '#00E5FF';
        ctx.strokeStyle = '#231E16';
        ctx.lineWidth = 2.8;
        ctx.textAlign = 'center';
        ctx.strokeText(`⚡ 落雷引怪 ${Math.max(0, hz.timer).toFixed(1)}s`, p.sx, p.sy);
        ctx.fillText(`⚡ 落雷引怪 ${Math.max(0, hz.timer).toFixed(1)}s`, p.sx, p.sy);
      }
      ctx.restore();
    }

    for (const r of this.rings) {
      const p = cam.worldToScreen(r.x, 0.1, r.z);
      const t = r.age / r.dur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(2, (1 - t) * 5);
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, r.maxR * t * cam.zoom, r.maxR * t * cam.zoom * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.gameMode === 'extraction') {
      for (const ex of EXTRACTION_POINTS) {
        const isActive = this.activeTarget?.kind === 'extract' && this.activeTarget.ex.id === ex.id;
        drawExtractionZone(ctx, cam, ex, this.elapsed, this.runElapsed, this.keycards, isActive, this.extractProgress);
      }
    }

    const drawList = [];
    const overview = Boolean(cam.overviewMode);
    const padX = this.isMobileCoolMode() ? 75 : 135;
    const padY = this.isMobileCoolMode() ? 85 : 145;
    const onScreen = (wx, wz, extraX = 0, extraY = 0) => {
      if (overview) return true;
      const p = cam.worldToScreen(wx, 0, wz);
      return p.sx >= -padX - extraX && p.sx <= cam.viewW + padX + extraX && p.sy >= -padY - extraY && p.sy <= cam.viewH + padY + extraY;
    };

    for (let i = 0; i < this.arch.buildingStamps.length; i++) {
      const st = this.arch.buildingStamps[i];
      if (!overview) {
        const sx0 = cam.halfW + (st.minIx - cam.ix) * cam.zoom;
        const sx1 = cam.halfW + (st.maxIx - cam.ix) * cam.zoom;
        const sy0 = cam.viewH * cam.anchorYRatio + (st.minIy - cam.iy) * cam.zoom;
        const sy1 = cam.viewH * cam.anchorYRatio + (st.maxIy - cam.iy) * cam.zoom;
        if (sx1 < -60 || sx0 > cam.viewW + 60 || sy1 < -60 || sy0 > cam.viewH + 60) continue;
      }
      drawList.push({ depth: st.baseDepth, draw: () => this.arch.drawBuildingStamp(ctx, cam, st) });
      const b = st.b;
      if (isBuildingOpenEnterable(b) && (this.arch.buildingFade.get(b.id) ?? 1.0) < 0.72) {
        for (const obs of (b.interior?.obstacles || [])) {
          drawList.push({
            depth: worldToIso((obs.x0 + obs.x1) * 0.5, 0, (obs.z0 + obs.z1) * 0.5).depth,
            draw: () => this.arch.drawInteriorObstacle(ctx, cam, obs),
          });
        }
        for (const pr of (b.interior?.props || [])) {
          drawList.push({
            depth: worldToIso(pr.x, 0, pr.z).depth,
            draw: () => this.arch.drawInteriorProp(ctx, cam, pr, this.indoorPropStates.get(pr.id), this.elapsed),
          });
        }
      }
    }
    for (let i = 0; i < TREES.length; i++) {
      const tree = TREES[i];
      if (!onScreen(tree.x, tree.z)) continue;
      const tState = this.treeStates[i];
      drawList.push({ depth: tree._depth ?? this._computePtDepth(tree.x, tree.z), draw: () => this.arch.drawTree(ctx, cam, tree, this.elapsed, tState) });
    }
    for (let i = 0; i < UMBRELLAS.length; i++) {
      const u = UMBRELLAS[i];
      if (!onScreen(u.x, u.z)) continue;
      const uState = this.umbrellaStates[i];
      drawList.push({ depth: u._depth ?? this._computePtDepth(u.x, u.z), draw: () => this.arch.drawUmbrella(ctx, cam, u, uState) });
    }
    for (let i = 0; i < STREET_PROPS.length; i++) {
      const sp = STREET_PROPS[i];
      if (!onScreen(sp.x, sp.z)) continue;
      const spState = this.streetPropStates.get(sp.id);
      drawList.push({ depth: sp._depth ?? this._computePtDepth(sp.x, sp.z), draw: () => drawStreetProp(ctx, cam, sp, spState, this.elapsed) });
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (!onScreen(v.x, v.z)) continue;
      drawList.push({ depth: this._computePtDepth(v.x, v.z), draw: () => drawVehicle(ctx, cam, v, this.modeId) });
    }
    for (let i = 0; i < this.chests.length; i++) {
      const ch = this.chests[i];
      if (!onScreen(ch.x, ch.z)) continue;
      const isT = this.activeTarget?.kind === 'chest' && this.activeTarget.chest.id === ch.id;
      drawList.push({ depth: ch._depth ?? this._computePtDepth(ch.x, ch.z), draw: () => drawChest(ctx, cam, ch, this.elapsed, isT, this.lootProgress) });
    }
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (!onScreen(d.x, d.z)) continue;
      drawList.push({ depth: this._computePtDepth(d.x, d.z), draw: () => drawGroundDrop(ctx, cam, d, this.elapsed) });
    }

    if (this.state !== 'menu') {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!onScreen(e.x, e.z)) continue;
        drawList.push({ depth: this._computePtDepth(e.x, e.z), draw: () => drawEnemy(ctx, cam, e, this.elapsed) });
      }
      drawList.push({ depth: this._computePtDepth(this.player.x, this.player.z), draw: () => drawNaiwaPuppet(ctx, cam, this.player, this.elapsed, dt) });
    }

    if (this.modeId === 'nianli') {
      const a = MICRO_STAGES.plazaArch;
      if (onScreen(a.x, a.z, 120, 120)) {
        drawList.push({ depth: this._computePtDepth(a.x, a.z), draw: () => this.arch.drawNianliArchway(ctx, cam, this.elapsed) });
      }
    }

    drawList.sort((a, b) => a.depth - b.depth);
    this._lastDrawCount = drawList.length;
    for (let i = 0; i < drawList.length; i++) drawList[i].draw();

    if (this.gameMode === 'extraction') {
      drawMicroStageProps(ctx, cam, this.microStages, this.elapsed, this.isTouchDevice);
    }
    drawInteractTargetHighlight(ctx, cam, this.activeTarget, this.elapsed);

    if (this.state !== 'menu') {
      drawEnemyTethersAndLasers(ctx, cam, this.enemies, this.elapsed);
      drawAutoLockOverlay(ctx, cam, this.getLockedEnemy(), this.elapsed);
    }

    if (this.dashGhosts.length) drawDashGhosts(ctx, cam, this.dashGhosts);
    drawCombatVFX(ctx, cam, { slapArcs: this.slapArcs, impactStars: this.impactStars, confetti: this.confetti });
    this._drawProjectilesAndParticles(ctx, cam);
    this.arch.drawWeatherOverlay(ctx, cam, dt, this.elapsed, {
      ...this.weatherState,
      player: this.state === 'playing' ? this.player : null,
      reducedMotion: this.juice.reducedMotion,
    });

    if (this.state === 'playing' && cam.overviewMode) {
      drawTacticalOverviewPins(ctx, cam, {
        player: this.player,
        zoneName: this.gameMode === 'endless' ? `无尽第${this.endlessFloor}层` : getZoneAt(this.player.x, this.player.z).short,
        extractions: this.gameMode === 'extraction' ? EXTRACTION_POINTS : [],
        chests: this.chests,
        microStages: this.microStages,
        runElapsed: this.runElapsed,
        keycards: this.keycards,
      }, this.elapsed);
    }

    if (this.state === 'playing' && cam.isPortrait && !cam.overviewMode) {
      this._drawPortraitEdgePings(ctx, cam);
    }

    ctx.restore();
  }

  /**
   * Portrait-mode screen-edge indicators for off-screen bosses, high-value chests & unlocked extracts.
   */
  _drawPortraitEdgePings(ctx, cam) {
    const padX = 20;
    const padTop = 94;
    const padBot = 178;
    const w = cam.viewW;
    const h = cam.viewH;
    const cx = w * 0.5;
    const cy = cam.getAnchorY ? cam.getAnchorY() : h * 0.435;
    const pings = [];

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dist = Math.hypot(e.x - this.player.x, e.z - this.player.z);
      if (dist > 34 && !e.elite) continue;
      const scr = cam.worldToScreen(e.x, 0.9, e.z);
      if (scr.sx >= 6 && scr.sx <= w - 6 && scr.sy >= padTop && scr.sy <= h - padBot) continue;
      pings.push({ sx: scr.sx, sy: scr.sy, color: e.elite ? '#D64538' : '#E87040', label: e.elite ? '首领' : '怪', prio: e.elite ? 3 : 1 });
    }
    if (this.gameMode === 'extraction') {
      for (const ch of this.chests) {
        if (ch.opened || (ch.tier !== 'vault' && ch.tier !== 'high' && ch.tier !== 'nianli_vault')) continue;
        if (Math.hypot(ch.x - this.player.x, ch.z - this.player.z) > 42) continue;
        const scr = cam.worldToScreen(ch.x, 0.5, ch.z);
        if (scr.sx >= 6 && scr.sx <= w - 6 && scr.sy >= padTop && scr.sy <= h - padBot) continue;
        pings.push({ sx: scr.sx, sy: scr.sy, color: '#E89B0C', label: '金箱', prio: 2 });
      }
      for (const ex of EXTRACTION_POINTS) {
        const unlocked = this.runElapsed >= ex.unlockAtElapsed || (ex.earlyUnlockWithKeycard && this.keycards > 0);
        if (!unlocked) continue;
        const scr = cam.worldToScreen(ex.x, 0.5, ex.z);
        if (scr.sx >= 6 && scr.sx <= w - 6 && scr.sy >= padTop && scr.sy <= h - padBot) continue;
        pings.push({ sx: scr.sx, sy: scr.sy, color: '#1F9D6D', label: '撤离', prio: 4 });
      }
    }

    pings.sort((a, b) => b.prio - a.prio);
    const shown = pings.slice(0, 5);
    for (const pg of shown) {
      const dx = pg.sx - cx;
      const dy = pg.sy - cy;
      const ang = Math.atan2(dy, dx);
      const minX = padX;
      const maxX = w - padX;
      const minY = padTop;
      const maxY = h - padBot;
      const tx = dx > 0 ? (maxX - cx) / dx : dx < 0 ? (minX - cx) / dx : 9999;
      const ty = dy > 0 ? (maxY - cy) / dy : dy < 0 ? (minY - cy) / dy : 9999;
      const t = Math.min(tx, ty, 1);
      const px = cx + dx * t;
      const py = cy + dy * t;

      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = pg.color;
      ctx.strokeStyle = '#231E16';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-16, -9, 32, 18, 9);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(8, -3.5);
      ctx.lineTo(8, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#FFFDF7';
      ctx.font = '900 9px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pg.label, -2, 0.5);
      ctx.restore();
    }
  }

  _drawProjectilesAndParticles(ctx, cam) {
    const u = cam.zoom;
    for (const b of this.projectiles) {
      if (b.kind === 'mortar') {
        const tp = cam.worldToScreen(b.tx, 0.05, b.tz);
        ctx.save();
        ctx.strokeStyle = '#D64538';
        ctx.fillStyle = 'rgba(214, 69, 56, 0.16)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(tp.sx, tp.sy, b.wp.aoeRadius * u * (0.4 + b.t * 0.6), b.wp.aoeRadius * u * 0.56 * (0.4 + b.t * 0.6), 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (b.kind === 'beam' && b.trail && b.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = '#00E5FF';
        ctx.lineWidth = Math.max(4, u * 0.48);
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        b.trail.forEach((pt, idx) => {
          const sp = cam.worldToScreen(pt.x, 1.1, pt.z);
          if (idx === 0) ctx.moveTo(sp.sx, sp.sy);
          else ctx.lineTo(sp.sx, sp.sy);
        });
        ctx.stroke();
        ctx.restore();
      }
      const p = cam.worldToScreen(b.x, b.y || 1.1, b.z);
      ctx.save();
      if (b.kind === 'text_bullet') {
        // M2 Physical Megaphone Chinese Meme Bullet Card!
        ctx.translate(p.sx, p.sy);
        ctx.rotate(b.reflected ? -0.14 : 0.08);
        const bw = Math.max(42, u * 3.1);
        const bh = Math.max(18, u * 1.25);
        ctx.fillStyle = b.reflected ? '#FFD166' : '#E03C31';
        ctx.strokeStyle = '#231E16';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = b.reflected ? '#231E16' : '#FFFDF7';
        ctx.font = `900 ${Math.max(10, Math.round(u * 0.72))}px "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.text || '你急了', 0, 1);
      } else if (b.kind === 'clap_wave') {
        const ang = Math.atan2(b.vz, b.vx);
        ctx.translate(p.sx, p.sy);
        ctx.rotate(ang);
        ctx.strokeStyle = b.reflected ? '#FFD166' : '#231E16';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(-u * 0.25, 0, u * 0.65, -0.85, 0.85);
        ctx.stroke();
        ctx.strokeStyle = b.reflected ? '#FBF7EC' : '#FFD166';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(-u * 0.25, 0, u * 0.65, -0.8, 0.8);
        ctx.stroke();
      } else {
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#231E16';
        ctx.lineWidth = 1.6;
        const rad = (b.kind === 'mortar' ? 0.52 : b.kind === 'enemy_soup' ? 0.46 : b.kind === 'sniper' ? 0.55 : b.kind === 'beam' ? 0.48 : 0.36) * u;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(p.sx - rad * 0.25, p.sy - rad * 0.25, rad * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const pt of this.particles) {
      const p = cam.worldToScreen(pt.x, pt.y, pt.z);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#231E16';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, pt.r * u, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // ===================== HUD 状态快照 =====================
  getStatus() {
    const p = this.player;
    const rank = this.juice.getComboRank();
    const zone = this.gameMode === 'endless'
      ? { id: 'endless', name: `无尽第 ${this.endlessFloor} 层 · ${this.endlessSector.name}`, short: `第${this.endlessFloor}层`, risk: `剩 ${this.enemies.length} 怪`, color: '#D64538' }
      : getZoneAt(p.x, p.z);
    const mode = RAID_MODES[this.modeId];
    const allLoot = [...this.bag, ...this.safeItems];
    const bagValue = allLoot.reduce((s, i) => s + i.value, 0);

    const parryReady = this.enemies.some((e) => (e.parryable && Math.hypot(e.x - p.x, e.z - p.z) <= PARRY_CONFIG.detectRadius + e.radius) || (e.sniperLockTimer > 0 && e.sniperLockTimer <= 0.36))
      || this.projectiles.some((b) => b.team === 'enemy' && Math.hypot(b.x - p.x, b.z - p.z) <= PARRY_CONFIG.detectRadius);

    let targetInfo = null;
    if (this.activeTarget) {
      const t = this.activeTarget;
      if (t.kind === 'chest') targetInfo = { kind: 'chest', tier: t.chest.tier, duration: t.chest.duration, alarmTriggered: t.chest.alarmTriggered, zone: t.chest.zone };
      else if (t.kind === 'extract') {
        const unlocked = this.runElapsed >= t.ex.unlockAtElapsed || (t.ex.earlyUnlockWithKeycard && this.keycards > 0);
        targetInfo = { kind: 'extract', name: t.ex.shortName, unlocked, remainSec: Math.max(0, Math.ceil(t.ex.unlockAtElapsed - this.runElapsed)), holdDuration: t.ex.holdDuration };
      } else if (t.kind === 'shutter') targetInfo = { kind: 'shutter', hitsLeft: t.shutter.hitsLeft };
      else if (t.kind === 'traffic_pole') targetInfo = { kind: 'traffic_pole', mode: this.microStages.trafficMode };
      else if (t.kind === 'duck_buoy') targetInfo = { kind: 'duck_buoy', summoned: t.duck.summoned, docked: t.duck.docked };
      else if (t.kind === 'vending') targetInfo = { kind: 'vending', usesLeft: t.vending.usesLeft };
      else if (t.kind === 'indoor_prop') targetInfo = { kind: 'indoor_prop', propKind: t.prop.kind, name: t.prop.name, usesLeft: t.usesLeft };
      else if (t.kind === 'street_prop') targetInfo = { kind: 'street_prop', propKind: t.prop.kind, name: t.prop.name, id: t.prop.id };
      else if (t.kind === 'tree') targetInfo = { kind: 'tree', idx: t.idx, looted: t.looted };
      else if (t.kind === 'umbrella') targetInfo = { kind: 'umbrella', idx: t.idx, collapsed: t.collapsed };
      else if (t.kind === 'shopfront') targetInfo = { kind: 'shopfront', id: t.building.id, sign: t.building.sign || t.building.name };
      else if (t.kind === 'vehicle') targetInfo = { kind: 'vehicle', vKind: t.vehicle.kind };
    }

    const insideB = this.currentInteriorId ? BUILDINGS.find((b) => b.id === this.currentInteriorId) : null;
    const lockedEnemy = this.getLockedEnemy();

    const radarExits = this.gameMode === 'extraction'
      ? EXTRACTION_POINTS.map((ex) => {
        const ang = Math.atan2(ex.z - p.z, ex.x - p.x);
        const unlocked = this.runElapsed >= ex.unlockAtElapsed || (ex.earlyUnlockWithKeycard && this.keycards > 0);
        return { ang, color: unlocked ? ex.color : '#8E887F', unlocked };
      })
      : [];

    const radarEnemies = this.enemies
      .map((e) => ({ dx: (e.x - p.x) / 48, dz: (e.z - p.z) / 48, elite: e.elite }))
      .filter((e) => Math.hypot(e.dx, e.dz) <= 1.0);

    return {
      state: this.state,
      gameMode: this.gameMode,
      modeId: this.modeId,
      mode,
      zone,
      overviewMode: this.camera.overviewMode,
      timeLeft: this.timeLeft,
      endlessFloor: this.endlessFloor,
      endlessGold: this.endlessGold,
      endlessEnemiesLeft: this.enemies.length,
      hp: p.hp,
      maxHp: p.maxHp,
      charId: p.charId || this.profile.selectedChar || 'naiwa',
      skinId: p.skinId || this.profile.selectedSkins?.[p.charId || 'naiwa'] || 'naiwa_default',
      charName: getCharacterById(p.charId || this.profile.selectedChar || 'naiwa').name,
      emoteState: p.emoteState,
      emoteCds: { ...p.emoteCds },
      inWater: Boolean(p.inWater),
      wetTimer: p.wetTimer || 0,
      shieldTimer: p.shieldTimer,
      speedBoostTimer: p.speedBoostTimer,
      stealthTimer: p.stealthTimer,
      overloadTimer: p.overloadTimer,
      slowedTimer: p.slowedTimer,
      reloadTimer: p.reloadTimer,
      alert: this.alert,
      waveBanner: this.waveBanner,
      bag: this.bag,
      bagCount: this.bag.length,
      maxBag: this.maxBag,
      bagValue,
      safeItems: this.safeItems,
      safeItem: this.safeItems[0] || null,
      maxSafe: this.maxSafe,
      keycards: this.keycards,
      charms: this.charms,
      consumables: this.consumables,
      weapons: this.weapons,
      weaponIndex: this.weaponIndex,
      weapon: this.weapons[this.weaponIndex],
      dashCooldown: p.dashCd,
      parryReady,
      combo: this.juice.combo,
      comboGrade: rank.grade,
      comboTitle: rank.title,
      comboColor: rank.color,
      comboFireMult: rank.fireMult,
      comboTimerRatio: this.juice.comboWindow > 0 ? this.juice.comboTimer / this.juice.comboWindow : 0,
      frenzy: this.juice.frenzy,
      target: targetInfo,
      lootProgress: this.lootProgress,
      extractProgress: this.extractProgress,
      vendingProgress: this.vendingProgress,
      shutterProgress: this.shutterProgress,
      interactHeld: this.interactHeld,
      extractActive: this.activeTarget?.kind === 'extract' && this.interactHeld && this.extractProgress > 0,
      radarExits,
      radarEnemies,
      bestValue: this.profile.bestValue,
      totalBank: this.profile.cash,
      stashCount: this.profile.stashLoot.length,
      bestEndlessFloor: this.profile.bestEndlessFloor || 0,
      bestiaryCount: this.foundBestiary.size,
      museumCount: this.collectedMuseum.size,
      museumTotal: LOOT_POOL.length,
      reducedMotion: this.juice.reducedMotion,
      interiorName: insideB ? (insideB.interior?.label || insideB.name) : null,
      weatherPhase: this.weatherState?.phase || 'clear',
      autoLockMode: this.autoLockMode,
      autoLockActive: this.isAutoLockActive(),
      lockedEnemyName: lockedEnemy ? lockedEnemy.name : null,
      isTouchDevice: this.isTouchDevice,
      isPortrait: Boolean(this.camera.isPortrait),
      qualityMode: this.qualityMode,
      isMobileCoolMode: this.isMobileCoolMode(),
    };
  }
}
