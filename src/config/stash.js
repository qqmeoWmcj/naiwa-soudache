/**
 * 《奶蛙异常区》局外仓库/军械库系统 + 无尽闯关模式配置
 *
 * 1. 普通搜打撤模式：使用玩家仓库内的真实战备（初始仅配备普通泡泡枪+普通拍拍掌；
 *    吸管炮/爆竹筒/高阶武器与额外补给需在军械库购买或在战局摸出带回；阵亡遗失未锁入安全袋的战利品与带入消耗品/高阶枪）。
 * 2. 仓库与设施升级：背包扩容 (6->12格)、护肚安全袋扩容 (1->3格)、军械库等级 (解锁蓝/紫/金枪与门禁卡采购)、体能训练 (血量与换弹提速)。
 * 3. 无尽模式：独立肉鸽开局，初始只带普通泡泡枪+普通拍拍掌，逐层清怪赚局内金币，层间商店解锁武器/升级稀有度/买词条强化，最终折算仓库资金！
 */

import { ensureActiveBounties } from './bounties.js';

export const FACILITY_UPGRADES = {
  bag: {
    id: 'bag',
    name: '摸金背包扩容',
    desc: '扩大局内普通背包容量',
    maxLevel: 4,
    values: [6, 8, 10, 12],
    costs: [0, 800, 1800, 3600],
    unit: '格',
  },
  safe: {
    id: 'safe',
    name: '护肚安全袋扩容',
    desc: '增加阵亡绝对保底的黄金安全格',
    maxLevel: 3,
    values: [1, 2, 3],
    costs: [0, 1600, 3800],
    unit: '格',
  },
  armory: {
    id: 'armory',
    name: '歪汇黑市军械库',
    desc: '解锁采购更高级武器、改枪芯片与 404 门禁卡',
    maxLevel: 4,
    values: ['Lv.1 普通', 'Lv.2 精良(蓝)', 'Lv.3 稀有(紫)', 'Lv.4 传说(金)'],
    costs: [0, 900, 2200, 4600],
    unit: '',
  },
  training: {
    id: 'training',
    name: '奶蛙体能特训',
    desc: '永久提升最大血量与换弹速度',
    maxLevel: 4,
    values: ['+0 HP / +0%', '+15 HP / +8%', '+30 HP / +16%', '+50 HP / +24%'],
    hpBonus: [0, 15, 30, 50],
    reloadBonus: [0, 0.08, 0.16, 0.24],
    costs: [0, 700, 1600, 3200],
    unit: '',
  },
};

