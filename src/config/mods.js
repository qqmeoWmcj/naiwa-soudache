/**
 * 《奶蛙异常区》武器三槽战术改装件配置（真搜打撤“改枪工作台”）
 *
 * 槽位体系（每把已解锁武器均可独立选配 3 个槽位，配件一次买断永久入库、阵亡不丢）：
 *  - muzzle（枪口 / 拍面）：强化破盾、射程伤害或击退控场
 *  - mag（弹匣 / 握把）：强化弹容、换弹速度/金区宽度或完美换弹过载增益
 *  - core（核心挂饰 / 芯片）：强化暴击叠爆、击杀回血续航或潜行降噪
 */

export const MOD_SLOTS = [
  { id: 'muzzle', name: '枪口 / 拍面', short: '枪口' },
  { id: 'mag', name: '弹匣 / 握把', short: '弹匣' },
  { id: 'core', name: '核心芯片', short: '核心' },
];

export const WEAPON_MODS = [
  // ================= 槽位 A：枪口 / 拍面 =================
  {
    id: 'mod_wax_breaker',
    slot: 'muzzle',
    name: '破盾涂蜡器',
    price: 380,
    reqArmory: 1,
    tag: '反盾专精',
    color: '#D64538',
    desc: '打 403 防爆盾正面穿透 +40% 伤害，且普攻也有机会撬裂盾牌！',
    effects: {
      shieldBypass: 0.40,
      dmgMult: 0.08,
    },
  },
  {
    id: 'mod_overpressure',
    slot: 'muzzle',
    name: '超压增程嘴',
    price: 460,
    reqArmory: 1,
    tag: '火力射程',
    color: '#E5A218',
    desc: '单发伤害 +15%、射程/拍击范围 +20%，点射远程卡顿鬼更从容。',
    effects: {
      dmgMult: 0.15,
      rangeMult: 0.20,
    },
  },
  {
    id: 'mod_echo_bell',
    slot: 'muzzle',
    name: '震荡回音罩',
    price: 420,
    reqArmory: 1,
    tag: '击退控场',
    color: '#2487B5',
    desc: '命中击退 +45%、附加晕眩 +0.22s，撞墙壁咚与拍入泡脚池神器！',
    effects: {
      knockbackMult: 0.45,
      stunAdd: 0.22,
    },
  },

  // ================= 槽位 B：弹匣 / 握把 =================
  {
    id: 'mod_boba_drum',
    slot: 'mag',
    name: '扩容波波鼓',
    price: 400,
    reqArmory: 1,
    tag: '续航扩容',
    color: '#1F9D6D',
    desc: '远程弹匣容量 +40%（近战拍拍掌攻速 +14%），大幅减少换弹真空。',
    effects: {
      magMult: 0.40,
      meleeCdMult: -0.14,
    },
  },
  {
    id: 'mod_bolt_spring',
    slot: 'mag',
    name: '闪电拉栓弹簧',
    price: 440,
    reqArmory: 1,
    tag: '极速换弹',
    color: '#00A8C8',
    desc: '换弹速度 +26%，且主动换弹金色甜点区加宽 40%，随手过载！',
    effects: {
      reloadSpeedAdd: 0.26,
      sweetSpotBonus: 0.12,
      cdMult: -0.06,
    },
  },
  {
    id: 'mod_overload_cap',
    slot: 'mag',
    name: '过载电容器',
    price: 540,
    reqArmory: 2,
    tag: '爆发过载',
    color: '#7D55D6',
    desc: '完美换弹过载增伤从 +25% 跃升至 +45%，持续延长至 4.6 秒！',
    effects: {
      overloadDmgBonus: 0.20,
      overloadDurAdd: 1.4,
      dmgMult: 0.06,
    },
  },

  // ================= 槽位 C：核心芯片 =================
  {
    id: 'mod_crit_pop',
    slot: 'core',
    name: '爆裂啵啵核',
    price: 520,
    reqArmory: 2,
    tag: '暴击爆发',
    color: '#E03E73',
    desc: '24% 概率触发 1.55× 喜剧暴击（附金星爆裂），4 层破防伤害再 +25%！',
    effects: {
      critChance: 0.24,
      burstDmgMult: 0.25,
    },
  },
  {
    id: 'mod_vamp_sticker',
    slot: 'core',
    name: '狂笑吸血贴纸',
    price: 580,
    reqArmory: 2,
    tag: '续航回复',
    color: '#1BC173',
    desc: '使用该武器每击倒 1 只异常体，立刻回复 6 点生命值，越打越稳！',
    effects: {
      killHeal: 6,
    },
  },
  {
    id: 'mod_stealth_pad',
    slot: 'core',
    name: '摸金静音消音片',
    price: 360,
    reqArmory: 1,
    tag: '低警潜行',
    color: '#5B6478',
    desc: '开火与破箱警戒增速 -35%，射速 +8%，偷摸大金不惊动大闹钟！',
    effects: {
      alertNoiseMult: -0.35,
      cdMult: -0.08,
    },
  },
];

