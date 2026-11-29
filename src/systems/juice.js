/**
 * Clean-room Canvas 2D 打击感与波普漫画跳字引擎（遵循 /game-feel 技能全部铁律）
 * 1. 二次方衰减 Trauma 屏幕震动（多频正弦合成，严禁逐帧随机抖动，按未缩放真实时间衰减）
 * 2. 防覆盖真实时间顿帧 Hit-Stop（重叠命中取最长剩余时长，绝不锁死游戏逻辑）
 * 3. WCAG 2.3.1 光敏保护（每秒全屏闪光硬上限 <= 3 次）+ 局内可切换「减弱震屏/闪光」开关
 * 4. 零 Three.js 依赖：通过 Canvas 2D IsoCamera.worldToScreen 直接投射波普漫画大字与伤害数字
 * 5. 连击评级（B -> SSS）与奶蛙狂热槽（满 100% 释放 Q 键【嘎嘎千斤坠】）
 */

const SYSTEM_REDUCED_MOTION = typeof window !== 'undefined'
  && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

export class JuiceSystem {
  constructor(shellEl) {
    this.shellEl = shellEl;
    this.layer = document.createElement('div');
    this.layer.className = 'combat-floaters';
    this.layer.setAttribute('aria-hidden', 'true');
    shellEl.appendChild(this.layer);

    this.flashOverlay = document.createElement('div');
    this.flashOverlay.className = 'impact-flash-overlay';
    this.flashOverlay.setAttribute('aria-hidden', 'true');
    shellEl.appendChild(this.flashOverlay);

    this.speedlinesOverlay = document.createElement('div');
    this.speedlinesOverlay.className = 'impact-speedlines';
    this.speedlinesOverlay.setAttribute('aria-hidden', 'true');
    shellEl.appendChild(this.speedlinesOverlay);

    this.reducedMotion = SYSTEM_REDUCED_MOTION || localStorage.getItem('naiwa-reduced-motion') === 'on';
    this.trauma = 0;
    this.realElapsed = 0;
    this.hitstopRemaining = 0;
    this.zoomPunch = 0;
    this.flashAlpha = 0;
    this.speedlinesTimer = 0;
    this.speedlinesMax = 0.2;
    this.flashTimestamps = []; // WCAG 2.3.1: max 3 flashes per rolling 1s window

    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.comboWindow = 4.6;
    this.frenzy = 50; // Start at 50% so players hit their first Q Ultimate early!

    this.floaters = [];
  }

  setReducedMotion(val) {
    this.reducedMotion = Boolean(val);
    try {
      localStorage.setItem('naiwa-reduced-motion', this.reducedMotion ? 'on' : 'off');
    } catch { /* ignore */ }
    if (this.reducedMotion) {
      this.trauma = Math.min(this.trauma, 0.2);
      this.flashAlpha = 0;
      this.flashOverlay.style.opacity = '0';
      this.speedlinesTimer = 0;
      this.speedlinesOverlay.style.opacity = '0';
    }
  }

  resetRun() {
    this.trauma = 0;
    this.hitstopRemaining = 0;
    this.zoomPunch = 0;
    this.flashAlpha = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.frenzy = 50;
    this.clearFloaters();
  }

  clearFloaters() {
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
    this.flashOverlay.style.opacity = '0';
    this.speedlinesTimer = 0;
    this.speedlinesOverlay.style.opacity = '0';
  }

  /** T4 弹反 / 千斤坠 / 传说大金专属漫画速度线边缘演出（遵守无障碍减弱开关） */
  triggerSpeedlines(color = '#FFD166', durationSec = 0.22) {
    if (this.reducedMotion) return;
    const now = performance.now();
    this.flashTimestamps = this.flashTimestamps.filter((t) => now - t < 1000);
    if (this.flashTimestamps.length >= 3) return;
    this.flashTimestamps.push(now);

    this.speedlinesMax = durationSec;
    this.speedlinesTimer = durationSec;
    this.speedlinesOverlay.style.setProperty('--speedline-color', color);
    this.speedlinesOverlay.style.opacity = '0.88';
  }

