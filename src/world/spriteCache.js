/**
 * 高精透明精灵图（.webp）预加载与异步缓存器
 * 供 Canvas 2D 等距世界渲染层直接零卡顿调用（支持优雅回退矢量绘制）。
 */

const cache = new Map();

export function getSpriteImage(url) {
  if (!url) return null;
  let entry = cache.get(url);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    entry = { img, loaded: false, failed: false };
    img.onload = () => { entry.loaded = true; };
    img.onerror = () => { entry.failed = true; };
    img.src = url;
    cache.set(url, entry);
  }
  return entry.loaded && !entry.failed && entry.img.naturalWidth > 0 ? entry.img : null;
}

export function preloadSprites(urls = []) {
  for (const url of urls) {
    if (url) getSpriteImage(url);
  }
}
