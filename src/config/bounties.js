/**
 * 《奶蛙异常区》歪汇悬赏委托板 + 奶蛙安全屋传说大金展柜配置
 *
 * 1. 悬赏系统：同时保持 3 条活跃委托；领奖后自动从任务池补发下一条未完成委托，全部做完后进入无限循环高赏委托！
 * 2. 安全屋展柜：4 座红绒金框展台对应 4 件传说大金；每陈列 1 件提供 +3% 全局结算赏金加成（最高 +12%），点击互动炫耀！
 */

export const BOUNTY_POOL = [
  {
    id: 'b_perfect_reload',
    title: '完美压枪手',
    desc: '在金色甜点区触发 3 次【完美过载换弹】',
    event: 'perfect_reload',
    target: 3,
    rewardCash: 420,
    rewardSupply: { id: 'soda', count: 1 },
    icon: 'bubble_pistol',
  },
  {
    id: 'b_shield_break',
    title: '403 拒签终结者',
    desc: '用爆竹筒、三段拍掌或车流撞碎 2 次防爆盾',
    event: 'shield_break',
    target: 2,
    rewardCash: 560,
    rewardSupply: { id: 'mint', count: 1 },
    icon: 'shield',
  },
  {
    id: 'b_healer_kill',
    title: '后排外科手术',
    desc: '击倒 2 台后排泼汤套绿盾的【丝瓜汤阿姨机】',
    event: 'kill_healer',
    target: 2,
    rewardCash: 540,
    rewardSupply: null,
    icon: 'healer',
  },
  {
    id: 'b_taxi_hit',
    title: '交通执法蛙',
    desc: '利用飙车十路车流（或切绿灯狂飙）撞飞 2 只异常体',
    event: 'taxi_hit',
    target: 2,
    rewardCash: 480,
    rewardSupply: { id: 'soda', count: 1 },
    icon: 'parking_ticket',
  },
  {
    id: 'b_pool_splash',
    title: '泡脚池落水派对',
    desc: '把 2 只异常体拍进泡脚双池或喷泉触发湿身暴击',
    event: 'pool_splash',
    target: 2,
    rewardCash: 520,
    rewardSupply: { id: 'mint', count: 1 },
    icon: 'rubber_duck',
  },
  {
    id: 'b_parry_master',
    title: '肚皮弹反艺术家',
    desc: '用 Space 肚皮弹反成功弹晕 3 次异常体或红线狙击',
    event: 'parry',
    target: 3,
    rewardCash: 580,
    rewardSupply: { id: 'soda', count: 1 },
    icon: 'ultimate_slam',
  },
  {
    id: 'b_endless_f3',
    title: '无尽深渊试炼者',
    desc: '在【无尽闯关模式】至少突破至第 3 层',
    event: 'endless_floor',
    target: 3,
    mode: 'max',
    rewardCash: 680,
    rewardSupply: { id: 'vest', count: 1 },
    icon: 'enforcer',
  },
  {
    id: 'b_epic_loot',
    title: '歪汇摸金校尉',
    desc: '在搜打撤中成功带出（或安全袋保底）2 件稀有/大金藏品',
    event: 'extract_high_loot',
    target: 2,
    rewardCash: 780,
    rewardSupply: null,
    icon: 'gold_keycap',
  },
  {
    id: 'b_ult_crush',
    title: '千斤坠镇场王',
    desc: '使用 Q【嘎嘎千斤坠】累计砸晕 5 只异常体',
    event: 'ult_hit',
    target: 5,
    rewardCash: 460,
    rewardSupply: { id: 'soda', count: 1 },
    icon: 'mega_slap',
  },
  {
    id: 'b_boss_slayer',
    title: '画饼与缝合克星',
    desc: '在搜打撤或无尽模式中击倒 1 次【996 画饼大闹钟 / 开源缝合怪王】',
    event: 'kill_boss',
    target: 1,
    rewardCash: 960,
    rewardSupply: { id: 'keycard', count: 1 },
    icon: 'nianli_lion',
  },
];

