import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEMO_TREE_GIFTS,
  DEMO_TREE_ID,
  DEMO_TREE_RECORD,
  type GiftDraft,
  type GiftRecord,
  type Language,
  type TreeConfig,
  type TreeRecord,
} from '../types/tree';
import {
  generateAccessCode,
  generateRandomId,
  generateTreeId,
  getDefaultUnlockYear,
  isValidEntityId,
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

export function subscribeToTreeGifts(
  treeId: string,
  onChange: (gifts: GiftRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (treeId === DEMO_TREE_ID) {
    const extra = safeReadStorage<GiftRecord[]>(DEMO_GIFTS_KEY, []);
    onChange([...DEMO_TREE_GIFTS, ...extra]);
    return () => {};
  }
  const path = `trees/${treeId}/gifts`;
  const q = query(
    collection(db, 'trees', treeId, 'gifts'),
    where('treeId', '==', treeId),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapGiftDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      onChange(list);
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

export async function addGiftToTree(
  treeId: string,
  draft: GiftDraft,
  lang: Language = 'es'
): Promise<GiftRecord> {
  const giftId = generateRandomId('gift');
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
