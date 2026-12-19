import { useMemo, useState } from 'react';
import { ChevronDown, Gift, Lock, Search, Sparkles, X } from 'lucide-react';
import {
  BOX_COLORS,
  getSwatchHex,
  RIBBON_COLORS,
  type GiftRecord,
  type Language,
} from '../types/tree';
import {
  describeGiftBox,
  formatGiftCapBadge,
  formatGiftNumber,
  getGiftDisplayLabel,
  type UnlockStatus,
} from '../utils/treeLogic';

interface AllGiftsModalProps {
  ownerName: string;
  gifts: GiftRecord[];
  totalGifts: number;
  visibleIn3D: number;
  isOwner: boolean;
  sentGiftIdHere: string | null;
  unlockStatus: UnlockStatus;
  hasMore: boolean;
  loadingMore: boolean;
  lang: Language;
  onSelectGift: (gift: GiftRecord) => void;
  onLoadMore: () => void;
  onClose: () => void;
}

export function AllGiftsModal({
  ownerName,
  gifts,
  totalGifts,
  visibleIn3D,
  isOwner,
  sentGiftIdHere,
  unlockStatus,
  hasMore,
  loadingMore,
  lang,
  onSelectGift,
  onLoadMore,
  onClose,
}: AllGiftsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGifts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !isOwner) return gifts;
    return gifts.filter(
      (g) =>
        g.senderName.toLowerCase().includes(q) ||
        (unlockStatus.isUnlocked && g.message.toLowerCase().includes(q))
    );
  }, [gifts, searchQuery, isOwner, unlockStatus.isUnlocked]);

  const remainingToLoad = Math.max(0, totalGifts - gifts.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? 'Todos los regalos del árbol' : 'All tree gifts'}
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-[520px] flex-col rounded-t-[28px] border border-[#17211B]/10 bg-[#F6F6F2] text-[#17211B] shadow-2xl sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#17211B]/10 px-5 pt-5 pb-4">
          <div className="min-w-0">
            <h2 className="font-editorial text-[26px] leading-tight font-medium">
              {lang === 'es'
                ? `Regalos para ${ownerName}`
                : `Gifts for ${ownerName}`}
            </h2>
            <p className="mt-1 text-[13px] text-[#556159]">
              <span className="font-semibold text-[#17211B] tabular-nums">
                {formatGiftNumber(totalGifts)}
              </span>{' '}
              {lang === 'es' ? 'regalos recibidos' : 'gifts received'}
              {totalGifts > visibleIn3D && (
                <span> · {formatGiftCapBadge(visibleIn3D, totalGifts, lang)}</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'es' ? 'Cerrar lista de regalos' : 'Close gift list'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#4D5750] hover:bg-[#17211B]/8 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Owner Search Box (only shown to tree owner so visitor privacy stays intact) */}
        {isOwner && gifts.length > 12 && (
          <div className="border-b border-[#17211B]/8 px-5 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B766E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'es'
                    ? 'Buscar por nombre entre los cargados...'
                    : 'Search loaded gifts by name...'
                }
                className="w-full rounded-xl border border-[#17211B]/14 bg-white py-2.5 pr-3 pl-10 text-[16px] text-[#17211B] placeholder:text-[#828D85] focus:border-[#1A3124] focus:outline-none sm:text-[14px]"
              />
            </div>
          </div>
        )}

        {/* Paginated Scrollable Gift List */}
        <div className="flex-1 overflow-y-auto px-5 py-3.5">
          {filteredGifts.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5E6A62]">
              <Gift className="mx-auto mb-2 h-7 w-7 opacity-40" />
              {lang === 'es'
                ? 'No hay coincidencias en los regalos cargados.'
                : 'No matches in the loaded gifts.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredGifts.map((gift, index) => {
                const boxHex = getSwatchHex(BOX_COLORS, gift.boxColor, '#A42E22');
                const ribbonHex = getSwatchHex(RIBBON_COLORS, gift.ribbonColor, '#B99752');
                const label = getGiftDisplayLabel(gift.senderName, index, {
                  isOwner,
                  isOwnSentGift: sentGiftIdHere === gift.id,
                  lang,
                });
                const boxDesc = describeGiftBox(
                  gift.shape,
                  gift.finish,
                  gift.boxColor,
                  gift.ribbonColor,
                  lang,
                  gift.bowStyle
                );

                return (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => onSelectGift(gift)}
                    className="flex items-center gap-3 rounded-2xl border border-[#17211B]/10 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#1A3124]/30 hover:bg-[#FAF9F5] cursor-pointer"
                  >
                    <span
                      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/15 shadow-xs"
                      style={{ backgroundColor: boxHex }}
                      aria-hidden="true"
                    >
                      <span
                        className="h-full w-[4px]"
                        style={{ backgroundColor: ribbonHex }}
                      />
                      <span
                        className="absolute h-[4px] w-full"
                        style={{ backgroundColor: ribbonHex }}
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-[#17211B]">
                        {label}
                      </p>
                      <p className="truncate text-[11.5px] text-[#5F6A62]">{boxDesc}</p>
                    </div>

                    {unlockStatus.isUnlocked && isOwner ? (
                      <Sparkles className="h-4 w-4 shrink-0 text-[#C48B28]" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#7A857D]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Load More Pagination Footer */}
          {hasMore && (
            <div className="mt-4 pb-2 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={onLoadMore}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1A3124] px-5 py-2.5 text-[13px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] disabled:opacity-55 cursor-pointer"
              >
                <ChevronDown className="h-4 w-4" />
                <span>
                  {loadingMore
                    ? lang === 'es'
                      ? 'Cargando más regalos...'
                      : 'Loading more gifts...'
                    : lang === 'es'
                      ? `Cargar más regalos (${formatGiftNumber(remainingToLoad)} restantes)`
                      : `Load more gifts (${formatGiftNumber(remainingToLoad)} remaining)`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer note explaining 3D animation cap */}
        <div className="border-t border-[#17211B]/8 px-5 py-3 text-center text-[11.5px] text-[#5F6A62]">
          {lang === 'es'
            ? `Mostrando ${formatGiftNumber(gifts.length)} cargados de ${formatGiftNumber(totalGifts)} totales. Todos tus regalos se guardan de forma segura.`
            : `Showing ${formatGiftNumber(gifts.length)} loaded of ${formatGiftNumber(totalGifts)} total. Every gift is safely stored.`}
        </div>
      </div>
    </div>
  );
}
