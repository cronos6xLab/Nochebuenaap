import type {
  BoxColorId,
  GiftBowStyleId,
  GiftDraft,
  GiftFinishId,
  GiftShapeId,
  Language,
  RibbonColorId,
  SocialLinks,
  SocialPlatformId,
  TreeConfig,
  TreeStyle,
} from '../types/tree';
import {
  BOX_COLORS,
  GIFT_BOW_STYLES,
  GIFT_FINISHES,
  GIFT_SHAPES,
  RIBBON_COLORS,
  SOCIAL_PLATFORMS,
} from '../types/tree';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

export function normalizeAccessCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^[A-Z0-9]{6}$/.test(cleaned)) {
    return `NOCHE-${cleaned}`;
  }
  if (/^NOCHE[A-Z0-9]{6}$/.test(cleaned)) {
    return `NOCHE-${cleaned.slice(5)}`;
  }
  return cleaned;
}

export function isValidAccessCodeFormat(raw: string): boolean {
  const normalized = normalizeAccessCode(raw);
  return /^[A-Z0-9]{4,12}(-[A-Z0-9]{3,8})?$/.test(normalized);
}

export function generateAccessCode(): string {
  let part = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
    part += CODE_ALPHABET[idx];
  }
  return `NOCHE-${part}`;
}

export function generateTreeId(ownerName: string): string {
  const slug = ownerName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 22);

  let suffix = '';
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const base = slug.length >= 2 ? slug : 'arbol';
  return `${base}-${suffix}`;
}

export const MAX_VISIBLE_3D_GIFTS = 60;
export const GIFT_PAGE_SIZE = 60;

export function generateRandomId(prefix = 'id'): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = `${prefix}_`;
  for (let i = 0; i < 14; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * Generates a Firestore-safe gift ID whose lexicographical order places newest gifts first,
 * allowing single-field queries (where treeId == X, limit 60) to surface latest gifts
 * without requiring a composite Firestore index.
 */
export function generateSortableGiftId(nowMs: number = Date.now()): string {
  const maxMs = 9999999999999; // Year 2286
  const clamped = Math.max(0, Math.min(maxMs, Math.floor(nowMs)));
  const revTs = (maxMs - clamped).toString(36).padStart(9, '0');
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `gift_${revTs}_${rand}`;
}

export function isValidEntityId(id: string): boolean {
  return ID_REGEX.test(id);
}

export interface GiftDisplaySummary {
  totalGifts: number;
  visibleIn3D: number;
  isCapped: boolean;
  hiddenCount: number;
}

export function getGiftDisplaySummary(
  loadedCount: number,
  totalCount: number,
  max3D: number = MAX_VISIBLE_3D_GIFTS
): GiftDisplaySummary {
  const safeLoaded = Math.max(0, Math.floor(loadedCount));
  const totalGifts = Math.max(safeLoaded, Math.floor(totalCount));
  const visibleIn3D = Math.min(safeLoaded, Math.max(1, Math.floor(max3D)));
  const isCapped = totalGifts > visibleIn3D;
  const hiddenCount = Math.max(0, totalGifts - visibleIn3D);
  return { totalGifts, visibleIn3D, isCapped, hiddenCount };
}

export function formatGiftNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.floor(n)));
}

export function formatGiftCapBadge(
  visibleIn3D: number,
  totalGifts: number,
  lang: Language
): string {
  const vis = formatGiftNumber(visibleIn3D);
  const tot = formatGiftNumber(totalGifts);
  return lang === 'es'
    ? `Se muestran ${vis} de ${tot} en el árbol`
    : `Showing ${vis} of ${tot} on the tree`;
}

/**
 * Pure TypeScript SHA-256 fallback for environments where crypto.subtle is unavailable
 * (e.g., plain HTTP preview or unit test helpers), while preferring Web Crypto API.
 */
export async function sha256Hex(input: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(input);
}

function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = 'length';
  let i: number;
  let j: number;
  let result = '';

  const words: number[] = [];
  const utf8 = unescape(encodeURIComponent(ascii));
  const asciiBitLength = utf8[lengthProperty] * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, number> = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = utf8 + '\x80';
  while ((padded[lengthProperty] % 64) - 56) padded += '\x00';
  for (i = 0; i < padded[lengthProperty]; i++) {
    j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words[lengthProperty]] = (asciiBitLength / maxWord) | 0;
  words[words[lengthProperty]] = asciiBitLength;

  for (j = 0; j < words[lengthProperty]; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);

      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export interface UnlockStatus {
  isUnlocked: boolean;
  daysRemaining: number;
  hoursRemaining: number;
  unlockDate: Date;
}

