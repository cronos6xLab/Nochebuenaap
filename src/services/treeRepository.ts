import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BOX_COLORS,
  DEMO_TREE_GIFTS,
  DEMO_TREE_ID,
  DEMO_TREE_RECORD,
  GIFT_BOW_STYLES,
  GIFT_FINISHES,
  GIFT_SHAPES,
  RIBBON_COLORS,
  type GiftDraft,
  type GiftRecord,
  type Language,
  type TreeConfig,
  type TreeRecord,
} from '../types/tree';
import {
  generateAccessCode,
  generateRandomId,
  generateSortableGiftId,
  generateTreeId,
  getDefaultUnlockYear,
  GIFT_PAGE_SIZE,
  isValidEntityId,
  MAX_VISIBLE_3D_GIFTS,
  normalizeAccessCode,
  resolveGiftSenderName,
  sanitizeSocialLinks,
  sha256Hex,
} from '../utils/treeLogic';

const OWNED_TREES_KEY = 'nochebuena_owned_trees_v1';
const SENT_GIFTS_KEY = 'nochebuena_sent_gifts_v1';
const DEMO_GIFTS_KEY = 'nochebuena_demo_gifts_v1';

export interface StoredOwnedTree {
  treeId: string;
  accessCode: string;
  ownerName: string;
  savedAt: number;
}

export interface StoredSentGift {
  giftId: string;
  treeId: string;
  senderToken: string;
  createdAt: number;
}

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted iframe modes
  }
}

export function getOwnedTrees(): StoredOwnedTree[] {
  return safeReadStorage<StoredOwnedTree[]>(OWNED_TREES_KEY, []);
}

export function getOwnedTreeForId(treeId: string): StoredOwnedTree | undefined {
  return getOwnedTrees().find((t) => t.treeId === treeId);
}

export function saveOwnedTree(entry: StoredOwnedTree) {
  const existing = getOwnedTrees().filter((t) => t.treeId !== entry.treeId);
  safeWriteStorage(OWNED_TREES_KEY, [entry, ...existing].slice(0, 10));
}

export function getSentGiftForTree(treeId: string): StoredSentGift | undefined {
  const all = safeReadStorage<StoredSentGift[]>(SENT_GIFTS_KEY, []);
  return all.find((g) => g.treeId === treeId);
}

export function saveSentGift(entry: StoredSentGift) {
  const all = safeReadStorage<StoredSentGift[]>(SENT_GIFTS_KEY, []).filter(
    (g) => !(g.treeId === entry.treeId && g.giftId === entry.giftId)
  );
  safeWriteStorage(SENT_GIFTS_KEY, [entry, ...all].slice(0, 40));
}

