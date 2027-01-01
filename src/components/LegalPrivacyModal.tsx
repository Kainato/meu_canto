import React, { useMemo, useState } from 'react';
import {
  Check,
  Database,
  Download,
  FileText,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearAllUserData,
  downloadAllUserDataJson,
  getLocalStorageSummary,
  LEGAL_VERSION,
  type ConsentRecord,
} from '../utils/privacyStorage';

export type LegalTab = 'privacidade' | 'termos' | 'dados';

interface LegalPrivacyModalProps {
  initialTab?: LegalTab;
  consentRecord: ConsentRecord | null;
  onSaveConsent: (record: ConsentRecord) => void;
  onAllDataDeleted: () => void;
  onClose: () => void;
}

function formatDateTimePt(iso: string | null): string {
  if (!iso) return 'Não registrado';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Data inválida';
  return d.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export const LegalPrivacyModal: React.FC<LegalPrivacyModalProps> = ({
  initialTab = 'privacidade',
  consentRecord,
  onSaveConsent,
  onAllDataDeleted,
  onClose,
}) => {
  const [tab, setTab] = useState<LegalTab>(initialTab);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const [termsDraft, setTermsDraft] = useState(Boolean(consentRecord?.termsAccepted));
  const [prefsDraft, setPrefsDraft] = useState(Boolean(consentRecord?.optionalPreferences));
  const [marketingDraft, setMarketingDraft] = useState(Boolean(consentRecord?.optionalMarketing));
  const [savedFeedback, setSavedFeedback] = useState(false);

  const summary = useMemo(() => getLocalStorageSummary(), [tab, savedFeedback]);

  const handleSavePreferences = () => {
    const now = new Date().toISOString();
    onSaveConsent({
      termsAccepted: termsDraft,
      termsAcceptedAt: termsDraft
        ? consentRecord?.termsAccepted && consentRecord.termsAcceptedAt
          ? consentRecord.termsAcceptedAt
          : now
        : null,
      optionalPreferences: prefsDraft,
      optionalMarketing: marketingDraft,
      updatedAt: now,
      version: LEGAL_VERSION,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2200);
  };

  const handleExport = () => {
    const res = downloadAllUserDataJson();
    if (res.ok) {
      setExportFeedback(
        `Arquivo exportado com ${res.keyCount} ${res.keyCount === 1 ? 'registro local' : 'registros locais'}.`,
      );
    } else {
      setExportFeedback('Não foi possível exportar os dados neste navegador.');
    }
    window.setTimeout(() => setExportFeedback(null), 3500);
  };

  const handleWipeAll = () => {
    clearAllUserData();
    onAllDataDeleted();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="w-full max-w-[760px] max-h-[88vh] bg-[#13161C] border border-[#232834] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-[#232834] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#E09F3E]/15 border border-[#E09F3E]/35 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#E09F3E]" />
            </div>
            <div>
              <h2 id="legal-modal-title" className="text-[15px] font-semibold text-[#F1F5F9]">
                Privacidade, Termos e Meus Dados
              </h2>
              <p className="text-[11.5px] text-[#8E98A8]">
                Transparência sobre dados locais, licenças e seus direitos (LGPD / LBI).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de privacidade e termos"
            className="p-1.5 rounded-lg text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-[#1E232D] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Abas */}
        <div
          className="px-5 py-2.5 border-b border-[#232834] bg-[#0F1218] flex items-center gap-1.5"
          role="tablist"
          aria-label="Seções legais"
        >
          {(
            [
              { id: 'privacidade', label: 'Privacidade (LGPD)', icon: ShieldCheck },
              { id: 'termos', label: 'Termos e Licenças', icon: FileText },
              { id: 'dados', label: 'Meus dados e aceite', icon: Database },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#222834] text-[#F1F5F9]'
                    : 'text-[#8E98A8] hover:text-[#CBD5E1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Conteúdo */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-5 py-4 space-y-4 text-[12.5px] leading-relaxed text-[#CBD5E1]">
          {tab === 'privacidade' && (
            <>
              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  1. Coleta mínima e armazenamento local
                </h3>
                <p className="text-[#94A3B8]">
                  O Meu Canto não exige conta, senha, CPF nem e-mail. Seus projetos, objetos
                  importados, fotos de mood board e preferências de consentimento ficam salvos
                  exclusivamente no armazenamento local (<code className="text-[#CBD5E1]">localStorage</code>) do seu
                  próprio navegador. Não utilizamos cookies de anúncios nem scripts de rastreamento.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  2. Prazo de retenção por tipo de dado
                </h3>
                <div className="rounded-xl border border-[#232834] bg-[#0C0E12] overflow-hidden">
                  <table className="w-full text-left text-[11.5px]">
                    <thead className="bg-[#161A22] text-[#CBD5E1] border-b border-[#232834]">
                      <tr>
                        <th className="py-2 px-3 font-medium">Tipo de dado</th>
                        <th className="py-2 px-3 font-medium">Onde fica</th>
                        <th className="py-2 px-3 font-medium">Retenção</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D222D] text-[#94A3B8]">
                      <tr>
                        <td className="py-2 px-3">Projetos e preferências</td>
                        <td className="py-2 px-3">Navegador do usuário</td>
                        <td className="py-2 px-3">Até você excluir</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3">Imagens em Meus objetos</td>
                        <td className="py-2 px-3">Navegador do usuário</td>
                        <td className="py-2 px-3">Até você excluir</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3">Registro de aceite</td>
                        <td className="py-2 px-3">Navegador do usuário</td>
                        <td className="py-2 px-3">Até você limpar os dados</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3">Tema de frase / print de calibração</td>
                        <td className="py-2 px-3">Processado sob demanda no servidor</td>
                        <td className="py-2 px-3">Descartado após a resposta (sem retenção)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  3. Operadores e serviços externos
                </h3>
                <p className="text-[#94A3B8]">
                  Para funcionar, o aplicativo pode interagir com: (a) hospedagem da aplicação; (b)
                  Google Fonts para carregar tipografias escolhidas nos widgets de texto; e (c) API
                  do Gemini apenas quando você aciona explicitamente os botões &ldquo;Sugerir
                  frase&rdquo; ou &ldquo;Calibrar com print&rdquo;, enviados com armazenamento
                  desativado (<code className="text-[#CBD5E1]">store: false</code>). Antes de
                  operação comercial, formalize os contratos de tratamento com cada operador
                  (LGPD art. 39).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  4. Crianças e incidentes de segurança
                </h3>
                <p className="text-[#94A3B8]">
                  O aplicativo não solicita dados pessoais identificáveis nem se destina a coletar
                  dados de crianças sem autorização dos responsáveis (LGPD art. 14). Caso haja
                  incidente de segurança envolvendo dados pessoais sob responsabilidade do operador
                  com risco relevante, a comunicação à ANPD e aos titulares deve ocorrer em até 3
                  dias úteis (Res. CD/ANPD 15/2024).
                </p>
              </section>

              <section className="rounded-xl border border-[#232834] bg-[#0C0E12] p-3 space-y-1">
                <h3 className="text-[12.5px] font-semibold text-[#F1F5F9]">
                  Canal de contato / Encarregado (LGPD art. 41)
                </h3>
                <p className="text-[11.5px] text-[#94A3B8]">
                  Antes de publicar este aplicativo para terceiros, inclua aqui o e-mail oficial do
                  responsável/encarregado de dados e, se houver venda ou operação comercial, razão
                  social, CNPJ e endereço no rodapé (Decreto 7.962/2013).
                </p>
              </section>
            </>
          )}

          {tab === 'termos' && (
            <>
              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  1. Uso do Meu Canto
                </h3>
                <p className="text-[#94A3B8]">
                  O Meu Canto é uma ferramenta para criação e exportação de papéis de parede
                  personalizados para Windows. Como os arquivos ficam salvos no seu navegador,
                  recomendamos exportar seus papéis de parede e backups em JSON regularmente.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  2. Licenças de código, fontes e imagens (Lei 9.610/1998)
                </h3>
                <p className="text-[#94A3B8]">
                  As bibliotecas de interface utilizam licenças open source (React, Vite, Tailwind
                  CSS, Lucide Icons e JSZip). As fontes disponíveis no editor são servidas pelo
                  Google Fonts sob suas respectivas licenças abertas (como SIL Open Font License).
                  Ao enviar imagens próprias para &ldquo;Meus objetos&rdquo; ou &ldquo;Mood
                  board&rdquo;, você declara possuir permissão de uso sobre esse conteúdo.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  3. Transparência e acessibilidade
                </h3>
                <p className="text-[#94A3B8]">
                  Esta versão não possui cobrança, assinatura, checkout, contadores falsos nem
                  avaliações fictícias. Cuidamos de contraste legível, textos alternativos e foco
                  visível para navegação por teclado. Caso o aplicativo passe a vender planos
                  futuramente, inclua aviso claro de preços/taxas, renovação, cancelamento simples
                  e direito de arrependimento de 7 dias (CDC).
                </p>
              </section>
            </>
          )}

          {tab === 'dados' && (
            <>
              <section className="rounded-xl border border-[#232834] bg-[#0C0E12] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-[#F1F5F9]">
                    Registro de aceite e preferências
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-[#8E98A8]">
                    Versão {consentRecord?.version ?? LEGAL_VERSION}
                  </span>
                </div>

                <div className="text-[11.5px] text-[#94A3B8] space-y-0.5 tabular-nums">
                  <p>
                    Aceite dos Termos:{' '}
                    <span className="text-[#CBD5E1]">
                      {consentRecord?.termsAccepted
                        ? `Registrado em ${formatDateTimePt(consentRecord.termsAcceptedAt)}`
                        : 'Ainda não confirmado'}
                    </span>
                  </p>
                  <p>
                    Última atualização:{' '}
                    <span className="text-[#CBD5E1]">
                      {formatDateTimePt(consentRecord?.updatedAt ?? null)}
                    </span>
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#1D222D]">
                  <label className="flex items-start gap-2 text-[12px] text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={termsDraft}
                      onChange={(e) => setTermsDraft(e.target.checked)}
                      className="accent-[#E09F3E] w-4 h-4 mt-0.5 shrink-0"
                    />
                    <span>Aceito os Termos de Uso e a Política de Privacidade.</span>
                  </label>
                  <label className="flex items-start gap-2 text-[12px] text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefsDraft}
                      onChange={(e) => setPrefsDraft(e.target.checked)}
                      className="accent-[#E09F3E] w-4 h-4 mt-0.5 shrink-0"
                    />
                    <span>Permitir preferências opcionais de conveniência neste navegador.</span>
                  </label>
                  <label className="flex items-start gap-2 text-[12px] text-[#94A3B8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={marketingDraft}
                      onChange={(e) => setMarketingDraft(e.target.checked)}
                      className="accent-[#E09F3E] w-4 h-4 mt-0.5 shrink-0"
                    />
                    <span>
                      Autorizar comunicações/novidades (opcional, desmarcado por padrão; você pode
                      revogar a qualquer momento).
                    </span>
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    className="px-3 py-1.5 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] text-[#0C0E12] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Salvar preferências
                  </button>
                  {savedFeedback && (
                    <span className="text-[11.5px] text-emerald-400">Preferências salvas.</span>
                  )}
                </div>
              </section>

              <section className="rounded-xl border border-[#232834] bg-[#0C0E12] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[#F1F5F9]">
                    Portabilidade e exclusão (LGPD art. 18)
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-[#8E98A8]">
                    {summary.itemsCount} chaves · ~{summary.approxKb} KB
                  </span>
                </div>
                <p className="text-[11.5px] text-[#94A3B8]">
                  Baixe uma cópia completa dos seus projetos, objetos e registros salvos neste
                  navegador, ou apague tudo permanentemente.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="px-3 py-1.5 rounded-lg border border-[#2D3546] bg-[#181C24] hover:border-[#E09F3E]/60 text-[12px] font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#E09F3E]" />
                    Exportar meus dados (JSON)
                  </button>

                  {!confirmWipe ? (
                    <button
                      type="button"
                      onClick={() => setConfirmWipe(true)}
                      className="px-3 py-1.5 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-[12px] font-medium text-red-300 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir todos os meus dados
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-red-500/45 bg-red-500/15 px-2.5 py-1">
                      <span className="text-[11.5px] text-red-200">Confirmar exclusão total?</span>
                      <button
                        type="button"
                        onClick={handleWipeAll}
                        className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold"
                      >
                        Sim, apagar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmWipe(false)}
                        className="px-2 py-0.5 rounded text-[#CBD5E1] hover:text-white text-[11px]"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>

                {exportFeedback && (
                  <p className="text-[11.5px] text-[#E09F3E]" role="status">
                    {exportFeedback}
                  </p>
                )}
              </section>
            </>
          )}

          {/* Nota obrigatória sobre revisão jurídica */}
          <div className="rounded-lg border border-[#2A3242] bg-[#161A22] px-3.5 py-2.5 text-[11px] text-[#94A3B8]">
            Aviso: estas informações e controles apoiam boas práticas de privacidade e transparência,
            mas <strong className="text-[#CBD5E1]">não substituem consultoria jurídica</strong>.
            Submeta o aplicativo e seus documentos à avaliação de um advogado antes do lançamento
            comercial.
          </div>
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3 border-t border-[#232834] bg-[#0F1218] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-[#232834] bg-[#181C24] hover:border-[#394152] text-[12px] font-medium text-[#CBD5E1] transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
