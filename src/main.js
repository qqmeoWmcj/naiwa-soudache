/**
 * 《奶蛙异常区》v3.0 事件驱动界面控制器
 * 支持：搜打撤仓库/军械库系统 + 无尽层间商店 + 6 种异常体图鉴 + 弹匣与完美换弹 + 暴走广告贴纸 + 屏幕栈管理
 */

import './style.css';
import { AnomalyGame } from './game.js';
import { LOOT_POOL, LOOT_RARITY_META } from './config/loot.js';
import { BASE_WEAPONS, RARITIES, createWeaponState } from './config/weapons.js';
import { FACILITY_UPGRADES, ARMORY_WEAPONS_SHOP, ARMORY_SUPPLIES_SHOP } from './config/stash.js';
import { MOD_SLOTS, getModById, getModsBySlot } from './config/mods.js';
import { SAFEHOUSE_PEDESTALS } from './config/bounties.js';
import { CHARACTERS, EMOTE_ACTIONS, getCharacterById, getSkinForCharacter, getCharacterArtUrl } from './config/characters.js';
import { RAID_MODES } from './world/maoyueMap.js';
import { UI_ICONS, getIconSvg } from './ui/icons.js';
import { renderRosterHero3D, preloadCharacterGLB, isCharacter3DReady } from './world/hero3DRenderer.js';
import {
  KEYBIND_DEFS,
  loadKeybinds,
  loadControlPrefs,
  saveControlPrefs,
  rebindAction,
  resetKeybinds,
  formatKeyCode,
  findActionByCode,
} from './config/keybinds.js';
import { sfx } from './systems/sfx.js';

const $ = (sel) => document.querySelector(sel);

document.querySelectorAll('[data-svg]').forEach((slot) => {
  const key = slot.getAttribute('data-svg');
  const html = getIconSvg(key, '');
  if (html) slot.innerHTML = html;
  else if (UI_ICONS[key]) slot.innerHTML = UI_ICONS[key];
});

const shell = $('#game-shell');
const game = new AnomalyGame($('#world'), shell);
if (typeof window !== 'undefined') window.__game = game;

const ui = {
  start: $('#start-screen'),
  hud: $('#hud'),
  result: $('#result-screen'),
  pause: $('#pause-screen'),
  archive: $('#bestiary-screen'),
  bagScreen: $('#bag-screen'),
  stashScreen: $('#stash-screen'),
  endlessShop: $('#endless-shop-screen'),
  settingsScreen: $('#settings-screen'),
  tutorialScreen: $('#tutorial-screen'),
  heroGate: $('#hero-loading-gate'),
  heroGateTitle: $('#hero-gate-title'),
  heroGateSub: $('#hero-gate-sub'),
  spamLayer: $('#popup-spam-layer'),
  startButton: $('#start-button'),
  stashButton: $('#stash-button'),
  stashCtaSub: $('#stash-cta-sub'),
  gmTabs: [...document.querySelectorAll('.gm-tab')],
  extractionLobby: $('#extraction-lobby-block'),
  endlessLobby: $('#endless-lobby-block'),
  modePills: [...document.querySelectorAll('.mode-pill')],
  modeDesc: $('#mode-desc'),
  timer: $('#timer'),
  hudModeBadge: $('#hud-mode-badge'),
  alertLabel: $('#alert-label'),
  alertMeterWrap: $('#alert-meter-wrap'),
  alertFill: $('#alert-fill'),
  alertPercent: $('#alert-percent'),
  alertCaption: $('#alert-caption'),
  hp: $('#health-value'),
  hpMax: $('#health-max'),
  hpStatus: $('#health-status'),
  hpFill: $('#health-fill'),
  portrait: $('#portrait'),
  portraitImg: $('#portrait-img'),
  hudCharName: $('#hud-char-name'),
  buffTags: $('#buff-tags'),
  zoneDot: $('#zone-dot'),
  zoneName: $('#zone-name'),
  waveBanner: $('#wave-banner'),
  waveBannerText: $('#wave-banner-text'),
  comboBanner: $('#combo-banner'),
  comboGrade: $('#combo-grade'),
  comboCount: $('#combo-count'),
  comboBuff: $('#combo-buff'),
  comboTimerFill: $('#combo-timer-fill'),
  bagCard: $('#bag-trigger'),
  bagHeadLabel: $('#bag-head-label'),
  bagSlots: $('#bag-slots'),
  bagValue: $('#bag-value'),
  keycardChip: $('#keycard-chip'),
  keycardNum: $('#keycard-num'),
  safeChip: $('#safe-chip'),
  safeChipText: $('#safe-chip-text'),
  charmStrip: $('#charm-strip'),
  slotDotsWrap: $('#slot-dots'),
  mapToggleBtn: $('#map-toggle-btn'),
  overviewHint: $('#overview-hint'),
  searchCard: $('#search-card'),
  searchTitle: $('#search-title'),
  searchFill: $('#search-fill'),
  revealCard: $('#loot-reveal-card'),
  revealIcon: $('#reveal-icon'),
  revealRarity: $('#reveal-rarity'),
  revealValue: $('#reveal-value'),
  revealName: $('#reveal-name'),
  revealDesc: $('#reveal-desc'),
  revealQuickSafe: $('#reveal-quick-safe'),
  resultStamp: $('#result-stamp'),
  resultSellAll: $('#result-sell-all'),
  reloadChip: $('#reload-chip'),
  ammoReadout: $('#ammo-readout'),
  ammoHint: $('#ammo-hint'),
  weaponButtons: [...$('#weapon-switcher').querySelectorAll('.weapon-pill')],
  fireWeaponName: $('#fire-weapon-name'),
  btnSoda: $('#btn-soda'),
  sodaCount: $('#soda-count'),
  btnMint: $('#btn-mint'),
  mintCount: $('#mint-count'),
  interact: $('#interact-button'),
  interactLabel: $('#interact-label'),
  interactHint: $('#interact-hint'),
  ultButton: $('#ult-button'),
  ultPct: $('#ult-pct'),
  dashButton: $('#dash-button'),
  dashCooldown: $('#dash-cooldown'),
  btnAutoLock: $('#btn-auto-lock'),
  autoLockLabel: $('#auto-lock-label'),
  btnCycleLock: $('#btn-cycle-lock'),
  toast: $('#toast'),
  joystick: $('#joystick'),
  knob: $('#joystick-knob'),
  radarCard: $('#radar-card'),
  radarLabel: $('#radar-label'),
  radarExits: $('#radar-exits'),
  radarEnemies: $('#radar-enemies'),
  rightControls: $('.right-controls'),
  phBar: $('#portrait-hud-bar'),
  phPortraitImg: $('#ph-portrait-img'),
  phHpVal: $('#ph-hp-val'),
  phHpFill: $('#ph-hp-fill'),
  phTimePill: $('#ph-time-pill'),
  phTimer: $('#ph-timer'),
  phAlert: $('#ph-alert'),
  phBagBtn: $('#ph-bag-btn'),
  phBagText: $('#ph-bag-text'),
  phBagVal: $('#ph-bag-val'),
  phLockBtn: $('#ph-lock-btn'),
  phMapBtn: $('#ph-map-btn'),
  phPauseBtn: $('#ph-pause-btn'),
  phZoneDot: $('#ph-zone-dot'),
  phZoneName: $('#ph-zone-name'),
  phZoneRisk: $('#ph-zone-risk'),
  phRotateChip: $('#ph-rotate-chip'),
  landLockBtn: $('#land-lock-btn'),
  landLockState: $('#land-lock-state'),
  mobileGunBtn: $('#mobile-gun-btn'),
  mobileGunIcon: $('#mobile-gun-icon'),
  mobileGunName: $('#mobile-gun-name'),
  mobileGunAmmo: $('#mobile-gun-ammo'),
  mobileItemBtn: $('#mobile-item-btn'),
  mobileItemSub: $('#mobile-item-sub'),
  fanWheel: $('#fan-wheel'),
  fanNodes: [...document.querySelectorAll('.fan-node')],
  fanCancelHint: $('#fan-cancel-hint'),
  fanSodaCnt: $('#fan-soda-cnt'),
  fanMintCnt: $('#fan-mint-cnt'),
  fanLaughCd: $('#fan-laugh-cd'),
  fanThinkCd: $('#fan-think-cd'),
};

const KNOWN_ENEMIES = [
  { id: 'popup', name: '1KB 摸鱼负鼠贼', description: '平时背手装死，偷走背包最贵藏品（不偷安全袋）后狂奔逃向井盖！10 秒内击晕或击倒可掉回大金 + 额外赏金。' },
  { id: 'healer', name: '丝瓜汤阿姨机', description: '走位封路抛洒滚烫丝瓜汤（进泳池立刻灭火）+ 牵绿线套盾！集火打碎她的汤锅可引发反晕爆炸打断治疗。' },
  { id: 'clock', name: '被迫鼓掌捧哏怪', description: '连发 3 拍扇形声波，第 3 拍蓄力全员叠盾并正面格挡子弹！趁第 3 拍用 Space 弹反或 2 拍拍掌打断触发 1.6× 社死易伤。' },
  { id: 'lag', name: '你已急哭大喇叭', description: '高速 5 连射「你急了/就这」实体汉字弹幕 + 受击闪现！用 2 拍拍掌或 Space 将弹幕当棒球反弹可 ×2.6 倍反喷秒杀它。' },
  { id: 'shield', name: '403 拒收门神盾卫', description: '正面 80% 格挡 + 红线预告撞击冲锋！闪避诱使它一头撞墙直接自晕破防，或用 4 爆竹筒/奶蛋滚蛋撞碎盾牌。' },
  { id: 'enforcer', name: 'Boss 1 · 996 画饼大闹钟', description: '「需求变更」5 路扫射 +「早会站位绿圈」点名全屏波 + 半血红线狙击点名！进绿圈准时打卡或卡时机弹反红线。' },
  { id: 'stitch_king', name: 'Boss 2 · 开源缝合怪王', description: '夜战与深层双料终极 Boss！闪现召唤 3 个分身矩阵齐射，只有真身头顶带「盗版水印」标志，重击真身即可瞬碎全部分身。' },
];

const modalStack = [];
let soundEnabled = localStorage.getItem('naiwa-sound') !== 'off';
let toastTimer = 0;
let revealTimer = 0;
let receiptTimers = [];
let receiptRaf = 0;
let draggingBagUid = null;
let activeStashTab = 'loadout';
let joyPointer = null;
let fanPointer = null;
let fanSelectedAction = null;
let fanLastHoverIdx = -1;
let fanHintedTap = false;
let launchBusy = false;
let tutorialShownThisSession = false;
let pendingLaunchAfterTutorial = false;
let lastCharmSig = '';
let lastExitSig = '';
let lastEnemySig = '';
let lastMobileGunIconId = '';
const keys = new Set();
let activeKeybinds = loadKeybinds();
let listeningAction = null;

function formatTime(sec) {
  const v = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
}

function formatMoney(val) {
  return `¥ ${Number(val || 0).toLocaleString('zh-CN')}`;
}

function showToast(msg) {
  ui.toast.textContent = msg;
  ui.toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ui.toast.classList.remove('visible'), 2400);
}

function clearReceiptAnims() {
  for (const id of receiptTimers) window.clearTimeout(id);
  receiptTimers = [];
  if (receiptRaf) cancelAnimationFrame(receiptRaf);
  receiptRaf = 0;
}

function pulseSafePouch() {
  const safeEl = $('#safe-pouch-slot');
  if (!safeEl) return;
  safeEl.classList.remove('just-locked');
  void safeEl.offsetWidth;
  safeEl.classList.add('just-locked');
}

// ===================== 弹窗怪糊脸广告贴纸 =====================
function spawnPopupAd({ title, body }) {
  if (ui.spamLayer.children.length >= 2) ui.spamLayer.firstElementChild?.remove();
  const card = document.createElement('div');
  card.className = 'ad-spam-card';
  // Keep cleanly near edges so center combat & controls remain usable
  const onLeft = Math.random() < 0.5;
  card.style.left = onLeft ? `${14 + Math.random() * 10}%` : 'auto';
  card.style.right = onLeft ? 'auto' : `${14 + Math.random() * 10}%`;
  card.style.top = `${22 + Math.random() * 24}%`;
  card.innerHTML = `
    <div class="ad-spam-bar">
      <span>⚠ ${title}</span>
      <button class="ad-spam-close" type="button" aria-label="关闭广告">×</button>
    </div>
    <div class="ad-spam-body">${body}</div>
  `;
  const kill = () => card.remove();
  card.querySelector('.ad-spam-close').addEventListener('click', kill);
  ui.spamLayer.append(card);
  window.setTimeout(kill, 2300);
}

// ===================== 藏品飞入背包 + 稀有度出货演出 =====================
function launchFlyingLoot(svgMarkup, originScreen, borderColor) {
  if (game.juice.reducedMotion || !svgMarkup) return;
  const bagRect = ui.bagCard.getBoundingClientRect();
  if (!bagRect.width) return;

  const startX = originScreen?.sx ?? window.innerWidth * 0.5;
  const startY = originScreen?.sy ?? window.innerHeight * 0.55;
  const ghost = document.createElement('div');
  ghost.className = 'flying-loot-ghost';
  ghost.style.setProperty('--ghost-color', borderColor || '#231E16');
  ghost.style.left = `${startX}px`;
  ghost.style.top = `${startY}px`;
  ghost.innerHTML = svgMarkup;
  document.body.appendChild(ghost);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ghost.style.left = `${bagRect.left + bagRect.width * 0.5}px`;
      ghost.style.top = `${bagRect.top + bagRect.height * 0.5}px`;
      ghost.style.transform = 'translate(-50%, -50%) scale(0.38) rotate(14deg)';
      ghost.style.opacity = '0.2';
    });
  });

  window.setTimeout(() => {
    ghost.remove();
    ui.bagCard.classList.remove('pulse-pop');
    void ui.bagCard.offsetWidth;
    ui.bagCard.classList.add('pulse-pop');
  }, 450);
}

function showLootReveal({ isWeapon, weapon, item, note, lockedToSafe, originScreen }) {
  ui.revealCard.classList.remove('is-epic', 'is-legendary');
  void ui.revealCard.offsetWidth;

  if (isWeapon && weapon) {
    ui.revealCard.style.setProperty('--reveal-bg', weapon.tierBg || '#FFF4D2');
    ui.revealCard.style.setProperty('--reveal-border', weapon.tierColor || '#231E16');
    ui.revealIcon.innerHTML = getIconSvg(weapon.id);
    ui.revealRarity.textContent = `${weapon.tierLabel}武器`;
    ui.revealRarity.style.background = weapon.tierColor;
    ui.revealValue.textContent = `伤 ${weapon.effectiveDamage}`;
    ui.revealName.textContent = weapon.name;
    ui.revealDesc.textContent = note || weapon.role;
    ui.revealQuickSafe.hidden = true;
    if (weapon.tier === 'legendary') ui.revealCard.classList.add('is-legendary');
    else if (weapon.tier === 'epic') ui.revealCard.classList.add('is-epic');
  } else if (item) {
    const meta = LOOT_RARITY_META[item.rarity] || LOOT_RARITY_META.common;
    const svg = getIconSvg(item.id);
    ui.revealCard.style.setProperty('--reveal-bg', meta.bg);
    ui.revealCard.style.setProperty('--reveal-border', meta.border);
    ui.revealIcon.innerHTML = svg;
    ui.revealRarity.textContent = meta.label;
    ui.revealRarity.style.background = meta.color;
    ui.revealValue.textContent = formatMoney(item.value);
    ui.revealName.textContent = item.name;
    ui.revealDesc.textContent = note || item.desc;
    ui.revealQuickSafe.hidden = Boolean(lockedToSafe);
    if (item.rarity === 'legendary') ui.revealCard.classList.add('is-legendary');
    else if (item.rarity === 'epic') ui.revealCard.classList.add('is-epic');
    launchFlyingLoot(svg, originScreen, meta.border);
  }

  ui.revealCard.hidden = false;
  window.clearTimeout(revealTimer);
  revealTimer = window.setTimeout(() => { ui.revealCard.hidden = true; }, 3800);
}

// ===================== 屏幕栈管理器 =====================
function pushModal(name, el, focusSelector) {
  if (modalStack.includes(name)) return;
  modalStack.push(name);
  el.hidden = false;
  const focusEl = focusSelector ? el.querySelector(focusSelector) : null;
  if (focusEl) focusEl.focus();
}