export function getModById(id) {
  return WEAPON_MODS.find((m) => m.id === id) || null;
}

export function getModsBySlot(slotId) {
  return WEAPON_MODS.filter((m) => m.slot === slotId);
}

/**
 * 汇总一把武器上所装 3 个槽位的改装总加成
 * @param {{ muzzle?: string|null, mag?: string|null, core?: string|null }} equippedSlotMap
 * @param {boolean} isMelee
 */
export function computeWeaponModBonuses(equippedSlotMap = {}, isMelee = false) {
  const out = {
    dmgMult: 1.0,
    cdMult: 1.0,
    rangeMult: 1.0,
    knockbackMult: 1.0,
    magMult: 1.0,
    reloadSpeedAdd: 0,
    sweetSpotBonus: 0,
    overloadDmgBonus: 0,
    overloadDurAdd: 0,
    shieldBypass: 0,
    stunAdd: 0,
    critChance: 0,
    burstDmgMult: 1.0,
    killHeal: 0,
    alertNoiseMult: 1.0,
    equippedNames: [],
  };
  if (!equippedSlotMap) return out;
  for (const slot of MOD_SLOTS) {
    const modId = equippedSlotMap[slot.id];
    if (!modId) continue;
    const mod = getModById(modId);
    if (!mod) continue;
    out.equippedNames.push(mod.name);
    const e = mod.effects || {};
    if (e.dmgMult) out.dmgMult += e.dmgMult;
    if (e.cdMult) out.cdMult += e.cdMult;
    if (isMelee && e.meleeCdMult) out.cdMult += e.meleeCdMult;
    if (e.rangeMult) out.rangeMult += e.rangeMult;
    if (e.knockbackMult) out.knockbackMult += e.knockbackMult;
    if (!isMelee && e.magMult) out.magMult += e.magMult;
    if (e.reloadSpeedAdd) out.reloadSpeedAdd += e.reloadSpeedAdd;
    if (e.sweetSpotBonus) out.sweetSpotBonus += e.sweetSpotBonus;
    if (e.overloadDmgBonus) out.overloadDmgBonus += e.overloadDmgBonus;
    if (e.overloadDurAdd) out.overloadDurAdd += e.overloadDurAdd;
    if (e.shieldBypass) out.shieldBypass = Math.min(0.85, out.shieldBypass + e.shieldBypass);
    if (e.stunAdd) out.stunAdd += e.stunAdd;
    if (e.critChance) out.critChance = Math.min(0.65, out.critChance + e.critChance);
    if (e.burstDmgMult) out.burstDmgMult += e.burstDmgMult;
    if (e.killHeal) out.killHeal += e.killHeal;
    if (e.alertNoiseMult) out.alertNoiseMult = Math.max(0.35, out.alertNoiseMult + e.alertNoiseMult);
  }
  out.cdMult = Math.max(0.62, out.cdMult);
  return out;
}