// 军械商店商品目录（按军械库等级解锁更高稀有度）
export const ARMORY_WEAPONS_SHOP = [
  { id: 'wp_2_common', weaponIdx: 2, tier: 'common', price: 420, reqArmory: 1, name: '故障吸管炮 (普通)', desc: '穿透护盾直切后排奶妈机，永久解锁基础配装' },
  { id: 'wp_3_common', weaponIdx: 3, tier: 'common', price: 560, reqArmory: 1, name: '荔枝爆竹筒 (普通)', desc: '一炮炸飞拒签盾牌怪防暴盾，永久解锁基础配装' },
  { id: 'wp_0_rare', weaponIdx: 0, tier: 'rare', price: 480, reqArmory: 2, name: '啵啵泡泡枪 (精良)', desc: '蓝装强化：伤害 +35%，换弹更顺手' },
  { id: 'wp_1_rare', weaponIdx: 1, tier: 'rare', price: 480, reqArmory: 2, name: '巨型拍拍掌 (精良)', desc: '蓝装强化：拍击更重、反弹威力提升' },
  { id: 'wp_2_rare', weaponIdx: 2, tier: 'rare', price: 620, reqArmory: 2, name: '故障吸管炮 (精良)', desc: '蓝装强化：高伤穿盾聚怪炮' },
  { id: 'wp_3_rare', weaponIdx: 3, tier: 'rare', price: 680, reqArmory: 2, name: '荔枝爆竹筒 (精良)', desc: '蓝装强化：高爆破盾分裂轰炸' },
  { id: 'wp_0_epic', weaponIdx: 0, tier: 'epic', price: 1150, reqArmory: 3, name: '啵啵泡泡枪 (稀有)', desc: '紫装质变：附加双联分裂泡泡弹！' },
  { id: 'wp_1_epic', weaponIdx: 1, tier: 'epic', price: 1100, reqArmory: 3, name: '巨型拍拍掌 (稀有)', desc: '紫装质变：延长重拍晕眩与破盾威力' },
  { id: 'wp_2_epic', weaponIdx: 2, tier: 'epic', price: 1350, reqArmory: 3, name: '故障吸管炮 (稀有)', desc: '紫装质变：强力引力牵引清场' },
  { id: 'wp_3_epic', weaponIdx: 3, tier: 'epic', price: 1450, reqArmory: 3, name: '荔枝爆竹筒 (稀有)', desc: '紫装质变：爆竹集群毁灭性破盾' },
  { id: 'wp_0_legendary', weaponIdx: 0, tier: 'legendary', price: 2400, reqArmory: 4, name: '啵啵泡泡枪 (传说金)', desc: '顶级金枪：超高射速+三连分裂爆裂破防' },
  { id: 'wp_3_legendary', weaponIdx: 3, tier: 'legendary', price: 2800, reqArmory: 4, name: '荔枝爆竹筒 (传说金)', desc: '顶级金枪：歪汇狂欢夜终极重炮' },
];

export const ARMORY_SUPPLIES_SHOP = [
  { id: 'soda', name: '冰镇快乐水', price: 160, reqArmory: 1, desc: '带入战局：回 32 血 + 8 秒 1 次泡盾', maxBring: 4 },
  { id: 'mint', name: '清凉薄荷糖', price: 140, reqArmory: 1, desc: '带入战局：降 25% 警戒 + 疾跑', maxBring: 4 },
  { id: 'vest', name: '护肚防弹背心', price: 420, reqArmory: 2, desc: '本局额外 +35 护盾血量（阵亡损毁）', maxBring: 1 },
  { id: 'keycard', name: '404 仿制门禁卡', price: 880, reqArmory: 3, desc: '入局即带门禁卡，直奔 404 摸鱼金库！', maxBring: 2 },
];

// 无尽模式轮换战区（在 300m 摸鱼·歪汇全城 6 大区域中逐层切换战场与气象！）
export const ENDLESS_SECTORS = [
  {
    name: '吃土南街干饭巷',
    mode: 'spring',
    spawnX: -8,
    spawnZ: 52.5,
    arenaX0: -78,
    arenaX1: 68,
    arenaZ0: 30,
    arenaZ1: 78,
    flavor: '初入吃土南街热身，可进加蛋粉馆引怪跌入大汤锅！',
  },
  {
    name: '飙车十路六车道',
    mode: 'spring',
    spawnX: -2,
    spawnZ: 28,
    arenaX0: -76,
    arenaX1: 68,
    arenaZ0: -6,
    arenaZ1: 42,
    flavor: '善用红绿灯控车，引盾牌怪让出租车撞飞！',
  },
  {
    name: '泡脚双池养生苑',
    mode: 'rain',
    spawnX: -36,
    spawnZ: -12,
    arenaX0: -82,
    arenaX1: -12,
    arenaZ0: -54,
    arenaZ1: 12,
    flavor: '雷阵雨湿身触发 1.5× 感电暴击！把怪拍进泡脚池更刺激！',
  },
  {
    name: '摸鱼歪汇核心广场',
    mode: 'spring',
    spawnX: 16,
    spawnZ: -6,
    arenaX0: -24,
    arenaX1: 70,
    arenaZ0: -40,
    arenaZ1: 12,
    flavor: '可进盲盒铺与便利店卡柱周旋，优先切后排奶妈机！',
  },
  {
    name: '深夜排档夜市码头',
    mode: 'nianli',
    spawnX: 102,
    spawnZ: -12,
    arenaX0: 88,
    arenaX1: 138,
    arenaZ0: -56,
    arenaZ1: 48,
    flavor: '货柜迷宫滨水巷战！把敌人拍进码头海湾触发落水暴击！',
  },
  {
    name: '404 地下车库与地铁口',
    mode: 'rain',
    spawnX: -20,
    spawnZ: -112,
    arenaX0: -122,
    arenaX1: 76,
    arenaZ0: -136,
    arenaZ1: -88,
    flavor: '绕承重水泥柱与运钞货车拉扯！小心落雷圈与盾卫冲锋！',
  },
  {
    name: '狂欢蹦迪 · 决战夜广场',
    mode: 'nianli',
    spawnX: 17,
    spawnZ: -4,
    arenaX0: -26,
    arenaX1: 72,
    arenaZ0: -42,
    arenaZ1: 24,
    flavor: '灯火蹦迪夜高能激战！红线狙击 Boss 降临！',
  },
];