function popModal() {
  const top = modalStack.pop();
  if (!top) return false;
  if (top === 'settings') {
    listeningAction = null;
    ui.settingsScreen.hidden = true;
  } else if (top === 'tutorial') {
    ui.tutorialScreen.hidden = true;
    pendingLaunchAfterTutorial = false;
  } else if (top === 'bag') {
    ui.bagScreen.hidden = true;
    if (game.state === 'paused') game.resume();
  } else if (top === 'archive') {
    ui.archive.hidden = true;
  } else if (top === 'stash') {
    ui.stashScreen.hidden = true;
  } else if (top === 'pause') {
    ui.pause.hidden = true;
    if (game.state === 'paused') game.resume();
  }
  return true;
}

function clearModals() {
  listeningAction = null;
  pendingLaunchAfterTutorial = false;
  modalStack.length = 0;
  ui.bagScreen.hidden = true;
  ui.archive.hidden = true;
  ui.stashScreen.hidden = true;
  ui.settingsScreen.hidden = true;
  if (ui.tutorialScreen) ui.tutorialScreen.hidden = true;
  ui.endlessShop.hidden = true;
  ui.pause.hidden = true;
  ui.result.hidden = true;
  ui.spamLayer.replaceChildren();
}

function openTutorialModal(isPreStart = false) {
  sfx.uiClick();
  clearInputs();
  pendingLaunchAfterTutorial = Boolean(isPreStart);
  const grid = $('#tutorial-grid');
  const tag = $('#tutorial-mode-tag');
  const goBtn = $('#tutorial-go-btn');
  const skipCheck = $('#tutorial-dont-show');
  const isTouch = Boolean(game.isTouchDevice);

  if (tag) tag.textContent = isTouch ? '手机端操作速览（建议横屏 · 竖屏也已适配）' : '电脑鼠键操作速览（支持自定义改键）';
  if (goBtn) goBtn.textContent = isPreStart ? '明白，立即开冲 →' : '收起教程';
  if (skipCheck) skipCheck.checked = Boolean(loadControlPrefs().tutorialSeen);

  const cards = isTouch
    ? [
        { icon: '🕹️', title: '左手摇杆 · 全程走位', desc: '只用左半屏摇杆灵活走位拉扯；右手游标滑选道具时也不会打断左腿移动！' },
        { icon: '🫧', title: '右红开火 · 智能锁敌', desc: '手机默认开启自动锁敌，点按或长按开火自动追踪附近高威胁敌人（点右上🎯可开关）。' },
        { icon: '⚡', title: '闪身弹反 & 缩小大招', desc: '敌人闪光出招瞬间按「闪身」触发肚皮弹反；狂热蓄满按黄色小「大招」一屁股震全场！' },
        { icon: '🔫', title: '枪械钮：短按切枪 / 长按换弹', desc: '短按顺切已解锁武器；按住约 0.3 秒触发换弹，进度条划过金区点开火还能过载加伤！' },
        { icon: '🥤', title: '道具钮：按住展开扇形轮盘', desc: '按住「道具」向内上划出冰阔落/薄荷糖/动作子技能，周围按钮渐隐退让，松手即喝药！' },
        { icon: '📦', title: '靠近宝箱弹出长按互动', desc: '贴近绿箱/密码卷帘/红绿灯/撤离圈时会在上方亮出长按按钮，3 分钟内安全撤离即大赚！' },
      ]
    : [
        { icon: '⌨️', title: 'WASD 移动 · 鼠标瞄准射击', desc: '左键连续开火；可随时在「键位与设置」中自定义全套键位，默认支持鼠键操作。' },
        { icon: '💨', title: '空格闪身 · 肚皮弹反', desc: '敌人抬手金光或弹幕飞来时按空格翻滚，可反弹大喇叭弹幕并晕眩冲撞盾卫！' },
        { icon: '🔫', title: '1~4 切枪 · T 换弹', desc: '拍拍掌贴脸反弹；吸管炮破盾；爆竹筒轰炸。换弹指针进入金色区域点开火可过载 +25%！' },
        { icon: '🥤', title: 'F/R 吃药 · Z/X/V 经典动作', desc: 'F 喝冰阔落套泡盾、R 嚼薄荷糖降警戒；Z 捧腹回狂热、X 思考扫大箱、V 一瞥惊退小怪！' },
        { icon: '📦', title: 'E 长按摸金 · B/G 保底背包', desc: '长按 E 开宝箱、破卷帘或呼唤大黄鸭；摸到大金按 G 塞进护肚安全袋，阵亡也不丢！' },
        { icon: '🗺️', title: 'M 全景地图 · Q 嘎嘎千斤坠', desc: '按 M 查看 300m 歪汇全城撤离点；狂热蓄满 100% 按 Q 跳天轰碎周围敌人！' },
      ];

  if (grid) {
    grid.replaceChildren(...cards.map((c) => {
      const el = document.createElement('div');
      el.className = 'tut-item';
      el.innerHTML = `<div class="tut-icon">${c.icon}</div><div class="tut-copy"><strong>${c.title}</strong><p>${c.desc}</p></div>`;
      return el;
    }));
  }
  pushModal('tutorial', ui.tutorialScreen, '#tutorial-go-btn');
}

// ===================== 自定义键位 + 自动锁敌设置与动态键帽同步 =====================
function syncKeybindLabels() {
  const k = (id) => formatKeyCode(activeKeybinds[id]);
  const isTouch = Boolean(game?.isTouchDevice);
  document.querySelectorAll('[data-bind-key]').forEach((el) => {
    const id = el.getAttribute('data-bind-key');
    if (id && activeKeybinds[id]) el.textContent = k(id);
  });
  const bagHead = ui.bagHeadLabel;
  if (bagHead) {
    const chip = ui.keycardChip;
    bagHead.textContent = isTouch ? '背包 ' : `背包(${k('bag')}) `;
    if (chip) bagHead.append(chip);
  }
  const mapLbl = $('#map-toggle-label');
  if (mapLbl) mapLbl.textContent = isTouch ? '全景' : `全景(${k('map')})`;
  if (ui.revealQuickSafe) ui.revealQuickSafe.textContent = isTouch ? '塞安全袋' : `塞安全袋(${k('safe_lock')})`;
  const line1 = $('#lobby-keybind-line1');
  if (line1) {
    line1.textContent = isTouch
      ? '左摇杆不停走位 · 右红开火自动锁敌 · 闪身触发肚皮弹反'
      : `${k('move_up')}${k('move_left')}${k('move_down')}${k('move_right')} · ${k('fire')}开火 · ${k('reload')}换弹 · ${k('emote_laugh')}捧腹/${k('emote_think')}思考/${k('emote_glimpse')}一瞥 · ${k('map')}全景`;
  }
  const line2 = $('#lobby-keybind-line2');
  if (line2) {
    line2.textContent = isTouch
      ? '短按枪钮切枪 / 长按换弹 · 按住「道具」展开扇形滑选喝药与动作'
      : `换弹金区点开火=过载 · ${k('dash')}弹反 · ${k('ult')}千斤坠 · ${k('interact')}互动 · ${k('auto_lock_toggle')}锁敌`;
  }
}

function renderSettingsModal(hintMsg = '', isWarn = false) {
  const groupsWrap = $('#keybind-groups');
  if (!groupsWrap) return;

  const autoLockMode = game.autoLockMode || 'auto';
  document.querySelectorAll('[data-autolock]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.autolock === autoLockMode);
  });
  const alDesc = $('#settings-autolock-desc');
  if (alDesc) {
    alDesc.textContent = autoLockMode === 'on'
      ? '当前【始终开启】：无论是手机还是桌面，都会自动锁敌并引导开火与爆竹落点。'
      : autoLockMode === 'off'
        ? '当前【已关闭】：纯手动瞄准（桌面跟随鼠标，手机按移动朝向）。'
        : `当前【手机自动】：检测到${game.isTouchDevice ? '触控环境（自动锁敌生效中）' : '桌面键鼠（默认手动，点击右上锁敌胶囊也可随时临时开启）'}。`;
  }

  const qualityMode = game.qualityMode || 'auto';
  document.querySelectorAll('[data-quality]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quality === qualityMode);
  });
  const qDesc = $('#settings-quality-desc');
  if (qDesc) {
    qDesc.textContent = qualityMode === 'cool'
      ? '已强开【清凉稳帧】：最高 60fps + 精简离屏缓存，微信长时间游玩极省电不烫手。'
      : qualityMode === 'high'
        ? '已强开【高清原画】：全分辨率建筑与 3D 抗锯齿（旧手机或微信连玩较久可能偏热）。'
        : `当前【智能自动】：${game.isTouchDevice ? '手机触控自动启用清凉稳帧' : '桌面端自动启用高清原画'}。`;
  }

  const hintEl = $('#keybind-hint');
  if (hintEl) {
    hintEl.textContent = hintMsg || '点击任意动作右侧键帽，按新键完成重绑（冲突自动互换；Esc 取消，且 Esc 永远保留为暂停/返回键）。';
    hintEl.classList.toggle('warn', Boolean(isWarn));
  }

  const groupOrder = ['移动方向', '战斗操作', '补给与战术', '武器与动作'];
  groupsWrap.replaceChildren();
  for (const gName of groupOrder) {
    const defs = KEYBIND_DEFS.filter((d) => d.group === gName);
    const box = document.createElement('div');
    box.className = 'keybind-group';
    box.innerHTML = `<h3>${gName}</h3><div class="keybind-list"></div>`;
    const listEl = box.querySelector('.keybind-list');
    for (const def of defs) {
      const row = document.createElement('div');
      row.className = 'keybind-row';
      const isListening = listeningAction === def.id;
      row.innerHTML = `
        <span>${def.label}</span>
        <button class="keycap-btn${isListening ? ' listening' : ''}" type="button" data-rebind-id="${def.id}">
          ${isListening ? '请按新键…' : formatKeyCode(activeKeybinds[def.id])}
        </button>
      `;
      row.querySelector('.keycap-btn').addEventListener('click', () => {
        sfx.uiClick();
        listeningAction = listeningAction === def.id ? null : def.id;
        renderSettingsModal(listeningAction ? `正在等待为【${def.label}】按下新按键… (按 Esc 取消)` : '');
      });
      listEl.append(row);
    }
    groupsWrap.append(box);
  }
}

function openSettingsModal() {
  sfx.uiClick();
  clearInputs();
  listeningAction = null;
  renderSettingsModal();
  pushModal('settings', ui.settingsScreen, '#close-settings');
}

