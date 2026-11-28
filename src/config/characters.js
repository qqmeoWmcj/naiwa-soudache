/**
 * 《奶蛙异常区》M1 角色系统：奶蛙宇宙 4 位可选主角 + 皮肤衣柜 + 经典动作表情配置
 *
 * 角色差异化定位：
 *  1. 奶蛙（Naiwa · 均衡弹反大师）：弹反窗口 +28%，主动捧腹大笑额外回狂热，拥有 4 套高精独立手绘姿态 + 3 套独立高精手绘皮肤！
 *  2. 奶鼠（Naishu · 极速摸金贼）：移速 +16%、开箱加速 +22%、背包自带 +2 格（代价 HP 85），专属配件皮肤！
 *  3. 奶蛋（Naidan · 滚筒重装坦）：HP 132，Space 闪身化身无敌滚蛋保龄球撞飞敌人并直接砸碎 403 防爆盾！
 *  4. 奶康（Naikang · 抽象整活法师）：完美换弹过载时长 +45%，主动按 X「疑问思考」让周围 11m 敌人陷入 1.5s「1KB死机」硬直！
 */

export const CHARACTERS = [
  {
    id: 'naiwa',
    name: '奶蛙',
    title: '弹力大肚 · 均衡弹反大师',
    price: 0, // 初始自带
    baseHp: 100,
    speedMult: 1.0,
    lootSpeedMult: 1.0,
    bonusBagSlots: 0,
    parryRadiusMult: 1.28,
    overloadDurMult: 1.0,
    dashBowling: false,
    thinkStunRadius: 0,
    passiveName: '弹力大肚',
    passiveDesc: 'Space 肚皮弹反判定范围 +28%，按 Z 捧腹大笑额外恢复 +6% 狂热！',
    voiceLaugh: 'belly_laugh',
    art: {
      idle: './assets/art/char_naiwa_idle.webp',
      laugh: './assets/art/char_naiwa_laugh.webp',
      think: './assets/art/char_naiwa_think.webp',
      glimpse: './assets/art/char_naiwa_glimpse.webp',
    },
    accentColor: '#FFB608',
    skins: [
      {
        id: 'naiwa_default',
        name: '原味大金蛙',
        price: 0,
        desc: '标准梨形奶油肚，纯绿虹膜零眼白原汁原味！',
        artIdle: './assets/art/char_naiwa_idle.webp',
        badge: '默认',
        overlay: null,
      },
      {
        id: 'naiwa_cyber',
        name: '赛博墨镜摸鱼蛙',
        price: 480,
        desc: '酷黑斜框墨镜 + 摸鱼工牌，上班摸金两不误！',
        artIdle: './assets/art/skin_naiwa_cyber.webp',
        badge: '高精手绘',
        overlay: null,
      },
      {
        id: 'naiwa_bath',
        name: '泡脚毛巾养生蛙',
        price: 520,
        desc: '头顶温泉折毛巾 + 粉鸭搓澡巾，泡脚双池荣誉会员！',
        artIdle: './assets/art/skin_naiwa_bath.webp',
        badge: '高精手绘',
        overlay: null,
      },
      {
        id: 'naiwa_caishen',
        name: '蹦迪财神大金蛙',
        price: 880,
        desc: '红金财神小官帽 + 金元宝挂坠，开箱气场拉满！',
        artIdle: './assets/art/skin_naiwa_caishen.webp',
        badge: '高精手绘',
        overlay: null,
      },
    ],
  },
  {
    id: 'naishu',
    name: '奶鼠',
    title: '仓鼠塞腮 · 极速摸金贼',
    price: 680,
    baseHp: 85,
    speedMult: 1.16,
    lootSpeedMult: 1.22,
    bonusBagSlots: 2,
    parryRadiusMult: 1.0,
    overloadDurMult: 1.0,
    dashBowling: false,
    thinkStunRadius: 0,
    passiveName: '仓鼠塞腮',
    passiveDesc: '移速 +16%、搜箱速度 +22%、搜打撤背包永久额外 +2 格（代价基础血量 85）！',
    voiceLaugh: 'laugh_short',
    art: {
      idle: './assets/art/char_naishu_idle.webp',
    },
    accentColor: '#E59B20',
    skins: [
      {
        id: 'naishu_default',
        name: '原味小奶鼠',
        price: 0,
        desc: '大圆米奇鼠耳配亮绿圆大眼与俏皮细翘黄尾，飙速搜箱一绝！',
        artIdle: './assets/art/char_naishu_idle.webp',
        badge: '默认',
        overlay: null,
      },
      {
        id: 'naishu_delivery',
        name: '极速外卖袋鼠手',
        price: 420,
        desc: '戴上亮黄安全帽与小旗子，飙车十路送金一绝！',
        artIdle: './assets/art/char_naishu_idle.webp',
        badge: '趣味装扮',
        overlay: 'delivery_helmet',
      },
      {
        id: 'naishu_shades',
        name: '夜行墨镜摸金鼠',
        price: 560,
        desc: '戴上炫酷金框墨镜，夜战潜行最靓的仔！',
        artIdle: './assets/art/char_naishu_idle.webp',
        badge: '趣味装扮',
        overlay: 'gold_shades',
      },
    ],
  },
  {
    id: 'naidan',
    name: '奶蛋',
    title: '滚蛋冲锋 · 重装破盾坦',
    price: 780,
    baseHp: 132,
    speedMult: 0.94,
    lootSpeedMult: 1.0,
    bonusBagSlots: 0,
    parryRadiusMult: 1.08,
    overloadDurMult: 1.0,
    dashBowling: true,
    thinkStunRadius: 0,
    passiveName: '滚蛋冲锋',
    passiveDesc: '基础血量 132！Space 闪身化身金壳保龄球，撞飞沿途敌人并直接砸碎 403 防爆盾！',
    voiceLaugh: 'gaga',
    art: {
      idle: './assets/art/char_naidan_idle.webp',
    },
    accentColor: '#E0B428',
    skins: [
      {
        id: 'naidan_default',
        name: '极简原味奶蛋',
        price: 0,
        desc: '圆滚滚光滑淡奶鹅黄大鸡蛋配呆萌小短脚，保龄球冲锋撞飞一切！',
        artIdle: './assets/art/char_naidan_idle.webp',
        badge: '默认',
        overlay: null,
      },
      {
        id: 'naidan_gold',
        name: '黄金溏心蛋',
        price: 520,
        desc: '自带 24K 暖金光环与皇冠，圆润贵气逼人！',
        artIdle: './assets/art/char_naidan_idle.webp',
        badge: '趣味装扮',
        overlay: 'gold_crown',
      },
      {
        id: 'naidan_404',
        name: '404 碎壳狂蛋',
        price: 600,
        desc: '贴着“404 禁止碰瓷”警示封条的硬核战损蛋！',
        artIdle: './assets/art/char_naidan_idle.webp',
        badge: '趣味装扮',
        overlay: 'tape_404',
      },
    ],
  },
  {
    id: 'naikang',
    name: '奶康',
    title: '1KB精神污染 · 抽象法师',
    price: 880,
    baseHp: 96,
    speedMult: 1.02,
    lootSpeedMult: 1.05,
    bonusBagSlots: 0,
    parryRadiusMult: 1.0,
    overloadDurMult: 1.45,
    dashBowling: false,
    thinkStunRadius: 11.5,
    passiveName: '精神污染',
    passiveDesc: '完美换弹过载时长 +45%！按 X 疑问思考可让 11.5m 内敌人集体陷入 1.5s「1KB死机」硬直！',
    voiceLaugh: 'belly_laugh',
    art: {
      idle: './assets/art/char_naikang_idle.webp',
    },
    accentColor: '#1BC173',
    skins: [
      {
        id: 'naikang_default',
        name: '电竞黑框奶康',
        price: 0,
        desc: '黑色微卷碎发刘海 + 复古黑框眼镜 + 蓝白电竞校服，战斗脸直视一切异常！',
        artIdle: './assets/art/char_naikang_idle.webp',
        badge: '默认',
        overlay: null,
      },
      {
        id: 'naikang_soup',
        name: '丝瓜汤养生康',
        price: 460,
        desc: '头顶冒热气翡翠丝瓜光环，主打一个降火不内耗！',
        artIdle: './assets/art/char_naikang_idle.webp',
        badge: '趣味装扮',
        overlay: 'soup_halo',
      },
      {
        id: 'naikang_night',
        name: '通宵黑眼圈康',
        price: 540,
        desc: '戴着蓝光护目镜与咖啡光环，凌晨三点精神最亢奋！',
        artIdle: './assets/art/char_naikang_idle.webp',
        badge: '趣味装扮',
        overlay: 'gold_shades',
      },
    ],
  },
];

