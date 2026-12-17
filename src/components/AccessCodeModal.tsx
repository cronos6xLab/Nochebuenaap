import { useState } from 'react';
import { ArrowRight, KeyRound, X } from 'lucide-react';
import type { Language } from '../types/tree';
import type { StoredOwnedTree } from '../services/treeRepository';
import { isValidAccessCodeFormat, normalizeAccessCode } from '../utils/treeLogic';

interface AccessCodeModalProps {
  lang: Language;
  savedTrees: StoredOwnedTree[];
  loading: boolean;
  errorMessage?: string | null;
  onSubmitCode: (code: string) => void;
  onSelectSavedTree: (entry: StoredOwnedTree) => void;
  onClose: () => void;
}

export function AccessCodeModal({
  lang,
  savedTrees,
  loading,
  errorMessage,
  onSubmitCode,
  onSelectSavedTree,
  onClose,
}: AccessCodeModalProps) {
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeAccessCode(code);
    if (!isValidAccessCodeFormat(normalized)) {
      setLocalError(
        lang === 'es'
          ? 'Ingresa un código válido (por ejemplo NOCHE-7429AB).'
          : 'Enter a valid access code (e.g. NOCHE-7429AB).'
      );
      return;
    }
    setLocalError(null);
    onSubmitCode(normalized);
  };

  const displayedError = localError || errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? 'Entra con tu código' : 'Enter with your access code'}
    >
      <div className="relative w-full max-w-[430px] rounded-[28px] border border-[#17211B]/12 bg-[#F6F6F2] p-7 text-[#17211B] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full text-[#4D5750] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
        >
          <X className="h-5 w-5" strokeWidth={1.7} />
        </button>

        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAE9E1] text-[#1A3124]">
          <KeyRound className="h-5 w-5" strokeWidth={1.7} />
        </div>

        <h2 className="font-editorial text-[29px] leading-tight font-medium text-[#17211B]">
          {lang === 'es' ? 'Entra con tu código' : 'Enter with your code'}
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[#5B645D]">
          {lang === 'es'
            ? 'Escribe el código que guardaste al crear tu árbol para administrarlo y abrir tus regalos el 25 de diciembre.'
            : 'Enter the code you saved when creating your tree to customize it and unwrap gifts on December 25.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <label htmlFor="access-code-input" className="sr-only">
              {lang === 'es' ? 'Código de acceso' : 'Access code'}
            </label>
            <input
              id="access-code-input"
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (localError) setLocalError(null);
              }}
              placeholder="NOCHE-XXXXXX"
              autoFocus
              className="font-code w-full rounded-xl border border-[#17211B]/20 bg-white px-4 py-3.5 text-center text-base font-semibold tracking-widest text-[#17211B] uppercase placeholder:text-[#9AA29B] focus:border-[#1A3124] focus:outline-none"
            />
          </div>

          {displayedError && (
            <p className="rounded-xl bg-[#A42E22]/10 px-3.5 py-2.5 text-xs font-medium text-[#8B2318]">
              {displayedError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A3124] px-6 py-3.5 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] disabled:opacity-60 cursor-pointer"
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

        {savedTrees.length > 0 && (
          <div className="mt-5 border-t border-[#17211B]/10 pt-4">
            <p className="mb-2 text-[12px] font-medium text-[#5B645D]">
              {lang === 'es' ? 'Tus árboles guardados aquí' : 'Your trees saved on this device'}
            </p>
            <div className="space-y-1.5">
              {savedTrees.slice(0, 3).map((entry) => (
                <button
                  key={entry.treeId}
                  type="button"
                  onClick={() => onSelectSavedTree(entry)}
                  className="flex w-full items-center justify-between rounded-xl bg-[#EAE9E1] px-3.5 py-2.5 text-left transition-colors hover:bg-[#E1E0D6] cursor-pointer"
                >
                  <span className="truncate text-[13px] font-semibold text-[#17211B]">
                    {entry.ownerName}
                  </span>
                  <span className="font-code ml-3 text-[11px] text-[#5B645D]">
                    {entry.accessCode}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