// ===================== 大厅状态同步（双模式 + 仓库战备预览） =====================
function updateHomeStats() {
  const snap = game.getProfileSnapshot();
  const status = game.getStatus();
  const isEndless = snap.gameMode === 'endless';

  ui.gmTabs.forEach((tab) => {
    const active = tab.dataset.gm === snap.gameMode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  ui.extractionLobby.hidden = isEndless;
  ui.endlessLobby.hidden = !isEndless;
  ui.startButton.innerHTML = isEndless
    ? '简装空降 · 挑战无尽第 1 层 <span>→</span>'
    : '带入战备 · 开始搜打撤 <span>→</span>';

  // Preview which weapons you will carry into the selected mode
  document.querySelectorAll('[data-preview-wp]').forEach((chip) => {
    const idx = Number(chip.getAttribute('data-preview-wp'));
    const unlocked = isEndless ? idx < 2 : Boolean(snap.unlockedWeapons[idx]);
    const tier = isEndless ? 'common' : (snap.equippedWeaponTiers[idx] || 'common');
    const r = RARITIES[tier] || RARITIES.common;
    const modCount = isEndless ? 0 : Object.values(snap.weaponMods?.[idx] || {}).filter(Boolean).length;
    chip.classList.toggle('locked', !unlocked);
    const tag = chip.querySelector('.pre-tag');
    if (tag) {
      tag.textContent = unlocked
        ? `${r.label}${modCount > 0 ? `·改${modCount}` : ''}`
        : (isEndless ? '层间购买' : '军械库购');
      tag.style.background = unlocked ? r.bg : 'var(--paper-tint)';
      tag.style.color = unlocked ? r.color : 'var(--ink-soft)';
    }
  });

  $('#best-run').innerHTML = `最佳撤离 <b>${snap.bestValue > 0 ? formatMoney(snap.bestValue) : '暂无'}</b>`;
  $('#best-endless').innerHTML = `最高无尽 <b>${snap.bestEndlessFloor || 0} 层</b>`;
  $('#total-bank').innerHTML = `资金 <b>${formatMoney(snap.cash)}</b>`;
  ui.stashCtaSub.textContent = `${formatMoney(snap.cash)} · 待卖 ${snap.stashLoot.length}`;
  $('#archive-summary').textContent = `${status.museumCount}/${status.museumTotal} · ${status.bestiaryCount}/${KNOWN_ENEMIES.length}`;

  const bountyBadge = $('#lobby-bounty-badge');
  if (bountyBadge) {
    if (snap.claimableBountyCount > 0) {
      bountyBadge.textContent = `可领 ${snap.claimableBountyCount}!`;
      bountyBadge.classList.add('has-claim');
    } else {
      bountyBadge.textContent = `${snap.safehouseBonus.trophyCount}/4 金`;
      bountyBadge.classList.remove('has-claim');
    }
  }

  // Sync lobby active hero showcase strip
  const ch = snap.activeChar || getCharacterById('naiwa');
  const sk = snap.activeSkin || getSkinForCharacter(ch.id);
  const heroImg = $('#lobby-hero-img');
  if (heroImg) heroImg.src = getCharacterArtUrl(ch.id, sk.id, 'idle');
  const heroName = $('#lobby-hero-name');
  if (heroName) heroName.textContent = ch.name;
  const heroSkin = $('#lobby-hero-skin');
  if (heroSkin) heroSkin.textContent = sk.name;
  const heroPass = $('#lobby-hero-passive');
  if (heroPass) heroPass.textContent = `${ch.passiveName}：${ch.passiveDesc}`;
}

let activeGunsmithWeapon = 0;
let activeRosterCharId = 'naiwa';
let activeRosterDemoEmote = 'Idle';
let rosterOrbitYaw = 0.25;
let rosterOrbitPitch = 0.0;
let rosterDragging = false;
let rosterDragLastX = 0;
let rosterDragLastY = 0;
let rosterRafId = 0;
let rosterLastRafMs = 0;

function stopRoster3DLoop() {
  if (rosterRafId) {
    cancelAnimationFrame(rosterRafId);
    rosterRafId = 0;
  }
}

function startRoster3DLoop() {
  if (rosterRafId) return;
  rosterLastRafMs = performance.now();
  const stepRoster = (now) => {
    rosterRafId = 0;
    if (ui.stashScreen.hidden || activeStashTab !== 'roster') return;
    const elapsedMs = now - rosterLastRafMs;
    if (elapsedMs < 32 && !rosterDragging) {
      rosterRafId = requestAnimationFrame(stepRoster);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
    rosterLastRafMs = now;
    if (!rosterDragging && activeRosterDemoEmote === 'Idle') {
      rosterOrbitYaw += dt * 0.35;
    }
    const canvas3D = $('#roster-3d-canvas');
    const stageImg = $('#roster-stage-img');
    const ch = getCharacterById(activeRosterCharId);
    const skId = game.profile.selectedSkins?.[ch.id] || ch.skins[0].id;
    const ok = canvas3D && renderRosterHero3D(canvas3D, dt, {
      charId: ch.id,
      skinId: skId,
      animName: activeRosterDemoEmote,
      orbitYaw: rosterOrbitYaw,
      orbitPitch: rosterOrbitPitch,
    });
    if (canvas3D && stageImg) {
      if (canvas3D.hidden !== !ok) canvas3D.hidden = !ok;
      if (stageImg.hidden !== Boolean(ok)) stageImg.hidden = Boolean(ok);
    }
    rosterRafId = requestAnimationFrame(stepRoster);
  };
  rosterRafId = requestAnimationFrame(stepRoster);
}

// ===================== 仓库、角色皮肤、改枪台、军械采购、悬赏安全屋与设施升级弹窗 =====================
function renderStashModal(tab = activeStashTab) {
  activeStashTab = tab;
  const snap = game.getProfileSnapshot();
  $('#stash-cash-badge').textContent = `仓库资金 ${formatMoney(snap.cash)}`;
  $('#armory-lv-label').textContent = `军械库 Lv.${snap.stats.armory.level}`;

  const tabBadge = $('#tab-bounty-badge');
  if (tabBadge) {
    tabBadge.hidden = snap.claimableBountyCount <= 0;
    tabBadge.textContent = String(snap.claimableBountyCount);
  }

  // Tab visibility
  const tabs = ['loadout', 'roster', 'gunsmith', 'armory', 'safehouse', 'upgrade'];
  tabs.forEach((t) => {
    const pEl = $(`#panel-stash-${t}`);
    const tEl = $(`#tab-stash-${t}`);
    if (pEl) pEl.hidden = t !== tab;
    if (tEl) tEl.classList.toggle('active', t === tab);
  });

  // --- Tab: 角色与皮肤衣柜 ---
  renderRosterTab(snap);
  if (tab === 'roster' && !ui.stashScreen.hidden) startRoster3DLoop();
  else stopRoster3DLoop();

  // --- Tab 1: 出击配装 ---
  const wpGrid = $('#stash-loadout-weapons');
  wpGrid.replaceChildren();
  BASE_WEAPONS.forEach((base, idx) => {
    const unlocked = Boolean(snap.unlockedWeapons[idx]);
    const tier = snap.equippedWeaponTiers[idx] || 'common';
    const r = RARITIES[tier] || RARITIES.common;
    const modSlots = snap.weaponMods?.[idx] || {};
    const wpPreview = createWeaponState(idx, tier, unlocked, 1.0, modSlots);
    const modNames = wpPreview.mod.equippedNames;
    const card = document.createElement('div');
    card.className = `stash-wp-card${unlocked ? '' : ' locked'}`;
    if (unlocked) { card.style.borderColor = r.color; card.style.background = r.bg; }
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(base.id)}</i>
        <div>
          <strong>${idx + 1}. ${base.name}</strong>
          <small style="color:${unlocked ? r.color : 'var(--ink-soft)'}">${unlocked ? `${r.label} · 伤${wpPreview.effectiveDamage}${base.magSize ? ` · ${wpPreview.maxAmmo}发` : ''}` : '🔒 未解锁'}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${modNames.length ? `已改：${modNames.join(' / ')}` : base.role}</div>
    `;
    const actBtn = document.createElement('button');
    actBtn.className = 'mini-btn safe';
    if (!unlocked) {
      actBtn.textContent = '去军械采购解锁 →';
      actBtn.addEventListener('click', () => renderStashModal('armory'));
    } else {
      actBtn.textContent = modNames.length ? `改装槽位 (${modNames.length}/3) →` : '去改枪台装配件 →';
      actBtn.addEventListener('click', () => { activeGunsmithWeapon = idx; renderStashModal('gunsmith'); });
    }
    card.append(actBtn);
    wpGrid.append(card);
  });

  // --- Tab 2: 改枪工作台 ---
  renderGunsmithTab(snap);

  // --- Tab 4: 安全屋大金展柜 + 悬赏委托板 ---
  renderSafehouseTab(snap);

  const supGrid = $('#stash-loadout-supplies');
  supGrid.replaceChildren();
  for (const cfg of ARMORY_SUPPLIES_SHOP) {
    const owned = snap.stashSupplies[cfg.id] || 0;
    const bring = Math.min(owned, snap.bringSupplies[cfg.id] || 0);
    const card = document.createElement('div');
    card.className = 'stash-wp-card';
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(cfg.id)}</i>
        <div>
          <strong>${cfg.name}</strong>
          <small>库存 ${owned} · 带入 ${bring}/${cfg.maxBring}</small>
        </div>
      </div>
      <div class="supply-stepper">
        <span style="font-size:10.5px;color:var(--ink-soft)">${cfg.desc.slice(0, 14)}</span>
        <div class="step-btns">
          <button class="step-btn minus" type="button">−</button>
          <b>${bring}</b>
          <button class="step-btn plus" type="button">+</button>
        </div>
      </div>
    `;
    card.querySelector('.minus').addEventListener('click', () => { game.adjustBringSupply(cfg.id, -1); renderStashModal('loadout'); });
    card.querySelector('.plus').addEventListener('click', () => { game.adjustBringSupply(cfg.id, 1); renderStashModal('loadout'); });
    supGrid.append(card);
  }

  $('#stash-loadout-summary').textContent = `当前设施：背包 ${snap.stats.bag.value} 格 · 安全袋 ${snap.stats.safe.value} 格 · 基础血量 ${100 + snap.stats.training.hpBonus}`;

  // --- Tab 2: 军械采购 ---
  const armWpGrid = $('#armory-weapons-grid');
  armWpGrid.replaceChildren();
  const armLv = snap.stats.armory.level;
  for (const item of ARMORY_WEAPONS_SHOP) {
    const base = BASE_WEAPONS[item.weaponIdx];
    const r = RARITIES[item.tier];
    const owned = snap.unlockedWeapons[item.weaponIdx] && ['common', 'rare', 'epic', 'legendary'].indexOf(snap.equippedWeaponTiers[item.weaponIdx] || 'common') >= ['common', 'rare', 'epic', 'legendary'].indexOf(item.tier);
    const lockedLv = armLv < item.reqArmory;
    const card = document.createElement('div');
    card.className = `shop-item-card${owned ? ' sold' : ''}`;
    card.style.borderColor = r.color;
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(base.id)}</i>
        <div>
          <strong>${item.name}</strong>
          <small style="color:${r.color}">${lockedLv ? `需军械库 Lv.${item.reqArmory}` : formatMoney(item.price)}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${item.desc}</div>
      <button class="button primary small-btn buy-btn" type="button" ${owned || lockedLv ? 'disabled' : ''}>
        ${owned ? '已装配/已拥有' : lockedLv ? `军械库 Lv.${item.reqArmory} 解锁` : `采购 ${formatMoney(item.price)}`}
      </button>
    `;
    card.querySelector('.buy-btn').addEventListener('click', () => {
      if (game.buyArmoryWeapon(item.id)) renderStashModal('armory');
    });
    armWpGrid.append(card);
  }

  const armSupGrid = $('#armory-supplies-grid');
  armSupGrid.replaceChildren();
  for (const item of ARMORY_SUPPLIES_SHOP) {
    const lockedLv = armLv < item.reqArmory;
    const owned = snap.stashSupplies[item.id] || 0;
    const card = document.createElement('div');
    card.className = 'shop-item-card';
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(item.id)}</i>
        <div>
          <strong>${item.name}</strong>
          <small>库存 ${owned} · ${formatMoney(item.price)}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${item.desc}</div>
      <button class="button secondary small-btn buy-btn" type="button" ${lockedLv ? 'disabled' : ''}>
        ${lockedLv ? `军械库 Lv.${item.reqArmory} 解锁` : `买 1 件 (${formatMoney(item.price)})`}
      </button>
    `;
    card.querySelector('.buy-btn').addEventListener('click', () => {
      if (game.buyArmorySupply(item.id)) renderStashModal('armory');
    });
    armSupGrid.append(card);
  }

  // --- Tab 3: 仓库设施升级 & 卖藏品 ---
  const facGrid = $('#facility-grid');
  facGrid.replaceChildren();
  for (const key of ['bag', 'safe', 'armory', 'training']) {
    const cfg = FACILITY_UPGRADES[key];
    const st = snap.stats[key];
    const card = document.createElement('div');
    card.className = 'facility-card';
    card.innerHTML = `
      <div class="facility-top">
        <strong>${cfg.name} (Lv.${st.level}/${st.maxLevel})</strong>
        <b>当前：${st.value}${cfg.unit}</b>
      </div>
      <div class="stash-wp-desc">${cfg.desc}</div>
      <button class="button primary small-btn upg-btn" type="button" ${st.nextCost ? '' : 'disabled'}>
        ${st.nextCost ? `升级至 Lv.${st.level + 1} (${formatMoney(st.nextCost)})` : '已满级'}
      </button>
    `;
    card.querySelector('.upg-btn').addEventListener('click', () => {
      if (game.upgradeFacility(key)) renderStashModal('upgrade');
    });
    facGrid.append(card);
  }

  $('#stash-loot-count').textContent = `${snap.stashLoot.length} 件`;
  $('#stash-loot-val').textContent = formatMoney(snap.stashTotalValue);
  $('#sell-all-stash-btn').disabled = snap.stashLoot.length === 0;

  const lootList = $('#stash-loot-list');
  lootList.replaceChildren();
  if (!snap.stashLoot.length) {
    const empty = document.createElement('div');
    empty.className = 'stash-wp-desc';
    empty.textContent = '仓库暂无待卖藏品，快去搜打撤摸大金带回来变现吧！';
    lootList.append(empty);
  } else {
    for (const item of snap.stashLoot) {
      const meta = LOOT_RARITY_META[item.rarity] || LOOT_RARITY_META.common;
      const row = document.createElement('div');
      row.className = 'stash-loot-row';
      row.style.background = meta.bg;
      row.style.borderColor = meta.border;
      row.innerHTML = `
        <div class="stash-loot-left">
          <i>${getIconSvg(item.id)}</i>
          <div>
            <strong>${item.name}</strong>
            <small>${formatMoney(item.value)}</small>
          </div>
        </div>
        <button class="mini-btn safe" type="button">卖出</button>
      `;
      row.querySelector('.mini-btn').addEventListener('click', () => {
        if (game.sellStashItem(item.uid)) renderStashModal('upgrade');
      });
      lootList.append(row);
    }
  }
}

function renderRosterTab(snap) {
  const listEl = $('#roster-char-list');
  if (!listEl) return;
  if (!CHARACTERS.some((c) => c.id === activeRosterCharId)) {
    activeRosterCharId = snap.selectedChar || 'naiwa';
  }
  listEl.replaceChildren();
  for (const ch of CHARACTERS) {
    const unlocked = snap.unlockedChars.includes(ch.id);
    const active = snap.selectedChar === ch.id;
    const viewed = activeRosterCharId === ch.id;
    const skId = snap.selectedSkins?.[ch.id] || ch.skins[0].id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `roster-char-card${viewed ? ' viewing' : ''}${active ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
    card.innerHTML = `
      <img src="${getCharacterArtUrl(ch.id, skId, 'idle')}" alt="${ch.name}" />
      <div>
        <strong>${ch.name}</strong>
        <small>${active ? '✓ 当前出战' : unlocked ? '已解锁 · 点查看' : `🔒 ${formatMoney(ch.price)}`}</small>
      </div>
    `;
    card.addEventListener('click', () => {
      activeRosterCharId = ch.id;
      activeRosterDemoEmote = 'Idle';
      rosterOrbitYaw = 0.25;
      rosterOrbitPitch = 0.0;
      if (unlocked && snap.selectedChar !== ch.id) {
        game.selectOrBuyCharacter(ch.id);
      } else {
        sfx.uiClick();
      }
      renderStashModal('roster');
    });
    listEl.append(card);
  }

  const ch = getCharacterById(activeRosterCharId);
  const unlocked = snap.unlockedChars.includes(ch.id);
  const isCurrent = snap.selectedChar === ch.id;
  const equippedSkinId = snap.selectedSkins?.[ch.id] || ch.skins[0].id;

  const fallbackEmote = ({ Laugh: 'laugh', Think: 'think', Glimpse: 'glimpse' }[activeRosterDemoEmote]) || 'idle';
  const stageImg = $('#roster-stage-img');
  const artBox = $('#roster-art-box');
  if (stageImg) stageImg.src = getCharacterArtUrl(ch.id, equippedSkinId, fallbackEmote);
  if (artBox) {
    artBox.classList.remove('demo-laugh', 'demo-think', 'demo-glimpse');
    if (fallbackEmote !== 'idle') {
      void artBox.offsetWidth;
      artBox.classList.add(`demo-${fallbackEmote}`);
    }
  }
  document.querySelectorAll('[data-demo-emote]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-demo-emote') === activeRosterDemoEmote);
  });
  $('#roster-stage-name').textContent = ch.name;
  const badge = $('#roster-stage-badge');
  badge.textContent = isCurrent ? '当前出战' : unlocked ? '已解锁（点击出战）' : `未解锁 · ${formatMoney(ch.price)}`;
  badge.style.background = isCurrent ? '#e3f6ee' : unlocked ? '#fff3cf' : '#ffe5e0';
  badge.style.color = isCurrent ? 'var(--jade)' : unlocked ? '#8b5600' : 'var(--cinnabar)';

  $('#roster-stage-role').textContent = ch.title;
  $('#roster-stage-passive').textContent = `【${ch.passiveName}】${ch.passiveDesc}`;

  const statsRow = $('#roster-stats-row');
  statsRow.innerHTML = `
    <span>基础血量 <b>${ch.baseHp}</b></span>
    <span>移速 <b>${Math.round(ch.speedMult * 100)}%</b></span>
    <span>背包加成 <b>+${ch.bonusBagSlots}格</b></span>
    ${!unlocked ? `<button class="button primary small-btn" id="roster-unlock-btn" type="button">解锁并出战 (${formatMoney(ch.price)})</button>` : (!isCurrent ? `<button class="button primary small-btn" id="roster-equip-btn" type="button">设为出战角色</button>` : '')}
  `;
  $('#roster-unlock-btn')?.addEventListener('click', () => {
    if (game.selectOrBuyCharacter(ch.id)) renderStashModal('roster');
  });
  $('#roster-equip-btn')?.addEventListener('click', () => {
    if (game.selectOrBuyCharacter(ch.id)) renderStashModal('roster');
  });

  const skinsGrid = $('#roster-skins-grid');
  skinsGrid.replaceChildren();
  for (const sk of ch.skins) {
    const skOwned = snap.unlockedSkins.includes(sk.id);
    const skWearing = equippedSkinId === sk.id;
    const card = document.createElement('div');
    card.className = `skin-card${skWearing ? ' wearing' : ''}`;
    card.innerHTML = `
      <div class="skin-card-top">
        <img src="${sk.artIdle || ch.art.idle}" alt="${sk.name}" />
        <div>
          <strong>${sk.name}</strong>
          <small>${sk.badge} · ${skOwned ? (skWearing ? '穿戴中' : '已拥有') : formatMoney(sk.price)}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${sk.desc}</div>
      <button class="button ${skWearing ? 'secondary' : 'primary'} small-btn skin-btn" type="button" ${skWearing || !unlocked ? 'disabled' : ''}>
        ${!unlocked ? '先解锁该角色' : skWearing ? '当前穿戴' : skOwned ? '立即换装' : `购买换装 (${formatMoney(sk.price)})`}
      </button>
    `;
    card.querySelector('.skin-btn').addEventListener('click', () => {
      if (game.selectOrBuySkin(ch.id, sk.id)) {
        activeRosterDemoEmote = 'Idle';
        renderStashModal('roster');
      }
    });
    skinsGrid.append(card);
  }
}

function renderGunsmithTab(snap) {
  const listEl = $('#gunsmith-weapon-list');
  if (!listEl) return;
  listEl.replaceChildren();
  BASE_WEAPONS.forEach((base, idx) => {
    const unlocked = Boolean(snap.unlockedWeapons[idx]);
    const modCount = Object.values(snap.weaponMods?.[idx] || {}).filter(Boolean).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `gunsmith-wp-btn${activeGunsmithWeapon === idx ? ' active' : ''}${unlocked ? '' : ' locked'}`;
    btn.innerHTML = `
      <i>${getIconSvg(base.id)}</i>
      <div>
        <strong>${idx + 1}. ${base.shortName}</strong>
        <small>${unlocked ? `改 ${modCount}/3` : '未解锁'}</small>
      </div>
    `;
    btn.addEventListener('click', () => {
      activeGunsmithWeapon = idx;
      sfx.uiClick();
      renderStashModal('gunsmith');
    });
    listEl.append(btn);
  });

  const idx = activeGunsmithWeapon;
  const base = BASE_WEAPONS[idx];
  const unlocked = Boolean(snap.unlockedWeapons[idx]);
  const tier = snap.equippedWeaponTiers[idx] || 'common';
  const curSlots = snap.weaponMods?.[idx] || { muzzle: null, mag: null, core: null };
  const rawWp = createWeaponState(idx, tier, unlocked, 1.0, null);
  const modWp = createWeaponState(idx, tier, unlocked, 1.0, curSlots);
  const equippedCnt = Object.values(curSlots).filter(Boolean).length;

  $('#gunsmith-hero-art').innerHTML = getIconSvg(base.id);
  $('#gunsmith-hero-name').textContent = `${base.name}${unlocked ? '' : '（未解锁）'}`;
  $('#gunsmith-hero-tier').textContent = `${rawWp.tierLabel}涂装 · 已装配 ${equippedCnt}/3 战术改装件`;

  const barsEl = $('#gunsmith-stat-bars');
  const isMelee = base.magSize <= 0;
  const stats = [
    { label: '单发伤害', base: rawWp.effectiveDamage, next: modWp.effectiveDamage, max: 60, unit: '' },
    { label: '射速 / 拍速', base: Number((1 / rawWp.effectiveCooldown).toFixed(1)), next: Number((1 / modWp.effectiveCooldown).toFixed(1)), max: 7.5, unit: '/s' },
    { label: isMelee ? '攻击范围' : '弹匣容量', base: isMelee ? rawWp.effectiveRange : rawWp.maxAmmo, next: isMelee ? modWp.effectiveRange : modWp.maxAmmo, max: isMelee ? 10 : 24, unit: isMelee ? 'm' : '发' },
    { label: '换弹提速', base: 0, next: Math.round((modWp.mod.reloadSpeedAdd || 0) * 100), max: 40, unit: '%' },
    { label: '破盾穿透', base: base.pierceShield ? 100 : 20, next: base.pierceShield ? 100 : Math.round((0.2 + (modWp.mod.shieldBypass || 0)) * 100), max: 100, unit: '%' },
  ];
  barsEl.innerHTML = stats.map((st) => {
    const basePct = Math.min(100, (st.base / st.max) * 100);
    const nextPct = Math.min(100, (st.next / st.max) * 100);
    const diff = Number((st.next - st.base).toFixed(1));
    return `
      <div class="stat-bar-row">
        <span>${st.label}</span>
        <div class="stat-track">
          <i class="stat-base" style="width:${basePct}%"></i>
          ${diff > 0 ? `<em class="stat-boost" style="left:${basePct}%;width:${Math.max(0, nextPct - basePct)}%"></em>` : ''}
        </div>
        <b>${st.next}${st.unit}${diff > 0 ? ` <small>+${diff}</small>` : ''}</b>
      </div>
    `;
  }).join('');

  const slotsWrap = $('#gunsmith-slots-wrap');
  slotsWrap.replaceChildren();
  const armLv = snap.stats.armory.level;
  for (const slot of MOD_SLOTS) {
    const equippedId = curSlots[slot.id];
    const sec = document.createElement('div');
    sec.className = 'gunsmith-slot-section';
    const eqMod = equippedId ? getModById(equippedId) : null;
    sec.innerHTML = `
      <div class="gunsmith-slot-head">
        <strong>${slot.name}槽</strong>
        <span>${eqMod ? `当前：${eqMod.name}` : '未装配'}</span>
      </div>
      <div class="gunsmith-mod-grid"></div>
    `;
    const grid = sec.querySelector('.gunsmith-mod-grid');
    for (const mod of getModsBySlot(slot.id)) {
      const owned = snap.ownedMods.includes(mod.id);
      const equippedHere = equippedId === mod.id;
      const lockedLv = !owned && armLv < mod.reqArmory;
      const card = document.createElement('div');
      card.className = `mod-card${equippedHere ? ' equipped' : ''}${owned ? ' owned' : ''}`;
      card.style.borderColor = equippedHere ? mod.color : 'var(--ink)';
      card.innerHTML = `
        <div class="mod-card-top">
          <strong>${mod.name}</strong>
          <em style="background:${mod.color}">${mod.tag}</em>
        </div>
        <div class="stash-wp-desc">${mod.desc}</div>
        <button class="button ${equippedHere ? 'secondary' : 'primary'} small-btn mod-act-btn" type="button" ${lockedLv ? 'disabled' : ''}>
          ${equippedHere ? '已装配（点卸下）' : owned ? '免费装配' : lockedLv ? `军械库 Lv.${mod.reqArmory} 解锁` : `买断并装配 (${formatMoney(mod.price)})`}
        </button>
      `;
      card.querySelector('.mod-act-btn').addEventListener('click', () => {
        if (equippedHere) {
          game.equipWeaponMod(idx, slot.id, null);
        } else {
          game.equipWeaponMod(idx, slot.id, mod.id);
        }
        renderStashModal('gunsmith');
      });
      grid.append(card);
    }
    slotsWrap.append(sec);
  }
}

function renderSafehouseTab(snap) {
  const pedWrap = $('#safehouse-pedestals');
  const bountyWrap = $('#bounty-list');
  if (!pedWrap || !bountyWrap) return;

  const sh = snap.safehouseBonus;
  $('#safehouse-bonus-pill').textContent = `已展 ${sh.trophyCount}/${sh.totalPedestals} 大金 · 全模式赏金 +${sh.bonusPct}%`;

  const museumSet = game.collectedMuseum;
  pedWrap.replaceChildren();
  for (const ped of SAFEHOUSE_PEDESTALS) {
    const owned = museumSet.has(ped.id);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `pedestal-card${owned ? ' unlocked' : ' locked'}`;
    card.innerHTML = `
      <div class="pedestal-glow"></div>
      <div class="pedestal-art">${getIconSvg(ped.id)}</div>
      <div class="pedestal-velvet"></div>
      <strong>${owned ? ped.name : '未展出大金'}</strong>
      <small>${owned ? ped.pedestalTitle : ped.clue}</small>
    `;
    card.addEventListener('click', () => {
      const frogHost = $('#safehouse-frog-host');
      const speech = $('#safehouse-speech');
      const mouth = $('#safehouse-frog-mouth');
      if (owned) {
        card.classList.remove('showoff');
        void card.offsetWidth;
        card.classList.add('showoff');
        frogHost?.classList.remove('hopping');
        void frogHost?.offsetWidth;
        frogHost?.classList.add('hopping');
        if (mouth) mouth.setAttribute('d', 'M31 24.5 Q40 35 49 24.5');
        const quip = ped.quips[Math.floor(Math.random() * ped.quips.length)];
        if (speech) speech.textContent = quip;
        sfx.playMemeVoice(ped.sound || 'laugh_short', 0.86, 200);
      } else {
        if (speech) speech.textContent = `还没摸到【${ped.name}】哦！线索：${ped.clue}`;
        sfx.uiClick();
      }
    });
    pedWrap.append(card);
  }

  bountyWrap.replaceChildren();
  for (const b of snap.activeBountyDetails) {
    const pct = Math.min(100, Math.round((b.progress / b.target) * 100));
    const supCfg = b.rewardSupply ? ARMORY_SUPPLIES_SHOP.find((x) => x.id === b.rewardSupply.id) : null;
    const rewardLabel = `¥ ${b.rewardCash}${supCfg ? ` + ${supCfg.name}×${b.rewardSupply.count}` : ''}`;
    const card = document.createElement('div');
    card.className = `bounty-card${b.completed ? ' ready' : ''}`;
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(b.icon)}</i>
        <div>
          <strong>${b.title}</strong>
          <small style="color:${b.completed ? 'var(--jade)' : 'var(--gold)'}">奖励 ${rewardLabel}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${b.desc}</div>
      <div class="bounty-prog-row">
        <div class="bounty-bar"><i style="width:${pct}%"></i></div>
        <b>${b.progress}/${b.target}</b>
      </div>
      <button class="button ${b.completed ? 'primary' : 'secondary'} small-btn claim-bounty-btn" type="button" ${b.completed ? '' : 'disabled'}>
        ${b.completed ? '立即领奖并接新委托!' : '进行中…'}
      </button>
    `;
    card.querySelector('.claim-bounty-btn').addEventListener('click', () => {
      if (game.claimBounty(b.id)) renderStashModal('safehouse');
    });
    bountyWrap.append(card);
  }
}

function openStashModal(tab = 'loadout') {
  sfx.uiClick();
  pushModal('stash', ui.stashScreen, '#close-stash');
  renderStashModal(tab);
}

// ===================== 无尽层间补给商店 =====================
function renderEndlessShop(data) {
  $('#eshop-floor-tag').textContent = `FLOOR ${data.floor} CLEARED${data.clearBonus ? ` (+¥${data.clearBonus})` : ''}`;
  $('#eshop-gold-badge').textContent = `局内金币 ${formatMoney(data.gold)}`;
  $('#eshop-hp-pill').textContent = `血量 ${Math.ceil(data.hp)} / ${data.maxHp}`;
  $('#eshop-reroll-btn').textContent = `刷新词条 (${formatMoney(data.rerollCost)})`;
  $('#eshop-next-btn').textContent = `深入第 ${data.floor + 1} 层 →`;

  const wpWrap = $('#eshop-weapons');
  wpWrap.replaceChildren();
  for (const offer of data.stock.weaponOffers) {
    const base = BASE_WEAPONS[offer.idx];
    const card = document.createElement('div');
    card.className = `shop-item-card${offer.sold ? ' sold' : ''}`;
    card.style.borderColor = offer.tierColor;
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(base.id)}</i>
        <div>
          <strong>${offer.name}</strong>
          <small style="color:${offer.tierColor}">${offer.action === 'maxed' ? '已满阶' : formatMoney(offer.price)}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${offer.desc}</div>
      <button class="button primary small-btn buy-btn" type="button" ${offer.sold || data.gold < offer.price ? 'disabled' : ''}>
        ${offer.sold ? '已购入' : `购买 ${formatMoney(offer.price)}`}
      </button>
    `;
    card.querySelector('.buy-btn').addEventListener('click', () => game.buyEndlessOffer('weapon', offer.idx));
    wpWrap.append(card);
  }

  const perkWrap = $('#eshop-perks');
  perkWrap.replaceChildren();
  for (const pk of data.stock.perks) {
    const card = document.createElement('div');
    card.className = `shop-item-card${pk.sold ? ' sold' : ''}`;
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(pk.icon)}</i>
        <div>
          <strong>${pk.name}</strong>
          <small>${formatMoney(pk.price)}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${pk.desc}</div>
      <button class="button primary small-btn buy-btn" type="button" ${pk.sold || data.gold < pk.price ? 'disabled' : ''}>
        ${pk.sold ? '已装备' : `强化 ${formatMoney(pk.price)}`}
      </button>
    `;
    card.querySelector('.buy-btn').addEventListener('click', () => game.buyEndlessOffer('perk', pk.id));
    perkWrap.append(card);
  }

  const supWrap = $('#eshop-supplies');
  supWrap.replaceChildren();
  for (const sp of data.stock.supplies) {
    const card = document.createElement('div');
    card.className = `shop-item-card${sp.sold ? ' sold' : ''}`;
    card.innerHTML = `
      <div class="stash-wp-top">
        <i>${getIconSvg(sp.id === 'heal' ? 'soda' : sp.id)}</i>
        <div>
          <strong>${sp.name}</strong>
          <small>${formatMoney(sp.price)}</small>
        </div>
      </div>
      <div class="stash-wp-desc">${sp.desc}</div>
      <button class="button secondary small-btn buy-btn" type="button" ${sp.sold || data.gold < sp.price ? 'disabled' : ''}>
        ${sp.sold ? '已补给' : `购买 ${formatMoney(sp.price)}`}
      </button>
    `;
    card.querySelector('.buy-btn').addEventListener('click', () => game.buyEndlessOffer('supply', sp.id));
    supWrap.append(card);
  }
}

// ===================== 局内背包弹窗（支持扩容 6-12 格 & 多格护肚安全袋） =====================
function renderBagModal(status = game.getStatus()) {
  $('#modal-safe-count').textContent = `${status.safeItems.length}/${status.maxSafe}`;
  const safeEl = $('#safe-pouch-slot');
  if (status.safeItems.length > 0) {
    safeEl.classList.remove('empty');
    safeEl.innerHTML = status.safeItems.map((it) => {
      const meta = LOOT_RARITY_META[it.rarity] || LOOT_RARITY_META.common;
      return `
        <div class="safe-slot-item">
          <div class="slot-svg">${getIconSvg(it.id)}</div>
          <div>
            <span class="rarity-pill" style="background:${meta.color}">${meta.label}</span>
            <strong>${it.name}</strong>
            <small>${formatMoney(it.value)} · 阵亡保底</small>
          </div>
        </div>
      `;
    }).join('');
  } else {
    safeEl.classList.add('empty');
    safeEl.textContent = '尚未锁入贵重藏品（可拖入或点塞安全袋）';
  }

  const wpList = $('#rig-weapons-list');
  wpList.replaceChildren();
  for (let i = 0; i < status.weapons.length; i++) {
    const wp = status.weapons[i];
    const card = document.createElement('div');
    card.className = 'rig-wp-card';
    card.style.opacity = wp.unlocked ? '1' : '0.48';
    card.style.borderColor = wp.unlocked && wp.tier !== 'common' ? wp.tierColor : 'var(--ink)';
    card.style.background = wp.unlocked ? (wp.tierBg || 'var(--paper-warm)') : 'var(--paper-warm)';
    card.title = `${wp.role} | ${wp.perk}`;
    card.innerHTML = `
      <i>${getIconSvg(wp.id)}</i>
      <div>
        <strong>${i + 1}. ${wp.shortName}</strong>
        <small style="color:${wp.unlocked ? wp.tierColor : 'var(--ink-soft)'}">${wp.unlocked ? `${wp.tierLabel} · 伤${wp.effectiveDamage}` : '未解锁'}</small>
      </div>
    `;
    wpList.append(card);
  }

  $('#modal-keycards').textContent = `${status.keycards} 张`;
  $('#modal-charms').textContent = status.charms.length ? status.charms.map((c) => c.name).join(' / ') : '暂无（拍泡脚苑贩卖机）';
  $('#modal-bag-count').textContent = `${status.bagCount}/${status.maxBag}`;
  $('#modal-bag-val').textContent = formatMoney(status.bagValue);

  const grid = $('#modal-bag-grid');
  grid.replaceChildren();
  for (let slot = 0; slot < status.maxBag; slot++) {
    const item = status.bag[slot];
    const cell = document.createElement('div');
    if (!item) {
      cell.className = 'bag-grid-cell empty';
      cell.textContent = `空位 #${slot + 1}`;
      grid.append(cell);
      continue;
    }
    const meta = LOOT_RARITY_META[item.rarity] || LOOT_RARITY_META.common;
    cell.className = 'bag-grid-cell';
    cell.draggable = true;
    cell.style.background = meta.bg;
    cell.style.borderColor = meta.border;
    cell.title = `${item.desc}（可拖至护肚安全袋）`;
    cell.innerHTML = `
      <div class="bag-cell-top">
        <span class="rarity-pill" style="background:${meta.color}">${meta.label}</span>
        <span class="bag-cell-val">${formatMoney(item.value)}</span>
      </div>
      <div class="bag-cell-art">${getIconSvg(item.id)}</div>
      <div class="bag-cell-name">${item.name}</div>
      <div class="bag-cell-actions">
        <button class="mini-btn safe" type="button">塞安全袋</button>
        <button class="mini-btn drop" type="button">丢弃</button>
      </div>
    `;
    cell.addEventListener('dragstart', (ev) => {
      draggingBagUid = item.uid;
      cell.classList.add('dragging');
      ev.dataTransfer?.setData('text/plain', item.uid);
    });
    cell.addEventListener('dragend', () => {
      draggingBagUid = null;
      cell.classList.remove('dragging');
      $('#safe-pouch-slot')?.classList.remove('drag-over');
    });
    cell.querySelector('.mini-btn.safe').addEventListener('click', () => {
      game.lockItemToSafe(item.uid);
      renderBagModal(game.getStatus());
      pulseSafePouch();
    });
    cell.querySelector('.mini-btn.drop').addEventListener('click', () => {
      game.discardBagItem(item.uid);
      renderBagModal(game.getStatus());
    });
    grid.append(cell);
  }
}

function openBagDrawer() {
  if (game.state !== 'playing') return;
  clearInputs();
  game.state = 'paused';
  renderBagModal(game.getStatus());
  pushModal('bag', ui.bagScreen, '#close-bag');
}

// ===================== 藏品陈列柜 (19) + 异常体图鉴 (6) =====================
function renderArchive(activeTab = 'museum') {
  const museumSet = game.collectedMuseum;
  const bestiarySet = game.foundBestiary;
  $('#archive-modal-stat').textContent = `藏品 ${museumSet.size}/${LOOT_POOL.length} · 异常体 ${bestiarySet.size}/${KNOWN_ENEMIES.length}`;

  const museumGrid = $('#museum-grid');
  museumGrid.replaceChildren();
  for (const item of LOOT_POOL) {
    const owned = museumSet.has(item.id);
    const meta = LOOT_RARITY_META[item.rarity] || LOOT_RARITY_META.common;
    const card = document.createElement('article');
    card.className = `museum-card${owned ? '' : ' locked'}`;
    card.style.background = owned ? meta.bg : 'var(--paper-warm)';
    card.style.borderColor = owned ? meta.border : '#bfb39c';
    card.title = owned ? item.desc : '成功带出或锁入安全袋后解锁';
    card.innerHTML = `
      <span class="rarity-pill" style="background:${meta.color}">${meta.label}</span>
      <div class="m-icon">${getIconSvg(item.id)}</div>
      <strong>${owned ? item.name : '未鉴定藏品'}</strong>
      <small>${owned ? formatMoney(item.value) : item.tag}</small>
    `;
    museumGrid.append(card);
  }

  const bestList = $('#bestiary-list');
  bestList.replaceChildren();
  for (const entry of KNOWN_ENEMIES) {
    const unlocked = bestiarySet.has(entry.id);
    const card = document.createElement('article');
    card.className = `best-entry${unlocked ? '' : ' locked'}`;
    card.innerHTML = `
      <div class="enemy-chip">${unlocked ? getIconSvg(entry.id) : '?'}</div>
      <div>
        <h3>${unlocked ? entry.name : '未知异常体'}</h3>
        <p>${unlocked ? entry.description : '遭遇后自动记录街区反制档案'}</p>
      </div>
    `;
    bestList.append(card);
  }

  const isMuseum = activeTab === 'museum';
  museumGrid.hidden = !isMuseum;
  bestList.hidden = isMuseum;
  $('#tab-museum').classList.toggle('active', isMuseum);
  $('#tab-museum').setAttribute('aria-selected', String(isMuseum));
  $('#tab-bestiary').classList.toggle('active', !isMuseum);
  $('#tab-bestiary').setAttribute('aria-selected', String(!isMuseum));
}

function openArchive() {
  sfx.uiClick();
  renderArchive('museum');
  pushModal('archive', ui.archive, '#close-bestiary');
}

// ===================== 事件驱动 HUD 更新 =====================
function updateHud(status) {
  const isEndless = status.gameMode === 'endless';
  if (isEndless) {
    ui.timer.textContent = `第 ${status.endlessFloor} 层`;
    ui.hudModeBadge.textContent = `金币 ${formatMoney(status.endlessGold)}`;
    ui.alertLabel.textContent = '剩余怪';
    ui.alertMeterWrap.style.display = 'none';
    ui.alertPercent.textContent = `${status.endlessEnemiesLeft} 只`;
    ui.radarLabel.textContent = '异常追踪';
  } else {
    ui.timer.textContent = formatTime(status.timeLeft);
    const wTag = status.weatherPhase === 'storm' ? ' · 雷暴' : status.weatherPhase === 'light_shower' ? ' · 阵雨' : status.weatherPhase === 'breeze_petals' ? ' · 落花风' : '';
    ui.hudModeBadge.textContent = `${status.mode.shortName} ×${status.mode.mult.toFixed(2).replace(/\.00$/, '.0')}${wTag}`;
    ui.alertLabel.textContent = '警戒';
    ui.alertMeterWrap.style.display = '';
    const isHighAlert = status.alert >= 0.65;
    ui.alertFill.style.width = `${Math.round(status.alert * 100)}%`;
    ui.alertFill.classList.toggle('danger', isHighAlert);
    ui.alertPercent.textContent = `${Math.round(status.alert * 100)}%`;
    ui.radarLabel.textContent = '最近撤离';
  }

  const hpVal = Math.max(0, Math.ceil(status.hp));
  ui.hp.textContent = hpVal;
  ui.hpMax.textContent = ` / ${status.maxHp}`;
  ui.hpFill.style.width = `${Math.max(0, (status.hp / status.maxHp) * 100)}%`;
  ui.hpFill.style.background = status.hp / status.maxHp < 0.34 ? 'var(--cinnabar)' : status.hp / status.maxHp < 0.65 ? 'var(--gold)' : 'var(--jade)';
  ui.hpStatus.textContent = status.hp / status.maxHp < 0.34 ? '危险血量' : status.hp / status.maxHp < 0.65 ? '注意弹反' : '状态良好';

  const tags = [];
  if (status.inWater) tags.push('泳池划水');
  else if (status.wetTimer > 0) tags.push('湿身');
  if (status.overloadTimer > 0) tags.push(`过载+25%`);
  if (status.slowedTimer > 0) tags.push(`丢包减速`);
  if (status.shieldTimer > 0) tags.push(`泡盾${status.shieldTimer.toFixed(0)}s`);
  if (status.speedBoostTimer > 0) tags.push(`疾跑${status.speedBoostTimer.toFixed(0)}s`);
  if (status.stealthTimer > 0) tags.push(`隐身${status.stealthTimer.toFixed(1)}s`);
  ui.buffTags.textContent = tags.join(' · ');

  // Sync dynamic character portrait & name
  if (ui.hudCharName) ui.hudCharName.textContent = status.charName || '奶蛙';
  if (ui.portraitImg) {
    const nextSrc = getCharacterArtUrl(status.charId || 'naiwa', status.skinId || 'naiwa_default', status.emoteState || 'idle');
    if (ui.portraitImg.getAttribute('src') !== nextSrc) ui.portraitImg.setAttribute('src', nextSrc);
  }

  // Update 3 classic emote buttons cooldown state
  for (const em of EMOTE_ACTIONS) {
    const btn = $(`#btn-emote-${em.id}`);
    const cdEl = $(`#cd-emote-${em.id}`);
    const cd = status.emoteCds?.[em.id] || 0;
    if (btn) btn.classList.toggle('cooling', cd > 0);
    if (cdEl) cdEl.textContent = cd > 0 ? `${cd.toFixed(0)}s` : '';
  }

  ui.zoneDot.style.background = status.interiorName ? '#E5A218' : status.zone.color;
  const isShortLand = shell.classList.contains('is-short-landscape');
  ui.zoneName.textContent = status.interiorName
    ? (isShortLand ? status.interiorName : `室内 · ${status.interiorName}`)
    : (isShortLand ? (status.zone.short || status.zone.name) : status.zone.name);
  const isHighAlert = !isEndless && status.alert >= 0.65;
  ui.alertCaption.textContent = isEndless ? `剩 ${status.endlessEnemiesLeft} 怪` : status.alert >= 0.72 ? '大闹钟追击' : isHighAlert ? '高警戒' : status.zone.risk;
  ui.alertCaption.classList.toggle('high', isHighAlert || isEndless);

  shell.classList.toggle('high-alert', isHighAlert);
  shell.classList.toggle('extract-climax', Boolean(status.extractActive));

  if (status.waveBanner) {
    ui.waveBanner.hidden = false;
    ui.waveBannerText.textContent = status.waveBanner.text;
  } else {
    ui.waveBanner.hidden = true;
  }

  // Bag card adapts cleanly to Endless gold vs Extraction bag
  if (isEndless) {
    ui.bagSlots.textContent = formatMoney(status.endlessGold);
    ui.bagValue.textContent = `无尽第 ${status.endlessFloor} 层 · 清怪进商店`;
    ui.safeChipText.textContent = '肉鸽';
    ui.slotDotsWrap.style.display = 'none';
  } else {
    ui.slotDotsWrap.style.display = '';
    ui.bagSlots.textContent = `${status.bagCount} / ${status.maxBag}`;
    ui.bagValue.textContent = `估值 ${formatMoney(status.bagValue)}`;
    if (ui.slotDotsWrap.children.length !== Math.min(12, status.maxBag)) {
      ui.slotDotsWrap.replaceChildren();
      for (let i = 0; i < Math.min(12, status.maxBag); i++) ui.slotDotsWrap.append(document.createElement('i'));
    }
    [...ui.slotDotsWrap.children].forEach((dot, idx) => dot.classList.toggle('filled', idx < status.bagCount));
    ui.keycardChip.hidden = status.keycards <= 0;
    ui.keycardNum.textContent = `×${status.keycards}`;
    ui.safeChipText.textContent = `${status.safeItems.length}/${status.maxSafe}`;
    ui.safeChip.classList.toggle('filled', status.safeItems.length > 0);
  }

  ui.mapToggleBtn.classList.toggle('active', status.overviewMode);
  ui.overviewHint.hidden = !status.overviewMode;

  const charmSig = status.charms.map((ch) => ch.id).join(',');
  if (charmSig !== lastCharmSig) {
    lastCharmSig = charmSig;
    ui.charmStrip.replaceChildren();
    for (const ch of status.charms) {
      const tag = document.createElement('span');
      tag.className = 'charm-badge';
      tag.title = ch.desc;
      tag.innerHTML = `<i>${getIconSvg(ch.id)}</i><span>${ch.name}</span>`;
      ui.charmStrip.append(tag);
    }
  }

  const sodaN = status.consumables.soda || 0;
  const mintN = status.consumables.mint || 0;
  ui.sodaCount.textContent = sodaN;
  ui.mintCount.textContent = mintN;
  ui.btnSoda.classList.toggle('empty', sodaN <= 0);
  ui.btnMint.classList.toggle('empty', mintN <= 0);

  // Sync Portrait Single-Box Top HUD & Mobile Fan/Gun Controls
  const charArt = getCharacterArtUrl(status.charId || 'naiwa', status.skinId || 'naiwa_default', status.emoteState || 'idle');
  if (ui.phBar) {
    ui.phHpVal.textContent = hpVal;
    const hpColor = status.hp / status.maxHp < 0.34 ? 'var(--cinnabar)' : status.hp / status.maxHp < 0.65 ? 'var(--gold)' : 'var(--jade)';
    ui.phHpVal.style.color = hpColor;
    ui.phHpFill.style.width = `${Math.max(0, (status.hp / status.maxHp) * 100)}%`;
    ui.phHpFill.style.background = hpColor;
    if (ui.phPortraitImg.getAttribute('src') !== charArt) ui.phPortraitImg.setAttribute('src', charArt);
    ui.phTimer.textContent = isEndless ? `第${status.endlessFloor}层` : formatTime(status.timeLeft);
    ui.phAlert.textContent = isEndless ? `${status.endlessEnemiesLeft}怪` : `${Math.round(status.alert * 100)}%`;
    ui.phTimePill.classList.toggle('danger', isHighAlert);
    ui.phBagText.textContent = isEndless ? formatMoney(status.endlessGold) : `${status.bagCount}/${status.maxBag}`;
    ui.phBagVal.textContent = isEndless ? '' : formatMoney(status.bagValue);
    ui.phLockBtn.classList.toggle('active', Boolean(status.autoLockActive));
    ui.phLockBtn.textContent = status.autoLockActive ? '🎯' : '⌖';
    ui.phMapBtn.classList.toggle('active', Boolean(status.overviewMode));
    ui.phZoneDot.style.background = status.interiorName ? '#E5A218' : status.zone.color;
    ui.phZoneName.textContent = status.interiorName ? `室内·${status.interiorName}` : (status.zone.short || status.zone.name);
    ui.phZoneRisk.textContent = isEndless ? `剩${status.endlessEnemiesLeft}怪` : (isHighAlert ? '高危' : status.zone.risk);
  }
  if (ui.landLockBtn && ui.landLockState) {
    ui.landLockBtn.classList.toggle('active', Boolean(status.autoLockActive));
    ui.landLockState.textContent = status.autoLockActive ? '锁敌开' : '锁敌关';
  }
  if (ui.fanWheel) {
    const totalSupplies = sodaN + mintN;
    ui.mobileItemSub.textContent = totalSupplies > 0 ? `×${totalSupplies} 按住扇形` : '动作 · 扇形';
    ui.fanSodaCnt.textContent = `×${sodaN}`;
    ui.fanMintCnt.textContent = `×${mintN}`;
    const laughCd = status.emoteCds?.laugh || 0;
    const thinkCd = status.emoteCds?.think || 0;
    ui.fanLaughCd.textContent = laughCd > 0 ? `${laughCd.toFixed(0)}s` : '';
    ui.fanThinkCd.textContent = thinkCd > 0 ? `${thinkCd.toFixed(0)}s` : '';
    ui.fanNodes[0]?.classList.toggle('empty', sodaN <= 0);
    ui.fanNodes[1]?.classList.toggle('empty', mintN <= 0);
    ui.fanNodes[2]?.classList.toggle('cooling', laughCd > 0);
    ui.fanNodes[3]?.classList.toggle('cooling', thinkCd > 0);
  }
  if (ui.mobileGunBtn && status.weapon) {
    const wp = status.weapon;
    if (lastMobileGunIconId !== wp.id) {
      lastMobileGunIconId = wp.id;
      const svg = getIconSvg(wp.id, '');
      if (svg && ui.mobileGunIcon) ui.mobileGunIcon.innerHTML = svg;
    }
    ui.mobileGunBtn.classList.toggle('reloading', status.reloadTimer > 0);
    ui.mobileGunBtn.classList.toggle('overload', status.overloadTimer > 0);
    ui.mobileGunName.textContent = wp.shortName;
    ui.mobileGunAmmo.textContent = wp.magSize <= 0
      ? '近战 · 点按切枪'
      : status.reloadTimer > 0
        ? '换弹中!'
        : `${wp.ammo}/${wp.maxAmmo} 短切/长换`;
  }

  if (status.combo >= 2) {
    ui.comboBanner.hidden = false;
    ui.comboBanner.style.setProperty('--combo-accent', status.comboColor);
    ui.comboGrade.textContent = status.comboGrade;
    ui.comboCount.textContent = `${status.combo} HIT`;
    ui.comboBuff.textContent = `${status.comboTitle} · 攻速+${Math.round((status.comboFireMult - 1) * 100)}%`;
    ui.comboTimerFill.style.width = `${Math.max(0, Math.min(100, status.comboTimerRatio * 100))}%`;
  } else {
    ui.comboBanner.hidden = true;
  }

  const frenzyPct = Math.floor(status.frenzy);
  const ultReady = frenzyPct >= 100;
  ui.ultButton.style.setProperty('--frenzy-fill', `${frenzyPct}%`);
  ui.ultButton.classList.toggle('ready', ultReady);
  ui.ultPct.textContent = ultReady ? '千斤坠!' : `${frenzyPct}%`;

  const cooling = status.dashCooldown > 0;
  ui.dashButton.classList.toggle('cooling', cooling);
  ui.dashButton.classList.toggle('parry-ready', status.parryReady);
  ui.dashCooldown.textContent = cooling ? `${status.dashCooldown.toFixed(1)}s` : status.parryReady ? '弹反!' : (status.charId === 'naidan' ? '滚撞' : '闪身');

  // Ammo & Active Reload readout
  const activeWp = status.weapon;
  if (activeWp) {
    const pfx = activeWp.tier !== 'common' ? `[${activeWp.tierLabel}]` : '';
    ui.fireWeaponName.textContent = `${pfx}${activeWp.shortName}`;
    ui.reloadChip.classList.toggle('reloading', status.reloadTimer > 0);
    ui.reloadChip.classList.toggle('overload', status.overloadTimer > 0);
    ui.reloadChip.classList.toggle('melee', activeWp.magSize <= 0);
    if (activeWp.magSize <= 0) {
      ui.ammoReadout.textContent = '近战 ∞';
      ui.ammoHint.textContent = '反弹/破盾';
    } else if (status.reloadTimer > 0) {
      ui.ammoReadout.textContent = '换弹中!';
      ui.ammoHint.textContent = '金区点开火';
    } else {
      ui.ammoReadout.textContent = `${activeWp.ammo} / ${activeWp.maxAmmo}`;
      ui.ammoHint.textContent = status.overloadTimer > 0 ? '过载 +25%' : `${formatKeyCode(activeKeybinds.reload)} 手动换弹`;
    }
  }

  // Mobile Auto-Lock HUD pill & target switcher
  if (ui.btnAutoLock && ui.autoLockLabel) {
    ui.btnAutoLock.classList.toggle('active', Boolean(status.autoLockActive));
    ui.autoLockLabel.textContent = status.autoLockActive
      ? (status.lockedEnemyName ? `锁敌: ${status.lockedEnemyName.slice(0, 6)}` : '锁敌: 开')
      : '锁敌: 关';
  }
  if (ui.btnCycleLock) {
    ui.btnCycleLock.hidden = !status.autoLockActive;
  }

  // 4-Weapon hotbar (locked vs unlocked + rarity border)
  ui.weaponButtons.forEach((btn, idx) => {
    const wp = status.weapons[idx];
    btn.classList.toggle('active', idx === status.weaponIndex);
    if (wp) {
      btn.classList.toggle('locked', !wp.unlocked);
      btn.style.setProperty('--tier-color', wp.tierColor);
      btn.classList.toggle('upgraded', wp.unlocked && wp.tier !== 'common');
      const dur = btn.querySelector('.wp-dur');
      if (dur) {
        dur.textContent = !wp.unlocked ? '锁' : Number.isFinite(wp.durability) ? `×${wp.durability}` : '';
      }
    }
  });

  // Interact prompt + Search Card
  const t = status.target;
  let searchActive = false;
  let searchPct = 0;
  let searchText = '';

  if (!t) {
    ui.interact.hidden = true;
    ui.interact.classList.remove('high-value', 'extracting', 'vault-style');
  } else {
    ui.interact.hidden = false;
    ui.interact.classList.remove('high-value', 'extracting', 'vault-style');
    if (t.kind === 'chest') {
      ui.interact.classList.toggle('high-value', t.tier === 'high');
      ui.interact.classList.toggle('vault-style', t.tier === 'vault' || t.tier === 'nianli_vault');
      const pct = Math.min(100, status.lootProgress * 100);
      ui.interact.style.setProperty('--charge', `${pct}%`);
      if (t.tier === 'vault') {
        ui.interactLabel.textContent = status.keycards > 0 ? '长按刷卡开金库' : '需要404门禁卡';
        ui.interactHint.textContent = status.keycards > 0 ? '必出传说大金 + 金武' : '打大闹钟或军械库买';
      } else if (t.tier === 'nianli_vault') {
        ui.interactLabel.textContent = '长按开蹦迪大金箱';
        ui.interactHint.textContent = '夜战限定 · 必出传说';
      } else {
        ui.interactLabel.textContent = t.tier === 'high' ? '长按搜高价箱' : '长按搜刮';
        ui.interactHint.textContent = t.tier === 'high' ? `${t.zone} · 会响警报` : `${t.zone} · 零噪音`;
      }
      if (status.interactHeld && status.lootProgress > 0.02) { searchActive = true; searchPct = pct; searchText = '正在翻找鉴定歪汇物资…'; }
    } else if (t.kind === 'extract') {
      ui.interact.classList.add('extracting');
      const pct = Math.min(100, status.extractProgress * 100);
      ui.interact.style.setProperty('--charge', `${pct}%`);
      ui.interactLabel.textContent = t.unlocked ? `长按从${t.name}撤离` : `${t.name}倒计时`;
      ui.interactHint.textContent = t.unlocked ? `按住 ${t.holdDuration}s 带走全包` : `还需 ${t.remainSec}s 开放`;
      if (status.interactHeld && status.extractProgress > 0.02) { searchActive = true; searchPct = pct; searchText = `正在呼叫【${t.name}】撤离…`; }
    } else if (t.kind === 'shutter') {
      const pct = Math.min(100, status.shutterProgress * 100);
      ui.interact.classList.add('high-value');
      ui.interact.style.setProperty('--charge', `${pct}%`);
      ui.interactLabel.textContent = '长按破解卷帘暗库';
      ui.interactHint.textContent = `或用 2 拍掌再拍 ${t.hitsLeft} 下砸开！`;
      if (status.interactHeld && status.shutterProgress > 0.02) { searchActive = true; searchPct = pct; searchText = '正在破解骑楼密码卷帘门…'; }
    } else if (t.kind === 'traffic_pole') {
      ui.interact.style.setProperty('--charge', '0%');
      ui.interactLabel.textContent = status.isTouchDevice ? '点按切换红绿灯' : '按 E 切换红绿灯';
      ui.interactHint.textContent = t.mode === 'turbo' ? '当前：狂飙撞怪模式' : t.mode === 'stop' ? '当前：红灯全停' : '可切绿灯撞怪 / 红灯停流';
    } else if (t.kind === 'duck_buoy') {
      ui.interact.classList.add('high-value');
      ui.interact.style.setProperty('--charge', '0%');
      ui.interactLabel.textContent = status.isTouchDevice
        ? (t.docked ? '点按领鸭背紫箱!' : t.summoned ? '小黄鸭游来中…' : '点按召巨型小黄鸭')
        : (t.docked ? '按 E 领鸭背紫箱!' : t.summoned ? '小黄鸭游来中…' : '按 E 召巨型小黄鸭');
      ui.interactHint.textContent = t.docked ? '必出稀有/传说藏品 + 紫武' : '泳池小机关';
    } else if (t.kind === 'vending') {
      const pct = Math.min(100, status.vendingProgress * 100);
      ui.interact.style.setProperty('--charge', `${pct}%`);
      ui.interactLabel.textContent = '长按拍故障贩卖机';
      ui.interactHint.textContent = `剩 ${t.usesLeft} 次 · 吐搞笑挂件/门禁卡`;
      if (status.interactHeld && status.vendingProgress > 0.02) { searchActive = true; searchPct = pct; searchText = '正在大力拍打故障贩卖机…'; }
    } else if (t.kind === 'indoor_prop') {
      ui.interact.classList.add('high-value');
      ui.interact.style.setProperty('--charge', '0%');
      ui.interactLabel.textContent = status.isTouchDevice ? `点按 ${t.name}` : `按 ${formatKeyCode(activeKeybinds.interact)} ${t.name}`;
      ui.interactHint.textContent = t.propKind === 'soup_stove' ? `喝老汤回 25 血 · 剩 ${t.usesLeft} 次` : t.propKind === 'fridge_soda' ? '免费白嫖 1 瓶快乐水！' : `剩 ${t.usesLeft} 次 · 抽出稀有藏品`;
    } else if (t.kind === 'street_prop') {
      ui.interact.classList.toggle('high-value', ['rummage_bin', 'power_box', 'tea_stall'].includes(t.propKind));
      ui.interact.style.setProperty('--charge', '0%');
      const actPrefix = status.isTouchDevice ? '点按' : `按 ${formatKeyCode(activeKeybinds.interact)} `;
      const verbMap = {
        hydrant: `${actPrefix}拧爆水栓`,
        rummage_bin: `${actPrefix}翻找箱子`,
        tea_stall: `${actPrefix}喝一口凉茶`,
        speaker: `${actPrefix}开大喇叭`,
        bounce_pad: `${actPrefix}弹簧起跳`,
        bench: `${actPrefix}长椅小憩`,
        power_box: `${actPrefix}爆破配电箱`,
      };
      const hintMap = {
        hydrant: '喷水击退 + 挂潮湿易伤！可射击引爆',
        rummage_bin: '翻出私房钱或补给 · 可拍打开箱',
        tea_stall: '回 18 血 + 退 10% 警戒 · 打翻减速怪',
        speaker: '广场舞诱饵吸引 18m 怪 · 可打响',
        bounce_pad: '踩上也弹！凌空免伤+提速冲刺',
        bench: '小憩回 10 血 + 12% 狂热能量',
        power_box: '电弧麻痹 · 湿身怪双倍感电伤害！',
      };
      ui.interactLabel.textContent = verbMap[t.propKind] || `${actPrefix}${t.name}`;
      ui.interactHint.textContent = hintMap[t.propKind] || '街头趣味互动机关';
    } else if (t.kind === 'tree') {
      ui.interact.style.setProperty('--charge', '0%');
      const actPrefix = status.isTouchDevice ? '点按' : `按 ${formatKeyCode(activeKeybinds.interact)} `;
      ui.interactLabel.textContent = t.looted ? `${actPrefix}摇树看落花` : `${actPrefix}大力摇树`;
      ui.interactHint.textContent = t.looted ? '花瓣簌簌飘落 · 亦可开火震树' : '首次摇树掉硬币/子弹或快乐水！';
    } else if (t.kind === 'umbrella') {
      ui.interact.style.setProperty('--charge', '0%');
      const actPrefix = status.isTouchDevice ? '点按' : `按 ${formatKeyCode(activeKeybinds.interact)} `;
      ui.interactLabel.textContent = t.collapsed ? `${actPrefix}撑开太阳伞` : `${actPrefix}弹开太阳伞`;
      ui.interactHint.textContent = '伞面弹性弹开周边小怪 + 摸伞座私房钱';
    } else if (t.kind === 'shopfront') {
      ui.interact.classList.add('high-value');
      ui.interact.style.setProperty('--charge', '0%');
      const actPrefix = status.isTouchDevice ? '点按' : `按 ${formatKeyCode(activeKeybinds.interact)} `;
      ui.interactLabel.textContent = `${actPrefix}薅【${t.sign}】`;
      ui.interactHint.textContent = '门店小彩蛋：白嫖试吃/狂热/代金券！';
    } else if (t.kind === 'vehicle') {
      ui.interact.style.setProperty('--charge', '0%');
      const actPrefix = status.isTouchDevice ? '点按' : `按 ${formatKeyCode(activeKeybinds.interact)} `;
      ui.interactLabel.textContent = `${actPrefix}冲司机挥手`;
      ui.interactHint.textContent = '礼貌让行 +5%狂热 · 开枪/拍打催促鸣笛!';
    }
  }

  ui.searchCard.hidden = !searchActive;
  if (searchActive) {
    ui.searchTitle.textContent = searchText;
    ui.searchFill.style.width = `${searchPct}%`;
  }

  if (!status.isTouchDevice) {
    const exitSig = status.radarExits.map((ex) => `${ex.color}:${Math.round(ex.ang * 10)}`).join('|');
    if (exitSig !== lastExitSig) {
      lastExitSig = exitSig;
      ui.radarExits.replaceChildren();
      for (const ex of status.radarExits) {
        const dot = document.createElement('i');
        dot.className = 'radar-exit-dot';
        dot.style.background = ex.color;
        dot.style.left = `${50 + Math.cos(ex.ang) * 37}%`;
        dot.style.top = `${50 + Math.sin(ex.ang) * 37}%`;
        ui.radarExits.append(dot);
      }
    }
    const enemySig = status.radarEnemies.map((e) => `${Math.round(e.dx * 15)},${Math.round(e.dz * 15)},${e.elite ? 1 : 0}`).join('|');
    if (enemySig !== lastEnemySig) {
      lastEnemySig = enemySig;
      ui.radarEnemies.replaceChildren();
      for (const e of status.radarEnemies) {
        const dot = document.createElement('i');
        dot.className = `radar-enemy-dot${e.elite ? ' elite' : ''}`;
        dot.style.left = `${50 + e.dx * 40}%`;
        dot.style.top = `${50 + e.dz * 40}%`;
        ui.radarEnemies.append(dot);
      }
    }
  }
}

// ===================== 结算弹窗（热敏吐纸 + 一键变现） =====================
function showResult(res) {
  clearReceiptAnims();
  clearModals();
  shell.classList.remove('high-alert', 'extract-climax');
  ui.hud.classList.remove('active');
  ui.revealCard.hidden = true;

  $('#result-eyebrow').textContent = res.isEndless
    ? `ENDLESS REPORT · FLOOR #${res.floorReached}`
    : `RECOVERY REPORT · RUN #${String(res.runNumber).padStart(3, '0')}`;
  $('#result-mode-tag').textContent = `${res.mode.shortName}${res.isEndless ? '' : ` ×${res.mode.mult.toFixed(2).replace(/\.00$/, '.0')}`}`;
  $('#result-title').textContent = res.isEndless ? `无尽止步第 ${res.floorReached} 层` : (res.success ? '撤离成功！' : '撤离失败…');
  $('#result-copy').textContent = res.copy;

  const mouth = $('#result-mouth-path');
  if (mouth) {
    mouth.setAttribute(
      'd',
      res.success ? 'M31 25 Q40 34 49 25' : res.safeItems?.length ? 'M33 26.5 Q40 30.5 47 26.5' : 'M33 30.5 Q40 25 47 30.5',
    );
  }

  $('#result-reaction').textContent = res.success ? '奶蛙抱肚狂笑' : res.safeItems?.length ? '幸好塞了护肚袋！' : '奶蛙委屈压扁';
  $('#result-combat-meta').textContent = `击倒 ${res.kills} · 肚皮弹反 ${res.parryCount} · 最高 ${res.maxCombo} 连击`;
  $('#report-title').textContent = res.isEndless ? '无尽深渊战绩单' : '歪汇回收小票（已入仓库）';
  $('#result-value-label').textContent = res.isEndless ? '折算仓库现金奖金' : '本局带回藏品总估值';
  $('#report-count').textContent = res.isEndless
    ? `击倒 ${res.kills} 异常体`
    : res.success
      ? `成功入库 ${res.items.length} 件`
      : `安全袋保底 ${res.items.length} 件 · 遗失 ${res.lost.length} 件`;

  const unlockNote = res.newlyUnlocked > 0 ? `新点亮 ${res.newlyUnlocked} 件陈列柜 · ` : '';
  $('#save-note').textContent = `${unlockNote}仓库资金 ${formatMoney(res.totalBank)}`;

  const snap = game.getProfileSnapshot();
  ui.resultSellAll.hidden = snap.stashLoot.length === 0;
  if (snap.stashLoot.length > 0) {
    ui.resultSellAll.textContent = `一键变现仓库藏品 (+${formatMoney(snap.stashTotalValue)})`;
  }

  const list = $('#loot-list');
  list.replaceChildren();
  const safeSet = new Set((res.safeItems || []).map((x) => x.uid));
  const rows = [
    ...(res.items || []).map((item) => ({ item, secured: true, isSafe: safeSet.has(item.uid) })),
    ...(res.lost || []).map((item) => ({ item, secured: false, isSafe: false })),
  ];

  const stamp = ui.resultStamp;
  stamp.hidden = true;
  stamp.classList.remove('stamped', 'fail');
  stamp.textContent = res.isEndless ? '奖金已入账!' : res.success ? '安全入库!' : res.safeItems?.length ? '安全袋保底' : '带入装损毁';
  if (!res.success && !res.safeItems?.length && !res.isEndless) stamp.classList.add('fail');

  const valEl = $('#result-value');
  const instant = game.juice.reducedMotion;

  const buildRowEl = ({ item, secured, isSafe }) => {
    const meta = LOOT_RARITY_META[item.rarity] || LOOT_RARITY_META.common;
    const row = document.createElement('div');
    row.className = `loot-row${secured ? '' : ' lost'}${instant ? '' : ' printing'}`;
    const badge = isSafe ? ' · 安全袋' : secured ? '' : ' · 遗失';
    row.innerHTML = `
      <span class="loot-row-left">
        <i class="row-svg">${getIconSvg(item.id)}</i>
        <i class="rarity-pill" style="background:${meta.color}">${meta.label}</i>
        <b>${item.name}${badge}</b>
      </span>
      <span>${formatMoney(item.value)}</span>
    `;
    return row;
  };

  const finishStamp = () => {
    valEl.textContent = formatMoney(res.value);
    stamp.hidden = false;
    stamp.classList.add('stamped');
    if (res.value > 0) sfx.receiptTick(true);
  };

  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'loot-row';
    empty.innerHTML = `<span>${res.isEndless ? `推进至第 ${res.floorReached} 层，最高纪录 ${res.bestEndlessFloor} 层` : res.success ? '两手空空但平安归来！' : '背包是空的，但带入的高阶武器与补给已损毁。'}</span><span>—</span>`;
    list.append(empty);
    finishStamp();
  } else if (instant) {
    for (const r of rows) list.append(buildRowEl(r));
    finishStamp();
  } else {
    valEl.textContent = formatMoney(0);
    rows.forEach((r, idx) => {
      const tid = window.setTimeout(() => {
        list.append(buildRowEl(r));
        list.scrollTop = list.scrollHeight;
        sfx.receiptTick(false);
      }, idx * 85);
      receiptTimers.push(tid);
    });
    const rollTid = window.setTimeout(() => {
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 520);
        valEl.textContent = formatMoney(Math.round(res.value * (1 - (1 - p) ** 3)));
        if (p < 1) receiptRaf = requestAnimationFrame(tick);
        else finishStamp();
      };
      receiptRaf = requestAnimationFrame(tick);
    }, rows.length * 85 + 60);
    receiptTimers.push(rollTid);
  }

  ui.result.hidden = false;
  $('#again-button').focus();
  updateHomeStats();
}