export function removeStoredSentGift(treeId: string, giftId: string) {
  const all = safeReadStorage<StoredSentGift[]>(SENT_GIFTS_KEY, []).filter(
    (g) => !(g.treeId === treeId && g.giftId === giftId)
  );
  safeWriteStorage(SENT_GIFTS_KEY, all);
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function mapTreeDoc(id: string, data: Record<string, unknown>): TreeRecord {
  return {
    id,
    ownerName: String(data.ownerName ?? ''),
    style: (data.style as TreeRecord['style']) ?? 'ceramic',
    treeColor: (data.treeColor as TreeRecord['treeColor']) ?? 'pine',
    topper: (data.topper as TreeRecord['topper']) ?? 'diamond',
    lights: (data.lights as TreeRecord['lights']) ?? 'warm',
    ornaments: (data.ornaments as TreeRecord['ornaments']) ?? 'classic',
    baseStyle: (data.baseStyle as TreeRecord['baseStyle']) ?? 'terrazzo',
    environment: (data.environment as TreeRecord['environment']) ?? 'studio',
    weather: (data.weather as TreeRecord['weather']) ?? 'none',
    socialLinks: sanitizeSocialLinks(data.socialLinks as Record<string, unknown> | undefined),
    unlockYear: typeof data.unlockYear === 'number' ? data.unlockYear : getDefaultUnlockYear(),
    lastReceiptId: String(data.lastReceiptId ?? 'init_tree'),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function mapGiftDoc(id: string, data: Record<string, unknown>): GiftRecord {
  return {
    id,
    treeId: String(data.treeId ?? ''),
    senderName: String(data.senderName ?? ''),
    message: String(data.message ?? ''),
    shape: (data.shape as GiftRecord['shape']) ?? 'cube',
    finish: (data.finish as GiftRecord['finish']) ?? 'glossy',
    boxColor: (data.boxColor as GiftRecord['boxColor']) ?? 'wax',
    ribbonColor: (data.ribbonColor as GiftRecord['ribbonColor']) ?? 'brass',
    bowStyle: (data.bowStyle as GiftRecord['bowStyle']) ?? 'classic',
    isSecretSanta: Boolean(data.isSecretSanta),
    createdAtMs: tsToMs(data.createdAt),
  };
}

export async function createTree(
  ownerName: string,
  config: TreeConfig
): Promise<{ tree: TreeRecord; accessCode: string }> {
  const cleanName = ownerName.trim().slice(0, 60);
  const treeId = generateTreeId(cleanName);
  const accessCode = generateAccessCode();
  const codeHash = await sha256Hex(normalizeAccessCode(accessCode));
  const unlockYear = getDefaultUnlockYear();
  const initReceiptId = generateRandomId('init');

  const cleanSocialLinks = sanitizeSocialLinks(config.socialLinks);
  const path = `trees/${treeId}`;
  try {
    const batch = writeBatch(db);
    const treeRef = doc(db, 'trees', treeId);
    const secretRef = doc(db, 'treeSecrets', treeId);
    const lookupRef = doc(db, 'accessCodes', codeHash);

    batch.set(treeRef, {
      id: treeId,
      ownerName: cleanName,
      style: config.style,
      treeColor: config.treeColor,
      topper: config.topper,
      lights: config.lights,
      ornaments: config.ornaments,
      baseStyle: config.baseStyle,
      environment: config.environment,
      weather: config.weather,
      socialLinks: cleanSocialLinks,
      unlockYear,
      lastReceiptId: initReceiptId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(secretRef, {
      codeHash,
      createdAt: serverTimestamp(),
    });

    batch.set(lookupRef, {
      treeId,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const now = Date.now();
  const tree: TreeRecord = {
    id: treeId,
    ownerName: cleanName,
    ...config,
    socialLinks: cleanSocialLinks,
    unlockYear,
    lastReceiptId: initReceiptId,
    createdAtMs: now,
    updatedAtMs: now,
  };

  saveOwnedTree({
    treeId,
    accessCode,
    ownerName: cleanName,
    savedAt: now,
  });

  return { tree, accessCode };
}

export async function getTreeById(treeId: string): Promise<TreeRecord | null> {
  if (treeId === DEMO_TREE_ID) {
    return DEMO_TREE_RECORD;
  }
  if (!isValidEntityId(treeId)) {
    return null;
  }
  const path = `trees/${treeId}`;
  try {
    const snap = await getDoc(doc(db, 'trees', treeId));
    if (!snap.exists()) return null;
    return mapTreeDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function resolveTreeByAccessCode(
  rawCode: string
): Promise<{ tree: TreeRecord; accessCode: string } | null> {
  const normalized = normalizeAccessCode(rawCode);
  if (!normalized) return null;
  const codeHash = await sha256Hex(normalized);
  const lookupPath = `accessCodes/${codeHash}`;
  try {
    const snap = await getDoc(doc(db, 'accessCodes', codeHash));
    if (!snap.exists()) return null;
    const treeId = String(snap.data().treeId ?? '');
    if (!treeId) return null;
    const tree = await getTreeById(treeId);
    if (!tree) return null;

    saveOwnedTree({
      treeId: tree.id,
      accessCode: normalized,
      ownerName: tree.ownerName,
      savedAt: Date.now(),
    });

    return { tree, accessCode: normalized };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, lookupPath);
  }
}

export async function updateTreeCustomization(
  treeId: string,
  accessCode: string,
  ownerName: string,
  config: TreeConfig
): Promise<void> {
  if (treeId === DEMO_TREE_ID) return;
  const cleanName = ownerName.trim().slice(0, 60);
  const codeHash = await sha256Hex(normalizeAccessCode(accessCode));
  const receiptId = generateRandomId('edit');
  const path = `trees/${treeId}`;

  try {
    const batch = writeBatch(db);
    const receiptRef = doc(db, 'trees', treeId, 'editReceipts', receiptId);
    const treeRef = doc(db, 'trees', treeId);

    batch.set(receiptRef, {
      codeHash,
      createdAt: serverTimestamp(),
    });

    batch.update(treeRef, {
      ownerName: cleanName,
      style: config.style,
      treeColor: config.treeColor,
      topper: config.topper,
      lights: config.lights,
      ornaments: config.ornaments,
      baseStyle: config.baseStyle,
      environment: config.environment,
      weather: config.weather,
      socialLinks: sanitizeSocialLinks(config.socialLinks),
      lastReceiptId: receiptId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  saveOwnedTree({
    treeId,
    accessCode: normalizeAccessCode(accessCode),
    ownerName: cleanName,
    savedAt: Date.now(),
  });
}

export function subscribeToTree(
  treeId: string,
  onChange: (tree: TreeRecord | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (treeId === DEMO_TREE_ID) {
    onChange(DEMO_TREE_RECORD);
    return () => {};
  }
  const path = `trees/${treeId}`;
  return onSnapshot(
    doc(db, 'trees', treeId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(mapTreeDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export interface TreeGiftsSubscriptionPayload {
  gifts: GiftRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

const DEMO_SYNTHETIC_NAMES = [
  'Sofía', 'Diego', 'Camila', 'Mateo', 'Valentina', 'Lucas',
  'Mariana', 'Andrés', 'Paula', 'Sebastián', 'Lucía', 'Amigo secreto',
];
const DEMO_SYNTHETIC_NOTES = [
  '¡Feliz Navidad! Que el próximo año venga lleno de alegría y proyectos increíbles.',
  'Gracias por tantos buenos momentos este año. ¡Un abrazo gigante!',
  'Te dejo un detallito bajo el árbol para que lo abras el 25 de diciembre.',
  '¡Felices fiestas! Que nunca falte la música, la comida rica y las risas.',
  'Adivina quién te dejó esta cajita navideña. ¡Nos vemos pronto!',
];

function buildSyntheticDemoGift(idx: number): GiftRecord {
  const shape = GIFT_SHAPES[idx % GIFT_SHAPES.length].id;
  const finish = GIFT_FINISHES[(idx * 3) % GIFT_FINISHES.length].id;
  const boxColor = BOX_COLORS[(idx * 5) % BOX_COLORS.length].id;
  const ribbonColor = RIBBON_COLORS[(idx * 2) % RIBBON_COLORS.length].id;
  const bowStyle = GIFT_BOW_STYLES[idx % GIFT_BOW_STYLES.length].id;
  const senderName = DEMO_SYNTHETIC_NAMES[idx % DEMO_SYNTHETIC_NAMES.length];
  return {
    id: `demo-synth-${idx + 1}`,
    treeId: DEMO_TREE_ID,
    senderName,
    message: DEMO_SYNTHETIC_NOTES[idx % DEMO_SYNTHETIC_NOTES.length],
    shape,
    finish,
    boxColor,
    ribbonColor,
    bowStyle,
    isSecretSanta: senderName === 'Amigo secreto',
    createdAtMs: Date.now() - (idx + 7) * 3600_000,
  };
}

function getDemoBaseGifts(demoTotal?: number): GiftRecord[] {
  const extra = safeReadStorage<GiftRecord[]>(DEMO_GIFTS_KEY, []);
  const combined = [...extra.slice().reverse(), ...DEMO_TREE_GIFTS];
  if (!demoTotal || demoTotal <= combined.length) {
    return combined;
  }
  const targetFirstPage = Math.min(demoTotal, MAX_VISIBLE_3D_GIFTS);
  const out = [...combined];
  for (let i = out.length; i < targetFirstPage; i++) {
    out.push(buildSyntheticDemoGift(i));
  }
  return out;
}

export async function getTreeGiftCount(
  treeId: string,
  demoTotalOverride?: number
): Promise<number> {
  if (treeId === DEMO_TREE_ID) {
    const extra = safeReadStorage<GiftRecord[]>(DEMO_GIFTS_KEY, []);
    const baseCount = DEMO_TREE_GIFTS.length + extra.length;
    if (demoTotalOverride && demoTotalOverride > baseCount) {
      return demoTotalOverride;
    }
    return baseCount;
  }

  const path = `trees/${treeId}/gifts`;
  try {
    const q = query(
      collection(db, 'trees', treeId, 'gifts'),
      where('treeId', '==', treeId)
    );
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // Fallback to loaded length if count aggregation is temporarily unavailable
    }
    return 0;
  }
}

export function subscribeToTreeGifts(
  treeId: string,
  onChange: (payload: TreeGiftsSubscriptionPayload) => void,
  onError?: (err: Error) => void,
  options?: { demoTotal?: number }
): Unsubscribe {
  if (treeId === DEMO_TREE_ID) {
    const firstPage = getDemoBaseGifts(options?.demoTotal);
    const total = Math.max(firstPage.length, options?.demoTotal ?? firstPage.length);
    onChange({
      gifts: firstPage,
      lastDoc: null,
      hasMore: total > firstPage.length,
    });
    return () => {};
  }
  const path = `trees/${treeId}/gifts`;
  const q = query(
    collection(db, 'trees', treeId, 'gifts'),
    where('treeId', '==', treeId),
    limit(MAX_VISIBLE_3D_GIFTS)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapGiftDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      onChange({
        gifts: list,
        lastDoc,
        hasMore: snap.docs.length >= MAX_VISIBLE_3D_GIFTS,
      });
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export async function fetchMoreTreeGifts(
  treeId: string,
  cursorDoc: QueryDocumentSnapshot<DocumentData> | null,
  loadedCount: number,
  options?: { demoTotal?: number; pageSize?: number }
): Promise<TreeGiftsSubscriptionPayload> {
  const pageSize = options?.pageSize ?? GIFT_PAGE_SIZE;

  if (treeId === DEMO_TREE_ID) {
    const total = options?.demoTotal ?? loadedCount;
    if (loadedCount >= total) {
      return { gifts: [], lastDoc: null, hasMore: false };
    }
    const end = Math.min(total, loadedCount + pageSize);
    const batch: GiftRecord[] = [];
    for (let i = loadedCount; i < end; i++) {
      batch.push(buildSyntheticDemoGift(i));
    }
    return { gifts: batch, lastDoc: null, hasMore: end < total };
  }

  if (!cursorDoc) {
    return { gifts: [], lastDoc: null, hasMore: false };
  }

  const path = `trees/${treeId}/gifts`;
  try {
    const q = query(
      collection(db, 'trees', treeId, 'gifts'),
      where('treeId', '==', treeId),
      startAfter(cursorDoc),
      limit(pageSize)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapGiftDoc(d.id, d.data() as Record<string, unknown>));
    const nextCursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return {
      gifts: list,
      lastDoc: nextCursor,
      hasMore: snap.docs.length >= pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addGiftToTree(
  treeId: string,
  draft: GiftDraft,
  lang: Language = 'es'
): Promise<GiftRecord> {
  const giftId = generateSortableGiftId();
  const senderToken = generateRandomId('tok') + generateRandomId('sec');
  const senderTokenHash = await sha256Hex(senderToken);
  const cleanSender = resolveGiftSenderName(draft, lang);
  const cleanMessage = draft.message.trim().slice(0, 400);
  const bowStyle = draft.bowStyle ?? 'classic';
  const isSecretSanta = Boolean(draft.isSecretSanta);

  const giftRecord: GiftRecord = {
    id: giftId,
    treeId,
    senderName: cleanSender,
    message: cleanMessage,
    shape: draft.shape,
    finish: draft.finish,
    boxColor: draft.boxColor,
    ribbonColor: draft.ribbonColor,
    bowStyle,
    isSecretSanta,
    createdAtMs: Date.now(),
  };

  if (treeId === DEMO_TREE_ID) {
    const extra = safeReadStorage<GiftRecord[]>(DEMO_GIFTS_KEY, []);
    safeWriteStorage(DEMO_GIFTS_KEY, [...extra, giftRecord]);
    saveSentGift({ giftId, treeId, senderToken, createdAt: giftRecord.createdAtMs });
    return giftRecord;
  }

  const path = `trees/${treeId}/gifts/${giftId}`;
  try {
    const batch = writeBatch(db);
    const giftRef = doc(db, 'trees', treeId, 'gifts', giftId);
    const secretRef = doc(db, 'trees', treeId, 'giftSecrets', giftId);

    batch.set(giftRef, {
      id: giftId,
      treeId,
      senderName: cleanSender,
      message: cleanMessage,
      shape: draft.shape,
      finish: draft.finish,
      boxColor: draft.boxColor,
      ribbonColor: draft.ribbonColor,
      bowStyle,
      isSecretSanta,
      createdAt: serverTimestamp(),
    });

    batch.set(secretRef, {
      senderTokenHash,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  saveSentGift({
    giftId,
    treeId,
    senderToken,
    createdAt: giftRecord.createdAtMs,
  });

  return giftRecord;
}

export async function deleteOwnGift(treeId: string): Promise<boolean> {
  const stored = getSentGiftForTree(treeId);
  if (!stored) return false;

  if (treeId === DEMO_TREE_ID) {
    const extra = safeReadStorage<GiftRecord[]>(DEMO_GIFTS_KEY, []).filter(
      (g) => g.id !== stored.giftId
    );
    safeWriteStorage(DEMO_GIFTS_KEY, extra);
    removeStoredSentGift(treeId, stored.giftId);
    return true;
  }

  const senderTokenHash = await sha256Hex(stored.senderToken);
  const path = `trees/${treeId}/gifts/${stored.giftId}`;
  try {
    const batch = writeBatch(db);
    const receiptRef = doc(db, 'trees', treeId, 'giftDeleteReceipts', stored.giftId);
    const giftRef = doc(db, 'trees', treeId, 'gifts', stored.giftId);

    batch.set(receiptRef, {
      senderTokenHash,
      createdAt: serverTimestamp(),
    });
    batch.delete(giftRef);

    await batch.commit();
    removeStoredSentGift(treeId, stored.giftId);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
