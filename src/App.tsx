import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Gift,
  Heart,
  KeyRound,
  Lock,
  Palette,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOX_COLORS,
  DEFAULT_GIFT_DRAFT,
  DEFAULT_TREE_CONFIG,
  DEMO_TREE_GIFTS,
  DEMO_TREE_ID,
  DEMO_TREE_RECORD,
  DONATION_URL,
  ENVIRONMENT_THEMES,
  getSwatchHex,
  HERO_SHOWCASE_GIFTS,
  RIBBON_COLORS,
  SOCIAL_PLATFORMS,
  type GiftDraft,
  type GiftRecord,
  type Language,
  type SocialPlatformId,
  type TreeConfig,
  type TreeRecord,
} from './types/tree';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  addGiftToTree,
  createTree,
  deleteOwnGift,
  fetchMoreTreeGifts,
  getOwnedTreeForId,
  getOwnedTrees,
  getSentGiftForTree,
  getTreeById,
  getTreeGiftCount,
  resolveTreeByAccessCode,
  subscribeToTree,
  subscribeToTreeGifts,
  updateTreeCustomization,
  type StoredOwnedTree,
} from './services/treeRepository';
import {
  extractSocialDisplayHandle,
  formatCreatedDate,
  formatGiftCapBadge,
  formatGiftNumber,
  getGiftDisplayLabel,
  getGiftDisplaySummary,
  getUnlockStatus,
  MAX_VISIBLE_3D_GIFTS,
} from './utils/treeLogic';
import { soundEngine } from './utils/soundEngine';
import { TreeSceneCanvas, type EditorFocusArea } from './three/TreeSceneCanvas';
import { TopBar } from './components/TopBar';
import { TreeCustomizerSheet } from './components/TreeCustomizerSheet';
import { GiftComposerSheet } from './components/GiftComposerSheet';
import { DonationSupportModal } from './components/DonationSupportModal';
import { AccessCodeModal } from './components/AccessCodeModal';
import { ShareTreeModal } from './components/ShareTreeModal';
import { GiftDetailModal } from './components/GiftDetailModal';
import { AllGiftsModal } from './components/AllGiftsModal';
import { HelpModal } from './components/HelpModal';
import { ErrorBoundary } from './components/ErrorBoundary';

type AppView = 'landing' | 'tree';
type ActiveOverlay =
  | 'none'
  | 'create'
  | 'customize'
  | 'leaveGift'
  | 'accessCode'
  | 'share'
  | 'donation'
  | 'help';