// 奶蛙安全屋 · 4 座传说大金实体展台
export const SAFEHOUSE_PEDESTALS = [
  {
    id: 'gold_keycap',
    name: '404 黄金键帽',
    pedestalTitle: '壹号红绒台 · 键盘之魂',
    clue: '404 摸鱼金库 / 高价信号箱概率产出',
    quips: [
      '奶蛙一屁股坐上去：咔哒！全歪汇城的报错瞬间静音！',
      '“按一下这个键，今天不用加班啦，嘎嘎嘎！”',
    ],
    sound: 'laugh_short',
  },
  {
    id: 'gold_noodle',
    name: '金箔泡面桶',
    pedestalTitle: '贰号红绒台 · 深夜奢华',
    clue: '泡脚北池高价箱 / 歪汇广场高价箱概率产出',
    quips: [
      '奶蛙掀开金箔盖闻了一口：“24K 黄金红烧牛肉味，尊贵！”',
      '“泡三分钟太久了，我直接干啃金面饼！”',
    ],
    sound: 'belly_laugh',
  },
  {
    id: 'read_stamp',
    name: '已读必回金印',
    pedestalTitle: '叁号红绒台 · 职场圣物',
    clue: '骑楼卷帘暗库 / 404 摸鱼金库高概率产出',
    quips: [
      '奶蛙猛砸印章：咚！所有消息已读秒回（除了老板的）！',
      '“盖在脑门上，谁敢拒收我的摸鱼报告？”',
    ],
    sound: 'gaga',
  },
  {
    id: 'nianli_lion',
    name: '蹦迪发光金狮头',
    pedestalTitle: '肆号镇馆台 · 歪汇镇城宝',
    clue: '【狂欢蹦迪·夜战】彩门大金箱极高概率产出！',
    quips: [
      '奶蛙把金狮头顶在脑袋上原地蹦迪：咚咚锵！嘎嘎滴辣虾！',
      '“摸鱼歪汇城头号镇馆之宝，全模式赏金再加码！”',
    ],
    sound: 'gaga',
  },
];

export const SAFEHOUSE_BONUS_PER_TROPHY = 0.03; // 每陈列 1 件传说大金，全模式结算赏金 +3%（最高 +12%）

export function getBountyById(id) {
  return BOUNTY_POOL.find((b) => b.id === id) || null;
}

export function ensureActiveBounties(profile) {
  if (!Array.isArray(profile.activeBounties)) profile.activeBounties = [];
  if (!Array.isArray(profile.claimedBounties)) profile.claimedBounties = [];
  if (!profile.bountyProgress || typeof profile.bountyProgress !== 'object') profile.bountyProgress = {};

  // Clean invalid IDs
  profile.activeBounties = profile.activeBounties.filter((id) => Boolean(getBountyById(id)));

  // Fill up to 3 active slots from unclaimed pool (if all claimed, recycle pool!)
  while (profile.activeBounties.length < 3) {
    let candidates = BOUNTY_POOL.filter(
      (b) => !profile.activeBounties.includes(b.id) && !profile.claimedBounties.includes(b.id),
    );
    if (!candidates.length) {
      // All 10 completed once -> reset claimed history for endless repeatable bounties!
      profile.claimedBounties = [];
      candidates = BOUNTY_POOL.filter((b) => !profile.activeBounties.includes(b.id));
    }
    if (!candidates.length) break;
    const next = candidates[0];
    profile.activeBounties.push(next.id);
    if (typeof profile.bountyProgress[next.id] !== 'number') {
      profile.bountyProgress[next.id] = 0;
    }
  }
}

export function getSafehouseBonusMult(collectedMuseumList = []) {
  const set = new Set(collectedMuseumList);
  let count = 0;
  for (const ped of SAFEHOUSE_PEDESTALS) {
    if (set.has(ped.id)) count += 1;
  }
  return {
    trophyCount: count,
    totalPedestals: SAFEHOUSE_PEDESTALS.length,
    bonusPct: Math.round(count * SAFEHOUSE_BONUS_PER_TROPHY * 100),
    mult: 1 + count * SAFEHOUSE_BONUS_PER_TROPHY,
  };
}