  /** 传说大金出货微顿帧 + 金芒速度线仪式感 */
  triggerLegendaryReveal() {
    this.addTrauma(0.32);
    this.hitStop(0.065);
    this.punchZoom(0.048);
    this.triggerSpeedlines('#FFD166', 0.28);
  }

  addTrauma(amount) {
    if (this.reducedMotion) {
      this.trauma = Math.min(0.22, this.trauma + amount * 0.28);
      return;
    }
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  hitStop(durationSec) {
    if (this.reducedMotion) return;
    // Cap <= 0.14s so input never feels sluggish; keep longest overlapping freeze
    const capped = Math.min(0.14, durationSec);
    this.hitstopRemaining = Math.max(this.hitstopRemaining, capped);
  }

  punchZoom(amount) {
    if (this.reducedMotion) return;
    this.zoomPunch = Math.min(0.14, Math.max(this.zoomPunch, amount));
  }

  triggerScreenFlash(color = '#ffd166', alpha = 0.22) {
    if (this.reducedMotion) return;
    const now = performance.now();
    this.flashTimestamps = this.flashTimestamps.filter((t) => now - t < 1000);
    if (this.flashTimestamps.length >= 3) return; // WCAG 2.3.1 hard limit
    this.flashTimestamps.push(now);

    this.flashAlpha = Math.max(this.flashAlpha, alpha);
    this.flashOverlay.style.background = `radial-gradient(circle at 50% 50%, transparent 45%, ${color} 100%)`;
    this.flashOverlay.style.opacity = String(this.flashAlpha);
  }

  registerCombo(hits = 1, frenzyGain = 5) {
    this.combo += hits;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboTimer = this.comboWindow;
    this.addFrenzy(frenzyGain);
  }

  addFrenzy(amount) {
    this.frenzy = Math.max(0, Math.min(100, this.frenzy + amount));
  }

  consumeFrenzy() {
    if (this.frenzy < 100) return false;
    this.frenzy = 0;
    return true;
  }

  getComboRank() {
    if (this.combo >= 25) return { grade: 'SSS', title: '蛙神降临', fireMult: 1.28, speedMult: 1.14, color: '#E5A218' };
    if (this.combo >= 16) return { grade: 'SS', title: '肚皮暴走', fireMult: 1.22, speedMult: 1.11, color: '#D64538' };
    if (this.combo >= 10) return { grade: 'S', title: '狂热拍击', fireMult: 1.16, speedMult: 1.08, color: '#2487B5' };
    if (this.combo >= 5) return { grade: 'A', title: '火力全开', fireMult: 1.10, speedMult: 1.05, color: '#1F9D6D' };
    if (this.combo >= 2) return { grade: 'B', title: '渐入佳境', fireMult: 1.04, speedMult: 1.02, color: '#6A5B47' };
    return { grade: '', title: '', fireMult: 1.0, speedMult: 1.0, color: '#6A5B47' };
  }

  feedback(tier, worldPos, cam, opts = {}) {
    const { text = '', callout = '', color = '#FBF7EC', isCrit = false } = opts;
    if (tier === 'small') {
      this.addTrauma(0.11);
    } else if (tier === 'medium') {
      this.addTrauma(0.28);
      this.hitStop(0.042);
      this.punchZoom(0.032);
    } else if (tier === 'heavy') {
      this.addTrauma(0.46);
      this.hitStop(0.068);
      this.punchZoom(0.062);
      this.triggerScreenFlash(color, 0.18);
    } else if (tier === 'ultimate') {
      this.addTrauma(0.72);
      this.hitStop(0.095);
      this.punchZoom(0.105);
      this.triggerScreenFlash('#FFD166', 0.28);
    }

    if (worldPos && cam && (text || callout)) {
      this.spawnFloater(worldPos, cam, {
        text,
        callout,
        color,
        tier,
        isCrit: isCrit || tier === 'heavy' || tier === 'ultimate',
      });
    }
  }

  spawnFloater(worldPos, cam, { text = '', callout = '', color = '#FBF7EC', tier = 'small', isCrit = false } = {}) {
    if (this.floaters.length >= 24) {
      const oldest = this.floaters.shift();
      oldest?.el.remove();
    }

    const el = document.createElement('div');
    el.className = `pop-floater tier-${tier}${isCrit ? ' is-crit' : ''}`;
    el.style.setProperty('--pop-color', color);
    if (callout && text) {
      el.innerHTML = `<em class="pop-tag">${callout}</em><b>${text}</b>`;
    } else if (callout) {
      el.innerHTML = `<em class="pop-tag">${callout}</em>`;
    } else {
      el.innerHTML = `<b>${text}</b>`;
    }
    this.layer.appendChild(el);

    const item = {
      el,
      wx: worldPos.x + (Math.random() - 0.5) * 0.9,
      wy: (worldPos.y ?? 2.0) + Math.random() * 0.4,
      wz: worldPos.z,
      vy: tier === 'ultimate' ? 3.2 : isCrit ? 2.5 : 1.9,
      age: 0,
      life: tier === 'ultimate' ? 1.05 : isCrit ? 0.85 : 0.66,
    };
    this.floaters.push(item);
    this._projectFloater(item, cam);
  }

  _projectFloater(item, cam) {
    const p = cam.worldToScreen(item.wx, item.wy, item.wz);
    const shortLand = !cam.isPortrait && cam.viewH <= 440;
    const minY = shortLand ? 54 : cam.isPortrait ? 92 : 66;
    const maxY = shortLand ? cam.viewH - 44 : cam.viewH - 34;
    if (p.sx < 18 || p.sx > cam.viewW - 18 || p.sy < minY - 26 || p.sy > maxY + 24) {
      item.el.style.display = 'none';
      return;
    }
    item.el.style.display = '';
    const clampX = Math.max(46, Math.min(cam.viewW - 46, p.sx));
    const clampY = Math.max(minY, Math.min(maxY, p.sy));
    item.el.style.left = `${clampX.toFixed(1)}px`;
    item.el.style.top = `${clampY.toFixed(1)}px`;
  }

  step(rawDt, cam, isPlaying) {
    this.realElapsed += rawDt;

    // Real-time decay independent of hit-stop
    this.trauma = Math.max(0, this.trauma - 1.4 * rawDt);
    this.zoomPunch = Math.max(0, this.zoomPunch - 0.42 * rawDt);
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - 1.7 * rawDt);
      this.flashOverlay.style.opacity = this.flashAlpha.toFixed(3);
    }
    if (this.speedlinesTimer > 0) {
      this.speedlinesTimer = Math.max(0, this.speedlinesTimer - rawDt);
      this.speedlinesOverlay.style.opacity = ((this.speedlinesTimer / this.speedlinesMax) * 0.88).toFixed(3);
    }

