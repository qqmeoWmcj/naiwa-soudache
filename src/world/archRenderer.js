/**
 * Clean-room Warm-Paper Architectural Isometric Renderer for 《奶蛙异常区》(300m x 300m Chunked Edition)
 * 100% original commercial-safe implementation.
 *
 * Pre-bakes into a 4x2 offscreen chunk grid (each 896x1088px) for 60fps across mobile & desktop:
 *  1. Ground layer (warm cotton paper texture, 300m 6-lane boulevard, 5 zebra crossings,
 *     plazas, wooden poolside & pier decks, underground concrete garage bays, lawns, pools,
 *     diagonal #41538F cast shadows, and 5 enterable indoor architectural floorplans).
 *  2. 38 per-building high-DPI offscreen stamps (hand-inked walls, recessed windows, striped
 *     Lingnan awnings, humorous original shop signs, pantile roofs, AC/water tanks, containers,
 *     garage concrete pillars, night window glow, and illuminated openable doorways).
 *
 * Renders live per-frame:
 *  - Depth-sorted indoor shelves, counters, boiling soup pot, gacha machine & frosty fridge
 *  - Smooth roof cutaway fade when walking into any unlocked enterable interior
 *  - Dynamic weather (drifting spring petals, rain intensity, puddles, storm vignette & lightning flash)
 *  - Night tactical flashlight cone + festival/market light pools
 */

import {
  worldToIso,
  SUN_SHADOW_DX,
  SUN_SHADOW_DZ,
  makeRng,
  inkPoly,
} from './isoMath.js';
import {
  BUILDINGS,
  ROADS,
  CROSSWALKS,
  PLAZAS,
  LAWNS,
  WATER_POOLS,
  TREES,
  UMBRELLAS,
  MICRO_STAGES,
  RAID_MODES,
  WORLD_HALF,
  getInteriorBuildingAt,
  isBuildingOpenEnterable,
} from './maoyueMap.js';

const ISO_HALF_W = 224;
const ISO_HALF_H = 136;
const CHUNK_COLS = 4;
const CHUNK_ROWS = 2;

const PROFILE_PRESETS = {
  mobile: { groundPpm: 5, stampPpm: 7.5, maxStampDim: 896 },
  high: { groundPpm: 8, stampPpm: 12, maxStampDim: 2048 },
};

function polyScreenPts(ptsWorld, toPx) {
  return ptsWorld.map(([x, y, z]) => toPx(x, y, z));
}

function drawWorldQuad(ctx, toPx, x0, z0, x1, z1, y, opts) {
  const pts = [
    toPx(x0, y, z0),
    toPx(x1, y, z0),
    toPx(x1, y, z1),
    toPx(x0, y, z1),
  ];
  inkPoly(ctx, pts, opts);
}

export class ArchRenderer {
  constructor(profile = 'high') {
    this.mode = 'spring';
    this.groundChunks = [];
    this.buildingStamps = [];
    this.buildingFade = new Map();
    this.activeInterior = null;
    this.rainDrops = [];
    this.petals = [];
    this._initParticles();
    this.renderProfile = profile === 'mobile' ? 'mobile' : 'high';
    this.bakeAll('spring', true);
  }

  _initParticles() {
    const rng = makeRng(2026);
    this.rainDrops = [];
    for (let i = 0; i < 150; i++) {
      this.rainDrops.push({
        x: rng(),
        y: rng(),
        len: 14 + rng() * 16,
        speed: 1.05 + rng() * 0.65,
      });
    }
    this.petals = [];
    for (let i = 0; i < 34; i++) {
      this.petals.push({
        x: rng(),
        y: rng(),
        vx: -0.045 - rng() * 0.04,
        vy: 0.06 + rng() * 0.055,
        size: 3.5 + rng() * 3.5,
        phase: rng() * Math.PI * 2,
        color: i % 2 === 0 ? 'rgba(242, 138, 124, 0.72)' : 'rgba(244, 178, 198, 0.72)',
      });
    }
  }

  setRenderProfile(profile = 'high', rebakeNow = false) {
    const next = profile === 'mobile' ? 'mobile' : 'high';
    if (next === this.renderProfile) return;
    this.renderProfile = next;
    if (rebakeNow && this.groundChunks.length) {
      this.bakeAll(this.mode, true);
    }
  }

  _getProfile() {
    return PROFILE_PRESETS[this.renderProfile] || PROFILE_PRESETS.high;
  }

  bakeAll(modeId = 'spring', force = false) {
    const targetMode = RAID_MODES[modeId] ? modeId : 'spring';
    if (!force && this.mode === targetMode && this.groundChunks.length > 0 && this.buildingStamps.length > 0) {
      this.buildingFade.clear();
      return;
    }
    for (const ch of this.groundChunks) {
      if (ch.canvas) { ch.canvas.width = 0; ch.canvas.height = 0; }
    }
    for (const st of this.buildingStamps) {
      if (st.canvas) { st.canvas.width = 0; st.canvas.height = 0; }
    }
    this.mode = targetMode;
    this.groundChunks = this._bakeGroundChunks(this.mode);
    this.buildingStamps = BUILDINGS.map((b, idx) => this._bakeBuilding(b, idx, this.mode));
    this.buildingFade.clear();
  }

  _bakeGroundChunks(mode) {
    const chunks = [];
    const { groundPpm } = this._getProfile();
    const totalW = ISO_HALF_W * 2;
    const totalH = ISO_HALF_H * 2;
    const chunkW = totalW / CHUNK_COLS;
    const chunkH = totalH / CHUNK_ROWS;

    for (let r = 0; r < CHUNK_ROWS; r++) {
      for (let c = 0; c < CHUNK_COLS; c++) {
        const ix0 = -ISO_HALF_W + c * chunkW;
        const iy0 = -ISO_HALF_H + r * chunkH;
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(chunkW * groundPpm);
        canvas.height = Math.ceil(chunkH * groundPpm);
        const ctx = canvas.getContext('2d');
        const toPx = (x, y, z) => {
          const p = worldToIso(x, y, z);
          return [(p.ix - ix0) * groundPpm, (p.iy - iy0) * groundPpm];
        };
        this._paintGroundToContext(ctx, canvas.width, canvas.height, toPx, mode);
        chunks.push({ canvas, ix0, iy0, wMeters: chunkW, hMeters: chunkH });
      }
    }
    return chunks;
  }

