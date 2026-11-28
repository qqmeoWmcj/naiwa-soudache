/**
 * 《奶蛙异常区》抽象恶搞混音引擎（遵循 /audio-design + /game-feel + naiwa-animator 规范）
 *
 * 总线架构（-18 LUFS 移动端动态余量）：
 *   Master (防削波压缩器) <- SFX / Music / Voice / Ambience
 *
 * 两大声音支柱：
 *  1. 奶蛙真实原声恶搞切片（public/assets/*.mp3）：
 *     - gaga_dilaxia.mp3 (嘎嘎滴辣虾)：Q 键千斤坠、传说大金出货
 *     - naiwa_belly_laugh.mp3 (抱肚狂笑)：撤离成功、404金库开启、Boss击倒
 *     - naiwa_laugh_short.mp3 (魔性短笑)：肚皮弹反、出租车撞飞怪、落水湿身暴击
 *     - kachousen.mp3 (清脆扇子/巴掌啪)：拍拍掌重击、壁咚暴击
 *  2. 程序化「奶蛙抽象音效库」（Web Audio 实时合成 + 随机音高微扰防机械感）：
 *     - frogRibbit (橡胶青蛙咕呱)、rubberDuckHonk (尖叫鸭嘎嘤)、cartoonBoing (弹簧肚皮噔嗡)
 *     - slurpPop (奶茶吸溜啵)、carHornDidi (茂名出租车双音嘀嘀)、poolSplash (泳池噗通咕嘟)
 *     - searchZipperTick (搜打撤翻找拉链声)、lootReveal(rarity) (绿/蓝/紫/金稀有度出货音效)
 *     - firecrackerPop (荔枝爆竹三连响)、shutterOpen (铁卷帘门哗啦升起)、uiClick/uiSwap
 *  3. 独立 Ambience 环境音总线：随「春·晴朗 / 夏·阵雨 / 茂名年例夜」自动切换声场，台词播放时自动闪避 (Ducking)。
 */