    if (cam) {
      for (const f of this.floaters) {
        f.age += rawDt;
        f.wy += f.vy * rawDt;
        f.vy = Math.max(0.25, f.vy - 3.6 * rawDt);
        this._projectFloater(f, cam);
        const fadeStart = f.life * 0.62;
        if (f.age > fadeStart) {
          const alpha = Math.max(0, 1 - (f.age - fadeStart) / (f.life - fadeStart));
          f.el.style.opacity = alpha.toFixed(2);
        }
        if (f.age >= f.life) f.el.remove();
      }
      this.floaters = this.floaters.filter((f) => f.age < f.life);
    }

    if (!isPlaying) return 0;

    if (this.combo > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    if (this.hitstopRemaining > 0) {
      this.hitstopRemaining = Math.max(0, this.hitstopRemaining - rawDt);
      return 0;
    }

    return rawDt;
  }

  getCameraShakeOffset() {
    const shake = this.trauma * this.trauma;
    if (shake <= 0.0001) return { ox: 0, oz: 0, roll: 0 };
    const t = this.realElapsed;
    const ox = (Math.sin(t * 37.0) * 0.62 + Math.sin(t * 61.0) * 0.38) * 0.58 * shake;
    const oz = (Math.cos(t * 43.0) * 0.58 + Math.sin(t * 71.0) * 0.42) * 0.58 * shake;
    const roll = Math.sin(t * 53.0) * 0.018 * shake;
    return { ox, oz, roll };
  }
}