  _paintGroundToContext(ctx, cw, ch, toPx, mode) {
    const isNight = mode === 'nianli';
    const isRain = mode === 'rain';

    // 1. Warm handmade cotton paper backdrop + paper slab border
    ctx.fillStyle = isNight ? '#1E2740' : isRain ? '#E6EAE4' : '#F3ECDC';
    ctx.fillRect(0, 0, cw, ch);

    const slabShadow = [
      toPx(-WORLD_HALF - 2.0, 0, -WORLD_HALF - 2.0),
      toPx(WORLD_HALF + 3.2, 0, -WORLD_HALF - 2.0),
      toPx(WORLD_HALF + 3.2, 0, WORLD_HALF + 3.2),
      toPx(-WORLD_HALF - 2.0, 0, WORLD_HALF + 3.2),
    ];
    inkPoly(ctx, slabShadow, {
      fill: isNight ? 'rgba(9,13,26,0.55)' : 'rgba(65,83,143,0.16)',
      stroke: null,
    });

    drawWorldQuad(ctx, toPx, -WORLD_HALF, -WORLD_HALF, WORLD_HALF, WORLD_HALF, 0, {
      fill: isNight ? '#2A3550' : isRain ? '#E2E5DD' : '#EFE6D2',
      stroke: isNight ? '#151B2E' : '#231E16',
      lineWidth: 2.2,
      wobble: 0.7,
      seed: 10,
    });

    // Subtle cotton-paper watercolor grain across 300m block
    const rng = makeRng(404);
    ctx.fillStyle = isNight ? 'rgba(255,235,190,0.03)' : 'rgba(130,108,78,0.045)';
    for (let i = 0; i < 620; i++) {
      const gx = (rng() * 2 - 1) * WORLD_HALF;
      const gz = (rng() * 2 - 1) * WORLD_HALF;
      const [px, py] = toPx(gx, 0, gz);
      if (px < -15 || px > cw + 15 || py < -15 || py > ch + 15) continue;
      ctx.beginPath();
      ctx.arc(px, py, 2 + rng() * 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Lawns & garden beds (+ corner ornamental floral bushes)
    for (let i = 0; i < LAWNS.length; i++) {
      const l = LAWNS[i];
      drawWorldQuad(ctx, toPx, l.x0, l.z0, l.x1, l.z1, 0, {
        fill: isNight ? '#284546' : isRain ? '#8EA982' : '#B8C98F',
        stroke: isNight ? '#1B2F34' : '#6A7B4F',
        lineWidth: 1.1,
        wobble: 0.5,
        seed: 200 + i * 17,
      });
      // Flower & shrub dots along lawn perimeter
      const lw = l.x1 - l.x0;
      const ld = l.z1 - l.z0;
      const shrubCount = Math.max(2, Math.min(8, Math.floor((lw + ld) / 14)));
      for (let s = 0; s < shrubCount; s++) {
        const sx = l.x0 + 1.4 + rng() * Math.max(1, lw - 2.8);
        const sz = (s % 2 === 0 ? l.z0 + 1.1 : l.z1 - 1.1);
        const [bx, by] = toPx(sx, 0, sz);
        ctx.fillStyle = isNight
          ? (s % 2 === 0 ? '#315C50' : '#4E4B78')
          : (s % 3 === 0 ? '#E88B98' : s % 3 === 1 ? '#F2CE6D' : '#6E9A54');
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + rng() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Roads (curb borders + asphalt + sewer manholes)
    for (let i = 0; i < ROADS.length; i++) {
      const r = ROADS[i];
      drawWorldQuad(ctx, toPx, r.x0 - 0.55, r.z0 - 0.55, r.x1 + 0.55, r.z1 + 0.55, 0, {
        fill: isNight ? '#3E465C' : '#D9CFB8',
        stroke: isNight ? '#1D2234' : '#736B5E',
        lineWidth: 0.9,
        wobble: 0.2,
        seed: 390 + i * 19,
      });
      drawWorldQuad(ctx, toPx, r.x0, r.z0, r.x1, r.z1, 0, {
        fill: isNight ? '#252C3E' : isRain ? '#787E84' : '#8D897E',
        stroke: isNight ? '#161B2A' : '#4E4A43',
        lineWidth: 1.25,
        wobble: 0.35,
        seed: 400 + i * 19,
      });
    }
    // Crisp stone sidewalk curbing tiles & round street sewer grates along boulevard
    for (let mx = -132; mx <= 108; mx += 26) {
      for (const mz of [9.5, 26.5]) {
        const [px, py] = toPx(mx, 0, mz);
        ctx.fillStyle = isNight ? '#1B2233' : '#58544E';
        ctx.strokeStyle = isNight ? '#3A4664' : '#322E2A';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(px, py, 3.2, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 4. Water basins first so overhanging boat pier jetty renders dry above water
    for (let i = 0; i < WATER_POOLS.length; i++) {
      const w = WATER_POOLS[i];
      drawWorldQuad(ctx, toPx, w.x0 - 0.8, w.z0 - 0.8, w.x1 + 0.8, w.z1 + 0.8, 0, {
        fill: isNight ? '#4A556E' : '#F4ECDA',
        stroke: isNight ? '#1A2236' : '#4E463C',
        lineWidth: 1.3,
        wobble: 0.4,
        seed: 510 + i * 23,
      });
      drawWorldQuad(ctx, toPx, w.x0, w.z0, w.x1, w.z1, 0, {
        fill: w.kind === 'pier'
          ? (isNight ? '#174C66' : isRain ? '#428DA4' : '#3CA1BA')
          : (isNight ? '#1D5E78' : isRain ? '#4E9EB3' : '#52B7CC'),
        stroke: isNight ? '#113A4E' : '#2C7589',
        lineWidth: 1.1,
        wobble: 0.35,
        seed: 550 + i * 23,
      });
      // North edge deeper water tint + Pocket-City style stone edge steps
      drawWorldQuad(ctx, toPx, w.x0, w.z0, w.x1, w.z0 + 1.6, 0, {
        fill: isNight ? 'rgba(8,26,42,0.45)' : 'rgba(24,88,112,0.24)',
        stroke: null,
      });
      if (w.kind === 'pool') {
        // Swimming lane lines + colorful float buoys + subtle surface ripples
        const lanes = 3;
        for (let ln = 1; ln <= lanes; ln++) {
          const lx = w.x0 + ((w.x1 - w.x0) * ln) / (lanes + 1);
          const a = toPx(lx, 0, w.z0 + 1.2);
          const b = toPx(lx, 0, w.z1 - 1.2);
          ctx.save();
          ctx.strokeStyle = isNight ? 'rgba(255,215,125,0.42)' : 'rgba(255,250,235,0.72)';
          ctx.lineWidth = 1.15;
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          ctx.restore();
          for (let f = 0; f < 4; f++) {
            const fz = w.z0 + 2.2 + ((w.z1 - w.z0 - 4.4) * f) / 3;
            const [fx, fy] = toPx(lx, 0, fz);
            ctx.fillStyle = f % 2 === 0 ? '#FF7D5C' : '#FFD45E';
            ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill();
          }
        }
        const sx0 = (w.x0 + w.x1) * 0.5 - 2.2;
        for (let step = 0; step < 3; step++) {
          drawWorldQuad(ctx, toPx, sx0 + step * 0.3, w.z1 - 1.8 + step * 0.5, sx0 + 4.4 - step * 0.3, w.z1 - 1.35 + step * 0.5, 0, {
            fill: isNight ? '#5C6F8C' : '#E7D8BE',
            stroke: isNight ? '#1F2C40' : '#6A5B47',
            lineWidth: 0.7,
            wobble: 0.1,
          });
        }
      } else {
        // Gentle water reflection strokes on pier cove
        ctx.save();
        ctx.strokeStyle = isNight ? 'rgba(135,215,245,0.22)' : 'rgba(245,252,255,0.42)';
        ctx.lineWidth = 1.0;
        for (let rx = w.x0 + 3; rx < w.x1 - 3; rx += 6.5) {
          for (let rz = w.z0 + 3.5; rz < w.z1 - 3; rz += 7.5) {
            const p0 = toPx(rx, 0, rz);
            const p1 = toPx(rx + 2.6, 0, rz);
            ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 5. Plazas (Mall stone plaza, West Garden & Pier wood decks, Concrete garage bays)
    for (let i = 0; i < PLAZAS.length; i++) {
      const p = PLAZAS[i];
      const fill = p.style === 'wood_deck'
        ? (isNight ? '#463E3B' : '#DEC398')
        : p.style === 'garage'
          ? (isNight ? '#2B3242' : isRain ? '#9EA2A6' : '#C9C4BA')
          : p.style === 'mall_plaza'
            ? (isNight ? '#353F58' : isRain ? '#D9D7CE' : '#EAE1CE')
            : (isNight ? '#333C52' : '#E7DEC9');
      drawWorldQuad(ctx, toPx, p.x0, p.z0, p.x1, p.z1, 0, {
        fill,
        stroke: isNight ? '#20283E' : '#7D7261',
        lineWidth: 1.2,
        wobble: 0.4,
        seed: 300 + i * 29,
      });

      ctx.save();
      ctx.strokeStyle = p.style === 'wood_deck'
        ? (isNight ? 'rgba(20,16,14,0.35)' : 'rgba(122,88,46,0.28)')
        : p.style === 'garage'
          ? (isNight ? 'rgba(255, 209, 102, 0.35)' : 'rgba(235, 178, 36, 0.55)')
          : (isNight ? 'rgba(180,200,240,0.09)' : 'rgba(105,92,74,0.18)');
      ctx.lineWidth = p.style === 'garage' ? 1.4 : 0.85;
      const step = p.style === 'wood_deck' ? 2.4 : p.style === 'garage' ? 14 : 6;
      for (let x = p.x0 + step; x < p.x1; x += step) {
        const a = toPx(x, 0, p.z0);
        const b = toPx(x, 0, p.z1);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      if (p.style !== 'wood_deck') {
        for (let z = p.z0 + step; z < p.z1; z += step) {
          const a = toPx(p.x0, 0, z);
          const b = toPx(p.x1, 0, z);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
      }
      if (p.style === 'mall_plaza') {
        // Terracotta compass emblem rings baked into plaza stone
        const [mx, my] = toPx((p.x0 + p.x1) * 0.5, 0, (p.z0 + p.z1) * 0.5);
        ctx.strokeStyle = isNight ? 'rgba(255,212,130,0.22)' : 'rgba(176,118,68,0.28)';
        ctx.lineWidth = 1.4;
        for (const rPx of [18, 34]) {
          ctx.beginPath();
          ctx.ellipse(mx, my, rPx, rPx * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (p.style === 'wood_deck' && p.z1 > 80) {
        // Pier mooring bollards along dock edge
        for (let bx = p.x0 + 3; bx <= p.x1 - 3; bx += 8) {
          const [px, py] = toPx(bx, 0, p.z1 - 0.8);
          ctx.fillStyle = isNight ? '#5A4A3E' : '#6A4E36';
          ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (p.style === 'garage') {
        // Hazard yellow border stripe inside 404 Garage
        drawWorldQuad(ctx, toPx, p.x0 + 1.5, p.z1 - 2.2, p.x1 - 1.5, p.z1 - 1.2, 0, {
          fill: isNight ? 'rgba(245, 194, 66, 0.35)' : 'rgba(229, 155, 32, 0.45)',
          stroke: null,
        });
      }
      ctx.restore();
    }

    // 6. Boulevard central median, lane directional chevrons, yellow intersection boxes & 5 crisp white zebra crossings
    drawWorldQuad(ctx, toPx, -144, 17.55, 118, 18.45, 0, {
      fill: isNight ? '#2A4A44' : '#96B076',
      stroke: isNight ? '#1B2E31' : '#586A45',
      lineWidth: 1.0,
      wobble: 0.3,
      seed: 480,
    });
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(244,230,185,0.45)' : 'rgba(251,247,236,0.72)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([7, 7]);
    for (const lz of [12.7, 15.5, 20.9, 23.7]) {
      const a = toPx(-143, 0, lz);
      const b = toPx(117, 0, lz);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.setLineDash([]);
    // White directional arrows painted on westbound (north) and eastbound (south) lanes
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = isNight ? 'rgba(245,235,205,0.45)' : 'rgba(251,247,236,0.78)';
    for (const ax of [-108, -62, -16, 32, 82]) {
      for (const [az, dir] of [[14.0, -1], [22.2, 1]]) {
        const pTail = toPx(ax - dir * 2.2, 0, az);
        const pTip = toPx(ax + dir * 2.2, 0, az);
        const pWingL = toPx(ax + dir * 0.9, 0, az - 0.8);
        const pWingR = toPx(ax + dir * 0.9, 0, az + 0.8);
        ctx.beginPath();
        ctx.moveTo(pTail[0], pTail[1]);
        ctx.lineTo(pTip[0], pTip[1]);
        ctx.moveTo(pWingL[0], pWingL[1]);
        ctx.lineTo(pTip[0], pTip[1]);
        ctx.lineTo(pWingR[0], pWingR[1]);
        ctx.stroke();
      }
    }
    ctx.restore();

    for (const cw of CROSSWALKS) {
      const stripes = 7;
      for (let s = 0; s < stripes; s++) {
        const t0 = cw.z0 + ((cw.z1 - cw.z0) * (s + 0.14)) / stripes;
        const t1 = cw.z0 + ((cw.z1 - cw.z0) * (s + 0.72)) / stripes;
        if (t0 < 18.6 && t1 > 17.4) continue;
        drawWorldQuad(ctx, toPx, cw.x0, t0, cw.x1, t1, 0, {
          fill: isNight ? 'rgba(245,241,226,0.68)' : '#FBF7EC',
          stroke: null,
        });
      }
    }

    // 7. 5 Enterable Interior Architectural Floorplans (revealed smoothly on roof cutaway!)
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      if (!b.enterable || !b.interior) continue;
      this._paintInteriorFloor(ctx, toPx, b, isNight);
    }

    // 8. Diagonal cool blue-indigo architectural cast shadows (#41538F)
    ctx.save();
    ctx.fillStyle = isNight ? 'rgba(10, 14, 28, 0.38)' : isRain ? 'rgba(58, 72, 92, 0.14)' : 'rgba(65, 83, 143, 0.21)';
    for (const b of BUILDINGS) {
      const sdx = SUN_SHADOW_DX * b.h;
      const sdz = SUN_SHADOW_DZ * b.h;
      const pts = [
        toPx(b.x0, 0, b.z1),
        toPx(b.x0 + sdx, 0, b.z1 + sdz),
        toPx(b.x0 + sdx, 0, b.z0 + sdz),
        toPx(b.x1 + sdx, 0, b.z0 + sdz),
        toPx(b.x1, 0, b.z0),
        toPx(b.x1, 0, b.z1),
      ];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _paintInteriorFloor(ctx, toPx, b, isNight) {
    const fs = b.interior.floorStyle;
    const baseFill = fs === 'marble_hall'
      ? (isNight ? '#3E465E' : '#F8F2E4')
      : fs === 'conv_tile'
        ? (isNight ? '#344157' : '#ECF4F8')
        : fs === 'wood_shop'
          ? (isNight ? '#4A3C32' : '#EAD3AE')
          : fs === 'bistro_tile'
            ? (isNight ? '#423934' : '#F2DFC2')
            : (isNight ? '#2B3242' : '#CFC8BA');

    // Interior floor base
    drawWorldQuad(ctx, toPx, b.x0 + 0.4, b.z0 + 0.4, b.x1 - 0.4, b.z1 - 0.4, 0, {
      fill: baseFill,
      stroke: isNight ? '#141928' : '#231E16',
      lineWidth: 2.2,
      wobble: 0.2,
      seed: 800 + Math.round(b.x0),
    });

    // Subtle interior tile/plank grid
    ctx.save();
    ctx.strokeStyle = fs === 'conv_tile'
      ? 'rgba(47, 108, 163, 0.18)'
      : fs === 'wood_shop'
        ? 'rgba(130, 82, 42, 0.22)'
        : fs === 'marble_hall'
          ? 'rgba(184, 75, 57, 0.14)'
          : 'rgba(65, 54, 42, 0.18)';
    ctx.lineWidth = 0.85;
    const step = fs === 'wood_shop' ? 1.8 : 2.6;
    for (let x = b.x0 + 1.5; x < b.x1 - 1; x += step) {
      const a = toPx(x, 0, b.z0 + 0.9);
      const c = toPx(x, 0, b.z1 - 0.9);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
    }
    if (fs !== 'wood_shop') {
      for (let z = b.z0 + 1.5; z < b.z1 - 1; z += step) {
        const a = toPx(b.x0 + 0.9, 0, z);
        const c = toPx(b.x1 - 0.9, 0, z);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
      }
    }
    ctx.restore();

    // Inner thick wall footprints along interior perimeter
    const t = 0.85;
    const wCol = isNight ? '#49536E' : '#857766';
    drawWorldQuad(ctx, toPx, b.x0, b.z0, b.x1, b.z0 + t, 0, { fill: wCol, stroke: null });
    drawWorldQuad(ctx, toPx, b.x0, b.z0, b.x0 + t, b.z1, 0, { fill: wCol, stroke: null });
    drawWorldQuad(ctx, toPx, b.x1 - t, b.z0, b.x1, b.z1, 0, { fill: wCol, stroke: null });
    if (b.door.x0 > b.x0) drawWorldQuad(ctx, toPx, b.x0, b.z1 - t, b.door.x0, b.z1, 0, { fill: wCol, stroke: null });
    if (b.door.x1 < b.x1) drawWorldQuad(ctx, toPx, b.door.x1, b.z1 - t, b.x1, b.z1, 0, { fill: wCol, stroke: null });

    // Glowing welcome doormat right at doorway gap!
    drawWorldQuad(ctx, toPx, b.door.x0 + 0.4, b.z1 - 1.1, b.door.x1 - 0.4, b.z1 + 0.9, 0, {
      fill: b.lockedUntilShutter ? '#D64538' : '#E5A218',
      stroke: '#231E16',
      lineWidth: 1.0,
      wobble: 0.15,
    });

    // Bistro back-kitchen hot-pot danger mat zone
    if (b.interior.stoveZone) {
      const sz = b.interior.stoveZone;
      drawWorldQuad(ctx, toPx, sz.x0, sz.z0, sz.x1, sz.z1, 0, {
        fill: isNight ? 'rgba(214, 69, 56, 0.25)' : 'rgba(217, 107, 39, 0.20)',
        stroke: '#D96B27',
        lineWidth: 1.1,
        wobble: 0.2,
      });
    }

    // Room floor watermark label
    const [lx, ly] = toPx((b.x0 + b.x1) * 0.5, 0, (b.z0 + b.z1) * 0.5 + 1.2);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(-0.235);
    ctx.font = '900 13px "PingFang SC", sans-serif';
    ctx.fillStyle = isNight ? 'rgba(255,228,150,0.28)' : 'rgba(35,30,22,0.22)';
    ctx.textAlign = 'center';
    ctx.fillText(b.interior.label, 0, 0);
    ctx.restore();
  }

  _bakeBuilding(b, idx, mode) {
    const isNight = mode === 'nianli';
    const isRain = mode === 'rain';
    const extraH = b.cinemaCrown ? 5.2 : b.style === 'arcade' || b.style === 'residence' ? 2.6 : 1.4;
    const corners = [
      worldToIso(b.x0, 0, b.z0),
      worldToIso(b.x1, 0, b.z0),
      worldToIso(b.x1, 0, b.z1),
      worldToIso(b.x0, 0, b.z1),
      worldToIso(b.x0, b.h + extraH, b.z0),
      worldToIso(b.x1, b.h + extraH, b.z0),
      worldToIso(b.x1, b.h + extraH, b.z1),
      worldToIso(b.x0, b.h + extraH, b.z1),
    ];

    let minIx = Infinity;
    let maxIx = -Infinity;
    let minIy = Infinity;
    let maxIy = -Infinity;
    for (const c of corners) {
      if (c.ix < minIx) minIx = c.ix;
      if (c.ix > maxIx) maxIx = c.ix;
      if (c.iy < minIy) minIy = c.iy;
      if (c.iy > maxIy) maxIy = c.iy;
    }

    const pad = b.copperCanopy ? 5.2 : 3.2;
    minIx -= pad;
    maxIx += pad;
    minIy -= pad;
    maxIy += pad;

    const wMeters = maxIx - minIx;
    const hMeters = maxIy - minIy;
    const { stampPpm, maxStampDim } = this._getProfile();
    const fitScale = Math.min(1, maxStampDim / Math.max(wMeters * stampPpm, hMeters * stampPpm));
    const effPpm = stampPpm * fitScale;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(32, Math.ceil(wMeters * effPpm));
    canvas.height = Math.max(32, Math.ceil(hMeters * effPpm));
    const ctx = canvas.getContext('2d');

    const toPx = (x, y, z) => {
      const p = worldToIso(x, y, z);
      return [(p.ix - minIx) * effPpm, (p.iy - minIy) * effPpm];
    };

    const ink = isNight ? '#161B2E' : '#231E16';
    const wallFront = isNight ? this._nightTint(b.wall) : isRain ? this._rainTint(b.wall) : b.wall;
    const wallSide = isNight ? this._nightTint(b.side) : isRain ? this._rainTint(b.side) : b.side;
    const roofCol = isNight ? this._nightTint(b.roof) : b.roof;
    const seed = 1000 + idx * 97;

    // 1. West visible facade
    inkPoly(ctx, polyScreenPts([
      [b.x0, 0, b.z0], [b.x0, 0, b.z1], [b.x0, b.h, b.z1], [b.x0, b.h, b.z0],
    ], toPx), { fill: wallSide, stroke: ink, lineWidth: 1.5, wobble: 0.45, seed });

    // 2. South visible facade
    inkPoly(ctx, polyScreenPts([
      [b.x0, 0, b.z1], [b.x1, 0, b.z1], [b.x1, b.h, b.z1], [b.x0, b.h, b.z1],
    ], toPx), { fill: wallFront, stroke: ink, lineWidth: 1.5, wobble: 0.45, seed: seed + 13 });

    // Ground plinth / garage hazard base
    inkPoly(ctx, polyScreenPts([
      [b.x0, 0, b.z1], [b.x1, 0, b.z1], [b.x1, 0.85, b.z1], [b.x0, 0.85, b.z1],
    ], toPx), {
      fill: b.style === 'pillar' ? '#E5A218' : (isNight ? '#242B3E' : '#B8A992'),
      stroke: null,
    });

    const widthX = b.x1 - b.x0;
    const depthZ = b.z1 - b.z0;
    const rng = makeRng(seed + 55);

    // Special facade details for shipping containers / garage pillars vs classic buildings
    if (b.style === 'container') {
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 22, 28, 0.34)';
      ctx.lineWidth = 1.4;
      for (let rx = b.x0 + 1.2; rx < b.x1 - 0.6; rx += 1.4) {
        const a = toPx(rx, 0.4, b.z1);
        const c = toPx(rx, b.h - 0.3, b.z1);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
      }
      ctx.restore();
    } else if (b.style === 'pillar') {
      ctx.save();
      ctx.strokeStyle = '#231E16';
      ctx.lineWidth = 1.4;
      for (let sx = b.x0 + 1.2; sx < b.x1 - 0.8; sx += 1.6) {
        const a = toPx(sx, 0, b.z1);
        const c = toPx(sx + 0.8, 0.85, b.z1);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
      }
      ctx.restore();
    } else {
      const floors = Math.max(1, Math.floor((b.h - 1.2) / 3.3));
      const winCols = Math.max(1, Math.floor((widthX - 1.6) / 3.1));
      for (let fl = 0; fl < floors; fl++) {
        const wy0 = 1.4 + fl * 3.3;
        const wy1 = wy0 + (b.style === 'mall_atrium' || b.style === 'mall_wing' ? 2.3 : 1.75);
        if (wy1 > b.h - 0.5) continue;
        if (fl === 0 && (b.style === 'arcade' || b.style === 'pavilion' || b.style === 'shutter_house')) {
          const shopFill = isNight ? '#F8CB6B' : '#85BACB';
          inkPoly(ctx, polyScreenPts([
            [b.x0 + 1.0, 0.4, b.z1], [b.x1 - 1.0, 0.4, b.z1], [b.x1 - 1.0, 2.9, b.z1], [b.x0 + 1.0, 2.9, b.z1],
          ], toPx), {
            fill: b.style === 'shutter_house' ? '#8C959E' : shopFill,
            stroke: ink,
            lineWidth: 1.0,
            wobble: 0.25,
            seed: seed + 201,
          });
          continue;
        }
        for (let c = 0; c < winCols; c++) {
          const wx0 = b.x0 + 1.2 + (c * (widthX - 2.4)) / winCols + 0.35;
          const wx1 = b.x0 + 1.2 + ((c + 1) * (widthX - 2.4)) / winCols - 0.35;
          const lit = isNight && (b.style.startsWith('mall') || rng() < 0.62);
          const wFill = lit ? (rng() < 0.3 ? '#FFE499' : '#F8C460') : (isNight ? '#283A52' : (b.glass || '#7EB7C9'));
          inkPoly(ctx, polyScreenPts([
            [wx0, wy0, b.z1], [wx1, wy0, b.z1], [wx1, wy1, b.z1], [wx0, wy1, b.z1],
          ], toPx), { fill: wFill, stroke: ink, lineWidth: 0.9, wobble: 0.15, seed: seed + fl * 19 + c });

          // Window sill lip & crisp diagonal glass glare highlight
          const sillL = toPx(wx0 - 0.08, wy0 - 0.12, b.z1 + 0.05);
          const sillR = toPx(wx1 + 0.08, wy0 - 0.12, b.z1 + 0.05);
          ctx.strokeStyle = isNight ? '#44516D' : '#EFE7D4';
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(sillL[0], sillL[1]); ctx.lineTo(sillR[0], sillR[1]); ctx.stroke();

          if (!lit) {
            const gA = toPx(wx0 + 0.18, wy1 - 0.2, b.z1 + 0.03);
            const gB = toPx(wx1 - 0.25, wy0 + 0.25, b.z1 + 0.03);
            ctx.strokeStyle = 'rgba(255,255,255,0.34)';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(gA[0], gA[1]); ctx.lineTo(gB[0], gB[1]); ctx.stroke();
          }

          // Mounted Lingnan exterior AC unit under select residential/arcade upper windows
          if (fl >= 1 && !b.style.startsWith('mall') && rng() < 0.34) {
            inkPoly(ctx, polyScreenPts([
              [wx1 - 0.72, wy0 - 0.78, b.z1 + 0.05], [wx1 - 0.06, wy0 - 0.78, b.z1 + 0.05],
              [wx1 - 0.06, wy0 - 0.24, b.z1 + 0.05], [wx1 - 0.72, wy0 - 0.24, b.z1 + 0.05],
            ], toPx), { fill: isNight ? '#6E788E' : '#EAE4D7', stroke: ink, lineWidth: 0.7, wobble: 0.08 });
            const [fcx, fcy] = toPx(wx1 - 0.48, wy0 - 0.51, b.z1 + 0.07);
            ctx.fillStyle = isNight ? '#2B3242' : '#4C535D';
            ctx.beginPath(); ctx.arc(fcx, fcy, Math.max(1.2, effPpm * 0.14), 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      const sideCols = Math.max(1, Math.floor((depthZ - 2.0) / 3.6));
      for (let fl = 1; fl < floors; fl++) {
        const wy0 = 1.4 + fl * 3.3;
        const wy1 = wy0 + 1.75;
        if (wy1 > b.h - 0.5) continue;
        for (let c = 0; c < sideCols; c++) {
          const wz0 = b.z0 + 1.2 + (c * (depthZ - 2.4)) / sideCols + 0.45;
          const wz1 = b.z0 + 1.2 + ((c + 1) * (depthZ - 2.4)) / sideCols - 0.45;
          const lit = isNight && rng() < 0.5;
          const wFill = lit ? '#E8B556' : (isNight ? '#213147' : '#6EA3B4');
          inkPoly(ctx, polyScreenPts([
            [b.x0, wy0, wz0], [b.x0, wy0, wz1], [b.x0, wy1, wz1], [b.x0, wy1, wz0],
          ], toPx), { fill: wFill, stroke: ink, lineWidth: 0.85, wobble: 0.12, seed: seed + 300 + fl * 13 + c });
        }
      }
    }

    // 3. Enterable doorway archway punch-through visual on exterior south wall!
    if (b.enterable && b.door) {
      inkPoly(ctx, polyScreenPts([
        [b.door.x0, 0, b.z1 + 0.04],
        [b.door.x1, 0, b.z1 + 0.04],
        [b.door.x1, 3.0, b.z1 + 0.04],
        [b.door.x0, 3.0, b.z1 + 0.04],
      ], toPx), {
        fill: b.lockedUntilShutter ? '#59636E' : '#FFE394',
        stroke: ink,
        lineWidth: 1.4,
        wobble: 0.15,
      });
      if (!b.lockedUntilShutter) {
        inkPoly(ctx, polyScreenPts([
          [b.door.x0 + 0.45, 0, b.z1 + 0.06],
          [b.door.x1 - 0.45, 0, b.z1 + 0.06],
          [b.door.x1 - 0.45, 2.55, b.z1 + 0.06],
          [b.door.x0 + 0.45, 2.55, b.z1 + 0.06],
        ], toPx), { fill: '#2B2218', stroke: null });
      }
    }

    // 4. Striped Lingnan Shop Awnings (skip doorway gap if enterable so door stays clearly visible)
    if (b.awning && !b.copperCanopy) {
      const stripes = Math.max(4, Math.min(10, Math.floor(widthX / 2.2)));
      const aDepth = 1.65;
      const ayTop = 3.6;
      const ayBot = 2.85;
      for (let s = 0; s < stripes; s++) {
        const sx0 = b.x0 + 0.6 + ((widthX - 1.2) * s) / stripes;
        const sx1 = b.x0 + 0.6 + ((widthX - 1.2) * (s + 1)) / stripes;
        const col = b.awning[s % 2];
        inkPoly(ctx, polyScreenPts([
          [sx0, ayTop, b.z1], [sx1, ayTop, b.z1], [sx1, ayBot, b.z1 + aDepth], [sx0, ayBot, b.z1 + aDepth],
        ], toPx), { fill: col, stroke: ink, lineWidth: 0.8, wobble: 0.15, seed: seed + 400 + s });
      }
    }

    // 5. Cantilevered Copper-Red Grand Canopy on Maoyue Main Atrium
    if (b.copperCanopy) {
      const cx0 = b.x0 + 3.5;
      const cx1 = b.x1 - 3.5;
      const czOut = b.z1 + 4.4;
      const cyBot = 4.6;
      const cyTop = 5.5;
      inkPoly(ctx, polyScreenPts([
        [cx0, cyBot, b.z1], [cx0, cyBot, czOut], [cx0, cyTop, czOut], [cx0, cyTop, b.z1],
      ], toPx), { fill: '#8B3529', stroke: ink, lineWidth: 1.2, wobble: 0.25, seed: seed + 501 });
      inkPoly(ctx, polyScreenPts([
        [cx0, cyBot, czOut], [cx1, cyBot, czOut], [cx1, cyTop, czOut], [cx0, cyTop, czOut],
      ], toPx), { fill: '#C14A38', stroke: ink, lineWidth: 1.3, wobble: 0.25, seed: seed + 502 });
      inkPoly(ctx, polyScreenPts([
        [cx0, cyTop, b.z1], [cx1, cyTop, b.z1], [cx1, cyTop, czOut], [cx0, cyTop, czOut],
      ], toPx), { fill: '#D9644C', stroke: ink, lineWidth: 1.2, wobble: 0.25, seed: seed + 503 });
      for (const px of [cx0 + 1.2, cx1 - 1.2]) {
        const pA = toPx(px, 0, czOut - 0.6);
        const pB = toPx(px, cyBot, czOut - 0.6);
        ctx.strokeStyle = '#5A3A2E';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.stroke();
      }
    }

    // 6. Roof architecture (Terracotta Pitched Roof OR Flat Parapet Roof + rooftop AC / water tanks / planters)
    if (b.style === 'arcade' || b.style === 'residence') {
      const ridgeH = b.h + 2.3;
      const zMid = (b.z0 + b.z1) * 0.5;
      inkPoly(ctx, polyScreenPts([
        [b.x0 - 0.35, b.h - 0.1, b.z1 + 0.35],
        [b.x1 + 0.35, b.h - 0.1, b.z1 + 0.35],
        [b.x1 + 0.2, ridgeH, zMid],
        [b.x0 - 0.2, ridgeH, zMid],
      ], toPx), { fill: roofCol, stroke: ink, lineWidth: 1.45, wobble: 0.45, seed: seed + 601 });
      inkPoly(ctx, polyScreenPts([
        [b.x0 - 0.2, ridgeH, zMid],
        [b.x1 + 0.2, ridgeH, zMid],
        [b.x1 + 0.35, b.h - 0.1, b.z0 - 0.35],
        [b.x0 - 0.35, b.h - 0.1, b.z0 - 0.35],
      ], toPx), { fill: this._darken(roofCol, 0.85), stroke: ink, lineWidth: 1.35, wobble: 0.4, seed: seed + 602 });
      inkPoly(ctx, polyScreenPts([
        [b.x0, b.h, b.z0], [b.x0, b.h, b.z1], [b.x0, ridgeH, zMid],
      ], toPx), { fill: wallSide, stroke: ink, lineWidth: 1.3, wobble: 0.3, seed: seed + 603 });

      ctx.save();
      ctx.strokeStyle = isNight ? 'rgba(18,22,38,0.4)' : 'rgba(62,28,18,0.28)';
      ctx.lineWidth = 0.9;
      for (let tx = b.x0 + 1.8; tx < b.x1 - 1; tx += 2.2) {
        const a = toPx(tx, b.h, b.z1 + 0.2);
        const c = toPx(tx, ridgeH, zMid);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
      }
      ctx.restore();
    } else {
      inkPoly(ctx, polyScreenPts([
        [b.x0, b.h, b.z0], [b.x1, b.h, b.z0], [b.x1, b.h, b.z1], [b.x0, b.h, b.z1],
      ], toPx), { fill: roofCol, stroke: ink, lineWidth: 1.5, wobble: 0.4, seed: seed + 610 });

      const padIn = 1.0;
      if (widthX > 4.5 && depthZ > 4.5) {
        inkPoly(ctx, polyScreenPts([
          [b.x0 + padIn, b.h, b.z0 + padIn],
          [b.x1 - padIn, b.h, b.z0 + padIn],
          [b.x1 - padIn, b.h, b.z1 - padIn],
          [b.x0 + padIn, b.h, b.z1 - padIn],
        ], toPx), {
          fill: b.roofGarden ? (isNight ? '#2B4E47' : '#A9BE83') : (isNight ? '#353F55' : '#D9CCB3'),
          stroke: ink,
          lineWidth: 0.9,
          wobble: 0.3,
          seed: seed + 615,
        });
      }

      if (b.roofGarden) {
        const mz = (b.z0 + b.z1) * 0.5;
        drawWorldQuad(ctx, toPx, b.x0 + 2, mz - 1.2, b.x1 - 2, mz + 1.2, b.h + 0.05, {
          fill: isNight ? '#4F5A72' : '#EFE7D4', stroke: null,
        });
        for (let t = 0; t < 4; t++) {
          const [bx, by] = toPx(b.x0 + 4 + t * 4.8, b.h + 0.9, b.z0 + 5.5 + (t % 2) * 14);
          ctx.fillStyle = isNight ? '#3B6F5C' : (t % 2 === 0 ? '#78A662' : '#E38B7E');
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }

      if (b.hvac) {
        const mx = (b.x0 + b.x1) * 0.5;
        for (const hx of [mx - 4, mx + 2]) {
          inkPoly(ctx, polyScreenPts([
            [hx, b.h, b.z0 + 4], [hx + 3, b.h, b.z0 + 4],
            [hx + 3, b.h + 1.5, b.z0 + 4], [hx, b.h + 1.5, b.z0 + 4],
          ], toPx), { fill: '#AEB6BF', stroke: ink, lineWidth: 0.9 });
          inkPoly(ctx, polyScreenPts([
            [hx, b.h + 1.5, b.z0 + 4], [hx + 3, b.h + 1.5, b.z0 + 4],
            [hx + 3, b.h + 1.5, b.z0 + 7], [hx, b.h + 1.5, b.z0 + 7],
          ], toPx), { fill: '#CFD5DC', stroke: ink, lineWidth: 0.9 });
        }
      }

      // Stainless-steel Lingnan rooftop water tank on select utility & mall buildings
      if (!b.roofGarden && !b.cinemaCrown && widthX >= 8 && depthZ >= 8 && idx % 2 === 1) {
        const tx = b.x0 + 2.6;
        const tz = b.z0 + 3.0;
        const [tBotX, tBotY] = toPx(tx, b.h, tz);
        const [tTopX, tTopY] = toPx(tx, b.h + 2.2, tz);
        const tr = Math.max(3, effPpm * 0.95);
        ctx.fillStyle = isNight ? '#5C6C86' : '#CBD3DC';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.rect(tTopX - tr, tTopY, tr * 2, tBotY - tTopY);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isNight ? '#7587A3' : '#E5ECF2';
        ctx.beginPath();
        ctx.ellipse(tTopX, tTopY, tr, tr * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (b.cinemaCrown) {
        const cx0 = b.x0 + 4;
        const cx1 = b.x1 - 4;
        const cz0 = b.z0 + 6;
        const cz1 = b.z1 - 6;
        const ch = b.h + 4.4;
        inkPoly(ctx, polyScreenPts([
          [cx0, b.h, cz0], [cx0, b.h, cz1], [cx0, ch, cz1], [cx0, ch, cz0],
        ], toPx), { fill: isNight ? '#443235' : '#9E4234', stroke: ink, lineWidth: 1.3 });
        inkPoly(ctx, polyScreenPts([
          [cx0, b.h, cz1], [cx1, b.h, cz1], [cx1, ch, cz1], [cx0, ch, cz1],
        ], toPx), { fill: isNight ? '#5C3B3A' : '#BD4E3B', stroke: ink, lineWidth: 1.3 });
        inkPoly(ctx, polyScreenPts([
          [cx0, ch, cz0], [cx1, ch, cz0], [cx1, ch, cz1], [cx0, ch, cz1],
        ], toPx), { fill: isNight ? '#754840' : '#D4684E', stroke: ink, lineWidth: 1.3 });
      }
    }

    // 7. Crisp Hand-Lettered Original Shop Signboard
    if (b.sign) {
      const signY = b.copperCanopy ? b.h - 2.3 : Math.min(b.h - 0.9, 4.5);
      const [sx, sy] = toPx((b.x0 + b.x1) * 0.5, signY, b.z1 + (b.copperCanopy ? 0.5 : 0.25));
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.235);
      const fontSize = b.copperCanopy ? 16 : 11.5;
      ctx.font = `900 ${fontSize}px "PingFang SC", "Hiragino Sans GB", sans-serif`;
      const signTxt = b.enterable && !b.lockedUntilShutter ? `${b.sign} · 可入` : b.sign;
      const tw = ctx.measureText(signTxt).width + 14;
      const th = fontSize + 8;
      ctx.fillStyle = isNight ? '#2D211A' : '#FBF7EC';
      ctx.strokeStyle = b.copperCanopy ? '#D64538' : b.enterable ? '#E5A218' : ink;
      ctx.lineWidth = b.copperCanopy || b.enterable ? 2.0 : 1.4;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.5, -th * 0.5, tw, th, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = b.copperCanopy
        ? (isNight ? '#FFD875' : '#B83C2E')
        : (isNight ? '#FFE59B' : '#231E16');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(signTxt, 0, 0.5);
      ctx.restore();
    }

    return {
      b,
      canvas,
      originIx: minIx,
      originIy: minIy,
      wMeters,
      hMeters,
      baseDepth: worldToIso((b.x0 + b.x1) * 0.5, 0, (b.z0 + b.z1) * 0.5).depth,
    };
  }

  _nightTint(hex) {
    return this._mixColor(hex, '#2A3656', 0.58);
  }

  _rainTint(hex) {
    return this._mixColor(hex, '#7E8E99', 0.16);
  }

  _darken(hex, factor = 0.85) {
    const r = Math.round(parseInt(hex.slice(1, 3), 16) * factor);
    const g = Math.round(parseInt(hex.slice(3, 5), 16) * factor);
    const b = Math.round(parseInt(hex.slice(5, 7), 16) * factor);
    return `rgb(${r},${g},${b})`;
  }

  _mixColor(hexA, hexB, t) {
    const ar = parseInt(hexA.slice(1, 3), 16);
    const ag = parseInt(hexA.slice(3, 5), 16);
    const ab = parseInt(hexA.slice(5, 7), 16);
    const br = parseInt(hexB.slice(1, 3), 16);
    const bg = parseInt(hexB.slice(3, 5), 16);
    const bb = parseInt(hexB.slice(5, 7), 16);
    const r = Math.round(ar + (br - ar) * t);
    const g = Math.round(ag + (bg - ag) * t);
    const b = Math.round(ab + (bb - ab) * t);
    return `rgb(${r},${g},${b})`;
  }

  /**
   * Draw visible ground chunks + animated water ripples + dynamic rain puddles + open doorway markers.
   */
  drawGroundLayer(ctx, cam, elapsed, weatherState = null) {
    const cIso = cam.getCenterIso();
    ctx.fillStyle = RAID_MODES[this.mode].paperBg;
    ctx.fillRect(0, 0, cam.viewW, cam.viewH);

    const anchorY = cam.getAnchorY ? cam.getAnchorY() : cam.viewH * 0.52;
    for (let i = 0; i < this.groundChunks.length; i++) {
      const ck = this.groundChunks[i];
      const sx = cam.viewW * 0.5 + (ck.ix0 - cIso.ix) * cam.zoom + cam.shakeOx;
      const sy = anchorY + (ck.iy0 - cIso.iy) * cam.zoom + cam.shakeOy;
      const sw = ck.wMeters * cam.zoom;
      const sh = ck.hMeters * cam.zoom;
      if (sx + sw < -2 || sx > cam.viewW + 2 || sy + sh < -2 || sy > cam.viewH + 2) continue;
      // +0.6px bleed eliminates any subpixel seam between neighboring chunks
      ctx.drawImage(ck.canvas, sx, sy, sw + 0.6, sh + 0.6);
    }

    // Dynamic rain puddles on streets & plazas
    if (weatherState?.puddles?.length) {
      ctx.save();
      for (const pd of weatherState.puddles) {
        const p = cam.worldToScreen(pd.x, 0.02, pd.z);
        const rx = pd.r * cam.zoom;
        if (p.sx + rx < 0 || p.sx - rx > cam.viewW || p.sy + rx < 0 || p.sy - rx > cam.viewH) continue;
        ctx.fillStyle = 'rgba(72, 148, 186, 0.34)';
        ctx.strokeStyle = 'rgba(235, 250, 255, 0.52)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, rx, rx * 0.52, -0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Expanding raindrop ring inside puddle
        const pulse = (elapsed * 1.1 + pd.x * 0.13) % 1;
        ctx.globalAlpha = (1 - pulse) * 0.55;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, rx * (0.25 + pulse * 0.65), rx * 0.52 * (0.25 + pulse * 0.65), -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    // Live animated water ripples on pools, fountain & harbour pier water
    ctx.save();
    const isNight = this.mode === 'nianli';
    ctx.strokeStyle = isNight ? 'rgba(130, 225, 255, 0.36)' : 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = Math.max(1, cam.zoom * 0.11);
    for (const w of WATER_POOLS) {
      const cx = (w.x0 + w.x1) * 0.5;
      const cz = (w.z0 + w.z1) * 0.5;
      const sc = cam.worldToScreen(cx, 0, cz);
      if (sc.sx < -400 || sc.sx > cam.viewW + 400 || sc.sy < -300 || sc.sy > cam.viewH + 300) continue;
      if (w.kind === 'fountain') {
        const p = cam.worldToScreen(cx, 0.2, cz);
        const pulse = (elapsed * 0.9) % 1;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, (1.6 + pulse * 4.5) * cam.zoom, (0.9 + pulse * 2.5) * cam.zoom, 0, 0, Math.PI * 2);
        ctx.globalAlpha = (1 - pulse) * 0.7;
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        for (let k = -2; k <= 2; k++) {
          const arcH = (2.1 + Math.sin(elapsed * 5 + k) * 0.35) * cam.zoom;
          const sp = cam.worldToScreen(cx + k * 1.4, 0, cz);
          ctx.beginPath();
          ctx.moveTo(sp.sx, sp.sy);
          ctx.quadraticCurveTo(sp.sx + k * 3, sp.sy - arcH, sp.sx + k * 7, sp.sy + 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        for (let r = 0; r < 3; r++) {
          const spanX = Math.max(4, w.x1 - w.x0 - 7);
          const rx = w.x0 + 3 + ((elapsed * 2.2 + r * 9) % spanX);
          const rz = w.z0 + 3 + r * ((w.z1 - w.z0 - 6) / 2.2);
          const a = cam.worldToScreen(rx, 0, rz);
          const b = cam.worldToScreen(rx + 4.0, 0, rz);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /**
   * Draw an indoor shelf/table/counter obstacle with crisp isometric top & south front face.
   */
  drawInteriorObstacle(ctx, cam, obs) {
    const p = cam.worldToScreen((obs.x0 + obs.x1) * 0.5, 0, (obs.z0 + obs.z1) * 0.5);
    if (p.sx < -90 || p.sx > cam.viewW + 90 || p.sy < -90 || p.sy > cam.viewH + 90) return;

    const toS = (x, y, z) => {
      const pt = cam.worldToScreen(x, y, z);
      return [pt.sx, pt.sy];
    };
    const h = obs.kind === 'shelf' ? 2.1 : obs.kind === 'case' ? 1.55 : obs.kind === 'crate' ? 1.7 : 1.15;
    const cols = obs.kind === 'shelf'
      ? { top: '#6D9FD1', front: '#4E7AA8', side: '#3A6087' }
      : obs.kind === 'case'
        ? { top: '#B5E9FA', front: '#7AC4DE', side: '#5AA5C2' }
        : obs.kind === 'crate'
          ? { top: '#C79B59', front: '#A4783A', side: '#835E2B' }
          : { top: '#DFBA87', front: '#B88F5C', side: '#947044' };
    const ink = '#231E16';
    inkPoly(ctx, [toS(obs.x0, 0, obs.z0), toS(obs.x0, 0, obs.z1), toS(obs.x0, h, obs.z1), toS(obs.x0, h, obs.z0)], { fill: cols.side, stroke: ink, lineWidth: 1.2, wobble: 0.1 });
    inkPoly(ctx, [toS(obs.x0, 0, obs.z1), toS(obs.x1, 0, obs.z1), toS(obs.x1, h, obs.z1), toS(obs.x0, h, obs.z1)], { fill: cols.front, stroke: ink, lineWidth: 1.2, wobble: 0.1 });
    inkPoly(ctx, [toS(obs.x0, h, obs.z0), toS(obs.x1, h, obs.z0), toS(obs.x1, h, obs.z1), toS(obs.x0, h, obs.z1)], { fill: cols.top, stroke: ink, lineWidth: 1.2, wobble: 0.1 });
  }

  /**
   * Draw interactive indoor feature prop (巨型扭蛋机 / 沸腾大汤锅 / 冰镇冷柜).
   */
  drawInteriorProp(ctx, cam, prop, propState, elapsed) {
    const p = cam.worldToScreen(prop.x, 0, prop.z);
    const u = cam.zoom;
    if (p.sx < -90 || p.sx > cam.viewW + 90 || p.sy < -90 || p.sy > cam.viewH + 90) return;

    const usesLeft = propState?.usesLeft ?? prop.maxUses ?? 1;
    const ink = '#231E16';
    ctx.save();
    ctx.translate(p.sx, p.sy);

    if (prop.kind === 'gacha_machine') {
      // Pedestal + rainbow glass globe
      ctx.fillStyle = '#E04C3B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-u * 1.0, -u * 1.35, u * 2.0, u * 1.35, 5);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = 'rgba(182, 240, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(0, -u * 2.15, u * 0.98, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      const balls = ['#FFD166', '#2EE6A6', '#FF6B9D', '#8965F5'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = balls[i];
        ctx.beginPath();
        ctx.arc((-0.45 + (i % 2) * 0.72) * u, (-1.85 - Math.floor(i / 2) * 0.45) * u, u * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!cam.overviewMode) {
        this._drawPropBadge(ctx, u, usesLeft > 0 ? `E/拍掌 巨型扭蛋机 (${usesLeft})` : '扭蛋机已抽空', -u * 3.4);
      }
    } else if (prop.kind === 'soup_stove') {
      // Big terracotta pot + simmering golden-green broth & rising steam
      ctx.fillStyle = '#524942';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-u * 1.35, -u * 1.05, u * 2.7, u * 1.05, 5);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#FFB608';
      ctx.beginPath();
      ctx.ellipse(0, -u * 1.05, u * 1.15, u * 0.56, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      for (let s = 0; s < 3; s++) {
        const rise = ((elapsed * 1.4 + s * 0.35) % 1);
        ctx.strokeStyle = `rgba(255, 250, 232, ${0.75 * (1 - rise)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc((s - 1) * u * 0.55, -u * (1.2 + rise * 1.2), u * 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (!cam.overviewMode) {
        this._drawPropBadge(ctx, u, usesLeft > 0 ? '后厨沸腾大汤锅 (E喝汤/拍怪进锅!)' : '大汤锅 (拍怪进锅爆炒!)', -u * 2.45);
      }
    } else if (prop.kind === 'fridge_soda') {
      ctx.fillStyle = '#D8F1FB';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-u * 0.9, -u * 2.3, u * 1.8, u * 2.3, 4);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#38A8D8';
      ctx.fillRect(-u * 0.65, -u * 2.0, u * 1.3, u * 1.25);
      if (!cam.overviewMode) {
        this._drawPropBadge(ctx, u, usesLeft > 0 ? 'E 免费冰镇快乐水' : '冷柜已拿空', -u * 2.65);
      }
    }
    ctx.restore();
  }

  _drawPropBadge(ctx, u, text, yOffset) {
    ctx.font = `900 ${Math.max(9, Math.round(u * 0.64))}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF5CC';
    ctx.strokeStyle = '#231E16';
    ctx.lineWidth = 2.6;
    ctx.strokeText(text, 0, yOffset);
    ctx.fillText(text, 0, yOffset);
  }

  /**
   * Update smooth X-Ray transparency AND full roof cutaway for unlocked enterable interiors!
   */
  updateBuildingFade(dt, cam, playerX, playerZ) {
    const insideB = getInteriorBuildingAt(playerX, playerZ, 2.2);
    this.activeInterior = insideB;
    const pScr = cam.worldToScreen(playerX, 1.0, playerZ);
    const alphaSpeed = 1 - Math.exp(-10 * dt);

    for (const st of this.buildingStamps) {
      const b = st.b;
      let target = 1.0;

      if (insideB && b.id === insideB.id) {
        target = 0.03;
      } else {
        const behind = playerZ < b.z1 - 0.2 && playerX > b.x0 + 0.2;
        if (behind && !cam.overviewMode) {
          const cIso = cam.getCenterIso();
          const anchorY = cam.getAnchorY ? cam.getAnchorY() : cam.viewH * 0.52;
          const sx = cam.viewW * 0.5 + (st.originIx - cIso.ix) * cam.zoom + cam.shakeOx;
          const sy = anchorY + (st.originIy - cIso.iy) * cam.zoom + cam.shakeOy;
          const sw = st.wMeters * cam.zoom;
          const sh = st.hMeters * cam.zoom;
          if (pScr.sx >= sx + 12 && pScr.sx <= sx + sw - 12 && pScr.sy >= sy + 12 && pScr.sy <= sy + sh - 12) {
            target = isBuildingOpenEnterable(b) ? 0.24 : 0.44;
          }
        }
      }

      const prev = this.buildingFade.get(b.id) ?? 1.0;
      this.buildingFade.set(b.id, prev + (target - prev) * alphaSpeed);
    }
  }

  drawBuildingStamp(ctx, cam, st) {
    const cIso = cam.getCenterIso();
    const anchorY = cam.getAnchorY ? cam.getAnchorY() : cam.viewH * 0.52;
    const sx = cam.viewW * 0.5 + (st.originIx - cIso.ix) * cam.zoom + cam.shakeOx;
    const sy = anchorY + (st.originIy - cIso.iy) * cam.zoom + cam.shakeOy;
    const sw = st.wMeters * cam.zoom;
    const sh = st.hMeters * cam.zoom;

    if (sx + sw < -20 || sx > cam.viewW + 20 || sy + sh < -20 || sy > cam.viewH + 20) return;

    const fade = this.buildingFade.get(st.b.id) ?? 1.0;
    if (fade < 0.04) return;
    if (fade < 0.99) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.drawImage(st.canvas, sx, sy, sw, sh);
      ctx.restore();
    } else {
      ctx.drawImage(st.canvas, sx, sy, sw, sh);
    }
  }

  /**
   * Draw hand-inked subtropical Guangdong tree (kapok / bauhinia / palm / banyan).
   */
  drawTree(ctx, cam, tree, elapsed, state = null) {
    const base = cam.worldToScreen(tree.x, 0, tree.z);
    const rad = tree.r * cam.zoom;
    if (base.sx + rad * 2 < 0 || base.sx - rad * 2 > cam.viewW || base.sy + rad * 2 < 0 || base.sy - rad * 3 > cam.viewH) {
      return;
    }

    const shake = state?.shakeTimer > 0 ? Math.sin(elapsed * 42) * state.shakeTimer * 4.5 : 0;
    const sway = Math.sin(elapsed * 1.9 + tree.x * 0.3 + tree.z * 0.2) * (this.mode === 'rain' ? 2.4 : 1.1) + shake;
    const isNight = this.mode === 'nianli';
    const ink = isNight ? '#151B2E' : '#231E16';
    const trunkH = (tree.kind === 'palm' ? 4.6 : 3.2) * cam.zoom;

    ctx.save();
    // Dappled soft ground canopy shadow
    ctx.fillStyle = isNight ? 'rgba(10,14,28,0.34)' : 'rgba(65,83,143,0.18)';
    ctx.beginPath();
    ctx.ellipse(base.sx - rad * 0.45, base.sy - rad * 0.12, rad * 0.85, rad * 0.42, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isNight ? '#3E332B' : '#6A513C';
    ctx.lineWidth = Math.max(2, cam.zoom * 0.26);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.quadraticCurveTo(base.sx + sway * 0.3, base.sy - trunkH * 0.5, base.sx + sway, base.sy - trunkH);
    ctx.stroke();

    const cx = base.sx + sway;
    const cy = base.sy - trunkH;

    if (tree.kind === 'palm') {
      ctx.strokeStyle = isNight ? '#2B5B4A' : '#4E8C58';
      ctx.lineWidth = Math.max(1.8, cam.zoom * 0.22);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + sway * 0.03;
        const fx = cx + Math.cos(ang) * rad * 1.05;
        const fy = cy + Math.sin(ang) * rad * 0.55 + rad * 0.22;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo((cx + fx) * 0.5, cy - rad * 0.32, fx, fy);
        ctx.stroke();
      }
    } else {
      const palette = tree.kind === 'kapok'
        ? (this.mode === 'spring' ? ['#D96C59', '#EA8B71', '#88AA6E'] : isNight ? ['#34574D', '#436B5E', '#2A4741'] : ['#6E9B5D', '#85B16D', '#58824B'])
        : tree.kind === 'bauhinia'
          ? (this.mode === 'spring' ? ['#DB8CA6', '#F0B2C5', '#87A96D'] : isNight ? ['#365A52', '#477266', '#2B4A45'] : ['#76A463', '#8EBA78', '#5E8A4F'])
          : (isNight ? ['#2E534A', '#3D685C', '#24443E'] : ['#689659', '#7EAD6A', '#537C47']);

      const puffs = [
        [-rad * 0.36, -rad * 0.1, rad * 0.56, palette[2]],
        [rad * 0.36, -rad * 0.08, rad * 0.54, palette[0]],
        [0, -rad * 0.42, rad * 0.62, palette[1]],
      ];
      ctx.lineWidth = Math.max(1.0, cam.zoom * 0.1);
      for (const [ox, oy, pr, col] of puffs) {
        ctx.fillStyle = col;
        ctx.strokeStyle = ink;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    if (state && !state.looted) {
      const glintAlpha = 0.35 + Math.sin(elapsed * 4 + tree.x) * 0.25;
      ctx.fillStyle = `rgba(255, 224, 110, ${glintAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx + rad * 0.28, cy - rad * 0.42, Math.max(2, cam.zoom * 0.16), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawUmbrella(ctx, cam, u, state = null) {
    const base = cam.worldToScreen(u.x, 0, u.z);
    if (base.sx < -40 || base.sx > cam.viewW + 40 || base.sy < -40 || base.sy > cam.viewH + 40) return;
    const isCollapsed = state ? Boolean(state.collapsed) : (this.mode === 'rain');
    const popBump = state?.popTimer > 0 ? Math.sin(state.popTimer * Math.PI * 3) * 0.18 : 0;
    const poleH = (2.4 + popBump * 0.8) * cam.zoom;
    const r = ((isCollapsed ? 0.52 : 1.75) * (1 + popBump)) * cam.zoom;
    const ink = this.mode === 'nianli' ? '#151B2E' : '#231E16';
    ctx.save();
    ctx.fillStyle = this.mode === 'nianli' ? 'rgba(10,14,28,0.3)' : 'rgba(65,83,143,0.16)';
    ctx.beginPath();
    ctx.ellipse(base.sx - r * 0.25, base.sy, r * 0.72, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5B4938';
    ctx.lineWidth = Math.max(1.5, cam.zoom * 0.16);
    ctx.beginPath(); ctx.moveTo(base.sx, base.sy); ctx.lineTo(base.sx, base.sy - poleH); ctx.stroke();

    ctx.fillStyle = u.color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy - poleH, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isCollapsed) {
      ctx.fillStyle = '#FBF7EC';
      for (let w = 0; w < 4; w++) {
        ctx.beginPath();
        ctx.moveTo(base.sx, base.sy - poleH);
        ctx.ellipse(base.sx, base.sy - poleH, r * 0.94, r * 0.56, 0, w * Math.PI * 0.5, w * Math.PI * 0.5 + Math.PI * 0.24);
        ctx.closePath();
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(base.sx, base.sy - poleH - r * 0.06, r * 0.42, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawNianliArchway(ctx, cam, elapsed) {
    if (this.mode !== 'nianli') return;
    const a = MICRO_STAGES.plazaArch;
    const hw = a.width * 0.5;
    const pL0 = cam.worldToScreen(a.x - hw, 0, a.z);
    const pL1 = cam.worldToScreen(a.x - hw, a.height, a.z);
    const pR0 = cam.worldToScreen(a.x + hw, 0, a.z);
    const pR1 = cam.worldToScreen(a.x + hw, a.height, a.z);

    ctx.save();
    const midG = cam.worldToScreen(a.x, 0, a.z);
    const grd = ctx.createRadialGradient(midG.sx, midG.sy, 4, midG.sx, midG.sy, 11 * cam.zoom);
    grd.addColorStop(0, 'rgba(255, 198, 72, 0.36)');
    grd.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(midG.sx, midG.sy, 11 * cam.zoom, 6.5 * cam.zoom, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#C93228';
    ctx.lineWidth = Math.max(4, cam.zoom * 0.55);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pL0.sx, pL0.sy); ctx.lineTo(pL1.sx, pL1.sy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pR0.sx, pR0.sy); ctx.lineTo(pR1.sx, pR1.sy); ctx.stroke();

    ctx.strokeStyle = '#F6C647';
    ctx.lineWidth = Math.max(5, cam.zoom * 0.72);
    ctx.beginPath(); ctx.moveTo(pL1.sx - 6, pL1.sy); ctx.lineTo(pR1.sx + 6, pR1.sy); ctx.stroke();
    ctx.strokeStyle = '#C93228';
    ctx.lineWidth = Math.max(3, cam.zoom * 0.45);
    ctx.beginPath(); ctx.moveTo(pL1.sx - 4, pL1.sy); ctx.lineTo(pR1.sx + 4, pR1.sy); ctx.stroke();

    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const lx = pL1.sx + (pR1.sx - pL1.sx) * t + Math.sin(elapsed * 3.1 + i) * 2;
      const ly = pL1.sy + (pR1.sy - pL1.sy) * t + cam.zoom * 0.9;
      ctx.fillStyle = '#FF5538';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(lx, ly, cam.zoom * 0.42, cam.zoom * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const mx = (pL1.sx + pR1.sx) * 0.5;
    const my = (pL1.sy + pR1.sy) * 0.5 - cam.zoom * 0.5;
    ctx.font = `900 ${Math.max(10, Math.round(cam.zoom * 0.95))}px "PingFang SC", sans-serif`;
    ctx.fillStyle = '#FFE484';
    ctx.strokeStyle = '#6E1610';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.strokeText('摸鱼狂欢 · 歪汇灯会', mx, my);
    ctx.fillText('摸鱼狂欢 · 歪汇灯会', mx, my);
    ctx.restore();
  }

  /**
   * Draw screen-space dynamic weather (petals, dynamic rain intensity, storm tint, night lights & flashlight).
   */
  drawWeatherOverlay(ctx, cam, dt, elapsed, weatherState = null) {
    const phase = weatherState?.phase || (this.mode === 'rain' ? 'shower' : this.mode === 'nianli' ? 'night' : 'clear');
    const rainPower = weatherState?.rainPower ?? (this.mode === 'rain' ? 0.85 : 0);
    const isMobile = this.renderProfile === 'mobile';

    // Spring kapok/bauhinia petals drift in clear / breeze_petals weather
    if (this.mode === 'spring' && (phase === 'clear' || phase === 'breeze_petals')) {
      const windMult = phase === 'breeze_petals' ? 1.85 : 0.85;
      const petalCap = isMobile ? Math.ceil(this.petals.length * 0.58) : this.petals.length;
      ctx.save();
      for (let i = 0; i < petalCap; i++) {
        const pt = this.petals[i];
        pt.x += dt * pt.vx * windMult;
        pt.y += dt * pt.vy * (0.9 + Math.sin(elapsed * 2 + pt.phase) * 0.25);
        if (pt.y > 1.05) { pt.y = -0.04; pt.x = Math.random() * 1.15; }
        if (pt.x < -0.05) { pt.x = 1.05; }
        const sx = pt.x * cam.viewW;
        const sy = pt.y * cam.viewH;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(sx, sy, pt.size, pt.size * 0.55, elapsed * 1.4 + pt.phase, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Dynamic rainfall + storm atmospheric dimming
    if (rainPower > 0.05) {
      if (phase === 'storm') {
        ctx.fillStyle = 'rgba(20, 32, 54, 0.16)';
        ctx.fillRect(0, 0, cam.viewW, cam.viewH);
      }
      ctx.save();
      ctx.strokeStyle = phase === 'storm' ? 'rgba(218, 240, 255, 0.64)' : 'rgba(218, 236, 245, 0.48)';
      ctx.lineWidth = phase === 'storm' ? 1.45 : 1.15;
      ctx.lineCap = 'round';
      const activeCount = Math.floor(this.rainDrops.length * Math.min(1, rainPower) * (isMobile ? 0.55 : 1));
      for (let i = 0; i < activeCount; i++) {
        const drop = this.rainDrops[i];
        drop.x -= dt * drop.speed * (phase === 'storm' ? 0.24 : 0.16);
        drop.y += dt * drop.speed * (phase === 'storm' ? 1.1 : 0.92);
        if (drop.y > 1.05) { drop.y = -0.05; drop.x = Math.random() * 1.15; }
        if (drop.x < -0.05) { drop.x = 1.08; }
        const sx = drop.x * cam.viewW;
        const sy = drop.y * cam.viewH;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - drop.len * (phase === 'storm' ? 0.3 : 0.24), sy + drop.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle lightning sky pulse on strike (respecting reducedMotion!)
    if ((weatherState?.lightningFlash || 0) > 0 && !weatherState?.reducedMotion) {
      ctx.fillStyle = `rgba(225, 242, 255, ${Math.min(0.28, weatherState.lightningFlash * 0.55)})`;
      ctx.fillRect(0, 0, cam.viewW, cam.viewH);
    }

    // Night Raid warm lantern light pools + Pier/Garage lights + Player Flashlight Cone!
    if (this.mode === 'nianli') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glowPts = [
        [17, -15, 11, 'rgba(255, 200, 96, 0.25)'],
        [17, -36, 13, 'rgba(255, 178, 72, 0.28)'],
        [-58, -10, 10, 'rgba(105, 215, 255, 0.22)'],
        [-58, -34, 10, 'rgba(105, 215, 255, 0.22)'],
        [-13, 46, 9, 'rgba(255, 165, 76, 0.24)'],
        [12, 46, 9, 'rgba(255, 165, 76, 0.24)'],
        [34, 6.5, 8, 'rgba(95, 232, 168, 0.24)'],
        [67, -32, 10, 'rgba(255, 210, 92, 0.30)'],
        [108, -28, 12, 'rgba(255, 168, 78, 0.28)'],
        [133, -12, 10, 'rgba(255, 208, 110, 0.26)'],
        [-110, -118, 11, 'rgba(128, 138, 255, 0.26)'],
        [-12, -112, 11, 'rgba(128, 215, 255, 0.20)'],
      ];
      for (const [wx, wz, rM, col] of glowPts) {
        const p = cam.worldToScreen(wx, 0.5, wz);
        const rr = rM * cam.zoom * (0.95 + Math.sin(elapsed * 2.5 + wx) * 0.05);
        if (p.sx + rr < 0 || p.sx - rr > cam.viewW || p.sy + rr < 0 || p.sy - rr > cam.viewH) continue;
        if (isMobile) {
          ctx.fillStyle = col.replace(/[\d.]+\)$/, '0.14)');
          ctx.beginPath();
          ctx.ellipse(p.sx, p.sy, rr, rr * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(p.sx, p.sy, rr * 0.45, rr * 0.28, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const g = ctx.createRadialGradient(p.sx, p.sy, 2, p.sx, p.sy, rr);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(p.sx, p.sy, rr, rr * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Dynamic tactical flashlight cone in front of player
      const pl = weatherState?.player;
      if (pl && !cam.overviewMode) {
        const org = cam.worldToScreen(pl.x, 1.0, pl.z);
        const tipA = cam.worldToScreen(pl.x + Math.cos(pl.facing - 0.34) * 14, 0.2, pl.z + Math.sin(pl.facing - 0.34) * 14);
        const tipB = cam.worldToScreen(pl.x + Math.cos(pl.facing + 0.34) * 14, 0.2, pl.z + Math.sin(pl.facing + 0.34) * 14);
        const tipM = cam.worldToScreen(pl.x + Math.cos(pl.facing) * 14, 0.2, pl.z + Math.sin(pl.facing) * 14);
        const coneG = ctx.createLinearGradient(org.sx, org.sy, tipM.sx, tipM.sy);
        coneG.addColorStop(0, 'rgba(255, 240, 185, 0.34)');
        coneG.addColorStop(1, 'rgba(255, 232, 160, 0)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(org.sx, org.sy);
        ctx.lineTo(tipA.sx, tipA.sy);
        ctx.lineTo(tipB.sx, tipB.sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
