import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSocialShareLinks,
  buildTreeShareUrl,
  computeGiftPlacement,
  describeGiftBox,
  extractSocialDisplayHandle,
  formatGiftCapBadge,
  generateAccessCode,
  generateSortableGiftId,
  generateTreeId,
  getGiftDisplayLabel,
  getGiftDisplaySummary,
  getUnlockStatus,
  isValidAccessCodeFormat,
  isValidEntityId,
  MAX_VISIBLE_3D_GIFTS,
  normalizeAccessCode,
  normalizeSocialUrl,
  resolveGiftSenderName,
  sanitizeSocialLinks,
  sha256Hex,
  validateGiftDraft,
  validateTreeOwnerName,
} from './treeLogic';
import { DEFAULT_GIFT_DRAFT } from '../types/tree';
import { buildStoryCopy, buildStoryFileName } from './storyCardGenerator';

test('access code generation, normalization, and validation', () => {
  const code = generateAccessCode();
  assert.match(code, /^NOCHE-[A-Z0-9]{6}$/);
  assert.equal(isValidAccessCodeFormat(code), true);
  assert.equal(normalizeAccessCode('  noche-ab12cd  '), 'NOCHE-AB12CD');
  assert.equal(normalizeAccessCode('ab12cd'), 'NOCHE-AB12CD');
  assert.equal(normalizeAccessCode('nocheab12cd'), 'NOCHE-AB12CD');
  assert.equal(isValidAccessCodeFormat('no'), false);
});

test('tree ID generator produces blueprint-compliant slugs', () => {
  const id = generateTreeId('Sofía Muñoz-García');
  assert.equal(isValidEntityId(id), true);
  assert.match(id, /^[a-z0-9-]+$/);
  const shortId = generateTreeId('🎄');
  assert.equal(isValidEntityId(shortId), true);
});

test('sha256Hex returns deterministic 64-char lowercase hex hashes', async () => {
  const h1 = await sha256Hex('NOCHE-7429AB');
  const h2 = await sha256Hex('NOCHE-7429AB');
  const h3 = await sha256Hex('NOCHE-7429AC');
  assert.equal(h1.length, 64);
  assert.match(h1, /^[a-f0-9]{64}$/);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});

test('December 25 unlock countdown logic behaves accurately before, on, and after Christmas', () => {
  const dec17 = new Date(2026, 11, 17, 10, 0, 0);
  const statusBefore = getUnlockStatus(2026, dec17, false);
  assert.equal(statusBefore.isUnlocked, false);
  assert.equal(statusBefore.daysRemaining, 8);

  const dec25Morning = new Date(2026, 11, 25, 0, 1, 0);
  const statusOn = getUnlockStatus(2026, dec25Morning, false);
  assert.equal(statusOn.isUnlocked, true);
  assert.equal(statusOn.daysRemaining, 0);

  const statusPreview = getUnlockStatus(2026, dec17, true);
  assert.equal(statusPreview.isUnlocked, true);
});

test('tree owner name and gift draft validation enforce schema constraints', () => {
  assert.equal(validateTreeOwnerName('', 'es').valid, false);
  assert.equal(validateTreeOwnerName('Cronos', 'es').valid, true);
  assert.equal(validateTreeOwnerName('A'.repeat(61), 'es').valid, false);

  assert.equal(validateGiftDraft({ ...DEFAULT_GIFT_DRAFT, senderName: '', message: 'Hola' }, 'es').valid, false);
  assert.equal(validateGiftDraft({ ...DEFAULT_GIFT_DRAFT, senderName: 'Ana', message: '' }, 'es').valid, false);
  assert.equal(
    validateGiftDraft({ ...DEFAULT_GIFT_DRAFT, senderName: 'Ana', message: 'A'.repeat(401) }, 'es').valid,
    false
  );
  assert.equal(
    validateGiftDraft({ ...DEFAULT_GIFT_DRAFT, senderName: 'Ana', message: '¡Feliz Navidad!' }, 'es').valid,
    true
  );
});

