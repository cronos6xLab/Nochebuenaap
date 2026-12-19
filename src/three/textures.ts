import * as THREE from 'three';
import type { BaseStyleId, GiftFinishId } from '../types/tree';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  nearest = false,
  repeat = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) {
    tex.repeat.set(repeat, repeat);
  }
  if (nearest) {
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
  } else {
    tex.anisotropy = Math.min(8, maxAnisotropy);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG for clean repeatable procedural textures */
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(18, 22, 18, 0.42)');
  grad.addColorStop(0.55, 'rgba(18, 22, 18, 0.16)');
  grad.addColorStop(1, 'rgba(18, 22, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = finalizeTexture(canvas, true, false, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getSnowflakeTexture(): THREE.CanvasTexture {
  const key = 'snowflake_particle';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = finalizeTexture(canvas, true, false, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getPedestalTexture(
  baseStyle: BaseStyleId,
  maxAnisotropy = 4
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const mapKey = `pedestal_map_${baseStyle}`;
  const bumpKey = `pedestal_bump_${baseStyle}`;
  if (textureCache.has(mapKey) && textureCache.has(bumpKey)) {
    return {
      map: textureCache.get(mapKey)!,
      bumpMap: textureCache.get(bumpKey)!,
    };
  }

  const rand = mulberry32(baseStyle.charCodeAt(0) * 997 + 13);
  const [canvas, ctx] = createCanvas(512, 512);
  const [bCanvas, bCtx] = createCanvas(512, 512);

  if (baseStyle === 'terrazzo') {
    ctx.fillStyle = '#EAE8DF';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    // Soft cloudy mineral plaster base
    for (let i = 0; i < 180; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 16 + rand() * 44;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,254,250,0.22)' : 'rgba(210,206,194,0.16)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Terrazzo mineral flecks matching the reference pedestal
    const chips = ['#D4D0C4', '#C2BEB0', '#A8A99D', '#DFD9C9', '#8E9489', '#B9AE9A'];
    for (let i = 0; i < 650; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const sz = 1.5 + rand() * 4.5;
      ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
      ctx.beginPath();
      ctx.ellipse(x, y, sz, sz * (0.55 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = rand() > 0.5 ? '#969696' : '#6C6C6C';
      bCtx.fillRect(x, y, sz, sz);
    }
  } else if (baseStyle === 'wood') {
    ctx.fillStyle = '#8E623E';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    // Concentric warm timber rings
    for (let r = 8; r < 340; r += 7) {
      ctx.strokeStyle = r % 14 === 0 ? 'rgba(72, 43, 21, 0.35)' : 'rgba(176, 130, 86, 0.25)';
      ctx.lineWidth = 2 + rand() * 2.5;
      ctx.beginPath();
      ctx.arc(256, 256, r + Math.sin(r * 0.15) * 3, 0, Math.PI * 2);
      ctx.stroke();

      bCtx.strokeStyle = r % 14 === 0 ? '#6A6A6A' : '#969696';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.arc(256, 256, r, 0, Math.PI * 2);
      bCtx.stroke();
    }
  } else if (baseStyle === 'snow') {
    ctx.fillStyle = '#EEF5FA';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#828282';
    bCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 8 + rand() * 26;
      ctx.fillStyle = rand() > 0.4 ? 'rgba(255,255,255,0.45)' : 'rgba(205,224,238,0.28)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = rand() > 0.5 ? '#A2A2A2' : '#6E6E6E';
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.5, 0, Math.PI * 2);
      bCtx.fill();
    }
    // Frost sparkle specks
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
  } else if (baseStyle === 'marble') {
    ctx.fillStyle = '#25292E';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    for (let v = 0; v < 22; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(218, 195, 145, 0.25)' : 'rgba(215, 222, 232, 0.16)';
      ctx.lineWidth = 1 + rand() * 2.5;
      ctx.beginPath();
      let x = rand() * 512;
      let y = 0;
      ctx.moveTo(x, y);
      for (let s = 0; s < 16; s++) {
        x += (rand() - 0.45) * 48;
        y += 34;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    // Minecraft snowy grass block top
    const [pCanvas, pCtx] = createCanvas(16, 16);
    const [pbCanvas, pbCtx] = createCanvas(16, 16);
    const greens = ['#5C963E', '#67A345', '#518736', '#72AF4E', '#4A7B30'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        pCtx.fillStyle = greens[Math.floor(rand() * greens.length)];
        pCtx.fillRect(x, y, 1, 1);
        pbCtx.fillStyle = rand() > 0.5 ? '#969696' : '#6A6A6A';
        pbCtx.fillRect(x, y, 1, 1);
      }
    }
    const map = finalizeTexture(pCanvas, true, true, 1, maxAnisotropy);
    const bumpMap = finalizeTexture(pbCanvas, false, true, 1, maxAnisotropy);
    textureCache.set(mapKey, map);
    textureCache.set(bumpKey, bumpMap);
    return { map, bumpMap };
  }

  const map = finalizeTexture(canvas, true, false, 1, maxAnisotropy);
  const bumpMap = finalizeTexture(bCanvas, false, false, 1, maxAnisotropy);
  textureCache.set(mapKey, map);
  textureCache.set(bumpKey, bumpMap);
  return { map, bumpMap };
}

export function getMinecraftPixelTexture(
  kind: 'leaves' | 'bark' | 'grassSide' | 'dirt' | 'snowGrassSide' | 'giftWrap',
  baseHex: string
): THREE.CanvasTexture {
  const key = `mc_${kind}_${baseHex}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(16, 16);
  const rand = mulberry32(key.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17));
  const baseColor = new THREE.Color(baseHex);
  const hsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(hsl);

  if (kind === 'leaves') {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const delta = (rand() - 0.5) * 0.14;
        const c = new THREE.Color().setHSL(
          hsl.h,
          Math.min(1, Math.max(0.05, hsl.s + (rand() - 0.5) * 0.08)),
          Math.min(0.92, Math.max(0.08, hsl.l + delta))
        );
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (kind === 'bark') {
    const barkShades = ['#593E27', '#6B4B30', '#4A331F', '#785638'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const stripe = (x + Math.floor(rand() * 2)) % 4 === 0 ? 2 : Math.floor(rand() * barkShades.length);
        ctx.fillStyle = barkShades[stripe];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (kind === 'grassSide' || kind === 'snowGrassSide') {
    const dirt = ['#7A5437', '#6B482E', '#8A6242', '#5F3F28'];
    const topCol =
      kind === 'snowGrassSide'
        ? ['#EFF6FB', '#DFECF5', '#FFFFFF']
        : ['#5C963E', '#67A345', '#518736'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edgeDepth = 3 + ((x * 7) % 3);
        if (y < edgeDepth) {
          ctx.fillStyle = topCol[Math.floor(rand() * topCol.length)];
        } else {
          ctx.fillStyle = dirt[Math.floor(rand() * dirt.length)];
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (kind === 'dirt') {
    const dirt = ['#7A5437', '#6B482E', '#8A6242', '#5F3F28'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = dirt[Math.floor(rand() * dirt.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else {
    // Pixel-art shaded gift wrap
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x === 0 || x === 15 || y === 0 || y === 15;
        const delta = border ? -0.08 : (rand() - 0.5) * 0.06;
        const c = new THREE.Color().setHSL(
          hsl.h,
          hsl.s,
          Math.min(0.95, Math.max(0.08, hsl.l + delta))
        );
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  const tex = finalizeTexture(canvas, true, true, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getGiftPatternTexture(
  finish: GiftFinishId,
  baseHex: string,
  ribbonHex: string,
  maxAnisotropy = 4
): THREE.CanvasTexture | null {
  const patterned: GiftFinishId[] = [
    'dots',
    'stripes',
    'stars',
    'snowflakes',
    'plaid',
    'candy',
    'trees',
    'holographic',
  ];
  if (!patterned.includes(finish)) {
    return null;
  }

  const key = `gift_tex_${finish}_${baseHex}_${ribbonHex}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(256, 256);

  if (finish === 'holographic') {
    const base = new THREE.Color(baseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);

    const wrapHue = (h: number) => ((h % 1) + 1) % 1;
    const hexFromHsl = (h: number, s: number, l: number) =>
      `#${new THREE.Color().setHSL(wrapHue(h), Math.min(1, Math.max(0, s)), Math.min(0.95, Math.max(0.08, l))).getHexString()}`;

    const isDarkNeutral = hsl.l < 0.18;
    const isLightNeutral = hsl.l > 0.82;

    const c0 = baseHex;
    const c1 = isDarkNeutral
      ? '#253D5B'
      : isLightNeutral
        ? '#F6D8E4'
        : hexFromHsl(hsl.h + 0.085, Math.max(0.55, hsl.s + 0.15), Math.min(0.76, hsl.l + 0.14));
    const c2 = isDarkNeutral
      ? '#4A285C'
      : isLightNeutral
        ? '#D9F1F6'
        : hexFromHsl(hsl.h - 0.11, Math.max(0.55, hsl.s + 0.12), Math.min(0.78, hsl.l + 0.18));
    const c3 = isDarkNeutral
      ? '#1E5252'
      : isLightNeutral
        ? '#E6E0F8'
        : hexFromHsl(hsl.h + 0.19, Math.max(0.5, hsl.s + 0.1), Math.min(0.74, hsl.l + 0.12));

    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0.0, c0);
    grad.addColorStop(0.24, c1);
    grad.addColorStop(0.5, c2);
    grad.addColorStop(0.76, c3);
    grad.addColorStop(1.0, c0);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = baseHex;
    ctx.globalAlpha = isDarkNeutral ? 0.24 : 0.34;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalAlpha = 1;

    for (let i = -256; i < 512; i += 28) {
      const bandGrad = ctx.createLinearGradient(i, 0, i - 140, 256);
      bandGrad.addColorStop(0, 'rgba(255,255,255,0.26)');
      bandGrad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      bandGrad.addColorStop(1, 'rgba(255,255,255,0.22)');
      ctx.fillStyle = bandGrad;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 12, 0);
      ctx.lineTo(i - 140, 256);
      ctx.lineTo(i - 152, 256);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    const baseLum = new THREE.Color(baseHex).getHSL({ h: 0, s: 0, l: 0 }).l;
    const motifColor = baseLum > 0.72 ? 'rgba(56, 46, 38, 0.42)' : 'rgba(252, 248, 240, 0.88)';

    if (finish === 'dots') {
      ctx.fillStyle = motifColor;
      const step = 32;
      for (let y = 0; y < 256; y += step) {
        for (let x = 0; x < 256; x += step) {
          const offsetX = (y / step) % 2 === 0 ? 0 : step / 2;
          ctx.beginPath();
          ctx.arc((x + offsetX) % 256, y + 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (finish === 'stripes') {
      ctx.fillStyle = motifColor;
      for (let x = 0; x < 256; x += 32) {
        ctx.fillRect(x, 0, 9, 256);
      }
      ctx.fillStyle = ribbonHex;
      ctx.globalAlpha = 0.28;
      for (let x = 14; x < 256; x += 32) {
        ctx.fillRect(x, 0, 4, 256);
      }
      ctx.globalAlpha = 1;
    } else if (finish === 'stars') {
      ctx.fillStyle = '#F6DF9A';
      const positions = [
        [32, 34], [96, 28], [168, 42], [224, 30],
        [58, 96], [134, 88], [202, 102],
        [28, 162], [104, 154], [174, 168], [232, 158],
        [64, 224], [142, 218], [210, 228],
      ];
      for (const [cx, cy] of positions) {
        drawTinyStar(ctx, cx, cy, 5, 9, 4);
      }
    } else if (finish === 'snowflakes') {
      ctx.strokeStyle = motifColor;
      ctx.fillStyle = motifColor;
      ctx.lineCap = 'round';
      const flakes: [number, number, number][] = [
        [36, 36, 15], [128, 32, 12], [214, 44, 16],
        [78, 104, 17], [174, 108, 13],
        [34, 176, 13], [126, 172, 16], [220, 178, 14],
        [78, 232, 12], [178, 232, 15],
      ];
      for (const [cx, cy, r] of flakes) {
        drawSnowflake(ctx, cx, cy, r);
      }
      // Subtle falling frost specks between snowflakes
      const specks = [
        [14, 96], [122, 92], [238, 102], [68, 148],
        [176, 144], [24, 228], [134, 228], [240, 224],
      ];
      for (const [sx, sy] of specks) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (finish === 'plaid') {
      // Classic festive Scottish tartan plaid
      ctx.save();
      ctx.fillStyle = ribbonHex;
      ctx.globalAlpha = 0.42;
      for (let i = 0; i < 256; i += 64) {
        ctx.fillRect(i, 0, 22, 256);
        ctx.fillRect(0, i, 256, 22);
      }
      ctx.fillStyle = baseLum > 0.65 ? '#284A3A' : '#131A16';
      ctx.globalAlpha = 0.28;
      for (let i = 34; i < 256; i += 64) {
        ctx.fillRect(i, 0, 12, 256);
        ctx.fillRect(0, i, 256, 12);
      }
      ctx.fillStyle = '#F7E7B8';
      ctx.globalAlpha = 0.72;
      for (let i = 10; i < 256; i += 64) {
        ctx.fillRect(i, 0, 2.5, 256);
        ctx.fillRect(0, i, 256, 2.5);
      }
      ctx.restore();
    } else if (finish === 'candy') {
      // Diagonal candy-cane stripes
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-Math.PI / 4);
      ctx.translate(-256, -256);
      for (let x = 0; x < 512; x += 36) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(x, 0, 14, 512);
        ctx.fillStyle = ribbonHex;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(x + 17, 0, 4, 512);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else if (finish === 'trees') {
      // Mini Nordic pine trees with tiny golden stars
      const treeColor = baseLum > 0.68 ? '#23533E' : 'rgba(244, 249, 245, 0.88)';
      const trunkColor = baseLum > 0.68 ? '#6D482E' : '#D9B878';
      const rows = [
        [36, 44], [100, 44], [164, 44], [228, 44],
        [68, 128], [132, 128], [196, 128],
        [36, 212], [100, 212], [164, 212], [228, 212],
      ];
      for (const [tx, ty] of rows) {
        ctx.fillStyle = trunkColor;
        ctx.fillRect(tx - 3, ty + 14, 6, 8);
        ctx.fillStyle = treeColor;
        // 3 stacked pine triangles
        for (let k = 0; k < 3; k++) {
          const topY = ty - 20 + k * 9;
          const halfW = 8 + k * 4.5;
          ctx.beginPath();
          ctx.moveTo(tx, topY);
          ctx.lineTo(tx - halfW, topY + 14);
          ctx.lineTo(tx + halfW, topY + 14);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#F5CF6B';
        drawTinyStar(ctx, tx, ty - 22, 5, 4.5, 2);
      }
    }
  }

  const tex = finalizeTexture(canvas, true, false, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

export function getGiftTagTexture(accentHex: string): THREE.CanvasTexture {
  const key = `gift_tag_${accentHex}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(128, 192);
  ctx.fillStyle = '#FBF7EE';
  ctx.fillRect(0, 0, 128, 192);

  // Subtle decorative border frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 108, 172);

  // Eyelet punch ring near top center
  ctx.fillStyle = '#D4A84B';
  ctx.beginPath();
  ctx.arc(64, 30, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5C4422';
  ctx.beginPath();
  ctx.arc(64, 30, 5, 0, Math.PI * 2);
  ctx.fill();

  // Tiny festive gold star emblem
  ctx.fillStyle = accentHex;
  drawTinyStar(ctx, 64, 72, 5, 16, 7);

  // Handwritten-style "Para / De" lines
  ctx.strokeStyle = 'rgba(23, 33, 27, 0.32)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const ly of [112, 134, 156]) {
    ctx.beginPath();
    ctx.moveTo(26, ly);
    ctx.lineTo(102, ly);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas, true, false, 1, 4);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}

function drawSnowflake(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.lineWidth = 1.9;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x2 = cx + Math.cos(a) * r;
    const y2 = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Small crystalline V-branches
    const midX = cx + Math.cos(a) * (r * 0.62);
    const midY = cy + Math.sin(a) * (r * 0.62);
    for (const dir of [-1, 1]) {
      const ba = a + dir * 0.65;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + Math.cos(ba) * (r * 0.34), midY + Math.sin(ba) * (r * 0.34));
      ctx.stroke();
    }
  }
}

export function getCandyCaneTexture(): THREE.CanvasTexture {
  const key = 'orn_candycane_stripes';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#D92638';
  for (let i = -128; i < 256; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 12, 0);
    ctx.lineTo(i + 128 + 12, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Thin peppermint green accent pin-stripe
  ctx.fillStyle = '#2A9D65';
  for (let i = -128; i < 256; i += 56) {
    ctx.beginPath();
    ctx.moveTo(i + 16, 0);
    ctx.lineTo(i + 19, 0);
    ctx.lineTo(i + 128 + 19, 128);
    ctx.lineTo(i + 128 + 16, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = finalizeTexture(canvas, true, false, 2, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getPeppermintSwirlTexture(): THREE.CanvasTexture {
  const key = 'orn_peppermint_swirl';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const segments = 6;
  ctx.fillStyle = '#E0283B';
  for (let i = 0; i < segments; i++) {
    const startA = (i / segments) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let t = 0; t <= 24; t++) {
      const f = t / 24;
      const r = f * 124;
      const a = startA + f * 1.45;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    for (let t = 24; t >= 0; t--) {
      const f = t / 24;
      const r = f * 124;
      const a = startA + 0.44 + f * 1.45;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Glossy candy outer rim
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.stroke();

  const tex = finalizeTexture(canvas, true, false, 1, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getGingerbreadCookieTexture(): THREE.CanvasTexture {
  const key = 'orn_gingerbread_cookie';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 118, 12, 128, 128, 126);
  grad.addColorStop(0, '#C87D44');
  grad.addColorStop(0.85, '#9F5928');
  grad.addColorStop(1, '#7D411A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Scalloped white icing ring
  ctx.strokeStyle = '#FFFDF7';
  ctx.lineWidth = 10;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cute icing face
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.arc(96, 106, 11, 0, Math.PI * 2);
  ctx.arc(160, 106, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2A1810';
  ctx.beginPath();
  ctx.arc(96, 106, 5.5, 0, Math.PI * 2);
  ctx.arc(160, 106, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(230, 80, 90, 0.55)';
  ctx.beginPath();
  ctx.arc(76, 132, 12, 0, Math.PI * 2);
  ctx.arc(180, 132, 12, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = '#FFFDF7';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 126, 36, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  const tex = finalizeTexture(canvas, true, false, 1, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getSocialLogoTexture(
  platform: import('../types/tree').SocialPlatformId
): THREE.CanvasTexture {
  const key = `social_medallion_${platform}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  // Background fill per social platform brand
  if (platform === 'instagram') {
    const grad = ctx.createLinearGradient(24, 232, 232, 24);
    grad.addColorStop(0, '#FEDA75');
    grad.addColorStop(0.28, '#FA7E1E');
    grad.addColorStop(0.55, '#D62976');
    grad.addColorStop(0.8, '#962FBF');
    grad.addColorStop(1, '#4F5BD5');
    ctx.fillStyle = grad;
  } else if (platform === 'facebook') {
    ctx.fillStyle = '#1877F2';
  } else if (platform === 'tiktok') {
    ctx.fillStyle = '#0F131A';
  } else if (platform === 'whatsapp') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#44E67B');
    grad.addColorStop(1, '#18A84C');
    ctx.fillStyle = grad;
  } else if (platform === 'x') {
    ctx.fillStyle = '#0D1117';
  } else if (platform === 'telegram') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(1, '#1C8ADB');
    ctx.fillStyle = grad;
  } else {
    // youtube
    ctx.fillStyle = '#E62117';
  }
  ctx.fillRect(0, 0, 256, 256);

  // Subtle top glossy reflection arc on medallion
  const sheen = ctx.createRadialGradient(96, 68, 8, 128, 128, 130);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.04)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp recognizable vector emblem in white
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (platform === 'instagram') {
    // Rounded camera square + lens + flash dot
    ctx.lineWidth = 14;
    roundRectPath(ctx, 64, 64, 128, 128, 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(164, 92, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (platform === 'facebook') {
    // Bold iconic 'f'
    ctx.font = '900 176px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('f', cx + 6, cy + 16);
  } else if (platform === 'tiktok') {
    // Layered cyan/magenta/white musical note
    const drawNote = (dx: number, dy: number, color: string) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(142, 66);
      ctx.lineTo(142, 152);
      ctx.arc(110, 152, 32, 0, Math.PI * 1.48, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(142, 74);
      ctx.quadraticCurveTo(154, 104, 186, 108);
      ctx.stroke();
      ctx.restore();
    };
    drawNote(-5, -4, '#25F4EE');
    drawNote(5, 4, '#FE2C55');
    drawNote(0, 0, '#FFFFFF');
  } else if (platform === 'whatsapp') {
    // Chat bubble outline + crisp telephone handset
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 64, 0.72 * Math.PI, 2.45 * Math.PI);
    ctx.lineTo(68, 186);
    ctx.closePath();
    ctx.stroke();

    // Handset glyph
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(cx + 8, cy - 10, 34, 0.52 * Math.PI, 1.05 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(102, 104, 11, 0, Math.PI * 2);
    ctx.arc(154, 150, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (platform === 'x') {
    // Crisp modern X glyph
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(74, 68);
    ctx.lineTo(182, 188);
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(180, 68);
    ctx.lineTo(76, 188);
    ctx.stroke();
    // Double diagonal ribbon look
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(92, 68);
    ctx.lineTo(192, 188);
    ctx.stroke();
  } else if (platform === 'telegram') {
    // Crisp paper airplane
    ctx.beginPath();
    ctx.moveTo(186, 74);
    ctx.lineTo(60, 124);
    ctx.lineTo(106, 140);
    ctx.lineTo(164, 96);
    ctx.lineTo(122, 148);
    ctx.lineTo(162, 182);
    ctx.closePath();
    ctx.fill();
  } else {
    // YouTube rounded screen + bold play triangle
    roundRectPath(ctx, 52, 76, 152, 104, 28);
    ctx.fill();
    ctx.fillStyle = '#E62117';
    ctx.beginPath();
    ctx.moveTo(110, 102);
    ctx.lineTo(160, 128);
    ctx.lineTo(110, 154);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Golden ornament border ring
  ctx.strokeStyle = '#E5BE5C';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();

  const tex = finalizeTexture(canvas, true, false, 1, 4);
  textureCache.set(key, tex);
  return tex;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function getCabinWoodWallTexture(): THREE.CanvasTexture {
  const key = 'env_cabin_wood_wall';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(512, 512);
  const rand = mulberry32(4219);

  // Horizontal rustic timber planks/logs
  const logCount = 8;
  const logH = 512 / logCount;
  for (let i = 0; i < logCount; i++) {
    const y0 = i * logH;
    const grad = ctx.createLinearGradient(0, y0, 0, y0 + logH);
    grad.addColorStop(0.0, '#2B1910');
    grad.addColorStop(0.14, '#5E3922');
    grad.addColorStop(0.45, '#73482B');
    grad.addColorStop(0.84, '#4B2C19');
    grad.addColorStop(1.0, '#1E110A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y0, 512, logH);

    // Woodgrain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y0 + 6 + rand() * (logH - 12);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(32, 16, 8, 0.25)' : 'rgba(176, 122, 74, 0.14)';
      ctx.lineWidth = 1 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(160, gy + (rand() - 0.5) * 6, 340, gy + (rand() - 0.5) * 6, 512, gy);
      ctx.stroke();
    }

    // Occasional timber knot
    const kx = 70 + ((i * 173) % 380);
    const ky = y0 + logH * 0.5;
    ctx.fillStyle = 'rgba(38, 20, 10, 0.45)';
    ctx.beginPath();
    ctx.ellipse(kx, ky, 14, 6, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(canvas, true, false, 2, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getStoneBrickTexture(): THREE.CanvasTexture {
  const key = 'env_cabin_stone_hearth';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(256, 256);
  const rand = mulberry32(8123);

  ctx.fillStyle = '#3A322C';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#6B5B50', '#7D6A5B', '#584B43', '#877566', '#5E4D42'];
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < 288; x += 64) {
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      roundRectPath(ctx, x + offset + 3, r * rowH + 3, 58, rowH - 6, 6);
      ctx.fill();
    }
  }

  const tex = finalizeTexture(canvas, true, false, 1, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getSkyGradientTexture(
  kind: 'studio' | 'sunset' | 'aurora' | 'night'
): THREE.CanvasTexture {
  const key = `env_sky_grad_${kind}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = createCanvas(32, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (kind === 'studio') {
    grad.addColorStop(0.0, '#3C93DF');
    grad.addColorStop(0.38, '#72B9F0');
    grad.addColorStop(0.72, '#BBE0FA');
    grad.addColorStop(1.0, '#E8F4FC');
  } else if (kind === 'sunset') {
    grad.addColorStop(0.0, '#3D2E5E');
    grad.addColorStop(0.28, '#9E4B68');
    grad.addColorStop(0.56, '#E67C4F');
    grad.addColorStop(0.8, '#F9B06B');
    grad.addColorStop(1.0, '#FDE0AA');
  } else if (kind === 'aurora') {
    grad.addColorStop(0.0, '#040B14');
    grad.addColorStop(0.45, '#071B2A');
    grad.addColorStop(0.78, '#0D333D');
    grad.addColorStop(1.0, '#133F46');
  } else {
    grad.addColorStop(0.0, '#060C1A');
    grad.addColorStop(0.55, '#0F1B33');
    grad.addColorStop(1.0, '#1B2D4F');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);

  const tex = finalizeTexture(canvas, true, false, 1, 1);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}

function drawTinyStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
  ctx.fill();
}

export function disposeCachedTextures() {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
}
