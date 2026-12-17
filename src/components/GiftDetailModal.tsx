import { Gift, Lock, Sparkles, X } from 'lucide-react';
import {
  BOX_COLORS,
  getSwatchHex,
  RIBBON_COLORS,
  type GiftRecord,
  type Language,
} from '../types/tree';
import { describeGiftBox, formatCreatedDate, type UnlockStatus } from '../utils/treeLogic';

interface GiftDetailModalProps {
  gift: GiftRecord;
  ownerName: string;
  isOwner: boolean;
  unlockStatus: UnlockStatus;
  lang: Language;
  onClose: () => void;
}

export function GiftDetailModal({
  gift,
  ownerName,
  isOwner,
  unlockStatus,
  lang,
  onClose,
}: GiftDetailModalProps) {
  const canRead = unlockStatus.isUnlocked && isOwner;
  const boxHex = getSwatchHex(BOX_COLORS, gift.boxColor, '#A42E22');
  const ribbonHex = getSwatchHex(RIBBON_COLORS, gift.ribbonColor, '#B99752');
  const summary = describeGiftBox(
    gift.shape,
    gift.finish,
    gift.boxColor,
    gift.ribbonColor,
    lang
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? `Regalo de ${gift.senderName}` : `Gift from ${gift.senderName}`}
    >
      <div className="relative w-full max-w-[440px] rounded-[28px] border border-[#17211B]/12 bg-[#F6F6F2] p-7 text-[#17211B] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full text-[#4D5750] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
        >
          <X className="h-5 w-5" strokeWidth={1.7} />
        </button>

        {/* Mini Box Emblem */}
        <div
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-black/10"
          style={{ backgroundColor: boxHex, color: ribbonHex }}
        >
          {canRead ? (
            <Sparkles className="h-6 w-6" strokeWidth={1.8} />
          ) : (
            <Gift className="h-6 w-6" strokeWidth={1.8} />
          )}
        </div>

        <p className="text-[12px] font-medium text-[#647067]">{summary}</p>
        <h2 className="mt-1 font-editorial text-[30px] leading-tight font-medium text-[#17211B]">
          {lang === 'es' ? `De ${gift.senderName}` : `From ${gift.senderName}`}
        </h2>
        <p className="mt-0.5 text-[12px] text-[#6F7A72]">
          {formatCreatedDate(gift.createdAtMs, lang)}
        </p>

        {canRead ? (
          <div className="mt-5 rounded-2xl border border-[#17211B]/10 bg-white p-5">
            <p className="whitespace-pre-wrap font-editorial text-[22px] leading-relaxed text-[#17211B]">
              “{gift.message}”
            </p>
          </div>
        ) : (
          <div className="mt-5 rounded-2xl bg-[#EAE9E1] p-5 text-center">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#1A3124]/10 text-[#1A3124]">
              <Lock className="h-5 w-5" strokeWidth={1.7} />
            </div>
            <p className="text-[14px] font-semibold text-[#17211B]">
              {!unlockStatus.isUnlocked
                ? lang === 'es'
                  ? 'Sellado hasta el 25 de diciembre'
                  : 'Sealed until December 25'
                : lang === 'es'
                  ? `Solo ${ownerName} puede abrir este regalo`
                  : `Only ${ownerName} can open this gift`}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#566159]">
              {!unlockStatus.isUnlocked
                ? lang === 'es'
                  ? `Faltan ${unlockStatus.daysRemaining} ${unlockStatus.daysRemaining === 1 ? 'día' : 'días'} para abrir los mensajes bajo el árbol.`
                  : `${unlockStatus.daysRemaining} ${unlockStatus.daysRemaining === 1 ? 'day' : 'days'} left until Christmas unwrapping.`
                : lang === 'es'
                  ? 'Si este es tu árbol, entra con tu código de acceso para leer todos los mensajes.'
                  : 'If this is your tree, enter your access code to read your messages.'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-full bg-[#1A3124] px-6 py-3 text-[14px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] cursor-pointer"
        >
          {lang === 'es' ? 'Cerrar' : 'Close'}
        </button>
      </div>
    </div>
  );
}
