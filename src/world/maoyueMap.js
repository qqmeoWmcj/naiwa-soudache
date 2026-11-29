/**
 * 《奶蛙异常区》300m x 300m 摸鱼·歪汇城六大分区抽象搞笑街区布局数据（商用独立原创版）
 *
 * 六大搜打撤分区：
 *  1. Zone 1 吃土南街干饭巷 (x: -146..88, z: 30..146) — 安全出生、普通箱、可入室内【加蛋不加价粉馆】、小关卡【骑楼密码卷帘暗库】
 *  2. Zone 2 飙车十路六车道 (x: -146..88, z: 6..30) — 300m贯通车流、3条斑马线、小关卡【红绿灯控车】、早撤点【末班摸鱼公交站】
 *  3. Zone 3 泡脚双池养生苑 (x: -146..-26, z: -86..6) — 双池落水暴击 + 水下防水箱、河滨林荫、小关卡【浮标小黄鸭&故障贩卖机】、撤离【泡脚密道】
 *  4. Zone 4 摸鱼·歪汇核心广场 (x: -26..88, z: -86..6) — 可入室内【主中庭1F / 绝不雷盲盒铺 / 404便利店】、404金库、撤离【东角时空门】
 *  5. Zone 5 深夜排档夜市码头 (x: 88..146, z: -86..106) — 集装箱迷宫、夜市大排档、码头浅水区、撤离点【码头走私快艇】
 *  6. Zone 6 404 地下车库与地铁口 (x: -146..146, z: -146..-86) — 承重水泥柱巷战、运钞/盲盒货车掩体、撤离点【末班404地铁口】
 */

export const WORLD_HALF = 146;

const mapRuntimeState = {
  shutterOpened: false,
};

export function setMapRuntimeState(partial = {}) {
  if (typeof partial.shutterOpened === 'boolean') {
    mapRuntimeState.shutterOpened = partial.shutterOpened;
  }
}

export function isBuildingOpenEnterable(b) {
  return Boolean(b?.enterable && (!b.lockedUntilShutter || mapRuntimeState.shutterOpened));
}

export const RAID_MODES = {
  spring: {
    id: 'spring',
    name: '春 · 翘班晴朗',
    shortName: '春·翘班晴',
    mult: 1.0,
    tag: '×1.0 标准撤离',
    desc: '开局晴朗飘落木棉花瓣，65s起风、115s可能转为阵雨；入场携带仓库配置武备。',
    alertGainMult: 1.0,
    dashDistMult: 1.0,
    extraEnemies: 0,
    nianliBonusVault: false,
    paperBg: '#F3ECDC',
    tint: null,
  },
  rain: {
    id: 'rain',
    name: '夏 · 淋成落汤蛙',
    shortName: '夏·落汤雨',
    mult: 1.15,
    tag: '×1.15 雷雨感电',
    desc: '暴雨声掩护搜刮（警戒 -35%、闪身 +20%），35s 后雷暴降临：引盾牌怪踩水进落雷圈可 ×1.5 感电破盾！',
    alertGainMult: 0.65,
    dashDistMult: 1.2,
    extraEnemies: 2,
    nianliBonusVault: false,
    paperBg: '#E6E9E5',
    tint: 'rgba(42, 68, 92, 0.14)',
  },
  nianli: {
    id: 'nianli',
    name: '狂欢蹦迪 · 灯火夜',
    shortName: '蹦迪·夜战',
    mult: 1.4,
    tag: '×1.40 高危夜战',
    desc: '全城灯火与手电照明夜战，夜市码头与核心区巡逻加强，南广场彩门刷新【蹦迪限定大金箱】！',
    alertGainMult: 1.15,
    dashDistMult: 1.05,
    extraEnemies: 4,
    nianliBonusVault: true,
    paperBg: '#1E2740',
    tint: 'rgba(18, 28, 56, 0.44)',
  },
};

export const ZONES = [
  { id: 'south_street', name: 'Zone 1 · 吃土南街干饭巷', short: '吃土南街', risk: '低危外圈', color: '#1F9D6D', x0: -146, x1: 88, z0: 30, z1: 146 },
  { id: 'boulevard', name: 'Zone 2 · 飙车十路六车道', short: '飙车十路', risk: '车流博弈', color: '#D98218', x0: -146, x1: 88, z0: 6, z1: 30 },
  { id: 'west_pools', name: 'Zone 3 · 泡脚双池养生苑', short: '泡脚双池', risk: '中危涉水', color: '#2487B5', x0: -146, x1: -26, z0: -86, z1: 6 },
  { id: 'maoyue_plaza', name: 'Zone 4 · 摸鱼歪汇核心广场', short: '摸鱼歪汇城', risk: '高危核心', color: '#D64538', x0: -26, x1: 88, z0: -86, z1: 6 },
  { id: 'pier_market', name: 'Zone 5 · 深夜排档夜市码头', short: '夜市码头', risk: '滨水货柜', color: '#E58E26', x0: 88, x1: 146, z0: -86, z1: 106 },
  { id: 'metro_garage', name: 'Zone 6 · 404 地下车库与地铁口', short: '404车库', risk: '掩体巷战', color: '#6C5CE7', x0: -146, x1: 146, z0: -146, z1: -86 },
];

export function getZoneAt(x, z) {
  if (z < -86) return ZONES[5];
  if (x >= 88 && z <= 106) return ZONES[4];
  if (z >= 30) return ZONES[0];
  if (z >= 6) return ZONES[1];
  if (x < -26) return ZONES[2];
  return ZONES[3];
}

// 道路、广场、草坪、水池几何（供分块烘焙与玩法碰撞共用）
export const ROADS = [
  // 飙车十路六车道主干道（西接外环，东抵夜市码头路口）
  { x0: -146, x1: 120, z0: 9, z1: 27, type: 'boulevard' },
  // 西苑纵巷（连接南外街、泡脚双池与 Zone 6 车库西坡道）
  { x0: -32, x1: -24, z0: -92, z1: 132, type: 'avenue' },
  // 东荟东侧消防通廊（北通 Zone 6 车库东坡道）
  { x0: 63, x1: 71, z0: -92, z1: 102, type: 'avenue' },
  // 南街骑楼内街
  { x0: -136, x1: 120, z0: 49, z1: 56, type: 'lane' },
  // 吃土南外环夜市街
  { x0: -136, x1: 134, z0: 92, z1: 100, type: 'lane' },
  // 西滨河林荫大道
  { x0: -102, x1: -92, z0: -88, z1: 100, type: 'avenue' },
  // 东侧码头与核心区衔接路
  { x0: 88, x1: 96, z0: -88, z1: 98, type: 'avenue' },
];

