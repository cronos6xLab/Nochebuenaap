import { useState } from 'react';
import { X } from 'lucide-react';
import {
  BOX_COLORS,
  getSwatchLabel,
  GIFT_BOW_STYLES,
  GIFT_FINISHES,
  GIFT_SHAPES,
  RIBBON_COLORS,
  type GiftDraft,
  type GiftShapeId,
  type Language,
} from '../types/tree';
import { describeGiftBox, validateGiftDraft } from '../utils/treeLogic';

interface GiftComposerSheetProps {
  ownerName: string;
  lang: Language;
  draft: GiftDraft;
  submitting: boolean;
  errorMessage?: string | null;
  onChangeDraft: (patch: Partial<GiftDraft>) => void;
  onSubmit: () => void;
  onClose: () => void;
}

function BoxShapeGlyph({ id }: { id: GiftShapeId }) {
  if (id === 'cube') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
        <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
      </svg>
    );
  }
  if (id === 'tall') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 2l5 2.6v14.8L12 22l-5-2.6V4.6L12 2z" />
        <path d="M12 7.2l5-2.6M12 7.2V22M12 7.2L7 4.6" />
      </svg>
    );
  }
  if (id === 'flat') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 7l9 4.2v3.6L12 19l-9-4.2v-3.6L12 7z" />
        <path d="M12 15.4l9-4.2M12 15.4V19M12 15.4L3 11.2" />
      </svg>
    );
  }
  if (id === 'hexagonal') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 3l7.5 4.3v9.4L12 21l-7.5-4.3V7.3L12 3z" />
        <path d="M4.5 11.2h15" />
      </svg>
    );
  }
  if (id === 'bag') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M6 8h12l1 12H5L6 8z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        <path d="M6.5 11.5h11" />
      </svg>
    );
  }
  // Hatbox cylinder
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <ellipse cx="12" cy="7.5" rx="7" ry="3" />
      <path d="M5 7.5v8.5c0 1.66 3.13 3 7 3s7-1.34 7-3V7.5" />
    </svg>
  );
}

