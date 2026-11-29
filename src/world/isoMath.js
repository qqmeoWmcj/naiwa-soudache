/**
 * Clean-room Orthographic Isometric Projection & Hand-Inked Line Geometry
 * 100% original commercial-safe implementation for 《奶蛙异常区》.
 *
 * World axes (meters):
 *   +x = East, -x = West  (x in [-146, 146])
 *   +z = South, -z = North (z in [-146, 146])
 *   +y = Elevation upward (y >= 0)
 *
 * Camera sits in the South-West looking North-East (yaw = -24°, pitch = 34°):
 *   - Vertical edges remain strictly vertical (architectural orthographic feel).
 *   - Wide South facades (+z) and crisp West facades (-x) face the camera.
 *   - Depth increases along rz = x * SIN_Y + z * COS_Y (back-to-front painter's sort).
 */

export const ISO_YAW = (-24 * Math.PI) / 180;
export const ISO_PITCH = (34 * Math.PI) / 180;

export const COS_Y = Math.cos(ISO_YAW);
export const SIN_Y = Math.sin(ISO_YAW);
export const SIN_P = Math.sin(ISO_PITCH);
export const COS_P = Math.cos(ISO_PITCH);

// Sun shines from South-East-Up -> casts diagonal cool shadows toward North-West (-x, -z)
export const SUN_SHADOW_DX = -0.62;
export const SUN_SHADOW_DZ = -0.44;

/**
 * Project world (x, y, z) in meters into unscaled isometric plane coordinates (ix, iy) in meters.
 */
export function worldToIso(x, y, z) {
  const rx = x * COS_Y - z * SIN_Y;
  const rz = x * SIN_Y + z * COS_Y;
  return {
    ix: rx,
    iy: rz * SIN_P - y * COS_P,
    depth: rz,
  };
}

/**
 * Convert an unscaled isometric ground point (ix, iy, y=0) back to world (x, z).
 */
export function isoToWorld(ix, iy) {
  const rz = iy / SIN_P;
  return {
    x: ix * COS_Y + rz * SIN_Y,
    z: -ix * SIN_Y + rz * COS_Y,
  };
}

/**
 * Convert a 2D screen-aligned input vector (ux right, uy down) into a normalized world (dx, dz) direction.
 */
export function screenInputToWorldDir(ux, uy) {
  if (Math.abs(ux) < 1e-4 && Math.abs(uy) < 1e-4) return { x: 0, z: 0 };
  // Screen down (+uy) maps to +rz; screen right (+ux) maps to +rx
  const rx = ux;
  const rz = uy / SIN_P;
  let wx = rx * COS_Y + rz * SIN_Y;
  let wz = -rx * SIN_Y + rz * COS_Y;
  const len = Math.hypot(wx, wz) || 1;
  return { x: wx / len, z: wz / len };
}

/**
 * Camera controller with smooth follow, trauma shake offset, zoom punch,
 * and smooth M-key Tactical Overview transition covering the whole 180m x 180m block.
 */
export class IsoCamera {
  constructor() {
    this.x = 0;
    this.z = 48;
    this.targetX = 0;
    this.targetZ = 48;

    this.zoom = 13.5; // pixels per world meter
    this.baseCombatZoom = 13.5;
    this.overviewZoom = 4.6;
    this.overviewMode = false;

    this.viewW = 1280;
    this.viewH = 720;
    this.isPortrait = false;
    this.anchorYRatio = 0.52;
    this.shakeOx = 0;
    this.shakeOy = 0;
    this.shakeRoll = 0;
    this.zoomPunch = 0;
  }

  resize(w, h) {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);
    this.isPortrait = this.viewW < this.viewH * 0.92;
    const minDim = Math.min(this.viewW, this.viewH);
    const spanW = 308 * (Math.abs(COS_Y) + Math.abs(SIN_Y));
    const spanH = 308 * (Math.abs(SIN_Y) + Math.abs(COS_Y)) * SIN_P + 32;