export const CROSSWALKS = [
  { x0: -116, x1: -109, z0: 9.8, z1: 26.2, name: '西河滨斑马线' },
  { x0: -50, x1: -43, z0: 9.8, z1: 26.2, name: '泡脚苑斑马线' },
  { x0: -6, x1: 2, z0: 9.8, z1: 26.2, name: '歪汇主广场斑马线' },
  { x0: 42, x1: 49, z0: 9.8, z1: 26.2, name: '末班公交斑马线' },
  { x0: 98, x1: 105, z0: 9.8, z1: 26.2, name: '夜市码头斑马线' },
];

export const PLAZAS = [
  // 摸鱼·歪汇南广场
  { x0: -24, x1: 62, z0: -32, z1: 7.5, style: 'mall_plaza', label: '摸鱼·歪汇南广场' },
  // 泡脚双池木栈道花园
  { x0: -82, x1: -33, z0: -48, z1: 4, style: 'wood_deck', label: '泡脚双池养生苑' },
  // 吃土花苑南侧小广场
  { x0: -20, x1: 24, z0: 57, z1: 86, style: 'courtyard', label: '吃土花苑中庭' },
  // 吃土南外环夜市小广场
  { x0: -50, x1: 10, z0: 104, z1: 134, style: 'courtyard', label: '吃土南外环小广场' },
  // Zone 5 深夜排档夜市码头木栈道平台
  { x0: 96, x1: 126, z0: -68, z1: 58, style: 'wood_deck', label: '夜市码头木栈道' },
  // Zone 5 快艇伸出式干木栈桥（让玩家可干脚登上快艇，桥两侧可下水！）
  { x0: 122, x1: 140, z0: -19, z1: -5, style: 'wood_deck', label: '快艇登船栈桥' },
  // Zone 6 404 地下车库与地铁前坪
  { x0: -138, x1: 118, z0: -140, z1: -88, style: 'garage', label: '404 地下车库' },
];

export const LAWNS = [
  { x0: -82, x1: -34, z0: -78, z1: -50 },
  { x0: -82, x1: -66, z0: 58, z1: 84 },
  { x0: 40, x1: 61, z0: 58, z1: 84 },
  { x0: -22, x1: -10, z0: -28, z1: -14 },
  { x0: 44, x1: 60, z0: -28, z1: -14 },
  // 西侧河滨公园绿地与南外环绿地
  { x0: -140, x1: -105, z0: 32, z1: 84 },
  { x0: -138, x1: -105, z0: -82, z1: -60 },
  { x0: -138, x1: -88, z0: 104, z1: 138 },
  { x0: 50, x1: 134, z0: 104, z1: 138 },
];

// 水体：2座泡脚泳池 + 1座镜面喷泉 + Zone 5 夜市码头双海湾（涉水减慢移速并触发 4s 湿身感电倍率！）
export const WATER_POOLS = [
  { id: 'pool_south', name: '泡脚南泳池', x0: -74, x1: -44, z0: -17, z1: -3, kind: 'pool' },
  { id: 'pool_north', name: '泡脚北泳池', x0: -72, x1: -44, z0: -42, z1: -26, kind: 'pool' },
  { id: 'plaza_fountain', name: '歪汇镜面喷泉', x0: 8, x1: 26, z0: -20, z1: -10, kind: 'fountain' },
  { id: 'pier_water_n', name: '夜市北码头海湾', x0: 126, x1: 145, z0: -72, z1: -20, kind: 'pier' },
  { id: 'pier_water_s', name: '夜市南码头海湾', x0: 126, x1: 145, z0: -4, z1: 60, kind: 'pier' },
];

