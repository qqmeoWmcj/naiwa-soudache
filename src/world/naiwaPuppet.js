/**
 * Clean-room Hand-Inked Canvas 2D Entity & Prop Renderer for 《奶蛙异常区》
 * - Strictly enforces Milk Frog Iron Law: pear silhouette (#FFB608), cream belly (#F3E2C6),
 *   dark-brown hands (#5A4D3C) & webbed feet (#7A6647), #1BC173 green irises, #000000 black pupils,
 *   ZERO EYE WHITES!
 * - Renders 4 held weapons, 4 anomaly enemies, live Maoming taxis/cars, 4 map micro-stages
 *   (Arcade Shutter, Traffic Signal Poles, Floating Rubber Duck, Glitch Boba Vending Machine),
 *   3 tiers of loot chests + 404 Vault, 3 Extraction Zones, and comic combat FX.
 */

import { getSpriteImage } from './spriteCache.js';
import { getCharacterArtUrl, getSkinForCharacter } from '../config/characters.js';
import { renderInGameHero3D } from './hero3DRenderer.js';

const INK = '#231E16';

/**
 * Draw the hero character puppet (Naiwa Universe: Naiwa / Naishu / Naidan / Naikang)
 * powered by real 3D skeletal GLB animation + 360° orientation (with crisp .webp fallback).
 */