/**
 * Determines whether gifts for a given Christmas unlockYear can be opened.
 * Gifts unlock at 00:00 local time on December 25 of unlockYear.
 */
export function getUnlockStatus(
  unlockYear: number,
  now: Date = new Date(),
  previewOpen = false
): UnlockStatus {
  const unlockDate = new Date(unlockYear, 11, 25, 0, 0, 0, 0);
  if (previewOpen) {
    return { isUnlocked: true, daysRemaining: 0, hoursRemaining: 0, unlockDate };
  }
  const diffMs = unlockDate.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { isUnlocked: true, daysRemaining: 0, hoursRemaining: 0, unlockDate };
  }
  const hoursRemaining = Math.ceil(diffMs / (1000 * 60 * 60));
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return {
    isUnlocked: false,
    daysRemaining,
    hoursRemaining,
    unlockDate,
  };
}

export function getDefaultUnlockYear(now: Date = new Date()): number {
  return now.getFullYear();
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateTreeOwnerName(ownerName: string, lang: Language = 'es'): ValidationResult {
  const trimmed = ownerName.trim();
  if (trimmed.length < 1) {
    return {
      valid: false,
      error: lang === 'es' ? 'Escribe tu nombre para crear tu árbol.' : 'Enter your name to create your tree.',
    };
  }
  if (trimmed.length > 60) {
    return {
      valid: false,
      error: lang === 'es' ? 'El nombre puede tener máximo 60 caracteres.' : 'Name must be 60 characters or fewer.',
    };
  }
  return { valid: true };
}

export function resolveGiftSenderName(draft: GiftDraft, lang: Language = 'es'): string {
  if (draft.isSecretSanta) {
    return lang === 'es' ? 'Amigo secreto' : 'Secret Santa';
  }
  return draft.senderName.trim().slice(0, 60);
}

export function validateGiftDraft(draft: GiftDraft, lang: Language = 'es'): ValidationResult {
  const name = draft.isSecretSanta ? 'Amigo secreto' : draft.senderName.trim();
  const message = draft.message.trim();
  if (!draft.isSecretSanta && name.length < 1) {
    return {
      valid: false,
      error: lang === 'es' ? 'Escribe tu nombre o marca "Amigo secreto".' : 'Enter your name or check "Secret Santa".',
    };
  }
  if (name.length > 60) {
    return {
      valid: false,
      error: lang === 'es' ? 'Tu nombre puede tener máximo 60 caracteres.' : 'Your name must be 60 characters or fewer.',
    };
  }
  if (message.length < 1) {
    return {
      valid: false,
      error: lang === 'es' ? 'Escribe un mensaje navideño dentro del regalo.' : 'Write a holiday message inside the gift.',
    };
  }
  if (message.length > 400) {
    return {
      valid: false,
      error: lang === 'es' ? 'El mensaje puede tener máximo 400 caracteres.' : 'Message must be 400 characters or fewer.',
    };
  }
  return { valid: true };
}

export interface GiftPlacement {
  x: number;
  z: number;
  yOffset: number;
  rotationY: number;
  scale: number;
}

const INNER_SHOWCASE_ANGLES = [
  Math.PI * 0.37, // 0: front-right hero spot
  Math.PI * 0.63, // 1: front-left hero spot
  Math.PI * 0.21, // 2: wide front-right
  Math.PI * 0.79, // 3: wide front-left
  Math.PI * 0.50, // 4: front center
  Math.PI * 0.04, // 5: right flank
  Math.PI * 0.96, // 6: left flank
  -Math.PI * 0.24, // 7: back-right
  -Math.PI * 0.76, // 8: back-left
  -Math.PI * 0.50, // 9: back-center
];

const OUTER_SHOWCASE_ANGLES = [
  Math.PI * 0.44,
  Math.PI * 0.56,
  Math.PI * 0.29,
  Math.PI * 0.71,
  Math.PI * 0.13,
  Math.PI * 0.87,
  -Math.PI * 0.12,
  -Math.PI * 0.88,
  -Math.PI * 0.36,
  -Math.PI * 0.64,
];

/**
 * Deterministic front-first multi-ring + cozy stacked-tier placement around the Christmas tree pedestal.
 * Supports up to MAX_VISIBLE_3D_GIFTS (60) gifts cleanly inside the pedestal without crowding or clipping.
 */
export function computeGiftPlacement(
  index: number,
  _total: number,
  style: TreeStyle
): GiftPlacement {
  const innerCap = INNER_SHOWCASE_ANGLES.length; // 10
  const midCap = 26; // indices 10..25 (16 gifts)
  const outerCap = 46; // indices 26..45 (20 gifts)
  const jitter = (((index * 37) % 11) - 5) * 0.016;
  const stylePad = style === 'minecraft' ? 0.04 : 0;

  let angle: number;
  let radius: number;
  let yOffset = 0;
  let scale = 1.0;

  if (index < innerCap) {
    // Ring 0 (0..9): Inner hero showcase ring
    angle = INNER_SHOWCASE_ANGLES[index] + jitter;
    radius = 1.58 + stylePad + (((index * 19) % 5) - 2) * 0.03;
    scale = 1.0;
  } else if (index < midCap) {
    // Ring 1 (10..25): Mid ring
    const ringIdx = index - innerCap;
    const baseAngle =
      ringIdx < OUTER_SHOWCASE_ANGLES.length
        ? OUTER_SHOWCASE_ANGLES[ringIdx]
        : Math.PI * 0.5 + ((ringIdx - OUTER_SHOWCASE_ANGLES.length + 0.5) / 6) * Math.PI * 2;
    angle = baseAngle + jitter;
    radius = 1.9 + stylePad + (((index * 23) % 5) - 2) * 0.025;
    scale = 0.86;
  } else if (index < outerCap) {
    // Ring 2 (26..45): Outer pedestal perimeter ring
    const ringIdx = index - midCap;
    const ringCount = outerCap - midCap; // 20
    angle = Math.PI * 0.5 + (ringIdx / ringCount) * Math.PI * 2 + 0.14 + jitter * 0.7;
    radius = 2.18 + stylePad + (((index * 17) % 3) - 1) * 0.03;
    scale = 0.75;
  } else {
    // Tier 2 (46..59+): Cozy upper stacked mound resting over the base rings
    const stackIdx = index - outerCap;
    const stackCount = Math.max(1, MAX_VISIBLE_3D_GIFTS - outerCap); // 14
    angle = Math.PI * 0.5 + (stackIdx / stackCount) * Math.PI * 2 + 0.22 + jitter * 0.6;
    radius = 1.66 + stylePad + (stackIdx % 2 === 0 ? 0.12 : -0.06);
    yOffset = 0.34 + (stackIdx % 3) * 0.035;
    scale = 0.72;
  }

  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const rotationY = -angle + Math.PI * 0.5 + (((index * 13) % 7) - 3) * 0.11;

  return { x, z, yOffset, rotationY, scale };
}

export function buildTreeShareUrl(origin: string, treeId: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/?tree=${encodeURIComponent(treeId)}`;
}

export function buildSocialShareLinks(shareUrl: string, ownerName: string, lang: Language) {
  const text =
    lang === 'es'
      ? `¡Déjame un regalo con un mensaje secreto bajo mi árbol de Navidad en Nochebuena! Los abro el 25 de diciembre:`
      : `Leave me a gift with a secret message under my Nochebuena Christmas tree! I open them on December 25:`;
  const fullText = `${text} ${shareUrl}`;

  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(fullText)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`,
    shareText: `${ownerName} — ${text}`,
  };
}