// ===================== 输入绑定（自定义物理键位 + 摇杆死区 + 触控自动锁敌） =====================
function recomputeMovement() {
  const right = keys.has(activeKeybinds.move_right) || keys.has('ArrowRight');
  const left = keys.has(activeKeybinds.move_left) || keys.has('ArrowLeft');
  const down = keys.has(activeKeybinds.move_down) || keys.has('ArrowDown');
  const up = keys.has(activeKeybinds.move_up) || keys.has('ArrowUp');
  const x = (right ? 1 : 0) - (left ? 1 : 0);
  const y = (down ? 1 : 0) - (up ? 1 : 0);
  game.setMove(x, y);
}

let lastTouchInteractionAt = -10000;
const activeTouchClearCallbacks = [];

function noteTouchInteraction() {
  lastTouchInteractionAt = performance.now();
  const wasTouch = game.isTouchDevice;
  game.markTouchUsed?.();
  if (!wasTouch) syncKeybindLabels();
}

function shouldRunMouseAction() {
  return performance.now() - lastTouchInteractionAt >= 650;
}

function closeFanWheel() {
  fanPointer = null;
  fanSelectedAction = null;
  fanLastHoverIdx = -1;
  ui.rightControls?.classList.remove('fan-open');
  ui.fanWheel?.classList.remove('open');
  ui.mobileItemBtn?.classList.remove('fan-anchor-active', 'touch-pressed');
  ui.fanCancelHint?.classList.remove('active');
  ui.fanNodes.forEach((n) => n.classList.remove('hot'));
}

