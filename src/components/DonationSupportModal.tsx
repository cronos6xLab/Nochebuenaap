import { Coffee, ExternalLink, Gift, Sparkles, X } from 'lucide-react';
import { DONATION_URL, type Language } from '../types/tree';

interface DonationSupportModalProps {
  lang: Language;
  recipientName?: string;
  afterGiftPlaced: boolean;
  onCreateOwnTree?: () => void;
  onClose: () => void;
}

export function DonationSupportModal({
  lang,
  recipientName,
  afterGiftPlaced,
  onCreateOwnTree,
  onClose,
}: DonationSupportModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        afterGiftPlaced
          ? lang === 'es'
            ? 'Tu regalo fue colocado'
            : 'Your gift was placed'
          : lang === 'es'
            ? 'Apoya Nochebuena'
            : 'Support Nochebuena'
      }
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

        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1A3124] text-[#F4DDA0]">
          {afterGiftPlaced ? (
            <Gift className="h-6 w-6" strokeWidth={1.7} />
          ) : (
            <Coffee className="h-6 w-6" strokeWidth={1.7} />
          )}
        </div>

        <h2 className="font-editorial text-[30px] leading-[1.12] font-medium tracking-tight text-[#17211B]">
          {afterGiftPlaced
            ? lang === 'es'
              ? '¡Tu regalo ya brilla bajo el árbol!'
              : 'Your gift is glowing under the tree!'
            : lang === 'es'
              ? 'Apoya mis proyectos gratuitos'
              : 'Support free indie apps'}
        </h2>

        {afterGiftPlaced && recipientName && (
          <p className="mt-2 text-[14px] font-medium text-[#1A3124]">
            {lang === 'es'
              ? `${recipientName} podrá abrir tu mensaje el 25 de diciembre.`
              : `${recipientName} will unwrap your message on December 25.`}
          </p>
        )}

        <div className="mt-4 rounded-2xl bg-[#EAE9E1] p-4 text-[14px] leading-relaxed text-[#2D3831]">
          {lang === 'es' ? (
            <>
              <p>
                Desarrollo <strong className="font-semibold text-[#17211B]">Nochebuena</strong> y
                todas mis apps completamente <strong className="font-semibold text-[#17211B]">gratis y sin anuncios</strong> para que cualquiera pueda compartir momentos bonitos con las personas que quiere.
              </p>
              <p className="mt-2.5 text-[#49544C]">
                Si esta experiencia te sacó una sonrisa y quieres ayudarme a mantener los servidores y seguir creando proyectos gratuitos, puedes invitarme un cafecito. ¡Cada aporte hace una gran diferencia!
              </p>
            </>
          ) : (
            <>
              <p>
                I build <strong className="font-semibold text-[#17211B]">Nochebuena</strong> and
                other web apps completely <strong className="font-semibold text-[#17211B]">free and ad-free</strong> so anyone can share meaningful holiday moments.
              </p>
              <p className="mt-2.5 text-[#49544C]">
                If this little app brought a smile to your face and you would like to help cover servers and support more free projects, consider buying me a coffee!
              </p>
            </>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <a
            href={DONATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C48B28] px-6 py-3.5 text-[15px] font-semibold text-[#171B15] transition-colors hover:bg-[#B27C1F]"
          >
            <Coffee className="h-4 w-4" strokeWidth={2} />
            <span>
              {lang === 'es' ? 'Apoyar con un cafecito' : 'Buy me a coffee'}
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>

          {afterGiftPlaced && onCreateOwnTree && (
            <button
              type="button"
              onClick={onCreateOwnTree}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A3124] px-6 py-3.5 text-[14px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {lang === 'es' ? 'Crear mi propio árbol gratis' : 'Create my own free tree'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="mt-1 py-2 text-center text-[13px] font-medium text-[#5B645D] transition-colors hover:text-[#17211B] cursor-pointer"
          >
            {afterGiftPlaced
              ? lang === 'es'
                ? 'Volver al árbol'
                : 'Back to the tree'
              : lang === 'es'
                ? 'Quizás después'
                : 'Maybe later'}
          </button>
        </div>
      </div>
    </div>
  );
}
