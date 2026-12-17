import { ENVIRONMENT_THEMES, type EnvironmentId, type Language } from '../types/tree';

export interface StoryCopy {
  brand: string;
  headlineLine1: string;
  headlineLine2: string;
  subtitle: string;
  stickerGuideTop: string;
  stickerGuidePill: string;
  footer: string;
}

export function buildStoryCopy(ownerName: string, lang: Language): StoryCopy {
  const cleanName = ownerName.trim() || (lang === 'es' ? 'Mi árbol' : 'My tree');
  if (lang === 'en') {
    return {
      brand: 'Nochebuena',
      headlineLine1: 'Leave me a gift',
      headlineLine2: 'under my tree!',
      subtitle: `${cleanName}'s tree · Unwraps Dec 25`,
      stickerGuideTop: 'PLACE LINK STICKER HERE',
      stickerGuidePill: 'Tap here to leave me a gift',
      footer: 'Free · No sign-up · Nochebuena',
    };
  }
  return {
    brand: 'Nochebuena',
    headlineLine1: '¡Déjame un regalo',
    headlineLine2: 'bajo mi árbol!',
    subtitle: `El árbol de ${cleanName} · Se abren el 25 de dic.`,
    stickerGuideTop: 'PEGA AQUÍ TU STICKER DE ENLACE',
    stickerGuidePill: 'Toca aquí para dejarme un regalo',
    footer: 'Gratis · Sin crear cuenta · Nochebuena',
  };
}

export function buildStoryFileName(ownerName: string): string {
  const slug = ownerName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return `historia-nochebuena-${slug || 'mi-arbol'}.jpg`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export interface GeneratedStoryCard {
  dataUrl: string;
  blob: Blob;
  file: File;
  fileName: string;
}

/**
 * Generates a studio-quality 1080x1920 (9:16) Instagram Story PNG featuring
 * a live 3D snapshot of the user's customized Christmas tree plus a clearly
 * marked Link Sticker drop zone so posting to IG Stories takes seconds.
 */
export async function generateInstagramStoryCard(params: {
  ownerName: string;
  environment: EnvironmentId;
  lang: Language;
  treeSnapshotDataUrl: string | null;
}): Promise<GeneratedStoryCard> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for Instagram Story card.');
  }

  const theme = ENVIRONMENT_THEMES[params.environment] ?? ENVIRONMENT_THEMES.studio;
  const isDark = theme.isDark;
  const copy = buildStoryCopy(params.ownerName, params.lang);

  // 1. Background gradient matched to the user's tree environment
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, theme.bgHex);
  bgGrad.addColorStop(0.55, theme.horizonHex);
  bgGrad.addColorStop(1, theme.bgHex);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial halo behind the tree
  const halo = ctx.createRadialGradient(W / 2, 920, 80, W / 2, 920, 560);
  if (isDark) {
    halo.addColorStop(0, 'rgba(255, 222, 150, 0.14)');
    halo.addColorStop(1, 'rgba(255, 222, 150, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  }
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Decorative stars / snow dust
  for (let i = 0; i < 64; i++) {
    const sx = ((i * 197 + 53) % 1020) + 30;
    const sy = ((i * 311 + 89) % 1820) + 50;
    const sr = 1.6 + (i % 4) * 1.1;
    ctx.fillStyle = isDark
      ? `rgba(255, 248, 225, ${0.18 + (i % 5) * 0.1})`
      : `rgba(26, 49, 36, ${0.05 + (i % 4) * 0.025})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const primaryText = isDark ? '#F5F5F0' : '#17211B';
  const secondaryText = isDark ? '#C9D2CE' : '#525E56';

  // 2. Editorial Header (respecting Instagram Story top safe zone)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = secondaryText;
  ctx.font = 'italic 500 44px Georgia, "Cormorant Garamond", serif';
  ctx.fillText(copy.brand, W / 2, 200);

  ctx.fillStyle = primaryText;
  ctx.font = '500 76px Georgia, "Cormorant Garamond", serif';
  ctx.fillText(copy.headlineLine1, W / 2, 305);
  ctx.fillText(copy.headlineLine2, W / 2, 392);

  ctx.fillStyle = secondaryText;
  ctx.font = '500 32px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif';
  ctx.fillText(copy.subtitle, W / 2, 468);

  // 3. Framed Live 3D Tree Snapshot
  const frameX = 110;
  const frameY = 530;
  const frameW = 860;
  const frameH = 770;
  const frameR = 56;

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.fillStyle = theme.bgHex;
  ctx.fill();
  ctx.clip();

  if (params.treeSnapshotDataUrl) {
    try {
      const img = await loadImage(params.treeSnapshotDataUrl);
      // Center-crop image nicely into the showcase frame (cover fit)
      const imgAspect = img.width / img.height;
      const frameAspect = frameW / frameH;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (imgAspect > frameAspect) {
        sw = img.height * frameAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / frameAspect;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, frameX, frameY, frameW, frameH);
    } catch {
      // Fallback subtle emblem if WebGL snapshot unavailable
      ctx.fillStyle = secondaryText;
      ctx.font = '500 120px Georgia, serif';
      ctx.fillText('🎄', W / 2, frameY + frameH / 2);
    }
  }
  ctx.restore();

  // Crisp hairline frame border
  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(23, 33, 27, 0.12)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // 4. Guided Link Sticker Drop Zone (clearly shows where to place Instagram's Link Sticker)
  ctx.fillStyle = secondaryText;
  ctx.font = '700 25px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`↓  ${copy.stickerGuideTop}  ↓`, W / 2, 1385);

  const pillX = 160;
  const pillY = 1430;
  const pillW = 760;
  const pillH = 152;
  const pillR = 76;

  ctx.save();
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillR);
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.setLineDash([14, 12]);
  ctx.strokeStyle = isDark ? 'rgba(245, 245, 240, 0.42)' : 'rgba(26, 49, 36, 0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = primaryText;
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif';
  ctx.fillText(copy.stickerGuidePill, W / 2, pillY + pillH / 2);

  // 5. Minimal Editorial Footer (safely above Instagram's bottom reply input bar)
  ctx.fillStyle = secondaryText;
  ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif';
  ctx.fillText(copy.footer, W / 2, 1710);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to export Story JPEG blob.'));
      },
      'image/jpeg',
      0.94
    );
  });

  const fileName = buildStoryFileName(params.ownerName);
  const file = new File([blob], fileName, { type: 'image/jpeg' });

  return { dataUrl, blob, file, fileName };
}