// 38 栋等距手绘建筑（含 5 处可掀顶进入的室内空间，画家排序零穿帮且所有通道宽敞！）
export const BUILDINGS = [
  // ========= Zone 4: 摸鱼·歪汇城主体综合体 =========
  {
    id: 'maoyue_west', name: '歪汇城·西翼', x0: -22, x1: 2, z0: -72, z1: -40, h: 16.5,
    style: 'mall_wing', wall: '#F2E5CE', side: '#DDD0B6', roof: '#C4B39A', glass: '#7EB7C9',
    sign: '全糖去冰茶研所', awning: ['#2B8A6E', '#FBF7EC'], roofGarden: true, hvac: true,
  },
  {
    id: 'maoyue_atrium', name: '摸鱼·歪汇主中庭', x0: 2, x1: 32, z0: -74, z1: -42, h: 19.5,
    style: 'mall_atrium', wall: '#F7EEDB', side: '#DFD2B8', roof: '#B84B39', glass: '#74B9CF',
    sign: '摸鱼 · 歪汇城', awning: ['#B84B39', '#F6D365'], cinemaCrown: true, copperCanopy: true,
    enterable: true,
    door: { x0: 14.0, x1: 20.0, z: -42 },
    interior: {
      floorStyle: 'marble_hall',
      label: '歪汇城 1F 中庭',
      obstacles: [
        { x0: 13.5, x1: 20.5, z0: -51.5, z1: -49.2, kind: 'counter', label: '导览接待台' },
        { x0: 6.5, x1: 10.5, z0: -62.5, z1: -55.5, kind: 'case', label: '金箔展台' },
        { x0: 23.5, x1: 27.5, z0: -62.5, z1: -55.5, kind: 'case', label: '周边岛台' },
      ],
      props: [],
    },
  },
  {
    id: 'maoyue_east', name: '歪汇城·东翼', x0: 32, x1: 58, z0: -72, z1: -40, h: 16.0,
    style: 'mall_wing', wall: '#F2E5CE', side: '#DDD0B6', roof: '#C4B39A', glass: '#7EB7C9',
    sign: '4F 熬夜大影城', awning: ['#D64538', '#FBF7EC'], roofGarden: true,
  },
  // 西侧续命咖啡亭 & 东侧可进入端盒盲盒铺
  {
    id: 'cafe_pavilion', name: '早八续命亭', x0: -20, x1: -10, z0: -12, z1: -3, h: 4.8,
    style: 'pavilion', wall: '#F8F2E4', side: '#E2D6BE', roof: '#3B6E5C', glass: '#85C4D4',
    sign: '早八冰美式', awning: ['#28634F', '#FBF7EC'],
  },
  {
    id: 'east_kiosk', name: '端盒绝不雷盲盒铺', x0: 44, x1: 60, z0: -16, z1: -2, h: 5.4,
    style: 'pavilion', wall: '#FBF0D9', side: '#E5D3B3', roof: '#C95A3F', glass: '#85C4D4',
    sign: '绝不雷盲盒铺', awning: ['#D96B27', '#FBF7EC'],
    enterable: true,
    door: { x0: 49.5, x1: 54.5, z: -2 },
    interior: {
      floorStyle: 'wood_shop',
      label: '绝不雷盲盒铺',
      obstacles: [
        { x0: 45.6, x1: 47.6, z0: -12.5, z1: -5.5, kind: 'case', label: '盲盒左展柜' },
        { x0: 56.4, x1: 58.4, z0: -12.5, z1: -5.5, kind: 'case', label: '盲盒右展柜' },
      ],
      props: [
        { id: 'gacha_machine', kind: 'gacha_machine', name: '巨型盲盒扭蛋机', x: 52.0, z: -11.2, radius: 2.8, maxUses: 2 },
      ],
    },
  },
  // 东侧公寓北楼 & 可进入 404 通宵便利店
  {
    id: 'east_tower_n', name: '欠费公寓北楼', x0: 73, x1: 86, z0: -68, z1: -36, h: 15.0,
    style: 'tower', wall: '#EDE0C8', side: '#D6C6AA', roof: '#9E8C76', glass: '#7EB7C9', hvac: true,
  },
  {
    id: 'east_tower_s', name: '404 通宵便利店', x0: 72, x1: 86, z0: -26, z1: -2, h: 8.5,
    style: 'arcade', wall: '#F2E3C6', side: '#DBC9A8', roof: '#BA563E', glass: '#84B7C7',
    sign: '404便利店', awning: ['#2F6CA3', '#FBF7EC'],
    enterable: true,
    door: { x0: 76.5, x1: 81.5, z: -2 },
    interior: {
      floorStyle: 'conv_tile',
      label: '404 通宵便利店',
      obstacles: [
        { x0: 73.6, x1: 75.2, z0: -19.5, z1: -9.5, kind: 'shelf', label: '泡面货架' },
        { x0: 78.2, x1: 79.8, z0: -19.0, z1: -9.5, kind: 'shelf', label: '零食冷货架' },
        { x0: 82.4, x1: 84.5, z0: -15.5, z1: -6.5, kind: 'counter', label: '收银台' },
      ],
      props: [
        { id: 'fridge_soda', kind: 'fridge_soda', name: '便利店冰镇冷柜', x: 75.0, z: -23.0, radius: 2.8, maxUses: 1 },
      ],
    },
  },

  // ========= Zone 3: 泡脚双池养生苑 & 西滨河街 =========
  {
    id: 'west_clubhouse', name: '摆烂花房茶座', x0: -82, x1: -66, z0: -68, z1: -53, h: 6.4,
    style: 'pavilion', wall: '#F7EFE0', side: '#DFD2BA', roof: '#4A7C6A', glass: '#8EC9D9',
    sign: '摆烂花房', awning: ['#3D7D66', '#FBF7EC'],
  },
  {
    id: 'west_villa_n', name: '躺平公馆北座', x0: -58, x1: -36, z0: -72, z1: -55, h: 12.5,
    style: 'residence', wall: '#F0E3CC', side: '#D9C9AE', roof: '#B85B43', glass: '#82B5C7',
  },
  {
    id: 'west_changing', name: '泡脚搓澡亭', x0: -41, x1: -34, z0: -22, z1: -10, h: 4.4,
    style: 'pavilion', wall: '#F8F1E1', side: '#E2D4BA', roof: '#3488A6', glass: '#8CCAD9',
    sign: '波波搓澡吧', awning: ['#2B8CB0', '#FBF7EC'],
  },
  {
    id: 'west_sauna', name: '摸鱼汗蒸足浴城', x0: -134, x1: -108, z0: -56, z1: -36, h: 9.8,
    style: 'arcade', wall: '#F3E4CB', side: '#DAC7A7', roof: '#487A68', glass: '#82B9CA',
    sign: '躺平汗蒸城', awning: ['#2E7D64', '#FBF7EC'], hvac: true,
  },
  {
    id: 'west_tea', name: '蛙仙冰室', x0: -134, x1: -110, z0: -24, z1: -6, h: 7.0,
    style: 'arcade', wall: '#F8ECD4', side: '#E0CFAF', roof: '#C46342', glass: '#86C2D2',
    sign: '蛙仙古早冰室', awning: ['#D97A2B', '#FBF7EC'],
  },

  // ========= Zone 1: 吃土南街干饭巷骑楼 & 外环 =========
  {
    id: 'arc_w1', name: '祖传摸鱼膏', x0: -80, x1: -62, z0: 31, z1: 45, h: 8.2,
    style: 'arcade', wall: '#F3DFBE', side: '#DBC49E', roof: '#B85139', glass: '#7FAAC0',
    sign: '祖传摸鱼膏', awning: ['#B84A39', '#FBF7EC'],
  },
  {
    id: 'arc_w2', name: '加蛋不加价粉馆', x0: -58, x1: -38, z0: 31, z1: 46, h: 7.6,
    style: 'arcade', wall: '#F5E7CC', side: '#DECAA8', roof: '#C4623F', glass: '#7FAAC0',
    sign: '加蛋不加价粉', awning: ['#D47A2A', '#FBF7EC'],
    enterable: true,
    door: { x0: -50.5, x1: -45.5, z: 46 },
    interior: {
      floorStyle: 'bistro_tile',
      label: '加蛋不加价粉馆',
      obstacles: [
        { x0: -55.2, x1: -52.4, z0: 39.2, z1: 41.6, kind: 'table', label: '干饭方桌A' },
        { x0: -43.6, x1: -40.8, z0: 39.2, z1: 41.6, kind: 'table', label: '干饭方桌B' },
      ],
      stoveZone: { x0: -54.0, x1: -42.0, z0: 32.0, z1: 37.2 },
      props: [
        { id: 'soup_stove', kind: 'soup_stove', name: '后厨沸腾大汤锅', x: -48.0, z: 34.4, radius: 3.1, maxUses: 1 },
      ],
    },
  },
  {
    id: 'arc_m1', name: '蛙记续命糖水', x0: -21, x1: -6, z0: 31, z1: 45, h: 8.4,
    style: 'arcade', wall: '#F7E7C8', side: '#DFC9A4', roof: '#B54E3A', glass: '#7FAAC0',
    sign: '蛙记糖水', awning: ['#2E8B6E', '#FBF7EC'],
  },
  {
    id: 'arc_m2', name: '降火绝望凉茶', x0: 4, x1: 20, z0: 31, z1: 45, h: 7.8,
    style: 'arcade', wall: '#F2E0BE', side: '#D8C29C', roof: '#C25B40', glass: '#7FAAC0',
    sign: '绝望凉茶铺', awning: ['#C94E3E', '#FBF7EC'],
  },
  {
    id: 'arc_e1', name: '摸鱼摸头书社', x0: 25, x1: 41, z0: 31, z1: 45, h: 8.6,
    style: 'arcade', wall: '#EFE4CE', side: '#D6C7AC', roof: '#9E5442', glass: '#7FAAC0',
    sign: '摸头旧书社', awning: ['#3D6A8A', '#FBF7EC'],
  },
  {
    id: 'arc_e2', name: '吃土深夜烧烤', x0: 48, x1: 62, z0: 31, z1: 45, h: 7.4,
    style: 'arcade', wall: '#F6E2BE', side: '#DEC79D', roof: '#BE563A', glass: '#7FAAC0',
    sign: '吃土夜宵档', awning: ['#D95338', '#F6D365'],
  },
  {
    id: 'arc_far_e', name: '暴力破门五金', x0: 74, x1: 86, z0: 31, z1: 46, h: 7.2,
    style: 'arcade', wall: '#EBE0CA', side: '#D2C4AA', roof: '#965A46', glass: '#7FAAC0',
    sign: '破门五金行', awning: ['#4A6B7C', '#FBF7EC'],
  },

  // ========= Zone 1 南侧吃土花苑 & 可进入卷帘暗库 & 南外环 =========
  {
    id: 'hf_sw', name: '躺平一号院', x0: -64, x1: -38, z0: 60, z1: 77, h: 11.2,
    style: 'residence', wall: '#EFE2C9', side: '#D8C7AA', roof: '#B45740', glass: '#7FAEC2', hvac: true,
  },
  {
    id: 'hf_se_vault', name: '骑楼卷帘暗库', x0: 22, x1: 37, z0: 59, z1: 72, h: 6.2,
    style: 'shutter_house', wall: '#EAE0CE', side: '#D1C4AE', roof: '#6A7A85', glass: '#7FAAC0',
    sign: '404秘库', awning: ['#D64538', '#FBF7EC'],
    enterable: true,
    lockedUntilShutter: true,
    door: { x0: 27.0, x1: 32.0, z: 72 },
    interior: {
      floorStyle: 'vault_concrete',
      label: '404 密码秘库',
      obstacles: [
        { x0: 23.8, x1: 26.2, z0: 63.0, z1: 68.0, kind: 'crate', label: '暗库铁箱' },
        { x0: 32.8, x1: 35.2, z0: 63.0, z1: 68.0, kind: 'crate', label: '金条货架' },
      ],
      props: [],
    },
  },
  {
    id: 'hf_far_se', name: '欠费东阁', x0: 74, x1: 86, z0: 58, z1: 78, h: 10.6,
    style: 'residence', wall: '#F0E3CC', side: '#D6C5A7', roof: '#B25842', glass: '#7FAEC2',
  },
  {
    id: 'snack_alley_sw', name: '吃土外环公寓', x0: -82, x1: -54, z0: 106, z1: 126, h: 11.4,
    style: 'residence', wall: '#EFE3CA', side: '#D7C6A8', roof: '#BA5A40', glass: '#7FAEC2', hvac: true,
  },
  {
    id: 'snack_alley_se', name: '熬夜电竞网咖', x0: 16, x1: 44, z0: 106, z1: 126, h: 8.6,
    style: 'arcade', wall: '#ECE0CA', side: '#D0C2A8', roof: '#586B82', glass: '#78B6CC',
    sign: '不睡觉网咖', awning: ['#3D6A8A', '#FBF7EC'],
  },

  // ========= Zone 5: 深夜排档夜市码头 =========
  {
    id: 'pier_stall_n', name: '深夜砂锅粥排档', x0: 98, x1: 118, z0: -60, z1: -46, h: 6.2,
    style: 'arcade', wall: '#F5E4C3', side: '#DAC49E', roof: '#C4533C', glass: '#84B7C7',
    sign: '深夜砂锅粥', awning: ['#D64538', '#F6D365'],
  },
  {
    id: 'pier_cont_1', name: '走私冷链货柜A', x0: 100, x1: 114, z0: -34, z1: -24, h: 4.5,
    style: 'container', wall: '#2B6E8C', side: '#1E526A', roof: '#3584A6', glass: '#7EB7C9',
    sign: '货柜 A-01',
  },
  {
    id: 'pier_cont_2', name: '盲盒走私货柜B', x0: 101, x1: 116, z0: 2, z1: 12, h: 4.5,
    style: 'container', wall: '#C94E3E', side: '#9C3A2D', roof: '#DE6252', glass: '#7EB7C9',
    sign: '盲盒走私柜',
  },
  {
    id: 'pier_stall_s', name: '炭烤大蒜蚝棚', x0: 98, x1: 118, z0: 32, z1: 46, h: 6.0,
    style: 'arcade', wall: '#F6E5C6', side: '#DBC5A0', roof: '#B85A3A', glass: '#84B7C7',
    sign: '炭烤大蒜蚝', awning: ['#E58E26', '#FBF7EC'],
  },

  // ========= Zone 6: 404 地下车库与地铁口 =========
  {
    id: 'gar_metro', name: '404 地铁站亭', x0: -124, x1: -98, z0: -138, z1: -128, h: 6.2,
    style: 'pavilion', wall: '#DDE3E8', side: '#BDC7D0', roof: '#4D5C75', glass: '#7FB8D1',
    sign: '404地铁A口', awning: ['#4D5C75', '#FFD166'],
  },
  {
    id: 'gar_p1', name: '车库承重柱A', x0: -92, x1: -84, z0: -124, z1: -116, h: 7.4,
    style: 'pillar', wall: '#C7C9CC', side: '#A6AAB0', roof: '#8E9399', glass: '#8E9399',
  },
  {
    id: 'gar_p2', name: '车库承重柱B', x0: -48, x1: -40, z0: -124, z1: -116, h: 7.4,
    style: 'pillar', wall: '#C7C9CC', side: '#A6AAB0', roof: '#8E9399', glass: '#8E9399',
  },
  {
    id: 'gar_p3', name: '车库承重柱C', x0: 8, x1: 16, z0: -124, z1: -116, h: 7.4,
    style: 'pillar', wall: '#C7C9CC', side: '#A6AAB0', roof: '#8E9399', glass: '#8E9399',
  },
  {
    id: 'gar_p4', name: '车库承重柱D', x0: 58, x1: 66, z0: -124, z1: -116, h: 7.4,
    style: 'pillar', wall: '#C7C9CC', side: '#A6AAB0', roof: '#8E9399', glass: '#8E9399',
  },
  {
    id: 'gar_truck_1', name: '404 快递厢车', x0: -70, x1: -54, z0: -104, z1: -95, h: 4.2,
    style: 'container', wall: '#E59B20', side: '#BA7A14', roof: '#F5B542', glass: '#7EB7C9',
    sign: '404快递车',
  },
  {
    id: 'gar_truck_2', name: '摸鱼运钞货车', x0: 30, x1: 46, z0: -104, z1: -95, h: 4.4,
    style: 'container', wall: '#3B6E5C', side: '#2A5143', roof: '#4D8B75', glass: '#7EB7C9',
    sign: '摸鱼运钞车',
  },
];

