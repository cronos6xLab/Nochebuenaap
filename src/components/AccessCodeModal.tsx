import { useState } from 'react';
import { ArrowRight, Check, ClipboardPaste, Copy, KeyRound, TreePine, X } from 'lucide-react';
import type { Language } from '../types/tree';
import type { StoredOwnedTree } from '../services/treeRepository';
import { isValidAccessCodeFormat, normalizeAccessCode } from '../utils/treeLogic';

interface AccessCodeModalProps {
  lang: Language;
  savedTrees: StoredOwnedTree[];
  currentTreeId?: string | null;
  currentAccessCode?: string;
  loading: boolean;
  errorMessage?: string | null;
  onSubmitCode: (code: string) => void;
  onSelectSavedTree: (entry: StoredOwnedTree) => void;
  onClose: () => void;
}

export function AccessCodeModal({
  lang,
  savedTrees,
  currentTreeId,
  currentAccessCode,
  loading,
  errorMessage,
  onSubmitCode,
  onSelectSavedTree,
  onClose,
}: AccessCodeModalProps) {
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedCurrent, setCopiedCurrent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeAccessCode(code);
    if (!isValidAccessCodeFormat(normalized)) {
      setLocalError(
        lang === 'es'
          ? 'Ingresa un código válido (ej. NOCHE-7429AB o solo los 6 caracteres).'
          : 'Enter a valid code (e.g. NOCHE-7429AB or just the 6 characters).'
      );
      return;
    }
    setLocalError(null);
    onSubmitCode(normalized);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setCode(normalizeAccessCode(text));
        setLocalError(null);
      }
    } catch {
      // Clipboard read unavailable in this browser context
    }
  };

  const handleCopyCurrent = async () => {
    if (!currentAccessCode) return;
    try {
      await navigator.clipboard.writeText(currentAccessCode);
      setCopiedCurrent(true);
      setTimeout(() => setCopiedCurrent(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const displayedError = localError || errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/52 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? 'Regresa a tu árbol' : 'Return to your tree'}
    >
      <div className="relative w-full max-w-[400px] rounded-[26px] border border-[#17211B]/12 bg-[#F6F6F2] p-5 sm:p-6 text-[#17211B] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full text-[#4D5750] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
        >
          <X className="h-4.5 w-4.5" strokeWidth={1.8} />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAE9E1] text-[#1A3124]">
            <KeyRound className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="font-editorial text-[26px] leading-tight font-medium text-[#17211B]">
              {lang === 'es' ? 'Regresa a tu árbol' : 'Return to your tree'}
            </h2>
            <p className="text-[12px] text-[#5B645D]">
              {lang === 'es'
                ? 'Entra para ver tus regalos y abrirlos el 25 de diciembre.'
                : 'Sign back in to view and open your gifts on Dec 25.'}
            </p>
          </div>
        </div>

        {/* If currently viewing your own tree, show quick copy box for your active access code */}
        {currentAccessCode && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#1A3124]/14 bg-[#E6ECE7] px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-medium text-[#3A5344]">
                {lang === 'es' ? 'Código de este árbol' : 'Code for this tree'}
              </p>
              <p className="font-code text-[15px] font-semibold tracking-wider text-[#17211B]">
                {currentAccessCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCurrent()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A3124] px-3 py-1.5 text-[12px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] cursor-pointer"
            >
              {copiedCurrent ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{lang === 'es' ? 'Copiado' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{lang === 'es' ? 'Copiar' : 'Copy'}</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Saved trees on this device — 1-tap return right at the top! */}
        {savedTrees.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[12px] font-medium text-[#4D5750]">
              {lang === 'es' ? 'Acceso rápido en este dispositivo' : 'Quick access on this device'}
            </p>
            <div className="space-y-1.5">
              {savedTrees.slice(0, 3).map((entry) => {
                const isCurrent = entry.treeId === currentTreeId;
                return (
                  <button
                    key={entry.treeId}
                    type="button"
                    disabled={loading}
                    onClick={() => onSelectSavedTree(entry)}
                    className="flex w-full items-center justify-between rounded-xl bg-[#EAE9E1] px-3.5 py-2.5 text-left transition-colors hover:bg-[#DFDED4] disabled:opacity-60 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <TreePine className="h-4 w-4 shrink-0 text-[#1A3124]" />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#17211B]">
                          {entry.ownerName}
                        </div>
                        <div className="font-code text-[11px] text-[#5B645D]">
                          {entry.accessCode}
                        </div>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 rounded-full bg-[#1A3124] px-3 py-1 text-[11px] font-semibold text-[#F6F6F2]">
                      {isCurrent
                        ? lang === 'es'
                          ? 'Abierto'
                          : 'Open'
                        : lang === 'es'
                          ? 'Entrar'
                          : 'Open'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Manual code entry form */}
        <form
          onSubmit={handleSubmit}
          className={`space-y-3 ${savedTrees.length > 0 ? 'mt-4 border-t border-[#17211B]/10 pt-4' : 'mt-4'}`}
        >
          <div>
            <label
              htmlFor="access-code-input"
              className="mb-1.5 block text-[12px] font-medium text-[#4D5750]"
            >
              {savedTrees.length > 0
                ? lang === 'es'
                  ? 'O escribe otro código de acceso'
                  : 'Or enter another access code'
                : lang === 'es'
                  ? 'Escribe tu código (completo o los 6 caracteres)'
                  : 'Enter your code (full or 6 characters)'}
            </label>
            <div className="relative flex items-center">
              <input
                id="access-code-input"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (localError) setLocalError(null);
                }}
                placeholder="NOCHE-XXXXXX"
                className="font-code w-full rounded-xl border border-[#17211B]/20 bg-white py-3 pr-20 pl-3.5 text-base font-semibold tracking-widest text-[#17211B] uppercase placeholder:text-[#9AA29B] focus:border-[#1A3124] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handlePaste()}
                className="absolute right-2 inline-flex items-center gap-1 rounded-lg bg-[#EAE9E1] px-2.5 py-1.5 text-[11px] font-semibold text-[#2B3730] transition-colors hover:bg-[#DFDED4] cursor-pointer"
                title={lang === 'es' ? 'Pegar código' : 'Paste code'}
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                <span>{lang === 'es' ? 'Pegar' : 'Paste'}</span>
              </button>
            </div>
          </div>

          {displayedError && (
            <p className="rounded-xl bg-[#A42E22]/10 px-3.5 py-2 text-xs font-medium text-[#8B2318]">
              {displayedError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A3124] px-6 py-3 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] disabled:opacity-60 cursor-pointer"
          >
            <span>
              {loading
                ? lang === 'es'
                  ? 'Buscando árbol...'
                  : 'Finding tree...'
                : lang === 'es'
                  ? 'Abrir mi árbol'
                  : 'Open my tree'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