    if (this.isPortrait) {
      // Portrait widens horizontal street view (~45m vs cramped ~36m) and lifts character anchor above bottom thumb zone
      this.baseCombatZoom = Math.max(8.0, Math.min(9.8, this.viewW * 0.022));
      this.anchorYRatio = 0.435;
      this.overviewZoom = Math.min((this.viewW * 0.90) / spanW, (this.viewH * 0.62) / spanH);
    } else if (this.viewH <= 440) {
      // Short mobile landscape (e.g. WeChat 844x300~390): scale zoom cleanly to visible height so buildings aren't cropped
      this.baseCombatZoom = Math.max(7.2, Math.min(10.4, this.viewH * 0.0265));
      this.anchorYRatio = 0.50;
      this.overviewZoom = Math.min((this.viewW * 0.80) / spanW, (this.viewH * 0.76) / spanH);
    } else {
      // Desktop & tall landscape
      this.baseCombatZoom = Math.max(10.8, Math.min(16.2, minDim * 0.0225));
      this.anchorYRatio = 0.52;
      // Overview fits the full 300m x 300m tilted block cleanly with safe margins
      this.overviewZoom = Math.min((this.viewW * 0.84) / spanW, (this.viewH * 0.84) / spanH);
    }
  }

  getAnchorY() {
    return this.viewH * (this.overviewMode && this.isPortrait ? 0.48 : this.anchorYRatio);
  }

  snapTo(wx, wz, overview = false) {
    this.overviewMode = overview;
    this.x = overview ? 0 : wx;
    this.z = overview ? -2 : wz;
    this.targetX = this.x;
    this.targetZ = this.z;
    this.zoom = overview ? this.overviewZoom : this.baseCombatZoom;
  }

  setOverview(enabled) {
    this.overviewMode = Boolean(enabled);
  }

  update(dt, focusX, focusZ, lookAheadX = 0, lookAheadZ = 0, shake = null, zoomPunch = 0) {
    this.zoomPunch = zoomPunch;
    if (this.overviewMode) {
      this.targetX = 0;
      this.targetZ = -4;
    } else {
      // Soft clamp inside 300m city edges so camera never shows huge empty void
      this.targetX = Math.max(-134, Math.min(134, focusX + lookAheadX * 3.2));
      this.targetZ = Math.max(-132, Math.min(132, focusZ + lookAheadZ * 2.8));
    }

    const followAlpha = 1 - Math.exp(-7.5 * dt);
    this.x += (this.targetX - this.x) * followAlpha;
    this.z += (this.targetZ - this.z) * followAlpha;

    const goalZoom = this.overviewMode ? this.overviewZoom : this.baseCombatZoom * (1 + zoomPunch);
    const zoomAlpha = 1 - Math.exp(-6.5 * dt);
    this.zoom += (goalZoom - this.zoom) * zoomAlpha;

    if (shake) {
      this.shakeOx = shake.ox * 18;
      this.shakeOy = shake.oz * 14;
      this.shakeRoll = shake.roll * 0.55;
    } else {
      this.shakeOx = 0;
      this.shakeOy = 0;
      this.shakeRoll = 0;
    }
  }

  getCenterIso() {
    return worldToIso(this.x, 0, this.z);
  }

  worldToScreen(wx, wy, wz) {
    const p = worldToIso(wx, wy, wz);
    const c = worldToIso(this.x, 0, this.z);
    return {
      sx: this.viewW * 0.5 + (p.ix - c.ix) * this.zoom + this.shakeOx,
      sy: this.getAnchorY() + (p.iy - c.iy) * this.zoom + this.shakeOy,
      depth: p.depth,
    };
  }

  screenToWorld(sx, sy) {
    const c = worldToIso(this.x, 0, this.z);
    const ix = c.ix + (sx - this.viewW * 0.5 - this.shakeOx) / this.zoom;
    const iy = c.iy + (sy - this.getAnchorY() - this.shakeOy) / this.zoom;
    return isoToWorld(ix, iy);
  }
}

/**
 * Deterministic PRNG (Mulberry32) so hand-inked wobble & watercolor textures stay rock-steady (zero jitter buzz).
 */
export function makeRng(seed = 1337) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Draw a subtly wobbled architectural ink line between two points using a deterministic seed.
 */
export function inkLine(ctx, x1, y1, x2, y2, wobble = 0.65, seed = 1) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const steps = Math.max(2, Math.min(8, Math.floor(len / 18)));
  const nx = -dy / len;
  const ny = dx / len;
  const rng = makeRng(seed);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jitter = (rng() - 0.5) * 2 * wobble;
    ctx.lineTo(x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * Draw a closed polygon with optional fill and deterministic hand-inked outline.
 */
export function inkPoly(ctx, pts, { fill = null, stroke = '#231E16', lineWidth = 1.25, wobble = 0.55, seed = 1 } = {}) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (wobble <= 0.05) {
      ctx.stroke();
    } else {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        inkLine(ctx, a[0], a[1], b[0], b[1], wobble, seed + i * 31);
      }
    }
  }
}

/**
 * Exact isometric depth comparator for an AABB [x0,x1]x[z0,z1] vs a point (px, pz).
 * Returns true if point (px, pz) should be drawn AFTER (in front of) the box.
 */
export function isPointInFrontOfBox(px, pz, box) {
  // Camera is in South-West (+z, -x).
  // If point is south of south-wall (pz >= box.z1) or west of west-wall (px <= box.x0), it is in front.
  if (pz >= box.z1 - 0.1) return true;
  if (px <= box.x0 + 0.1) return true;
  if (pz <= box.z0 + 0.1) return false;
  if (px >= box.x1 - 0.1) return false;
  // Fallback compare depth
  const pDepth = px * SIN_Y + pz * COS_Y;
  const bDepth = ((box.x0 + box.x1) * 0.5) * SIN_Y + ((box.z0 + box.z1) * 0.5) * COS_Y;
  return pDepth >= bDepth;
}
