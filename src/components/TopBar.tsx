import { HelpCircle, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../types/tree';

interface TopBarProps {
  lang: Language;
  isDarkEnv: boolean;
  soundOn: boolean;
  onGoHome: () => void;
  onToggleLang: () => void;
  onToggleSound: () => void;
  onOpenHelp: () => void;
}

export function TopBar({
  lang,
  isDarkEnv,
  soundOn,
  onGoHome,
  onToggleLang,
  onToggleSound,
  onOpenHelp,
}: TopBarProps) {
  const fg = isDarkEnv ? 'text-[#F5F5F0]' : 'text-[#17211B]';
  const hoverBg = isDarkEnv ? 'hover:bg-white/10' : 'hover:bg-[#17211B]/8';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
      <button
        type="button"
        onClick={onGoHome}
        className={`pointer-events-auto font-editorial text-2xl sm:text-[28px] italic font-medium tracking-tight transition-opacity hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer ${fg}`}
        aria-label="Nochebuena"
      >
        Nochebuena
      </button>

      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenHelp}
          aria-label={lang === 'es' ? 'Cómo funciona Nochebuena' : 'How Nochebuena works'}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${fg} ${hoverBg}`}
        >
          <HelpCircle className="h-[19px] w-[19px]" strokeWidth={1.65} />
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label={lang === 'es' ? 'Cambiar idioma a inglés' : 'Switch language to Spanish'}
          className={`flex h-10 min-w-10 items-center justify-center rounded-full px-2.5 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${fg} ${hoverBg}`}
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
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${fg} ${hoverBg}`}
        >
          {soundOn ? (
            <Volume2 className="h-[19px] w-[19px]" strokeWidth={1.65} />
          ) : (
            <VolumeX className="h-[19px] w-[19px]" strokeWidth={1.65} />
          )}
        </button>
      </div>
    </header>
  );
}
