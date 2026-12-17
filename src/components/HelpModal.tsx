import { Coffee, ExternalLink, X } from 'lucide-react';
import { DONATION_URL, type Language } from '../types/tree';

interface HelpModalProps {
  lang: Language;
  onClose: () => void;
}

export function HelpModal({ lang, onClose }: HelpModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'es' ? 'Cómo funciona Nochebuena' : 'How Nochebuena works'}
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

        <h2 className="font-editorial text-[30px] leading-tight font-medium text-[#17211B]">
          {lang === 'es' ? '¿Cómo funciona Nochebuena?' : 'How Nochebuena works'}
        </h2>

        <ol className="mt-4 space-y-3.5 text-[14px] leading-relaxed text-[#39453D]">
          <li>
            <span className="font-semibold text-[#17211B]">
              01. {lang === 'es' ? 'Crea tu árbol sin cuenta.' : 'Create your tree with no sign-up.'}
            </span>{' '}
            {lang === 'es'
              ? 'Elige estilo cerámica o Minecraft, colores, luces, fondo de día o noche, nieve y base. Recibirás un código privado para volver siempre que quieras.'
              : 'Pick ceramic or Minecraft style, glaze colors, lights, day/night skies, snow, and base. Save your private code to return anytime.'}
          </li>
          <li>
            <span className="font-semibold text-[#17211B]">
              02. {lang === 'es' ? 'Comparte tu enlace.' : 'Share your link.'}
            </span>{' '}
            {lang === 'es'
              ? 'Tus amigos envuelven una caja 3D personalizada y escriben un mensaje secreto que aparece bajo tu árbol.'
              : 'Friends wrap a custom 3D gift box with a secret message that appears right under your tree.'}
          </li>
          <li>
            <span className="font-semibold text-[#17211B]">
              03. {lang === 'es' ? 'Ábrelos el 25 de diciembre.' : 'Unwrap on December 25.'}
            </span>{' '}
            {lang === 'es'
              ? 'Todos los mensajes permanecen sellados hasta Navidad. Cuando llegue el día, toca cada regalo para leerlos.'
              : 'Every message stays sealed until Christmas Day. When December 25 arrives, tap each gift to read.'}
          </li>
        </ol>

        <div className="mt-5 border-t border-[#17211B]/10 pt-4">
          <a
            href={DONATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-full bg-[#EAE9E1] px-5 py-3 text-[13px] font-semibold text-[#17211B] transition-colors hover:bg-[#DFDED4]"
          >
            <Coffee className="h-4 w-4 text-[#A46D1B]" />
            <span>
              {lang === 'es'
                ? 'Proyecto gratuito · Apóyame en Buy Me a Coffee'
                : 'Free indie project · Support on Buy Me a Coffee'}
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </a>
        </div>
      </div>
    </div>
  );
}