function clearInputs() {
  keys.clear();
  game.cancelHoldActions();
  joyPointer = null;
  ui.knob.style.transform = 'translate(0, 0)';
  activeTouchClearCallbacks.forEach((fn) => fn());
  closeFanWheel();
}

async function launchRunWith3DGate() {
  if (launchBusy) return;
  launchBusy = true;
  try {
    const snap = game.getProfileSnapshot();
    const charId = snap.selectedChar || 'naiwa';
    const chCfg = getCharacterById(charId);
    if (!isCharacter3DReady(charId)) {
      if (ui.heroGateTitle) ui.heroGateTitle.textContent = `正在召唤真 3D ${chCfg.name} 出阵…`;
      if (ui.heroGateSub) ui.heroGateSub.textContent = '首次加载 3D 骨骼模型，确保 100% 立体不回退';
      if (ui.heroGate) ui.heroGate.hidden = false;
      const timer = new Promise((res) => window.setTimeout(() => res({ ok: false, timedOut: true }), 8000));
      const res = await Promise.race([preloadCharacterGLB(charId), timer]);
      if (ui.heroGate) ui.heroGate.hidden = true;
      if (!res?.ok) {
        showToast('网络较慢，3D 模型仍在后台加急拉取中…');
      }
    }
    clearReceiptAnims();
    clearModals();
    shell.classList.remove('high-alert', 'extract-climax');
    ui.start.hidden = true;
    ui.hud.classList.add('active');
    game.startRun();
  } finally {
    launchBusy = false;
  }
}

