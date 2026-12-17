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
  if (finish !== 'dots' && finish !== 'stripes' && finish !== 'stars' && finish !== 'holographic') {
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

    // Subtle color-preserving cross wash so the chosen hue dominates the tornasol foil
    ctx.fillStyle = baseHex;
    ctx.globalAlpha = isDarkNeutral ? 0.24 : 0.34;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalAlpha = 1;

    // Diagonal prismatic sheen bands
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
    const motifColor = baseLum > 0.72 ? 'rgba(56, 46, 38, 0.35)' : 'rgba(250, 245, 232, 0.78)';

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
    }
  }

  const tex = finalizeTexture(canvas, true, false, 1, maxAnisotropy);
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