test('gift placement keeps first gifts prominently in front and all gifts on pedestal', () => {
  for (const style of ['ceramic', 'minecraft'] as const) {
    const positions = Array.from({ length: 14 }, (_, idx) =>
      computeGiftPlacement(idx, 14, style)
    );
    for (const pos of positions) {
      const r = Math.hypot(pos.x, pos.z);
      assert.ok(r >= 1.5 && r <= 2.25, `Expected ${style} radius in [1.5, 2.25], got ${r}`);
    }
    // First 5 gifts must sit clearly in front of the tree (+Z) facing the camera
    for (let i = 0; i < 5; i++) {
      assert.ok(
        positions[i].z > 0.75,
        `Expected ${style} gift #${i} in front (z > 0.75), got z=${positions[i].z}`
      );
    }
    assert.notDeepEqual(positions[0], positions[1]);
  }
});

test('share URLs and gift description formatting work cleanly', () => {
  const url = buildTreeShareUrl('https://nochebuena.app/', 'cronos-123');
  assert.equal(url, 'https://nochebuena.app/?tree=cronos-123');
  const social = buildSocialShareLinks(url, 'Cronos', 'es');
  assert.ok(social.whatsapp.includes(encodeURIComponent(url)));
  assert.ok(social.twitter.includes(encodeURIComponent(url)));

  const desc = describeGiftBox('flat', 'glossy', 'plum', 'rose', 'es');
  assert.equal(desc, 'Caja plana brillante color morado, lazo rosa');

  const bagDesc = describeGiftBox('bag', 'matte', 'wax', 'brass', 'es');
  assert.equal(bagDesc, 'Bolsa mate color lacre, lazo latón');
});

test('gift display label hides sender names from visitors but shows them to tree owners', () => {
  assert.equal(
    getGiftDisplayLabel('Carlos', 0, { isOwner: false, isOwnSentGift: false, lang: 'es' }),
    'Regalo #1'
  );
  assert.equal(
    getGiftDisplayLabel('Carlos', 2, { isOwner: false, isOwnSentGift: false, lang: 'en' }),
    'Gift #3'
  );
  assert.equal(
    getGiftDisplayLabel('Carlos', 0, { isOwner: false, isOwnSentGift: true, lang: 'es' }),
    'Tu regalo'
  );
  assert.equal(
    getGiftDisplayLabel('Carlos', 0, { isOwner: true, isOwnSentGift: false, lang: 'es' }),
    'Carlos'
  );
});

test('Instagram Story copy and file name helpers format cleanly', () => {
  const esCopy = buildStoryCopy('Sofía', 'es');
  assert.ok(esCopy.subtitle.includes('Sofía'));
  assert.ok(esCopy.stickerGuideTop.includes('STICKER'));

  const enCopy = buildStoryCopy('Cronos', 'en');
  assert.ok(enCopy.subtitle.includes("Cronos's tree"));

  assert.equal(buildStoryFileName('Sofía Muñoz'), 'historia-nochebuena-sofia-munoz.jpg');
  assert.equal(buildStoryFileName('🎄'), 'historia-nochebuena-mi-arbol.jpg');
});

