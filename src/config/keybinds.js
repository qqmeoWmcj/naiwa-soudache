/**
 * 《奶蛙异常区》自定义键位与控制偏好配置（基于物理键码 e.code + 动作映射）
 * 遵循 input-systems 规范：Escape 不可重绑（永远用于暂停/退出捕获），支持冲突自动互换与持久化。
 */

const KEYBINDS_STORAGE_KEY = 'naiwa-v3-keybinds';
const CONTROL_PREFS_STORAGE_KEY = 'naiwa-v3-control-prefs';

export const KEYBIND_DEFS = [
  // 移动
  { id: 'move_up', group: '移动方向', label: '向上移动', defaultCode: 'KeyW' },
  { id: 'move_down', group: '移动方向', label: '向下移动', defaultCode: 'KeyS' },
  { id: 'move_left', group: '移动方向', label: '向左移动', defaultCode: 'KeyA' },
  { id: 'move_right', group: '移动方向', label: '向右移动', defaultCode: 'KeyD' },
  // 战斗核心
  { id: 'fire', group: '战斗操作', label: '开火 / 拍掌', defaultCode: 'KeyJ' },
  { id: 'dash', group: '战斗操作', label: '闪身 / 肚皮弹反', defaultCode: 'Space' },
  { id: 'interact', group: '战斗操作', label: '摸金 / 撤离 / 机关', defaultCode: 'KeyE' },
  { id: 'reload', group: '战斗操作', label: '手动换弹', defaultCode: 'KeyT' },
  { id: 'ult', group: '战斗操作', label: '嘎嘎千斤坠 (大招)', defaultCode: 'KeyQ' },
  // 补给与战术
  { id: 'soda', group: '补给与战术', label: '冰镇快乐水', defaultCode: 'KeyF' },
  { id: 'mint', group: '补给与战术', label: '清凉薄荷糖', defaultCode: 'KeyR' },
  { id: 'safe_lock', group: '补给与战术', label: '快塞护肚安全袋', defaultCode: 'KeyG' },
  { id: 'bag', group: '补给与战术', label: '打开背包与配装', defaultCode: 'KeyB' },
  { id: 'map', group: '补给与战术', label: '切换全城全景地图', defaultCode: 'KeyM' },
  { id: 'auto_lock_toggle', group: '补给与战术', label: '开关自动锁敌', defaultCode: 'KeyL' },
  { id: 'cycle_lock', group: '补给与战术', label: '切换锁敌目标', defaultCode: 'KeyN' },
  // 武器与经典动作
  { id: 'wp_1', group: '武器与动作', label: '武器 1 · 泡泡枪', defaultCode: 'Digit1' },
  { id: 'wp_2', group: '武器与动作', label: '武器 2 · 拍拍掌', defaultCode: 'Digit2' },
  { id: 'wp_3', group: '武器与动作', label: '武器 3 · 吸管炮', defaultCode: 'Digit3' },
  { id: 'wp_4', group: '武器与动作', label: '武器 4 · 爆竹筒', defaultCode: 'Digit4' },
  { id: 'wp_cycle', group: '武器与动作', label: '顺切下一把武器', defaultCode: 'KeyC' },
  { id: 'emote_laugh', group: '武器与动作', label: '经典动作 · 捧腹大笑', defaultCode: 'KeyZ' },
  { id: 'emote_think', group: '武器与动作', label: '经典动作 · 疑问思考', defaultCode: 'KeyX' },
  { id: 'emote_glimpse', group: '武器与动作', label: '经典动作 · 惊鸿一瞥', defaultCode: 'KeyV' },
];

export const DEFAULT_KEYBINDS = Object.fromEntries(KEYBIND_DEFS.map((d) => [d.id, d.defaultCode]));

const CODE_LABEL_MAP = {
  Space: '空格',
  Enter: '回车',
  Tab: 'Tab',
  ShiftLeft: 'LShift',
  ShiftRight: 'RShift',
  ControlLeft: 'LCtrl',
  ControlRight: 'RCtrl',
  AltLeft: 'LAlt',
  AltRight: 'RAlt',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  CapsLock: 'Caps',
};

export function formatKeyCode(code) {
  if (!code) return '未设';
  if (CODE_LABEL_MAP[code]) return CODE_LABEL_MAP[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  return code;
}

export function loadKeybinds() {
  const result = { ...DEFAULT_KEYBINDS };
  try {
    const raw = localStorage.getItem(KEYBINDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      for (const def of KEYBIND_DEFS) {
        if (typeof parsed[def.id] === 'string' && parsed[def.id].length > 0 && parsed[def.id] !== 'Escape') {
          result[def.id] = parsed[def.id];
        }
      }
    }
  } catch {
    return { ...DEFAULT_KEYBINDS };
  }
  return result;
}

export function saveKeybinds(map) {
  try {
    localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
}

export function resetKeybinds() {
  const def = { ...DEFAULT_KEYBINDS };
  saveKeybinds(def);
  return def;
}

/**
 * Rebind an action to a physical key code (`e.code`).
 * Blocks Escape/Meta/OS keys; swaps automatically if `newCode` is already bound elsewhere.
 */
export function rebindAction(currentMap, actionId, newCode) {
  if (!actionId || !newCode || newCode === 'Escape' || newCode.startsWith('Meta') || newCode === 'OSLeft' || newCode === 'OSRight') {
    return { ok: false, map: currentMap, reason: '该按键为系统保留键，无法绑定' };
  }
  const next = { ...currentMap };
  const prevCode = next[actionId];
  if (prevCode === newCode) {
    return { ok: true, map: next, swappedWith: null };
  }
  let swappedWith = null;
  for (const def of KEYBIND_DEFS) {
    if (def.id !== actionId && next[def.id] === newCode) {
      next[def.id] = prevCode;
      swappedWith = def.label;
      break;
    }
  }
  next[actionId] = newCode;
  saveKeybinds(next);
  return { ok: true, map: next, swappedWith };
}

export function findActionByCode(map, code) {
  for (const def of KEYBIND_DEFS) {
    if (map[def.id] === code) return def.id;
  }
  return null;
}

export function loadControlPrefs() {
  const def = {
    autoLockMode: 'auto', // 'auto' (touch auto-on) | 'on' | 'off'
    qualityMode: 'auto',  // 'auto' (mobile cool-60 / desktop high) | 'cool' | 'high'
    tutorialSeen: false,
  };
  try {
    const raw = localStorage.getItem(CONTROL_PREFS_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (['auto', 'on', 'off'].includes(parsed?.autoLockMode)) {
      def.autoLockMode = parsed.autoLockMode;
    }
    if (['auto', 'cool', 'high'].includes(parsed?.qualityMode)) {
      def.qualityMode = parsed.qualityMode;
    }
    if (typeof parsed?.tutorialSeen === 'boolean') {
      def.tutorialSeen = parsed.tutorialSeen;
    }
  } catch { /* ignore */ }
  return def;
}

export function saveControlPrefs(prefs) {
  try {
    localStorage.setItem(CONTROL_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch { /* ignore */ }
}