// 自动汇总室内交互机关列表
export const INDOOR_PROPS = BUILDINGS
  .filter((b) => b.enterable && b.interior?.props?.length)
  .flatMap((b) => b.interior.props.map((pr) => ({ ...pr, buildingId: b.id })));

// 街头全域万能交互机关（34 处，含消防水栓/翻找快递箱/凉茶摊/广场舞喇叭/弹簧气垫/摸鱼长椅/街头电箱）
export const STREET_PROPS = [
  // Zone 1 吃土南街干饭巷 & 南外环
  { id: 'sp_z1_hydrant_w', kind: 'hydrant', name: '消防水栓', x: -30, z: 50, radius: 2.3 },
  { id: 'sp_z1_bounce_m', kind: 'bounce_pad', name: '弹性气垫', x: -2.5, z: 48, radius: 2.2 },
  { id: 'sp_z1_bin_e', kind: 'rummage_bin', name: '摸鱼快递箱', x: 22.5, z: 48.5, radius: 2.3 },
  { id: 'sp_z1_speaker_bvd', kind: 'speaker', name: '大喇叭音响', x: -18, z: 28.4, radius: 2.5 },
  { id: 'sp_z1_tea_bvd', kind: 'tea_stall', name: '免费凉茶摊', x: 12, z: 28.4, radius: 2.4 },
  { id: 'sp_z1_hydrant_e', kind: 'hydrant', name: '消防水栓', x: 44.5, z: 28.4, radius: 2.3 },
  { id: 'sp_z1_power_e', kind: 'power_box', name: '高压配电箱', x: 68, z: 48.5, radius: 2.4 },
  { id: 'sp_z1_bench_sw', kind: 'bench', name: '摸鱼长椅', x: -48, z: 86, radius: 2.4 },
  { id: 'sp_z1_tea_courtyard', kind: 'tea_stall', name: '老广凉茶桶', x: 4, z: 72, radius: 2.4 },
  { id: 'sp_z1_speaker_s', kind: 'speaker', name: '广场舞音响', x: 10, z: 95.5, radius: 2.5 },
  { id: 'sp_z1_bin_s', kind: 'rummage_bin', name: '外卖回收箱', x: -20, z: 95.5, radius: 2.3 },
  { id: 'sp_z1_bench_se', kind: 'bench', name: '歇脚石凳', x: 52, z: 92, radius: 2.4 },

  // Zone 4 摸鱼·歪汇城核心广场
  { id: 'sp_z4_hydrant_w', kind: 'hydrant', name: '消防水栓', x: -24, z: -22, radius: 2.3 },
  { id: 'sp_z4_bounce_mid', kind: 'bounce_pad', name: '蹦迪弹簧垫', x: 17, z: -25, radius: 2.2 },
  { id: 'sp_z4_speaker_e', kind: 'speaker', name: '歪汇广播柱', x: 38, z: -22, radius: 2.5 },
  { id: 'sp_z4_bench_w', kind: 'bench', name: '中庭长椅', x: -3, z: -6, radius: 2.4 },
  { id: 'sp_z4_bin_e', kind: 'rummage_bin', name: '盲盒废纸箱', x: 28, z: -4, radius: 2.3 },
  { id: 'sp_z4_power_e', kind: 'power_box', name: '总闸配电箱', x: 64.5, z: -20, radius: 2.4 },
  { id: 'sp_z4_tea_mid', kind: 'tea_stall', name: '歪汇试饮台', x: 2, z: -15, radius: 2.4 },

  // Zone 3 泡脚双池养生苑 & 西滨河街
  { id: 'sp_z3_bin_n', kind: 'rummage_bin', name: '搓澡更衣篮', x: -64, z: -46, radius: 2.3 },
  { id: 'sp_z3_hydrant_w', kind: 'hydrant', name: '消防水栓', x: -92, z: -32, radius: 2.3 },
  { id: 'sp_z3_tea_w', kind: 'tea_stall', name: '冰镇酸梅汤', x: -98, z: -10, radius: 2.4 },
  { id: 'sp_z3_bounce_pool', kind: 'bounce_pad', name: '泳池充气跳床', x: -34, z: -32, radius: 2.2 },
  { id: 'sp_z3_bench_s', kind: 'bench', name: '河畔休闲椅', x: -50, z: 1.5, radius: 2.4 },

  // Zone 5 深夜排档夜市码头
  { id: 'sp_z5_hydrant_n', kind: 'hydrant', name: '码头水栓', x: 94, z: -40, radius: 2.3 },
  { id: 'sp_z5_power_mid', kind: 'power_box', name: '冷链配电箱', x: 96, z: -12, radius: 2.4 },
  { id: 'sp_z5_speaker_n', kind: 'speaker', name: '排档喊麦喇叭', x: 120, z: -30, radius: 2.5 },
  { id: 'sp_z5_bin_s', kind: 'rummage_bin', name: '海鲜泡沫箱', x: 122, z: 22, radius: 2.3 },
  { id: 'sp_z5_tea_s', kind: 'tea_stall', name: '夜市解腻冻柠', x: 94, z: 52, radius: 2.4 },

  // Zone 6 404 地下车库与地铁口
  { id: 'sp_z6_bench_metro', kind: 'bench', name: '地铁候车椅', x: -74, z: -132, radius: 2.4 },
  { id: 'sp_z6_power_n', kind: 'power_box', name: '车库高压箱', x: -22, z: -132, radius: 2.4 },
  { id: 'sp_z6_bounce_mid', kind: 'bounce_pad', name: '废旧轮胎蹦床', x: -22, z: -102, radius: 2.2 },
  { id: 'sp_z6_bin_e', kind: 'rummage_bin', name: '无主包裹箱', x: 22, z: -110, radius: 2.3 },
  { id: 'sp_z6_hydrant_e', kind: 'hydrant', name: '车库水栓', x: 52, z: -132, radius: 2.3 },
  { id: 'sp_z6_speaker_w', kind: 'speaker', name: '应急广播箱', x: -100, z: -105, radius: 2.5 },
];