export function GiftComposerSheet({
  ownerName,
  lang,
  draft,
  submitting,
  errorMessage,
  onChangeDraft,
  onSubmit,
  onClose,
}: GiftComposerSheetProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedBoxColorLabel = getSwatchLabel(BOX_COLORS, draft.boxColor, lang);
  const selectedRibbonLabel = getSwatchLabel(RIBBON_COLORS, draft.ribbonColor, lang);
  const boxSummary = describeGiftBox(
    draft.shape,
    draft.finish,
    draft.boxColor,
    draft.ribbonColor,
    lang,
    draft.bowStyle
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      setStep(2);
      return;
    }
    const validation = validateGiftDraft(draft, lang);
    if (!validation.valid) {
      setLocalError(validation.error ?? null);
      return;
    }
    setLocalError(null);
    onSubmit();
  };

  const displayedError = localError || errorMessage;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-0 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? `Un regalo para ${ownerName}` : `A gift for ${ownerName}`}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[56vh] sm:max-h-[53vh] w-full max-w-[540px] flex-col rounded-t-[26px] border border-[#17211B]/10 bg-[#F6F6F2] text-[#17211B] shadow-[0_-12px_40px_rgba(16,24,18,0.14)]"
      >
        {/* Header */}
        <div className="shrink-0 px-4 pt-2.5 pb-2 sm:px-6 sm:pt-3">
          <div className="mx-auto mb-2.5 h-1 w-11 rounded-full bg-[#17211B]/18" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-editorial text-[25px] leading-tight font-medium tracking-tight text-[#17211B] truncate sm:text-[27px]">
                {step === 1
                  ? lang === 'es'
                    ? `Un regalo para ${ownerName}`
                    : `A gift for ${ownerName}`
                  : lang === 'es'
                    ? 'Tu mensaje'
                    : 'Your message'}
              </h2>
              <p className="mt-0.5 text-[12px] text-[#5B645D]">
                {step === 1
                  ? lang === 'es'
                    ? 'Elige el estilo y acabado de tu regalo'
                    : 'Choose the shape and finish'
                  : boxSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#3D4740] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.7} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="custom-scroll flex-1 space-y-5 overflow-y-auto px-4 py-2 sm:px-6">
          {step === 1 ? (
            <>
              {/* Box Shape */}
              <div>
                <div className="mb-2 text-[13px] font-medium text-[#2A352E]">
                  {lang === 'es' ? 'Forma' : 'Shape'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {GIFT_SHAPES.map((s) => {
                    const active = draft.shape === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onChangeDraft({ shape: s.id })}
                        className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <BoxShapeGlyph id={s.id} />
                        <span className="text-[11px] font-medium whitespace-nowrap">{s[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Box Finish / Material & Wrapping Papers */}
              <div>
                <div className="mb-2 text-[13px] font-medium text-[#2A352E]">
                  {lang === 'es' ? 'Papel y acabado' : 'Paper & Finish'}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {GIFT_FINISHES.map((f) => {
                    const active = draft.finish === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onChangeDraft({ finish: f.id })}
                        className={`rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <div className="text-[12.5px] font-semibold leading-tight">{f[lang]}</div>
                        <div
                          className={`text-[11px] italic ${
                            active ? 'text-[#C8D0CA]' : 'text-[#626C64]'
                          }`}
                        >
                          {lang === 'es' ? f.esSub : f.enSub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Box Color */}
              <div>
                <div className="mb-2.5 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Color' : 'Color'}
                  </span>
                  <span className="text-[#6B746D]">{selectedBoxColorLabel}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {BOX_COLORS.map((swatch) => {
                    const active = draft.boxColor === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => onChangeDraft({ boxColor: swatch.id })}
                        aria-label={`${lang === 'es' ? 'Color' : 'Box color'} ${swatch[lang]}`}
                        title={swatch[lang]}
                        className={`h-9 w-9 rounded-full transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#141D18] ring-offset-2 ring-offset-[#F6F6F2] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: swatch.hex,
                          border:
                            swatch.id === 'cream' || swatch.id === 'gold'
                              ? '1px solid rgba(23,33,27,0.2)'
                              : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Ribbon / Bag Handles Color */}
              <div className="pb-1">
                <div className="mb-2.5 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {draft.shape === 'bag'
                      ? lang === 'es'
                        ? 'Asas y detalle'
                        : 'Handles & trim'
                      : lang === 'es'
                        ? 'Lazo'
                        : 'Ribbon'}
                  </span>
                  <span className="text-[#6B746D]">{selectedRibbonLabel}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {RIBBON_COLORS.map((swatch) => {
                    const active = draft.ribbonColor === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => onChangeDraft({ ribbonColor: swatch.id })}
                        aria-label={`${lang === 'es' ? 'Lazo' : 'Ribbon'} ${swatch[lang]}`}
                        title={swatch[lang]}
                        className={`h-9 w-9 rounded-full transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#141D18] ring-offset-2 ring-offset-[#F6F6F2] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: swatch.hex,
                          border:
                            swatch.id === 'cream' || swatch.id === 'silver'
                              ? '1px solid rgba(23,33,27,0.2)'
                              : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
              {/* Bow Style (Estilo de moño) */}
              <div className="pb-1">
                <div className="mb-2 text-[13px] font-medium text-[#2A352E]">
                  {lang === 'es' ? 'Estilo de moño' : 'Bow style'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {GIFT_BOW_STYLES.map((b) => {
                    const active = (draft.bowStyle ?? 'classic') === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onChangeDraft({ bowStyle: b.id })}
                        className={`rounded-2xl px-2.5 py-2.5 text-center text-[12.5px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        {b[lang]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Step 2: Sender Name + Amigo Secreto Checkbox & Message */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="gift-sender-name"
                    className="block text-[13px] font-semibold text-[#2A352E]"
                  >
                    {lang === 'es' ? 'Tu nombre' : 'Your name'}
                  </label>
                  <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5D665F] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.isSecretSanta)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChangeDraft({
                          isSecretSanta: checked,
                          senderName: checked ? '' : draft.senderName,
                        });
                        if (localError) setLocalError(null);
                      }}
                      className="h-4 w-4 rounded border-[#17211B]/35 accent-[#1A3124] cursor-pointer"
                    />
                    <span>{lang === 'es' ? 'Amigo secreto' : 'Secret Santa'}</span>
                  </label>
                </div>
                <input
                  id="gift-sender-name"
                  type="text"
                  maxLength={60}
                  disabled={Boolean(draft.isSecretSanta)}
                  value={
                    draft.isSecretSanta
                      ? lang === 'es'
                        ? 'Amigo secreto'
                        : 'Secret Santa'
                      : draft.senderName
                  }
                  onChange={(e) => {
                    onChangeDraft({ senderName: e.target.value });
                    if (localError) setLocalError(null);
                  }}
                  placeholder={
                    lang === 'es' ? 'Así sabrá de quién es' : 'So they know who it is from'
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#17211B]/22 bg-[#F6F6F2] px-4 py-3 text-base text-[#17211B] placeholder:text-[#8A928B] focus:border-[#1A3124] focus:outline-none disabled:bg-[#EAE9E1] disabled:text-[#5B645D]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[13px]">
                  <label htmlFor="gift-message-body" className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Tu mensaje' : 'Your message'}
                  </label>
                  <span className="tabular-nums text-[12px] text-[#6B746D]">
                    {draft.message.length}/400
                  </span>
                </div>
                <textarea
                  id="gift-message-body"
                  rows={4}
                  maxLength={400}
                  value={draft.message}
                  onChange={(e) => {
                    onChangeDraft({ message: e.target.value });
                    if (localError) setLocalError(null);
                  }}
                  placeholder={
                    lang === 'es'
                      ? `Lo que quieras decirle a ${ownerName}`
                      : `Write something heartfelt for ${ownerName}`
                  }
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#17211B]/22 bg-[#F6F6F2] px-4 py-3 text-base leading-relaxed text-[#17211B] placeholder:text-[#8A928B] focus:border-[#1A3124] focus:outline-none"
                />
                <p className="mt-1.5 text-[12px] text-[#667068]">
                  {lang === 'es'
                    ? `Solo ${ownerName} lo leerá, el 25 de diciembre.`
                    : `Only ${ownerName} will read it on December 25.`}
                </p>
              </div>
            </>
          )}

          {displayedError && (
            <p className="rounded-xl bg-[#A42E22]/10 px-3.5 py-2.5 text-xs font-medium text-[#8B2318]">
              {displayedError}
            </p>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="shrink-0 border-t border-[#17211B]/8 bg-[#F6F6F2] px-4 py-3 sm:px-6">
          {step === 1 ? (
            <button
              type="submit"
              className="w-full rounded-full bg-[#1A3124] px-6 py-3.5 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] cursor-pointer"
            >
              {lang === 'es' ? 'Siguiente: tu mensaje' : 'Next: your message'}
            </button>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  setStep(1);
                }}
                className="text-[14px] font-medium text-[#2A352E] underline underline-offset-4 transition-opacity hover:opacity-70 whitespace-nowrap cursor-pointer"
              >
                {lang === 'es' ? 'Cambiar la caja' : 'Change box'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-full bg-[#1A3124] px-6 py-3.5 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {submitting
                  ? lang === 'es'
                    ? 'Colocando regalo...'
                    : 'Placing gift...'
                  : lang === 'es'
                    ? 'Dejar bajo el árbol'
                    : 'Place under the tree'}
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