function startRun() {
  const prefs = loadControlPrefs();
  if (!prefs.tutorialSeen && !tutorialShownThisSession) {
    tutorialShownThisSession = true;
    openTutorialModal(true);
    return;
  }
  launchRunWith3DGate();
}

// Lobby mode switchers
ui.gmTabs.forEach((tab) => {
  tab.addEventListener('click', () => game.setGameMode(tab.dataset.gm));
});
ui.modePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const id = pill.dataset.mode;
    game.setMode(id);
    ui.modePills.forEach((p) => p.classList.toggle('active', p === pill));
    ui.modeDesc.textContent = RAID_MODES[id].desc;
  });
});

// Game events
game.addEventListener('hud', (e) => updateHud(e.detail));
game.addEventListener('toast', (e) => showToast(e.detail));
game.addEventListener('loot-reveal', (e) => showLootReveal(e.detail));
game.addEventListener('ad-spam', (e) => spawnPopupAd(e.detail));
game.addEventListener('profile-change', () => {
  updateHomeStats();
  const chId = game.getProfileSnapshot().selectedChar || 'naiwa';
  preloadCharacterGLB(chId);
});
game.addEventListener('weapon-swap', (e) => {
  const btn = ui.weaponButtons[e.detail.index];
  if (!btn) return;
  btn.classList.remove('just-swapped');
  void btn.offsetWidth;
  btn.classList.add('just-swapped');
});
game.addEventListener('endless-shop', (e) => {
  clearInputs();
  renderEndlessShop(e.detail);
  ui.endlessShop.hidden = false;
  $('#eshop-next-btn').focus();
});
game.addEventListener('endless-shop-update', (e) => renderEndlessShop(e.detail));
game.addEventListener('result', (e) => showResult(e.detail));
game.addEventListener('hit', () => {
  ui.portrait.classList.add('hurt');
  window.setTimeout(() => ui.portrait.classList.toggle('hurt', game.player.hp / game.player.maxHp < 0.34), 320);
});
game.addEventListener('pause', () => {
  if (!modalStack.includes('bag')) {
    syncPauseToggles();
    pushModal('pause', ui.pause, '#resume-button');
  }
});
game.addEventListener('resume', () => { ui.pause.hidden = true; });