// 玩家安全出生点（Zone 1 吃土南街干饭巷，前 30 秒必有顺手普通箱）
export const SPAWN_POINTS = [
  { x: -13, z: 52.5 },
  { x: 14, z: 52.5 },
  { x: -48, z: 52.5 },
  { x: 38, z: 52.5 },
  { x: -34, z: 96.0 },
  { x: 32, z: 96.0 },
];

// 5 处特色撤离点（覆盖六大分区）
export const EXTRACTION_POINTS = [
  {
    id: 'bus_stop',
    name: '末班摸鱼公交站（早撤）',
    shortName: '摸鱼早撤',
    x: 34,
    z: 6.5,
    radius: 3.4,
    unlockAtElapsed: 45,
    holdDuration: 2.5,
    requiresKeycard: false,
    bonusText: '稳健早撤 · 2.5s 上车',
    color: '#1F9D6D',
  },
  {
    id: 'west_alley',
    name: '泡脚苑后巷密道',
    shortName: '泡脚密道',
    x: -76,
    z: -48,
    radius: 3.4,
    unlockAtElapsed: 105,
    holdDuration: 2.2,
    requiresKeycard: false,
    earlyUnlockWithKeycard: true,
    bonusText: '持门禁卡立开 / 105s解锁',
    color: '#2487B5',
  },
  {
    id: 'east_gate',
    name: '歪汇东角时空撤离门',
    shortName: '东角时空门',
    x: 67,
    z: -32,
    radius: 3.8,
    unlockAtElapsed: 0,
    holdDuration: 2.35,
    requiresKeycard: false,
    bonusText: '全程开放 · 核心区直通',
    color: '#E5A218',
  },
  {
    id: 'pier_boat',
    name: '夜市码头走私快艇',
    shortName: '码头快艇',
    x: 133,
    z: -12,
    radius: 3.6,
    unlockAtElapsed: 60,
    holdDuration: 2.2,
    requiresKeycard: false,
    bonusText: '60s 靠岸 · 夜市水路直撤',
    color: '#E58E26',
  },
  {
    id: 'metro_exit',
    name: '末班 404 地铁口',
    shortName: '404地铁口',
    x: -102,
    z: -112,
    radius: 3.8,
    unlockAtElapsed: 90,
    holdDuration: 2.2,
    requiresKeycard: false,
    earlyUnlockWithKeycard: true,
    bonusText: '持门禁卡立开 / 90s发车',
    color: '#6C5CE7',
  },
];

