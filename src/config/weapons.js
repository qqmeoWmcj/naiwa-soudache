/**
 * 《奶蛙异常区》四武器重平衡配置（对标《逃离鸭科夫 / 挺进地牢》硬核 TTK + 弹匣换弹节奏）
 * - 白装起手偏紧张（单怪 TTK ~2.5-3.5s），摸出或采购蓝/紫/传说金枪带来明显质变！
 * - 远程武器配弹匣与完美换弹（换弹进度进入金色甜区点开火瞬间满弹 + 3秒过载增伤 +25%！）
 * - 2 拍拍掌无弹匣，专门作为换弹空窗保命、弹反弹幕与环境暴击核心。
 */

import { computeWeaponModBonuses } from './mods.js';

export const RARITIES = {
  common: { id: 'common', label: '普通', color: '#1F9D6D', bg: '#E3F6EE', dmgMult: 1.0, cdMult: 1.0, durability: Infinity },
  rare: { id: 'rare', label: '精良', color: '#2487B5', bg: '#E2F3FB', dmgMult: 1.35, cdMult: 0.90, durability: Infinity },
  epic: { id: 'epic', label: '稀有', color: '#7D55D6', bg: '#EFE8FC', dmgMult: 1.72, cdMult: 0.84, durability: 42 },
  legendary: { id: 'legendary', label: '传说', color: '#D98E04', bg: '#FFF3CF', dmgMult: 2.22, cdMult: 0.76, durability: 34 },
};

export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

export const BASE_WEAPONS = [
  {
    id: 'bubble_pistol',
    name: '啵啵泡泡枪',
    shortName: '泡泡枪',
    role: '14发弹匣 · 叠4层啵啵范围破防',
    perk: '正面打盾牌会被弹开，紫/金附分裂弹',
    cooldown: 0.19,
    range: 17.0,
    speed: 30.0,
    damage: 7,
    knockback: 0.25,
    radius: 0.30,
    color: '#00B8D9',
    magSize: 14,
    reloadSec: 1.25,
    burstStacks: 4,
    burstBonusDamage: 18,
    burstRadius: 2.9,
    epicSplitCount: 2,
    pierceShield: false,
    shieldBreaker: false,
  },
  {
    id: 'mega_slap',
    name: '巨型拍拍掌',
    shortName: '拍拍掌',
    role: '无弹匣三段拍 · 反弹弹幕 · 3段破盾',
    perk: '换弹期保命神器，拍进泳池/撞墙打暴击',
    cooldown: 0.56,
    range: 6.5,
    arcDeg: 118,
    damage: 16,
    knockback: 3.9,
    stun: 0.42,
    color: '#E5A218',
    magSize: 0, // melee: no magazine
    reloadSec: 0,
    epicStunBonus: 0.35,
    finisherDmgMult: 1.62,
    finisherRangeMult: 1.24,
    pierceShield: false,
    shieldBreaker: true, // 3rd hit shatters riot shields!
  },
  {
    id: 'glitch_beam',
    name: '故障吸管炮',
    shortName: '吸管炮',
    role: '3发穿盾激光 · 终点聚怪+切后排奶妈',
    perk: '无视拒签盾牌，直穿后排打断回血绿线',
    cooldown: 1.05,
    range: 17.0,
    speed: 25.0,
    damage: 19,
    knockback: 1.2,
    pierce: true,
    pierceShield: true,
    shieldBreaker: false,
    stun: 0.45,
    aoeRadius: 3.5,
    aoeDamage: 16,
    aoeStun: 0.65,
    pullStrength: 2.4,
    radius: 0.45,
    color: '#E03E73',
    magSize: 3,
    reloadSec: 1.65,
    slowZoneDuration: 3.2,
  },
  {
    id: 'lychee_mortar',
    name: '荔枝爆竹筒',
    shortName: '爆竹筒',
    role: '2发重炮 · 炸碎护盾 + 三连分裂爆竹',
    perk: '破盾拆家之王，专治盾牌怪与弹窗分身群',
    cooldown: 1.32,
    range: 16.2,
    speed: 19.0,
    damage: 24,
    knockback: 2.4,
    aoeRadius: 3.8,
    clusterCount: 3,
    clusterDamage: 9,
    clusterRadius: 2.2,
    stun: 0.52,
    color: '#D64538',
    magSize: 2,
    reloadSec: 1.85,
    pierceShield: true,
    shieldBreaker: true,
  },
];

export const PARRY_CONFIG = {
  detectRadius: 4.5,
  shockRadius: 5.8,
  normalHpPercent: 0.48,
  eliteHpPercent: 0.16,
  stunDuration: 1.35,
  knockback: 4.5,
  cdRefundRatio: 0.68,
  hitstopSec: 0.078,
  finishHpRatio: 0.36,
};

export const ULTIMATE_CONFIG = {
  name: '嘎嘎千斤坠',
  leapDuration: 0.32,
  radius: 7.2,
  baseDamage: 62,
  eliteMaxHpBonus: 0.15,
  knockback: 5.0,
  stunDuration: 1.45,
  healAmount: 18,
};

export function createWeaponState(baseIndex, tier = 'common', unlocked = true, magMult = 1.0, modSlots = null) {
  const base = BASE_WEAPONS[baseIndex] || BASE_WEAPONS[0];
  const r = RARITIES[tier] || RARITIES.common;
  const isMelee = base.magSize <= 0;
  const mod = computeWeaponModBonuses(modSlots, isMelee);
  const totalMagMult = magMult * mod.magMult;
  const maxAmmo = !isMelee ? Math.max(1, Math.round(base.magSize * totalMagMult)) : Infinity;
  return {
    ...base,
    unlocked: Boolean(unlocked),
    tier: r.id,
    tierLabel: r.label,
    tierColor: r.color,
    tierBg: r.bg,
    effectiveDamage: Math.max(1, Math.round(base.damage * r.dmgMult * mod.dmgMult)),
    effectiveCooldown: Number(Math.max(0.08, base.cooldown * r.cdMult * mod.cdMult).toFixed(3)),
    effectiveRange: Number((base.range * mod.rangeMult).toFixed(2)),
    effectiveKnockback: Number((base.knockback * mod.knockbackMult).toFixed(2)),
    effectiveStun: Number(((base.stun || 0) + mod.stunAdd).toFixed(2)),
    maxAmmo,
    ammo: maxAmmo,
    maxDurability: r.durability,
    durability: r.durability,
    mod,
    modSlots: modSlots ? { ...modSlots } : { muzzle: null, mag: null, core: null },
  };
}

export function isHigherRarity(nextTier, currTier) {
  return RARITY_ORDER.indexOf(nextTier) > RARITY_ORDER.indexOf(currTier);
}

export function getNextRarity(currTier) {
  const idx = RARITY_ORDER.indexOf(currTier);
  return idx >= 0 && idx < RARITY_ORDER.length - 1 ? RARITY_ORDER[idx + 1] : null;
}
