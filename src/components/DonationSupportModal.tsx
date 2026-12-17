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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1712]/48 p-4"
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
      <div className="relative w-full max-w-[360px] rounded-[24px] border border-[#17211B]/12 bg-[#F6F6F2] p-5 text-[#17211B] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
          className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full text-[#4D5750] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.8} />
        </button>

        <div className="flex items-center gap-3 pr-7">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1A3124] text-[#F4DDA0]">
            {afterGiftPlaced ? (
              <Gift className="h-5 w-5" strokeWidth={1.7} />
            ) : (
              <Coffee className="h-5 w-5" strokeWidth={1.7} />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-editorial text-[23px] leading-[1.12] font-medium tracking-tight text-[#17211B]">
              {afterGiftPlaced
                ? lang === 'es'
                  ? '¡Regalo bajo el árbol!'
                  : 'Gift under the tree!'
                : lang === 'es'
                  ? 'Apoya mis apps gratis'
                  : 'Support free indie apps'}
            </h2>
            {afterGiftPlaced && recipientName && (
              <p className="mt-0.5 text-[12px] font-medium text-[#1A3124]">
                {lang === 'es'
                  ? `${recipientName} lo abrirá el 25 de diciembre.`
                  : `${recipientName} opens it on Dec 25.`}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3.5 rounded-2xl bg-[#EAE9E1] px-3.5 py-3 text-[13px] leading-snug text-[#2D3831]">
          {lang === 'es' ? (
            <>
              <p>
                Desarrollo <strong className="font-semibold text-[#17211B]">Nochebuena</strong> y
                mis apps <strong className="font-semibold text-[#17211B]">100% gratis y sin anuncios</strong> para compartir momentos bonitos.
              </p>
              <p className="mt-2 text-[#49544C]">
                Si te gustó y quieres ayudarme a mantener los servidores y seguir creando proyectos gratuitos, puedes invitarme un cafecito. ¡Cada aporte cuenta muchísimo!
              </p>
            </>
          ) : (
            <>
              <p>
                I build <strong className="font-semibold text-[#17211B]">Nochebuena</strong> and
                other apps <strong className="font-semibold text-[#17211B]">100% free and ad-free</strong> to share joyful moments.
              </p>
              <p className="mt-2 text-[#49544C]">
                If it brought a smile to your face and you want to help cover servers and support more free projects, consider buying me a coffee!
              </p>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <a
            href={DONATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C48B28] px-5 py-2.5 text-[14px] font-semibold text-[#171B15] transition-colors hover:bg-[#B27C1F]"
          >
            <Coffee className="h-4 w-4" strokeWidth={2} />
            <span>{lang === 'es' ? 'Apoyar con un cafecito' : 'Buy me a coffee'}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>

          {afterGiftPlaced && onCreateOwnTree ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onCreateOwnTree}
                className="flex items-center justify-center gap-1.5 rounded-full bg-[#1A3124] px-3 py-2.5 text-[12px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#234130] whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'es' ? 'Crear mi árbol' : 'Create my tree'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex items-center justify-center rounded-full border border-[#17211B]/14 bg-[#EFEFE9] px-3 py-2.5 text-[12px] font-medium text-[#3B463F] transition-colors hover:bg-[#E5E5DD] whitespace-nowrap cursor-pointer"
              >
                {lang === 'es' ? 'Volver al árbol' : 'Back to tree'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="py-1.5 text-center text-[12px] font-medium text-[#5B645D] transition-colors hover:text-[#17211B] cursor-pointer"
            >
              {lang === 'es' ? 'Quizás después' : 'Maybe later'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
