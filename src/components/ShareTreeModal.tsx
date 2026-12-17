import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  KeyRound,
  Link2,
  Loader2,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import type { EnvironmentId, Language } from '../types/tree';
import { buildSocialShareLinks, buildTreeShareUrl } from '../utils/treeLogic';
import {
  generateInstagramStoryCard,
  type GeneratedStoryCard,
} from '../utils/storyCardGenerator';

interface ShareTreeModalProps {
  treeId: string;
  ownerName: string;
  environment: EnvironmentId;
  accessCode?: string;
  justCreated?: boolean;
  lang: Language;
  onCaptureTreeSnapshot?: () => string | null;
  onClose: () => void;
}

export function ShareTreeModal({
  treeId,
  ownerName,
  environment,
  accessCode,
  justCreated,
  lang,
  onCaptureTreeSnapshot,
  onClose,
}: ShareTreeModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showInstagramStudio, setShowInstagramStudio] = useState(false);
  const [storyCard, setStoryCard] = useState<GeneratedStoryCard | null>(null);
  const [generatingStory, setGeneratingStory] = useState(false);
  const [storyStatus, setStoryStatus] = useState<string | null>(null);

  const shareUrl = buildTreeShareUrl(
    typeof window !== 'undefined' ? window.location.origin : 'https://nochebuena.app',
    treeId
  );
  const social = buildSocialShareLinks(shareUrl, ownerName, lang);

  // Generate 1080x1920 Instagram Story PNG when entering the Instagram Story view
  useEffect(() => {
    if (!showInstagramStudio || storyCard) return;
    let cancelled = false;
    setGeneratingStory(true);
    setStoryStatus(null);
    const snapshot = onCaptureTreeSnapshot?.() ?? null;
    generateInstagramStoryCard({
      ownerName,
      environment,
      lang,
      treeSnapshotDataUrl: snapshot,
    })
      .then((generated) => {
        if (!cancelled) {
          setStoryCard(generated);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStoryStatus(
            lang === 'es'
              ? 'No pudimos generar la imagen, pero puedes copiar tu enlace abajo.'
              : 'Could not render the Story card, but you can still copy your link below.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setGeneratingStory(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [showInstagramStudio, storyCard, ownerName, environment, lang, onCaptureTreeSnapshot]);

  const copyText = async (value: string, setter: (v: boolean) => void): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      window.setTimeout(() => setter(false), 2600);
      return true;
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setter(true);
        window.setTimeout(() => setter(false), 2600);
        return true;
      } catch {
        return false;
      }
    }
  };

  const triggerDownload = (card: GeneratedStoryCard) => {
    const link = document.createElement('a');
    link.href = card.dataUrl;
    link.download = card.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShareInstagramStory = async () => {
    await copyText(shareUrl, setCopiedLink);
    if (!storyCard) return;

    const canNativeShareFile =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [storyCard.file] });

    if (canNativeShareFile) {
      try {
        await navigator.share({
          files: [storyCard.file],
          title: `Nochebuena — ${ownerName}`,
          text: social.shareText,
        });
        setStoryStatus(
          lang === 'es'
            ? '¡Enlace copiado! Ahora agrega el sticker de Enlace y pégalo.'
            : 'Link copied! Now add the Link sticker and paste it.'
        );
        return;
      } catch {
        // User cancelled share sheet or platform rejected file share; fall back to download
      }
    }

    triggerDownload(storyCard);
    setStoryStatus(
      lang === 'es'
        ? '¡Listo! Imagen guardada y enlace copiado. Súbela a tu Historia y pega el sticker de Enlace.'
        : 'Done! Image saved and link copied. Upload it to your Story and paste the Link sticker.'
    );
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Nochebuena — ${ownerName}`,
          text: social.shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await copyText(shareUrl, setCopiedLink);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? 'Comparte tu árbol' : 'Share your tree'}
    >
      <div className="relative max-h-[92dvh] w-full max-w-[490px] overflow-y-auto rounded-[28px] border border-[#17211B]/12 bg-[#F6F6F2] p-6 text-[#17211B] shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full text-[#4D5750] transition-colors hover:bg-[#17211B]/8 cursor-pointer sm:top-5 sm:right-5"
        >
          <X className="h-5 w-5" strokeWidth={1.7} />
        </button>

        {showInstagramStudio ? (
          <div>
            <button
              type="button"
              onClick={() => setShowInstagramStudio(false)}
              className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#EAE9E1] px-3 py-1.5 text-[12px] font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{lang === 'es' ? 'Volver' : 'Back'}</span>
            </button>

            <h2 className="font-editorial text-[28px] leading-tight font-medium text-[#17211B]">
              {lang === 'es' ? 'Historia de Instagram' : 'Instagram Story'}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#5B645D]">
              {lang === 'es'
                ? 'Creamos una tarjeta 9:16 con tu árbol y un recuadro guía para que pegar tu enlace sea facilísimo.'
                : 'We created a 9:16 Story card of your tree with a guided drop zone so adding your link takes seconds.'}
            </p>

            {/* Preview + 3-Step Visual Guide */}
            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-[156px_1fr]">
              {/* 9:16 Story Preview */}
              <div className="mx-auto aspect-[9/16] w-[144px] overflow-hidden rounded-[20px] border border-[#17211B]/14 bg-[#EAE9E1] shadow-md sm:w-[156px]">
                {generatingStory ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center text-[11px] text-[#5B645D]">
                    <Loader2 className="h-5 w-5 animate-spin text-[#1A3124]" />
                    <span>{lang === 'es' ? 'Creando tarjeta...' : 'Building card...'}</span>
                  </div>
                ) : storyCard ? (
                  <img
                    src={storyCard.dataUrl}
                    alt={
                      lang === 'es'
                        ? `Vista previa de historia para el árbol de ${ownerName}`
                        : `Instagram Story preview for ${ownerName}'s tree`
                    }
                    className="h-full w-full object-cover"
                    data-testid="instagram-story-preview"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center px-3 text-center text-[11px] text-[#5B645D]">
                    {lang === 'es' ? 'Vista previa no disponible' : 'Preview unavailable'}
                  </div>
                )}
              </div>

              {/* Ultra-simple 3-step Sticker Guide */}
              <ol className="space-y-2.5 text-[12.5px] leading-snug text-[#39443D]">
                <li className="flex items-start gap-2.5 rounded-2xl bg-[#EAE9E1]/85 p-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1A3124] text-[11px] font-bold text-[#F6F6F2]">
                    1
                  </span>
                  <span>
                    {lang === 'es' ? (
                      <>
                        Toca el botón verde: <strong>se guarda tu imagen y se copia tu enlace</strong> automáticamente.
                      </>
                    ) : (
                      <>
                        Tap the button below: <strong>your image saves and your link copies</strong> automatically.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-2xl bg-[#EAE9E1]/85 p-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1A3124] text-[11px] font-bold text-[#F6F6F2]">
                    2
                  </span>
                  <span>
                    {lang === 'es' ? (
                      <>
                        Sube la tarjeta en <strong>Tu Historia</strong> de Instagram.
                      </>
                    ) : (
                      <>
                        Upload the card to your <strong>Instagram Story</strong>.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-2xl bg-[#EAE9E1]/85 p-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1A3124] text-[11px] font-bold text-[#F6F6F2]">
                    3
                  </span>
                  <span>
                    {lang === 'es' ? (
                      <>
                        Toca el ícono de <strong>Stickers</strong> → <strong>Enlace</strong> → <strong>Pegar</strong> y colócalo sobre el recuadro guía.
                      </>
                    ) : (
                      <>
                        Tap <strong>Stickers</strong> → <strong>Link</strong> → <strong>Paste</strong> and place it over the dashed guide box.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            </div>

            {storyStatus && (
              <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-[#1A3124]/15 bg-[#E6EFE9] px-3.5 py-2.5 text-[12px] font-medium text-[#1A3124]">
                <Check className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{storyStatus}</span>
              </div>
            )}

            {/* Primary 1-Tap Action: Copy Link + Share/Save Story Card */}
            <button
              type="button"
              disabled={generatingStory || !storyCard}
              onClick={() => void handleShareInstagramStory()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#1A3124] px-6 py-3.5 text-[14px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] disabled:opacity-50 cursor-pointer"
            >
              <Instagram className="h-4 w-4" />
              <span>
                {lang === 'es'
                  ? 'Copiar enlace y compartir Historia'
                  : 'Copy link & share Story'}
              </span>
            </button>

            {/* Quick Secondary Actions */}
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!storyCard}
                onClick={() => {
                  if (storyCard) {
                    triggerDownload(storyCard);
                    setStoryStatus(
                      lang === 'es'
                        ? 'Imagen guardada en tu dispositivo.'
                        : 'Image saved to your device.'
                    );
                  }
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-2.5 py-2.5 text-[12px] font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{lang === 'es' ? 'Guardar' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => void copyText(shareUrl, setCopiedLink)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-2.5 py-2.5 text-[12px] font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] whitespace-nowrap cursor-pointer"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                <span>
                  {copiedLink
                    ? lang === 'es'
                      ? 'Copiado'
                      : 'Copied'
                    : lang === 'es'
                      ? 'Enlace'
                      : 'Link'}
                </span>
              </button>

              <a
                href="https://www.instagram.com/create/story/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void copyText(shareUrl, setCopiedLink);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-2.5 py-2.5 text-[12px] font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Instagram</span>
              </a>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="font-editorial text-[30px] leading-tight font-medium text-[#17211B]">
              {justCreated
                ? lang === 'es'
                  ? '¡Tu árbol está listo!'
                  : 'Your tree is ready!'
                : lang === 'es'
                  ? 'Comparte tu árbol'
                  : 'Share your tree'}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#5B645D]">
              {lang === 'es'
                ? 'Compártelo en Instagram, WhatsApp o X para que tus amigos te dejen regalos bajo el árbol.'
                : 'Share this link on Instagram, WhatsApp, or X so friends can leave gifts under your tree.'}
            </p>

            {/* Dedicated 1-Tap Instagram Story Entry Button */}
            <button
              type="button"
              onClick={() => {
                void copyText(shareUrl, setCopiedLink);
                setShowInstagramStudio(true);
              }}
              className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-[#17211B]/12 bg-[#1A3124] px-4 py-3.5 text-left text-[#F6F6F2] transition-colors hover:bg-[#234130] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/14">
                  <Instagram className="h-4.5 w-4.5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold leading-tight">
                    {lang === 'es'
                      ? 'Compartir en Historia de Instagram'
                      : 'Share to Instagram Story'}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#D3DDD6]">
                    {lang === 'es'
                      ? 'Tarjeta lista con tu árbol + guía para el sticker'
                      : 'Ready-to-post tree card + link sticker guide'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                {lang === 'es' ? 'Fácil' : 'Easy'}
              </span>
            </button>

            {/* Shareable Link */}
            <div className="mt-4">
              <div className="mb-1.5 text-[12px] font-medium text-[#3A453E]">
                {lang === 'es' ? 'Enlace para compartir' : 'Shareable link'}
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-[#17211B]/15 bg-white p-1.5 pl-3.5">
                <span className="flex-1 truncate text-[13px] text-[#3B463F]">{shareUrl}</span>
                <button
                  type="button"
                  onClick={() => void copyText(shareUrl, setCopiedLink)}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1A3124] px-3.5 py-2 text-xs font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] whitespace-nowrap cursor-pointer"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>
                    {copiedLink
                      ? lang === 'es'
                        ? 'Copiado'
                        : 'Copied'
                      : lang === 'es'
                        ? 'Copiar'
                        : 'Copy'}
                  </span>
                </button>
              </div>
            </div>

            {/* Social Share Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <a
                href={social.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-3 py-2.5 text-xs font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={social.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-3 py-2.5 text-xs font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>X / Post</span>
              </a>
              <a
                href={social.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-3 py-2.5 text-xs font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Telegram</span>
              </a>
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EAE9E1] px-3 py-2.5 text-xs font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4] whitespace-nowrap cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{lang === 'es' ? 'Más' : 'More'}</span>
              </button>
            </div>

            {/* Secret Access Code Card */}
            {accessCode && (
              <div className="mt-4 rounded-2xl border border-[#17211B]/12 bg-[#EAE9E1] p-4">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-[#1A3124]">
                  <KeyRound className="h-4 w-4" strokeWidth={1.8} />
                  <span>
                    {lang === 'es' ? 'Tu código de acceso secreto' : 'Your private access code'}
                  </span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-[#4E5951]">
                  {lang === 'es'
                    ? 'Guárdalo bien. Con este código podrás personalizar tu árbol y abrir tus regalos desde cualquier celular o computadora.'
                    : 'Keep this safe. Use it anytime to customize your tree and unwrap your gifts from any device.'}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#17211B]/10 bg-white px-4 py-2.5">
                  <span
                    className="font-code text-lg font-semibold tracking-widest text-[#17211B]"
                    data-testid="owner-access-code"
                  >
                    {accessCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(accessCode, setCopiedCode)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#EAE9E1] px-3 py-1.5 text-xs font-semibold text-[#17211B] transition-colors hover:bg-[#DEDDD4] whitespace-nowrap cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copiedCode
                        ? lang === 'es'
                          ? 'Copiado'
                          : 'Copied'
                        : lang === 'es'
                          ? 'Copiar código'
                          : 'Copy code'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full rounded-full border border-[#17211B]/14 bg-white px-6 py-3 text-[14px] font-semibold text-[#17211B] transition-colors hover:bg-[#EAE9E1] cursor-pointer"
            >
              {lang === 'es' ? 'Ver mi árbol' : 'View my tree'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