// 分级宝箱 + 室内密室箱 + 水下防水箱 + 404 金库 + 蹦迪夜限定箱
export const MAP_CHEST_SPOTS = [
  // Zone 1 吃土南街与南外环（6个普通箱，零警报，稳健起手）
  { id: 'c_s1', x: -64, z: 52.5, tier: 'normal', duration: 1.75, zone: '吃土南街' },
  { id: 'c_s2', x: -24, z: 66, tier: 'normal', duration: 1.75, zone: '吃土花苑' },
  { id: 'c_s3', x: 6, z: 68, tier: 'normal', duration: 1.75, zone: '吃土花苑' },
  { id: 'c_s4', x: 54, z: 52.5, tier: 'normal', duration: 1.75, zone: '吃土南街' },
  { id: 'c_s5', x: -116, z: 62, tier: 'normal', duration: 1.75, zone: '西河滨公园' },
  { id: 'c_s6', x: -18, z: 118, tier: 'normal', duration: 1.8, zone: '南外环广场' },
  // 室内隐藏箱（骑楼卷帘暗库 + 404便利店 + 歪汇中庭）
  { id: 'c_in_shutter', x: 29.5, z: 62.5, tier: 'high', duration: 2.2, zone: '暗库室内' },
  { id: 'c_in_404', x: 82.2, z: -22.2, tier: 'high', duration: 2.4, zone: '404便利店' },
  { id: 'c_in_mall', x: 17.0, z: -65.5, tier: 'high', duration: 2.7, zone: '歪汇中庭1F' },
  // Zone 3 泡脚双池（含 1 个北池水下防水箱！）
  { id: 'c_w1', x: -78, z: -22, tier: 'normal', duration: 1.85, zone: '泡脚泳池' },
  { id: 'c_w2', x: -37, z: -34, tier: 'high', duration: 2.8, zone: '泡脚北池' },
  { id: 'c_w3', x: -108, z: -38, tier: 'normal', duration: 1.9, zone: '西汗蒸街' },
  { id: 'c_pool_underwater', x: -58, z: -34, tier: 'high', duration: 2.4, zone: '水下防水箱', underwater: true },
  // Zone 4 摸鱼歪汇核心广场
  { id: 'c_m1', x: -4, z: -24, tier: 'high', duration: 3.0, zone: '歪汇西广场' },
  { id: 'c_m2', x: 38, z: -22, tier: 'high', duration: 3.0, zone: '歪汇东广场' },
  { id: 'c_m3', x: 60, z: -55, tier: 'normal', duration: 1.85, zone: '歪汇东廊' },
  // Zone 5 深夜排档夜市码头
  { id: 'c_pier1', x: 108, z: -14, tier: 'high', duration: 2.7, zone: '夜市码头' },
  { id: 'c_pier2', x: 108, z: 22, tier: 'normal', duration: 1.9, zone: '夜市排档' },
  // Zone 6 404 地下车库
  { id: 'c_metro1', x: -62, z: -122, tier: 'high', duration: 2.8, zone: '404地下车库' },
  { id: 'c_metro2', x: 38, z: -118, tier: 'high', duration: 2.8, zone: '车库运钞区' },
  { id: 'c_metro3', x: -12, z: -102, tier: 'normal', duration: 1.9, zone: '车库通道' },
  // 404 摸鱼大金库
  { id: 'c_vault', x: 17, z: -36.0, tier: 'vault', duration: 2.4, zone: '歪汇主门厅' },
  // 蹦迪夜战限定大金箱
  { id: 'c_nianli', x: 17, z: -2.5, tier: 'nianli_vault', duration: 2.6, zone: '蹦迪彩门', modeOnly: 'nianli' },
];