class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.ambienceBus = null;
    this.combatLayerGain = null;
    this.enabled = true;

    this.lastPlayAt = new Map();
    this.voiceClips = new Map();
    this.duckTimer = 0;

    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmPlaying = false;
    this.combatIntensity = 0;
    this.mode = 'spring';

    this.ambienceNode = null;
    this.ambienceGain = null;
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    if (!this.enabled) {
      this.stopMusic();
      this.stopAmbience();
      for (const audio of this.voiceClips.values()) {
        audio.pause();
        audio.currentTime = 0;
      }
    }
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        const comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-12, ctx.currentTime);
        comp.knee.setValueAtTime(14, ctx.currentTime);
        comp.ratio.setValueAtTime(6, ctx.currentTime);
        comp.attack.setValueAtTime(0.003, ctx.currentTime);
        comp.release.setValueAtTime(0.16, ctx.currentTime);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.84, ctx.currentTime);

        const sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(0.86, ctx.currentTime);

        const musicBus = ctx.createGain();
        musicBus.gain.setValueAtTime(0.20, ctx.currentTime);

        const ambienceBus = ctx.createGain();
        ambienceBus.gain.setValueAtTime(0.16, ctx.currentTime);

        const combatLayerGain = ctx.createGain();
        combatLayerGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        sfxBus.connect(comp);
        musicBus.connect(comp);
        ambienceBus.connect(comp);
        combatLayerGain.connect(musicBus);
        comp.connect(master);
        master.connect(ctx.destination);

        this.compressor = comp;
        this.master = master;
        this.sfxBus = sfxBus;
        this.musicBus = musicBus;
        this.ambienceBus = ambienceBus;
        this.combatLayerGain = combatLayerGain;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** WeChat WebView & iOS Safari first-gesture silent AudioContext unlock */
  bindWeChatUnlock() {
    if (typeof document === 'undefined' || this._unlockBound) return;
    this._unlockBound = true;
    const unlock = () => {
      if (!this.enabled) return;
      this.ensure();
    };
    document.addEventListener('WeixinJSBridgeReady', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
  }

  canTrigger(tag, cooldownMs = 38) {
    const now = performance.now();
    const prev = this.lastPlayAt.get(tag) || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayAt.set(tag, now);
    return true;
  }

  randPitch(spread = 0.08) {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  randGain(base) {
    return base * (0.9 + Math.random() * 0.2);
  }

  tone(freq, endFreq, duration, type = 'sine', gainPeak = 0.09, delay = 0, bus = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const targetBus = bus || this.sfxBus || ctx.destination;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(28, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(targetBus);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noiseBurst(duration = 0.06, filterFreq = 1600, gainPeak = 0.1, delay = 0, q = 1.4, filterType = 'bandpass') {
    const ctx = this.ensure();
    if (!ctx) return;
    const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + delay);
    filter.Q.setValueAtTime(q, ctx.currentTime + delay);

    const gain = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus || ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.01);
  }

  duckUnderVoice(holdMs = 950) {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || !this.sfxBus) return;
    const now = ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(0.08, now, 0.025);
    this.sfxBus.gain.setTargetAtTime(0.56, now, 0.025);
    if (this.ambienceBus) this.ambienceBus.gain.setTargetAtTime(0.06, now, 0.025);
    window.clearTimeout(this.duckTimer);
    this.duckTimer = window.setTimeout(() => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.musicBus.gain.setTargetAtTime(0.20, t, 0.16);
      this.sfxBus.gain.setTargetAtTime(0.86, t, 0.14);
      if (this.ambienceBus) this.ambienceBus.gain.setTargetAtTime(0.16, t, 0.2);
    }, holdMs);
  }

  playMemeVoice(name, volume = 0.85, cooldownMs = 900) {
    if (!this.enabled || typeof Audio === 'undefined') return;
    if (!this.canTrigger(`voice_${name}`, cooldownMs)) return;
    this.ensure();

    const map = {
      gaga: '/assets/gaga_dilaxia.mp3',
      laugh_short: '/assets/naiwa_laugh_short.mp3',
      belly_laugh: '/assets/naiwa_belly_laugh.mp3',
      slap_fan: '/assets/kachousen.mp3',
    };
    const url = map[name];
    if (!url) return;

    let audio = this.voiceClips.get(name);
    if (!audio) {
      audio = new Audio(url);
      audio.preload = 'auto';
      this.voiceClips.set(name, audio);
    }
    audio.volume = Math.min(1, volume);
    audio.currentTime = 0;
    this.duckUnderVoice(name === 'belly_laugh' ? 1750 : 920);
    audio.play().catch(() => {});
  }

  // ========= 独立 Ambience 街区环境音总线 =========
  startAmbience(mode = 'spring') {
    this.mode = mode;
    this.stopAmbience();
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.ambienceBus) return;

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Pink-ish smooth noise
      lastOut = (lastOut + 0.04 * white) / 1.04;
      ch[i] = lastOut * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    if (mode === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, ctx.currentTime);
      filter.Q.setValueAtTime(0.65, ctx.currentTime);
      g.gain.setValueAtTime(0.32, ctx.currentTime);
    } else if (mode === 'nianli') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, ctx.currentTime);
      g.gain.setValueAtTime(0.22, ctx.currentTime);
    } else {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, ctx.currentTime);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
    }

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambienceBus);
    src.start();
    this.ambienceNode = src;
    this.ambienceGain = g;
  }

  stopAmbience() {
    if (this.ambienceNode) {
      try { this.ambienceNode.stop(); } catch { /* ignore */ }
      this.ambienceNode = null;
    }
  }

  // ========= 自适应俏皮律动 BGM =========
  startMusic(mode = 'spring') {
    this.mode = mode;
    if (!this.enabled || this.bgmPlaying) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.startAmbience(mode);
    this.bgmPlaying = true;
    this.bgmStep = 0;
    // Spring/Rain = bouncy Maoming street funk; Nianli = festive pentatonic night groove!
    const notes = mode === 'nianli'
      ? [146.83, 146.83, 164.81, 196.0, 220.0, 196.0, 164.81, 130.81]
      : [110, 110, 130.81, 146.83, 110, 164.81, 146.83, 130.81];
    this.bgmTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.bgmStep++ % 8;
      const root = notes[step];
      this.tone(root, root * 0.98, 0.15, 'triangle', 0.14, 0, this.musicBus);
      if (mode === 'nianli' && (step === 0 || step === 4)) {
        // Distant festive drum pulse
        this.tone(92, 48, 0.14, 'sine', 0.16, 0, this.musicBus);
      }
      if (step % 2 === 1) {
        this.tone(root * 2, root * 1.98, 0.085, 'sawtooth', 0.08, 0, this.combatLayerGain);
        this.tone(3100, 1750, 0.032, 'square', 0.032, 0, this.combatLayerGain);
      }
    }, mode === 'nianli' ? 172 : 186);
  }

  stopMusic() {
    this.bgmPlaying = false;
    this.stopAmbience();
    if (this.bgmTimer) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  setCombatIntensity(level) {
    this.combatIntensity = Math.max(0, Math.min(1, level));
    if (this.ctx && this.combatLayerGain) {
      const target = 0.0001 + this.combatIntensity * 0.85;
      this.combatLayerGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18);
    }
  }

  // ========= 奶蛙抽象恶搞音效库 (Absurd Procedural SFX) =========

  /** 橡胶青蛙抽象「咕呱!」— 闪身、切枪、互动嘲讽 */
  frogRibbit(high = false) {
    if (!this.canTrigger('ribbit', 95)) return;
    const p = this.randPitch(0.11) * (high ? 1.25 : 1.0);
    this.tone(190 * p, 390 * p, 0.085, 'sawtooth', 0.11);
    this.tone(240 * p, 130 * p, 0.11, 'triangle', 0.13, 0.055);
    this.tone(360 * p, 520 * p, 0.06, 'sine', 0.08, 0.08);
  }

  /** 尖叫惨叫鸭「嘎嘤~」— 拍掌爆头、小黄鸭浮标、敲门禁 */
  rubberDuckHonk() {
    if (!this.canTrigger('honk', 120)) return;
    const p = this.randPitch(0.09);
    this.tone(540 * p, 420 * p, 0.16, 'sawtooth', 0.12);
    this.tone(860 * p, 610 * p, 0.14, 'square', 0.065, 0.01);
    this.tone(420 * p, 290 * p, 0.1, 'triangle', 0.09, 0.13);
  }

  /** 弹力大肚皮卡通弹簧「噔~嗡~」— 弹反、贩卖机、弹开物体 */
  cartoonBoing() {
    if (!this.canTrigger('boing', 85)) return;
    const p = this.randPitch(0.08);
    this.tone(155 * p, 470 * p, 0.14, 'sine', 0.22);
    this.tone(470 * p, 240 * p, 0.12, 'triangle', 0.14, 0.11);
    this.tone(240 * p, 380 * p, 0.1, 'sine', 0.11, 0.19);
  }

  /** 吸溜奶茶「吸溜-啵!」— 吸管炮、喝快乐水 */
  slurpPop() {
    if (!this.canTrigger('slurp', 80)) return;
    const p = this.randPitch(0.08);
    this.tone(260 * p, 820 * p, 0.12, 'sine', 0.12);
    this.noiseBurst(0.08, 1900 * p, 0.08, 0.02, 2.2);
    this.tone(920 * p, 1450 * p, 0.055, 'triangle', 0.13, 0.11);
  }

  /** 茂名绿顶出租车双音喇叭「嘀-嘀!!」 */
  carHornDidi(withLaugh = false) {
    if (!this.canTrigger('horn', 180)) return;
    const p = this.randPitch(0.05);
    // Two quick iconic car horn honks
    for (const d of [0, 0.13]) {
      this.tone(440 * p, 438 * p, 0.095, 'sawtooth', 0.12, d);
      this.tone(554 * p, 552 * p, 0.095, 'sawtooth', 0.10, d);
    }
    if (withLaugh) this.playMemeVoice('laugh_short', 0.78, 1300);
  }

  /** 落水湿身暴击「噗通-咕嘟!」 */
  poolSplash() {
    if (!this.canTrigger('splash', 110)) return;
    const p = this.randPitch(0.08);
    this.noiseBurst(0.24, 980 * p, 0.22, 0, 0.9);
    this.tone(360 * p, 110 * p, 0.16, 'sine', 0.2);
    this.tone(520 * p, 840 * p, 0.07, 'sine', 0.11, 0.1);
    this.tone(680 * p, 1080 * p, 0.08, 'sine', 0.1, 0.17);
    this.playMemeVoice('laugh_short', 0.75, 1400);
  }

  /** 搜打撤翻找物资拉链/咔哒节奏音 */
  searchZipperTick(progress = 0) {
    if (!this.canTrigger('searchTick', 175)) return;
    const pitchBoost = 1 + progress * 0.45;
    this.noiseBurst(0.038, 2400 * pitchBoost, 0.075, 0, 2.5);
    this.tone(420 * pitchBoost, 620 * pitchBoost, 0.035, 'triangle', 0.055);
  }

  /** 真正搜打撤出货音效：绿/蓝/紫/传说金四档阶梯爽感！ */
  lootReveal(rarity = 'common') {
    const p = this.randPitch(0.03);
    if (rarity === 'legendary') {
      // Golden shimmer fanfare + 嘎嘎滴辣虾!
      this.tone(523.25 * p, 523.25 * p, 0.12, 'triangle', 0.16, 0);
      this.tone(659.25 * p, 659.25 * p, 0.14, 'triangle', 0.16, 0.07);
      this.tone(783.99 * p, 783.99 * p, 0.16, 'triangle', 0.17, 0.14);
      this.tone(1046.5 * p, 1567.98 * p, 0.36, 'sine', 0.18, 0.21);
      this.playMemeVoice('gaga', 0.88, 1200);
    } else if (rarity === 'epic') {
      this.tone(493.88 * p, 659.25 * p, 0.12, 'triangle', 0.14, 0);
      this.tone(739.99 * p, 987.77 * p, 0.18, 'sine', 0.14, 0.08);
      this.tone(987.77 * p, 1318.5 * p, 0.22, 'sine', 0.12, 0.15);
    } else if (rarity === 'rare') {
      this.tone(520 * p, 780 * p, 0.11, 'triangle', 0.12, 0);
      this.tone(780 * p, 1046 * p, 0.14, 'sine', 0.12, 0.07);
    } else {
      this.tone(480 * p, 720 * p, 0.09, 'triangle', 0.1, 0);
    }
  }

  /** 荔枝爆竹筒三连炸裂 */
  firecrackerPop() {
    if (!this.canTrigger('cracker', 75)) return;
    for (let i = 0; i < 3; i++) {
      const d = i * 0.055;
      const p = this.randPitch(0.14);
      this.noiseBurst(0.06, 1850 * p, 0.18, d, 1.1);
      this.tone(220 * p, 62, 0.09, 'sine', 0.2, d);
    }
  }

  /** 铁卷帘门哗啦升起 */
  shutterOpen() {
    this.noiseBurst(0.32, 950, 0.18, 0, 1.2);
    this.tone(140, 320, 0.28, 'sawtooth', 0.1);
    this.rubberDuckHonk();
  }

  /** UI 暖纸卡牌轻脆按键音效 */
  uiClick() {
    if (!this.canTrigger('ui', 40)) return;
    this.tone(620, 880, 0.045, 'triangle', 0.075);
  }

  /** 2×3 背包物品抓放 / 锁入护肚安全袋清脆拍桌咔哒 */
  uiCardSnap(isLock = true) {
    if (!this.canTrigger('cardSnap', 45)) return;
    const p = this.randPitch(0.05);
    this.noiseBurst(0.032, 1850 * p, 0.11, 0, 1.8);
    if (isLock) {
      this.tone(520 * p, 980 * p, 0.08, 'triangle', 0.13);
      this.tone(1040 * p, 1480 * p, 0.09, 'sine', 0.1, 0.045);
    } else {
      this.tone(360 * p, 220 * p, 0.06, 'triangle', 0.09);
    }
  }

  /** 四武器专属切枪拟声（拉栓/水泡咕噜/拍掌呼啸/爆竹引信） */
  weaponSwapFoley(weaponId) {
    if (!this.canTrigger('wpSwap', 55)) return;
    const p = this.randPitch(0.06);
    if (weaponId === 'bubble_pistol') {
      this.tone(320 * p, 680 * p, 0.07, 'sine', 0.1);
      this.tone(520 * p, 960 * p, 0.06, 'sine', 0.09, 0.05);
    } else if (weaponId === 'mega_slap') {
      this.noiseBurst(0.065, 920 * p, 0.12, 0, 1.0);
      this.tone(190 * p, 340 * p, 0.075, 'triangle', 0.11);
    } else if (weaponId === 'glitch_beam') {
      this.tone(760 * p, 1280 * p, 0.07, 'sawtooth', 0.07);
      this.tone(420 * p, 840 * p, 0.06, 'square', 0.05, 0.04);
    } else if (weaponId === 'lychee_mortar') {
      this.noiseBurst(0.08, 3200 * p, 0.1, 0, 2.2);
      this.tone(240 * p, 160 * p, 0.09, 'triangle', 0.12);
    } else {
      this.uiSwap();
    }
  }

  uiSwap() {
    if (!this.canTrigger('uiSwap', 50)) return;
    this.tone(380, 740, 0.07, 'sine', 0.085);
    this.frogRibbit(true);
  }

  /** 撤离最后读条心跳压迫声（随进度加速与微升调） */
  extractHeartbeat(progress = 0) {
    const interval = Math.max(190, 480 - progress * 270);
    if (!this.canTrigger('extractBeat', interval)) return;
    const lift = 1 + progress * 0.25;
    this.tone(72 * lift, 46, 0.09, 'sine', 0.2);
    this.tone(94 * lift, 56, 0.08, 'sine', 0.15, 0.095);
    if (progress > 0.65) {
      this.tone(880 * lift, 1170 * lift, 0.05, 'triangle', 0.07, 0.02);
    }
  }

  /** 回收小票热敏打印机逐行吐纸咔哒 + 最终收银叮当 */
  receiptTick(isGrandTotal = false) {
    if (isGrandTotal) {
      this.tone(880, 1320, 0.12, 'triangle', 0.14);
      this.tone(1320, 1760, 0.2, 'sine', 0.14, 0.07);
      return;
    }
    if (!this.canTrigger('receipt', 42)) return;
    const p = this.randPitch(0.07);
    this.noiseBurst(0.024, 3400 * p, 0.07, 0, 2.8);
    this.tone(960 * p, 1240 * p, 0.03, 'square', 0.045);
  }

  /** 空弹匣咔哒 + 开始换弹滑套声 */
  reloadStart() {
    if (!this.canTrigger('reloadStart', 150)) return;
    this.noiseBurst(0.04, 2100, 0.09, 0, 2.4);
    this.tone(280, 180, 0.06, 'triangle', 0.09);
  }

  /** 完美换弹（Active Reload 命中金色甜区！） */
  activeReloadPerfect() {
    this.tone(660, 990, 0.08, 'triangle', 0.16);
    this.tone(990, 1480, 0.14, 'sine', 0.16, 0.055);
    this.noiseBurst(0.035, 2900, 0.1, 0.02, 2.5);
  }

  /** 拒签盾牌正面弹开子弹「铛铛!」金属脆响 */
  shieldClang() {
    if (!this.canTrigger('shieldClang', 55)) return;
    const p = this.randPitch(0.1);
    this.tone(1180 * p, 780 * p, 0.11, 'square', 0.1);
    this.tone(1920 * p, 1450 * p, 0.14, 'triangle', 0.09, 0.01);
  }

  /** 盾牌击碎爆裂 */
  shieldBreak() {
    this.noiseBurst(0.16, 1350, 0.22, 0, 1.0);
    this.tone(540, 140, 0.18, 'sawtooth', 0.18);
    this.rubberDuckHonk();
  }

  /** 卡顿像素团 999ms 掉线闪现鬼畜音 */
  lagBlink() {
    if (!this.canTrigger('lagBlink', 160)) return;
    this.tone(880, 220, 0.05, 'square', 0.08);
    this.tone(220, 1240, 0.06, 'square', 0.075, 0.05);
  }

  /** Boss 二阶段红色激光瞄准锁定「滴滴滴!」 */
  sniperLock() {
    if (!this.canTrigger('sniperLock', 210)) return;
    this.tone(1320, 1480, 0.06, 'sine', 0.11);
  }

  /** 弹窗怪糊脸牛皮癣广告叮咚声 */
  adPopupDing() {
    if (!this.canTrigger('adPop', 240)) return;
    this.tone(784, 1046, 0.07, 'square', 0.09);
    this.tone(1046, 1568, 0.09, 'square', 0.08, 0.06);
  }

  /** 仓库/无尽商店买买买收银叮当 + 无尽清层号角 */
  shopBuy() {
    this.tone(659, 987, 0.09, 'triangle', 0.13);
    this.tone(987, 1318, 0.14, 'sine', 0.13, 0.06);
  }

  floorClearFanfare() {
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.15, 0);
    this.tone(659.25, 659.25, 0.11, 'triangle', 0.15, 0.08);
    this.tone(783.99, 783.99, 0.12, 'triangle', 0.16, 0.16);
    this.tone(1046.5, 1318.5, 0.28, 'sine', 0.17, 0.24);
  }

  // ========= 原有核心战斗音效（增强奶蛙风味） =========
  bubble() {
    if (!this.canTrigger('bubble', 35)) return;
    const p = this.randPitch(0.09);
    this.tone(430 * p, 910 * p, 0.072, 'sine', this.randGain(0.09));
  }

  bubblePop() {
    if (!this.canTrigger('bubblePop', 45)) return;
    const p = this.randPitch(0.08);
    this.tone(720 * p, 1420 * p, 0.075, 'triangle', this.randGain(0.15));
    this.tone(160 * p, 56, 0.11, 'sine', 0.18);
    this.noiseBurst(0.05, 2200 * p, 0.1);
  }

  slap() {
    if (!this.canTrigger('slap', 50)) return;
    const p = this.randPitch(0.08);
    this.tone(155 * p, 46, 0.15, 'sine', 0.24);
    this.tone(285 * p, 84 * p, 0.12, 'sawtooth', this.randGain(0.13));
    this.noiseBurst(0.068, 1480 * p, 0.16);
    if (Math.random() < 0.28) this.rubberDuckHonk();
  }

  beam() {
    if (!this.canTrigger('beam', 60)) return;
    this.slurpPop();
    const p = this.randPitch(0.06);
    this.tone(640 * p, 155 * p, 0.21, 'sawtooth', this.randGain(0.1));
  }

  enemyHit(heavy = false) {
    if (!this.canTrigger(heavy ? 'ehit_h' : 'ehit_l', 34)) return;
    const p = this.randPitch(0.09);
    if (heavy) {
      this.tone(145 * p, 46, 0.14, 'sine', 0.24);
      this.noiseBurst(0.06, 1200 * p, 0.14);
    } else {
      this.tone(240 * p, 110 * p, 0.065, 'triangle', this.randGain(0.11));
    }
  }

  wallSplat() {
    if (!this.canTrigger('wallSplat', 70)) return;
    const p = this.randPitch(0.06);
    this.tone(125 * p, 38, 0.19, 'sine', 0.28);
    this.tone(420 * p, 160 * p, 0.12, 'square', 0.11, 0.015);
    this.noiseBurst(0.08, 950, 0.18);
    this.playMemeVoice('slap_fan', 0.78, 1200);
  }

  reflectShot() {
    if (!this.canTrigger('reflect', 55)) return;
    const p = this.randPitch(0.06);
    this.tone(520 * p, 1240 * p, 0.12, 'triangle', 0.18);
    this.tone(880 * p, 1680 * p, 0.14, 'sine', 0.14, 0.03);
    this.cartoonBoing();
  }

  parryDuang() {
    if (!this.canTrigger('parry', 120)) return;
    this.cartoonBoing();
    this.tone(130, 52, 0.2, 'sine', 0.28);
    this.tone(620, 1240, 0.19, 'sine', 0.16, 0.045);
    this.noiseBurst(0.07, 1800, 0.14);
    this.playMemeVoice('laugh_short', 0.85, 1500);
  }

  ultimateSlam() {
    this.tone(96, 34, 0.35, 'sine', 0.35);
    this.tone(240, 68, 0.26, 'sawtooth', 0.18, 0.02);
    this.tone(520, 1040, 0.24, 'triangle', 0.16, 0.05);
    this.noiseBurst(0.12, 900, 0.22);
    this.playMemeVoice('gaga', 0.94, 550);
  }

  pickup(high = false) {
    this.lootReveal(high ? 'epic' : 'rare');
  }

  drink() {
    this.slurpPop();
  }

  vendingBang() {
    this.cartoonBoing();
    this.tone(150, 58, 0.14, 'square', 0.14);
    this.noiseBurst(0.05, 1100, 0.12);
  }

  /** M2 丝瓜汤泼洒 / 汤锅碎裂滚沸气泡声 */
  soupSplash(shatter = false) {
    if (!this.canTrigger(shatter ? 'soupShatter' : 'soupSplash', 120)) return;
    const p = this.randPitch(0.08);
    if (shatter) {
      this.noiseBurst(0.18, 2200 * p, 0.2, 0, 1.2);
      this.tone(680 * p, 190 * p, 0.2, 'sawtooth', 0.15);
      this.tone(190 * p, 64, 0.18, 'sine', 0.22, 0.04);
    } else {
      this.noiseBurst(0.1, 1450 * p, 0.11, 0, 1.8);
      this.tone(360 * p, 620 * p, 0.11, 'sine', 0.1);
    }
  }

  /** M2 被迫鼓掌捧哏怪拍手声（第 3 拍叠加金色金属警示响） */
  clapWave(isThird = false) {
    if (!this.canTrigger(isThird ? 'clap3' : 'clap', 85)) return;
    const p = this.randPitch(0.07);
    this.noiseBurst(0.045, 2800 * p, 0.14, 0, 1.6);
    if (isThird) {
      this.tone(988 * p, 1480 * p, 0.16, 'triangle', 0.14, 0.02);
    } else {
      this.tone(420 * p, 260 * p, 0.05, 'triangle', 0.09);
    }
  }

  /** M2 1KB 负鼠贼偷包溜走哨音 */
  thiefSteal() {
    if (!this.canTrigger('thiefSteal', 180)) return;
    this.tone(540, 1280, 0.11, 'sine', 0.14);
    this.tone(1280, 740, 0.12, 'triangle', 0.12, 0.09);
  }

  /** M2 双 Boss 点名早会铃 / 缝合怪王故障闪现声 */
  bossAlarm(isStitch = false) {
    if (!this.canTrigger(isStitch ? 'bossStitch' : 'bossAlarm', 240)) return;
    if (isStitch) {
      this.tone(240, 1180, 0.1, 'square', 0.11);
      this.tone(1320, 310, 0.14, 'sawtooth', 0.1, 0.07);
    } else {
      this.tone(880, 1175, 0.14, 'triangle', 0.16);
      this.tone(1175, 880, 0.16, 'triangle', 0.16, 0.14);
    }
  }

  hit() {
    if (!this.canTrigger('playerHit', 90)) return;
    const p = this.randPitch(0.06);
    this.tone(165 * p, 52, 0.16, 'sawtooth', 0.16);
    this.noiseBurst(0.06, 750, 0.13);
    this.frogRibbit(false);
  }
}

export const sfx = new SoundFX();
