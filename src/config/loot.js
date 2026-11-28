/**
 * 《奶蛙异常区》收藏收集品、补给与挂件配置（19 件手绘独立图标藏品 + 茂名东荟特产）
 */

export const LOOT_RARITY_META = {
  common: { label: '普通', color: '#1F9D6D', bg: '#E6F7F0', border: '#1F9D6D' },
  rare: { label: '精良', color: '#2487B5', bg: '#E5F4FC', border: '#2487B5' },
  epic: { label: '稀有', color: '#7D55D6', bg: '#F1EBFE', border: '#7D55D6' },
  legendary: { label: '传说大金', color: '#D98E04', bg: '#FFF4D2', border: '#D98E04' },
};

export const LOOT_POOL = [
  // 普通（绿 · 4件）
  { id: 'iced_coffee', name: '放凉的冰美式', value: 180, rarity: 'common', tag: '饮品', desc: '冰块全化了，但提神效果还在。' },
  { id: 'soggy_chips', name: '受潮膨化虾条', value: 210, rarity: 'common', tag: '零食', desc: '嚼起来嘎吱作响，异常区居然高价收。' },
  { id: 'old_coupon', name: '过期满减券', value: 160, rarity: 'common', tag: '票据', desc: '满一万减五块，吃土南街硬通货。' },
  { id: 'rubber_duck', name: '掉漆小黄鸭', value: 250, rarity: 'common', tag: '玩具', desc: '捏一下会发出和奶蛙一模一样的叫声。' },

  // 精良（蓝 · 6件，含歪汇城特产）
  { id: 'auto_bill', name: '自动续费发票', value: 380, rarity: 'rare', tag: '票据', desc: '贴在墙上能让异常体短暂陷入财务思考。' },
  { id: 'stuck_save', name: '卡住的存档机', value: 510, rarity: 'rare', tag: '电子', desc: '进度条永远停在 99%，极具复古收藏价值。' },
  { id: 'clicky_switch', name: '青轴神秘按键', value: 450, rarity: 'rare', tag: '外设', desc: '按起来咔哒咔哒，摸箱摸到根本停不下来。' },
  { id: 'neon_horn', name: '荧光迷你喇叭', value: 490, rarity: 'rare', tag: '声学', desc: '广场舞与飙车十路通用的扩音神器。' },
  { id: 'lychee_latte', name: '暴汁荔枝冰美式', value: 560, rarity: 'rare', tag: '歪汇特产', desc: '爆汁荔枝混浓冰咖，歪汇南广场排队王。' },
  { id: 'parking_ticket', name: '飙车十路大罚单', value: 440, rarity: 'rare', tag: '歪汇特产', desc: '贴在绿顶出租车玻璃上的限定款黄色纸条。' },

  // 稀有（紫 · 5件）
  { id: 'no_sclera_selfie', name: '无眼白自拍框', value: 880, rarity: 'epic', tag: '纪念', desc: '精准记录奶蛙标准纯绿虹膜与零眼白神颜。' },
  { id: 'fps_fan', name: '不掉帧散热扇', value: 980, rarity: 'epic', tag: '电子', desc: '装上后连卡顿像素团都不敢靠近三米。' },
  { id: 'rebel_watch', name: '倒着走的手表', value: 920, rarity: 'epic', tag: '奇物', desc: '戴着它总觉得三分钟撤离倒计时变慢了。' },
  { id: 'blind_box', name: '隐藏款蛙盲盒', value: 1120, rarity: 'epic', tag: '潮玩', desc: '绝不雷盲盒铺摇出的沉甸甸隐藏款，绝不雷！' },
  { id: 'imax_ticket', name: '4F 熬夜错版票根', value: 1180, rarity: 'epic', tag: '歪汇特产', desc: '熬夜大影城 00:00 午夜异常场的金边错印票根。' },

  // 传说大金（金 · 4件）
  { id: 'gold_keycap', name: '404 黄金键帽', value: 1780, rarity: 'legendary', tag: '大金', desc: '纯金雕花键帽，敲一下能让所有报错弹窗闭嘴。' },
  { id: 'gold_noodle', name: '金箔泡面桶', value: 2240, rarity: 'legendary', tag: '大金', desc: '泡面界传说藏品，附带三包 24K 黄金调料粉。' },
  { id: 'read_stamp', name: '已读必回金印', value: 2560, rarity: 'legendary', tag: '大金', desc: '异常区镇区之宝，盖章后所有消息秒回。' },
  { id: 'nianli_lion', name: '蹦迪发光金狮头', value: 2880, rarity: 'legendary', tag: '歪汇镇城宝', desc: '歪汇狂欢彩门秘藏微缩金狮头，摇一下响锣鼓！' },
];

export const CONSUMABLES = {
  soda: {
    id: 'soda',
    name: '冰镇快乐水',
    shortName: '快乐水',
    key: 'F',
    heal: 32,
    shieldDuration: 8.0,
    desc: '回32血 + 8秒1次免伤泡盾',
  },
  mint: {
    id: 'mint',
    name: '清凉薄荷糖',
    shortName: '薄荷糖',
    key: 'R',
    alertReduce: 0.25,
    speedDuration: 5.5,
    speedMult: 1.25,
    desc: '降25%警戒 + 5.5秒疾跑',
  },
};

export const CHARMS = [
  { id: 'speed_sticker', name: '黄金加速贴纸', desc: '搜刮、破解与撤离蓄力速度 +45%' },
  { id: 'mosaic_cloak', name: '马赛克隐身衣', desc: '闪身后隐身 2.5 秒，脱离仇恨偷箱神技' },
  { id: 'quiet_headset', name: '降噪大耳机', desc: '开普通箱零噪音，高价箱警报延后至 2/3' },
  { id: 'magnet_pouch', name: '磁力大肚兜', desc: '大范围磁吸掉落物，背满大金不减速' },
];

export function rollLootItem(tier = 'normal', modeId = 'spring') {
  const roll = Math.random();
  let rarity = 'common';
  const nightBonus = modeId === 'nianli' ? 0.12 : 0;

  if (tier === 'nianli_vault') {
    const lion = LOOT_POOL.find((i) => i.id === 'nianli_lion');
    const chosen = roll < 0.65 && lion ? lion : LOOT_POOL.filter((i) => i.rarity === 'legendary')[Math.floor(Math.random() * 4)];
    return { ...chosen, uid: `${chosen.id}_${Date.now()}_${Math.floor(Math.random() * 9999)}` };
  }
  if (tier === 'vault') {
    rarity = roll < 0.78 + nightBonus ? 'legendary' : 'epic';
  } else if (tier === 'duck' || tier === 'shutter') {
    rarity = roll < 0.28 + nightBonus ? 'legendary' : roll < 0.82 ? 'epic' : 'rare';
  } else if (tier === 'high') {
    rarity = roll < 0.26 + nightBonus ? 'legendary' : roll < 0.76 ? 'epic' : 'rare';
  } else {
    rarity = roll < 0.14 + nightBonus * 0.5 ? 'epic' : roll < 0.58 ? 'rare' : 'common';
  }

  const candidates = LOOT_POOL.filter((item) => item.rarity === rarity);
  const picked = candidates[Math.floor(Math.random() * candidates.length)] || LOOT_POOL[0];
  return { ...picked, uid: `${picked.id}_${Date.now()}_${Math.floor(Math.random() * 9999)}` };
}