test('social URL normalization converts handles, phone numbers, and URLs safely while blocking unsafe schemes', () => {
  assert.equal(normalizeSocialUrl('instagram', '@cronos6x'), 'https://instagram.com/cronos6x');
  assert.equal(normalizeSocialUrl('tiktok', 'cronos6x'), 'https://www.tiktok.com/@cronos6x');
  assert.equal(normalizeSocialUrl('whatsapp', '+52 55 1234 5678'), 'https://wa.me/525512345678');
  assert.equal(normalizeSocialUrl('x', 'https://x.com/cronos'), 'https://x.com/cronos');
  assert.equal(normalizeSocialUrl('telegram', 'http://t.me/cronos'), 'https://t.me/cronos');
  assert.equal(normalizeSocialUrl('instagram', 'javascript:alert(1)'), null);
  assert.equal(normalizeSocialUrl('whatsapp', '123'), null);

  const sanitized = sanitizeSocialLinks({
    instagram: '@cronos6x',
    facebook: 'javascript:alert(1)',
    telegram: '@cronos_tg',
  });
  assert.deepEqual(sanitized, {
    instagram: 'https://instagram.com/cronos6x',
    telegram: 'https://t.me/cronos_tg',
  });

  assert.equal(extractSocialDisplayHandle('instagram', 'https://instagram.com/cronos6x'), '@cronos6x');
  assert.equal(extractSocialDisplayHandle('whatsapp', 'https://wa.me/525512345678'), '+525512345678');

  const snowDesc = describeGiftBox('cube', 'snowflakes', 'sky', 'silver', 'es');
  assert.equal(snowDesc, 'Caja cubo copos color cielo, lazo plata');

  const hexDesc = describeGiftBox('hexagonal', 'stars', 'wax', 'brass', 'es', 'tag');
  assert.equal(hexDesc, 'Caja hexagonal estrellas color lacre, lazo latón · con etiqueta');

  const secretDraft = {
    ...DEFAULT_GIFT_DRAFT,
    isSecretSanta: true,
    senderName: '',
    message: '¡Feliz Navidad secreta!',
  };
  assert.equal(validateGiftDraft(secretDraft, 'es').valid, true);
  assert.equal(resolveGiftSenderName(secretDraft, 'es'), 'Amigo secreto');
  assert.equal(resolveGiftSenderName(secretDraft, 'en'), 'Secret Santa');
});

test('60-gift 3D cap summary, badge formatting, sortable IDs, and 60-gift placement stay bounded', () => {
  assert.equal(MAX_VISIBLE_3D_GIFTS, 60);

  const small = getGiftDisplaySummary(6, 6);
  assert.deepEqual(small, { totalGifts: 6, visibleIn3D: 6, isCapped: false, hiddenCount: 0 });

  const huge = getGiftDisplaySummary(60, 1235);
  assert.deepEqual(huge, { totalGifts: 1235, visibleIn3D: 60, isCapped: true, hiddenCount: 1175 });

  // Even after paginating 180 gifts into the list modal, 3D visible count stays capped at 60
  const paginated = getGiftDisplaySummary(180, 1235);
  assert.equal(paginated.visibleIn3D, 60);
  assert.equal(paginated.totalGifts, 1235);
  assert.equal(paginated.isCapped, true);

  assert.equal(formatGiftCapBadge(60, 1235, 'es'), 'Se muestran 60 de 1,235 en el árbol');
  assert.equal(formatGiftCapBadge(60, 1235, 'en'), 'Showing 60 of 1,235 on the tree');

  // Sortable gift IDs are valid entity IDs and place newer gifts lexicographically first
  const olderId = generateSortableGiftId(1700000000000);
  const newerId = generateSortableGiftId(1700000060000);
  assert.equal(isValidEntityId(olderId), true);
  assert.equal(isValidEntityId(newerId), true);
  assert.ok(newerId < olderId, `Expected newer ID (${newerId}) < older ID (${olderId})`);

  // All 60 placements remain inside the pedestal radius and stack cleanly for tier 2
  for (let i = 0; i < MAX_VISIBLE_3D_GIFTS; i++) {
    const p = computeGiftPlacement(i, MAX_VISIBLE_3D_GIFTS, 'ceramic');
    const r = Math.hypot(p.x, p.z);
    assert.ok(r >= 1.45 && r <= 2.35, `Gift #${i} radius ${r} out of pedestal bounds`);
    if (i < 46) {
      assert.equal(p.yOffset, 0);
    } else {
      assert.ok(p.yOffset > 0.3, `Stacked gift #${i} should have yOffset > 0.3`);
    }
  }
});