// 无尽层间商店随机肉鸽词条池
export const ENDLESS_PERK_POOL = [
  { id: 'dmg_up', name: '火力压制芯片', price: 180, desc: '本局全武器伤害永久 +20%', icon: 'clicky_switch' },
  { id: 'reload_fast', name: '闪电换弹弹簧', price: 160, desc: '本局换弹速度 +28%，完美换弹更轻松', icon: 'speed_sticker' },
  { id: 'mag_plus', name: '扩容波波弹匣', price: 170, desc: '本局所有枪械弹匣容量 +35%', icon: 'bubble_pistol' },
  { id: 'vamp_kill', name: '狂笑吸血肚兜', price: 210, desc: '每击倒 1 只异常体回复 7 点生命', icon: 'magnet_pouch' },
  { id: 'max_hp', name: '双层奶油护肚', price: 190, desc: '本局最大生命 +30 并立即回复 40 HP', icon: 'safe_pouch' },
  { id: 'parry_god', name: '弹反狂热增幅', price: 185, desc: '肚皮弹反与棒球反弹伤害 +45%、狂热翻倍', icon: 'ultimate_slam' },
  { id: 'speed_shoes', name: '飙车飞毛蹼', price: 150, desc: '本局移速 +15%，闪身冷却 -20%', icon: 'mint' },
  { id: 'gold_greed', name: '摸鱼招财符', price: 165, desc: '本局杀怪与通关金币收益 +35%', icon: 'gold_keycap' },
];

const PROFILE_KEY = 'naiwa-v3-profile';

export function createDefaultProfile() {
  return {
    cash: 600, // 初始启动资金，让玩家一开始就能体验军械库/仓库采购！
    bestValue: 0,
    bestEndlessFloor: 0,
    runCount: 0,
    facilities: {
      bag: 1,
      safe: 1,
      armory: 1,
      training: 1,
    },
    // 永久解锁的武器槽位：初始仅开放 0(泡泡枪) 与 1(拍拍掌)！2(吸管炮) & 3(爆竹筒) 需购买或在战局带出！
    unlockedWeapons: [true, true, false, false],
    // 当前仓库已配装的各武器最高稀有度（带入普通搜打撤阵亡会降回 common 备份）
    equippedWeaponTiers: ['common', 'common', 'common', 'common'],
    // 仓库囤积的带入补给数量
    stashSupplies: {
      soda: 1,
      mint: 1,
      vest: 0,
      keycard: 0,
    },
    // 勾选带入本局搜打撤的补给数量
    bringSupplies: {
      soda: 1,
      mint: 1,
      vest: 0,
      keycard: 0,
    },
    // 仓库暂存的未变现收藏品
    stashLoot: [],
    foundBestiary: [],
    collectedMuseum: [],
    // 武器三槽改装件库（永久买断、阵亡不丢）& 各武器槽位配装
    ownedMods: [],
    weaponMods: [
      { muzzle: null, mag: null, core: null },
      { muzzle: null, mag: null, core: null },
      { muzzle: null, mag: null, core: null },
      { muzzle: null, mag: null, core: null },
    ],
    // 歪汇悬赏委托状态
    activeBounties: [],
    claimedBounties: [],
    bountyProgress: {},
    // 奶蛙宇宙多角色与多皮肤衣柜
    selectedChar: 'naiwa',
    unlockedChars: ['naiwa'],
    selectedSkins: {
      naiwa: 'naiwa_default',
      naishu: 'naishu_default',
      naidan: 'naidan_default',
      naikang: 'naikang_default',
    },
    unlockedSkins: ['naiwa_default', 'naishu_default', 'naidan_default', 'naikang_default'],
  };
}