export function describeGiftBox(
  shape: GiftShapeId,
  finish: GiftFinishId,
  boxColor: BoxColorId,
  ribbonColor: RibbonColorId,
  lang: Language,
  bowStyle?: GiftBowStyleId
): string {
  const shapeLabel = GIFT_SHAPES.find((s) => s.id === shape)?.[lang] ?? shape;
  const finishObj = GIFT_FINISHES.find((f) => f.id === finish);
  const finishLabel = finishObj ? finishObj[lang].toLowerCase() : finish;
  const colorLabel = BOX_COLORS.find((c) => c.id === boxColor)?.[lang].toLowerCase() ?? boxColor;
  const ribbonLabel = RIBBON_COLORS.find((r) => r.id === ribbonColor)?.[lang].toLowerCase() ?? ribbonColor;
  const bowObj = bowStyle && bowStyle !== 'classic' ? GIFT_BOW_STYLES.find((b) => b.id === bowStyle) : undefined;
  const bowSuffix = bowObj
    ? lang === 'es'
      ? ` · ${bowObj.es.toLowerCase()}`
      : ` · ${bowObj.en.toLowerCase()}`
    : '';

  if (shape === 'bag') {
    if (lang === 'es') {
      return `Bolsa ${finishLabel} color ${colorLabel}, lazo ${ribbonLabel}${bowSuffix}`;
    }
    return `${finishLabel} gift bag in ${colorLabel}, ${ribbonLabel} handles${bowSuffix}`;
  }

  if (lang === 'es') {
    return `Caja ${shapeLabel.toLowerCase()} ${finishLabel} color ${colorLabel}, lazo ${ribbonLabel}${bowSuffix}`;
  }
  return `${shapeLabel} ${finishLabel} box in ${colorLabel}, ${ribbonLabel} ribbon${bowSuffix}`;
}