function syncPauseToggles() {
  $('#pause-sound-btn').textContent = `声音：${soundEnabled ? '开' : '关'}`;
  $('#pause-motion-btn').textContent = `震屏/闪光：${game.juice.reducedMotion ? '减弱' : '标准'}`;
}

function setSound(enabled) {
  soundEnabled = enabled;
  game.setSoundEnabled(enabled);
  localStorage.setItem('naiwa-sound', enabled ? 'on' : 'off');
  $('#sound-toggle').textContent = enabled ? '声音 开' : '声音 关';
  $('#sound-toggle').classList.toggle('active', enabled);
  syncPauseToggles();
}

// Stash modal wiring (6 tabs: loadout / roster / gunsmith / armory / safehouse / upgrade)
ui.stashButton.addEventListener('click', () => openStashModal('loadout'));
$('#lobby-hero-btn')?.addEventListener('click', () => {
  activeRosterCharId = game.getProfileSnapshot().selectedChar || 'naiwa';
  activeRosterDemoEmote = 'Idle';
  openStashModal('roster');
});
$('#safehouse-button').addEventListener('click', () => openStashModal('safehouse'));
$('#close-stash').addEventListener('click', () => { stopRoster3DLoop(); popModal(); });
ui.stashScreen.addEventListener('click', (e) => { if (e.target === ui.stashScreen) { stopRoster3DLoop(); popModal(); } });
$('#tab-stash-loadout').addEventListener('click', () => { sfx.uiClick(); renderStashModal('loadout'); });
$('#tab-stash-roster').addEventListener('click', () => { sfx.uiClick(); renderStashModal('roster'); });
$('#tab-stash-gunsmith').addEventListener('click', () => { sfx.uiClick(); renderStashModal('gunsmith'); });
$('#tab-stash-armory').addEventListener('click', () => { sfx.uiClick(); renderStashModal('armory'); });
$('#tab-stash-safehouse').addEventListener('click', () => { sfx.uiClick(); renderStashModal('safehouse'); });
$('#tab-stash-upgrade').addEventListener('click', () => { sfx.uiClick(); renderStashModal('upgrade'); });

// 360° Interactive Roster 3D Turntable Drag Controls
const rosterCanvas3D = $('#roster-3d-canvas');
if (rosterCanvas3D) {
  rosterCanvas3D.addEventListener('pointerdown', (e) => {
    rosterDragging = true;
    rosterDragLastX = e.clientX;
    rosterDragLastY = e.clientY;
    rosterCanvas3D.setPointerCapture?.(e.pointerId);
  });
  rosterCanvas3D.addEventListener('pointermove', (e) => {
    if (!rosterDragging) return;
    const dx = e.clientX - rosterDragLastX;
    const dy = e.clientY - rosterDragLastY;
    rosterDragLastX = e.clientX;
    rosterDragLastY = e.clientY;
    rosterOrbitYaw -= dx * 0.015;
    rosterOrbitPitch = Math.max(-0.20, Math.min(0.48, rosterOrbitPitch + dy * 0.008));
  });
  const endRosterDrag = () => { rosterDragging = false; };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    rosterCanvas3D.addEventListener(ev, endRosterDrag);
  }
}

// Emote & Skeletal Action demo buttons inside Roster Wardrobe
document.querySelectorAll('[data-demo-emote]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const em = btn.getAttribute('data-demo-emote');
    activeRosterDemoEmote = em;
    if (em === 'Laugh') sfx.playMemeVoice(getCharacterById(activeRosterCharId).voiceLaugh || 'belly_laugh', 0.85, 200);
    else if (em === 'Glimpse') sfx.reflectShot();
    else sfx.uiClick();
    if (em === 'Glimpse') rosterOrbitYaw = 0.92;
    else if (em === 'Laugh' || em === 'Think') rosterOrbitYaw = 0.24;
    renderStashModal('roster');
  });
});

function bindInstantTap(el, handler) {
  if (!el) return;
  const clearPressed = () => el.classList.remove('touch-pressed');
  el.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    noteTouchInteraction();
    el.classList.add('touch-pressed');
    handler(e);
  }, { passive: false });
  el.addEventListener('touchend', clearPressed, { passive: true });
  el.addEventListener('touchcancel', clearPressed, { passive: true });
  el.addEventListener('click', (e) => {
    if (!shouldRunMouseAction()) return;
    handler(e);
  });
}

// In-game classic emote action buttons (Z / X / V)
bindInstantTap($('#btn-emote-laugh'), () => game.triggerEmote('laugh'));
bindInstantTap($('#btn-emote-think'), () => game.triggerEmote('think'));
bindInstantTap($('#btn-emote-glimpse'), () => game.triggerEmote('glimpse'));
$('#sell-all-stash-btn').addEventListener('click', () => { game.sellAllStashLoot(); renderStashModal('upgrade'); });
$('#stash-launch-btn').addEventListener('click', () => {
  game.setGameMode('extraction');
  startRun();
});

// Endless shop buttons
$('#eshop-reroll-btn').addEventListener('click', () => game.rerollEndlessShop());
$('#eshop-next-btn').addEventListener('click', () => {
  ui.endlessShop.hidden = true;
  game.startNextEndlessFloor();
});
$('#eshop-cashout-btn').addEventListener('click', () => {
  ui.endlessShop.hidden = true;
  game.cashOutEndless();
});

// Result quick-sell
ui.resultSellAll.addEventListener('click', () => {
  const sold = game.sellAllStashLoot();
  if (sold > 0) {
    ui.resultSellAll.hidden = true;
    $('#save-note').textContent = `已全部变现入账！仓库资金 ${formatMoney(game.getProfileSnapshot().cash)}`;
  }
});

// Core buttons
ui.startButton.addEventListener('click', startRun);
$('#bestiary-button').addEventListener('click', openArchive);
$('#close-bestiary').addEventListener('click', () => popModal());
$('#tab-museum').addEventListener('click', () => { sfx.uiClick(); renderArchive('museum'); });
$('#tab-bestiary').addEventListener('click', () => { sfx.uiClick(); renderArchive('bestiary'); });
ui.archive.addEventListener('click', (e) => { if (e.target === ui.archive) popModal(); });

bindInstantTap(ui.bagCard, () => {
  if (game.gameMode === 'endless') return;
  if (modalStack.includes('bag')) popModal();
  else openBagDrawer();
});
$('#close-bag').addEventListener('click', () => popModal());
ui.bagScreen.addEventListener('click', (e) => { if (e.target === ui.bagScreen) popModal(); });
$('#auto-safe-btn').addEventListener('click', () => {
  game.autoSecureBestLoot();
  renderBagModal(game.getStatus());
  pulseSafePouch();
});

const safeSlotDropEl = $('#safe-pouch-slot');
safeSlotDropEl.addEventListener('dragover', (e) => { e.preventDefault(); safeSlotDropEl.classList.add('drag-over'); });
safeSlotDropEl.addEventListener('dragleave', () => safeSlotDropEl.classList.remove('drag-over'));
safeSlotDropEl.addEventListener('drop', (e) => {
  e.preventDefault();
  safeSlotDropEl.classList.remove('drag-over');
  const uid = e.dataTransfer?.getData('text/plain') || draggingBagUid;
  if (uid && game.lockItemToSafe(uid)) {
    renderBagModal(game.getStatus());
    pulseSafePouch();
  }
});

bindInstantTap(ui.revealQuickSafe, () => {
  if (game.quickLockLatestToSafe()) {
    ui.revealQuickSafe.hidden = true;
    ui.revealDesc.textContent = '已锁入护肚安全袋（阵亡不丢）！';
  }
});

bindInstantTap(ui.reloadChip, () => game.manualReload());
bindInstantTap(ui.mapToggleBtn, () => game.toggleOverview());
bindInstantTap(ui.radarCard, () => game.toggleOverview());
bindInstantTap($('#pause-button'), () => game.pause());
$('#resume-button').addEventListener('click', () => popModal());
$('#pause-sound-btn').addEventListener('click', () => setSound(!soundEnabled));
$('#pause-motion-btn').addEventListener('click', () => { game.setReducedMotion(!game.juice.reducedMotion); syncPauseToggles(); });
$('#pause-tutorial-btn')?.addEventListener('click', () => openTutorialModal(false));
$('#lobby-tutorial-btn')?.addEventListener('click', () => openTutorialModal(false));
$('#close-tutorial')?.addEventListener('click', () => popModal());
ui.tutorialScreen?.addEventListener('click', (e) => { if (e.target === ui.tutorialScreen) popModal(); });
$('#tutorial-go-btn')?.addEventListener('click', () => {
  const skipEl = $('#tutorial-dont-show');
  if (skipEl) {
    const prev = loadControlPrefs();
    saveControlPrefs({ ...prev, tutorialSeen: Boolean(skipEl.checked) });
  }
  const shouldLaunch = pendingLaunchAfterTutorial;
  pendingLaunchAfterTutorial = false;
  popModal();
  if (shouldLaunch) launchRunWith3DGate();
});

$('#pause-settings-btn')?.addEventListener('click', openSettingsModal);
$('#lobby-settings-btn')?.addEventListener('click', openSettingsModal);
$('#close-settings')?.addEventListener('click', () => popModal());
$('#done-settings-btn')?.addEventListener('click', () => popModal());
ui.settingsScreen?.addEventListener('click', (e) => { if (e.target === ui.settingsScreen) popModal(); });
document.querySelectorAll('[data-autolock]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.uiClick();
    game.setAutoLockMode(btn.dataset.autolock);
    renderSettingsModal();
  });
});
document.querySelectorAll('[data-quality]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.uiClick();
    game.setQualityMode(btn.dataset.quality);
    renderSettingsModal();
  });
});
bindInstantTap(ui.phBagBtn, () => {
  if (game.gameMode === 'endless') return;
  if (modalStack.includes('bag')) popModal();
  else openBagDrawer();
});
bindInstantTap(ui.phLockBtn, () => game.toggleAutoLockQuick());
bindInstantTap(ui.landLockBtn, () => game.toggleAutoLockQuick());
bindInstantTap(ui.phMapBtn, () => game.toggleOverview());
bindInstantTap(ui.phPauseBtn, () => game.pause());
bindInstantTap(ui.phRotateChip, () => {
  $('#rotate-hint')?.classList.remove('dismissed');
});
$('#reset-keybinds-btn')?.addEventListener('click', () => {
  sfx.uiClick();
  activeKeybinds = resetKeybinds();
  listeningAction = null;
  syncKeybindLabels();
  renderSettingsModal('已全部恢复为默认键位！', false);
});
bindInstantTap(ui.btnAutoLock, () => game.toggleAutoLockQuick());
bindInstantTap(ui.btnCycleLock, () => game.cycleLockTarget());
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') noteTouchInteraction();
}, { passive: true });
$('#pause-home-button').addEventListener('click', () => {
  clearReceiptAnims();
  clearModals();
  ui.hud.classList.remove('active');
  ui.start.hidden = false;
  game.returnToMenu();
  updateHomeStats();
});

$('#again-button').addEventListener('click', startRun);
$('#home-button').addEventListener('click', () => {
  clearReceiptAnims();
  clearModals();
  ui.hud.classList.remove('active');
  ui.start.hidden = false;
  game.returnToMenu();
  updateHomeStats();
});

$('#sound-toggle').addEventListener('click', () => setSound(!soundEnabled));
setSound(soundEnabled);

// ===================== iOS/微信防长按复制与多指独立触控分发 =====================
document.addEventListener('selectstart', (e) => {
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  e.preventDefault();
});
document.addEventListener('gesturestart', (e) => e.preventDefault());