export function loadProfile() {
  const def = createDefaultProfile();
  let merged = def;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const rawMods = Array.isArray(parsed.weaponMods) && parsed.weaponMods.length === 4
        ? parsed.weaponMods.map((s) => ({ muzzle: s?.muzzle || null, mag: s?.mag || null, core: s?.core || null }))
        : def.weaponMods;
      merged = {
        ...def,
        ...parsed,
        facilities: { ...def.facilities, ...(parsed.facilities || {}) },
        unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length === 4
          ? parsed.unlockedWeapons
          : def.unlockedWeapons,
        equippedWeaponTiers: Array.isArray(parsed.equippedWeaponTiers) && parsed.equippedWeaponTiers.length === 4
          ? parsed.equippedWeaponTiers
          : def.equippedWeaponTiers,
        stashSupplies: { ...def.stashSupplies, ...(parsed.stashSupplies || {}) },
        bringSupplies: { ...def.bringSupplies, ...(parsed.bringSupplies || {}) },
        stashLoot: Array.isArray(parsed.stashLoot) ? parsed.stashLoot : [],
        foundBestiary: Array.isArray(parsed.foundBestiary) ? parsed.foundBestiary : [],
        collectedMuseum: Array.isArray(parsed.collectedMuseum) ? parsed.collectedMuseum : [],
        ownedMods: Array.isArray(parsed.ownedMods) ? parsed.ownedMods : [],
        weaponMods: rawMods,
        activeBounties: Array.isArray(parsed.activeBounties) ? parsed.activeBounties : [],
        claimedBounties: Array.isArray(parsed.claimedBounties) ? parsed.claimedBounties : [],
        bountyProgress: parsed.bountyProgress && typeof parsed.bountyProgress === 'object' ? { ...parsed.bountyProgress } : {},
        selectedChar: typeof parsed.selectedChar === 'string' ? parsed.selectedChar : def.selectedChar,
        unlockedChars: Array.isArray(parsed.unlockedChars) && parsed.unlockedChars.length
          ? [...new Set(['naiwa', ...parsed.unlockedChars])]
          : def.unlockedChars,
        selectedSkins: { ...def.selectedSkins, ...(parsed.selectedSkins || {}) },
        unlockedSkins: Array.isArray(parsed.unlockedSkins)
          ? [...new Set([...def.unlockedSkins, ...parsed.unlockedSkins])]
          : def.unlockedSkins,
      };
    }
  } catch {
    merged = def;
  }
  ensureActiveBounties(merged);
  return merged;
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch { /* ignore */ }
}

export function getFacilityStat(profile, key) {
  const cfg = FACILITY_UPGRADES[key];
  const lv = Math.max(1, Math.min(cfg.maxLevel, profile.facilities[key] || 1));
  return {
    level: lv,
    maxLevel: cfg.maxLevel,
    value: cfg.values[lv - 1],
    nextCost: lv < cfg.maxLevel ? cfg.costs[lv] : null,
    hpBonus: cfg.hpBonus ? cfg.hpBonus[lv - 1] : 0,
    reloadBonus: cfg.reloadBonus ? cfg.reloadBonus[lv - 1] : 0,
  };
}
