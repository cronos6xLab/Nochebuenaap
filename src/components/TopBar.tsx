import { HelpCircle, KeyRound, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../types/tree';

interface TopBarProps {
  lang: Language;
  isDarkEnv: boolean;
  soundOn: boolean;
  isViewingOwnTree: boolean;
  hasSavedTrees: boolean;
  onGoHome: () => void;
  onOpenAccessCode: () => void;
  onToggleLang: () => void;
  onToggleSound: () => void;
  onOpenHelp: () => void;
}

export function TopBar({
  lang,
  isDarkEnv,
  soundOn,
  isViewingOwnTree,
  hasSavedTrees,
  onGoHome,
  onOpenAccessCode,
  onToggleLang,
  onToggleSound,
  onOpenHelp,
}: TopBarProps) {
  const fg = isDarkEnv ? 'text-[#F5F5F0]' : 'text-[#17211B]';
  const hoverBg = isDarkEnv ? 'hover:bg-white/10' : 'hover:bg-[#17211B]/8';
  const pillStyle = isDarkEnv
    ? 'border-white/16 bg-white/12 text-[#F5F5F0] hover:bg-white/20'
    : 'border-[#17211B]/12 bg-[#F6F6F2]/92 text-[#17211B] hover:bg-[#FFFFFF]';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 px-4 py-3.5 sm:px-8 sm:py-5">
      <button
        type="button"
        onClick={onGoHome}
        className={`pointer-events-auto font-editorial text-[22px] sm:text-[28px] italic font-medium tracking-tight transition-opacity hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer ${fg}`}
        aria-label="Nochebuena"
      >
        Nochebuena
      </button>

      <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Always-accessible 1-tap button to enter your access code or jump back to your tree */}
        <button
          type="button"
          onClick={onOpenAccessCode}
          aria-label={
            isViewingOwnTree
              ? lang === 'es'
                ? 'Ver mi código o cambiar de árbol'
                : 'View my code or switch tree'
              : lang === 'es'
                ? 'Entrar a mi árbol con mi código'
                : 'Return to my tree with code'
          }
          className={`relative flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:h-10 sm:px-3.5 sm:text-[13px] ${pillStyle}`}
        >
          <KeyRound className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
          <span>
            {isViewingOwnTree
              ? lang === 'es'
                ? 'Mi código'
                : 'My code'
              : lang === 'es'
                ? 'Mi árbol'
                : 'My tree'}
          </span>
          {hasSavedTrees && !isViewingOwnTree && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#2E7D4F]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label={lang === 'es' ? 'Cómo funciona Nochebuena' : 'How Nochebuena works'}
          className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${fg} ${hoverBg}`}
        >
          <HelpCircle className="h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]" strokeWidth={1.65} />
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label={lang === 'es' ? 'Cambiar idioma a inglés' : 'Switch language to Spanish'}
          className={`flex h-9 min-w-9 sm:h-10 sm:min-w-10 items-center justify-center rounded-full px-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${fg} ${hoverBg}`}
        >
          {lang.toUpperCase()}
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={
            soundOn
              ? lang === 'es'
                ? 'Silenciar música navideña'
                : 'Mute holiday audio'
              : lang === 'es'
                ? 'Activar música navideña'
                : 'Enable holiday audio'
          }
          className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${fg} ${hoverBg}`}
        >
          {soundOn ? (
            <Volume2 className="h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]" strokeWidth={1.65} />
          ) : (
            <VolumeX className="h-[18px] w-[18px] sm:h-[19px] sm:w-[19px]" strokeWidth={1.65} />
          )}
        </button>
      </div>
    </header>
  );
}
