import { useState } from 'react';
import { Check, Copy, KeyRound, MessageCircle, Send, Share2, X } from 'lucide-react';
import type { Language } from '../types/tree';
import { buildSocialShareLinks, buildTreeShareUrl } from '../utils/treeLogic';

interface ShareTreeModalProps {
  treeId: string;
  ownerName: string;
  accessCode?: string;
  justCreated?: boolean;
  lang: Language;
  onClose: () => void;
}

export function ShareTreeModal({
  treeId,
  ownerName,
  accessCode,
  justCreated,
  lang,
  onClose,
}: ShareTreeModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const shareUrl = buildTreeShareUrl(
    typeof window !== 'undefined' ? window.location.origin : 'https://nochebuena.app',
    treeId
  );
  const social = buildSocialShareLinks(shareUrl, ownerName, lang);

  const copyText = async (value: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      window.setTimeout(() => setter(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setter(true);
      window.setTimeout(() => setter(false), 2200);
    }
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? 'Comparte tu árbol' : 'Share your tree'}
    >
      <div className="relative w-full max-w-[460px] rounded-[28px] border border-[#17211B]/12 bg-[#F6F6F2] p-7 text-[#17211B] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full text-[#4D5750] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
        >
          <X className="h-5 w-5" strokeWidth={1.7} />
        </button>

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

        {/* Shareable Link */}
        <div className="mt-5">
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
        <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
          <div className="mt-5 rounded-2xl border border-[#17211B]/12 bg-[#EAE9E1] p-4">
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
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 border border-[#17211B]/10">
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
          className="mt-5 w-full rounded-full bg-[#1A3124] px-6 py-3.5 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] cursor-pointer"
        >
          {lang === 'es' ? 'Ver mi árbol' : 'View my tree'}
        </button>
      </div>
    </div>
  );
}