function readUrlParams(): {
  treeId: string | null;
  previewOpen: boolean;
  autostart: boolean;
  demoTotal?: number;
} {
  if (typeof window === 'undefined') {
    return { treeId: null, previewOpen: false, autostart: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTreeId = params.get('tree');
  const rawDemoTotal = Number(params.get('demoTotal'));
  const demoTotal =
    Number.isFinite(rawDemoTotal) && rawDemoTotal > 0
      ? Math.min(100000, Math.floor(rawDemoTotal))
      : undefined;
  return {
    treeId: rawTreeId === 'demo-paola' ? DEMO_TREE_ID : rawTreeId,
    previewOpen: params.get('previewOpen') === '1',
    autostart: params.get('autostart') === '1',
    demoTotal,
  };
}

function updateUrlTreeParam(treeId: string | null) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (treeId) {
    url.searchParams.set('tree', treeId);
  } else {
    url.searchParams.delete('tree');
  }
  window.history.replaceState({}, '', url.toString());
}

function NochebuenaApp() {
  const initialParams = useMemo(() => readUrlParams(), []);

  const [lang, setLang] = useState<Language>('es');
  const [soundOn, setSoundOn] = useState(false);

  const isInitialDemo =
    initialParams.treeId === DEMO_TREE_ID ||
    (!initialParams.treeId && initialParams.autostart);

  const [view, setView] = useState<AppView>(
    initialParams.treeId || initialParams.autostart ? 'tree' : 'landing'
  );
  const [activeTreeId, setActiveTreeId] = useState<string | null>(
    initialParams.treeId ?? (initialParams.autostart ? DEMO_TREE_ID : null)
  );
  const [activeTree, setActiveTree] = useState<TreeRecord | null>(
    isInitialDemo ? DEMO_TREE_RECORD : null
  );
  const [treeLoading, setTreeLoading] = useState<boolean>(
    Boolean(initialParams.treeId && !isInitialDemo)
  );
  const [treeNotFound, setTreeNotFound] = useState(false);
  const [gifts, setGifts] = useState<GiftRecord[]>(isInitialDemo ? DEMO_TREE_GIFTS : []);
  const [extraLoadedGifts, setExtraLoadedGifts] = useState<GiftRecord[]>([]);
  const [totalGiftCount, setTotalGiftCount] = useState<number>(
    isInitialDemo ? (initialParams.demoTotal ?? DEMO_TREE_GIFTS.length) : 0
  );
  const [giftCursorDoc, setGiftCursorDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreGifts, setHasMoreGifts] = useState<boolean>(false);
  const [loadingMoreGifts, setLoadingMoreGifts] = useState<boolean>(false);
  const [showAllGiftsModal, setShowAllGiftsModal] = useState<boolean>(false);
  const [sentGiftIdHere, setSentGiftIdHere] = useState<string | null>(null);
  const hasSentGiftHere = Boolean(sentGiftIdHere);

  // Owned access codes cached in state for immediate owner mode recognition
  const [ownedTrees, setOwnedTrees] = useState<StoredOwnedTree[]>(() => getOwnedTrees());
  const [unlockedAccessCode, setUnlockedAccessCode] = useState<string | null>(null);

  // Overlays & Modal state
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [justCreatedTree, setJustCreatedTree] = useState(false);
  const [donationAfterGift, setDonationAfterGift] = useState(false);
  const [selectedGift, setSelectedGift] = useState<GiftRecord | null>(null);
  const [selectedSocial, setSelectedSocial] = useState<{
    platform: SocialPlatformId;
    url: string;
  } | null>(null);
  const captureTreeRef = useRef<(() => string | null) | null>(null);

  // Draft state for tree creation/editing
  const [draftOwnerName, setDraftOwnerName] = useState('');
  const [draftTreeConfig, setDraftTreeConfig] = useState<TreeConfig>(DEFAULT_TREE_CONFIG);
  const [editorFocus, setEditorFocus] = useState<EditorFocusArea>('full');
  const [savingTree, setSavingTree] = useState(false);
  const [treeFormError, setTreeFormError] = useState<string | null>(null);

  // Draft state for leaving a gift
  const [giftDraft, setGiftDraft] = useState<GiftDraft>(DEFAULT_GIFT_DRAFT);
  const [submittingGift, setSubmittingGift] = useState(false);
  const [giftFormError, setGiftFormError] = useState<string | null>(null);

  // Access code login state
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Gift removal confirmation feedback
  const [removingGift, setRemovingGift] = useState(false);

  // Determine current owner code for the active tree
  const currentOwnerEntry = useMemo(() => {
    if (!activeTreeId) return undefined;
    if (unlockedAccessCode) {
      return {
        treeId: activeTreeId,
        accessCode: unlockedAccessCode,
        ownerName: activeTree?.ownerName ?? '',
        savedAt: Date.now(),
      };
    }
    return ownedTrees.find((t) => t.treeId === activeTreeId) ?? getOwnedTreeForId(activeTreeId);
  }, [activeTreeId, ownedTrees, unlockedAccessCode, activeTree?.ownerName]);

  const isOwner = Boolean(currentOwnerEntry && activeTree && activeTree.id !== DEMO_TREE_ID);

  // Live Firestore subscriptions when viewing a specific tree
  useEffect(() => {
    if (view !== 'tree' || !activeTreeId) {
      setActiveTree(null);
      setGifts([]);
      setExtraLoadedGifts([]);
      setTotalGiftCount(0);
      setGiftCursorDoc(null);
      setHasMoreGifts(false);
      setShowAllGiftsModal(false);
      setTreeLoading(false);
      setTreeNotFound(false);
      return;
    }

    let cancelled = false;
    setTreeLoading(true);
    setTreeNotFound(false);
    setExtraLoadedGifts([]);
    setGiftCursorDoc(null);
    setHasMoreGifts(false);
    setShowAllGiftsModal(false);
    setSentGiftIdHere(getSentGiftForTree(activeTreeId)?.giftId ?? null);

    const demoTotalOpt = activeTreeId === DEMO_TREE_ID ? initialParams.demoTotal : undefined;

    const unsubTree = subscribeToTree(
      activeTreeId,
      (tree) => {
        setTreeLoading(false);
        if (!tree) {
          setActiveTree(null);
          setTreeNotFound(true);
        } else {
          setActiveTree(tree);
          setTreeNotFound(false);
        }
      },
      () => {
        setTreeLoading(false);
      }
    );

    const unsubGifts = subscribeToTreeGifts(
      activeTreeId,
      ({ gifts: list, lastDoc, hasMore }) => {
        setGifts(list);
        setGiftCursorDoc((prev) => prev ?? lastDoc);
        setHasMoreGifts(hasMore);
        setTotalGiftCount((prev) => (hasMore ? Math.max(prev, list.length) : list.length));
        if (hasMore || list.length >= MAX_VISIBLE_3D_GIFTS) {
          void getTreeGiftCount(activeTreeId, demoTotalOpt).then((count) => {
            if (!cancelled && count > 0) {
              setTotalGiftCount(Math.max(count, list.length));
            }
          });
        }
      },
      undefined,
      { demoTotal: demoTotalOpt }
    );

    void getTreeGiftCount(activeTreeId, demoTotalOpt).then((count) => {
      if (!cancelled && count > 0) {
        setTotalGiftCount((prev) => Math.max(prev, count));
      }
    });

    return () => {
      cancelled = true;
      unsubTree();
      unsubGifts();
    };
  }, [view, activeTreeId, initialParams.demoTotal]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);

  // Determine which TreeConfig and Gifts are rendered in the 3D WebGL scene right now
  const sceneConfig: TreeConfig = useMemo(() => {
    if (overlay === 'create' || overlay === 'customize') {
      return draftTreeConfig;
    }
    if (view === 'tree' && activeTree) {
      return {
        style: activeTree.style,
        treeColor: activeTree.treeColor,
        topper: activeTree.topper,
        lights: activeTree.lights,
        ornaments: activeTree.ornaments,
        baseStyle: activeTree.baseStyle,
        environment: activeTree.environment,
        weather: activeTree.weather,
        socialLinks: activeTree.socialLinks ?? {},
      };
    }
    return draftTreeConfig;
  }, [overlay, draftTreeConfig, view, activeTree]);

  // Top capped gifts rendered in 3D (strictly <= MAX_VISIBLE_3D_GIFTS = 60)
  const sceneGifts: GiftRecord[] = useMemo(() => {
    if (view === 'landing') {
      return HERO_SHOWCASE_GIFTS;
    }
    return gifts.slice(0, MAX_VISIBLE_3D_GIFTS);
  }, [view, gifts]);

  // All loaded gifts (top 60 + any paginated batches opened inside AllGiftsModal)
  const allLoadedGifts: GiftRecord[] = useMemo(() => {
    if (extraLoadedGifts.length === 0) return gifts;
    const seen = new Set(gifts.map((g) => g.id));
    return [...gifts, ...extraLoadedGifts.filter((g) => !seen.has(g.id))];
  }, [gifts, extraLoadedGifts]);

  const giftSummary = useMemo(
    () => getGiftDisplaySummary(gifts.length, Math.max(totalGiftCount, allLoadedGifts.length), MAX_VISIBLE_3D_GIFTS),
    [gifts.length, totalGiftCount, allLoadedGifts.length]
  );

  const envTheme = ENVIRONMENT_THEMES[sceneConfig.environment] ?? ENVIRONMENT_THEMES.studio;
  const isDarkEnv = envTheme.isDark;
  const sheetOpen = overlay === 'create' || overlay === 'customize' || overlay === 'leaveGift';
  const framingMode = sheetOpen ? 'sheet' : view === 'tree' ? 'tree' : 'landing';

  const unlockStatus = useMemo(
    () =>
      getUnlockStatus(
        activeTree?.unlockYear ?? 2026,
        new Date(),
        initialParams.previewOpen
      ),
    [activeTree?.unlockYear, initialParams.previewOpen]
  );

  // Handlers
  const handleGoHome = useCallback(() => {
    soundEngine.playSoftClick();
    setOverlay('none');
    setSelectedGift(null);
    setView('landing');
    setActiveTreeId(null);
    setUnlockedAccessCode(null);
    setDraftTreeConfig(DEFAULT_TREE_CONFIG);
    updateUrlTreeParam(null);
  }, []);

  const handleOpenCreate = useCallback(() => {
    soundEngine.playSoftClick();
    setDraftOwnerName('');
    setDraftTreeConfig(DEFAULT_TREE_CONFIG);
    setEditorFocus('full');
    setTreeFormError(null);
    setOverlay('create');
  }, []);

  const handleOpenCustomize = useCallback(() => {
    if (!activeTree) return;
    soundEngine.playSoftClick();
    setDraftOwnerName(activeTree.ownerName);
    setDraftTreeConfig({
      style: activeTree.style,
      treeColor: activeTree.treeColor,
      topper: activeTree.topper,
      lights: activeTree.lights,
      ornaments: activeTree.ornaments,
      baseStyle: activeTree.baseStyle,
      environment: activeTree.environment,
      weather: activeTree.weather,
      socialLinks: activeTree.socialLinks ?? {},
    });
    setEditorFocus('full');
    setTreeFormError(null);
    setOverlay('customize');
  }, [activeTree]);

  const handleOpenAccessCode = useCallback(() => {
    soundEngine.playSoftClick();
    setCodeError(null);
    setOwnedTrees(getOwnedTrees());
    setOverlay('accessCode');
  }, []);

  const handleOpenTree = useCallback((treeId: string, accessCode?: string) => {
    setActiveTreeId(treeId);
    setView('tree');
    setOverlay('none');
    setSelectedGift(null);
    if (accessCode) {
      setUnlockedAccessCode(accessCode);
    } else {
      setUnlockedAccessCode(null);
    }
    updateUrlTreeParam(treeId);
  }, []);

  const handleSubmitTree = async () => {
    setSavingTree(true);
    setTreeFormError(null);
    try {
      if (overlay === 'create') {
        const { tree, accessCode } = await createTree(draftOwnerName, draftTreeConfig);
        soundEngine.playGiftPlaced();
        setOwnedTrees(getOwnedTrees());
        setActiveTree(tree);
        setActiveTreeId(tree.id);
        setUnlockedAccessCode(accessCode);
        setView('tree');
        updateUrlTreeParam(tree.id);
        setJustCreatedTree(true);
        setOverlay('share');
      } else if (overlay === 'customize' && activeTree && currentOwnerEntry) {
        await updateTreeCustomization(
          activeTree.id,
          currentOwnerEntry.accessCode,
          draftOwnerName,
          draftTreeConfig
        );
        soundEngine.playChime();
        setOwnedTrees(getOwnedTrees());
        setOverlay('none');
      }
    } catch {
      setTreeFormError(
        lang === 'es'
          ? 'No pudimos guardar el árbol. Intenta de nuevo en unos segundos.'
          : 'Could not save your tree. Please try again.'
      );
    } finally {
      setSavingTree(false);
    }
  };

  const handleOpenLeaveGift = useCallback(() => {
    soundEngine.playSoftClick();
    setGiftDraft(DEFAULT_GIFT_DRAFT);
    setGiftFormError(null);
    setOverlay('leaveGift');
  }, []);

  const handleSubmitGift = async () => {
    if (!activeTreeId) return;
    setSubmittingGift(true);
    setGiftFormError(null);
    try {
      const created = await addGiftToTree(activeTreeId, giftDraft, lang);
      soundEngine.playGiftPlaced();
      setGifts((prev) =>
        prev.some((g) => g.id === created.id)
          ? prev
          : [created, ...prev].slice(0, MAX_VISIBLE_3D_GIFTS)
      );
      setTotalGiftCount((prev) => prev + 1);
      setSentGiftIdHere(created.id);
      setDonationAfterGift(true);
      setOverlay('donation');
    } catch {
      setGiftFormError(
        lang === 'es'
          ? 'No pudimos dejar tu regalo. Revisa tu conexión e intenta de nuevo.'
          : 'Could not place your gift. Please check your connection and try again.'
      );
    } finally {
      setSubmittingGift(false);
    }
  };

  const handleLoadMoreGifts = async () => {
    if (!activeTreeId || loadingMoreGifts || !hasMoreGifts) return;
    setLoadingMoreGifts(true);
    try {
      const demoTotalOpt = activeTreeId === DEMO_TREE_ID ? initialParams.demoTotal : undefined;
      const res = await fetchMoreTreeGifts(activeTreeId, giftCursorDoc, allLoadedGifts.length, {
        demoTotal: demoTotalOpt,
      });
      if (res.gifts.length > 0) {
        setExtraLoadedGifts((prev) => [...prev, ...res.gifts]);
      }
      if (res.lastDoc) {
        setGiftCursorDoc(res.lastDoc);
      }
      setHasMoreGifts(res.hasMore);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingMoreGifts(false);
    }
  };

  const handleDeleteOwnGift = async () => {
    if (!activeTreeId || removingGift) return;
    setRemovingGift(true);
    try {
      const stored = getSentGiftForTree(activeTreeId);
      const removed = await deleteOwnGift(activeTreeId);
      if (removed) {
        soundEngine.playSoftClick();
        if (activeTreeId === DEMO_TREE_ID && stored) {
          setGifts((prev) => prev.filter((g) => g.id !== stored.giftId));
        }
        setTotalGiftCount((prev) => Math.max(0, prev - 1));
        setSentGiftIdHere(null);
      }
    } catch {
      // Handled gracefully
    } finally {
      setRemovingGift(false);
    }
  };

  const handleSubmitAccessCode = async (normalizedCode: string) => {
    setCodeLoading(true);
    setCodeError(null);
    try {
      const res = await resolveTreeByAccessCode(normalizedCode);
      if (!res) {
        setCodeError(
          lang === 'es'
            ? 'No encontramos ningún árbol con ese código. Verifica que esté bien escrito.'
            : 'No tree found for that access code. Please double-check it.'
        );
        return;
      }
      soundEngine.playChime();
      setOwnedTrees(getOwnedTrees());
      setActiveTree(res.tree);
      handleOpenTree(res.tree.id, res.accessCode);
    } catch {
      setCodeError(
        lang === 'es'
          ? 'Error al buscar el código. Intenta de nuevo.'
          : 'Error verifying access code. Please try again.'
      );
    } finally {
      setCodeLoading(false);
    }
  };

  const handleSelectSavedTree = async (entry: StoredOwnedTree) => {
    setCodeLoading(true);
    setCodeError(null);
    try {
      const tree = await getTreeById(entry.treeId);
      if (!tree) {
        setCodeError(lang === 'es' ? 'Este árbol ya no existe.' : 'This tree was not found.');
        return;
      }
      soundEngine.playChime();
      setActiveTree(tree);
      handleOpenTree(tree.id, entry.accessCode);
    } finally {
      setCodeLoading(false);
    }
  };

  const handleGift3DClick = useCallback(
    (gift: GiftRecord) => {
      if (view === 'landing') return;
      if (unlockStatus.isUnlocked && isOwner) {
        soundEngine.playGiftUnwrap();
      } else {
        soundEngine.playSoftClick();
      }
      setSelectedGift(gift);
    },
    [view, unlockStatus.isUnlocked, isOwner]
  );

  const handleSocial3DClick = useCallback((platform: SocialPlatformId, url: string) => {
    soundEngine.playSoftClick();
    setSelectedSocial({ platform, url });
  }, []);

  const activeSocialEntries = useMemo(() => {
    const links = activeTree?.socialLinks;
    if (!links) return [];
    return SOCIAL_PLATFORMS.filter((p) => Boolean(links[p.id])).map((p) => ({
      platform: p,
      url: links[p.id]!,
    }));
  }, [activeTree?.socialLinks]);

  const primaryTextClass = isDarkEnv ? 'text-[#F5F5F0]' : 'text-[#17211B]';
  const secondaryTextClass = isDarkEnv ? 'text-[#C9D2CE]' : 'text-[#59645C]';
  const dividerClass = isDarkEnv ? 'border-white/15' : 'border-[#17211B]/12';

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden"
      data-view={view}
      data-owner={isOwner ? 'true' : 'false'}
    >
      {/* Full-Viewport Interactive 3D Three.js Scene */}
      <TreeSceneCanvas
        treeKey={view === 'landing' ? 'landing' : `tree:${activeTreeId ?? 'tree'}`}
        config={sceneConfig}
        gifts={sceneGifts}
        previewGift={overlay === 'leaveGift' ? giftDraft : null}
        framingMode={framingMode}
        editorFocus={overlay === 'create' || overlay === 'customize' ? editorFocus : 'full'}
        captureRef={captureTreeRef}
        onGiftClick={handleGift3DClick}
        onSocialClick={handleSocial3DClick}
      />

      {/* Minimal Editorial Top Bar */}
      <TopBar
        lang={lang}
        isDarkEnv={isDarkEnv}
        soundOn={soundOn}
        isViewingOwnTree={isOwner}
        hasSavedTrees={ownedTrees.length > 0}
        onGoHome={handleGoHome}
        onOpenAccessCode={handleOpenAccessCode}
        onToggleLang={() => {
          soundEngine.playSoftClick();
          setLang((l) => (l === 'es' ? 'en' : 'es'));
        }}
        onToggleSound={() => setSoundOn(soundEngine.toggle())}
        onOpenHelp={() => {
          soundEngine.playSoftClick();
          setOverlay('help');
        }}
      />

      {/* LANDING VIEW OVERLAY */}
      {view === 'landing' && overlay === 'none' && (
        <main className="pointer-events-none relative z-20 flex min-h-screen flex-col justify-between px-5 pt-16 pb-6 sm:px-8 sm:pt-18 sm:pb-7">
          {/* Upper Hero Headline */}
          <div className="mx-auto max-w-xl text-center">
            <h1
              className={`font-editorial text-[40px] leading-[1.06] font-normal tracking-tight sm:text-[54px] [text-wrap:balance] ${primaryTextClass}`}
            >
              {lang === 'es'
                ? 'Deja que tus amigos llenen tu árbol.'
                : 'Let your friends fill your tree.'}
            </h1>
            <p className={`mt-3 text-[15px] leading-relaxed sm:text-[16px] ${secondaryTextClass}`}>
              {lang === 'es' ? (
                <>
                  Te dejan regalos con un mensaje dentro.
                  <br />
                  Los abres el 25 de diciembre.
                </>
              ) : (
                <>
                  They leave gifts with a secret note inside.
                  <br />
                  You unwrap them on December 25.
                </>
              )}
            </p>
          </div>

          {/* Bottom Primary CTA Cluster (Zero viewport obstruction in center) */}
          <div className="pointer-events-auto mx-auto flex w-full max-w-[420px] flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="w-full max-w-[260px] rounded-full bg-[#1A3124] px-8 py-4 text-[16px] font-semibold text-[#F6F6F2] shadow-[0_10px_28px_rgba(20,40,28,0.22)] transition-transform hover:scale-[1.02] hover:bg-[#223F2F] active:scale-[0.99] whitespace-nowrap cursor-pointer"
            >
              {lang === 'es' ? 'Crear mi árbol' : 'Create my tree'}
            </button>

            <button
              type="button"
              onClick={handleOpenAccessCode}
              className="flex items-center justify-center gap-2 rounded-full border border-[#17211B]/12 bg-[#F6F6F2]/92 px-5 py-2.5 text-[13px] text-[#3E4942] transition-colors hover:bg-[#F6F6F2] whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#58635C]" strokeWidth={1.8} />
              <span>
                {lang === 'es' ? '¿Ya tienes un árbol?' : 'Already have a tree?'}{' '}
                <strong className="font-semibold text-[#17211B]">
                  {lang === 'es' ? 'Entra con tu código' : 'Enter your code'}
                </strong>
              </span>
            </button>

            <div className={`mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] ${secondaryTextClass}`}>
              <a
                href={DONATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-opacity hover:opacity-80"
              >
                <Heart className="h-3.5 w-3.5 fill-[#B9382C] text-[#B9382C]" />
                <span>
                  {lang === 'es' ? '¿Te gusta Nochebuena?' : 'Enjoying Nochebuena?'}{' '}
                  <span className={`underline underline-offset-4 font-medium ${primaryTextClass}`}>
                    {lang === 'es' ? 'Apóyame con una donación' : 'Support with a donation'}
                  </span>
                </span>
              </a>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  handleOpenTree(DEMO_TREE_ID);
                }}
                className={`underline underline-offset-4 transition-opacity hover:opacity-75 cursor-pointer ${primaryTextClass}`}
              >
                {lang === 'es' ? 'Ver árbol de ejemplo' : 'View demo tree'}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* TREE VIEW OVERLAY (OWNER & VISITOR) */}
      {view === 'tree' && overlay === 'none' && (
        <main className="pointer-events-none relative z-20 flex min-h-screen flex-col justify-end px-4 pb-5 pt-16 sm:px-8 sm:pb-7">
          {treeLoading ? (
            <div className="pointer-events-auto mx-auto w-full max-w-[460px] rounded-2xl bg-[#F6F6F2]/92 px-6 py-5 text-center text-sm text-[#4A554E] shadow-lg">
              {lang === 'es' ? 'Cargando el árbol navideño...' : 'Loading Christmas tree...'}
            </div>
          ) : treeNotFound || !activeTree ? (
            <div className="pointer-events-auto mx-auto w-full max-w-[440px] rounded-[24px] bg-[#F6F6F2] p-7 text-center text-[#17211B] shadow-xl">
              <h1 className="font-editorial text-3xl font-medium">
                {lang === 'es' ? 'Árbol no encontrado' : 'Tree not found'}
              </h1>
              <p className="mt-2 text-sm text-[#5B645D]">
                {lang === 'es'
                  ? 'El enlace puede estar incompleto o el árbol ya no está disponible.'
                  : 'This link may be incomplete or the tree is no longer available.'}
              </p>
              <button
                type="button"
                onClick={handleGoHome}
                className="mt-5 rounded-full bg-[#1A3124] px-6 py-3 text-sm font-semibold text-[#F6F6F2] cursor-pointer"
              >
                {lang === 'es' ? 'Crear mi árbol' : 'Create my tree'}
              </button>
            </div>
          ) : (
            <section
              className="pointer-events-auto mx-auto w-full max-w-[540px]"
              aria-label={lang === 'es' ? 'Detalles del árbol' : 'Tree details'}
            >
              {/* Compact Tree Title Card — keeps full 3D pedestal & gifts unobstructed above */}
              <div
                className={`rounded-[22px] px-4 py-3 sm:px-5 sm:py-3.5 ${
                  isDarkEnv
                    ? 'bg-[#0F1824]/82 border border-white/10'
                    : 'bg-[#ECECE7]/88 border border-[#17211B]/8'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <h1
                      className={`font-editorial italic text-[27px] leading-[1.08] font-medium tracking-tight sm:text-[34px] ${primaryTextClass}`}
                    >
                      {lang === 'es'
                        ? `El árbol de ${activeTree.ownerName}`
                        : `${activeTree.ownerName}'s tree`}
                    </h1>
                    <p className={`mt-0.5 text-[12px] ${secondaryTextClass}`}>
                      {lang === 'es'
                        ? `Creado el ${formatCreatedDate(activeTree.createdAtMs, lang)}`
                        : `Created ${formatCreatedDate(activeTree.createdAtMs, lang)}`}
                      {activeTree.id === DEMO_TREE_ID && (
                        <span>
                          {' '}
                          · {lang === 'es' ? 'Ejemplo interactivo' : 'Interactive demo'}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {activeSocialEntries.length > 0 && (
                      <div
                        className="flex items-center gap-1"
                        aria-label={lang === 'es' ? 'Redes sociales' : 'Social links'}
                      >
                        {activeSocialEntries.map(({ platform, url }) => (
                          <a
                            key={platform.id}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`${platform.label} · ${extractSocialDisplayHandle(platform.id, url)}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-sm transition-transform hover:scale-110"
                            style={{ backgroundColor: platform.color }}
                          >
                            {platform.id === 'instagram'
                              ? 'IG'
                              : platform.id === 'tiktok'
                                ? 'TT'
                                : platform.id === 'facebook'
                                  ? 'f'
                                  : platform.id === 'whatsapp'
                                    ? 'WA'
                                    : platform.id === 'x'
                                      ? 'X'
                                      : platform.id === 'telegram'
                                        ? 'TG'
                                        : 'YT'}
                          </a>
                        ))}
                      </div>
                    )}

                    {isOwner && (
                      <button
                        type="button"
                        onClick={handleOpenCustomize}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isDarkEnv
                            ? 'bg-white/14 text-[#F5F5F0] hover:bg-white/22'
                            : 'bg-[#17211B]/8 text-[#17211B] hover:bg-[#17211B]/14'
                        }`}
                      >
                        <Palette className="h-3.5 w-3.5" />
                        <span>{lang === 'es' ? 'Personalizar' : 'Customize'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className={`my-2.5 border-t ${dividerClass}`} />

                {/* Gift Count & Dec 25 Countdown */}
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p
                      className={`text-[15px] font-semibold tabular-nums ${primaryTextClass}`}
                      data-testid="gift-count-label"
                    >
                      {formatGiftNumber(giftSummary.totalGifts)}{' '}
                      {giftSummary.totalGifts === 1
                        ? lang === 'es'
                          ? 'regalo bajo el árbol'
                          : 'gift under the tree'
                        : lang === 'es'
                          ? 'regalos bajo el árbol'
                          : 'gifts under the tree'}
                    </p>
                    {giftSummary.isCapped && (
                      <p
                        className={`mt-0.5 text-[12px] font-medium tabular-nums ${secondaryTextClass}`}
                        data-testid="gift-cap-notice"
                      >
                        {formatGiftCapBadge(giftSummary.visibleIn3D, giftSummary.totalGifts, lang)}
                      </p>
                    )}
                    <p className={`mt-0.5 text-[13px] ${secondaryTextClass}`}>
                      {unlockStatus.isUnlocked
                        ? lang === 'es'
                          ? '¡Ya es 25 de diciembre! Toca cualquier regalo para abrirlo.'
                          : 'It is December 25! Tap any gift to unwrap it.'
                        : lang === 'es'
                          ? `Se abren en ${unlockStatus.daysRemaining} ${unlockStatus.daysRemaining === 1 ? 'día' : 'días'}, el 25 de diciembre.`
                          : `Opens in ${unlockStatus.daysRemaining} ${unlockStatus.daysRemaining === 1 ? 'day' : 'days'}, on December 25.`}
                    </p>
                  </div>

                  {giftSummary.isCapped ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftClick();
                        setShowAllGiftsModal(true);
                      }}
                      className={`shrink-0 text-[12px] font-semibold underline underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap cursor-pointer ${primaryTextClass}`}
                    >
                      {lang === 'es'
                        ? `Ver todos (${formatGiftNumber(giftSummary.totalGifts)})`
                        : `View all (${formatGiftNumber(giftSummary.totalGifts)})`}
                    </button>
                  ) : (
                    gifts.length > 0 && (
                      <span className={`text-[12px] ${secondaryTextClass}`}>
                        {lang === 'es' ? 'Toca una caja 3D' : 'Tap any 3D box'}
                      </span>
                    )
                  )}
                </div>

                {/* Compact Tappable Gift Preview Strip (capped to 60 in card; full list via Ver todos) */}
                {gifts.length > 0 && (
                  <div
                    className="mt-2.5 flex gap-2 overflow-x-auto pb-1 no-scrollbar"
                    aria-label={lang === 'es' ? 'Regalos bajo el árbol' : 'Gifts under the tree'}
                  >
                    {sceneGifts.map((gift, index) => {
                      const boxHex = getSwatchHex(BOX_COLORS, gift.boxColor, '#A42E22');
                      const ribbonHex = getSwatchHex(RIBBON_COLORS, gift.ribbonColor, '#B99752');
                      const chipLabel = getGiftDisplayLabel(gift.senderName, index, {
                        isOwner,
                        isOwnSentGift: sentGiftIdHere === gift.id,
                        lang,
                      });
                      return (
                        <button
                          key={gift.id}
                          type="button"
                          onClick={() => handleGift3DClick(gift)}
                          className={`flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                            isDarkEnv
                              ? 'border-white/12 bg-white/8 text-[#F5F5F0] hover:bg-white/14'
                              : 'border-[#17211B]/10 bg-[#F6F6F2]/90 text-[#17211B] hover:bg-white'
                          }`}
                        >
                          <span
                            className="relative flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-black/15"
                            style={{ backgroundColor: boxHex }}
                            aria-hidden="true"
                          >
                            <span
                              className="h-full w-[2.5px]"
                              style={{ backgroundColor: ribbonHex }}
                            />
                            <span
                              className="absolute h-[2.5px] w-full"
                              style={{ backgroundColor: ribbonHex }}
                            />
                          </span>
                          <span className="max-w-[110px] truncate text-[12px] font-medium">
                            {chipLabel}
                          </span>
                          {unlockStatus.isUnlocked && isOwner ? (
                            <Sparkles className="h-3 w-3 shrink-0 text-[#D4A039]" />
                          ) : (
                            <Lock className={`h-3 w-3 shrink-0 opacity-65 ${secondaryTextClass}`} />
                          )}
                        </button>
                      );
                    })}
                    {giftSummary.isCapped && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          setShowAllGiftsModal(true);
                        }}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isDarkEnv
                            ? 'border-white/20 bg-white/15 text-[#F5F5F0] hover:bg-white/22'
                            : 'border-[#17211B]/16 bg-[#1A3124] text-[#F6F6F2] hover:bg-[#234130]'
                        }`}
                      >
                        <span>
                          +{formatGiftNumber(giftSummary.hiddenCount)}{' '}
                          {lang === 'es' ? 'más' : 'more'}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* Owner vs Visitor Action Row */}
                {isOwner ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftClick();
                        setJustCreatedTree(false);
                        setOverlay('share');
                      }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1A3124] px-5 py-3 text-[14px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] whitespace-nowrap cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{lang === 'es' ? 'Compartir enlace' : 'Share link'}</span>
                    </button>

                    {unlockStatus.isUnlocked && gifts.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => handleGift3DClick(gifts[0])}
                        className="flex items-center justify-center gap-2 rounded-full bg-[#C48B28] px-4 py-3 text-[14px] font-semibold text-[#171B15] transition-colors hover:bg-[#B27C1F] whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>{lang === 'es' ? 'Abrir regalos' : 'Open gifts'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenLeaveGift}
                        className={`text-[13px] font-medium underline underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap cursor-pointer ${primaryTextClass}`}
                      >
                        {lang === 'es' ? 'Dejar un regalo' : 'Leave a gift'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleOpenLeaveGift}
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1A3124] px-5 py-3 text-[14px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] whitespace-nowrap cursor-pointer"
                      >
                        <Gift className="h-4 w-4" />
                        <span>{lang === 'es' ? 'Dejar un regalo' : 'Leave a gift'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className={`text-[14px] font-medium underline underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap cursor-pointer ${primaryTextClass}`}
                      >
                        {lang === 'es' ? 'Crea el tuyo' : 'Create yours'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                      <button
                        type="button"
                        onClick={handleOpenAccessCode}
                        className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium transition-opacity hover:opacity-80 cursor-pointer ${secondaryTextClass}`}
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>
                          {lang === 'es' ? '¿Ya tienes árbol?' : 'Have a tree?'}{' '}
                          <span className={`underline underline-offset-4 font-semibold ${primaryTextClass}`}>
                            {lang === 'es' ? 'Entra con tu código' : 'Enter code'}
                          </span>
                        </span>
                      </button>

                      {hasSentGiftHere && (
                        <button
                          type="button"
                          disabled={removingGift}
                          onClick={() => void handleDeleteOwnGift()}
                          className={`inline-flex items-center gap-1 text-[11.5px] font-medium underline underline-offset-4 transition-opacity hover:opacity-75 disabled:opacity-50 cursor-pointer ${secondaryTextClass}`}
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>
                            {removingGift
                              ? lang === 'es'
                                ? 'Borrando...'
                                : 'Removing...'
                              : lang === 'es'
                                ? 'Borrar mi regalo'
                                : 'Delete my gift'}
                          </span>
                        </button>
                      )}

                      <a
                        href={DONATION_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 text-[11.5px] transition-opacity hover:opacity-80 ${secondaryTextClass}`}
                      >
                        <Heart className="h-3 w-3 fill-[#B9382C] text-[#B9382C]" />
                        <span className="underline underline-offset-4">
                          {lang === 'es' ? 'Apóyame con un café' : 'Buy me a coffee'}
                        </span>
                      </a>
                    </div>
                  </div>
                )}

                {isOwner && (
                  <div className="mt-2.5 flex items-center justify-center">
                    <a
                      href={DONATION_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 text-[11.5px] transition-opacity hover:opacity-80 ${secondaryTextClass}`}
                    >
                      <Heart className="h-3 w-3 fill-[#B9382C] text-[#B9382C]" />
                      <span>
                        {lang === 'es' ? 'App 100% gratuita · ' : '100% free app · '}
                        <span className="underline underline-offset-4">
                          {lang === 'es' ? 'Apóyame con un café' : 'Buy me a coffee'}
                        </span>
                      </span>
                    </a>
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      )}

      {/* CREATE / CUSTOMIZE TREE BOTTOM SHEET */}
      {(overlay === 'create' || overlay === 'customize') && (
        <TreeCustomizerSheet
          mode={overlay === 'create' ? 'create' : 'edit'}
          lang={lang}
          ownerName={draftOwnerName}
          config={draftTreeConfig}
          editorFocus={editorFocus}
          saving={savingTree}
          errorMessage={treeFormError}
          onChangeName={setDraftOwnerName}
          onChangeConfig={(patch) => {
            soundEngine.playSoftClick();
            setDraftTreeConfig((prev) => ({ ...prev, ...patch }));
          }}
          onChangeFocus={setEditorFocus}
          onSubmit={() => void handleSubmitTree()}
          onClose={() => {
            soundEngine.playSoftClick();
            setEditorFocus('full');
            setOverlay('none');
          }}
        />
      )}

      {/* LEAVE A GIFT 2-STEP BOTTOM SHEET */}
      {overlay === 'leaveGift' && activeTree && (
        <GiftComposerSheet
          ownerName={activeTree.ownerName}
          lang={lang}
          draft={giftDraft}
          submitting={submittingGift}
          errorMessage={giftFormError}
          onChangeDraft={(patch) => {
            if (patch.shape || patch.finish || patch.boxColor || patch.ribbonColor) {
              soundEngine.playSoftClick();
            }
            setGiftDraft((prev) => ({ ...prev, ...patch }));
          }}
          onSubmit={() => void handleSubmitGift()}
          onClose={() => {
            soundEngine.playSoftClick();
            setOverlay('none');
          }}
        />
      )}

      {/* ACCESS CODE LOGIN MODAL */}
      {overlay === 'accessCode' && (
        <AccessCodeModal
          lang={lang}
          savedTrees={ownedTrees}
          currentTreeId={activeTreeId}
          currentAccessCode={isOwner ? currentOwnerEntry?.accessCode : undefined}
          loading={codeLoading}
          errorMessage={codeError}
          onSubmitCode={(c) => void handleSubmitAccessCode(c)}
          onSelectSavedTree={(entry) => void handleSelectSavedTree(entry)}
          onClose={() => setOverlay('none')}
        />
      )}

      {/* SHARE LINK & ACCESS CODE MODAL */}
      {overlay === 'share' && activeTree && (
        <ShareTreeModal
          treeId={activeTree.id}
          ownerName={activeTree.ownerName}
          environment={activeTree.environment}
          accessCode={currentOwnerEntry?.accessCode}
          justCreated={justCreatedTree}
          lang={lang}
          onCaptureTreeSnapshot={() => captureTreeRef.current?.() ?? null}
          onClose={() => {
            setJustCreatedTree(false);
            setOverlay('none');
          }}
        />
      )}

      {/* POST-GIFT DONATION & SUPPORT POPUP (buymeacoffee.com/Cronos6x) */}
      {overlay === 'donation' && (
        <DonationSupportModal
          lang={lang}
          recipientName={activeTree?.ownerName}
          afterGiftPlaced={donationAfterGift}
          onCreateOwnTree={() => {
            setDonationAfterGift(false);
            handleOpenCreate();
          }}
          onClose={() => {
            setDonationAfterGift(false);
            setOverlay('none');
          }}
        />
      )}

      {/* PAGINATED ALL-GIFTS BROWSER MODAL (for trees with > 60 gifts) */}
      {showAllGiftsModal && activeTree && (
        <AllGiftsModal
          ownerName={activeTree.ownerName}
          gifts={allLoadedGifts}
          totalGifts={giftSummary.totalGifts}
          visibleIn3D={giftSummary.visibleIn3D}
          isOwner={isOwner}
          sentGiftIdHere={sentGiftIdHere}
          unlockStatus={unlockStatus}
          hasMore={hasMoreGifts && allLoadedGifts.length < giftSummary.totalGifts}
          loadingMore={loadingMoreGifts}
          lang={lang}
          onSelectGift={(gift) => {
            setShowAllGiftsModal(false);
            handleGift3DClick(gift);
          }}
          onLoadMore={() => void handleLoadMoreGifts()}
          onClose={() => setShowAllGiftsModal(false)}
        />
      )}

      {/* GIFT DETAIL / DEC 25 UNWRAPPING MODAL */}
      {selectedGift && activeTree && (
        <GiftDetailModal
          gift={selectedGift}
          ownerName={activeTree.ownerName}
          isOwner={isOwner}
          isOwnSentGift={sentGiftIdHere === selectedGift.id}
          unlockStatus={unlockStatus}
          lang={lang}
          onClose={() => setSelectedGift(null)}
        />
      )}

      {/* 3D SOCIAL ORNAMENT REDIRECT POPOVER (Safe native <a> link, no window.open) */}
      {selectedSocial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedSocial(null)}
        >
          {(() => {
            const meta = SOCIAL_PLATFORMS.find((p) => p.id === selectedSocial.platform);
            if (!meta) return null;
            const handle = extractSocialDisplayHandle(selectedSocial.platform, selectedSocial.url);
            return (
              <div
                className="w-full max-w-[340px] rounded-[24px] border border-[#17211B]/10 bg-[#F6F6F2] p-5 text-center text-[#17211B] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedSocial(null)}
                    aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#4D5750] hover:bg-[#17211B]/8 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div
                  className="mx-auto -mt-2 flex h-14 w-14 items-center justify-center rounded-full text-lg font-extrabold text-white shadow-md"
                  style={{ backgroundColor: meta.color }}
                >
                  {meta.id === 'instagram'
                    ? 'IG'
                    : meta.id === 'tiktok'
                      ? 'TT'
                      : meta.id === 'facebook'
                        ? 'f'
                        : meta.id === 'whatsapp'
                          ? 'WA'
                          : meta.id === 'x'
                            ? 'X'
                            : meta.id === 'telegram'
                              ? 'TG'
                              : 'YT'}
                </div>

                <h3 className="font-editorial mt-3 text-[24px] font-medium leading-tight">
                  {meta.label}
                </h3>
                <p className="mt-1 truncate text-[13px] font-medium text-[#525D56]">{handle}</p>

                <a
                  href={selectedSocial.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSelectedSocial(null)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
                  style={{ backgroundColor: meta.color }}
                >
                  <span>
                    {lang === 'es' ? `Ir a ${meta.label}` : `Open ${meta.label}`}
                  </span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            );
          })()}
        </div>
      )}

      {/* HELP MODAL */}
      {overlay === 'help' && <HelpModal lang={lang} onClose={() => setOverlay('none')} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NochebuenaApp />
    </ErrorBoundary>
  );
}