// 3 大经典互动动作（支持自动触发 + 局内快捷键 Z / X / V 主动释放！）
export const EMOTE_ACTIONS = [
  {
    id: 'laugh',
    key: 'Z',
    name: '捧腹大笑',
    shortName: '捧腹',
    cooldown: 6.0,
    duration: 1.45,
    color: '#FFB608',
    desc: '双手捂肚狂笑嘲讽周边敌人，立刻回复 +8% 狂热（奶蛙 +14%）！',
  },
  {
    id: 'think',
    key: 'X',
    name: '疑问思考',
    shortName: '思考',
    cooldown: 7.0,
    duration: 1.65,
    color: '#2487B5',
    desc: '1KB 小脑扫描 28m 内高价箱/暗库方位（奶康额外震晕 11.5m 敌怪 1.5s）！',
  },
  {
    id: 'glimpse',
    key: 'V',
    name: '惊鸿一瞥',
    shortName: '一瞥',
    cooldown: 5.5,
    duration: 0.95,
    color: '#E03E73',
    desc: '猛然回眸 135° 眼神杀，吓退贴脸小怪并获得 1.8s 移速 +18%！',
  },
];

export function getCharacterById(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function getSkinForCharacter(charId, skinId) {
  const ch = getCharacterById(charId);
  return ch.skins.find((s) => s.id === skinId) || ch.skins[0];
}

export function getCharacterArtUrl(charId, skinId, emote = 'idle') {
  const ch = getCharacterById(charId);
  const skin = getSkinForCharacter(charId, skinId);
  // If Naiwa is performing a signature emote, use the dedicated hand-drawn emote art!
  if (emote !== 'idle' && ch.art?.[emote]) {
    return ch.art[emote];
  }
  return skin.artIdle || ch.art.idle;
}