export function getGiftDisplayLabel(
  senderName: string,
  index: number,
  options: { isOwner: boolean; isOwnSentGift?: boolean; lang: Language }
): string {
  if (options.isOwner) {
    return senderName;
  }
  if (options.isOwnSentGift) {
    return options.lang === 'es' ? 'Tu regalo' : 'Your gift';
  }
  return options.lang === 'es' ? `Regalo #${index + 1}` : `Gift #${index + 1}`;
}

export function formatCreatedDate(ms: number, lang: Language): string {
  const date = new Date(ms);
  return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

const VALID_SOCIAL_PLATFORMS = new Set<SocialPlatformId>(
  SOCIAL_PLATFORMS.map((p) => p.id)
);

/**
 * Converts a user handle (@user), phone number (for WhatsApp), bare domain,
 * or full https:// URL into a strictly safe https:// URL (max 200 chars).
 * Rejects javascript:, data:, http:// (upgrades to https://), or invalid strings.
 */
export function normalizeSocialUrl(
  platform: SocialPlatformId,
  rawInput: string
): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Reject dangerous schemes immediately
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return null;
  }

  let candidate = trimmed;

  if (/^https?:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^http:\/\//i, 'https://');
  } else if (/^(www\.)?[a-z0-9-]+\.[a-z]{2,}(\/|$)/i.test(candidate)) {
    candidate = `https://${candidate}`;
  } else if (platform === 'whatsapp') {
    const digits = candidate.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 16) return null;
    candidate = `https://wa.me/${digits}`;
  } else {
    const cleanHandle = candidate
      .replace(/^@+/, '')
      .replace(/\s+/g, '')
      .replace(/[^a-zA-Z0-9._/-]/g, '');
    if (!cleanHandle) return null;
    const meta = SOCIAL_PLATFORMS.find((p) => p.id === platform);
    if (!meta) return null;
    candidate = `${meta.baseUrl}${cleanHandle}`;
  }

  if (candidate.length < 8 || candidate.length > 200) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString().slice(0, 200);
  } catch {
    return null;
  }
}

export function sanitizeSocialLinks(raw?: Record<string, unknown> | SocialLinks | null): SocialLinks {
  const clean: SocialLinks = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const [key, val] of Object.entries(raw)) {
    if (!VALID_SOCIAL_PLATFORMS.has(key as SocialPlatformId)) continue;
    if (typeof val !== 'string') continue;
    const normalized = normalizeSocialUrl(key as SocialPlatformId, val);
    if (normalized) {
      clean[key as SocialPlatformId] = normalized;
    }
  }
  return clean;
}

export function extractSocialDisplayHandle(platform: SocialPlatformId, url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/+|\/+$/g, '');
    if (platform === 'whatsapp' && path) {
      return `+${path}`;
    }
    if (path) {
      return path.startsWith('@') ? path : `@${path}`;
    }
    return parsed.hostname;
  } catch {
    return url;
  }
}

export function sanitizeTreeConfig(config: Partial<TreeConfig>, fallback: TreeConfig): TreeConfig {
  return {
    style: config.style ?? fallback.style,
    treeColor: config.treeColor ?? fallback.treeColor,
    topper: config.topper ?? fallback.topper,
    lights: config.lights ?? fallback.lights,
    ornaments: config.ornaments ?? fallback.ornaments,
    baseStyle: config.baseStyle ?? fallback.baseStyle,
    environment: config.environment ?? fallback.environment,
    weather: config.weather ?? fallback.weather,
    socialLinks: sanitizeSocialLinks(config.socialLinks ?? fallback.socialLinks),
  };
}