// 地图特色小关卡交互节点
export const MICRO_STAGES = {
  shutter: {
    id: 'arcade_shutter',
    name: '骑楼密码卷帘门',
    x: 29.5,
    z: 72.6,
    radius: 3.0,
    holdDuration: 1.85,
    hitsNeeded: 3,
  },
  trafficPoles: [
    { id: 'pole_west', name: '西河滨红绿灯控车台', x: -107.0, z: 29.2, radius: 2.8 },
    { id: 'pole_center', name: '斑马线红绿灯控车台', x: -26.5, z: 27.6, radius: 2.8 },
    { id: 'pole_north', name: '北侧红绿灯控车台', x: 4.5, z: 7.2, radius: 2.8 },
  ],
  duckBuoy: {
    id: 'duck_buoy',
    name: '泳池浮标开关',
    x: -41.5,
    z: -10,
    poolCenterX: -59,
    poolCenterZ: -10,
    dockX: -43.5,
    dockZ: -10,
    radius: 2.9,
  },
  vending: {
    id: 'boba_vending',
    name: '故障波波贩卖机',
    x: -35,
    z: -4.5,
    radius: 3.1,
    maxUses: 3,
    holdDuration: 0.95,
  },
  plazaArch: {
    x: 17,
    z: -2.5,
    width: 11.5,
    height: 7.6,
  },
};

// 飙车十路 6 车道动态车流配置（300m 东西延伸并在码头路口 -144..116 安全回环）
export const TRAFFIC_LANES = [
  { z: 11.4, dir: -1, speed: 12.5, typePool: ['taxi', 'sedan', 'van'] },
  { z: 14.2, dir: -1, speed: 15.2, typePool: ['taxi', 'hatch', 'sedan'] },
  { z: 16.8, dir: -1, speed: 10.6, typePool: ['scooter', 'hatch', 'taxi'] },
  { z: 19.6, dir: 1, speed: 11.2, typePool: ['scooter', 'sedan', 'taxi'] },
  { z: 22.3, dir: 1, speed: 14.8, typePool: ['taxi', 'hatch', 'van'] },
  { z: 25.0, dir: 1, speed: 12.2, typePool: ['sedan', 'taxi', 'van'] },
];

// 岭南街区绿化树木
export const TREES = [
  // 飙车十路北侧木棉与紫荆
  { x: -120, z: 6.5, kind: 'kapok', r: 3.0 },
  { x: -88, z: 6.5, kind: 'bauhinia', r: 2.8 },
  { x: -74, z: 6.5, kind: 'kapok', r: 3.0 },
  { x: -56, z: 6.5, kind: 'bauhinia', r: 2.7 },
  { x: -36, z: 6.5, kind: 'kapok', r: 2.9 },
  { x: -16, z: 6.5, kind: 'bauhinia', r: 2.8 },
  { x: 18, z: 6.5, kind: 'kapok', r: 2.8 },
  { x: 56, z: 6.5, kind: 'bauhinia', r: 2.9 },
  // 飙车十路南侧人行道
  { x: -118, z: 28.8, kind: 'banyan', r: 3.1 },
  { x: -68, z: 28.8, kind: 'banyan', r: 2.9 },
  { x: -34, z: 28.8, kind: 'kapok', r: 2.8 },
  { x: 12, z: 28.8, kind: 'bauhinia', r: 2.7 },
  { x: 38, z: 28.8, kind: 'kapok', r: 2.9 },
  { x: 64, z: 28.8, kind: 'banyan', r: 2.8 },
  // 西苑泳池与河滨公园
  { x: -79, z: -4, kind: 'palm', r: 2.7 },
  { x: -79, z: -18, kind: 'palm', r: 2.8 },
  { x: -79, z: -34, kind: 'palm', r: 2.9 },
  { x: -56, z: -21.5, kind: 'palm', r: 2.5 },
  { x: -64, z: -47, kind: 'kapok', r: 3.1 },
  { x: -42, z: -48, kind: 'bauhinia', r: 2.9 },
  { x: -76, z: -60, kind: 'banyan', r: 3.4 },
  { x: -128, z: 42, kind: 'kapok', r: 3.2 },
  { x: -116, z: 74, kind: 'banyan', r: 3.5 },
  { x: -124, z: -72, kind: 'bauhinia', r: 3.0 },
  // 歪汇核心广场绿化
  { x: -18, z: -22, kind: 'kapok', r: 3.1 },
  { x: -13, z: -26, kind: 'bauhinia', r: 2.6 },
  { x: 51, z: -22, kind: 'kapok', r: 3.2 },
  { x: 57, z: -26, kind: 'bauhinia', r: 2.7 },
  { x: 61, z: -4, kind: 'palm', r: 2.6 },
  { x: -24, z: -48, kind: 'banyan', r: 3.2 },
  { x: 61, z: -68, kind: 'banyan', r: 3.1 },
  // 码头与南外环棕榈榕树
  { x: 121, z: -40, kind: 'palm', r: 2.8 },
  { x: 121, z: 18, kind: 'palm', r: 2.8 },
  { x: -74, z: 66, kind: 'banyan', r: 3.4 },
  { x: -70, z: 75, kind: 'kapok', r: 3.0 },
  { x: -16, z: 62, kind: 'bauhinia', r: 2.8 },
  { x: -12, z: 74, kind: 'kapok', r: 3.0 },
  { x: 14, z: 61, kind: 'kapok', r: 2.9 },
  { x: 15, z: 75, kind: 'bauhinia', r: 2.7 },
  { x: 46, z: 65, kind: 'banyan', r: 3.3 },
  { x: 56, z: 74, kind: 'kapok', r: 3.0 },
  { x: -102, z: 120, kind: 'banyan', r: 3.4 },
  { x: 76, z: 118, kind: 'kapok', r: 3.1 },
];

export const UMBRELLAS = [
  { x: -68, z: -21, color: '#D64538' },
  { x: -60, z: -21, color: '#2487B5' },
  { x: -50, z: -21, color: '#E5A218' },
  { x: -68, z: -1.2, color: '#1F9D6D' },
  { x: -56, z: -1.2, color: '#D64538' },
  { x: -6, z: -7, color: '#2E8B6E' },
  { x: -1, z: -7, color: '#E5A218' },
  { x: 35, z: -7, color: '#D64538' },
  { x: 41, z: -7, color: '#2487B5' },
  { x: 102, z: -42, color: '#E58E26' },
  { x: 110, z: -42, color: '#1F9D6D' },
  { x: 104, z: 28, color: '#D64538' },
];

