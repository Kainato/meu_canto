import React, { useState } from 'react';
import { Archive, Check, Download, Lock, Monitor, X } from 'lucide-react';
import JSZip from 'jszip';

type ExportChoice = 'desktop' | 'lockscreen' | 'both';

interface ExportModalProps {
  projectName: string;
  initialChoice: ExportChoice;
  width: number;
  height: number;
  desktopUrl: string;
  lockScreenUrl: string;
  onClose: () => void;
}

function slugifyFileName(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'meu-canto';
}

function dataUrlToBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

function triggerDownloadUrl(url: string, fileName: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const ExportModal: React.FC<ExportModalProps> = ({
  projectName,
  initialChoice,
  width,
  height,
  desktopUrl,
  lockScreenUrl,
  onClose,
}) => {
  const [choice, setChoice] = useState<ExportChoice>(initialChoice);
  const [downloadedLabel, setDownloadedLabel] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  const baseName = slugifyFileName(projectName);
  const desktopFile = `${baseName}-area-de-trabalho-${width}x${height}.png`;
  const lockFile = `${baseName}-tela-de-bloqueio-${width}x${height}.png`;
  const zipFile = `${baseName}-${width}x${height}.zip`;

  const handleDownload = async () => {
    if (choice === 'desktop') {
      triggerDownloadUrl(desktopUrl, desktopFile);
      setDownloadedLabel(desktopFile);
      return;
    }

    if (choice === 'lockscreen') {
      triggerDownloadUrl(lockScreenUrl, lockFile);
      setDownloadedLabel(lockFile);
      return;
    }

    setIsZipping(true);
    try {
      const zip = new JSZip();
      zip.file(desktopFile, dataUrlToBase64(desktopUrl), { base64: true });
      zip.file(lockFile, dataUrlToBase64(lockScreenUrl), { base64: true });
      const blob = await zip.generateAsync({ type: 'blob' });
      const objectUrl = URL.createObjectURL(blob);
      triggerDownloadUrl(objectUrl, zipFile);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      setDownloadedLabel(zipFile);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#13161C] border border-[#262C3A] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-[#232834]">
          <div>
            <h2
              id="export-modal-title"
              className="text-[17px] font-semibold text-[#F1F5F9]"
            >
              Exportar papel de parede
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#8E98A8] font-mono tabular-nums">
              {width} × {height} px · sem grade, áreas do Windows ou prévia
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-[#1E232D] transition-colors"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll px-6 py-5 space-y-5">
          {/* Seleção do que exportar */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'desktop', label: 'Área de trabalho', sub: 'PNG único', Icon: Monitor },
                { id: 'lockscreen', label: 'Tela de bloqueio', sub: 'PNG único', Icon: Lock },
                { id: 'both', label: 'Ambas as telas', sub: 'Arquivo ZIP', Icon: Archive },
              ] as const
            ).map(({ id, label, sub, Icon }) => {
              const active = choice === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setChoice(id);
                    setDownloadedLabel(null);
                  }}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    active
                      ? 'border-[#E09F3E] bg-[#1F1C16] text-[#FDE68A]'
                      : 'border-[#232834] bg-[#181C24] text-[#CBD5E1] hover:border-[#384152]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mb-2 ${
                      active ? 'text-[#E09F3E]' : 'text-[#8E98A8]'
                    }`}
                  />
                  <div className="text-[12px] font-semibold leading-tight">{label}</div>
                  <div className="text-[10.5px] text-[#8E98A8] mt-0.5">{sub}</div>
                </button>
              );
            })}
          </div>

          {/* Miniatura(s) */}
          <div
            className={`grid gap-3 ${
              choice === 'both' ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {(choice === 'desktop' || choice === 'both') && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#8E98A8]">Área de trabalho</div>
                <div className="rounded-lg overflow-hidden border border-[#232834] bg-[#0C0E12]">
                  <img
                    src={desktopUrl}
                    alt="Prévia da área de trabalho exportada"
                    className="w-full h-auto block max-h-44 object-contain mx-auto"
                  />
                </div>
              </div>
            )}
            {(choice === 'lockscreen' || choice === 'both') && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#8E98A8]">Tela de bloqueio</div>
                <div className="rounded-lg overflow-hidden border border-[#232834] bg-[#0C0E12]">
                  <img
                    src={lockScreenUrl}
                    alt="Prévia da tela de bloqueio exportada"
                    className="w-full h-auto block max-h-44 object-contain mx-auto"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Confirmação de download */}
          {downloadedLabel && (
            <div className="px-3.5 py-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 flex items-center gap-2 text-[12px] text-emerald-200">
              <Check className="w-4 h-4 shrink-0 text-emerald-400" />
              <span className="truncate">
                Download iniciado: <strong className="font-mono">{downloadedLabel}</strong>
              </span>
            </div>
          )}

          {/* Instruções específicas do Windows */}
          <div className="space-y-3 pt-1">
            {(choice === 'desktop' || choice === 'both') && (
              <div className="p-3.5 rounded-lg border border-[#232834] bg-[#161A22]">
                <div className="text-[12px] font-semibold text-[#F1F5F9] mb-1">
                  Área de trabalho no Windows
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#CBD5E1]">
                  Clique direito na área de trabalho <span className="text-[#E09F3E]">→</span> Exibir{' '}
                  <span className="text-[#E09F3E]">→</span> ativar{' '}
                  <strong className="text-[#F1F5F9]">“Alinhar ícones à grade”</strong> e desativar{' '}
                  <strong className="text-[#F1F5F9]">“Organizar ícones automaticamente”</strong>.
                </p>
              </div>
            )}

            {(choice === 'lockscreen' || choice === 'both') && (
              <div className="p-3.5 rounded-lg border border-[#232834] bg-[#161A22]">
                <div className="text-[12px] font-semibold text-[#F1F5F9] mb-1">
                  Tela de bloqueio no Windows
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#CBD5E1]">
                  Configurações <span className="text-[#E09F3E]">→</span> Personalização{' '}
                  <span className="text-[#E09F3E]">→</span> Tela de bloqueio{' '}
                  <span className="text-[#E09F3E]">→</span>{' '}
                  <strong className="text-[#F1F5F9]">Imagem</strong>.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Rodapé */}
        <div className="px-6 py-4 border-t border-[#232834] flex items-center justify-end gap-2.5 bg-[#101318]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#2B3242] bg-[#181C24] hover:border-[#3E485C] text-[12.5px] font-medium text-[#E2E8F0] transition-colors whitespace-nowrap"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={isZipping}
            className="px-4 py-2 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] disabled:opacity-60 text-[#0C0E12] text-[12.5px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {isZipping
              ? 'Gerando ZIP...'
              : choice === 'both'
                ? 'Baixar ZIP'
                : 'Baixar PNG'}
          </button>
        </div>
      </div>
    </div>
  );
};