export function drawNaiwaPuppet(ctx, cam, p, elapsed, dt = 0.016) {
  const ground = cam.worldToScreen(p.x, 0, p.z);
  const pos = cam.worldToScreen(p.x, p.y || 0, p.z);
  const u = cam.zoom; // 1 meter in pixels
  const charId = p.charId || 'naiwa';
  const skinId = p.skinId || `${charId}_default`;
  const skin = getSkinForCharacter(charId, skinId);

  // Determine active signature emote state
  const activeEmote = (p.emoteTimer > 0 && p.emoteState)
    ? p.emoteState
    : p.laughTimer > 0
      ? 'laugh'
      : (p.idleSec > 3.4 && p.moveSpeed < 0.25 && !p.ultAirborne)
        ? 'think'
        : 'idle';

  ctx.save();

  // Thinking radar scan wave on ground (when player presses X!)
  if (p.thinkScanTimer > 0 && !cam.overviewMode) {
    const ratio = 1 - Math.max(0, Math.min(1, p.thinkScanTimer / 1.8));
    const r = u * (2.5 + ratio * 22);
    ctx.save();
    ctx.strokeStyle = charId === 'naikang' ? '#1BC173' : '#2487B5';
    ctx.lineWidth = 3 * (1 - ratio * 0.65);
    ctx.globalAlpha = 0.72 * (1 - ratio);
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, r, r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Real water ripples when wading in pools!
  if (p.inWater && !p.ultAirborne) {
    ctx.save();
    for (let k = 0; k < 2; k++) {
      const ph = (elapsed * 1.4 + k * 0.5) % 1;
      const rw = u * (1.2 + ph * 1.9);
      ctx.strokeStyle = 'rgba(251, 247, 236, 0.85)';
      ctx.lineWidth = Math.max(1.2, 2.6 * (1 - ph));
      ctx.globalAlpha = (1 - ph) * 0.85;
      ctx.beginPath();
      ctx.ellipse(ground.sx, ground.sy + u * 0.05, rw, rw * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Ground contact shadow (shrinks while leaping in Q Ultimate)
    const shadowScale = Math.max(0.35, 1 - (p.y || 0) * 0.08);
    ctx.fillStyle = 'rgba(35, 30, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy + u * 0.12, u * 1.25 * shadowScale, u * 0.66 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ultimate slam shock target ring while airborne
  if (p.ultAirborne) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, u * 6.2, u * 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Mosaic invisibility cloak alpha
  if (p.stealthTimer > 0) {
    ctx.globalAlpha = 0.45 + Math.sin(elapsed * 22) * 0.12;
  }

  // Aim direction on screen
  const aimPt = cam.worldToScreen(p.x + Math.cos(p.facing), 0, p.z + Math.sin(p.facing));
  const aimAng = Math.atan2(aimPt.sy - ground.sy, aimPt.sx - ground.sx);
  const flipX = Math.cos(aimAng) < -0.15 ? -1 : 1;

  // Try real-time rigged 3D skeletal GLB render first!
  const moving = (p.moveSpeed || 0) > 0.4;
  const hero3D = renderInGameHero3D(dt, {
    charId,
    skinId,
    facing: p.facing,
    moveSpeed: p.moveSpeed || 0,
    isMoving: moving,
    dashTimer: p.dashTimer || 0,
    attackAnim: p.attackAnim || 0,
    reloadTimer: p.reloadTimer || 0,
    inWater: Boolean(p.inWater && !p.ultAirborne),
    hitFlash: p.hitFlash || 0,
    ultAirborne: Boolean(p.ultAirborne),
    activeEmote,
    speedBoost: (p.speedBoostTimer || 0) > 0,
    weaponId: p.weapon?.id || null,
    weaponTierColor: p.weapon?.tierColor || '#2EE6A6',
    weaponSwapPop: p.weaponSwapPop || 0,
    slapCombo: p.slapCombo || 0,
  });

  // Walk bob ONLY applies to legacy 2D .webp fallback; 3D skeleton drives true gait & swim bobbing!
  let walkBob = hero3D
    ? (p.inWater && !p.ultAirborne ? Math.sin(elapsed * 5.2) * u * 0.09 - u * 0.36 : 0)
    : (moving ? Math.abs(Math.sin(elapsed * 14)) * u * 0.28 : Math.sin(elapsed * 3.4) * u * 0.06);
  let walkTilt = hero3D ? 0 : (moving ? Math.sin(elapsed * 14) * 0.095 : 0);
  let emoteSx = 1;
  let emoteSy = 1;

  if (!hero3D) {
    if (activeEmote === 'laugh') {
      walkBob += Math.abs(Math.sin(elapsed * 22)) * u * 0.22;
      walkTilt = Math.sin(elapsed * 18) * 0.12 - flipX * 0.06;
      emoteSx = 1 + Math.sin(elapsed * 22) * 0.09;
      emoteSy = 1 - Math.sin(elapsed * 22) * 0.07;
    } else if (activeEmote === 'think') {
      walkTilt = Math.sin(elapsed * 2.8) * 0.07 + flipX * 0.12;
    } else if (activeEmote === 'glimpse') {
      walkTilt = -flipX * 0.11;
      emoteSx = 1.07;
      emoteSy = 0.96;
    }
    if (p.inWater && !p.ultAirborne) {
      walkBob = Math.sin(elapsed * 5.2) * u * 0.12 - u * 0.42;
      walkTilt *= 0.6;
    }
  }

  const sx = (p.squashX || 1) * (p.parryFlash > 0 ? 1.24 : 1) * emoteSx;
  const sy = (p.squashY || 1) * (p.parryFlash > 0 ? 0.86 : 1) * emoteSy;

  // Subtle aim chevron on ground so shooting direction reads instantly
  if (!cam.overviewMode) {
    ctx.save();
    ctx.translate(ground.sx, ground.sy);
    ctx.rotate(aimAng);
    ctx.fillStyle = 'rgba(255, 182, 8, 0.78)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(u * 1.85, 0);
    ctx.lineTo(u * 1.4, -u * 0.38);
    ctx.lineTo(u * 1.4, u * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Bowling dash spin for Naidan (3D model handles its own 360° bone somersault in Dash clip!)
  const isBowlingDash = charId === 'naidan' && p.dashTimer > 0;
  const spinAng = (!hero3D && isBowlingDash) ? (0.19 - p.dashTimer) * 44 * flipX : 0;

  ctx.translate(pos.sx, pos.sy - walkBob);

  // Outer bubble shield (from drinking 冰镇快乐水)
  if (p.shieldTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 214, 245, 0.18)';
    ctx.strokeStyle = '#00C8EA';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -u * 1.55, u * 2.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Water submersion clipping mask (clips lower body cleanly below water line!)
  ctx.save();
  if (p.inWater && !p.ultAirborne) {
    ctx.beginPath();
    ctx.rect(-u * 4, -u * 5.2, u * 8, u * 4.42);
    ctx.clip();
  }

  ctx.save();
  if (hero3D) {
    ctx.scale(sx, sy);
    const drawSize = u * 5.63;
    ctx.drawImage(hero3D, -drawSize * 0.5, -drawSize * 0.707 + u * 0.08, drawSize, drawSize);
    if (p.hitFlash > 0 || p.parryFlash > 0) {
      ctx.save();
      ctx.strokeStyle = p.parryFlash > 0 ? '#FFD166' : '#FFFDF7';
      ctx.fillStyle = p.parryFlash > 0 ? 'rgba(255, 209, 102, 0.28)' : 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = Math.max(2, u * 0.16);
      ctx.beginPath();
      ctx.ellipse(0, -u * 1.45, u * 1.65, u * 1.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // 2D legacy sprite fallback permanently retired: only draw subtle energy placeholder if WebGL is reloading
    if (typeof window !== 'undefined') {
      window.__HERO3D_FALLBACK_FRAMES__ = (window.__HERO3D_FALLBACK_FRAMES__ || 0) + 1;
    }
    const pulse = 1 + Math.sin(elapsed * 9) * 0.08;
    ctx.fillStyle = 'rgba(255, 198, 52, 0.35)';
    ctx.strokeStyle = '#FFB608';
    ctx.lineWidth = Math.max(2, u * 0.14);
    ctx.beginPath();
    ctx.ellipse(0, -u * 1.25, u * 1.1 * pulse, u * 1.35 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // unrotate / unflip character
  ctx.restore(); // unclip water

  // Mini duck swim ring floating around waist while wading in pool!
  if (p.inWater && !p.ultAirborne) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.4, u * 0.13);
    ctx.fillStyle = '#FFD13B';
    ctx.beginPath();
    ctx.ellipse(0, -u * 0.58, u * 1.28, u * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#62BBD6';
    ctx.beginPath();
    ctx.ellipse(0, -u * 0.58, u * 0.72, u * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little duck beak knob on ring front
    ctx.fillStyle = '#F26B27';
    ctx.beginPath();
    ctx.ellipse(flipX * u * 1.25, -u * 0.65, u * 0.25, u * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Bowling ring aura for Naidan dash!
  if (isBowlingDash) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -u * 1.4, u * 1.9, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Belly parry golden burst halo
  if (p.parryFlash > 0) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, -u * 1.4, u * (1.8 + (0.28 - p.parryFlash) * 4.8), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Signature Comic Emote VFX overlays (Belly Laugh / Thinking / Dramatic Glimpse)
  if (!cam.overviewMode) {
    drawEmoteComicOverlay(ctx, u, activeEmote, flipX, elapsed, charId);
  }

  // Active Reload overhead bar (dynamic sweet-spot widened by mod_bolt_spring!)
  if (p.reloadTimer > 0 && p.reloadTotal > 0 && !cam.overviewMode) {
    const prog = Math.max(0, Math.min(1, 1 - p.reloadTimer / p.reloadTotal));
    const bonus = p.weapon?.mod?.sweetSpotBonus || 0;
    const swStart = Math.max(0.32, 0.48 - bonus * 0.5);
    const swEnd = Math.min(0.90, 0.78 + bonus * 0.5);
    const bw = u * 2.75;
    const bh = Math.max(6, u * 0.36);
    const bx = -bw * 0.5;
    const by = -u * 4.15;

    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 3);
    ctx.fill();
    ctx.stroke();

    // Golden Active Reload sweet-spot band
    ctx.fillStyle = p.reloadAttempted ? '#C9BFB0' : '#FFD166';
    ctx.fillRect(bx + bw * swStart, by + 1.2, bw * (swEnd - swStart), bh - 2.4);

    // Moving reload progress bar & crisp needle
    ctx.fillStyle = '#2487B5';
    ctx.fillRect(bx + 1.2, by + 1.2, Math.max(0, (bw - 2.4) * prog), bh - 2.4);
    ctx.fillStyle = '#D64538';
    ctx.fillRect(bx + bw * prog - 1.5, by - 2, 3, bh + 4);

    ctx.font = `900 ${Math.max(9, Math.round(u * 0.64))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = p.reloadAttempted ? '#D64538' : '#FFD166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    const rTxt = p.reloadAttempted ? '换弹中…' : '点开火完美换弹!';
    ctx.strokeText(rTxt, 0, by - 4);
    ctx.fillText(rTxt, 0, by - 4);
  } else if (p.overloadTimer > 0 && !cam.overviewMode) {
    const ovPct = Math.round((0.25 + (p.weapon?.mod?.overloadDmgBonus || 0)) * 100);
    ctx.font = `900 ${Math.max(9, Math.round(u * 0.64))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.strokeText(`过载弹夹 +${ovPct}%!`, 0, -u * 3.9);
    ctx.fillText(`过载弹夹 +${ovPct}%!`, 0, -u * 3.9);
  }

  ctx.restore();
}

function drawSkinOverlay(ctx, u, overlay, elapsed) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.4, u * 0.12);
  if (overlay === 'delivery_helmet') {
    ctx.fillStyle = '#FFD13B';
    ctx.beginPath();
    ctx.arc(0, -u * 2.95, u * 0.82, Math.PI, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D64538';
    ctx.beginPath();
    ctx.moveTo(0, -u * 3.78); ctx.lineTo(0, -u * 4.35); ctx.lineTo(u * 0.55, -u * 4.1); ctx.lineTo(0, -u * 3.85);
    ctx.fill(); ctx.stroke();
  } else if (overlay === 'gold_shades') {
    ctx.fillStyle = '#1C222D';
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = Math.max(1.6, u * 0.14);
    ctx.beginPath();
    ctx.roundRect(-u * 0.82, -u * 2.55, u * 0.72, u * 0.42, 3);
    ctx.roundRect(u * 0.1, -u * 2.55, u * 0.72, u * 0.42, 3);
    ctx.fill(); ctx.stroke();
  } else if (overlay === 'gold_crown') {
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(-u * 0.62, -u * 3.22);
    ctx.lineTo(-u * 0.74, -u * 3.92);
    ctx.lineTo(-u * 0.26, -u * 3.55);
    ctx.lineTo(0, -u * 4.05);
    ctx.lineTo(u * 0.26, -u * 3.55);
    ctx.lineTo(u * 0.74, -u * 3.92);
    ctx.lineTo(u * 0.62, -u * 3.22);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (overlay === 'tape_404') {
    ctx.rotate(-0.18);
    ctx.fillStyle = '#FFD13B';
    ctx.fillRect(-u * 1.05, -u * 2.35, u * 2.1, u * 0.44);
    ctx.strokeRect(-u * 1.05, -u * 2.35, u * 2.1, u * 0.44);
    ctx.fillStyle = '#D64538';
    ctx.font = `900 ${Math.max(8, Math.round(u * 0.34))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('404 禁碰', 0, -u * 2.02);
  } else if (overlay === 'soup_halo') {
    const bob = Math.sin(elapsed * 4.5) * u * 0.12;
    ctx.strokeStyle = '#1BC173';
    ctx.lineWidth = Math.max(2, u * 0.18);
    ctx.beginPath();
    ctx.ellipse(0, -u * 3.65 + bob, u * 0.92, u * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEmoteComicOverlay(ctx, u, emote, flipX, elapsed, charId) {
  if (emote === 'laugh') {
    ctx.save();
    const shake = Math.sin(elapsed * 26) * u * 0.14;
    ctx.font = `900 ${Math.max(11, Math.round(u * 0.85))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    const txt = charId === 'naishu' ? '吱吱哈哈!' : charId === 'naidan' ? '滚哈哈!' : '嘎嘎哈哈!!';
    ctx.strokeText(txt, shake, -u * 3.72);
    ctx.fillText(txt, shake, -u * 3.72);
    // Comic laugh bursts at sides
    ctx.strokeStyle = '#FF6B35';
    ctx.lineWidth = 2.2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * u * 1.75, -u * 2.8);
      ctx.lineTo(s * u * 2.25, -u * 3.15);
      ctx.moveTo(s * u * 1.85, -u * 2.2);
      ctx.lineTo(s * u * 2.38, -u * 2.32);
      ctx.stroke();
    }
    ctx.restore();
  } else if (emote === 'think') {
    ctx.save();
    const bob = Math.sin(elapsed * 4.2) * u * 0.14;
    const bx = flipX * u * 1.2;
    const by = -u * 3.85 + bob;
    // Thought bubble dots
    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(bx * 0.55, -u * 3.15, u * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx * 0.82, -u * 3.45, u * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Main cloud pill
    ctx.beginPath();
    ctx.roundRect(bx - u * 1.18, by - u * 0.55, u * 2.36, u * 0.96, u * 0.44);
    ctx.fill(); ctx.stroke();
    ctx.font = `900 ${Math.max(10, Math.round(u * 0.62))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2487B5';
    const dots = '.'.repeat((Math.floor(elapsed * 3) % 3) + 1);
    ctx.fillText(`??? 1KB${dots}`, bx, by + u * 0.14);
    ctx.restore();
  } else if (emote === 'glimpse') {
    ctx.save();
    const sx = flipX * u * 0.85;
    const sy = -u * 2.65;
    const pulse = 1 + Math.sin(elapsed * 28) * 0.24;
    ctx.translate(sx, sy);
    ctx.scale(pulse, pulse);
    // Crisp anime "DING!" diagonal 4-point gleam star!
    ctx.fillStyle = '#FFF9C4';
    ctx.strokeStyle = '#E03E73';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? u * 1.15 : u * 0.22;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 ${Math.max(11, Math.round(u * 0.78))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FF3B7F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeText('叮! 惊鸿一瞥', 0, -u * 1.18);
    ctx.fillText('叮! 惊鸿一瞥', 0, -u * 1.18);
    ctx.restore();
  }
}

function drawFallbackVectorFrog(ctx, u, p, elapsed, moving) {
  const inkW = Math.max(1.6, u * 0.15);
  const stride = moving ? Math.sin(elapsed * 14) * u * 0.28 : 0;
  ctx.fillStyle = '#7A6647';
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.ellipse(-u * 0.52 + stride * 0.5, -u * 0.12, u * 0.45, u * 0.22, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(u * 0.52 - stride * 0.5, -u * 0.12, u * 0.45, u * 0.22, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = p.hitFlash > 0 ? '#FFF6D6' : '#FFB608';
  ctx.beginPath();
  ctx.moveTo(0, -u * 3.1);
  ctx.bezierCurveTo(u * 0.82, -u * 3.1, u * 1.05, -u * 2.35, u * 1.22, -u * 1.75);
  ctx.bezierCurveTo(u * 1.54, -u * 1.05, u * 1.48, -u * 0.22, 0, -u * 0.2);
  ctx.bezierCurveTo(-u * 1.48, -u * 0.22, -u * 1.54, -u * 1.05, -u * 1.22, -u * 1.75);
  ctx.bezierCurveTo(-u * 1.05, -u * 2.35, -u * 0.82, -u * 3.1, 0, -u * 3.1);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#F3E2C6';
  ctx.beginPath(); ctx.ellipse(u * 0.1, -u * 1.22, u * 0.84, u * 0.74, 0, 0, Math.PI * 2); ctx.fill();

  const eyeY = -u * 2.48;
  for (const ex of [-u * 0.36, u * 0.46]) {
    ctx.fillStyle = '#1BC173';
    ctx.beginPath(); ctx.arc(ex, eyeY, u * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(ex + u * 0.06, eyeY, u * 0.16, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHeldWeapon(ctx, u, aimAng, weapon, attackAnim, swapPop = 0) {
  if (!weapon) return;
  ctx.save();
  ctx.translate(0, -u * 1.38);
  ctx.rotate(aimAng);
  const flipGun = Math.cos(aimAng) < -0.05;
  if (flipGun) ctx.scale(1, -1);
  if (swapPop > 0.01) {
    const sc = 1 + Math.sin(swapPop * Math.PI) * 0.34;
    ctx.scale(sc, sc);
  }
  const recoil = attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * u * 0.36 : 0;
  const wpSprite = getSpriteImage(`./assets/art/${weapon.id}.webp`);
  if (wpSprite) {
    if (weapon.id === 'mega_slap') {
      const swing = attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 1.45 - 0.35 : -0.35;
      ctx.rotate(swing);
    }
    const sz = u * (weapon.id === 'mega_slap' ? 2.15 : 2.05);
    ctx.drawImage(wpSprite, u * 0.55 - recoil, -sz * 0.5, sz, sz);
    ctx.restore();
    return;
  }

  const inkW = Math.max(1.2, u * 0.11);
  const tierAccent = weapon.tierColor || '#2EE6A6';
  if (weapon.id === 'bubble_pistol') {
    ctx.translate(u * 1.15 - recoil, 0);
    ctx.fillStyle = '#00D8F5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.roundRect(-u * 0.2, -u * 0.22, u * 0.92, u * 0.44, u * 0.14);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = tierAccent;
    ctx.beginPath();
    ctx.arc(u * 0.24, -u * 0.26, u * 0.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFAE8';
    ctx.beginPath();
    ctx.ellipse(u * 0.78, 0, u * 0.14, u * 0.28, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (weapon.id === 'mega_slap') {
    const swing = attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 1.35 - 0.4 : -0.35;
    ctx.rotate(swing);
    ctx.translate(u * 1.05, 0);
    ctx.fillStyle = '#534E6E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.roundRect(-u * 0.35, -u * 0.14, u * 0.65, u * 0.28, u * 0.08);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = weapon.tier === 'legendary' ? '#FFD166' : '#FFB608';
    ctx.beginPath();
    ctx.roundRect(u * 0.2, -u * 0.46, u * 0.78, u * 0.92, u * 0.26);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = tierAccent;
    ctx.beginPath();
    ctx.arc(u * 0.56, 0, u * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (weapon.id === 'glitch_beam') {
    ctx.translate(u * 1.0 - recoil * 1.1, 0);
    ctx.fillStyle = '#FF3B7F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.roundRect(-u * 0.25, -u * 0.24, u * 1.18, u * 0.48, u * 0.16);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#00E5FF';
    ctx.fillRect(u * 0.16, -u * 0.26, u * 0.18, u * 0.52);
    ctx.fillStyle = tierAccent;
    ctx.fillRect(u * 0.54, -u * 0.26, u * 0.18, u * 0.52);
  } else if (weapon.id === 'lychee_mortar') {
    ctx.translate(u * 1.0 - recoil * 1.25, 0);
    ctx.fillStyle = '#D64538';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.roundRect(-u * 0.22, -u * 0.3, u * 1.05, u * 0.6, u * 0.18);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F6C647';
    ctx.fillRect(u * 0.12, -u * 0.3, u * 0.18, u * 0.6);
    ctx.fillStyle = tierAccent;
    ctx.beginPath();
    ctx.arc(u * 0.78, 0, u * 0.26, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw any of the 4 anomaly enemies with telegraph rings, parry gold halos, wet/stun icons & HP bar.
 */
export function drawEnemy(ctx, cam, e, elapsed) {
  const ground = cam.worldToScreen(e.x, 0, e.z);
  const u = cam.zoom;
  if (ground.sx < -120 || ground.sx > cam.viewW + 120 || ground.sy < -120 || ground.sy > cam.viewH + 120) return;

  ctx.save();

  // 0. 403 Shield Guard Bull-Charge red warning lane preview on ground
  if (e.kind === 'shield' && e.chargeWindup > 0) {
    const endPt = cam.worldToScreen(e.x + (e.chargeDx || 0) * 9.5, 0.05, e.z + (e.chargeDz || 0) * 9.5);
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 60, 49, 0.85)';
    ctx.lineWidth = Math.max(10, u * 1.45);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.28 + Math.sin(elapsed * 24) * 0.12;
    ctx.beginPath();
    ctx.moveTo(ground.sx, ground.sy);
    ctx.lineTo(endPt.sx, endPt.sy);
    ctx.stroke();
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Telegraph warning ring & golden PARRY window halo
  if (e.telegraph > 0) {
    const ratio = Math.max(0, Math.min(1, e.telegraph / e.telegraphMax));
    const rad = (e.elite ? 4.0 : 2.9) * u;
    ctx.fillStyle = e.parryable ? 'rgba(255, 209, 102, 0.24)' : 'rgba(214, 69, 56, 0.18)';
    ctx.strokeStyle = e.parryable ? '#FFD166' : '#E03C31';
    ctx.lineWidth = e.parryable ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, rad * (1 - ratio * 0.35), rad * 0.56 * (1 - ratio * 0.35), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (e.parryable) {
      const hintTxt = e.thirdClapWindup ? '拍掌/空格打断!' : '空格弹反!';
      ctx.font = `900 ${Math.max(10, Math.round(u * 0.78))}px "PingFang SC", sans-serif`;
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.strokeText(hintTxt, ground.sx, ground.sy - u * (e.elite ? 4.4 : 3.2));
      ctx.fillText(hintTxt, ground.sx, ground.sy - u * (e.elite ? 4.4 : 3.2));
    }
  }

  // Contact shadow & enrage / healer shield / auto-lock / wet auras
  const scale = e.elite ? 1.44 : e.isClone ? 1.24 : e.isMini ? 0.68 : 1.0;
  if (e.isLockedTarget) {
    const lockPulse = 1 + Math.sin(elapsed * 8.5) * 0.08;
    const rx = u * 1.42 * scale * lockPulse;
    const ry = u * 0.78 * scale * lockPulse;
    ctx.save();
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -elapsed * 22;
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy + u * 0.06, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (e.wetTimer > 0) {
    ctx.strokeStyle = '#00C8EA';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy + u * 0.08, u * 1.18 * scale, u * 0.6 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (e.enragedTimer > 0 || e.bossPhase2) {
    ctx.strokeStyle = '#E03C31';
    ctx.fillStyle = 'rgba(224, 60, 49, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, u * 1.45 * scale, u * 0.76 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(35, 30, 22, 0.26)';
  ctx.beginPath();
  ctx.ellipse(ground.sx, ground.sy + u * 0.08, u * 1.05 * scale, u * 0.52 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const hop = e.stunTimer > 0 ? 0 : Math.abs(Math.sin(elapsed * (e.stolenItem ? 15 : 8.5) + e.id * 1.7)) * u * (e.stolenItem ? 0.34 : 0.2);
  ctx.translate(ground.sx, ground.sy - hop);
  const hitScaleX = e.hitFlash > 0 ? 1.13 : 1;
  const hitScaleY = e.hitFlash > 0 ? 0.88 : 1;
  ctx.scale(scale * hitScaleX, scale * hitScaleY);

  const inkW = Math.max(1.4, u * 0.13);
  const flash = e.hitFlash > 0;
  const facePt = cam.worldToScreen(e.x + Math.cos(e.facing || 0), 0, e.z + Math.sin(e.facing || 0));
  const flipX = facePt.sx < ground.sx - 1.5 ? -1 : 1;

  const isActionPose = e.telegraph > 0
    || (e.attackPoseTimer || 0) > 0
    || (e.chargeWindup || 0) > 0
    || (e.chargeTimer || 0) > 0
    || (e.sniperLockTimer || 0) > 0
    || (e.burstLeft || 0) > 0
    || Boolean(e.stolenItem)
    || (e.embarrassedTimer || 0) > 0
    || (e.bossPhase2 && Math.sin(elapsed * 8) > 0);
  const spr = getSpriteImage(`./assets/art/enemy_${e.kind}_${isActionPose ? 'action' : 'idle'}.webp`)
    || getSpriteImage(`./assets/art/enemy_${e.kind}_idle.webp`);

  if (spr) {
    ctx.save();
    if (e.isClone) ctx.globalAlpha = 0.74 + Math.sin(elapsed * 18 + e.id) * 0.12;
    ctx.scale(flipX, 1);
    const drawSz = u * (e.kind === 'enforcer' || e.kind === 'stitch_king' ? 3.25 : 2.95);
    ctx.drawImage(spr, -drawSz * 0.5, -drawSz * 0.89, drawSz, drawSz);
    if (flash) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.62;
      ctx.drawImage(spr, -drawSz * 0.5, -drawSz * 0.89, drawSz, drawSz);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = flash ? '#FFFFFF' : '#FF8254';
    ctx.strokeStyle = INK;
    ctx.lineWidth = inkW;
    ctx.beginPath();
    ctx.arc(0, -u * 1.1, u * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Healer green protective shell on buffed enemies
  if (e.healShieldTimer > 0) {
    ctx.strokeStyle = '#2EE6A6';
    ctx.fillStyle = 'rgba(46, 230, 166, 0.14)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -u * 1.25, u * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Bubble stack orbs orbiting enemy (4-stack 啵啵破防 indicator!)
  if (e.bubbleStacks > 0) {
    for (let s = 0; s < e.bubbleStacks; s++) {
      const a = elapsed * 4.5 + (s * Math.PI * 2) / e.bubbleStacks;
      const bx = Math.cos(a) * u * 1.15;
      const by = -u * 1.2 + Math.sin(a) * u * 0.44;
      ctx.fillStyle = 'rgba(0, 229, 255, 0.82)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bx, by, u * 0.22, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // Stunned spinning stars
  if (e.stunTimer > 0) {
    for (let s = 0; s < 3; s++) {
      const a = elapsed * 6.5 + (s * Math.PI * 2) / 3;
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * u * 0.68, -u * 2.55 + Math.sin(a) * u * 0.24, u * 0.16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // ---- M2 Special Counterplay Status Badges ----
  ctx.textAlign = 'center';
  // 1) Possum Thief stolen loot逃跑倒计时
  if (e.kind === 'popup' && e.stolenItem) {
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.font = `900 ${Math.max(9, Math.round(u * 0.62))}px "PingFang SC", sans-serif`;
    const tag = `偷走【${e.stolenItem.name}】${Math.max(0, e.fleeTimer).toFixed(1)}s`;
    ctx.strokeText(tag, 0, -u * 2.95);
    ctx.fillText(tag, 0, -u * 2.95);
  }
  // 2) Luffa Aunt soup pot durability bar / broken tag
  if (e.kind === 'healer' && e.potMaxHp > 0) {
    if (e.potBroken) {
      ctx.font = `900 ${Math.max(8, Math.round(u * 0.56))}px "PingFang SC", sans-serif`;
      ctx.fillStyle = '#A6FFE0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.strokeText('汤锅已碎', 0, -u * 2.8);
      ctx.fillText('汤锅已碎', 0, -u * 2.8);
    } else if (e.potHp < e.potMaxHp) {
      const pw = u * 1.2;
      const py = -u * 2.84;
      ctx.fillStyle = '#143828';
      ctx.fillRect(-pw * 0.5, py, pw, Math.max(4, u * 0.16));
      ctx.fillStyle = '#2EE6A6';
      ctx.fillRect(-pw * 0.5 + 1, py + 1, (pw - 2) * Math.max(0, e.potHp / e.potMaxHp), Math.max(2, u * 0.16 - 2));
    }
  }
  // 3) Clapper 3-clap pips + 社死易伤 blush badge
  if (e.kind === 'clock') {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = c < (e.clapCount || 0) ? '#FFD166' : 'rgba(35,30,22,0.35)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc((c - 1) * u * 0.34, -u * 2.78, u * 0.13, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    if (e.embarrassedTimer > 0) {
      ctx.fillStyle = '#FF8FA8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.font = `900 ${Math.max(8, Math.round(u * 0.60))}px "PingFang SC", sans-serif`;
      ctx.strokeText('社死易伤×1.6!', 0, -u * 3.12);
      ctx.fillText('社死易伤×1.6!', 0, -u * 3.12);
    }
  }
  // 4) Shield Guard 403 broken / bull-charge warning
  if (e.kind === 'shield' && e.shieldBrokenTimer > 0) {
    ctx.fillStyle = '#8BF3FF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.font = `900 ${Math.max(8, Math.round(u * 0.58))}px "PingFang SC", sans-serif`;
    ctx.strokeText('盾碎破防!', 0, -u * 2.86);
    ctx.fillText('盾碎破防!', 0, -u * 2.86);
  }
  // 5) Stitch King real-body subtle Pirated Watermark tell!
  if (e.kind === 'stitch_king' && !e.isClone && e.hasWatermarkTell) {
    ctx.save();
    ctx.globalAlpha = 0.72 + Math.sin(elapsed * 16) * 0.25;
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(255, 250, 232, 0.88)';
    ctx.strokeStyle = '#D64538';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-u * 0.88, -u * 3.2, u * 1.76, u * 0.42, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D64538';
    ctx.font = `900 ${Math.max(8, Math.round(u * 0.34))}px "PingFang SC", sans-serif`;
    ctx.fillText('盗版水印·真身', 0, -u * 2.88);
    ctx.restore();
  }

  // Compact HP bar above enemy
  if (e.hp < e.maxHp || e.elite) {
    const bw = u * (e.elite ? 1.9 : 1.35);
    const bh = Math.max(4, u * 0.22);
    const bx = -bw * 0.5;
    const by = -u * (e.elite ? 2.85 : 2.55);
    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.elite ? '#D62839' : e.isClone ? '#8965F5' : '#E55B3C';
    ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), bh - 2);
    ctx.strokeRect(bx, by, bw, bh);
  }

  ctx.restore();
}

/**
 * Draw live hand-inked miniature vehicles on 油城十路 (Maoming green-roof taxis, sedans, vans, scooters).
 */
export function drawVehicle(ctx, cam, v, mode) {
  const p = cam.worldToScreen(v.x, 0, v.z);
  const u = cam.zoom;
  if (p.sx < -90 || p.sx > cam.viewW + 90 || p.sy < -60 || p.sy > cam.viewH + 60) return;

  const isNight = mode === 'nianli';
  const len = (v.kind === 'van' ? 4.4 : v.kind === 'scooter' ? 1.8 : 3.6) * u;
  const h = (v.kind === 'van' ? 1.7 : v.kind === 'scooter' ? 1.05 : 1.35) * u;

  ctx.save();
  ctx.translate(p.sx, p.sy);
  // Align slightly with 油城十路 isometric road angle (-13.5 deg)
  ctx.rotate(-0.235);
  if (v.dir < 0) ctx.scale(-1, 1);

  // Ground shadow
  ctx.fillStyle = 'rgba(35,30,22,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, u * 0.14, len * 0.54, u * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Headlight cone at night or Turbo boost flame
  if (isNight || v.turbo) {
    const grd = ctx.createLinearGradient(len * 0.45, -h * 0.3, len * 1.4, -h * 0.3);
    grd.addColorStop(0, v.turbo ? 'rgba(255, 196, 54, 0.55)' : 'rgba(255, 240, 175, 0.42)');
    grd.addColorStop(1, 'rgba(255, 240, 175, 0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(len * 0.45, -h * 0.45);
    ctx.lineTo(len * 1.45, -h * 0.9);
    ctx.lineTo(len * 1.45, h * 0.15);
    ctx.lineTo(len * 0.45, -h * 0.1);
    ctx.closePath();
    ctx.fill();
  }

  // Body color (Maoming taxis = iconic emerald-green lower body + warm yellow roof!)
  const bodyColor = v.kind === 'taxi' ? '#1E9B6B' : v.color;
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.2, u * 0.11);
  ctx.beginPath();
  ctx.roundRect(-len * 0.48, -h * 0.72, len * 0.96, h * 0.62, u * 0.22);
  ctx.fill();
  ctx.stroke();

  if (v.kind !== 'scooter') {
    // Cabin roof
    ctx.fillStyle = v.kind === 'taxi' ? '#F6D365' : '#FBF7EC';
    ctx.beginPath();
    ctx.roundRect(-len * 0.28, -h * 1.15, len * 0.56, h * 0.48, u * 0.18);
    ctx.fill();
    ctx.stroke();
    // Windshield
    ctx.fillStyle = isNight ? '#FFE599' : '#85C4D6';
    ctx.fillRect(len * 0.04, -h * 1.05, len * 0.19, h * 0.3);
  }

  // Wheels
  ctx.fillStyle = '#2B2723';
  for (const wx of [-len * 0.28, len * 0.28]) {
    ctx.beginPath();
    ctx.arc(wx, -u * 0.08, u * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brake tail-light when stopped at red signal
  if (v.braking) {
    ctx.fillStyle = '#FF3838';
    ctx.beginPath();
    ctx.arc(-len * 0.48, -h * 0.42, u * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw loot chest / 404 Golden Vault / Nianli Festival Chest with animated glow & world-space progress ring.
 */
export function drawChest(ctx, cam, ch, elapsed, isTarget, progress) {
  const p = cam.worldToScreen(ch.x, 0, ch.z);
  const u = cam.zoom;
  if (p.sx < -60 || p.sx > cam.viewW + 60 || p.sy < -60 || p.sy > cam.viewH + 60) return;

  const isVault = ch.tier === 'vault' || ch.tier === 'nianli_vault';
  const isHigh = ch.tier === 'high';
  const w = (isVault ? 2.1 : isHigh ? 1.7 : 1.45) * u;
  const h = (isVault ? 1.7 : isHigh ? 1.3 : 1.1) * u;

  ctx.save();
  ctx.translate(p.sx, p.sy);

  // Shadow
  ctx.fillStyle = 'rgba(35,30,22,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, u * 0.12, w * 0.65, u * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Unopened rarity aura pulse (extra water bubbles for underwater chests!)
  if (!ch.opened) {
    const pulse = 0.65 + Math.sin(elapsed * 4.5 + ch.x) * 0.35;
    const glowCol = ch.underwater ? '#00E5FF' : isVault ? '#FFD166' : isHigh ? '#B57CFF' : '#2EE6A6';
    ctx.strokeStyle = glowCol;
    ctx.globalAlpha = isTarget ? 0.95 : 0.48 * pulse;
    ctx.lineWidth = isTarget ? 2.8 : 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.85, u * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (ch.underwater) {
      ctx.fillStyle = '#B8F7FF';
      for (let b = 0; b < 3; b++) {
        const rise = ((elapsed * 1.2 + b * 0.33) % 1);
        ctx.globalAlpha = (1 - rise) * 0.85;
        ctx.beginPath();
        ctx.arc((b - 1) * u * 0.45, -h * (0.6 + rise * 1.2), u * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Chest body (physically jiggles faster while rummaging!)
  const isRummaging = isTarget && progress > 0.02 && !ch.opened;
  if (isRummaging) {
    const freq = 28 + progress * 34;
    const amp = (0.06 + progress * 0.14) * u;
    ctx.translate(Math.sin(elapsed * freq) * amp, -Math.abs(Math.cos(elapsed * freq * 0.5)) * amp * 0.6);
    ctx.rotate(Math.sin(elapsed * freq * 0.8) * (0.05 + progress * 0.07));
  }

  const bodyCol = ch.opened
    ? '#B7AEA0'
    : ch.tier === 'nianli_vault'
      ? '#D6382E'
      : isVault
        ? '#E5A218'
        : isHigh
          ? '#7B56D9'
          : '#3F8E6E';

  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.3, u * 0.12);
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.85, w, h * 0.85, u * 0.18);
  ctx.fill();
  ctx.stroke();

  // Lid (tilted open if looted, rattles slightly open while rummaging)
  ctx.save();
  if (ch.opened) {
    ctx.translate(0, -h * 0.95);
    ctx.rotate(-0.35);
    ctx.translate(0, h * 0.95);
  } else if (isRummaging) {
    ctx.translate(0, -h * 0.95);
    ctx.rotate(-Math.abs(Math.sin(elapsed * 22)) * (0.08 + progress * 0.16));
    ctx.translate(0, h * 0.95);
  }
  ctx.fillStyle = ch.opened ? '#9E9689' : isVault ? '#FFD166' : isHigh ? '#A988FA' : '#65B594';
  ctx.beginPath();
  ctx.roundRect(-w * 0.54, -h * 1.15, w * 1.08, h * 0.38, u * 0.16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Lock clasp
  if (!ch.opened) {
    ctx.fillStyle = isVault ? '#231E16' : '#FFD166';
    ctx.beginPath();
    ctx.roundRect(-w * 0.12, -h * 0.68, w * 0.24, h * 0.28, 2);
    ctx.fill();
    ctx.stroke();
  }

  // World-space search progress ring
  if (isTarget && progress > 0 && !ch.opened) {
    ctx.strokeStyle = '#FBF7EC';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, -h * 1.55, u * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isVault ? '#FFD166' : isHigh ? '#B57CFF' : '#1F9D6D';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -h * 1.55, u * 0.88, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
    ctx.stroke();
  } else if (!ch.opened && !cam.overviewMode && (isTarget || isVault || ch.underwater)) {
    const label = ch.tier === 'nianli_vault' ? '蹦迪大金箱' : isVault ? '404摸鱼金库' : ch.underwater ? '水下防水箱' : isHigh ? '高价箱' : '物资箱';
    ctx.font = `800 ${Math.max(9, Math.round(u * 0.72))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.strokeText(label, 0, -h * 1.38);
    ctx.fillText(label, 0, -h * 1.38);
  }

  ctx.restore();
}

/**
 * Draw all 4 interactive Map Micro-Stages:
 * 1) Arcade Iron Shutter + Keypad
 * 2) Traffic Signal Control Poles
 * 3) Floating Giant Rubber Duck + Pool Buoy Switch + Glitch Boba Vending Machine
 */
export function drawMicroStageProps(ctx, cam, ms, elapsed, isTouch = false) {
  const u = cam.zoom;

  // --- Micro-Stage 1: Arcade Shutter Keypad ---
  {
    const sh = ms.shutter;
    const p = cam.worldToScreen(sh.x, 0, sh.z);
    if (p.sx > -80 && p.sx < cam.viewW + 80 && p.sy > -80 && p.sy < cam.viewH + 80) {
      ctx.save();
      ctx.translate(p.sx, p.sy);
      // Shutter gate panel in front of South-East vault house
      const gw = u * 3.2;
      const gh = (sh.opened ? 0.65 : 2.7) * u;
      ctx.fillStyle = sh.opened ? '#3B424A' : '#96A0AA';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-gw * 0.5, -u * 2.8, gw, gh, 3);
      ctx.fill();
      ctx.stroke();
      if (!sh.opened) {
        // Horizontal shutter slats
        ctx.strokeStyle = 'rgba(35,30,22,0.35)';
        ctx.lineWidth = 1;
        for (let y = -u * 2.4; y < -u * 0.3; y += u * 0.42) {
          ctx.beginPath(); ctx.moveTo(-gw * 0.48, y); ctx.lineTo(gw * 0.48, y); ctx.stroke();
        }
        // Pulsing red/green keypad box
        const blink = Math.sin(elapsed * 6) > 0 ? '#FF4B4B' : '#FFD166';
        ctx.fillStyle = blink;
        ctx.strokeStyle = INK;
        ctx.beginPath();
        ctx.roundRect(gw * 0.55, -u * 1.6, u * 0.6, u * 0.85, 2);
        ctx.fill(); ctx.stroke();

        if (!cam.overviewMode) {
          ctx.font = `800 ${Math.max(9, Math.round(u * 0.68))}px "PingFang SC", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FBF7EC';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          // Draw cleanly below the shutter entrance so it never overlaps the 404秘库 wall signboard above
          const shTxt = isTouch ? `卷帘暗库 (拍${sh.hitsLeft}下/长按开)` : `卷帘暗库 (拍${sh.hitsLeft}下/E破解)`;
          ctx.strokeText(shTxt, 0, u * 0.95);
          ctx.fillText(shTxt, 0, u * 0.95);
        }
      }
      ctx.restore();
    }
  }

  // --- Micro-Stage 2: Crosswalk Traffic Signal Control Poles ---
  for (const pole of ms.trafficPoles) {
    const p = cam.worldToScreen(pole.x, 0, pole.z);
    if (p.sx < -60 || p.sx > cam.viewW + 60 || p.sy < -60 || p.sy > cam.viewH + 60) continue;
    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.strokeStyle = '#4A4E57';
    ctx.lineWidth = Math.max(2.4, u * 0.22);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -u * 3.1); ctx.stroke();

    ctx.fillStyle = '#2B2E36';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-u * 0.38, -u * 3.6, u * 0.76, u * 1.5, 4);
    ctx.fill(); ctx.stroke();

    const sig = ms.trafficMode; // 'normal' | 'turbo' | 'stop'
    const lights = [
      { y: -u * 3.25, active: sig === 'stop', col: '#FF3B3B' },
      { y: -u * 2.85, active: sig === 'normal', col: '#FFD166' },
      { y: -u * 2.45, active: sig === 'turbo', col: '#2EE6A6' },
    ];
    for (const l of lights) {
      ctx.fillStyle = l.active ? l.col : '#4A4E57';
      ctx.beginPath();
      ctx.arc(0, l.y, u * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!cam.overviewMode) {
      const txt = sig === 'turbo' ? '狂飙撞怪!' : sig === 'stop' ? '红灯停流' : isTouch ? '点按控红绿灯' : 'E 控红绿灯';
      ctx.font = `800 ${Math.max(9, Math.round(u * 0.65))}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = sig === 'turbo' ? '#2EE6A6' : sig === 'stop' ? '#FF7D7D' : '#FBF7EC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.strokeText(txt, 0, -u * 3.9);
      ctx.fillText(txt, 0, -u * 3.9);
    }
    ctx.restore();
  }

  // --- Micro-Stage 3A: Floating Giant Rubber Duck + Pool Buoy Switch ---
  {
    const duck = ms.duck;
    const dp = cam.worldToScreen(duck.x, 0.25 + Math.sin(elapsed * 3.5) * 0.14, duck.z);
    if (dp.sx > -70 && dp.sx < cam.viewW + 70 && dp.sy > -70 && dp.sy < cam.viewH + 70) {
      ctx.save();
      ctx.translate(dp.sx, dp.sy);
      // Water ripple around duck
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, u * 0.2, u * 1.45, u * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Duck body
      ctx.fillStyle = '#FFD13B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -u * 0.25, u * 1.05, u * 0.7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Duck head
      ctx.beginPath();
      ctx.arc(u * 0.62, -u * 0.92, u * 0.52, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Orange beak
      ctx.fillStyle = '#F26B27';
      ctx.beginPath();
      ctx.ellipse(u * 1.12, -u * 0.85, u * 0.28, u * 0.16, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Eye
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(u * 0.76, -u * 1.0, u * 0.1, 0, Math.PI * 2); ctx.fill();

      // Gleaming purple supply box riding on duck's back
      if (!duck.claimed) {
        ctx.fillStyle = '#9D6DF5';
        ctx.beginPath();
        ctx.roundRect(-u * 0.52, -u * 1.2, u * 0.76, u * 0.65, 3);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD166';
        ctx.fillRect(-u * 0.2, -u * 1.2, u * 0.14, u * 0.65);
      }
      ctx.restore();
    }

    // Buoy switch on poolside deck
    if (!duck.claimed) {
      const bp = cam.worldToScreen(duck.switchX, 0, duck.switchZ);
      ctx.save();
      ctx.translate(bp.sx, bp.sy);
      ctx.fillStyle = duck.summoned ? '#2EE6A6' : '#FF7E4F';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -u * 0.6, u * 0.52, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (!cam.overviewMode) {
        ctx.font = `800 ${Math.max(9, Math.round(u * 0.65))}px "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FBF7EC';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        const bText = isTouch
          ? (duck.docked ? '点按领紫箱!' : duck.summoned ? '小黄鸭游来中…' : '点按召鸭浮标')
          : (duck.docked ? 'E 领鸭背紫箱!' : duck.summoned ? '小黄鸭游来中…' : 'E 召鸭浮标');
        ctx.strokeText(bText, 0, -u * 1.45);
        ctx.fillText(bText, 0, -u * 1.45);
      }
      ctx.restore();
    }
  }

  // --- Micro-Stage 3B: Glitch Boba Vending Machine ---
  {
    const vm = ms.vending;
    const p = cam.worldToScreen(vm.x, 0, vm.z);
    if (p.sx > -70 && p.sx < cam.viewW + 70 && p.sy > -70 && p.sy < cam.viewH + 70) {
      ctx.save();
      const wobble = vm.shakeTimer > 0 ? Math.sin(elapsed * 55) * u * 0.18 : 0;
      ctx.translate(p.sx + wobble, p.sy);
      ctx.fillStyle = 'rgba(35,30,22,0.22)';
      ctx.beginPath(); ctx.ellipse(0, u * 0.12, u * 1.1, u * 0.5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = vm.usesLeft > 0 ? '#FF5E8A' : '#8E8A84';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-u * 0.9, -u * 2.5, u * 1.8, u * 2.5, u * 0.22);
      ctx.fill(); ctx.stroke();

      // Glass display window
      ctx.fillStyle = '#C8F4FF';
      ctx.fillRect(-u * 0.68, -u * 2.2, u * 1.36, u * 1.15);
      ctx.strokeRect(-u * 0.68, -u * 2.2, u * 1.36, u * 1.15);

      // Little colored bottles inside
      const bCols = ['#FFD166', '#2EE6A6', '#00E5FF', '#B57CFF'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = bCols[i];
        ctx.fillRect(-u * 0.56 + i * u * 0.3, -u * 1.55, u * 0.22, u * 0.42);
      }

      if (vm.usesLeft > 0 && !cam.overviewMode) {
        ctx.font = `800 ${Math.max(9, Math.round(u * 0.68))}px "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFF5CC';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.strokeText(`故障贩卖机 (${vm.usesLeft})`, 0, -u * 2.85);
        ctx.fillText(`故障贩卖机 (${vm.usesLeft})`, 0, -u * 2.85);
      }
      ctx.restore();
    }
  }
}

/**
 * Draw the 3 Extraction Zones (Bus Stop, Secret Alley, East Time-Space Gate) with live unlock countdown & pulse!
 */
export function drawExtractionZone(ctx, cam, ex, elapsed, runElapsed, keycards, isActive, progress) {
  const p = cam.worldToScreen(ex.x, 0, ex.z);
  const u = cam.zoom;
  const unlocked = runElapsed >= ex.unlockAtElapsed || (ex.earlyUnlockWithKeycard && keycards > 0);
  const r = ex.radius * u;

  ctx.save();
  ctx.translate(p.sx, p.sy);

  // Outer rotating dashed ring
  const pulse = 0.85 + Math.sin(elapsed * 4) * 0.15;
  ctx.fillStyle = unlocked
    ? (isActive ? 'rgba(46, 230, 166, 0.26)' : 'rgba(255, 209, 102, 0.16)')
    : 'rgba(130, 130, 130, 0.12)';
  ctx.strokeStyle = unlocked ? ex.color : '#8E887F';
  ctx.lineWidth = isActive ? 3.4 : 2.2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * pulse, r * 0.56 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  // Extraction progress fill arc
  if (isActive && progress > 0) {
    ctx.strokeStyle = '#1F9D6D';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.78, r * 0.44, 0, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
    ctx.stroke();
  }

  // Distinct landmark totem per extraction point
  if (ex.id === 'bus_stop') {
    // Bus shelter canopy + stop pole
    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-u * 1.4, -u * 2.5, u * 2.8, u * 0.55, 3);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1F9D6D';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-u * 1.1, 0); ctx.lineTo(-u * 1.1, -u * 2.0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(u * 1.1, 0); ctx.lineTo(u * 1.1, -u * 2.0); ctx.stroke();
  } else if (ex.id === 'east_gate') {
    // Swirling golden extraction gate arch
    ctx.strokeStyle = unlocked ? '#E5A218' : '#7A756E';
    ctx.lineWidth = Math.max(3, u * 0.34);
    ctx.beginPath();
    ctx.arc(0, -u * 1.7, u * 1.65, Math.PI, 0);
    ctx.stroke();
    if (unlocked) {
      ctx.fillStyle = `rgba(46, 230, 166, ${0.22 + Math.sin(elapsed * 5) * 0.1})`;
      ctx.beginPath();
      ctx.arc(0, -u * 1.7, u * 1.45, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (ex.id === 'pier_boat') {
    // Moored speedboat hull + yellow life ring on pier deck
    const bob = Math.sin(elapsed * 3.2) * u * 0.12;
    ctx.fillStyle = unlocked ? '#FFF7E2' : '#9E968A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-u * 1.6, -u * 0.8 + bob);
    ctx.lineTo(u * 1.1, -u * 0.8 + bob);
    ctx.lineTo(u * 1.9, -u * 1.35 + bob);
    ctx.lineTo(-u * 1.35, -u * 1.35 + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E58E26';
    ctx.fillRect(-u * 0.6, -u * 1.85 + bob, u * 1.2, u * 0.5);
    ctx.strokeRect(-u * 0.6, -u * 1.85 + bob, u * 1.2, u * 0.5);
  } else if (ex.id === 'metro_exit') {
    // 404 Metro Neon Archway Entrance
    ctx.fillStyle = unlocked ? '#6C5CE7' : '#6A6975';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-u * 1.5, -u * 2.5, u * 3.0, u * 1.1, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.font = `900 ${Math.max(9, Math.round(u * 0.65))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('404 M', 0, -u * 1.72);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-u * 1.2, 0); ctx.lineTo(-u * 1.2, -u * 1.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(u * 1.2, 0); ctx.lineTo(u * 1.2, -u * 1.4); ctx.stroke();
  } else {
    // West secret alley beacon post
    ctx.fillStyle = unlocked ? '#2487B5' : '#7E7A74';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-u * 0.45, -u * 2.4, u * 0.9, u * 2.4, 4);
    ctx.fill(); ctx.stroke();
  }

  // Label banner (hidden in M overview since overview draws high-contrast pins instead)
  if (!cam.overviewMode) {
    const remain = Math.max(0, Math.ceil(ex.unlockAtElapsed - runElapsed));
    const txt = unlocked
      ? `${ex.shortName} · E撤离`
      : `${ex.shortName} (${remain}s)`;
    ctx.font = `900 ${Math.max(10, Math.round(u * 0.78))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = unlocked ? '#FBF7EC' : '#DDD6C8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeText(txt, 0, -u * 3.1);
    ctx.fillText(txt, 0, -u * 3.1);
  }

  ctx.restore();
}

/**
 * Draw dropped loot / weapons / keycards / consumables gleaming on the ground.
 */
export function drawGroundDrop(ctx, cam, drop, elapsed) {
  const bob = Math.sin(elapsed * 4.5 + drop.x) * 0.25;
  const p = cam.worldToScreen(drop.x, 0.55 + bob, drop.z);
  const g = cam.worldToScreen(drop.x, 0, drop.z);
  const u = cam.zoom;
  if (p.sx < -50 || p.sx > cam.viewW + 50 || p.sy < -50 || p.sy > cam.viewH + 50) return;

  ctx.save();
  // Vertical rarity light pillar for Epic / Legendary / Keycard drops!
  if (drop.rarity === 'legendary' || drop.rarity === 'epic' || drop.kind === 'keycard' || drop.kind === 'weapon') {
    const beamH = (drop.rarity === 'legendary' ? 4.4 : 2.8) * u;
    const grd = ctx.createLinearGradient(g.sx, g.sy, g.sx, g.sy - beamH);
    grd.addColorStop(0, drop.color || '#FFD166');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = grd;
    ctx.fillRect(g.sx - u * 0.35, g.sy - beamH, u * 0.7, beamH);
    ctx.globalAlpha = 1;
  }

  // Ground halo
  ctx.fillStyle = drop.color || '#FFD166';
  ctx.globalAlpha = 0.32;
  ctx.beginPath();
  ctx.ellipse(g.sx, g.sy, u * 0.7, u * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Floating collectible diamond card
  ctx.translate(p.sx, p.sy);
  ctx.fillStyle = '#FBF7EC';
  ctx.strokeStyle = drop.color || INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-u * 0.58, -u * 0.58, u * 1.16, u * 1.16, u * 0.24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = drop.color || '#FFB608';
  ctx.beginPath();
  ctx.arc(0, 0, u * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // Short readable tag
  if (drop.label) {
    ctx.font = `800 ${Math.max(9, Math.round(u * 0.65))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeText(drop.label, 0, -u * 0.85);
    ctx.fillText(drop.label, 0, -u * 0.85);
  }
  ctx.restore();
}

/**
 * Draw Tactical Overview Pins when player presses M (zoomed out over the whole 300m city!).
 */
export function drawTacticalOverviewPins(ctx, cam, state, elapsed) {
  if (!cam.overviewMode) return;
  ctx.save();
  const pulse = 1 + Math.sin(elapsed * 5.5) * 0.14;

  // Collect pins first and run a lightweight vertical repel pass so nearby cards NEVER overlap!
  const pins = [];
  const queuePin = (wx, wz, color, title, sub = '') => {
    const p = cam.worldToScreen(wx, 1.5, wz);
    ctx.font = '900 12px "PingFang SC", sans-serif';
    const tw = Math.max(ctx.measureText(title).width, sub ? ctx.measureText(sub).width * 0.85 : 0) + 18;
    const th = sub ? 34 : 22;
    pins.push({ ax: p.sx, ay: p.sy, bx: p.sx, by: p.sy - th - 10, tw, th, color, title, sub });
  };

  queuePin(state.player.x, state.player.z, '#FFB608', '奶蛙位置', state.zoneName);

  for (const ex of state.extractions) {
    const unlocked = state.runElapsed >= ex.unlockAtElapsed || (ex.earlyUnlockWithKeycard && state.keycards > 0);
    const sub = unlocked ? '已开放' : `${Math.ceil(ex.unlockAtElapsed - state.runElapsed)}s 开启`;
    queuePin(ex.x, ex.z, unlocked ? ex.color : '#8E887F', `撤离 · ${ex.shortName}`, sub);
  }

  for (const ch of state.chests) {
    if (!ch.opened && (ch.tier === 'vault' || ch.tier === 'nianli_vault')) {
      queuePin(ch.x, ch.z, '#E5A218', ch.tier === 'nianli_vault' ? '蹦迪限定大金' : '404摸鱼金库', '必出传说');
    }
  }
  if (!state.microStages.shutter.opened) {
    queuePin(state.microStages.shutter.x, state.microStages.shutter.z, '#D64538', '小关 · 卷帘暗库');
  }
  if (!state.microStages.duck.claimed) {
    queuePin(state.microStages.duck.switchX, state.microStages.duck.switchZ, '#2487B5', '小关 · 泳池小黄鸭');
  }

  // Pairwise 2D overlap repulsion (3 iterations keep every badge crisp and legible)
  for (let iter = 0; iter < 4; iter++) {
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i];
        const b = pins[j];
        const overlapX = (a.tw + b.tw) * 0.5 + 8 - Math.abs(a.bx - b.bx);
        const overlapY = (a.th + b.th) * 0.5 + 6 - Math.abs((a.by + a.th * 0.5) - (b.by + b.th * 0.5));
        if (overlapX > 0 && overlapY > 0) {
          const pushX = (a.bx <= b.bx ? -1 : 1) * Math.min(overlapX * 0.45, 22);
          const pushY = (a.by <= b.by ? -1 : 1) * Math.min(overlapY * 0.55, 18);
          a.bx += pushX;
          b.bx -= pushX;
          a.by += pushY;
          b.by -= pushY;
        }
      }
    }
  }

  // Clamp every pin card strictly inside viewport safe margins so edge pins (e.g. 泡脚密道) never clip!
  for (const pin of pins) {
    const halfW = pin.tw * 0.5 + 10;
    pin.bx = Math.max(halfW, Math.min(cam.viewW - halfW, pin.bx));
    pin.by = Math.max(66, Math.min(cam.viewH - pin.th - 16, pin.by));
  }

  for (const pin of pins) {
    // Leader stem connecting displaced card back to exact map coordinate
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pin.ax, pin.ay);
    ctx.lineTo(pin.bx, pin.by + pin.th);
    ctx.stroke();

    // Exact map anchor dot
    ctx.fillStyle = pin.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pin.ax, pin.ay, 5.2 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp warm-paper callout card
    ctx.fillStyle = '#FBF7EC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pin.bx - pin.tw * 0.5, pin.by, pin.tw, pin.th, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pin.color;
    ctx.fillRect(pin.bx - pin.tw * 0.5 + 2, pin.by + 2, 5, pin.th - 4);

    ctx.fillStyle = INK;
    ctx.font = '900 12px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pin.title, pin.bx + 2, pin.by + 15);
    if (pin.sub) {
      ctx.font = '700 10px "PingFang SC", sans-serif';
      ctx.fillStyle = '#5E564B';
      ctx.fillText(pin.sub, pin.bx + 2, pin.by + 28);
    }
  }

  ctx.restore();
}

/**
 * Draw translucent Milk Frog pear-silhouette dash afterimages (Workstream D).
 */
export function drawDashGhosts(ctx, cam, ghosts) {
  const u = cam.zoom;
  for (const g of ghosts) {
    const p = cam.worldToScreen(g.x, 0, g.z);
    const alpha = Math.max(0, (g.life / g.maxLife) * 0.44);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.sx, p.sy);
    ctx.scale(1.18, 0.86);
    ctx.fillStyle = g.color || '#FFB608';
    ctx.strokeStyle = '#FBF7EC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -u * 2.4);
    ctx.bezierCurveTo(u * 0.62, -u * 2.4, u * 0.85, -u * 1.4, u * 1.05, -u * 0.8);
    ctx.bezierCurveTo(u * 1.1, -u * 0.2, -u * 1.1, -u * 0.2, -u * 1.05, -u * 0.8);
    ctx.bezierCurveTo(-u * 0.85, -u * 1.4, -u * 0.62, -u * 2.4, 0, -u * 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draw Workstream D hand-inked combat VFX:
 *  - 120° Mega-Slap sweeping comic ink smears
 *  - Directional 8-point comic impact stars & velocity slash lines
 *  - Rotating warm-paper confetti & rummaging '?' sparks
 */
export function drawCombatVFX(ctx, cam, { slapArcs = [], impactStars = [], confetti = [] }) {
  const u = cam.zoom;

  // 1. Sweeping 120° Mega-Slap comic ink smears
  for (const arc of slapArcs) {
    const p = cam.worldToScreen(arc.x, 1.0, arc.z);
    const aimPt = cam.worldToScreen(arc.x + Math.cos(arc.facing), 1.0, arc.z + Math.sin(arc.facing));
    const scrAng = Math.atan2(aimPt.sy - p.sy, aimPt.sx - p.sx);
    const t = arc.age / arc.dur;
    const rad = arc.range * u * (0.72 + t * 0.34);
    const halfSpan = arc.isFinisher ? 1.25 : 0.96;

    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.scale(1, 0.62);
    ctx.globalAlpha = Math.max(0, 1 - t);

    ctx.strokeStyle = arc.isFinisher ? '#FFD166' : '#FFB608';
    ctx.lineWidth = Math.max(4, (arc.isFinisher ? 18 : 12) * (1 - t * 0.6));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, rad, scrAng - halfSpan, scrAng + halfSpan);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.8, (arc.isFinisher ? 4.2 : 2.8) * (1 - t * 0.5));
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.94, scrAng - halfSpan * 0.88, scrAng + halfSpan * 0.88);
    ctx.stroke();

    ctx.restore();
  }

  // 2. Directional 8-point comic impact stars & velocity slash streaks
  for (const st of impactStars) {
    const p = cam.worldToScreen(st.x, st.y || 1.5, st.z);
    const t = st.age / st.dur;
    const pop = t < 0.35 ? 0.5 + (t / 0.35) * 0.8 : 1.3 - ((t - 0.35) / 0.65) * 0.55;
    const rOuter = st.size * u * pop;
    const rInner = rOuter * 0.42;

    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.globalAlpha = Math.max(0, 1 - t * t);

    if (st.dirAng !== null) {
      ctx.save();
      ctx.rotate(st.dirAng);
      ctx.strokeStyle = '#FBF7EC';
      ctx.lineWidth = Math.max(2, rOuter * 0.22);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rOuter * 1.4, 0);
      ctx.lineTo(rOuter * 1.7, 0);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(st.rot + t * 0.6);
    ctx.fillStyle = st.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 === 0 ? rOuter : rInner;
      const ang = (i / 16) * Math.PI * 2;
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Rotating paper confetti & '?' rummaging sparks
  for (const c of confetti) {
    const p = cam.worldToScreen(c.x, c.y, c.z);
    const alpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.globalAlpha = alpha;
    if (c.glyph) {
      ctx.font = `900 ${Math.max(11, Math.round(u * 0.85))}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = c.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.strokeText(c.glyph, 0, 0);
      ctx.fillText(c.glyph, 0, 0);
    } else {
      ctx.rotate(c.rot);
      const cw = c.w * u;
      const ch = c.h * u * Math.max(0.25, Math.abs(Math.cos(c.spin)));
      ctx.fillStyle = c.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      ctx.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch);
    }
    ctx.restore();
  }
}

/**
 * Draw Healer green healing tethers & Boss Phase 2 red sniper laser targeting lines.
 */
export function drawEnemyTethersAndLasers(ctx, cam, enemies, elapsed) {
  const u = cam.zoom;
  for (const e of enemies) {
    // 1. Healer green tether beam (stops once her ceramic soup pot is shattered!)
    if (e.kind === 'healer' && !e.potBroken && e.healTarget && e.healTarget.hp > 0) {
      const a = cam.worldToScreen(e.x, 1.5, e.z);
      const b = cam.worldToScreen(e.healTarget.x, 1.2, e.healTarget.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(46, 230, 166, 0.72)';
      ctx.lineWidth = Math.max(2.6, u * 0.24);
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -elapsed * 32;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
      ctx.setLineDash([]);
      // Pulsing heal node midway
      const t = (elapsed * 1.6) % 1;
      ctx.fillStyle = '#A6FFE0';
      ctx.strokeStyle = '#1F9D6D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(a.sx + (b.sx - a.sx) * t, a.sy + (b.sy - a.sy) * t, u * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Boss Phase 2 Red Sniper Laser Sight
    if (e.sniperLockTimer > 0) {
      const a = cam.worldToScreen(e.x, 1.5, e.z);
      const b = cam.worldToScreen(e.sniperTx, 1.0, e.sniperTz);
      const ratio = 1 - e.sniperLockTimer / 1.25;
      const locked = e.sniperLockTimer <= 0.36;
      ctx.save();
      ctx.strokeStyle = locked ? '#FF2442' : 'rgba(255, 52, 72, 0.65)';
      ctx.lineWidth = locked ? 3.8 : 1.8 + ratio * 1.4;
      if (!locked) ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ground crosshair target
      ctx.strokeStyle = locked ? '#FFD166' : '#FF2442';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(b.sx, b.sy, u * (1.2 - ratio * 0.55), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * Draw unoccluded Auto-Lock corner reticle & pulsing indicator ABOVE trees & walls.
 */
export function drawAutoLockOverlay(ctx, cam, e, elapsed) {
  if (!e || e.hp <= 0) return;
  const g = cam.worldToScreen(e.x, 0, e.z);
  const u = cam.zoom;
  if (g.sx < -90 || g.sx > cam.viewW + 90 || g.sy < -90 || g.sy > cam.viewH + 90) return;

  const scale = e.elite ? 1.44 : e.isClone ? 1.24 : e.isMini ? 0.68 : 1.0;
  const pulse = 1 + Math.sin(elapsed * 8.5) * 0.08;
  const bx = u * 1.38 * scale * pulse;
  const topY = -u * 2.72 * scale;
  const botY = -u * 0.15;
  const tick = u * 0.42;

  ctx.save();
  ctx.translate(g.sx, g.sy);

  // Subtle translucent ring even behind canopy
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([6, 4]);
  ctx.lineDashOffset = -elapsed * 22;
  ctx.beginPath();
  ctx.ellipse(0, 0, u * 1.45 * scale, u * 0.78 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp cyan+gold 4-corner targeting brackets with dark ink casing for high contrast
  const corners = [
    [-bx, topY, 1, 1],
    [bx, topY, -1, 1],
    [-bx, botY, 1, -1],
    [bx, botY, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * tick);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * tick, cy);
    ctx.stroke();

    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Pulsing gold lock triangle above head & clean 锁定 badge below feet ring (never overlaps head status text!)
  const bounce = Math.sin(elapsed * 9) * u * 0.12;
  const tipY = topY - u * 0.32 + bounce;
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, tipY + u * 0.32);
  ctx.lineTo(-u * 0.26, tipY);
  ctx.lineTo(u * 0.26, tipY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 ${Math.max(10, Math.round(u * 0.62))}px "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00E5FF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.strokeText('锁定', 0, u * 1.18 * scale);
  ctx.fillText('锁定', 0, u * 1.18 * scale);
  ctx.restore();
}

/**
 * Draw 7 categories of interactable street props (Hydrant, Rummage Bin, Tea Stall,
 * Square-Dance Speaker, Bounce Pad, Bench, Power Box) in warm hand-inked Lingnan cartoon style.
 */
export function drawStreetProp(ctx, cam, prop, state, elapsed) {
  const g = cam.worldToScreen(prop.x, 0, prop.z);
  const u = cam.zoom;
  if (g.sx < -90 || g.sx > cam.viewW + 90 || g.sy < -90 || g.sy > cam.viewH + 90) return;

  const ready = (state?.usesLeft === undefined || state.usesLeft > 0) && (state?.cd || 0) <= 0;
  const active = (state?.activeTimer || 0) > 0;
  const pop = (state?.popTimer || 0) > 0 ? Math.sin((state.popTimer / 0.45) * Math.PI) : 0;

  ctx.save();
  ctx.translate(g.sx, g.sy);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(35, 30, 22, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, u * 0.08, u * 0.85, u * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  if (prop.kind === 'hydrant') {
    ctx.fillStyle = active ? '#56B8FF' : ready ? '#D64538' : '#7E7A74';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-u * 0.34, -u * 1.35, u * 0.68, u * 1.35, u * 0.2);
    ctx.fill();
    ctx.stroke();
    // Side nozzles + domed cap
    ctx.fillStyle = ready ? '#E5A218' : '#96928B';
    ctx.fillRect(-u * 0.52, -u * 0.95, u * 1.04, u * 0.26);
    ctx.strokeRect(-u * 0.52, -u * 0.95, u * 1.04, u * 0.26);
    ctx.beginPath();
    ctx.arc(0, -u * 1.42, u * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (active) {
      ctx.strokeStyle = 'rgba(130, 228, 255, 0.88)';
      ctx.lineWidth = Math.max(2, u * 0.22);
      for (let i = 0; i < 4; i++) {
        const ang = elapsed * 6 + i * Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, -u * 1.4);
        ctx.quadraticCurveTo(Math.cos(ang) * u * 1.6, -u * 2.8, Math.cos(ang) * u * 2.8, -u * 0.3);
        ctx.stroke();
      }
    }
  } else if (prop.kind === 'rummage_bin') {
    const bounceY = ready ? Math.abs(Math.sin(elapsed * 3.2)) * u * 0.08 : 0;
    ctx.fillStyle = ready ? '#C99658' : '#857766';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-u * 0.62, -u * 1.15 - bounceY, u * 1.24, u * 1.15, u * 0.14);
    ctx.fill();
    ctx.stroke();
    // Flap & tape stripe
    ctx.fillStyle = ready ? '#FFD166' : '#5F574D';
    ctx.fillRect(-u * 0.2, -u * 1.15 - bounceY, u * 0.4, u * 0.55);
    if (ready) {
      ctx.fillStyle = '#FFF5CC';
      ctx.beginPath();
      ctx.arc(u * 0.36, -u * 1.32 - bounceY, u * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'tea_stall') {
    // Low timber stand + cylindrical emerald herbal tea barrel
    ctx.fillStyle = '#9C6B3D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.fillRect(-u * 0.68, -u * 0.72, u * 1.36, u * 0.72);
    ctx.strokeRect(-u * 0.68, -u * 0.72, u * 1.36, u * 0.72);
    ctx.fillStyle = ready ? '#1F9D6D' : '#6A7670';
    ctx.beginPath();
    ctx.roundRect(-u * 0.44, -u * 1.68, u * 0.88, u * 1.0, u * 0.16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FBF7EC';
    ctx.beginPath();
    ctx.ellipse(0, -u * 1.68, u * 0.44, u * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'speaker') {
    ctx.fillStyle = active ? '#283A52' : '#353F52';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-u * 0.56, -u * 1.65, u * 1.12, u * 1.65, u * 0.18);
    ctx.fill();
    ctx.stroke();
    const wooferPulse = active ? 1 + Math.sin(elapsed * 18) * 0.16 : 1;
    ctx.fillStyle = active ? '#FFD166' : '#8E99AD';
    ctx.beginPath();
    ctx.arc(0, -u * 0.72, u * 0.36 * wooferPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -u * 1.3, u * 0.2 * wooferPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (active) {
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      const waveR = u * (1.1 + ((elapsed * 2.2) % 1) * 1.8);
      ctx.beginPath();
      ctx.arc(0, -u * 1.0, waveR, -Math.PI * 0.75, -Math.PI * 0.25);
      ctx.stroke();
      ctx.font = `900 ${Math.max(11, Math.round(u * 0.9))}px sans-serif`;
      ctx.fillStyle = '#FFD166';
      ctx.textAlign = 'center';
      ctx.fillText('♪', u * 0.7, -u * 2.0 - Math.sin(elapsed * 8) * u * 0.25);
    }
  } else if (prop.kind === 'bounce_pad') {
    const syScale = 1 + pop * 0.35;
    ctx.fillStyle = '#2A3346';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -u * 0.1, u * 1.12, u * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? '#FFB608' : '#8A8478';
    ctx.beginPath();
    ctx.ellipse(0, -u * (0.28 * syScale), u * 0.9, u * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D64538';
    ctx.beginPath();
    ctx.ellipse(0, -u * (0.28 * syScale), u * 0.46, u * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'bench') {
    ctx.fillStyle = ready ? '#B57B45' : '#827362';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-u * 1.05, -u * 0.95, u * 2.1, u * 0.45, u * 0.12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? '#C98C52' : '#8D7D6C';
    ctx.beginPath();
    ctx.roundRect(-u * 1.05, -u * 0.55, u * 2.1, u * 0.36, u * 0.1);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#333A46';
    ctx.fillRect(-u * 0.85, -u * 0.22, u * 0.2, u * 0.25);
    ctx.fillRect(u * 0.65, -u * 0.22, u * 0.2, u * 0.25);
  } else if (prop.kind === 'power_box') {
    ctx.fillStyle = active ? '#70D8FF' : ready ? '#6F7D8C' : '#50565E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-u * 0.58, -u * 1.65, u * 1.16, u * 1.65, u * 0.14);
    ctx.fill();
    ctx.stroke();
    // High-voltage yellow diamond lightning decal
    ctx.fillStyle = ready || active ? '#FFD166' : '#8C887E';
    ctx.beginPath();
    ctx.moveTo(0, -u * 1.32);
    ctx.lineTo(u * 0.26, -u * 0.96);
    ctx.lineTo(0, -u * 0.6);
    ctx.lineTo(-u * 0.26, -u * 0.96);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw crisp warm gold highlight ring & clean floating prompt dot under the current
 * interactive world object (street prop, tree, umbrella, vehicle, or shopfront).
 */
export function drawInteractTargetHighlight(ctx, cam, target, elapsed) {
  if (!target || cam.overviewMode) return;
  let wx = null;
  let wz = null;
  let rad = 1.6;
  let badge = '';

  if (target.kind === 'street_prop' && target.prop) {
    wx = target.prop.x;
    wz = target.prop.z;
    rad = 1.45;
    badge = target.prop.name;
  } else if (target.kind === 'tree' && target.tree) {
    wx = target.tree.x;
    wz = target.tree.z;
    rad = 1.8;
    badge = target.looted ? '摇落花瓣' : '摇树掉宝';
  } else if (target.kind === 'umbrella' && target.umbrella) {
    wx = target.umbrella.x;
    wz = target.umbrella.z;
    rad = 1.5;
    badge = target.collapsed ? '撑开阳伞' : '收伞弹出';
  } else if (target.kind === 'shopfront' && target.building) {
    wx = (target.building.x0 + target.building.x1) * 0.5;
    wz = target.building.z1 + 0.9;
    rad = 1.85;
    badge = target.building.sign || target.building.name;
  } else if (target.kind === 'vehicle' && target.vehicle) {
    wx = target.vehicle.x;
    wz = target.vehicle.z;
    rad = 2.0;
    badge = target.vehicle.kind === 'taxi' ? '出租车鸣笛' : '街头车辆';
  }
  if (wx === null || wz === null) return;

  const p = cam.worldToScreen(wx, 0, wz);
  const u = cam.zoom;
  if (p.sx < -90 || p.sx > cam.viewW + 90 || p.sy < -90 || p.sy > cam.viewH + 90) return;

  const pulse = 1 + Math.sin(elapsed * 7) * 0.08;
  ctx.save();
  ctx.strokeStyle = '#FFD166';
  ctx.fillStyle = 'rgba(255, 209, 102, 0.16)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 4]);
  ctx.lineDashOffset = -elapsed * 18;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy + u * 0.05, rad * u * pulse, rad * 0.54 * u * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  if (badge) {
    ctx.font = `800 ${Math.max(10, Math.round(u * 0.64))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF5CC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    const ty = p.sy - u * 2.15;
    ctx.strokeText(badge, p.sx, ty);
    ctx.fillText(badge, p.sx, ty);
  }
  ctx.restore();
}