// 巡逻与伏击点位（覆盖 6 大区域 + 室内伏击怪）
export const ENEMY_SPAWNS = [
  // Zone 1 外圈 & 南外街
  { x: -66, z: 68, kind: 'popup', zone: 'south' },
  { x: 52, z: 68, kind: 'lag', zone: 'south' },
  { x: -24, z: 112, kind: 'popup', zone: 'south' },
  // Zone 3 泡脚双池
  { x: -54, z: 1.5, kind: 'shield', zone: 'west' },
  { x: -62, z: -22, kind: 'healer', zone: 'west' },
  { x: -52, z: -46, kind: 'clock', zone: 'west' },
  { x: -112, z: -28, kind: 'lag', zone: 'west' },
  // Zone 4 核心广场 + 歪汇中庭室内
  { x: -12, z: -18, kind: 'shield', zone: 'plaza' },
  { x: 32, z: -18, kind: 'lag', zone: 'plaza' },
  { x: 24, z: -24, kind: 'healer', zone: 'plaza' },
  { x: 10, z: -28, kind: 'clock', zone: 'plaza' },
  { x: 52, z: -34, kind: 'popup', zone: 'plaza' },
  { x: 17, z: -58, kind: 'shield', zone: 'indoor' },
  { x: 77, z: -14, kind: 'popup', zone: 'indoor' },
  // Zone 5 夜市码头
  { x: 108, z: -20, kind: 'shield', zone: 'pier' },
  { x: 114, z: 18, kind: 'healer', zone: 'pier' },
  { x: 104, z: 25, kind: 'popup', zone: 'pier' },
  // Zone 6 404 地下车库
  { x: -72, z: -116, kind: 'lag', zone: 'garage' },
  { x: -16, z: -118, kind: 'clock', zone: 'garage' },
  { x: 42, z: -114, kind: 'shield', zone: 'garage' },
  // 核心广场坐镇 Boss
  { x: 17, z: -33, kind: 'enforcer', zone: 'boss', elite: true },
];

// 提取单个建筑的所有碰撞实心矩形（空心室内拆为 5 段墙 + 室内掩体）
function forEachBuildingSolids(b, cb) {
  if (!isBuildingOpenEnterable(b)) {
    cb(b.x0, b.x1, b.z0, b.z1);
    return;
  }
  const t = 0.85;
  const d = b.door;
  // 北/西/东墙
  cb(b.x0, b.x1, b.z0, b.z0 + t);
  cb(b.x0, b.x0 + t, b.z0, b.z1);
  cb(b.x1 - t, b.x1, b.z0, b.z1);
  // 南墙左右门柱
  if (d.x0 > b.x0) cb(b.x0, d.x0, b.z1 - t, b.z1);
  if (d.x1 < b.x1) cb(d.x1, b.x1, b.z1 - t, b.z1);
  // 室内桌椅/货架/展柜掩体
  const obs = b.interior?.obstacles;
  if (obs) {
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i];
      cb(o.x0, o.x1, o.z0, o.z1);
    }
  }
}

function pushCircleOutOfBox(state, x0, x1, z0, z1, radius) {
  const cx = Math.max(x0, Math.min(x1, state.rx));
  const cz = Math.max(z0, Math.min(z1, state.rz));
  const dx = state.rx - cx;
  const dz = state.rz - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= radius * radius) return;
  state.hitWall = true;
  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    const push = radius - d;
    state.nx = dx / d;
    state.nz = dz / d;
    state.rx += state.nx * push;
    state.rz += state.nz * push;
  } else {
    const dl = Math.abs(state.rx - x0);
    const dr = Math.abs(x1 - state.rx);
    const dt = Math.abs(z0 - state.rz);
    const db = Math.abs(z1 - state.rz);
    const m = Math.min(dl, dr, dt, db);
    if (m === dl) { state.rx = x0 - radius; state.nx = -1; state.nz = 0; }
    else if (m === dr) { state.rx = x1 + radius; state.nx = 1; state.nz = 0; }
    else if (m === dt) { state.rz = z0 - radius; state.nx = 0; state.nz = -1; }
    else { state.rz = z1 + radius; state.nx = 0; state.nz = 1; }
  }
}

/**
 * Resolve circle collision against all buildings (including hollow walls + indoor obstacles) and world boundaries.
 * Returns { x, z, hitWall, nx, nz } so Mega Slap can detect 【壁咚暴击】 cleanly!
 */
export function resolveCircleBuildings(x, z, radius) {
  const state = {
    rx: Math.max(-WORLD_HALF + radius, Math.min(WORLD_HALF - radius, x)),
    rz: Math.max(-WORLD_HALF + radius, Math.min(WORLD_HALF - radius, z)),
    hitWall: false,
    nx: 0,
    nz: 0,
  };
  state.hitWall = state.rx !== x || state.rz !== z;

  for (let i = 0; i < BUILDINGS.length; i++) {
    forEachBuildingSolids(BUILDINGS[i], (x0, x1, z0, z1) => {
      pushCircleOutOfBox(state, x0, x1, z0, z1, radius);
    });
  }

  return { x: state.rx, z: state.rz, hitWall: state.hitWall, nx: state.nx, nz: state.nz };
}

export function pointHitsBuilding(x, z, pad = 0) {
  if (Math.abs(x) > WORLD_HALF || Math.abs(z) > WORLD_HALF) return true;
  for (let i = 0; i < BUILDINGS.length; i++) {
    let hit = false;
    forEachBuildingSolids(BUILDINGS[i], (x0, x1, z0, z1) => {
      if (!hit && x >= x0 - pad && x <= x1 + pad && z >= z0 - pad && z <= z1 + pad) hit = true;
    });
    if (hit) return true;
  }
  return false;
}

export function getInteriorBuildingAt(x, z, doorPad = 0) {
  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    if (!isBuildingOpenEnterable(b)) continue;
    if (x >= b.x0 + 0.3 && x <= b.x1 - 0.3 && z >= b.z0 + 0.3 && z <= b.z1 + doorPad) {
      if (z > b.z1 - 0.1 && (x < b.door.x0 - 0.5 || x > b.door.x1 + 0.5)) continue;
      return b;
    }
  }
  return null;
}

export function getWaterPoolAt(x, z, pad = 0) {
  // Fast boat pier deck keeps player dry inside [-19..-5, 122..140]
  if (x >= 122 && x <= 140 && z >= -19 && z <= -5) return null;
  for (let i = 0; i < WATER_POOLS.length; i++) {
    const w = WATER_POOLS[i];
    if (x >= w.x0 - pad && x <= w.x1 + pad && z >= w.z0 - pad && z <= w.z1 + pad) return w;
  }
  return null;
}