const gameShellEl = $('#game-shell');
gameShellEl?.addEventListener('contextmenu', (e) => e.preventDefault());
ui.hud?.addEventListener('touchstart', (e) => {
  if (e.target.closest?.('.allow-select')) return;
  e.preventDefault();
  noteTouchInteraction();
}, { passive: false });

window.addEventListener('blur', clearInputs);
window.addEventListener('pagehide', clearInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInputs();
});

const findTouchById = (touchList, id) => {
  if (id === null || !touchList) return null;
  for (let i = 0; i < touchList.length; i++) {
    if (touchList[i].identifier === id) return touchList[i];
  }
  return null;
};

bindInstantTap(ui.ultButton, () => game.triggerUltimate());
bindInstantTap(ui.dashButton, () => game.dash());
bindInstantTap(ui.btnSoda, () => game.useConsumable('soda'));
bindInstantTap(ui.btnMint, () => game.useConsumable('mint'));

ui.weaponButtons.forEach((btn) => {
  bindInstantTap(btn, () => game.setWeapon(Number(btn.dataset.weapon)));
});

function bindHold(btn, onStart, onEnd) {
  if (!btn) return;
  let activeTouchId = null;
  let mouseDown = false;
  const finishHold = () => {
    activeTouchId = null;
    mouseDown = false;
    btn.classList.remove('touch-pressed');
    onEnd();
  };
  activeTouchClearCallbacks.push(() => {
    if (activeTouchId !== null || mouseDown) finishHold();
  });

  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    noteTouchInteraction();
    if (activeTouchId === null && e.changedTouches.length > 0) {
      activeTouchId = e.changedTouches[0].identifier;
      btn.classList.add('touch-pressed');
      onStart();
    }
  }, { passive: false });

  const handleTouchEnd = (e) => {
    const t = findTouchById(e.changedTouches, activeTouchId);
    if (!t) return;
    e.preventDefault();
    finishHold();
  };
  btn.addEventListener('touchend', handleTouchEnd, { passive: false });
  btn.addEventListener('touchcancel', handleTouchEnd, { passive: false });

  btn.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !shouldRunMouseAction()) return;
    e.preventDefault();
    mouseDown = true;
    btn.classList.add('touch-pressed');
    onStart();
  });
  window.addEventListener('mouseup', () => {
    if (mouseDown) finishHold();
  });
  btn.addEventListener('mouseleave', () => {
    if (mouseDown) finishHold();
  });
}
bindHold($('#fire-button'), () => game.setFireHeld(true), () => game.setFireHeld(false));
bindHold(ui.interact, () => game.setInteractHeld(true), () => game.setInteractHeld(false));

// Mobile Gun Button: Short tap cycles unlocked weapon, Long press (>=280ms) triggers manual reload!
if (ui.mobileGunBtn) {
  let gunTouchId = null;
  let gunMouseDown = false;
  let gunHoldTimer = 0;
  let gunLongFired = false;
  const clearGunPress = () => {
    window.clearTimeout(gunHoldTimer);
    gunHoldTimer = 0;
    gunTouchId = null;
    gunMouseDown = false;
    ui.mobileGunBtn.classList.remove('touch-pressed');
  };
  activeTouchClearCallbacks.push(clearGunPress);

  const startGunHold = () => {
    gunLongFired = false;
    ui.mobileGunBtn.classList.add('touch-pressed');
    window.clearTimeout(gunHoldTimer);
    gunHoldTimer = window.setTimeout(() => {
      gunLongFired = true;
      game.manualReload();
      navigator.vibrate?.(12);
    }, 280);
  };

  ui.mobileGunBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    noteTouchInteraction();
    if (gunTouchId === null && e.changedTouches.length > 0) {
      gunTouchId = e.changedTouches[0].identifier;
      startGunHold();
    }
  }, { passive: false });

  const endGunTouch = (e, triggerCycle) => {
    const t = findTouchById(e.changedTouches, gunTouchId);
    if (!t) return;
    e.preventDefault();
    const didLong = gunLongFired;
    clearGunPress();
    if (triggerCycle && !didLong) game.cycleWeapon();
  };
  window.addEventListener('touchend', (e) => endGunTouch(e, true), { passive: false });
  window.addEventListener('touchcancel', (e) => endGunTouch(e, false), { passive: false });

  ui.mobileGunBtn.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !shouldRunMouseAction()) return;
    e.preventDefault();
    gunMouseDown = true;
    startGunHold();
  });
  window.addEventListener('mouseup', () => {
    if (!gunMouseDown) return;
    const didLong = gunLongFired;
    clearGunPress();
    if (!didLong) game.cycleWeapon();
  });
}

// Mobile Item Button: Naruto / ZZZ Style In-Place Fan Sub-Skills (Zero Walk Interruption!)
if (ui.mobileItemBtn && ui.fanWheel) {
  let fanMouseDown = false;
  const evalFanHover = (clientX, clientY) => {
    const anchorRect = ui.mobileItemBtn.getBoundingClientRect();
    const acx = anchorRect.left + anchorRect.width * 0.5;
    const acy = anchorRect.top + anchorRect.height * 0.5;
    const anchorDist = Math.hypot(clientX - acx, clientY - acy);

    if (anchorDist < 26 || anchorDist > 215) {
      fanSelectedAction = null;
      fanLastHoverIdx = -1;
      ui.fanNodes.forEach((n) => n.classList.remove('hot'));
      ui.fanCancelHint?.classList.add('active');
      return;
    }

    let bestNode = null;
    let bestDist = 72;
    let bestIdx = -1;
    ui.fanNodes.forEach((node, idx) => {
      const r = node.getBoundingClientRect();
      const nx = r.left + r.width * 0.5;
      const ny = r.top + r.height * 0.5;
      const d = Math.hypot(clientX - nx, clientY - ny);
      if (d < bestDist) {
        bestDist = d;
        bestNode = node;
        bestIdx = idx;
      }
    });

    ui.fanNodes.forEach((n) => n.classList.toggle('hot', n === bestNode));
    if (bestNode) {
      ui.fanCancelHint?.classList.remove('active');
      fanSelectedAction = bestNode.dataset.fanAction || null;
      if (bestIdx !== fanLastHoverIdx) {
        fanLastHoverIdx = bestIdx;
        navigator.vibrate?.(8);
      }
    } else {
      fanSelectedAction = null;
      fanLastHoverIdx = -1;
      ui.fanCancelHint?.classList.add('active');
    }
  };

  const openFanMenu = () => {
    fanSelectedAction = null;
    fanLastHoverIdx = -1;
    ui.rightControls?.classList.add('fan-open');
    ui.fanWheel.classList.add('open');
    ui.mobileItemBtn.classList.add('fan-anchor-active', 'touch-pressed');
    ui.fanCancelHint?.classList.add('active');
    sfx.uiClick();
  };

  const commitFanMenu = (clientX, clientY) => {
    evalFanHover(clientX, clientY);
    const chosen = fanSelectedAction;
    fanMouseDown = false;
    closeFanWheel();
    if (chosen === 'soda') game.useConsumable('soda');
    else if (chosen === 'mint') game.useConsumable('mint');
    else if (chosen === 'laugh') game.triggerEmote('laugh');
    else if (chosen === 'think') game.triggerEmote('think');
    else if (!fanHintedTap) {
      fanHintedTap = true;
      showToast('按住「道具」向左上扇形滑选即可服用或做动作！');
    }
  };

  ui.mobileItemBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    noteTouchInteraction();
    if (game.state !== 'playing') return;
    if (fanPointer === null && e.changedTouches.length > 0) {
      fanPointer = e.changedTouches[0].identifier;
      openFanMenu();
    }
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    const t = findTouchById(e.changedTouches, fanPointer);
    if (!t) return;
    e.preventDefault();
    evalFanHover(t.clientX, t.clientY);
  }, { passive: false });

  window.addEventListener('touchend', (e) => {
    const t = findTouchById(e.changedTouches, fanPointer);
    if (!t) return;
    e.preventDefault();
    commitFanMenu(t.clientX, t.clientY);
  }, { passive: false });

  window.addEventListener('touchcancel', (e) => {
    if (!findTouchById(e.changedTouches, fanPointer)) return;
    closeFanWheel();
  }, { passive: false });

  ui.mobileItemBtn.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !shouldRunMouseAction() || game.state !== 'playing') return;
    e.preventDefault();
    fanMouseDown = true;
    openFanMenu();
  });
  window.addEventListener('mousemove', (e) => {
    if (fanMouseDown) evalFanHover(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', (e) => {
    if (fanMouseDown) commitFanMenu(e.clientX, e.clientY);
  });
}

const worldEl = $('#world');
worldEl.addEventListener('touchstart', (e) => {
  e.preventDefault();
  noteTouchInteraction();
}, { passive: false });
worldEl.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && game.state === 'playing') {
    const r = worldEl.getBoundingClientRect();
    game.setAimScreen(e.clientX - r.left, e.clientY - r.top);
  }
});
worldEl.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button === 0 && shouldRunMouseAction() && game.state === 'playing') {
    const r = worldEl.getBoundingClientRect();
    game.setAimScreen(e.clientX - r.left, e.clientY - r.top);
    game.setFireHeld(true);
  }
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse' && e.button === 0) game.setFireHeld(false);
});

let joyMouseDown = false;
function updateJoystickFromClient(clientX, clientY) {
  const rect = ui.joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const rad = rect.width * 0.34;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const len = Math.hypot(dx, dy);
  const clamped = Math.min(len, rad);
  if (len > rad) { dx = (dx / len) * rad; dy = (dy / len) * rad; }
  ui.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  const norm = clamped / rad;
  const dead = 0.16;
  if (norm < dead) {
    game.setMove(0, 0);
  } else {
    const scaled = (norm - dead) / (1 - dead);
    const inv = len > 1e-4 ? scaled / len : 0;
    game.setMove(dx * inv, dy * inv);
  }
}
function resetJoystick() {
  joyPointer = null;
  joyMouseDown = false;
  ui.knob.style.transform = 'translate(0, 0)';
  recomputeMovement();
}
activeTouchClearCallbacks.push(() => {
  if (joyPointer !== null || joyMouseDown) resetJoystick();
});

ui.joystick.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  noteTouchInteraction();
  if (joyPointer === null && e.changedTouches.length > 0) {
    const t = e.changedTouches[0];
    joyPointer = t.identifier;
    updateJoystickFromClient(t.clientX, t.clientY);
  }
}, { passive: false });

window.addEventListener('touchmove', (e) => {
  const t = findTouchById(e.changedTouches, joyPointer);
  if (!t) return;
  e.preventDefault();
  updateJoystickFromClient(t.clientX, t.clientY);
}, { passive: false });

const handleJoyTouchEnd = (e) => {
  const t = findTouchById(e.changedTouches, joyPointer);
  if (!t) return;
  e.preventDefault();
  resetJoystick();
};
window.addEventListener('touchend', handleJoyTouchEnd, { passive: false });
window.addEventListener('touchcancel', handleJoyTouchEnd, { passive: false });

ui.joystick.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !shouldRunMouseAction()) return;
  e.preventDefault();
  joyMouseDown = true;
  updateJoystickFromClient(e.clientX, e.clientY);
});
window.addEventListener('mousemove', (e) => {
  if (joyMouseDown) updateJoystickFromClient(e.clientX, e.clientY);
});
window.addEventListener('mouseup', () => {
  if (joyMouseDown) resetJoystick();
});

function resolveInputAction(code) {
  const custom = findActionByCode(activeKeybinds, code);
  if (custom) return custom;
  if (code === 'ArrowUp') return 'move_up';
  if (code === 'ArrowDown') return 'move_down';
  if (code === 'ArrowLeft') return 'move_left';
  if (code === 'ArrowRight') return 'move_right';
  if (code === 'Enter') return 'fire';
  if (code === 'Tab') return 'bag';
  return null;
}

window.addEventListener('keydown', (e) => {
  const code = e.code;

  // Capture mode inside Custom Keybindings modal
  if (listeningAction && !ui.settingsScreen.hidden) {
    e.preventDefault();
    if (code === 'Escape') {
      listeningAction = null;
      renderSettingsModal('已取消按键捕获');
      return;
    }
    const res = rebindAction(activeKeybinds, listeningAction, code);
    if (!res.ok) {
      sfx.uiCardSnap(false);
      renderSettingsModal(res.reason, true);
      return;
    }
    activeKeybinds = res.map;
    const doneDef = KEYBIND_DEFS.find((d) => d.id === listeningAction);
    listeningAction = null;
    sfx.uiCardSnap(true);
    syncKeybindLabels();
    renderSettingsModal(
      res.swappedWith
        ? `已将【${doneDef?.label}】改绑为 ${formatKeyCode(code)}，并与【${res.swappedWith}】自动互换！`
        : `已将【${doneDef?.label}】重绑为 ${formatKeyCode(code)}！`,
      Boolean(res.swappedWith),
    );
    return;
  }

  if (modalStack.length > 0) {
    if (code === 'Escape' || (resolveInputAction(code) === 'bag' && modalStack[modalStack.length - 1] === 'bag')) {
      popModal();
      e.preventDefault();
    }
    return;
  }
  if (game.state === 'shop') return;

  if (code === 'Escape' && game.state === 'playing') {
    game.pause();
    return;
  }

  const action = resolveInputAction(code);
  if (!action) return;

  if (['move_up', 'move_down', 'move_left', 'move_right'].includes(action)) {
    keys.add(code);
    recomputeMovement();
    e.preventDefault();
  } else if (action === 'dash' && !e.repeat) {
    game.dash();
    e.preventDefault();
  } else if (action === 'fire' && !e.repeat) {
    game.setFireHeld(true);
    e.preventDefault();
  } else if (action === 'reload' && !e.repeat) {
    game.manualReload();
    e.preventDefault();
  } else if (action === 'interact' && !e.repeat) {
    game.setInteractHeld(true);
    e.preventDefault();
  } else if (action === 'soda' && !e.repeat) {
    game.useConsumable('soda');
    e.preventDefault();
  } else if (action === 'mint' && !e.repeat) {
    game.useConsumable('mint');
    e.preventDefault();
  } else if (action === 'safe_lock' && !e.repeat && game.state === 'playing') {
    if (game.quickLockLatestToSafe()) {
      ui.revealQuickSafe.hidden = true;
      ui.revealDesc.textContent = '已锁入护肚安全袋（阵亡不丢）！';
    }
    e.preventDefault();
  } else if (action === 'bag' && !e.repeat && game.state === 'playing' && game.gameMode === 'extraction') {
    openBagDrawer();
    e.preventDefault();
  } else if (action === 'map' && !e.repeat && game.state === 'playing') {
    game.toggleOverview();
    e.preventDefault();
  } else if (action === 'auto_lock_toggle' && !e.repeat && game.state === 'playing') {
    game.toggleAutoLockQuick();
    e.preventDefault();
  } else if (action === 'cycle_lock' && !e.repeat && game.state === 'playing') {
    game.cycleLockTarget();
    e.preventDefault();
  } else if (['wp_1', 'wp_2', 'wp_3', 'wp_4'].includes(action) && !e.repeat) {
    game.setWeapon(Number(action.slice(3)) - 1);
    e.preventDefault();
  } else if (action === 'ult' && !e.repeat) {
    game.triggerUltimate();
    e.preventDefault();
  } else if (action === 'wp_cycle' && !e.repeat) {
    game.cycleWeapon();
    e.preventDefault();
  } else if (action === 'emote_laugh' && !e.repeat && game.state === 'playing') {
    game.triggerEmote('laugh');
    e.preventDefault();
  } else if (action === 'emote_think' && !e.repeat && game.state === 'playing') {
    game.triggerEmote('think');
    e.preventDefault();
  } else if (action === 'emote_glimpse' && !e.repeat && game.state === 'playing') {
    game.triggerEmote('glimpse');
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (keys.delete(code)) recomputeMovement();
  const action = resolveInputAction(code);
  if (action === 'fire') game.setFireHeld(false);
  if (action === 'interact') game.setInteractHeld(false);
});

window.addEventListener('blur', clearInputs);
window.addEventListener('contextmenu', (e) => e.preventDefault());
$('#dismiss-rotate-btn')?.addEventListener('click', () => {
  $('#rotate-hint')?.classList.add('dismissed');
});
sfx.bindWeChatUnlock();

syncKeybindLabels();
updateHomeStats();
