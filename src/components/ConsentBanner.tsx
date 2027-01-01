import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { LEGAL_VERSION, type ConsentRecord } from '../utils/privacyStorage';

interface ConsentBannerProps {
  onSaveConsent: (record: ConsentRecord) => void;
  onOpenLegal: (tab: 'privacidade' | 'termos' | 'dados') => void;
}

export const ConsentBanner: React.FC<ConsentBannerProps> = ({
  onSaveConsent,
  onOpenLegal,
}) => {
  const [termsChecked, setTermsChecked] = useState(false);
  const [marketingChecked, setMarketingChecked] = useState(false);
  const [showTermsHint, setShowTermsHint] = useState(false);

  const handleRejectOptional = () => {
    const now = new Date().toISOString();
    onSaveConsent({
      termsAccepted: termsChecked,
      termsAcceptedAt: termsChecked ? now : null,
      optionalPreferences: false,
      optionalMarketing: false,
      updatedAt: now,
      version: LEGAL_VERSION,
    });
  };

  const handleConfirm = () => {
    if (!termsChecked) {
      setShowTermsHint(true);
      return;
    }
    const now = new Date().toISOString();
    onSaveConsent({
      termsAccepted: true,
      termsAcceptedAt: now,
      optionalPreferences: true,
      optionalMarketing: marketingChecked,
      updatedAt: now,
      version: LEGAL_VERSION,
    });
  };

  return (
    <div
      role="region"
      aria-label="Aviso de privacidade e armazenamento local"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-[920px] rounded-xl bg-[#13161C]/95 backdrop-blur-md border border-[#2A3242] shadow-2xl p-4"
    >
      <div className="flex flex-col md:flex-row md:items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#E09F3E]/15 border border-[#E09F3E]/35 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#E09F3E]" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-semibold text-[#F1F5F9]">
                Privacidade e armazenamento local
              </h2>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5 leading-relaxed">
                O Meu Canto salva seus projetos apenas no seu navegador (armazenamento local
                essencial) e{' '}
                <strong className="text-[#CBD5E1] font-medium">
                  não carrega rastreadores, pixels de anúncios ou cookies de terceiros
                </strong>
                .{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacidade')}
                  className="text-[#E09F3E] hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  Ler Política de Privacidade
                </button>{' '}
                e{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('termos')}
                  className="text-[#E09F3E] hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  Termos de Uso
                </button>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={handleRejectOptional}
              aria-label="Fechar e recusar opções não essenciais"
              className="p-1 rounded-md text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-[#1E232D] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-x-5 gap-y-1.5 pt-0.5">
            <label className="flex items-start gap-2 text-[11.5px] text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={termsChecked}
                onChange={(e) => {
                  setTermsChecked(e.target.checked);
                  if (e.target.checked) setShowTermsHint(false);
                }}
                className="accent-[#E09F3E] w-3.5 h-3.5 mt-0.5 shrink-0"
              />
              <span>
                Li e aceito os Termos de Uso e a Política de Privacidade (registro salvo
                localmente).
              </span>
            </label>

            <label className="flex items-start gap-2 text-[11.5px] text-[#94A3B8] cursor-pointer">
              <input
                type="checkbox"
                checked={marketingChecked}
                onChange={(e) => setMarketingChecked(e.target.checked)}
                className="accent-[#E09F3E] w-3.5 h-3.5 mt-0.5 shrink-0"
              />
              <span>Novidades e comunicações (opcional).</span>
            </label>
          </div>

          {showTermsHint && (
            <p className="text-[11px] text-[#FBBF24]" role="alert">
              Marque a caixa de aceite dos Termos e Privacidade para confirmar, ou clique em
              &ldquo;Recusar opcionais&rdquo;.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 md:self-center">
          <button
            type="button"
            onClick={handleRejectOptional}
            className="px-3 py-1.5 rounded-lg border border-[#2D3546] bg-[#181C24] hover:border-[#475569] text-[12px] font-medium text-[#CBD5E1] transition-colors whitespace-nowrap"
          >
            Recusar opcionais
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-3.5 py-1.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] text-[#0C0E12] text-[12px] font-semibold transition-colors whitespace-nowrap"
          >
            Aceitar e salvar
          </button>
        </div>
      </div>
    </div>
  );
};
